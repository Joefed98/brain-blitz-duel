/**
 * Top Bins as a passing game, second version: football played by people rather than scripts. Metres and seconds, 60 ticks a second.
 * Not game code: the real one would be whole numbers replayed by the server.
 *
 * Their defenders see the pitch as it was a moment ago (`react`), never the line being drawn: `organise` and `defend` read only
 * `sightOf(w)`, and a struck ball only once that moment has passed. `fair.ts` proves it.
 */
import { DT, R, strike, type Kick, type Pt } from "./strike";

export type Team = 0 | 1 | 2; // ours, theirs, their keeper
/** What one of ours does when he is not on the ball. */
export type Job = "behind" | "wing" | "pocket" | "near" | "far" | "edge" | "support" | "still";
export interface SpecMan { team: Team; num: string; look: number; x: number; z: number; job?: Job; wait?: number; slot?: number; mid?: boolean; wall?: boolean }
export interface Spec { kind: string; seed: number; men: SpecMan[]; ball: string; deep: number; line: number; free?: boolean; plan: (string | "shot")[][]; par: number }
export interface Level { react: number; press: number; top: number; close: number; tackle: number; keepReact: number; keepSpeed: number; stretch: number; steal: number; loose: number; /** how much further off a man out wide he stands, so a cross can be hit */ stand: number }
export const LEVELS: Record<string, Level> = {
  easy: { react: 0.5, press: 4.1, top: 6.1, close: 0.3, tackle: 0.85, keepReact: 0.42, keepSpeed: 3.3, stretch: 2.55, steal: 0.34, loose: 2.1, stand: 1.3 },
  normal: { react: 0.4, press: 4.8, top: 6.7, close: 0.5, tackle: 0.6, keepReact: 0.36, keepSpeed: 3.8, stretch: 2.7, steal: 0.24, loose: 1.75, stand: 1.1 },
  hard: { react: 0.27, press: 5.9, top: 7.3, close: 0.9, tackle: 0.36, keepReact: 0.28, keepSpeed: 4.5, stretch: 3, steal: 0.08, loose: 1.05, stand: 0.4 },
};
export type Task = "press" | "mark" | "lane" | "cover" | "track" | "cut" | "lunge" | "down" | "wall" | "";
export interface Act { k: string; t0: number; left?: boolean; x?: number; y?: number; z?: number; hold?: boolean }
export interface Man {
  team: Team; num: string; look: number; x: number; z: number; vx: number; vz: number; yaw: number; phase: number; top: number; act: Act | null; off: boolean; wall: boolean;
  /* ours */ job: Job; st: number; since: number; wait: number; to: [number, number][]; at: number; side: number; tell: number;
  /* theirs */ slot: number; mid: boolean; task: Task; mark: number; down: number; cutAt: number; cutX: number; cutZ: number; fooled: boolean;
}
/** What a defender has to go on: the ball and our men as they were. */
interface Sight { bx: number; bz: number; holder: number; recv: number; on: number; men: Float64Array }
export interface Shot { cross: number; x: number; y: number; saved: boolean; keepT: number; keepX: number; keepY: number; block: boolean; corner: number; frame: boolean }
export interface World {
  t: number; men: Man[]; spec: Spec; lvl: Level; ball: { x: number; y: number; z: number; roll: number; turn: number };
  holder: number; gotT: number; stun: number; path: Pt[] | null; pathT: number; from: number; kick: Kick | null; first: boolean;
  cutter: number; recv: number; meetT: number; meet: Pt | null; how: string; touch: number; got: number; line: number; near: number; lane: number; beaten: number;
  queued: Kick | null; wind: number; over: string; overT: number; shot: Shot | null; offZ: number; tk: number; past: Sight[];
}
const hyp = Math.hypot, clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v)), ACC = 6.8;
/** Ticks from the line being ready to the boot on the ball. */
export const WIND = 6;

export function deal(spec: Spec, lvl: Level): World {
  const men: Man[] = spec.men.map((m, i) => ({ team: m.team, num: m.num, look: m.look, x: m.x, z: m.z, vx: 0, vz: 0, yaw: m.team ? 0 : Math.PI, phase: m.x * 3 + m.z, top: m.team ? lvl.top : 7.6, act: null, off: false, wall: !!m.wall, job: m.job ?? "still", st: 0, since: 0, wait: m.wait ?? 0.3, to: [], at: 0, side: (i % 2) * 2 - 1, tell: 0, slot: m.slot ?? 0, mid: !!m.mid, task: m.wall ? "wall" : "", mark: -1, down: 0, cutAt: -1, cutX: 0, cutZ: 0, fooled: false }));
  const h = spec.men.findIndex((m) => m.team === 0 && m.num === spec.ball), b = men[h]!;
  return { t: 0, men, spec, lvl, ball: { x: b.x + (spec.free ? 0.85 : 0.3), y: R, z: b.z - (spec.free ? 1.15 : 0.6), roll: 0, turn: 0 }, holder: h, gotT: 0, stun: 0, path: null, pathT: 0, from: h, kick: null, first: false, cutter: -1, recv: -1, meetT: 0, meet: null, how: "", touch: 0, got: 0, line: spec.line, near: -1, lane: -1, beaten: 0, queued: null, wind: 0, over: "", overT: 0, shot: null, offZ: 0, tk: 0, past: [] };
}
export const clone = (w: World): World => ({ ...w, men: w.men.map((m) => ({ ...m })), ball: { ...w.ball }, past: w.past.slice() });

