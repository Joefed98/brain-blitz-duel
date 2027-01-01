/**
 * Top Bins as a passing game: a rough copy of the rules for the clips, in metres and seconds. Everything that happens is played out
 * here, 60 ticks a second, from a dealt play and the lines a player draws; nothing is staged. Not game code: the real one would be
 * whole numbers replayed by the server.
 */
import { DT, R, strike, type Kick, type Pt } from "./ball";

export type Team = 0 | 1 | 2; // ours, theirs, their keeper
export interface Stage { on: "start" | "kick" | "got"; n: number; wait: number; to: [number, number][]; top: number; hold?: boolean }
export interface Spec { kind: string; name: string; men: { team: Team; num: string; look: number; x: number; z: number; top?: number; mark?: string; runs?: Stage[]; wall?: boolean; press?: boolean; screen?: boolean }[]; ball: string; line: number; plan: (string | "shot")[][]; step?: number; free?: boolean }
export interface Level { react: number; press: number; top: number; tackle: number; keepReact: number; keepSpeed: number; stretch: number }
export const LEVELS: Record<string, Level> = {
  easy: { react: 0.5, press: 4.3, top: 6.3, tackle: 0.75, keepReact: 0.4, keepSpeed: 3.5, stretch: 2.7 },
  normal: { react: 0.36, press: 5.2, top: 6.9, tackle: 0.5, keepReact: 0.33, keepSpeed: 4.2, stretch: 2.9 },
  hard: { react: 0.28, press: 5.8, top: 7.3, tackle: 0.38, keepReact: 0.28, keepSpeed: 4.5, stretch: 3 },
  expert: { react: 0.22, press: 6.3, top: 7.6, tackle: 0.3, keepReact: 0.25, keepSpeed: 4.6, stretch: 3.1 },
};
export interface Act { k: string; t0: number; left?: boolean; x?: number; y?: number; z?: number; hold?: boolean }
export interface Man { team: Team; num: string; look: number; x: number; z: number; vx: number; vz: number; yaw: number; phase: number; top: number; mark: number; stage: number; since: number; at: number; wall: boolean; press: boolean; screen: boolean; act: Act | null; cut: number; off: boolean; seen: { x: number; z: number }[]; runs: Stage[] }
export interface Shot { cross: number; x: number; y: number; saved: boolean; keepT: number; keepX: number; keepY: number; block: boolean; corner: number; frame: boolean }
export interface World {
  t: number; men: Man[]; spec: Spec; lvl: Level;
  ball: { x: number; y: number; z: number; roll: number; turn: number };
  holder: number; gotT: number; stun: number;
  path: Pt[] | null; pathT: number; from: number; kick: Kick | null; first: boolean; allFirst: boolean;
  recv: number; meetT: number; meet: Pt | null; how: string;
  touch: number; got: number; line: number; near: number;
  queued: Kick | null; over: string; overT: number; shot: Shot | null; offZ: number; tk: number;
}
const hyp = Math.hypot;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const ACC = 6.8;

export function deal(spec: Spec, lvl: Level): World {
  const id = (n?: string) => spec.men.findIndex((m) => `${m.team}:${m.num}` === `0:${n}`);
  const men: Man[] = spec.men.map((m) => ({ team: m.team, num: m.num, look: m.look, x: m.x, z: m.z, vx: 0, vz: 0, yaw: m.team ? 0 : Math.PI, phase: m.x * 3 + m.z, top: m.top ?? (m.team ? lvl.top : 7.7), mark: id(m.mark), stage: 0, since: 0, at: 0, wall: !!m.wall, press: !!m.press, screen: !!m.screen, act: null, cut: -1, off: false, seen: [], runs: m.runs ?? [] }));
  const h = id(spec.ball), b = men[h]!;
  const w: World = { t: 0, men, spec, lvl, ball: { x: b.x + (spec.free ? 0.85 : 0.3), y: R, z: b.z - (spec.free ? 1.15 : 0.6), roll: 0, turn: 0 }, holder: h, gotT: 0, stun: 0, path: null, pathT: 0, from: h, kick: null, first: false, allFirst: true, recv: -1, meetT: 0, meet: null, how: "", touch: 0, got: 0, line: spec.line, near: -1, queued: null, over: "", overT: 0, shot: null, offZ: 0, tk: 0 };
  return w;
}
export const clone = (w: World): World => ({ ...w, men: w.men.map((m) => ({ ...m, seen: m.seen.slice(-26) })), ball: { ...w.ball } });

