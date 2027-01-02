// High Rise, the thrown floor: a small rules prototype for the clips. Not game code: floats, seconds and pixels of a 390 px wide view.
// The crane swings a floor across. Let go and it keeps the swing: it falls, lands, slides and stops where friction says.
export const RULES = {
  swing: { reach: 140, first: 1.9, tire: 0.78, slowest: 1, shrink: 0.9 }, // px either side; how fast the first swing goes (rad/s); each swing back is slower and a little shorter
  lower: 0.16, // the floor comes down from the jib before it can be let go
  fall: 0.28,
  // what each weight does: how hard the roof stops it (px/s²), how far it tips the tower a px of overhang, how much of the wind it takes
  weight: [{ name: "light", stop: 620, pull: 1, wind: 1 }, { name: "standard", stop: 900, pull: 1.6, wind: 0.55 }, { name: "heavy", stop: 1500, pull: 2.4, wind: 0.25 }],
  line: 4, // an edge this close is lined up for you
  hold: [4.4, 58, 1.8, 3.9], // seconds an overhang holds: 4.4 less its pull / 58, never under 1.8 or over 3.9
  level: 0.45, // the pair settles when what is left of the pull is under this share of it
  clock: 60, lamps: 3,
};
export const rng = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const START = [95, 295];

export function deal(seed) {
  const r = rng(seed), floors = [{ w: 200, k: 1 }], wind = [0], sets = []; let blow = 0, left = 6;
  for (let i = 1; i < 130; i++) { floors.push({ w: [125, 150, 150, 175][Math.floor(r() * 4)], k: r() < 0.28 ? 0 : r() < 0.62 ? 1 : 2 }); if (i >= 14) { if (--left <= 0) { left = 4 + Math.floor(r() * 5); blow = blow ? 0 : (r() < 0.5 ? -1 : 1) * (45 + Math.min(45, i) + r() * 25); } } wind.push(i >= 14 ? blow : 0); }
  for (let at = 8 + Math.floor(r() * 4); at < 125; at += 10 + Math.floor(r() * 5)) sets.push({ at, w: [150, 150, 175][Math.floor(r() * 3)], shift: (r() < 0.5 ? -1 : 1) * (18 + r() * 26) });
  return { seed, floors, wind, sets };
}
/** Where the hanging floor's middle is, `t` seconds into its swing, and how fast it is going. */
export function swing(dir, t, up, mid = 195) {
  const { reach, first, tire, slowest, shrink } = RULES.swing; let a = first * (1 + Math.min(0.35, up * 0.008)), n = 0, R = reach, q = t;
  while (q > Math.PI / a) { q -= Math.PI / a; a = Math.max(slowest, a * tire); R *= shrink; n++; if (n > 12) break; }
  const R1 = R * shrink, f = a * q, s = n % 2 ? -dir : dir; // from one end to the other, the far end a little nearer in
  const p = (1 - Math.cos(f)) / 2; return { x: mid + s * (-R + (R + R1) * p), v: (s * (R + R1) * a * Math.sin(f)) / 2, n };
}
export const rest = (x, v, k, wind) => { const W = RULES.weight[k]; return x + v * RULES.fall + wind * W.wind * RULES.fall + (Math.sign(v) * v * v) / (2 * W.stop); };

/** The moment in this swing to let go so the floor stops with its middle at `target`, on swing `pass` (0 is the first). */
export function aim(s, target, pass = 0, from = 0) { const f = s.c.floors[s.i]; let best = null; for (let t = Math.max(RULES.lower + 0.02, from); t < 14; t += 1 / 240) { const q = swing(s.dir, t, s.ups, s.mid); if (q.n > pass) break; if (q.n < pass) continue; const d = Math.abs(rest(q.x, q.v, f.k, s.c.wind[s.i] ?? 0) - target); if (!best || d < best.d) best = { d, t }; } return best.t; }