/** How long a man needs to get somewhere from the run he is already on: he has to stop and turn first. */
export function eta(m: Man, x: number, z: number, top = m.top): number {
  const dx = x - m.x, dz = z - m.z; let d = hyp(dx, dz), t = 0;
  if (d < 0.05) return 0;
  let u = (m.vx * dx + m.vz * dz) / d;
  t += (Math.abs(m.vx * dz - m.vz * dx) / d / ACC) * 0.45;
  if (u < 0) { t += -u / (ACC * 1.3); d += (u * u) / (2.6 * ACC); u = 0; }
  u = Math.min(u, top);
  const t1 = (top - u) / ACC, d1 = ((u + top) / 2) * t1;
  return d <= d1 ? t + (-u + Math.sqrt(u * u + 2 * ACC * d)) / ACC : t + t1 + (d - d1) / top;
}
function go(m: Man, x: number, z: number, speed: number, arrive = true): void {
  const dx = x - m.x, dz = z - m.z, d = hyp(dx, dz), s = d < 0.04 ? 0 : arrive ? Math.min(speed, Math.sqrt(10 * d)) : speed;
  const wx = d ? (dx / d) * s : 0, wz = d ? (dz / d) * s : 0; let ax = wx - m.vx, az = wz - m.vz;
  const a = hyp(ax, az), cap = (hyp(wx, wz) < hyp(m.vx, m.vz) ? ACC * 1.5 : ACC * 1.05) * DT;
  if (a > cap) { ax *= cap / a; az *= cap / a; }
  m.vx += ax; m.vz += az;
}
const stop = (m: Man): void => go(m, m.x, m.z, 0);
const turnTo = (m: Man, yaw: number, rate: number): void => { let d = yaw - m.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); m.yaw += clamp(d, -rate * DT, rate * DT); };

/** Their last man but one (the keeper counts), or the ball if it is deeper: the offside line. */
export function offsideLine(w: World): number {
  let a = 99, b = 99;
  for (const m of w.men) if (m.team) { if (m.z < a) { b = a; a = m.z; } else if (m.z < b) b = m.z; }
  return Math.min(b, w.ball.z);
}

/* ---------------------------------------------------------------- the ball is played */

function meetFor(w: World, m: Man, wait = 0): { t: number; p: Pt } | null {
  if (!w.path) return null;
  const now = w.t - w.pathT; let best: { t: number; p: Pt } | null = null, cost = 1e9;
  for (let i = Math.max(0, now); i < w.path.length; i += 2) {
    const p = w.path[i]!, t = (i - now) * DT;
    if (t > (best ? (best.t - w.t) * DT : 9) + 1.2) break;
    if (p.y > 2.35 || Math.abs(p.x) > 26 || p.z < 0.3) continue;
    if (eta(m, p.x, p.z) + wait > t + 0.02) continue;
    const a = hyp(m.vx, m.vz), d = hyp(p.x - m.x, p.z - m.z) || 1, c = a > 2.5 && d > 0.7 ? (m.vx * (p.x - m.x) + m.vz * (p.z - m.z)) / (a * d) : 1;
    // He goes where the line ended: that is where he was asked to be.
    const e = w.kick ? hyp(p.x - w.kick.x, p.z - w.kick.z) : 0, k = t * 0.4 + e * 0.3 + 0.55 * (1 - c) * Math.min(1, a / 6);
    if (k < cost) { cost = k; best = { t: w.t + i - now, p }; }
  }
  return best;
}
function receivers(w: World): void {
  let best = 1e9; w.recv = -1; w.meet = null;
  w.men.forEach((q, j) => {
    if (q.team !== 0 || (j === w.from && w.t - w.pathT < 40)) return;
    const p = meetFor(w, q), c = p ? p.t + (w.kick ? 14 * hyp(p.p.x - w.kick.x, p.p.z - w.kick.z) : 0) : 0;
    if (p && c < best) { best = c; w.recv = j; w.meetT = p.t; w.meet = p.p; }
  });
}
export function doKick(w: World, k: Kick): void {
  const i = w.holder >= 0 ? w.holder : w.recv, m = w.men[i]!, b = w.ball;
  w.first = w.holder < 0;
  w.path = strike(b.x, b.y, b.z, k); w.pathT = w.t; w.kick = k; w.from = i; w.holder = -1; w.queued = null; w.wind = 0; w.touch++; w.recv = -1; w.meet = null; w.cutter = -1;
  const left = (k.x - b.x) * Math.cos(m.yaw) - (k.z - b.z) * Math.sin(m.yaw) > 0;
  m.act = { k: k.head ? "head" : b.y > 0.45 ? "volley" : k.type === "shot" ? "shoot" : "pass", t0: w.t, left: !left, x: k.x, z: k.z, y: b.y };
  const L = offsideLine(w); w.offZ = L;
  for (const q of w.men) { q.cutAt = -1; q.off = q.team === 0 && q !== m && q.z < L - 0.2 && q.z < 52; }
  if (k.type === "shot") return shoot(w, k);
  // He plays it and goes: the other half of a one-two.
  if (m.job !== "still" && m.job !== "support" && k.type === "pass" && k.z < b.z + 1 && hyp(k.x - b.x, k.z - b.z) < 17) giveAndGo(w, m);
  receivers(w);
}
function shoot(w: World, k: Kick): void {
  const path = w.path!, L = w.lvl; let c = path.findIndex((p) => p.z <= 0); if (c < 0) c = path.length - 1;
  const p = path[c]!, g = w.men.find((m) => m.team === 2)!, j = Math.max(1, path.findIndex((q) => q.z <= g.z)), q = path[j]!;
  // Wrong footed, or not set yet, he starts late.
  const wrong = Math.sign(q.x - g.x) !== Math.sign(g.vx) ? Math.abs(g.vx) : 0, t = j * DT;
  const reach = 0.5 + Math.min(L.stretch - 0.5, L.keepSpeed * Math.max(0, t - L.keepReact - wrong / 13));
  const on = Math.abs(p.x) < 3.66 - R * 0.6 && p.y < 2.44 - R * 0.6 && p.z <= 0, frame = !on && Math.abs(p.x) < 3.85 && p.y < 2.65 && p.z <= 0.1;
  const saved = on && q.y < 2.75 && hyp((q.x - g.x) / reach, Math.max(0, q.y - 1.05) / 1.75) < 1;
  for (const m of w.men) if (m.wall) m.act = { k: "jump", t0: w.t + 7 + (m.look % 3) };
  w.shot = { cross: c, x: p.x, y: p.y, saved, keepT: j, keepX: q.x, keepY: q.y, block: false, corner: on && hyp(Math.abs(p.x) - 2.96, p.y - 1.74) < 0.6 ? Math.sign(p.x) : 0, frame };
  void k;
}
function end(w: World, why: string): void { if (!w.over) { w.over = why; w.overT = w.t; } }

