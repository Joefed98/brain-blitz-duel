/**
 * Swallow the Sun as a race: the rules used for these clips (a throwaway prototype, floats and all; no app code). World px throughout;
 * `u` is how many world px one screen px is at your size, so a speed or a distance written "in u" is the same under the thumb at any size.
 */
export const HZ = 60, DT = 1 / HZ, CLOCK = 75, W = 390, H = 792, TAU = Math.PI * 2;
export const START_R = 7, SUN_R = 170, EDGE = 3050;
/** How big you are drawn (screen px): the view pulls back slower than you grow, so you are seen to grow, 12 px to 78. */
export const drawn = (r: number) => 12 * (r / START_R) ** 0.587;
export const zoomOf = (r: number) => drawn(r) / r;

/** Every number that sets how it feels, in screen px and seconds. */
export const FEEL = {
  push: 780, // the thumb's push
  cruise: 270, // as fast as the thumb alone takes you
  top: 640, // as fast as any swing takes you
  coast: 0.28, // speed lost a second with the thumb up
  spare: 0.26, // speed above cruise lost a second
  turn: 3.2, // how quickly a push turns you, in open space
  pull: 1130, // a world's pull at its edge
  well: 125, // how far out a world pulls (past its edge), plus a share of its size
  band: 62, // how far out a skim feeds
  fling: 420, // speed gained a second, right at the edge
  hug: 0.78, // while you swing close, this much of what it takes to hold you on: lean in for the rest, let go and you fly
  feedFar: 0.045, feedNear: 0.11, // of your own area, a radian flown round
  used: 0.18, // over rim already stripped
  meal: 0.13, // of a world's area, swallowed whole
  draw: 1500, // how hard the pieces of a broken giant fall to you, px a second each second
  scrap: 0.26, // of a piece of a broken giant: worth double
  hold: [0.5, 0.75, 1, 1.25, 1.5], // seconds in the dark, each time you are swallowed
  loss: 0.25, // of your area
};
export type Feel = typeof FEEL;
export const DUST = 0, MOON = 1, ROCK = 2, GAS = 3, RED = 4, SUN = 5;
export interface Body {
  id: number; k: number; hue: number;
  /** Path: round the sun, or round `of`. */
  orb: number; a0: number; w: number; of: number;
  x: number; y: number; vx: number; vy: number;
  m: number; m0: number; r: number; rim: number;
  /** 0 on its path, 1 falling into you, 2 loose, 3 carried, 4 thrown */
  st: number; t0: number; shot: boolean; phase: number;
}
export interface Ev { t: number; k: string; x: number; y: number; r: number; id: number; v: number }
export interface State {
  t: number; x: number; y: number; vx: number; vy: number; m: number; r: number; z: number;
  hold: number; safe: number; falls: number; done: number; bodies: Body[]; ev: Ev[]; ax: number; ay: number; tap: boolean;
  skim: number; close: number; heat: number; near: number; carry: number[]; nextId: number; best: number;
}
export function rng(seed: number) { let s = (seed * 2654435761) >>> 0 || 1; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const newBody = (id: number, k: number, r: number, o: Partial<Body> = {}): Body => ({ id, k, hue: id, orb: 0, a0: 0, w: 0, of: -1, x: 0, y: 0, vx: 0, vy: 0, m: r * r, m0: r * r, r, rim: 0, st: 0, t0: 0, shot: false, phase: 0, ...o });
export { newBody };

/** The rings of the system, from the edge in: how far out, how big you are likely to be there, how many worlds. */
export const RINGS = [
  { a: 2960, e: 7.5, n: 60 }, { a: 2700, e: 10, n: 50 }, { a: 2400, e: 15, n: 40 }, { a: 2060, e: 23, n: 30 }, { a: 1690, e: 36, n: 21 }, { a: 1280, e: 58, n: 13 }, { a: 800, e: 92, n: 7 },
];
const PATTERN = [1.35, 0.7, 1.7, 1.2, 0.55, 2.7, 1.3, 0.75, 1.55, 2.1];
export function deal(seed: number): State {
  const rand = rng(seed), bodies: Body[] = [newBody(0, SUN, SUN_R, { hue: 0 })];
  let id = 1; const dir = rand() < 0.5 ? 1 : -1;
  RINGS.forEach((g, i) => {
    const off = rand() * TAU, z = zoomOf(g.e), w = (dir * 13) / z / g.a, start = Math.floor(rand() * 10);
    for (let n = 0; n < g.n; n++) {
      const q = PATTERN[(n + start) % 10]! * (0.92 + 0.16 * rand()), last = i === 6;
      const r = g.e * (last ? Math.min(q, 1.45) : q);
      const k = q > 2 ? (rand() < 0.5 ? GAS : RED) : r < 13 ? MOON : r < 40 ? (rand() < 0.35 ? MOON : ROCK) : rand() < 0.3 ? ROCK : rand() < 0.5 ? GAS : RED;
      const step = TAU / g.n, me = newBody(id++, k, r, { hue: Math.floor(rand() * 12), orb: g.a + (rand() - 0.5) * (i === 6 ? 150 : 210), a0: off + step * (n + (rand() - 0.5) * 0.55), w });
      bodies.push(me);
      // The giants keep moons: rocks you can carry off.
      if (q > 2 && !last) { const nM = q > 2.4 ? 2 : 1, a = rand() * TAU; for (let j = 0; j < nM; j++) { const o = me.r + (g.e * 1.5 + 34 / z); bodies.push(newBody(id++, MOON, g.e * 0.42, { hue: 7, of: me.id, orb: o, a0: a + (j * TAU) / nM, w: (rand() < 0.5 ? 1 : -1) * (215 / z / o), shot: true })); } }
    }
  });
  const a = Math.PI / 2 + (rand() - 0.5) * 0.2, s: State = { t: 0, x: Math.cos(a) * (EDGE - 10), y: Math.sin(a) * (EDGE - 10), vx: 0, vy: 0, m: START_R ** 2, r: START_R, z: zoomOf(START_R), hold: 0, safe: 1.2, falls: 0, done: 0, bodies, ev: [], ax: 0, ay: 0, tap: false, skim: -1, close: 0, heat: 0, near: -1, carry: [], nextId: id, best: START_R };
  place(s);
  for (const b of bodies) if (b.k !== SUN && Math.hypot(b.x - s.x, b.y - s.y) < b.r + 70) b.m = 0;
  s.bodies = bodies.filter((b) => b.m > 0); return s;
}
export function place(s: State) {
  const px = new Map<number, Body>();
  for (const b of s.bodies) {
    if (b.st || b.m <= 0) { if (b.k > 2 || b.k === 0) px.set(b.id, b); continue; }
    if (b.of < 0) { const a = b.a0 + b.w * s.t; const x = Math.cos(a) * b.orb, y = Math.sin(a) * b.orb; b.vx = -Math.sin(a) * b.orb * b.w; b.vy = Math.cos(a) * b.orb * b.w; b.x = x; b.y = y; px.set(b.id, b); }
    else { const p = px.get(b.of); if (!p || p.m <= 0 || p.st) { b.st = 2; b.t0 = s.t; continue; } const a = b.a0 + b.w * s.t; b.x = p.x + Math.cos(a) * b.orb; b.y = p.y + Math.sin(a) * b.orb; b.vx = p.vx - Math.sin(a) * b.orb * b.w; b.vy = p.vy + Math.cos(a) * b.orb * b.w; }
  }
}
export function clone(s: State, reach = 1e9): State {
  const near = reach / s.z; return { ...s, ev: [], carry: [...s.carry], bodies: s.bodies.filter((b) => b.m > 0 && (b.k === SUN || Math.abs(b.x - s.x) + Math.abs(b.y - s.y) < near)).map((b) => ({ ...b })) };
}
/** How hard a world of radius r (screen px) pulls, `gap` screen px past its edge: strongest at the edge, gone at the end of its well. */
export const wellOf = (rs: number, f: Feel = FEEL) => f.well + rs * 0.35;
export const pullAt = (rs: number, gap: number, f: Feel = FEEL) => { const w = wellOf(rs, f), k = 1 - Math.max(0, gap) / w; return k <= 0 ? 0 : f.pull * (rs / 70) ** 0.18 * k * k; };
export function hugOf(s: { x: number; y: number; vx: number; vy: number; z: number }, b: Body, gap: number, gx: number, gy: number, f: Feel = FEEL) {
  const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy) || 1, vx = (s.vx - b.vx) * s.z, vy = (s.vy - b.vy) * s.z, t = (vx * -dy + vy * dx) / d, short = (t * t) / (d * s.z) - (gx * dx + gy * dy) / d, k = short > 0 ? f.hug * Math.min(1, 1.5 * (1 - Math.max(0, gap) / f.band)) * short : 0;
  return { x: (dx / d) * k, y: (dy / d) * k };
}
export const RIM = 24;