export function newRun(c) { return { c, t: 0, i: 1, dir: 1, mid: 195, hangT: 0, fly: null, roof: [...START], stack: [{ x: 95, w: 200, k: 1, i: 0, roof: [...START] }], lean: null, lamps: RULES.lamps, flush: 0, pairs: 0, snaps: 0, done: false, log: [], pieces: [], ups: 0 }; }
export const hanging = (s) => { const f = s.c.floors[s.i], q = swing(s.dir, s.hangT, s.ups, s.mid); return { ...f, x: q.x, v: q.v, n: q.n }; };
export function drop(s) { if (s.done || s.fly || s.hangT < RULES.lower) return false; const h = hanging(s); s.fly = { ...h, i: s.i, t: 0, land: null, from: h.x }; s.log.push({ t: s.t, what: "drop", v: h.v, x: h.x, k: h.k, i: s.i, n: h.n }); return true; }
const pullOf = (k, e) => RULES.weight[k].pull * e;
/** The crane's trolley works over the middle of the roof it is building on. */
const centre = (s) => { s.mid = clamp((s.roof[0] + s.roof[1]) / 2, 150, 240); };
function next(s) { s.i++; centre(s); s.dir = -s.dir; s.hangT = 0; }
function setback(s) { const b = s.c.sets.find((q) => q.at === s.ups); if (!b || b.done?.has?.(s)) return; const mid = (s.roof[0] + s.roof[1]) / 2 + b.shift, at = clamp(mid, 195 - 38, 195 + 38); let l = at - b.w / 2, r = at + b.w / 2; l = Math.max(l, s.roof[0]); r = Math.min(r, s.roof[1]); s.stack.push({ x: l, w: r - l, k: 1, i: -1 - s.ups, roof: [l, r], set: [...s.roof], born: s.t }); s.roof = [l, r]; s.log.push({ t: s.t, what: "setback" }); }
function snap(s) {
  const L = s.lean, e = Math.max(...L.over), edge = L.side > 0 ? L.base[1] - e : L.base[0] + e; let widest = 0;
  for (const f of s.stack.slice(L.at)) { const a = f.roof[0], b = f.roof[1], na = L.side > 0 ? a : Math.max(a, edge), nb = L.side > 0 ? Math.min(b, edge) : b; if (nb >= b && na <= a) continue; const cut = L.side > 0 ? [nb, b] : [a, na]; s.pieces.push({ x: cut[0], w: cut[1] - cut[0], i: f.i, k: f.k, at: s.t, dir: L.side, up: s.stack.indexOf(f) }); widest = Math.max(widest, cut[1] - cut[0]); f.roof = [na, nb]; const x0 = Math.max(f.x, na), x1 = Math.min(f.x + f.w, nb); f.off = (f.off ?? 0) + (x0 - f.x); f.x = x0; f.w = Math.max(0, x1 - x0); f.torn = L.side; }
  s.roof = [...s.stack.at(-1).roof]; s.snaps++; s.lean = null; s.log.push({ t: s.t, what: "snap", e }); if (s.roof[1] - s.roof[0] < 40) { const m = (s.roof[0] + s.roof[1]) / 2; s.roof = [m - 20, m + 20]; }
}
function settle(s, f) {
  const [L, R] = s.roof; let x = f.x - f.w / 2; const near = [L, R - f.w].find((q) => Math.abs(q - x) <= RULES.line); if (near !== undefined) x = near;
  const eL = Math.max(0, L - x), eR = Math.max(0, x + f.w - R), mid = x + f.w / 2;
  s.stack.push({ x, w: f.w, k: f.k, i: f.i, roof: [Math.min(L, x), Math.max(R, x + f.w)], born: s.t }); s.ups++;
  const base = [L, R], pull = pullOf(f.k, eR - eL), was = s.lean; s.roof = [...s.stack.at(-1).roof]; const at = s.stack.length - 1, start = (p, o) => { const [a, b, lo, hi] = RULES.hold; s.lean = { side: Math.sign(p), pull: p, t0: s.t, hold: clamp(a - Math.abs(p) / b, lo, hi), at, base, over: [o] }; s.log.push({ t: s.t, what: "lean", pull: p, e: o }); };
  if (!was) { if (!eL && !eR) { s.flush++; s.log.push({ t: s.t, what: "flush" }); } else if (Math.min(eL, eR) > 0 && Math.abs(eR - eL) <= 0.5 * Math.max(eL, eR)) { s.flush++; s.log.push({ t: s.t, what: "both" }); } else start(pull, Math.max(eL, eR)); }
  else {
    const left = was.pull + pull; if (!eL && !eR) { s.flush++; s.log.push({ t: s.t, what: "flush" }); }
    else if (Math.sign(pull) === -was.side) { if (Math.abs(left) <= RULES.level * Math.abs(was.pull)) { s.lean = null; s.pairs++; s.flush += 2; s.level = { t: s.t, side: was.side, at: was.at, amt: was.pull }; s.log.push({ t: s.t, what: "level", w: s.roof[1] - s.roof[0] }); } else if (Math.sign(left) === was.side) { was.pull = left; s.log.push({ t: s.t, what: "part" }); } else start(left, Math.max(eL, eR)); }
    else { was.pull = left; was.over.push(was.over.at(-1) + Math.max(eL, eR)); was.t0 -= was.hold * 0.5; }
  }
  setback(s); void mid;
}
export function step(s, dt = 1 / 60) {
  if (s.done) return; s.t += dt; if (s.t >= RULES.clock) { s.done = true; return; }
  if (s.lean && s.t - s.lean.t0 > s.lean.hold) snap(s);
  const f = s.fly; s.hangT += dt;
  if (f) {
    f.t += dt; const W = RULES.weight[f.k];
    if (f.land === null) { f.x += (f.v + (s.c.wind[f.i] ?? 0) * W.wind) * dt; if (f.t >= RULES.fall) { f.land = s.t; const [L, R] = s.roof; if (f.x <= L || f.x >= R) { lost(s, f); return; } next(s); } }
    else { const dv = W.stop * dt; f.x += f.v * dt; f.v = Math.abs(f.v) <= dv ? 0 : f.v - Math.sign(f.v) * dv; const [L, R] = s.roof; if (f.x <= L - 2 || f.x >= R + 2) { lost(s, f, true); return; } if (f.v === 0) { s.fly = null; settle(s, f); } }
  }
}
function lost(s, f, slid) { s.fly = null; s.lamps--; s.pieces.push({ x: f.x - f.w / 2, w: f.w, i: f.i, k: f.k, at: s.t, dir: f.x > 195 ? 1 : -1, up: s.stack.length, lost: true, v: f.v }); s.log.push({ t: s.t, what: "lost" }); if (!slid) next(s); if (s.lamps <= 0) s.done = true; }
export const score = (s) => Math.round(160 * Math.min(1, s.ups / 56) + 40 * Math.min(1, s.flush / 50));