/* ---------------------------------------------------------------- our men: runs you can see coming */

/**
 * A run has three parts, always the same, so it can be read and timed: he stands off his man (st 0), he points (st 1: `tell` fills in
 * half a second, the arrows on the grass), he goes (st 2). If nobody finds him he holds his run on the line (st 3), jogs back
 * (st 4) and goes again through whichever gap is biggest then. So a chance missed comes round again until the defenders arrive.
 */
const TELL = 0.5;
function giveAndGo(w: World, m: Man): void {
  // Past the nearest of them, on the side with more room.
  let n: Man | null = null, nd = 1e9;
  for (const q of w.men) if (q.team === 1 && !q.wall && q.z < m.z + 0.5) { const d = hyp(q.x - m.x, q.z - m.z); if (d < nd) { nd = d; n = q; } }
  const s = n && nd < 7 ? (Math.sign(m.x - n.x) || 1) : Math.sign(w.kick!.x - m.x) * -1 || 1, x = clamp((n && nd < 7 ? n.x : m.x) + s * 2.5, -17, 17), z = m.z;
  m.job = "behind"; m.to = [[x, z - 5], [clamp(x * 0.8, -12, 12), Math.max(8, z - 15)]]; m.at = 0; m.st = 2; m.since = 0; m.tell = 1; m.side = s;
}
function gaps(w: World, m: Man): { x: number; wide: number } {
  const xs = w.men.filter((q) => q.team === 1 && !q.mid && !q.wall).map((q) => q.x).sort((a, b) => a - b), all = [-17, ...xs, 17];
  let best = { x: m.x, wide: 0 }, s = -1e9;
  for (let i = 1; i < all.length; i++) { const wide = Math.min(11, all[i]! - all[i - 1]!), x = clamp((all[i]! + all[i - 1]!) / 2, -12, 12), v = wide - Math.abs(x - m.x) * 0.45 - Math.abs(x) * 0.25; if (v > s) { s = v; best = { x, wide }; } }
  return best;
}
/** The ball is at somebody's feet, or will be in a moment: he can see the pass, so a run is worth making. */
const canPlay = (w: World): boolean => w.holder >= 0 ? w.t - w.gotT > 2 || w.touch === 0 : w.recv >= 0 && !w.shot && (w.meetT - w.t) * DT < 0.75;
function run(w: World, m: Man, i: number): void {
  const b = w.ball, off = offsideLine(w), on = canPlay(w) && !w.shot, wide = Math.abs(w.meet?.x ?? b.x) > 11 && (w.meet?.z ?? b.z) < 24;
  m.since++; const s = m.since * DT, set = (st: number): void => { m.st = st; m.since = 0; };
  const show = (): boolean => { m.tell = clamp(s / TELL, 0, 1); return s >= TELL; };
  const dash = (top: number): boolean => { const p = m.to[m.at]!, last = m.at === m.to.length - 1; go(m, p[0], p[1], top, last && p[1] < 9); if (hyp(m.x - p[0], m.z - p[1]) < (last ? 0.5 : 1.5)) { if (last) return true; m.at++; } return false; };
  const held = w.holder >= 0 || (w.recv >= 0 && w.recv !== i);
  if (m.st === 2 && m.job !== "near" && m.job !== "far" && m.job !== "edge") {
    // He times it: still onside when the ball is hit, or he bends his run along the line.
    if (held && m.z + m.vz * 0.16 < off + 0.35 && m.z > off - 1) set(3);
    else { m.tell = 1; if (dash(m.top)) { m.tell = 0; set(w.holder >= 0 && m.z < off ? 4 : 5); } return; }
  }
  if (m.st === 3) { m.tell = Math.max(0, 1 - s / 0.4); go(m, m.x + (Math.sign(m.vx) || m.side) * 2, off + 0.35, 4.6); if (s > 0.45) set(4); return; }
  if (m.st === 4) { m.tell = 0; go(m, m.x + m.side * 0.6, off + 2.6, 4.8); if (m.z > off + 2 || s > 1.4) { m.side = -m.side; m.wait = 0.25; set(0); } return; }
  switch (m.job) {
    case "behind": {
      const g = gaps(w, m), from = clamp(g.x + m.side * 3, -14, 14);
      if (m.st === 1) { go(m, from, off + 2.2, 2.2); const z = off; m.to = [[g.x, z - 1.8], [clamp(g.x * 0.6 - m.side * 0.8, -6, 6), Math.max(8, z - 11)]]; m.at = 0; if (show()) set(2); return; }
      m.tell = 0; go(m, from, off + 2.3, 4); if (m.st !== 0) set(0);
      if (on && s > m.wait && hyp(m.x - from, m.z - off - 2.3) < 2.4 && !wide) set(1);
      return;
    }
    case "wing": {
      const x = Math.sign(m.x || m.side) * 15.5;
      if (m.st === 1) { go(m, x, off + 2, 2); m.to = [[x * 1.02, off - 2], [x * 0.98, Math.max(7, off - 11)]]; m.at = 0; if (show()) set(2); return; }
      m.tell = 0; go(m, x, Math.max(off + 2.2, b.z - 10), 4.6); if (m.st !== 0) set(0);
      if (on && s > m.wait && m.z < off + 5) set(1);
      return;
    }
    case "near": case "far": case "edge": {
      // In the box for a cross: he waits outside it until it is coming, then arrives as the ball does.
      const sx = Math.sign(w.meet && wide ? w.meet.x : b.x) || 1, spot: [number, number] = m.job === "near" ? [sx * 2.2, 5.6] : m.job === "far" ? [-sx * 2.6, 6.2] : [sx * 0.6, 12.5], lz = Math.max(spot[1], off + 0.3);
      if (!wide) { m.tell = 0; go(m, m.job === "edge" ? spot[0] * 3 : spot[0] * 2.2, Math.max(off + (m.job === "edge" ? 6 : 1.4), 12), 4.4); set(0); return; }
      if (m.st === 1) { go(m, spot[0] * 1.8, Math.max(off + 0.6, spot[1] + 6.5), 3.4); m.to = [[spot[0], lz]]; m.at = 0; if (show()) set(2); return; }
      if (m.st === 2) { m.tell = 1; m.to = [[spot[0], lz]]; if (dash(7)) { m.tell = 0; if (w.holder >= 0 && s > 1.5) set(5); } return; }
      if (m.st === 5) { m.tell = 0; go(m, spot[0] * 1.6, spot[1] + 6.5, 4.6); if (s > 1) { m.wait = 0.1; set(0); } return; }
      m.tell = 0; go(m, spot[0] * 1.8, Math.max(off + 0.6, spot[1] + 6.5), 5.4);
      if (on && s > m.wait) set(1);
      return;
    }
    case "pocket": {
      // Between their lines: he looks for the spot with nobody near it and nobody in the way.
      if (m.since % 30 === 1 || !m.to.length) {
        let best = -1e9; const cz = clamp(b.z - 9, off + 3, 32);
        for (let a = 0; a < 9; a++) { const x = clamp(b.x * 0.5 + ((a % 3) - 1) * 5.5, -13, 13), z = Math.max(off + 2, cz + (Math.floor(a / 3) - 1) * 3.4); let near = 9; for (const q of w.men) if (q.team === 1) near = Math.min(near, hyp(q.x - x, q.z - z), 1.4 * seg(b.x, b.z, x, z, q.x, q.z) + 1); const v = Math.min(5, near) - 0.22 * hyp(x - m.x, z - m.z) - 0.05 * Math.abs(x); if (v > best) { best = v; m.to = [[x, z]]; m.at = 0; } }
      }
      const p = m.to[0]!, d = hyp(p[0] - m.x, p[1] - m.z); m.tell = on && d > 1.8 ? Math.min(1, m.tell + 0.05) : Math.max(0, m.tell - 0.06); go(m, p[0], p[1], 4.4); return;
    }
    case "support": { m.tell = 0; const s0 = Math.sign(m.x - b.x) || m.side; go(m, clamp(b.x + s0 * 7, -20, 20), b.z + 4.5, 4.2); return; }
    default: m.tell = 0; stop(m);
  }
}
function seg(ax: number, az: number, bx: number, bz: number, px: number, pz: number): number { const dx = bx - ax, dz = bz - az, u = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); return hyp(ax + dx * u - px, az + dz * u - pz); }

