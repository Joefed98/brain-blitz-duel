/**
 * The computer players for the clips. They hold the same stick a thumb would (a direction and how far), change it no quicker than a hand
 * can, and see the state late. The master plans by trying each nearby world in its head; the beginner goes for what is close and small.
 */
import { clone, DT, FEEL, hugOf, place, pullAt, rng, step, SUN, zoomOf, type Body, type Feel, type Move, type State } from "./play";

export interface Hand {
  name: string;
  /** How close it skims (screen px). */ gap: number;
  /** How far ahead it sees a fall coming (s). */ eyes: number;
  /** Seconds from eye to thumb, how unsteady the stick is, how quickly it can change it. */ late: number; shake: number; quick: number;
  /** Seconds between looks for something better to do, how many worlds it weighs up, how far it looks ahead (s). */ look: number; weigh: number; ahead: number;
  /** The biggest world it will go near, in its own sizes. */ dare: number;
  sling: boolean; moons: boolean; plain?: string; feel?: Feel;
}
export const MASTER: Hand = { name: "Master", gap: 7, eyes: 0.6, late: 0.05, shake: 0.03, quick: 14, look: 0.3, weigh: 9, ahead: 3.4, dare: 4, sling: true, moons: true };
export const GOOD: Hand = { name: "Good player", gap: 13, eyes: 0.55, late: 0.08, shake: 0.08, quick: 9, look: 0.6, weigh: 4, ahead: 2.6, dare: 2.4, sling: true, moons: false };
export const BEGINNER: Hand = { name: "Beginner", gap: 22, eyes: 0.46, late: 0.1, shake: 0.13, quick: 6, look: 1, weigh: 2, ahead: 1.5, dare: 1.7, sling: false, moons: false };

export interface Plan { id: number; side: number; swept: number; last: number; since: number }
const wrap = (a: number) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
const find = (s: State, id: number) => s.bodies.find((b) => b.id === id && b.m > 0);

/** Where to push now to carry out the plan. */
export function steer(s: State, p: Plan, gap: number, next: Body | null, keepOn: boolean, f: Feel, noSling = false): Move & { over?: boolean } {
  const b = find(s, p.id); if (!b || b.st === 3) return { ax: 0, ay: 0, over: true };
  const z = s.z, dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy) * z, sp = Math.max(Math.hypot(s.vx, s.vy) * z, 200);
  if (b.r <= s.r || b.shot) { // Small enough: meet it. A rock to carry: come alongside, at its speed.
    const t = Math.min(1.6, d / sp), X = b.x + (b.st < 2 ? b.vx * t : b.vx * 0.4) , Y = b.y + (b.st < 2 ? b.vy * t : b.vy * 0.4); let ax = (X - s.x) * z / t - s.vx * z * 0.55, ay = (Y - s.y) * z / t - s.vy * z * 0.55;
    const l = Math.hypot(ax, ay) || 1, o = avoid(s, p.id, gap); ax = ax / l + o.ax; ay = ay / l + o.ay; const m = Math.max(1, Math.hypot(ax, ay)); return { ax: ax / m, ay: ay / m };
  }
  const rho = (b.r + s.r) * z, g = d - rho, ux = dx / (d / z), uy = dy / (d / z); // u: towards it
  const tx = uy * p.side, ty = -ux * p.side, rvx = (s.vx - b.vx) * z, rvy = (s.vy - b.vy) * z;
  if (g > f.band * 1.25) { // On the way: aim to pass its edge at the gap wanted, on the side wanted.
    const t = Math.min(1.8, Math.max(0, g) / sp), X = (b.x + b.vx * t - s.x) * z, Y = (b.y + b.vy * t - s.y) * z, D = Math.hypot(X, Y), want = rho + gap + 9, a = Math.atan2(Y, X) - p.side * Math.asin(Math.min(0.98, want / Math.max(want + 1, D)));
    const now = Math.atan2(s.vy, s.vx), off = wrap(a - now), o = avoid(s, p.id, gap); const aim = a + (sp > 230 ? Math.max(-0.7, Math.min(0.7, off * 0.8)) : 0);
    let ax = Math.cos(aim) + o.ax, ay = Math.sin(aim) + o.ay; const m = Math.max(1, Math.hypot(ax, ay)); return { ax: ax / m, ay: ay / m };
  }
  const vt = rvx * tx + rvy * ty, vr = rvx * ux + rvy * uy, a = Math.atan2(-dy, -dx); // vr > 0: closing
  if (p.last > -9) p.swept += Math.abs(wrap(a - p.last)); p.last = a;
  // Off along the line to the next world, once pointing that way.
  if (!keepOn && next && p.swept > 0.5) { const na = Math.atan2(next.y - s.y, next.x - s.x), off = Math.abs(wrap(na - Math.atan2(rvy, rvx))); if (off < 0.35 || p.swept > 5.2) return { ax: Math.cos(na), ay: Math.sin(na), over: true }; }
  const P = pullAt(b.r * z, g, f), H = noSling || g > f.band ? { x: 0, y: 0 } : hugOf(s, b, g, ux * P, uy * P, f), need = (vt * vt) / d + 26 * (g - gap) - 9.5 * vr - P - Math.hypot(H.x, H.y), inn = Math.max(-1, Math.min(1, need / f.push)), along = Math.sqrt(Math.max(0, 1 - inn * inn)) * (vt < f.cruise * 0.98 ? 1 : 0.15);
  const o = avoid(s, p.id, gap); return { ax: ux * inn + tx * along + o.ax * 0.6, ay: uy * inn + ty * along + o.ay * 0.6 };
}
/** Keep off any other world too big to eat. */
function avoid(s: State, not: number, gap: number): Move {
  let ax = 0, ay = 0; const z = s.z, sp = Math.hypot(s.vx, s.vy) * z;
  for (const b of s.bodies) { if (b.m <= 0 || b.id === not || b.r <= s.r || b.st) continue; const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy); const g = (d - b.r - s.r) * z; if (g > 70 + sp * 0.18) continue; const clos = ((s.vx - b.vx) * dx + (s.vy - b.vy) * dy) / d * z, k = Math.max(0, 1.5 - g / 60) + Math.max(0, clos / Math.max(30, g) - 1.6) * 0.8; if (k <= 0) continue; const side = Math.sign(-(dy) * s.vx + dx * s.vy) || 1; ax += (-dx / d) * k + (-dy / d) * side * k * -0.5; ay += (-dy / d) * k + (dx / d) * side * k * -0.5; }
  const l = Math.hypot(ax, ay); return l > 1.6 ? { ax: (ax / l) * 1.6, ay: (ay / l) * 1.6 } : { ax, ay }; void gap;
}