/** How long a man needs to get somewhere from the run he is already on. */
export function eta(m: Man, x: number, z: number, top = m.top): number {
  const dx = x - m.x, dz = z - m.z;
  let d = hyp(dx, dz), t = 0;
  if (d < 0.05) return 0;
  let u = (m.vx * dx + m.vz * dz) / d;
  const side = Math.abs(m.vx * dz - m.vz * dx) / d;
  t += (side / ACC) * 0.45;
  if (u < 0) { t += -u / (ACC * 1.3); d += (u * u) / (2.6 * ACC); u = 0; }
  u = Math.min(u, top);
  const t1 = (top - u) / ACC, d1 = ((u + top) / 2) * t1;
  return d <= d1 ? t + (-u + Math.sqrt(u * u + 2 * ACC * d)) / ACC : t + t1 + (d - d1) / top;
}
function go(m: Man, x: number, z: number, speed: number, arrive = true): void {
  const dx = x - m.x, dz = z - m.z, d = hyp(dx, dz);
  const s = d < 0.04 ? 0 : arrive ? Math.min(speed, Math.sqrt(2 * 5 * d)) : speed;
  const wx = d ? (dx / d) * s : 0, wz = d ? (dz / d) * s : 0;
  let ax = wx - m.vx, az = wz - m.vz;
  const a = hyp(ax, az), cap = (hyp(wx, wz) < hyp(m.vx, m.vz) ? ACC * 1.5 : ACC * 1.05) * DT;
  if (a > cap) { ax *= cap / a; az *= cap / a; }
  m.vx += ax; m.vz += az;
}
const turnTo = (m: Man, yaw: number, rate: number): void => { let d = yaw - m.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); m.yaw += clamp(d, -rate * DT, rate * DT); };

/** The last defender but one (their keeper counts), which is the offside line. */
export function offsideLine(w: World): number {
  const z = w.men.filter((m) => m.team).map((m) => m.z).sort((a, b) => a - b);
  return Math.min(z[1] ?? 0, w.ball.z);
}

function plan(w: World, m: Man, wait = 0): { t: number; p: Pt } | null {
  if (!w.path) return null;
  const now = w.t - w.pathT;
  let best: { t: number; p: Pt } | null = null, cost = 1e9;
  for (let i = Math.max(0, now); i < w.path.length; i += 2) {
    const p = w.path[i]!;
    if (p.y > 2.35 || Math.abs(p.x) > 26 || p.z < 0.3) continue;
    // A bouncing ball between the knee and the chest is taken on the volley; one over the chest is headed.
    const t = (i - now) * DT, need = eta(m, p.x, p.z) + wait;
    if (need > t + 0.02) continue;
    const a = hyp(m.vx, m.vz), d = hyp(p.x - m.x, p.z - m.z) || 1;
    const c = a > 2.5 && d > 0.7 ? (m.vx * (p.x - m.x) + m.vz * (p.z - m.z)) / (a * d) : 1;
    // He goes where the line ended: that is where you asked him to be.
    const e = w.kick ? hyp(p.x - w.kick.x, p.z - w.kick.z) : 0, k = t * 0.4 + e * 0.3 + 0.55 * (1 - c) * Math.min(1, a / 6);
    if (k < cost) { cost = k; best = { t: w.t + i - now, p }; }
    if (t > (best ? (best.t - w.t) * DT : 9) + 1.4) break;
  }
  return best;
}