/* ---------------------------------------------------------------- their men */

/** What their eyes give them now: `react` seconds old, with each man carried on the way he was going. */
function sightOf(w: World): { bx: number; bz: number; c: number; on: number; men: { x: number; z: number; vx: number; vz: number }[]; fly: boolean } {
  const s = w.past[Math.max(0, w.past.length - 1 - Math.round(w.lvl.react * 60))]!, seen = w.path !== null && (w.t - w.pathT) * DT >= w.lvl.react, a = w.lvl.react * 0.7;
  const men = w.men.map((m, i) => m.team ? { x: m.x, z: m.z, vx: m.vx, vz: m.vz } : { x: s.men[i * 4]! + s.men[i * 4 + 2]! * a, z: s.men[i * 4 + 1]! + s.men[i * 4 + 3]! * a, vx: s.men[i * 4 + 2]!, vz: s.men[i * 4 + 3]! });
  // Once he has seen it struck he can read its flight, as anyone can.
  if (seen && !w.shot) { const e = w.meet ?? w.path![Math.min(w.path!.length - 1, w.t - w.pathT + 40)]!; return { bx: e.x, bz: e.z, c: w.recv, on: -1, men, fly: true }; }
  return { bx: s.bx, bz: s.bz, c: s.holder >= 0 ? s.holder : s.recv, on: s.on, men, fly: false };
}
/** How much they fear one of ours: near goal, running at it, and with nobody near him. */
function fear(w: World, e: { x: number; z: number; vx: number; vz: number }): number {
  let near = 8; for (const q of w.men) if (q.team === 1 && !q.down) near = Math.min(near, hyp(q.x - e.x, q.z - e.z));
  return clamp(36 - hyp(e.x, e.z), 0, 36) * 0.12 + clamp(-e.vz, 0, 8) * 0.22 + near * 0.28 - Math.abs(e.x) * 0.05;
}
/** Ten times a second each of them is given one thing to do. */
function organise(w: World, s: ReturnType<typeof sightOf>): void {
  const L = w.lvl, b = { x: s.bx, z: s.bz }, c = s.c >= 0 ? s.men[s.c]! : { x: b.x, z: b.z, vx: 0, vz: 0 };
  const theirs = w.men.map((m, i) => ({ m, i })).filter((q) => q.m.team === 1 && !q.m.wall && !q.m.down), loose = theirs.filter((q) => q.m.task !== "cut" && q.m.task !== "lunge");
  for (const q of loose) { q.m.mark = -1; q.m.task = "cover"; }
  /* One goes to the ball: the man who can be there first, goal side. */
  const was = w.near; let bestE = 1e9; w.near = -1;
  const px = s.fly ? b.x : c.x, pz = (s.fly ? b.z : c.z) - 0.9;
  for (const q of loose) {
    const ahead = pz - w.line, e = eta(q.m, px, pz) - (q.i === was ? 0.3 : 0) + (q.m.mid ? 0 : clamp((ahead - 5) * 0.16, 0, 1.6)) + (q.m.z > pz + 2 ? 0.5 : 0);
    if (e < bestE) { bestE = e; w.near = q.i; }
  }
  if (w.near >= 0) w.men[w.near]!.task = "press";
  /* The back line picks up the men who can hurt them, the most feared first. */
  const ours = s.men.map((e, i) => ({ e, i, f: w.men[i]!.team === 0 && i !== s.c ? fear(w, e) : -1 })).filter((q) => q.f > 0).sort((a, z) => z.f - a.f);
  const free = loose.filter((q) => q.i !== w.near), backs = free.filter((q) => !q.m.mid), mids = free.filter((q) => q.m.mid);
  const left = new Set(backs.map((q) => q.i));
  // Two at the back are never both dragged away: one always stays to cover the space.
  for (const o of ours) {
    if (left.size <= (backs.length >= 3 ? 1 : 0) || o.e.z > w.line + 7.5) continue;
    let k = -1, d = 8.5; for (const i of left) { const q = w.men[i]!, n = hyp((q.x - o.e.x) * 1.1, (q.z - o.e.z) * 0.7); if (n < d) { d = n; k = i; } }
    if (k >= 0) { const q = w.men[k]!; q.mark = o.i; q.task = o.e.vz < -3.6 && o.e.z < w.line + 2 ? "track" : "mark"; left.delete(k); }
  }
  /* The midfield man who is not pressing stands in the way of the pass they fear most, as the pitch looks to him. */
  w.lane = ours.find((o) => o.e.z > w.line - 3 && o.e.z < b.z - 2 && !loose.some((q) => q.m.mark === o.i && q.m.task === "track"))?.i ?? -1;
  for (const q of mids) { q.m.task = w.lane >= 0 ? "lane" : "cover"; q.m.mark = w.lane; }
}
/** Our man has his body between him and the ball: he cannot go through him. */
function inFront(w: World, m: Man, q: Pt): boolean {
  if (w.recv < 0) return false; const r = w.men[w.recv]!, a = hyp(q.x - m.x, q.z - m.z), b = hyp(q.x - r.x, q.z - r.z);
  return b < a && seg(m.x, m.z, q.x, q.z, r.x, r.z) < 0.75;
}
function defend(w: World): void {
  const L = w.lvl, s = sightOf(w), b = { x: s.bx, z: s.bz }, c = s.c >= 0 ? s.men[s.c]! : { x: b.x, z: b.z, vx: 0, vz: 0 }, now = w.t - w.pathT;
  if (w.t % 6 === 0 || (s.fly && now === Math.ceil(L.react * 60))) organise(w, s);
  /* The line: up when the ball is under pressure or goes back, off when nobody is on it, never deeper than the six-yard box. */
  const p = w.near >= 0 ? w.men[w.near]! : null, tight = !!p && hyp(p.x - c.x, p.z - c.z) < 3.4 && p.z < c.z + 0.3, back = s.fly && w.kick !== null && w.kick.z > w.path![0]!.z + 1;
  const want = clamp(b.z - w.spec.deep + (tight || back ? 1.6 : -2.4), 5.5, w.spec.line + 2.5);
  w.line += clamp(want - w.line, -(tight ? 3 : 4.6) * DT, (back ? 3.2 : 2.3) * DT);
  w.men.forEach((m, i) => {
    if (m.team !== 1) return;
    if (m.wall) { stop(m); return; }
    if (m.down) { m.task = "down"; if (--m.down === 0) m.task = ""; go(m, m.x, m.z, 0); return; }
    /* A ball he has seen struck: can he be there first? */
    if (s.fly && !w.shot) {
      if (m.task !== "lunge" && m.task !== "cut" && (now + i) % 3 === 0) {
        // Only the man best placed leaves his job for it; the others hold the shape.
        let hit = -1, miss = -1, last = w.meet ? w.meetT - w.pathT + 1 : 999, short = 9;
        for (let j = now; j < Math.min(w.path!.length, last); j += 2) {
          const q = w.path![j]!; if (q.y > 1.9) continue;
          const d = hyp(q.x - m.x, q.z - m.z); if (d > 12) continue;
          const e = eta(m, q.x, q.z) - (j - now) * DT;
          if (e <= -L.steal && !inFront(w, m, q)) { hit = j; break; }
          if (q.y < 0.7 && d < 2.6 && e < short) { short = e; miss = j; }
        }
        if (hit >= 0 && w.cutter >= 0 && w.cutter !== i && w.men[w.cutter]!.task === "cut") { if (w.men[w.cutter]!.cutAt <= w.pathT + hit) hit = -1; else w.men[w.cutter]!.task = "cover"; }
        if (hit >= 0) { w.cutter = i; const q = w.path![hit]!; m.task = "cut"; m.cutAt = w.pathT + hit; m.cutX = q.x; m.cutZ = q.z; }
        // He thinks he can, and he cannot: he goes to ground and is out of it for a moment. That is a man beaten.
        else if (miss >= 0 && short > 0.05 && short < 0.3 && (i === w.near || m.mid)) { const q = w.path![miss]!; m.task = "lunge"; m.cutAt = w.pathT + miss; m.cutX = q.x; m.cutZ = q.z; }
      }
      if (m.task === "cut" || m.task === "lunge") {
        const t = (m.cutAt - w.t) * DT;
        if (m.task === "lunge" && t <= 0.17 && !m.act) m.act = { k: "tackle", t0: m.cutAt };
        if (m.task === "lunge" && t <= 0) { m.down = 46; m.fooled = true; w.beaten++; return; }
        go(m, m.cutX, m.cutZ, clamp(hyp(m.cutX - m.x, m.cutZ - m.z) / Math.max(0.04, t), 1, m.top), false); return;
      }
    } else if (m.task === "cut" || m.task === "lunge") m.task = "cover";
    const k = m.mark >= 0 ? s.men[m.mark]! : null;
    if (m.task === "press") {
      // Goal side, a step toward the man they fear, so that way is shut too; quick to get there, then careful, then in.
      const f = w.lane >= 0 ? s.men[w.lane]! : { x: 0, z: 0 }, gx = -c.x, gz = -c.z, gl = hyp(gx, gz) || 1, fx = f.x - c.x, fz = f.z - c.z, fl = hyp(fx, fz) || 1;
      const ux = (gx / gl) * 0.72 + (fx / fl) * 0.42, uz = (gz / gl) * 0.72 + (fz / fl) * 0.42, ul = hyp(ux, uz) || 1, d = hyp(c.x - m.x, c.z - m.z);
      const wing = clamp((Math.abs(c.x) - 9) / 4, 0, 1) * L.stand, gap = s.on >= 0 ? clamp(2.5 + wing - (s.on * DT + L.react) * L.close * 1.3, 0.55, 3.8) : 1.5 + wing * 0.5;
      // Beaten, he runs for his own goal first and turns after.
      if (m.z > c.z + 0.6) { go(m, c.x * 0.8, c.z - 3, m.top, false); return; }
      go(m, c.x + (ux / ul) * gap, c.z + (uz / ul) * gap, d > 3.6 ? L.press : L.press * 0.62); return;
    }
    if (m.task === "track" && k) { const e = Math.max(2.4, k.z - 1.3); go(m, k.x * 0.92 + k.vx * 0.15, e, m.top, false); return; }
    if (m.task === "mark" && k) {
      // Goal side and near enough to feel. A man out wide he gives a few yards, and shows him the line: the middle is what matters.
      const gl = hyp(k.x, k.z) || 1, out = clamp((Math.abs(k.x) - 9) / 5, 0, 1), g = L.loose + out * (2 + 2 * L.stand), bx = b.x - k.x, bz = b.z - k.z, bl = hyp(bx, bz) || 1, side = (1 - out) * clamp(1.9 - L.loose, 0, 0.5);
      go(m, k.x - (k.x / gl) * g + (bx / bl) * side - out * Math.sign(k.x) * 0.8, clamp(k.z - (k.z / gl) * g + (bz / bl) * side, Math.max(2.4, w.line - 0.6), w.line + 4), hyp(k.x - m.x, k.z - m.z) > 4 ? 5.4 : 4.2); return;
    }
    if (m.task === "lane" && k) { const ax = k.x + k.vx * 0.45 - b.x, az = k.z + k.vz * 0.45 - b.z, d = hyp(ax, az) || 1, l = Math.min(8, d * 0.5), x = b.x + (ax / d) * l, z = Math.max(w.line + 1.5, b.z + (az / d) * l); go(m, x, z, 4.3); return; }
    /* Nobody to mark: he covers the space, ball side, and behind the man who has gone to the ball. */
    const pr = p && p !== m && !p.mid, hole = pr ? p.slot : 0, x = m.slot * 0.86 + clamp(b.x, -18, 18) * 0.42 + (pr ? (hole - m.slot) * 0.28 : 0), deepX = Math.abs(b.x) > 11 && b.z < 16 ? m.slot * 0.55 : x;
    go(m, deepX, m.mid ? Math.max(w.line + 5, b.z - 8) : Math.max(2.4, w.line - (pr ? 1.2 : 0)), m.z > w.line + 2 ? m.top : 4.6);
  });
}
/** The keeper: on the line that splits the angle, off his goal by how far the ball is, set when he can be, out when somebody is through. */
function keep(w: World, g: Man): void {
  const L = w.lvl, flying = w.path !== null && !w.over, now = w.t - w.pathT;
  if (w.shot && !w.over) { const s = w.shot; if (now * DT > L.keepReact && !g.act) g.act = { k: "dive", t0: w.t, x: s.saved ? s.keepX : clamp(s.keepX, g.x - L.stretch * 0.86, g.x + L.stretch * 0.86), y: clamp(s.keepY, 0.25, 2.5), z: g.z, hold: s.saved }; stop(g); return; }
  if (w.over) { stop(g); return; }
  const s = w.past[Math.max(0, w.past.length - 1 - Math.round(L.keepReact * 60))]!, bx = s.bx, bz = Math.max(0.5, s.bz);
  if (flying && now * DT >= L.keepReact) {
    for (let j = now; j < Math.min(w.path!.length, w.meet ? w.meetT - w.pathT - 4 : 999); j += 2) {
      const p = w.path![j]!; if (p.z > 13 || Math.abs(p.x) > 15 || p.y > 2.6 || p.z < 0.4) continue;
      const t = (j - now) * DT; if (eta(g, p.x, p.z, 5.8) <= t + 0.06) { go(g, p.x, p.z, clamp(hyp(p.x - g.x, p.z - g.z) / Math.max(0.05, t), 0.5, 5.8), false); g.cutAt = j; return; }
    }
  }
  g.cutAt = -1;
  const a = hyp(bx + 3.66, bz), c = hyp(bx - 3.66, bz), gx = clamp(-3.66 + (7.32 * a) / (a + c), -3.4, 3.4), dx = bx - gx, d = hyp(dx, bz) || 1;
  let alone = s.on >= 0 && d < 19 && Math.abs(bx) < 12;
  if (alone) for (const m of w.men) if (m.team === 1 && !m.down && m.z < bz && Math.abs(m.x - (bx * m.z) / bz) < 2) { alone = false; break; }
  const out = clamp(d * 0.11, 0.7, 2.4) + (alone ? clamp((s.on * DT + 0.1) * 3.8, 0, Math.max(0, d - 5.5)) : 0);
  go(g, gx + (dx / d) * out, Math.max(0.5, (bz / d) * out), alone ? 4.8 : 3.8);
}

