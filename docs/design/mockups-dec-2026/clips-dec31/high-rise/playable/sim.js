// High Rise, the thrown floor, as a playable prototype. Not game code: floats, seconds and pixels of a 390 px wide view.
// The crane swings a floor across. Let go and it keeps the swing: it falls, lands, slides and stops where friction says.
export const RULES = {
  swing: { reach: 140, first: 1.9, tire: 0.78, slowest: 1, shrink: 0.9 }, // px either side; how fast the first swing goes (rad/s); each swing back is slower and a little shorter
  lower: 0.16, // the floor comes down from the jib before it can be let go
  fall: 0.28,
  // what each weight does: how hard the roof stops it (px/s²), how far it tips the tower a px of overhang, how much of the wind it takes
  weight: [{ name: "light", stop: 620, pull: 1, wind: 1 }, { name: "standard", stop: 900, pull: 1.6, wind: 0.55 }, { name: "heavy", stop: 1500, pull: 2.4, wind: 0.25 }],
  line: 4, // an edge this close is lined up for you
  hold: [4.4, 58, 1.8, 3.9], // seconds an overhang holds: 4.4 less its pull / 58, never under 1.8 or over 3.9
  level: [0.5, 0.32], // the pair settles when what is left of the pull is under this share of it: less forgiving forty floors up
  both: [0.45, 0.12], // a floor over both edges sits by itself if the two sides are this nearly even: the same
  clock: 60, lamps: 3,
  // it gets harder as it rises: nothing below `warm` floors, then all of this
  warm: 10,
  faster: [0.02, 0.8], // the crane: this much quicker a floor above six, up to this much
  sway: { from: 10, each: 1.15, most: 40, lean: 0.12, beat: [3, 2], wide: [195, 0.7, 1.7], brace: [0.35, 7], jolt: [30, 0.4] }, // the roof moves this many px a floor either way, more for a lean (px a unit of pull, at 40 floors), and quicker as it grows (seconds there and back). A roof 195 px wide is the measure: wider sways less, narrower more. A settled pair braces it: this share of the sway for this many seconds; a snap jolts it: px more, fading at this rate
  gust: { from: 11, push: [120, 300], gap: [1.4, 3], last: [2, 3.6], ease: 0.45 }, // px/s of push at the start and forty floors on; seconds between, and seconds long
  snap: [0.017, 0.55], // an overhang's time is cut by this much a floor above ten, down to this share less
  miss: 3, // seconds a floor that misses costs
};
const strict = (s, [a, b]) => a + (b - a) * Math.min(1, Math.max(0, s.ups - RULES.warm) / 30);
export const levelOf = (s) => strict(s, RULES.level);
export const swayOf = (s, t = s.t) => s.sw.a * Math.sin(s.sw.ph + s.sw.w * (t - s.t)); // where the roof is, px from upright
export const swayV = (s, t = s.t) => s.sw.a * s.sw.w * Math.cos(s.sw.ph + s.sw.w * (t - s.t));
/** The wind at a moment: gusts dealt with the round, stronger the higher the tower is. */
export function windAt(s, t = s.t) { const G = RULES.gust; if (s.ups < G.from) return 0; const up = clamp((s.ups - G.from) / 40, 0, 1); for (const g of s.c.gusts) { if (t < g.t0) break; if (t < g.t1) return g.dir * g.k * (G.push[0] + (G.push[1] - G.push[0]) * up) * Math.min(1, (t - g.t0) / G.ease, (g.t1 - t) / G.ease); } return 0; }
export const rng = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const START = [95, 295];