/** Ends of an imagined run: how much bigger, how fast, how far in, for the time it took. */
function worth(s0: State, s: State, bad: boolean, way: number) {
  const t = s.t - s0.t, r0 = Math.hypot(s0.x, s0.y), r1 = Math.hypot(s.x, s.y), sp = Math.hypot(s.vx, s.vy) * s.z;
  // Where you should be for your size: further in as you grow.
  const like = (r: number) => 3000 * (1 - Math.max(0, Math.log(r / 6) / Math.log(170 / 6)) ** 1.25), lag = (r: number, a: number) => Math.max(0, a - like(r)) / 900;
  return (Math.log(s.m / s0.m) + (sp * way - 200) * 0.0011 + s.carry.length * 0.13 - s0.carry.length * 0.13 - (lag(s.r, r1) - lag(s.r, r0)) * 0.35 + (s.done ? 2 : 0) - (bad ? 3 : 0)) / Math.max(0.7, t) ;
}

/** The next few moments, seen in the head: only the push and the pull of what is near. Returns where that ends and how near an edge it came. */
function glide(s: State, big: Body[], pushes: Move[], n: number, f: Feel, noSling = false): { x: number; y: number; vx: number; vy: number; gap: number } {
  const z = s.z; let x = s.x, y = s.y, vx = s.vx, vy = s.vy, low = 1e9;
  for (let i = 0; i < n; i++) {
    const p = pushes[Math.min(i, pushes.length - 1)]!; let gx = 0, gy = 0, depth = 0, by: Body | null = null, bg = f.band;
    for (const b of big) { const dx = b.x + b.vx * i * DT - x, dy = b.y + b.vy * i * DT - y, d = Math.hypot(dx, dy), gap = (d - b.r - s.r) * z; if (gap < low) low = gap; if (gap < bg) { bg = gap; by = b; } const g = pullAt(b.r * z, gap, f); gx += (dx / d) * g; gy += (dy / d) * g; depth = Math.max(depth, g / f.pull); }
    if (by && !noSling) { const h = hugOf({ x, y, vx, vy, z }, { ...by, x: by.x + by.vx * i * DT, y: by.y + by.vy * i * DT }, bg, gx, gy, f); gx += h.x; gy += h.y; }
    const l = Math.hypot(p.ax, p.ay); let sx = vx * z, sy = vy * z;
    if (l > 0.05) { const nx = p.ax / l, ny = p.ay / l, add = Math.min(f.push * l * DT, Math.max(0, f.cruise * l - (sx * nx + sy * ny))); sx += nx * add; sy += ny * add; const free = Math.max(0, 1 - depth * 2.2) * Math.min(1, (f.cruise * 1.25) / Math.max(1, Math.hypot(sx, sy))) ** 2, al = sx * nx + sy * ny, k = Math.min(1, f.turn * l * free * DT); sx -= (sx - nx * al) * k; sy -= (sy - ny * al) * k; }
    vx = (sx + gx * DT) / z; vy = (sy + gy * DT) / z; x += vx * DT; y += vy * DT;
  }
  return { x, y, vx, vy, gap: low };
}
const bigNear = (s: State, reach = 330) => s.bodies.filter((b) => b.m > 0 && !b.st && b.r > s.r && (Math.hypot(b.x - s.x, b.y - s.y) - b.r - s.r) * s.z < reach);
export interface Tick { ax: number; ay: number; tap: boolean }
export function player(hand: Hand, seed: number, first?: { id: number; side: number }) {
  const f = hand.feel ?? FEEL, rand = rng(seed * 13 + 7), queue: Move[] = [], lag = Math.round(hand.late / DT);
  let plan: Plan | null = first ? { ...first, swept: 0, last: -99, since: 0 } : null, nextLook = first ? 1e9 : 0, ax = 0, ay = 0, wob = 0, wobAt = 0, tapAt = -1, next: Body | null = null, idleTill = 0;
  const nearest = (s: State, n: number) => {
    const z = s.z, out: { b: Body; v: number }[] = [];
    for (const b of s.bodies) { if (b.m <= 0 || b.st === 3 || b.st === 4) continue; const q = b.r / s.r; if (b.k !== SUN && q > hand.dare) continue; if (b.shot && b.st === 0 && (!hand.moons || s.carry.length > 1 || q > 1)) { if (q > 1 || hand.moons) continue; } if (b.k === SUN && q > (hand.dare > 3 ? 1.9 : 1.5)) continue;
      const d = (Math.hypot(b.x - s.x, b.y - s.y) - b.r) * z; if (d > 1300) continue; if (q < 0.3 && b.k !== SUN && !b.shot) continue;
      const gain = b.shot && b.st === 0 ? 0.35 : q <= 1 ? 0.5 * q * q : 0.5 + 0.9 / q, turn = Math.abs(wrap(Math.atan2(b.y - s.y, b.x - s.x) - Math.atan2(s.vy, s.vx))), inn = (Math.hypot(s.x, s.y) - Math.hypot(b.x, b.y)) * z;
      out.push({ b, v: (gain + inn * 0.0004) / (0.7 + d / 300 + turn * 0.25) }); }
    return out.sort((p, q) => q.v - p.v).slice(0, n).map((q) => q.b);
  };
  const imagine = (s0: State, base: State, id: number, side: number): number => {
    const s = clone(base), p: Plan = { id, side, swept: 0, last: -99, since: s.t }, end = s.t + hand.ahead; let bad = false; const falls = s.falls;
    while (s.t < end) { const m = steer(s, p, hand.gap, null, true, f, hand.plain === "sling"); if (m.over) break; step(s, m, f, hand.plain); if (s.falls > falls) { bad = true; break; } if (s.done) break; if (p.swept > 4.4) break; }
    let way = -0.3; const vv = Math.hypot(s.vx, s.vy) || 1; // Leaving at speed is worth it only towards something.
    for (const b of s.bodies) { const q = b.r / s.r; if (b.m <= 0 || b.st || b.shot || b.id === id || q < 0.45 || q > (b.k === SUN ? 1.6 : 1.9)) continue; const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy), far = (d - b.r) * s.z; if (far > 1100) continue; way = Math.max(way, ((dx * s.vx + dy * s.vy) / d / vv) * (1 - far / 2600)); }
    return worth(s0, s, bad, way);
  };
  const choose = (s: State) => {
    const list = nearest(s, hand.weigh || 3); if (!list.length) { const sun = find(s, 0)!; plan = { id: sun.id, side: 1, swept: 0, last: -99, since: s.t }; if (sun.r > s.r * hand.dare) plan = { ...plan, id: -1 }; return; }
    if (!hand.weigh) { // The beginner: the nearest thing that can be eaten, and only sometimes a skim.
      const small = list.find((b) => b.r < s.r * 0.98); const b = small && rand() < 0.55 ? small : list[Math.floor(rand() * list.length)]!; plan = { id: b.id, side: rand() < 0.5 ? 1 : -1, swept: 0, last: -99, since: s.t }; next = null; return;
    }
    const base = clone(s, 1500); let best = -1e9, pick: Plan | null = null;
    for (const b of list) for (const side of b.r > s.r && !b.shot ? [1, -1] : [1]) { const v = imagine(s, base, b.id, side) + (plan && plan.id === b.id && plan.side === side ? 0.05 : 0); if (v > best) { best = v; pick = { id: b.id, side, swept: 0, last: -99, since: s.t }; } }
    plan = pick; next = list.find((b) => b.id !== pick!.id) ?? null;
  };
  return (s: State): Tick => {
    if (s.hold > 0) { plan = null; nextLook = s.t + hand.late * 2; return { ax: 0, ay: 0, tap: false }; }
    const b = plan ? find(s, plan.id) : null, busy = !!b && b.r > s.r && (Math.hypot(b.x - s.x, b.y - s.y) - b.r - s.r) * s.z < f.band * 1.6;
    if (!plan || !b || (s.t >= nextLook && !busy)) { if (s.t >= idleTill) { choose(s); nextLook = 0; nextLook = s.t + hand.look; } }
    let m: Move & { over?: boolean } = { ax: 0, ay: 0 }; const big = bigNear(s);
    if (plan && plan.id < 0) { const a = Math.atan2(-s.y, -s.x), o = avoid(s, -9, 0); m = { ax: Math.cos(a) + o.ax, ay: Math.sin(a) + o.ay }; nextLook = Math.min(nextLook, s.t + 0.4); }
    else if (plan) { const T = find(s, plan.id), giant = !!T && T.r > s.r * 2; const g = lag ? glide(s, big, queue.length ? queue : [{ ax, ay }], lag, f, hand.plain === "sling") : s; m = steer({ ...s, x: g.x, y: g.y, vx: g.vx, vy: g.vy }, plan, hand.gap, next, !(giant && hand.sling && plan.swept > 1.6), f, hand.plain === "sling"); if (m.over) { plan = null; if (!hand.weigh) idleTill = s.t + 0.25 + rand() * 0.4; } }
    // A hand: late, a little unsteady, no quicker than it is.
    if (s.t > wobAt) { wobAt = s.t + 0.2 + rand() * 0.2; wob = (rand() - 0.5) * 2 * hand.shake; }
    // Eyes: if this ends inside something, the nearest push that does not.
    if (big.length && s.safe <= 0.3) { const n = Math.round(hand.eyes / DT), see = (q: Move) => glide(s, big, [...queue, q], n + lag, f, hand.plain === "sling").gap; if (see(m) < 1.5) { let best = m, bg = -1e9; const a0 = Math.atan2(m.ay, m.ax); for (const o of [0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.14]) { const q = { ax: Math.cos(a0 + o), ay: Math.sin(a0 + o) }, v = Math.min(see(q), 3); if (v > bg + 0.01) { bg = v; best = q; } } m = best; } }
    queue.push(m); if (queue.length > lag + 1) queue.shift(); m = queue[0]!;
    const c = Math.cos(wob), q = Math.sin(wob), tx = m.ax * c - m.ay * q, ty = m.ax * q + m.ay * c, k = Math.min(1, hand.quick * DT * 1.6); ax += (tx - ax) * k; ay += (ty - ay) * k;
    // Let a rock go when its line crosses a giant.
    let tap = false;
    if (hand.moons && s.carry.length && s.t > tapAt) { const rock = find(s, s.carry[0]!); if (rock) { const a = Math.atan2(rock.vy - s.vy, rock.vx - s.vx), u = 1 / s.z, vx = s.vx * 0.4 + Math.cos(a) * 640 * u, vy = s.vy * 0.4 + Math.sin(a) * 640 * u;
      for (const g of s.bodies) { if (g.m <= 0 || g.k === SUN || g.st || g.r < s.r * 1.25 || g.r > s.r * 4) continue; const X = g.x - rock.x, Y = g.y - rock.y, d = Math.hypot(X, Y); if (d * s.z > 420 || d * s.z < 60) continue; const vv = Math.hypot(vx, vy), t = d / vv, px = X + g.vx * t, py = Y + g.vy * t, miss = Math.abs(px * vy - py * vx) / vv, ahead = px * vx + py * vy; if (ahead > 0 && miss < g.r * 0.45) { tap = true; tapAt = s.t + 0.5; plan = null; nextLook = s.t + 0.25; break; } } } }
    return { ax, ay, tap };
  };
}
export interface Run { hand: string; seed: number; ticks: Tick[]; end: State; done: number }
export function run(s0: State, hand: Hand, seed: number, secs: number, see?: (s: State) => void, first?: { id: number; side: number }): Run {
  const s = clone(s0), go = player(hand, seed, first), ticks: Tick[] = []; s.ev = []; place(s);
  while (s.t < secs && !s.done) { const m = go(s); ticks.push(m); step(s, m, hand.feel ?? FEEL, hand.plain); see?.(s); }
  return { hand: hand.name, seed, ticks, end: s, done: s.done };
}