/* players: how well they time the let-go, how they read the wind, which swing they trust, and whether they lean on purpose */
export const PLAYERS = {
  master: { shake: 0.02, wind: 0.95, pass: 0, room: 1.1, lean: 1, answer: 1, react: 0.05 },
  good: { shake: 0.036, wind: 0.6, pass: 0, room: 1.2, lean: 0, answer: 0.75, react: 0.18 },
  beginner: { shake: 0.085, wind: 0.2, pass: 2, room: 0.9, lean: 0, answer: 0.4, react: 0.3 },
};
export function player(name, c, seed, tune = {}) {
  const p = { ...PLAYERS[name], ...tune }, r = rng(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()); let due = null, forI = -1;
  const when = (s, target, from, to) => { let best = null; const f = c.floors[s.i]; for (let t = Math.max(RULES.lower + 0.02, from); t < to; t += 1 / 120) { const q = swing(s.dir, t, s.ups, s.mid), at = rest(q.x, q.v, f.k, (c.wind[s.i] ?? 0) * p.wind), d = Math.abs(at - target); if (d < 1.5 && (!best || t < best.t)) { const q2 = swing(s.dir, t + 0.01, s.ups, s.mid), at2 = rest(q2.x, q2.v, f.k, 0) - rest(q.x, q.v, f.k, 0); return { t, n: q.n, rate: Math.abs(at2 / 0.01) }; } } return best; };
  return (s) => {
    if (s.done || (s.fly && s.fly.land === null)) return false; if (s.fly) return false;
    if (forI !== s.i) {
      forI = s.i; const f = c.floors[s.i], g = c.floors[s.i + 1], [L, R] = s.roof, w = R - L, mid = (L + R) / 2, W = RULES.weight; let target = mid, slack = (w - f.w) / 2, plan = "in"; const side = s.dir; // a throw carries the way it swings
      if (s.lean && r() < p.answer) { const e = Math.abs(s.lean.pull) / W[f.k].pull; if (e < f.w * 0.42) { target = s.lean.side > 0 ? L - e + f.w / 2 : R + e - f.w / 2; slack = e * RULES.level; plan = "answer"; } }
      else if (!s.lean && p.lean && w < 218 && !c.sets.some((q) => q.at === s.ups + 1)) { const e2 = 24, e = clamp((W[g.k].pull * e2) / W[f.k].pull, 14, 34); if (f.w > 100) { target = side > 0 ? R + e - f.w / 2 : L - e + f.w / 2; slack = 9; plan = "lean"; } }
      const now = s.hangT + p.react, opts = []; for (let n = p.pass, a = now; opts.length < 3 && a < 12; ) { const o = when(s, target, a, a + 7); if (!o) break; if (o.n >= n) opts.push(o); a = o.t + 0.25; }
      const go = opts.find((o) => slack > p.room * p.shake * o.rate) ?? opts.at(-1); due = go ? { t: go.t + gauss() * p.shake, plan, target } : { t: now + 1, plan: "any", target };
    }
    if (due && s.hangT >= due.t) { due = null; return true; } return false;
  };
}
export function play(c, name, seed, tune, keep = false) {
  const s = newRun(c), bot = player(name, c, seed, tune), rec = [];
  while (!s.done) { const go = bot(s); if (go) drop(s); step(s); if (keep) rec.push(shot(s, go)); } return keep ? { s, rec } : s;
}
/** What the picture needs, copied: one a tick. */
export const shot = (s, tap) => ({ t: s.t, i: s.i, ups: s.ups, mid: s.mid, dir: s.dir, roof: [...s.roof], hang: s.fly && s.fly.land === null ? null : { ...hanging(s), t: s.hangT }, fly: s.fly && { ...s.fly }, stack: s.stack.map((f) => ({ ...f })), lean: s.lean && { ...s.lean }, level: s.level, lamps: s.lamps, pieces: s.pieces.slice(-8), score: score(s), tap: !!tap, wind: s.c.wind[s.i] ?? 0, flush: s.flush, pairs: s.pairs });