export function deal(seed) {
  const r = rng(seed), floors = [{ w: 200, k: 1 }], gusts = [], sets = [], b = ([p, q]) => p + r() * (q - p);
  for (let i = 1; i < 130; i++) floors.push({ w: [125, 150, 150, 175][Math.floor(r() * 4)], k: r() < 0.28 ? 0 : r() < 0.62 ? 1 : 2 });
  for (let t = 1; t < 90; ) { const g = { t0: t, t1: t + b(RULES.gust.last), dir: r() < 0.5 ? -1 : 1, k: 0.7 + r() * 0.3 }; gusts.push(g); t = g.t1 + b(RULES.gust.gap); }
  for (let at = 12 + Math.floor(r() * 4); at < 125; at += 10 + Math.floor(r() * 5)) sets.push({ at, w: [150, 150, 175][Math.floor(r() * 3)], shift: (r() < 0.5 ? -1 : 1) * (18 + r() * 26) });
  return { seed, floors, gusts, sets };
}
/** Where the hanging floor's middle is, `t` seconds into its swing, and how fast it is going. */
export function swing(dir, t, up, mid = 195) {
  const { reach, first, tire, slowest, shrink } = RULES.swing; let a = first * (1 + Math.min(RULES.faster[1], Math.max(0, up - 6) * RULES.faster[0])), n = 0, R = reach, q = t;
  while (q > Math.PI / a) { q -= Math.PI / a; a = Math.max(slowest * (1 + Math.min(0.5, up * 0.01)), a * tire); R *= shrink; n++; if (n > 12) break; }
  const R1 = R * shrink, f = a * q, s = n % 2 ? -dir : dir; // from one end to the other, the far end a little nearer in
  const p = (1 - Math.cos(f)) / 2; return { x: mid + s * (-R + (R + R1) * p), v: (s * (R + R1) * a * Math.sin(f)) / 2, n };
}
/** Where a floor let go `after` seconds from now will stop, on the roof as it will be then. `see`: how much of the wind and of the sway is allowed for. */
export function rest(s, after, see = [1, 1]) { const f = s.c.floors[s.i], q = swing(s.dir, s.hangT + after, s.ups, s.mid), W = RULES.weight[f.k], T = s.t + after, land = T + RULES.fall, gust = see[2] ?? windAt(s, T + RULES.fall / 2), v = q.v - swayV(s, land) * see[1]; return { at: q.x + q.v * RULES.fall + gust * see[0] * W.wind * RULES.fall - swayOf(s, land) * see[1] + (Math.sign(v) * v * v) / (2 * W.stop), n: q.n }; }
export function newRun(c) { return { c, t: 0, i: 1, dir: 1, mid: 195, hangT: 0, fly: null, roof: [...START], stack: [{ x: 95, w: 200, k: 1, i: 0, roof: [...START] }], lean: null, lamps: RULES.lamps, lost: 0, sw: { a: 0, ph: 0, w: 2 }, left: RULES.clock, flush: 0, pairs: 0, snaps: 0, done: false, log: [], pieces: [], ups: 0 }; }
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
  s.roof = [...s.stack.at(-1).roof]; s.snaps++; s.lean = null; s.sw.a += RULES.sway.jolt[0] * clamp((s.ups - RULES.warm) / 20, 0, 1); s.log.push({ t: s.t, what: "snap", e }); if (s.roof[1] - s.roof[0] < 40) { const m = (s.roof[0] + s.roof[1]) / 2; s.roof = [m - 20, m + 20]; }
}
function settle(s, f) {
  const [L, R] = s.roof; let x = f.x - f.w / 2; const near = [L, R - f.w].find((q) => Math.abs(q - x) <= RULES.line); if (near !== undefined) x = near;
  const eL = Math.max(0, L - x), eR = Math.max(0, x + f.w - R), mid = x + f.w / 2;
  s.stack.push({ x, w: f.w, k: f.k, i: f.i, roof: [Math.min(L, x), Math.max(R, x + f.w)], born: s.t }); s.ups++;
  const base = [L, R], pull = pullOf(f.k, eR - eL), was = s.lean; s.roof = [...s.stack.at(-1).roof]; const at = s.stack.length - 1, start = (p, o) => { const [a, b, lo, hi] = RULES.hold; s.lean = { side: Math.sign(p), pull: p, t0: s.t, hold: clamp(a - Math.abs(p) / b, lo, hi) * (1 - Math.min(RULES.snap[1], Math.max(0, s.ups - RULES.warm) * RULES.snap[0])), at, base, over: [o] }; s.log.push({ t: s.t, what: "lean", pull: p, e: o }); };
  if (!was) { if (!eL && !eR) { s.flush++; s.log.push({ t: s.t, what: "flush" }); } else if (Math.min(eL, eR) > 0 && Math.abs(eR - eL) <= strict(s, RULES.both) * Math.max(eL, eR)) { s.flush++; s.log.push({ t: s.t, what: "both" }); } else start(pull, Math.max(eL, eR)); }
  else {
    const left = was.pull + pull; if (!eL && !eR) { s.flush++; s.log.push({ t: s.t, what: "flush" }); }
    else if (Math.sign(pull) === -was.side) { if (Math.abs(left) <= levelOf(s) * Math.abs(was.pull)) { s.lean = null; s.pairs++; s.flush += 2; s.level = { t: s.t, side: was.side, at: was.at, amt: was.pull }; s.log.push({ t: s.t, what: "level", w: s.roof[1] - s.roof[0] }); } else if (Math.sign(left) === was.side) { was.pull = left; s.log.push({ t: s.t, what: "part" }); } else start(left, Math.max(eL, eR)); }
    else { was.pull = left; was.over.push(was.over.at(-1) + Math.max(eL, eR)); was.t0 -= was.hold * 0.5; }
  }
  setback(s); void mid;
}
export function step(s, dt = 1 / 60) {
  if (s.done) return; s.t += dt; s.left -= dt; if (s.left <= 0) { s.left = 0; s.done = true; s.log.push({ t: s.t, what: "time" }); return; }
  const S = RULES.sway, up = Math.max(0, s.ups - S.from), braced = s.level && s.t - s.level.t < S.brace[1] ? S.brace[0] : 1, want = braced * clamp(S.wide[0] / (s.roof[1] - s.roof[0]), S.wide[1], S.wide[2]) * Math.min(S.most, up * S.each + (s.lean ? Math.min(16, Math.abs(s.lean.pull) * S.lean * Math.min(1, s.ups / 40)) : 0)); // taller and more tipped, more sway
  s.sw.a += (want - s.sw.a) * (1 - Math.exp(-(want < s.sw.a ? S.jolt[1] : 1.2) * dt)); s.sw.w = (Math.PI * 2) / (S.beat[0] + (S.beat[1] - S.beat[0]) * Math.min(1, up / 40)); s.sw.ph += s.sw.w * dt;
  if (s.lean && s.t - s.lean.t0 > s.lean.hold) snap(s);
  const f = s.fly; s.hangT += dt;
  if (f) {
    f.t += dt; const W = RULES.weight[f.k];
    if (f.land === null) { f.x += (f.v + windAt(s) * W.wind) * dt; if (f.t >= RULES.fall) { f.land = s.t; f.x -= swayOf(s); f.v -= swayV(s); const [L, R] = s.roof; if (f.x <= L || f.x >= R) { lost(s, f); return; } s.log.push({ t: s.t, what: "land", k: f.k }); next(s); } } // from here on it rides the roof: its place is measured on the tower
    else { const dv = W.stop * dt; f.x += f.v * dt; f.v = Math.abs(f.v) <= dv ? 0 : f.v - Math.sign(f.v) * dv; const [L, R] = s.roof; if (f.x <= L - 2 || f.x >= R + 2) { lost(s, f, true); return; } if (f.v === 0) { s.fly = null; settle(s, f); } }
  }
}
function lost(s, f, slid) { s.fly = null; s.lamps--; s.lost++; s.left = Math.max(0, s.left - RULES.miss); s.pieces.push({ x: f.x - f.w / 2, w: f.w, i: f.i, k: f.k, at: s.t, dir: f.x > 195 ? 1 : -1, up: s.stack.length, lost: true, v: f.v }); s.log.push({ t: s.t, what: "lost" }); if (!slid) next(s); if (s.lamps <= 0) s.done = true; }
export const score = (s) => Math.round(160 * Math.min(1, s.ups / 56) + 40 * Math.min(1, s.flush / 50));