/* ---------------------------------------------------------------- one tick */

export function step(w: World): void {
  w.t++;
  const b = w.ball, ox = b.x, oz = b.z;
  if (w.over) { /* `after` finishes the ball's journey. */ }
  else if (w.path) { const p = w.path[Math.min(w.path.length - 1, w.t - w.pathT)]!; b.x = p.x; b.y = p.y; b.z = p.z; }
  else if (w.holder >= 0) { const m = w.men[w.holder]!, s = Math.sin(m.yaw), c = Math.cos(m.yaw), k = w.spec.free && !w.touch ? 0 : 0.22; b.x += (m.x + s * 0.6 - c * 0.3 - b.x) * k; b.z += (m.z + c * 0.6 + s * 0.3 - b.z) * k; b.y += (R - b.y) * 0.3; }
  const mv = hyp(b.x - ox, b.z - oz); b.roll += mv / 0.2; if (mv > 0.01) b.turn = Math.atan2(b.x - ox, b.z - oz) + Math.PI;
  const men = new Float64Array(w.men.length * 4); w.men.forEach((m, i) => { men[i * 4] = m.x; men[i * 4 + 1] = m.z; men[i * 4 + 2] = m.vx; men[i * 4 + 3] = m.vz; });
  w.past.push({ bx: b.x, bz: b.z, holder: w.holder, recv: w.recv, on: w.holder >= 0 ? w.t - w.gotT : -1, men }); if (w.past.length > 34) w.past.shift();

  w.men.forEach((m, i) => {
    if (m.team !== 0) return;
    if (w.over === "goal" && i === w.from) { go(m, m.x * 0.8, Math.max(4, m.z - 1), 1.6); return; }
    if (w.over) { m.tell = 0; go(m, m.x + m.vx, m.z + m.vz, Math.max(0, hyp(m.vx, m.vz) - 0.2), false); return; }
    if (i === w.holder) {
      // On the ball he walks it on, shielding it from the man closing him. The player never steers him.
      const still = w.spec.free && w.touch === 0, near = w.near >= 0 ? w.men[w.near]! : null; m.tell = 0;
      if (still && w.queued) { go(m, b.x - 0.3, b.z + 0.3, 4.6, false); return; }
      if (still) { stop(m); return; }
      let tx = -m.x * 0.5, tz = -Math.max(3, m.z - 3); const l = hyp(tx, tz) || 1; tx /= l; tz /= l; let v = w.t - w.gotT < w.stun * 60 ? 1 : 2.2;
      if (near) { const nx = m.x - near.x, nz = m.z - near.z, n = hyp(nx, nz) || 1, k = clamp((4 - n) / 3, 0, 1); tx += (nx / n) * k * 1.1; tz += (nz / n) * k * 0.8; v *= 1 - 0.55 * k; }
      go(m, m.x + tx * 3, m.z + tz * 3, v, false); return;
    }
    if (w.path && i === w.recv && w.meet) {
      if ((w.t - w.pathT) % 6 === 0 && w.meetT - w.t > 8 && eta(m, w.meet.x, w.meet.z) > (w.meetT - w.t) * DT + 0.1) { const p = meetFor(w, m); if (p) { w.meetT = p.t; w.meet = p.p; } }
      // Somebody is stepping in front of him: he does not wait for it, he goes to meet it.
      const th = w.cutter >= 0 ? w.men[w.cutter]! : null;
      if (th && th.task === "cut" && th.cutAt <= w.meetT && w.t - w.pathT > 15 && w.t % 4 === 0 && w.path) for (let j = w.t - w.pathT + 2; j < th.cutAt - w.pathT; j += 2) { const p = w.path[j]!; if (p.y < 1.9 && eta(m, p.x, p.z) <= (j - (w.t - w.pathT)) * DT) { w.meet = p; w.meetT = w.pathT + j; break; } }
      const left = Math.max(0.05, (w.meetT - w.t) * DT), sx = w.meet.x - m.x, sz = w.meet.z - m.z, d = hyp(sx, sz) || 1, hx = w.meet.x - (sx / d) * 0.45, hz = w.meet.z - (sz / d) * 0.45;
      m.tell = Math.max(0, m.tell - 0.1); if (m.st) { m.st = 0; m.since = 0; }
      go(m, hx, hz, clamp((hyp(hx - m.x, hz - m.z) / left) * 1.04, 0.2, m.top), left < 0.25); return;
    }
    if (w.spec.free && w.touch === 0) { stop(m); return; }
    run(w, m, i);
  });
  if (!w.over) { if (w.shot) for (const m of w.men) { if (m.team === 1) { if (m.down) m.down--; if (!m.wall) go(m, m.x, Math.max(2.4, m.z - 1), 2.5); } } else defend(w); } else for (const m of w.men) if (m.team === 1) { if (m.down) m.down--; stop(m); }
  for (const g of w.men) if (g.team === 2) keep(w, g);

  for (const m of w.men) {
    m.x += m.vx * DT; m.z += m.vz * DT;
    const s = hyp(m.vx, m.vz); m.phase += (Math.PI * 2 * s * DT) / (1.5 + 0.33 * s);
    const toBall = Math.atan2(b.x - m.x, b.z - m.z);
    if (m.team === 2) turnTo(m, clamp(toBall, -0.6, 0.6), 5);
    else if (m === w.men[w.holder]) turnTo(m, s > 1.2 ? Math.atan2(m.vx, m.vz) : Math.PI, 6);
    else if (m === w.men[w.recv] && w.meet && w.meetT - w.t < 16) turnTo(m, Math.PI + clamp(m.x * 0.05, -0.6, 0.6), 9);
    else if (s > 1.6 && !(m.team === 1 && s < 3.4)) turnTo(m, Math.atan2(m.vx, m.vz), 9);
    else turnTo(m, toBall, 5);
    if (m.act && m.act.k !== "dive" && w.t - m.act.t0 > (m.act.k === "tackle" ? 50 : 42)) m.act = null;
  }
  for (let i = 0; i < w.men.length; i++) for (let j = i + 1; j < w.men.length; j++) {
    const p = w.men[i]!, q = w.men[j]!, dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx) > 0.62 || Math.abs(dz) > 0.62) continue;
    const d = hyp(dx, dz) || 1, o = 0.62 - d; if (o > 0 && !p.wall && !q.wall) { p.x -= (dx / d) * o * 0.5; p.z -= (dz / d) * o * 0.5; q.x += (dx / d) * o * 0.5; q.z += (dz / d) * o * 0.5; }
  }
  if (!w.over) settle(w);
}
/** Who gets there. */
function settle(w: World): void {
  const b = w.ball, L = w.lvl;
  if (w.path) {
    const i = w.t - w.pathT;
    if (w.shot) {
      const s = w.shot;
      if (!s.block) for (const m of w.men) if (m.team === 1 && !m.down && i > 4 && b.y < (m.wall ? 1.85 + (m.act?.k === "jump" ? 0.42 : 0) : 1.6) && hyp(m.x - b.x, m.z - b.z) < 0.44) { s.block = true; m.act = { k: "block", t0: w.t }; w.path = off(w, m); w.pathT = w.t; return end(w, "blocked"); }
      if (s.saved && i >= s.keepT) return end(w, "saved");
      if (i >= s.cross) return end(w, s.saved ? "saved" : Math.abs(s.x) < 3.66 - R * 0.6 && s.y < 2.44 - R * 0.6 && b.z < 0.6 ? "goal" : s.frame ? "frame" : "wide");
      return;
    }
    if (Math.abs(b.x) > 26.2 || b.z < -0.2 || b.z > 55) return end(w, "out");
    // First to the ball has it: a man already at it, with his body in the way, is not robbed of it as it arrives.
    const mine = w.recv >= 0 && !w.men[w.recv]!.off ? hyp(w.men[w.recv]!.x - b.x, w.men[w.recv]!.z - b.z) : 9;
    for (const m of w.men) {
      if (m.team === 1 && mine < 1.1 && (m.task === "lunge" || mine < hyp(m.x - b.x, m.z - b.z) + 0.25)) continue;
      if (m.team === 0 || i < 7 || m.down || (m.team === 1 && i * DT < L.react && hyp(m.x - b.x, m.z - b.z) > 0.34)) continue; // he has not moved for it yet: only a ball hit straight at him
      if (b.y < (m.team === 2 ? 2.7 : 1.9) && hyp(m.x - b.x, m.z - b.z) < (m.team === 2 ? 0.95 : m.task === "cut" ? 0.62 : m.task === "lunge" ? 0.2 : 0.46)) { m.act = { k: m.team === 2 ? "gather" : "cut", t0: w.t }; w.from = w.men.indexOf(m); return end(w, m.team === 2 ? "keeper" : "cut out"); }
    }
    if (w.recv < 0 && i % 10 === 0) receivers(w);
    if (w.recv >= 0 && w.t >= w.meetT) {
      const m = w.men[w.recv]!;
      if (hyp(m.x - b.x, m.z - b.z) > 1.35) { receivers(w); if (w.recv < 0 || w.meetT <= w.t) { if (i > 200) end(w, "out"); } return; }
      if (m.off) { m.act = { k: "stop", t0: w.t }; return end(w, "offside"); }
      const how = b.y > 1.25 ? "head" : b.y > 0.45 ? "volley" : "feet", pv = w.path[Math.min(i, w.path.length - 1)]!.v; w.got++; w.how = how;
      if (w.queued) { const k = w.queued; return doKick(w, how === "head" ? { ...k, head: true } : k); }
      // Nothing drawn yet: he takes a touch, and a ball hit too hard takes him longer.
      w.tk = 0; w.holder = w.recv; w.recv = -1; w.path = null; w.meet = null; w.gotT = w.t; w.first = false; w.stun = how === "feet" ? 0.2 + clamp((pv - 9) * 0.06, 0, 0.6) : 0.55; m.act = { k: "take", t0: w.t };
      return;
    }
    if (i >= w.path.length - 1) end(w, "out");
    return;
  }
  if (w.holder >= 0) {
    const m = w.men[w.holder]!;
    // The leg goes back, then through it.
    if (w.queued && w.t - w.gotT >= w.stun * 60 && (!w.spec.free || w.touch || hyp(m.x - b.x, m.z - b.z) < 0.5) && ++w.wind >= WIND) return doKick(w, w.queued);
    if (w.spec.free && !w.touch) return;
    const n = w.near >= 0 ? w.men[w.near]! : null;
    w.tk = n && !n.down && hyp(n.x - b.x, n.z - b.z) < 1.05 ? w.tk + 1 : Math.max(0, w.tk - 1);
    if (n && w.tk >= L.tackle * 60) { n.act = { k: "tackle", t0: w.t }; w.path = off(w, n); w.pathT = w.t; w.from = w.near; m.act = null; end(w, "tackled"); }
  }
}
function off(w: World, m: Man): Pt[] {
  const b = w.ball, a = Math.atan2(b.x - m.x, 1) * 0.9;
  return strike(b.x, Math.max(R, b.y), b.z, { type: "pass", x: b.x + Math.sin(a) * 6 + (b.x > 0 ? 3 : -3), y: R, z: b.z + 7, bow: 0, power: 0.1 });
}
/** After a play is dead the ball still finishes what it was doing. */
export function after(w: World): void {
  const b = w.ball, i = w.t - w.pathT; if (!w.path) return;
  if (w.over === "cut out" || w.over === "keeper" || w.over === "saved") {
    const m = w.over === "cut out" ? w.men[w.from]! : w.men.find((q) => q.team === 2)!, s = w.over === "saved" && m.act?.k === "dive";
    const tx = s ? w.shot!.keepX : m.x + Math.sin(m.yaw) * 0.5, tz = s ? m.z + 0.35 : m.z + Math.cos(m.yaw) * 0.5, u = (w.t - w.overT) * DT;
    b.x += (tx - b.x) * 0.3; b.z += (tz - b.z) * 0.3; b.y = s ? Math.max(0.2, w.shot!.keepY - 5 * u * u) : w.over === "keeper" ? b.y + (0.9 - b.y) * 0.15 : R; return;
  }
  if (w.over === "goal") { const u = (w.t - w.overT) * DT, s = w.shot!; b.x = s.x + Math.sign(s.x) * Math.min(0.1, u); b.z = -Math.min(1.35, 1 - Math.exp(-u * 16)) - 0.1; b.y = Math.max(R, s.y - (u > 0.12 ? 4.6 * (u - 0.12) ** 2 : 0)); return; }
  if (w.over === "frame") { const u = (w.t - w.overT) * DT; b.z = 0.1 + 7 * u; b.y = Math.max(R, w.shot!.y - 4.9 * u * u); return; }
  const p = w.path[Math.min(w.path.length - 1, i)]!; b.x = p.x; b.y = p.y; b.z = Math.max(w.over === "offside" ? 0.3 : -3, p.z);
}