export interface Move { ax: number; ay: number; tap?: boolean }
/** `plain` turns things off to measure them: "sling" no speed from a swing, "near" a close skim feeds no faster, "time" a skim feeds by the second. */
export function step(s: State, mv: Move, f: Feel = FEEL, plain = "") {
  s.t += DT; place(s); if (s.done) return;
  const u = 1 / s.z, ev = (k: string, x = s.x, y = s.y, r = s.r, id = -1, v = 0) => s.ev.push({ t: s.t, k, x, y, r, id, v });
  let { ax, ay } = mv; const al = Math.hypot(ax, ay); if (al > 1) { ax /= al; ay /= al; }
  s.ax = ax; s.ay = ay; s.tap = !!mv.tap; s.heat *= 0.9;
  if (s.hold > 0) { // In the dark, then thrown clear.
    s.hold -= DT; const b = s.bodies.find((q) => q.id === s.near);
    if (b) { s.x = b.x; s.y = b.y; }
    if (s.hold <= 0) { const a = Math.atan2(s.y, s.x), R = b ? b.r : 0, away = b && b.k === SUN ? a : a + 0.0; s.x += Math.cos(away) * (R + s.r + 30 * u); s.y += Math.sin(away) * (R + s.r + 30 * u); s.vx = Math.cos(away) * 230 * u; s.vy = Math.sin(away) * 230 * u; s.safe = 1.3; ev("out"); }
    return;
  }
  if (s.safe > 0) s.safe -= DT;
  // Pull
  let depth = 0, gx = 0, gy = 0, deepest: Body | null = null, gapAt = 1e9;
  for (const b of s.bodies) {
    if (b.m <= 0 || b.st || b.r <= s.r) continue;
    const dx = b.x - s.x, dy = b.y - s.y, d = Math.hypot(dx, dy), gap = (d - b.r - s.r) * s.z;
    if (gap > 260) continue;
    const g = pullAt(b.r * s.z, gap, f) * (s.safe > 0 ? 0 : 1);
    if (g > 0) { gx += (dx / d) * g; gy += (dy / d) * g; depth = Math.max(depth, g / f.pull); }
    if (gap < gapAt) { gapAt = gap; deepest = b; }
  }
  // The faster you swing, the harder it holds: enough that leaning in keeps you on, never enough by itself.
  if (deepest && gapAt < f.band && plain !== "sling") { const h = hugOf(s, deepest, gapAt, gx, gy, f); gx += h.x; gy += h.y; }
  // Push: never past cruise by itself; in open space it also turns you.
  const p = Math.hypot(ax, ay); let vx = s.vx * s.z, vy = s.vy * s.z; // screen px a second
  const v0 = Math.hypot(vx, vy);
  if (p > 0.05) {
    const nx = ax / p, ny = ay / p, along = vx * nx + vy * ny, add = Math.min(f.push * p * DT, Math.max(0, f.cruise * p - along));
    vx += nx * add; vy += ny * add;
    const free = Math.max(0, 1 - depth * 2.2) * Math.min(1, (f.cruise * 1.25) / Math.max(1, v0)) ** 2, sx = vx - nx * (vx * nx + vy * ny), sy = vy - ny * (vx * nx + vy * ny), k = Math.min(1, f.turn * p * free * DT);
    vx -= sx * k; vy -= sy * k;
  }
  vx += gx * DT; vy += gy * DT;
  // The skim: what you fly round, not how long you stay.
  s.skim = -1; s.close = 0;
  if (deepest && gapAt < f.band && s.safe <= 0) {
    const b = deepest, c = 1 - Math.max(0, gapAt) / f.band, dx = s.x - b.x, dy = s.y - b.y, d = Math.hypot(dx, dy), rx = vx / s.z - b.vx, ry = vy / s.z - b.vy, dth = Math.abs((dx * ry - dy * rx) / (d * d)) * DT;
    const a = Math.atan2(dy, dx), part = Math.floor((((a / TAU) % 1) + 1) % 1 * RIM) % RIM, fresh = !((b.rim >> part) & 1);
    if (b.phase !== part + 1) { if (b.phase > 0) b.rim |= 1 << (b.phase - 1); b.phase = part + 1; }
    const rate = plain === "near" ? 0.16 : f.feedFar + (f.feedNear - f.feedFar) * c ** 2.4;
    const take = Math.min(b.m * 0.05, s.m * rate * (plain === "time" ? DT * 2.4 : dth * (fresh ? 1 : f.used)) * (b.k === SUN ? 0.55 : 1));
    b.m -= take; b.r = Math.sqrt(b.m); s.m += take; s.skim = b.id; s.close = c; s.heat = Math.max(s.heat, 0.25 + c * 0.75);
    if (plain !== "sling" && dth > 0.002) { const sp = Math.hypot(vx, vy) || 1, g = f.fling * c ** 1.2 * DT; if (sp < f.top) { vx += (vx / sp) * g; vy += (vy / sp) * g; } }
  }
  // Drag: hardly any. Space should coast.
  { const sp = Math.hypot(vx, vy), over = sp - f.cruise; let k = 1; if (p < 0.05) k = Math.exp(-f.coast * DT); if (over > 0 && depth < 0.35) k *= (f.cruise + over * Math.exp(-f.spare * DT)) / sp; vx *= k; vy *= k; const s2 = Math.hypot(vx, vy); if (s2 > f.top * 1.15) { vx *= (f.top * 1.15) / s2; vy *= (f.top * 1.15) / s2; } }
  s.vx = vx * u; s.vy = vy * u; s.x += s.vx * DT; s.y += s.vy * DT;
  { const d = Math.hypot(s.x, s.y); if (d > EDGE + 60) { s.x *= (EDGE + 60) / d; s.y *= (EDGE + 60) / d; } }
  // What you carry
  const ring = s.r + 30 * u;
  s.carry = s.carry.filter((id) => s.bodies.some((b) => b.id === id && b.st === 3 && b.m > 0));
  for (const id of s.carry) { const b = s.bodies.find((q) => q.id === id)!; b.phase += b.w * DT; b.x = s.x + Math.cos(b.phase) * (ring + b.r); b.y = s.y + Math.sin(b.phase) * (ring + b.r); b.vx = s.vx - Math.sin(b.phase) * (ring + b.r) * b.w; b.vy = s.vy + Math.cos(b.phase) * (ring + b.r) * b.w; }
  if (mv.tap && s.carry.length) { const id = s.carry.shift()!, b = s.bodies.find((q) => q.id === id)!; const a = Math.atan2(b.vy - s.vy, b.vx - s.vx); b.st = 4; b.t0 = s.t; b.vx = s.vx * 0.4 + Math.cos(a) * 640 * u; b.vy = s.vy * 0.4 + Math.sin(a) * 640 * u; ev("throw", b.x, b.y, b.r, id, a); }
  for (const b of s.bodies) {
    if (b.m <= 0 || b.st === 3) continue;
    const dx = s.x - b.x, dy = s.y - b.y, d = Math.hypot(dx, dy);
    if (b.st === 4) {
      b.x += b.vx * DT; b.y += b.vy * DT; if (s.t - b.t0 > 2.4) { b.st = 2; b.t0 = s.t; b.vx *= 0.1; b.vy *= 0.1; b.shot = false; continue; }
      for (const g of s.bodies) if (g.m > 0 && g !== b && g.st === 0 && g.r > s.r * 0.6 && Math.hypot(g.x - b.x, g.y - b.y) < g.r + b.r) {
        b.m = 0; ev("hit", b.x, b.y, g.r, g.id, Math.atan2(b.vy, b.vx)); if (g.k !== SUN) shatter(s, g, b, u); break;
      }
      continue;
    }
    // The pieces of a giant you broke fall to you, if you stay near: that is what the shot is for.
    if (b.st === 2 && b.of === -9 && s.t - b.t0 > 0.3 && d * s.z < 460) { const g = f.draw * u * DT / d; b.vx += dx * g; b.vy += dy * g; }
    if (b.st === 2) { b.x += b.vx * DT; b.y += b.vy * DT; const q = Math.exp(-1.6 * DT); b.vx *= q; b.vy *= q; }
    // A rock going your way at about your speed falls into orbit round you.
    if (b.shot && b.st === 0 && b.r < s.r && s.carry.length < 3 && d < ring + b.r + 34 * u) {
      const rel = Math.hypot(b.vx - s.vx, b.vy - s.vy) * s.z;
      if (rel < 215) { const cr = -dx * (b.vy - s.vy) + dy * (b.vx - s.vx); b.st = 3; b.phase = Math.atan2(-dy, -dx); b.w = (cr >= 0 ? 1 : -1) * 5.0; s.carry.push(b.id); ev("catch", b.x, b.y, b.r, b.id); continue; }
    }
    if (b.r > s.r && !(b.st === 1)) {
      if (d < b.r + s.r && s.safe <= 0) { s.near = b.id; s.hold = f.hold[Math.min(s.falls, 4)]!; s.falls++; ev("fall", s.x, s.y, b.r, b.id, Math.atan2(b.y - s.y, b.x - s.x)); s.m = Math.max(START_R ** 2, s.m * (1 - f.loss)); s.r = Math.sqrt(s.m); s.vx = s.vy = 0; s.carry = []; s.bodies.forEach((q) => { if (q.st === 3) q.m = 0; }); return; }
    } else if (!b.shot || b.st === 2 || b.st === 1) {
      const gap = (d - b.r - s.r) * s.z;
      if (b.st !== 1 && gap < 38) { if (b.st === 0 && b.rim) ev("flip", b.x, b.y, b.r, b.id); b.st = 1; b.t0 = s.t; }
      if (b.st === 1) { const k = Math.min(1, (3 + (s.t - b.t0) * 26) * DT), q = Math.min(1, 9 * DT); b.x += dx * k + s.vx * DT * 0.9; b.y += dy * k + s.vy * DT * 0.9; b.vx += (s.vx - b.vx) * q; }
    }
    if (b.m > 0 && b.r <= s.r * 1.001 && d < s.r + b.r * 0.35 && (b.st === 1 || b.shot)) {
      if (b.k === SUN) { s.done = s.t; ev("sun", b.x, b.y, b.r, b.id); }
      s.m += b.m * (b.of === -9 ? f.scrap : f.meal); ev("eat", b.x, b.y, b.r, b.id); b.m = 0;
    }
  }
  s.m = Math.min(s.m, 230 ** 2); s.r = Math.sqrt(s.m); s.z = zoomOf(s.r); s.best = Math.max(s.best, s.r);
  if (s.t % 1 < DT) s.bodies = s.bodies.filter((b) => b.m > 0);
}
/** A giant broken: most of it in pieces small enough to eat, thrown the way the rock was going. */
export function shatter(s: State, g: Body, b: Body, u: number) {
  const n = 9, way = Math.atan2(b.vy, b.vx), keep = Math.min(g.m * 0.62, s.m * 4.2), rand = rng(g.id * 77 + 5); g.m = 0;
  for (let i = 0; i < n; i++) { const a = way + ((i + 0.5) / n - 0.5) * 5.4 + (rand() - 0.5) * 0.3, share = (0.7 + 0.6 * rand()) / n, r = Math.min(Math.sqrt(keep * share), s.r * 0.86), v = (95 + 120 * rand()) * u; s.bodies.push(newBody(s.nextId++, g.k === SUN ? ROCK : i % 3 ? g.k : ROCK, r, { hue: g.hue + (i % 3 ? 0 : i), x: g.x + Math.cos(a) * g.r * 0.45, y: g.y + Math.sin(a) * g.r * 0.45, vx: g.vx + Math.cos(a) * v, vy: g.vy + Math.sin(a) * v, st: 2, of: -9, t0: s.t })); }
}