/* ---- made-up players. shake: timing error in seconds · wind, sway: how much of each is allowed for · pass: which swing is trusted · room: how sure they want to be · lean: overhangs on purpose up to this floor · answer: how often a lean is put right · wait: seconds before any throw will do */
export const PLAYERS = {
  master: { shake: 0.022, wind: 0.95, sway: 0.95, pass: 0, room: 1.1, lean: 24, answer: 1, react: 0.08, wait: 1.6 },
  good: { shake: 0.038, wind: 0.6, sway: 0.6, pass: 0, room: 1.2, lean: 0, answer: 0.75, react: 0.2, wait: 2.2 },
  beginner: { shake: 0.085, wind: 0.15, sway: 0.15, pass: 2, room: 0.9, lean: 0, answer: 0.4, react: 0.35, wait: 3.4 },
};
export function player(name, c, seed, tune = {}) {
  const p = { ...PLAYERS[name], ...tune }, r = rng(seed), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()); let due = null, plan = null, forI = -1, look = 0;
  return (s) => {
    if (s.done || s.fly) return false;
    if (due !== null) { if (s.hangT < due) return false; due = null; return true; }
    if (forI !== s.i) { // what to do with this floor
      forI = s.i; look = s.hangT + p.react; const f = c.floors[s.i], g = c.floors[s.i + 1], [L, R] = s.roof, w = R - L, W = RULES.weight; plan = { target: (L + R) / 2, slack: w >= f.w ? (w - f.w) / 2 : ((f.w - w) / 2) * strict(s, RULES.both) * 0.5, what: "in" };
      if (s.lean && r() < p.answer) { const e = Math.abs(s.lean.pull) / W[f.k].pull; if (e < f.w * 0.42) plan = { target: s.lean.side > 0 ? L - e + f.w / 2 : R + e - f.w / 2, slack: e * levelOf(s), what: "answer" }; }
      else if (!s.lean && s.ups < p.lean && w < 218 && !c.sets.some((q) => q.at === s.ups + 1)) { const e = clamp((W[g.k].pull * 24) / W[f.k].pull, 14, 34); if (f.w > 100) plan = { target: s.dir > 0 ? R + e - f.w / 2 : L - e + f.w / 2, slack: 9, what: "lean" }; }
    }
    if (s.hangT < Math.max(look, RULES.lower + 0.02)) return false; look = s.hangT + 0.05;
    const now = [p.wind, p.sway, windAt(s, s.t + 0.2)]; let found = null, first = null, prev = null; // the next moments this floor would stop where it is wanted, reading the wind as it is now
    for (let a = 0; a < 4.2; a += 1 / 90) { const q = rest(s, a, now), d = q.at - plan.target; if (prev && Math.sign(d) !== Math.sign(prev.d) && Math.abs(d - prev.d) < 40) { const o = { a: a - (1 / 90) * (Math.abs(d) / Math.abs(d - prev.d)), rate: Math.abs(d - prev.d) * 90, n: q.n }; first ??= o; if (q.n >= p.pass && plan.slack > p.room * p.shake * o.rate) { found = o; break; } } prev = { d }; }
    const go = found ?? (s.hangT > p.wait ? first : null) ?? (s.hangT > p.wait + 3 ? { a: 0 } : null); if (go && go.a < 0.12) due = s.hangT + Math.max(0, go.a + gauss() * p.shake); return false;
  };
}
export function play(c, name, seed, tune) { const s = newRun(c), bot = player(name, c, seed, tune); while (!s.done) { if (bot(s)) drop(s); step(s); } return s; }