export function doKick(w: World, k: Kick): void {
  const i = w.holder >= 0 ? w.holder : w.recv, m = w.men[i]!, b = w.ball;
  w.first = w.holder < 0;
  if (!w.first) w.allFirst = false;
  w.path = strike(b.x, b.y, b.z, k); w.pathT = w.t; w.kick = k; w.from = i; w.holder = -1; w.queued = null; w.touch++; w.recv = -1; w.meet = null;
  const left = (k.x - b.x) * Math.cos(m.yaw) - (k.z - b.z) * Math.sin(m.yaw) > 0;
  m.act = { k: k.head ? "head" : b.y > 0.45 ? "volley" : k.type === "shot" ? "shoot" : "pass", t0: w.t, left: !left, x: k.x, z: k.z, y: b.y };
  const L = offsideLine(w);
  w.offZ = L;
  for (const q of w.men) { q.cut = -1; q.off = q.team === 0 && q !== m && q.z < L - 0.12 && q.z < 52; }
  if (k.type === "shot") return shoot(w, k);
  receivers(w);
}
function receivers(w: World): void {
  let best = 1e9;
  w.recv = -1; w.meet = null;
  w.men.forEach((q, j) => {
    if (q.team !== 0 || (j === w.from && w.t - w.pathT < 40)) return;
    const p = plan(w, q);
    // Whoever is best placed for the end of the line goes; the rest carry on with their runs.
    const c = p ? p.t + (w.kick ? 14 * hyp(p.p.x - w.kick.x, p.p.z - w.kick.z) : 0) : 0;
    if (p && c < best) { best = c; w.recv = j; w.meetT = p.t; w.meet = p.p; }
  });
}
function shoot(w: World, k: Kick): void {
  const path = w.path!, L = w.lvl;
  let c = path.findIndex((p) => p.z <= 0);
  if (c < 0) c = path.length - 1;
  const p = path[c]!, g = w.men.find((m) => m.team === 2)!;
  const j = Math.max(1, path.findIndex((q) => q.z <= g.z)), q = path[j]!;
  const wrong = Math.sign(q.x - g.x) !== Math.sign(g.vx) ? Math.abs(g.vx) : 0;
  const t = j * DT, reach = 0.5 + Math.min(L.stretch - 0.5, L.keepSpeed * Math.max(0, t - L.keepReact - wrong / 14 - (w.first ? 0.05 : 0)));
  const on = Math.abs(p.x) < 3.66 - R * 0.6 && p.y < 2.44 - R * 0.6 && p.z <= 0;
  const frame = !on && Math.abs(p.x) < 3.85 && p.y < 2.65;
  const saved = on && hyp((q.x - g.x) / reach, Math.max(0, q.y - 1.05) / 1.75) < 1;
  for (const m of w.men) if (m.wall) m.act = { k: "jump", t0: w.t + 7 + (m.look % 3) };
  w.shot = { cross: c, x: p.x, y: p.y, saved, keepT: j, keepX: q.x, keepY: q.y, block: false, corner: on && hyp(Math.abs(p.x) - 2.96, p.y - 1.74) < 0.6 ? Math.sign(p.x) : 0, frame };
}
function end(w: World, why: string): void { if (!w.over) { w.over = why; w.overT = w.t; } }

export function step(w: World): void {
  w.t++;
  const b = w.ball, L = w.lvl;
  /* The ball. */
  const ox = b.x, oz = b.z;
  if (w.over) { /* `after` finishes the ball's journey. */ }
  else if (w.path) {
    const i = Math.min(w.path.length - 1, w.t - w.pathT), p = w.path[i]!;
    b.x = p.x; b.y = p.y; b.z = p.z;
  } else if (w.holder >= 0) {
    const m = w.men[w.holder]!, s = Math.sin(m.yaw), c = Math.cos(m.yaw), fx = m.x + s * 0.6 - c * 0.3, fz = m.z + c * 0.6 + s * 0.3, k = w.spec.free && !w.touch ? 0 : 0.22;
    b.x += (fx - b.x) * k; b.z += (fz - b.z) * k; b.y += (R - b.y) * 0.3;
  }
  const mv = hyp(b.x - ox, b.z - oz);
  b.roll += mv / 0.2; if (mv > 0.01) b.turn = Math.atan2(b.x - ox, b.z - oz) + Math.PI;

  for (const m of w.men) { m.seen.push({ x: m.x, z: m.z }); if (m.seen.length > 40) m.seen.shift(); }
  const flying = w.path !== null && !w.over, age = (w.t - w.pathT) * DT;

  /* Our men. */
  w.men.forEach((m, i) => {
    if (m.team !== 0) return;
    if (w.over === "goal" && i === w.from) { go(m, m.x * 0.8, Math.max(4, m.z - 1), 1.6); return; }
    if (w.over) { go(m, m.x + m.vx, m.z + m.vz, Math.max(0, hyp(m.vx, m.vz) - 0.2), false); return; }
    if (i === w.holder) {
      // On the ball he carries it on at a jog, a little away from the man closing him. The player never steers him.
      const gx = clamp(b.x * 0.8, -20, 20) - m.x, gz = Math.min(-2, -(m.z - 4)), d = hyp(gx, gz) || 1, near = w.near >= 0 ? w.men[w.near]! : null;
      let tx = gx / d, tz = gz / d;
      if (near) { const nx = m.x - near.x, nz = m.z - near.z, n = hyp(nx, nz) || 1, s = clamp((5 - n) / 4, 0, 0.8); tx += (nx / n) * s; tz += (nz / n) * s * 0.7; }
      const still = w.spec.free && w.touch === 0;
      // A free kick: two steps up to the ball once the line is drawn.
      if (still && w.queued) { go(m, b.x - 0.3, b.z + 0.3, 4.6, false); return; }
      go(m, still ? m.x : m.x + tx * 3, still ? m.z : m.z + tz * 3, still ? 0 : w.t - w.gotT < w.stun * 60 ? 1.2 : 2.9, false);
      return;
    }
    if (flying && i === w.recv && w.meet) {
      // The ring stays put: he only changes his mind if he can no longer get there.
      if ((w.t - w.pathT) % 6 === 0 && w.meetT - w.t > 8 && eta(m, w.meet.x, w.meet.z) > (w.meetT - w.t) * DT + 0.1) { const p = plan(w, m); if (p) { w.meetT = p.t; w.meet = p.p; } }
      const left = Math.max(0.05, (w.meetT - w.t) * DT), sx = w.meet.x - m.x, sz = w.meet.z - m.z, d = hyp(sx, sz);
      const back = 0.45, hx = w.meet.x + (sx / (d || 1)) * -back, hz = w.meet.z + (sz / (d || 1)) * -back;
      go(m, hx, hz, clamp(hyp(hx - m.x, hz - m.z) / left * 1.04, 0.2, m.top), left < 0.25);
      return;
    }
    // His run.
    const r = m.runs[m.stage];
    if (r) {
      const on = r.on === "start" ? true : r.on === "kick" ? w.touch >= r.n : w.got >= r.n;
      if (on) {
        m.since++;
        if (m.since * DT >= r.wait) {
          const p = r.to[m.at]!;
          let [x, z] = p;
          if (r.hold) z = Math.max(z, offsideLine(w) + 0.7);
          const last = m.at === r.to.length - 1;
          go(m, x, z, r.top, last);
          if (hyp(m.x - x, m.z - z) < (last ? 0.25 : 1.3)) { if (last) { m.stage++; m.since = 0; m.at = 0; } else m.at++; }
          const nx = m.runs[m.stage + (last ? 0 : 1)];
          if (last && r.hold && nx && (nx.on === "kick" ? w.touch >= nx.n : w.got >= nx.n)) { m.stage++; m.since = 0; m.at = 0; }
          return;
        }
      }
    }
    go(m, m.x, Math.max(m.z, offsideLine(w) + 0.5), 2.2);
  });

  /* Theirs. */
  const goalX = 0;
  const tgt = w.holder >= 0 ? w.men[w.holder]! : w.meet ?? b;
  if (!w.over) {
    let nb = 1e9; w.near = -1;
    w.men.forEach((m, i) => { if (m.team !== 1 || m.wall || (m.screen && hyp(m.x - tgt.x, m.z - tgt.z) > 3)) return; const e = eta(m, tgt.x, tgt.z) - (m.press ? 0.25 : 0); if (e < nb) { nb = e; w.near = i; } });
    const lz = clamp(Math.min(w.spec.line, b.z - 7.5), 6.5, 30) + (w.spec.step ?? 0) * Math.min(1, w.t / 150);
    w.line += clamp(lz - w.line, -4.2 * DT, 2.6 * DT);
  }
  w.men.forEach((m, i) => {
    if (m.team !== 1) return;
    if (w.over) { go(m, m.x, m.z, 0); return; }
    if (m.wall) { go(m, m.x, m.z, 0); return; }
    if (flying && w.kick && w.kick.type !== "shot" && age >= L.react + (w.touch === 1 && w.spec.plan.length > 2 ? 0.3 : 0)) {
      // He goes for it if he can be there before our man. (Nobody jumps the first pass of a play: a play always gets going.)
      const now = w.t - w.pathT;
      let hit = -1;
      for (let j = now; j < Math.min(w.path!.length, w.meet ? w.meetT - w.pathT + 1 : 999); j += 2) {
        const p = w.path![j]!;
        if (p.y > 1.9) continue;
        if (eta(m, p.x, p.z) <= (j - now) * DT + 0.09) { hit = j; break; }
      }
      if (hit >= 0) { const p = w.path![hit]!, left = Math.max(0.04, (hit - now) * DT); m.cut = hit; go(m, p.x, p.z, clamp(hyp(p.x - m.x, p.z - m.z) / left, 1, m.top), false); return; }
      m.cut = -1;
    }
    if (i === w.near && (w.holder >= 0 || age >= L.react)) {
      // He closes the man on the ball down, goal side.
      const d = hyp(tgt.x - m.x, tgt.z - m.z), s = (d > 3 ? L.press : L.press * 0.72) * (w.touch === 0 ? 0.6 : 1), q = w.holder >= 0 ? 0.35 : 1.1;
      go(m, tgt.x + (goalX - tgt.x) * 0.02 * q, tgt.z - q, s, w.holder < 0);
      return;
    }
    const k = m.mark >= 0 ? w.men[m.mark]! : null;
    if (m.screen && k && w.men[w.holder >= 0 ? w.holder : Math.max(0, w.recv)] !== k) {
      // He does not go to the ball: he stands in the way of the pass he fears, the one into the space the runner wants.
      const o = w.holder >= 0 ? b : w.meet ?? b, e = k.runs[k.runs.length - 1]?.to.at(-1) ?? [k.x, k.z], ax = e[0] - o.x, az = e[1] + 3 - o.z, d = hyp(ax, az) || 1, l = Math.min(6.5, d * 0.5);
      go(m, o.x + (ax / d) * l, o.z + (az / d) * l, 4.4);
      return;
    }
    const seen = k ? (k.seen[Math.max(0, k.seen.length - 1 - Math.round(L.react * 60))] ?? k) : { x: m.x, z: w.line };
    const past = seen.z < w.line + 0.4;
    const x = k ? seen.x + (goalX - seen.x) * 0.1 : m.x + (clamp(b.x, -9, 9) * 0.2 - 0) * 0.02;
    const z = past ? Math.min(w.line, seen.z - 0.9) : Math.max(w.line, m.press ? seen.z - 1.4 : w.line);
    go(m, x, Math.max(2.2, z), past ? m.top : hyp(x - m.x, z - m.z) > 2 ? 5 : 3);
  });

  /* The keeper stands between the ball and the goal, and comes when somebody is through on him. */
  for (const g of w.men) {
    if (g.team !== 2) continue;
    if (w.shot && !w.over) {
      const s = w.shot, i = w.t - w.pathT;
      if (i * DT > L.keepReact && !g.act) g.act = { k: "dive", t0: w.t, x: s.saved ? s.keepX : clamp(s.keepX, g.x - L.stretch * 0.86, g.x + L.stretch * 0.86), y: clamp(s.keepY, 0.25, 2.5), z: g.z, hold: s.saved };
      go(g, g.x, g.z, 0);
      continue;
    }
    if (w.over) { go(g, g.x, g.z, 0); continue; }
    const d = hyp(b.x, b.z) || 1, face = w.holder >= 0 ? (w.t - w.gotT) * DT : 0;
    let sweep = false;
    if (flying && age > 0.25 && w.kick && w.kick.type !== "shot") {
      const now = w.t - w.pathT;
      for (let j = now; j < Math.min(w.path!.length, w.meet ? w.meetT - w.pathT - 3 : 999); j += 2) {
        const p = w.path![j]!;
        if (p.z > 15 || Math.abs(p.x) > 17 || p.y > 2.6 || p.z < 0.4) continue;
        if (eta(g, p.x, p.z, 6) <= (j - now) * DT + 0.12) { go(g, p.x, p.z, clamp(hyp(p.x - g.x, p.z - g.z) / Math.max(0.05, (j - now) * DT), 0.5, 6), false); g.cut = j; sweep = true; break; }
      }
    }
    if (sweep) continue;
    g.cut = -1;
    const free = d < 19 && Math.abs(b.x) < 13 && w.holder >= 0;
    const out = clamp(d * 0.12, 0.7, 2.6) + (free ? clamp(face * 4.4, 0, Math.max(0, d - 5.2)) : 0);
    go(g, (b.x / d) * out * 1.15, Math.max(0.5, (b.z / d) * out), free ? 5 : 3.6);
  }

  for (const m of w.men) {
    m.x += m.vx * DT; m.z += m.vz * DT;
    const s = hyp(m.vx, m.vz);
    m.phase += (Math.PI * 2 * s * DT) / (1.5 + 0.33 * s);
    const toBall = Math.atan2(b.x - m.x, b.z - m.z);
    if (m.team === 2) turnTo(m, clamp(toBall, -0.5, 0.5), 5);
    else if (m === w.men[w.holder]) turnTo(m, s > 1 ? Math.atan2(m.vx, m.vz) : Math.PI, 6);
    else if (m === w.men[w.recv] && w.meet && (w.meetT - w.t) < 16) turnTo(m, Math.PI + clamp(m.x * 0.05, -0.6, 0.6), 9);
    else if (s > 1.6) turnTo(m, Math.atan2(m.vx, m.vz), 9);
    else turnTo(m, toBall, 5);
    if (m.act && m.act.k !== "dive" && w.t - m.act.t0 > 42) m.act = null;
  }
  // Men do not walk through each other.
  for (let i = 0; i < w.men.length; i++) for (let j = i + 1; j < w.men.length; j++) {
    const p = w.men[i]!, q = w.men[j]!, dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1, o = 0.62 - d;
    if (o > 0 && !p.wall && !q.wall) { p.x -= (dx / d) * o * 0.5; p.z -= (dz / d) * o * 0.5; q.x += (dx / d) * o * 0.5; q.z += (dz / d) * o * 0.5; }
  }
  if (w.over) return;

  /* Who gets there. */
  if (w.path) {
    const i = w.t - w.pathT;
    if (w.shot) {
      const s = w.shot;
      if (!s.block) for (const m of w.men) if (m.team === 1 && i > 5 && b.y < (m.wall ? 1.85 + (m.act?.k === "jump" ? 0.42 : 0) : 1.75) && hyp(m.x - b.x, m.z - b.z) < 0.42) { s.block = true; m.act = { k: "block", t0: w.t }; w.path = strikeOff(w, m); w.pathT = w.t; return end(w, "blocked"); }
      if (s.saved && i >= s.keepT) return end(w, "saved");
      if (i >= s.cross) return end(w, s.saved ? "saved" : Math.abs(s.x) < 3.66 - R * 0.6 && s.y < 2.44 - R * 0.6 ? "goal" : s.frame ? "frame" : "wide");
      return;
    }
    if (Math.abs(b.x) > 26.2 || b.z < -0.2 || b.z > 55) return end(w, "out");
    for (const m of w.men) {
      if (m.team === 0 || i < 8) continue;
      const reach = m.team === 2 ? 1 : 0.62, high = m.team === 2 ? 2.7 : 1.9;
      if (b.y < high && hyp(m.x - b.x, m.z - b.z) < reach) { m.act = { k: m.team === 2 ? "gather" : "cut", t0: w.t }; w.from = w.men.indexOf(m); return end(w, m.team === 2 ? "keeper" : "cut out"); }
    }
    if (w.recv < 0 && i % 10 === 0) receivers(w);
    if (w.recv >= 0 && w.t >= w.meetT) {
      const m = w.men[w.recv]!;
      if (hyp(m.x - b.x, m.z - b.z) > 1.35) { receivers(w); if (w.recv < 0 || w.meetT <= w.t) return i > 200 ? end(w, "out") : undefined; return; }
      if (m.off) { m.act = { k: "stop", t0: w.t }; return end(w, "offside"); }
      const how = b.y > 1.25 ? "head" : b.y > 0.45 ? "volley" : "feet", pv = w.path[Math.min(i, w.path.length - 1)]!.v;
      w.got++; w.how = how;
      if (w.queued) { const k = w.queued; return doKick(w, how === "head" ? { ...k, head: true } : k); }
      // Nothing drawn yet: he takes a touch, and a ball hit too hard takes him longer.
      w.tk = 0; w.holder = w.recv; w.recv = -1; w.path = null; w.meet = null; w.gotT = w.t; w.first = false;
      w.stun = how === "feet" ? 0.22 + clamp((pv - 9) * 0.05, 0, 0.5) : 0.6;
      m.act = { k: "take", t0: w.t };
      return;
    }
    if (i >= w.path.length - 1) end(w, "out");
    return;
  }
  if (w.holder >= 0) {
    const m = w.men[w.holder]!;
    if (w.queued && w.t - w.gotT >= w.stun * 60 && (!w.spec.free || w.touch || hyp(m.x - b.x, m.z - b.z) < 0.5)) return doKick(w, w.queued);
    const n = w.near >= 0 ? w.men[w.near]! : null;
    w.tk = n && hyp(n.x - b.x, n.z - b.z) < 1.05 ? w.tk + 1 : Math.max(0, w.tk - 1);
    if (n && w.tk >= L.tackle * 60) { n.act = { k: "tackle", t0: w.t }; w.path = strikeOff(w, n); w.pathT = w.t; w.from = w.near; m.act = null; return end(w, "tackled"); }
  }
}
function strikeOff(w: World, m: Man): Pt[] {
  const b = w.ball, a = Math.atan2(b.x - m.x, 1) * 0.9;
  return strike(b.x, b.y, b.z, { type: "pass", x: b.x + Math.sin(a) * 6 + (b.x > 0 ? 3 : -3), y: R, z: b.z + 7, bow: 0, power: 0.12 });
}
/** After a play is dead the ball still finishes what it was doing. */
export function after(w: World): void {
  const b = w.ball, i = w.t - w.pathT;
  if (!w.path) return;
  if (w.over === "cut out" || w.over === "keeper" || w.over === "saved" || w.over === "offside") {
    const m = w.over === "saved" || w.over === "keeper" ? w.men.find((q) => q.team === 2)! : w.men[w.from]!;
    if (w.over === "offside") { const p = w.path[Math.min(w.path.length - 1, i)]!; Object.assign(b, { x: p.x, y: p.y, z: Math.max(0.3, p.z) }); return; }
    const s = w.over === "saved" && m.act?.k === "dive";
    const tx = s ? w.shot!.keepX : m.x + Math.sin(m.yaw) * 0.5, tz = s ? m.z + 0.35 : m.z + Math.cos(m.yaw) * 0.5, u = (w.t - w.overT) * DT;
    b.x += (tx - b.x) * 0.3; b.z += (tz - b.z) * 0.3;
    b.y = s ? Math.max(0.2, w.shot!.keepY - 5 * u * u) : w.over === "keeper" ? b.y + (0.9 - b.y) * 0.15 : R;
    return;
  }
  if (w.over === "goal") {
    // Into the net: it bulges, then drops.
    const u = (w.t - w.overT) * DT, s = w.shot!;
    b.x = s.x + Math.sign(s.x) * Math.min(0.1, u); b.z = -Math.min(1.35, 1 - Math.exp(-u * 16)) - 0.1; b.y = Math.max(R, s.y - (u > 0.12 ? 4.6 * (u - 0.12) ** 2 : 0));
    return;
  }
  if (w.over === "frame") { const u = (w.t - w.overT) * DT; b.z = 0.1 + 7 * u; b.y = Math.max(R, w.shot!.y - 4.9 * u * u); return; }
  const p = w.path[Math.min(w.path.length - 1, i)]!;
  b.x = p.x; b.y = p.y; b.z = p.z;
}

/* ---------------------------------------------------------------- what the picture needs */

export interface SnapMan { team: Team; num: string; look: number; x: number; z: number; speed: number; phase: number; yaw: number; act: (Act & { t: number }) | null; ring: number; off: boolean; ahead?: { x: number; z: number; yaw: number; a: number }[]; low: number; wall: boolean; mood: number; moodT: number; i: number }
export interface Snap {
  men: SnapMan[]; ball: { x: number; y: number; z: number; roll: number; turn: number };
  trail: [number, number, number][]; trailA: number; meet: { x: number; z: number; y: number; close: number; a: number } | null;
  offside: { z: number; a: number; red: boolean } | null; net: { x: number; y: number; d: number; age: number } | null; corner: number; shot: number; cheer: number; hush: number; sun: number;
}
