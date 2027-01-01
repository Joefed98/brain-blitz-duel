// Roofbound, the lava sprint: a small rules prototype for the clips. Not game code: floats, seconds and metres.
// Six surfaces in a ring (0 to 5). A tap leaps to a surface. Boots on the ground are what builds speed.
export const RULES = {
  start: 9, // a jog, m/s: the gun, and what a stumble leaves you with
  ground: { rock: [18, 0.24], rough: [12, 0.5] }, // the speed each surface pulls you towards, and how hard
  climb: { every: +(globalThis.process?.env.CL ?? 0.45), most: +(globalThis.process?.env.CM ?? 14) }, // every clean second lifts what the ground will carry; a stumble puts it back to nothing
  vein: { grow: 70, dull: [25, 0.2], bright: [46, 0.46] }, // a vein burns brighter along its length: slow at its start, fierce at its end
  air: [8, 0.3], // in the air nothing is built and some is lost: a long leap costs more than a short one
  leap: [0, 0.24, 0.34, 0.46], // seconds in the air: next door, two round, right across
  buffer: 0.14, // a tap this late in a leap is kept for the landing
  hold: [0.5, 0.75, 1.0, 1.25, 1.5], // the stumble, longer each time
  safe: 0.9, // after a stumble nothing hits him for this long
  clock: 90,
};
export const rng = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const ring = (a, b) => { const d = Math.abs(a - b) % 6; return Math.min(d, 6 - d); };
const mod = (n) => ((n % 6) + 6) % 6;
export const DEADLY = new Set(["spikes", "lava", "wave", "boulder", "wall"]);

/** One cave from a seed. `floors` are the two lowest surfaces (what a flood takes first), so a cave can be drawn either way up. */
export function deal(seed, length = 1800, floors = [0, 5]) {
  const r = rng(seed), spans = [], parts = [];
  const pick = (a) => a[Math.floor(r() * a.length)], between = (a, b) => a + r() * (b - a);
  const put = (lane, z0, z1, kind, more = {}) => spans.push({ lane: mod(lane), z0, z1, kind, ...more });
  let z = 34, open = floors[Math.floor(r() * 2)]; // `open` is a lane that is always free: the proof there is a way through
  const row = (at, deep, blocked, kind = "spikes") => blocked.forEach((l) => put(l, at, at + deep, kind));
  const others = (keep) => [0, 1, 2, 3, 4, 5].filter((l) => !keep.includes(l));
  const some = (list, n) => { const a = [...list]; const o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; };
  // Two kinds of crystal, alike at the near end: a long vein runs on through the next rows (its surface stays clear), a short one stops at the next.
  let vein = null;
  const dress = (a, b, shut, hot) => {
    if (vein && vein.z1 < a + 6) vein = null;
    const c = others([...shut, open]).filter((l) => l !== vein?.lane);
    if (!vein && c.length && r() < hot) { const lane = c.splice(Math.floor(r() * c.length), 1)[0]; vein = { lane, z0: a + between(2, 5), z1: a + between(62, 96) }; }
    if (c.length && r() < hot) put(pick(c), a + between(1, 4), b - between(0, 2), "crystal");
    if (r() < 0.8) put(open, a + 3, b - 2, "rough"); // the lazy way through is the slow way
  };
  // Lays the vein as far as the row it dies in; rows before that leave its surface clear.
  const spare = (shut, at) => { if (!vein) return shut; if (at < vein.z1) return shut.filter((l) => l !== vein.lane); put(vein.lane, vein.z0, at, "crystal"); const v = vein.lane; vein = null; return shut.includes(v) || v === open ? shut : [...shut, v]; };
  const close = () => { if (vein) put(vein.lane, vein.z0, z, "crystal"); vein = null; };
  const PARTS = {
    open(len) {
      const end = z + len; let shut = [];
      while (z < end) { const gap = between(28, 36); dress(z, z + gap, shut, 0.8); z += gap; const next = mod(open + pick([-1, 1, 2, -2])); shut = some(others([next, mod(next + pick([1, -1, 3]))]), 3); if (!shut.includes(open)) shut[0] = open; shut = spare(shut, z); row(z, 4, shut); open = next; z += 4; } close();
    },
    spikes(len) {
      const end = z + len;
      while (z < end) { const gap = between(17, 23); const next = mod(open + pick([-1, 1, 1, -1, 2, -2, 3])); const keep = [next, mod(next + pick([1, -1, 2]))]; let shut = some(others(keep), 4); if (!shut.includes(open)) shut[0] = open; dress(z, z + gap, [], 0.6); z += gap; shut = spare(shut, z); row(z, between(3, 6), shut); open = next; z += 6; } close();
    },
    flood(len) { // the two floors go under for the whole stretch, then waves climb one wall at a time while the roof drops teeth
      const lo = floors, high = others(lo), a = z + 16, b = z + len; parts.at(-1).flood = { a: a - 6, b };
      lo.forEach((l) => put(l, a, b - 3, "lava")); open = pick(high); put(pick(high.filter((l) => l !== open)), z + 16, z + 36, "crystal"); let y = z + between(34, 40);
      while (y < b - 10) { const next = pick(high.filter((l) => l !== open)), shut = some(high.filter((l) => l !== next), 2); if (!shut.includes(open)) shut[0] = open; shut.forEach((l) => put(l, y, y + (high.indexOf(l) % 3 ? 4 : 9), high.indexOf(l) % 3 ? "spikes" : "wave")); const gap = between(20, 27); if (r() < 0.75) put(next, y + 5, y + gap + 8, "crystal"); open = next; y += gap; }
      z = b;
    },
    rocks(len) { // boulders come out of the roof onto a surface: dust first, then the rock
      const end = z + len;
      while (z < end) { const gap = between(15, 20); const next = mod(open + pick([-1, 1, 2, -2])); const drop = some(others([next, mod(next + 3)]), 3 + Math.floor(r() * 2)); if (!drop.includes(open)) drop[0] = open; dress(z, z + gap, [], 0.35); z += gap; drop.forEach((l, i) => put(l, z + i * 1.5, z + i * 1.5 + 4, "boulder", { from: 46 })); open = next; z += 6; }
    },
    narrow(len) { // one lane at a time, stepping round the ring; the old and the new lane are both open for a moment
      const end = z + len; let a = z + 14; const way = pick([1, -1]);
      others([open]).forEach((l) => l === open || put(l, a, a + 26, "wall", { deep: 1 }));
      put(open, a + 2, a + 24, "crystal"); let at = a + 26;
      while (at < end) { const next = mod(open + (r() < 0.78 ? way : 2 * way)), over = 13, seg = between(24, 30); others([open, next]).forEach((l) => put(l, at, at + over, "wall", { deep: 1 })); others([next]).forEach((l) => put(l, at + over, at + over + seg, "wall", { deep: 1 })); put(next, at + 3, at + over + seg, r() < 0.72 ? "crystal" : "rough"); open = next; at += over + seg; }
      z = at + 4;
    },
  };
  const add = (kind, len) => { parts.push({ kind, z0: z }); PARTS[kind](len); parts.at(-1).z1 = z; };
  add("open", 70); add("spikes", 95); add("flood", 105); add("rocks", 90); add("narrow", 95); // one of each to start, short
  let last = "narrow";
  while (z < length - 170) { const k = pick(["open", "spikes", "flood", "rocks", "narrow"].filter((q) => q !== last)); add(k, between(120, 175)); last = k; }
  parts.push({ kind: "run in", z0: z, z1: length });
  // A deadly span wins over what it lies on.
  return { seed, length, spans: spans.filter((s) => s.z0 < length - 26).map((s) => ({ ...s, z1: Math.min(s.z1, length) })).sort((a, b) => a.z0 - b.z0), parts };
}

export const kindAt = (c, lane, z) => { let k = "rock"; for (const s of c.spans) { if (s.z0 > z) break; if (s.lane === lane && z < s.z1) { if (DEADLY.has(s.kind)) return s.kind; k = s.kind; } } return k; };
/** The cave as a table, a metre a row, for the players' planning. */
export function table(c) { const t = []; for (let z = 0; z < c.length + 80; z++) t.push([0, 1, 2, 3, 4, 5].map((l) => (z < c.length ? kindAt(c, l, z + 0.5) : "rock"))); return t; }

export const glowAt = (c, lane, z) => { for (const s of c.spans) { if (s.z0 > z) break; if (s.lane === lane && s.kind === "crystal" && z < s.z1) return Math.min(1, (z - s.z0) / RULES.vein.grow); } return 0; };
export function newRun(c, lane = 0) { return { c, t: 0, z: 0, v: RULES.start, lane, leap: null, want: null, hold: 0, safe: 0, hits: 0, clean: 0, done: null, log: [], air: 0, on: { rock: 0, crystal: 0, rough: 0 }, leaps: 0, top: 0 }; }
export function tap(s, lane) {
  if (s.done !== null || s.hold > 0) return;
  if (s.leap) { if (s.leap.t1 - s.t <= RULES.buffer && lane !== s.leap.to) s.want = lane; return; }
  if (lane === s.lane) return;
  const d = ring(s.lane, lane);
  s.leap = { from: s.lane, to: lane, t0: s.t, t1: s.t + RULES.leap[d], d }; s.leaps++; s.log.push({ t: s.t, z: s.z, what: "leap", from: s.lane, to: lane, d });
}
export function step(s, dt = 1 / 60) {
  if (s.done !== null) return;
  s.t += dt; s.clean += dt; s.safe = Math.max(0, s.safe - dt);
  const lift = Math.min(RULES.climb.most, s.clean * RULES.climb.every), pull = ([eq, k]) => { s.v += (eq - s.v) * (1 - Math.exp(-k * dt)); };
  if (s.hold > 0) { s.hold -= dt; s.v = 3.2; if (s.hold <= 0) s.v = RULES.start; }
  else if (s.leap) { pull(RULES.air); s.air += dt; if (s.t >= s.leap.t1) { s.lane = s.leap.to; s.leap = null; s.log.push({ t: s.t, z: s.z, what: "land", lane: s.lane }); if (s.want !== null) { const w = s.want; s.want = null; tap(s, w); } } }
  if (!s.leap && s.hold <= 0) {
    const k = kindAt(s.c, s.lane, s.z);
    if (DEADLY.has(k)) { if (s.safe <= 0) { s.log.push({ t: s.t, z: s.z, what: "hit", kind: k, v: s.v, lane: s.lane }); s.hold = RULES.hold[Math.min(s.hits, 4)]; s.hits++; s.safe = s.hold + RULES.safe; s.clean = -s.hold; s.v = 3.2; } else pull(RULES.ground.rough); }
    else if (k === "crystal") { const q = glowAt(s.c, s.lane, s.z), { dull, bright } = RULES.vein; pull([lift * 0.6 + dull[0] + (bright[0] - dull[0]) * q, dull[1] + (bright[1] - dull[1]) * q]); s.on[k] += dt; }
    else { const [eq, h] = RULES.ground[k]; pull([eq + (k === "rock" ? lift : 0), h]); s.on[k] += dt; }
  }
  s.z += s.v * dt; s.top = Math.max(s.top, s.v);
  if (s.z >= s.c.length) s.done = s.t;
}

/* ---------------------------------------------------------------- players: they see so far, plan so far, and miss by so much */
export const PLAYERS = {
  //          sees: metres read ahead · think: seconds from seeing to deciding (so speed eats into what is read) · settle: time wanted on a surface before the next danger · edge: slack kept before a danger (s) · shake: timing error (s) · slip: wrong surface · blind: rows not noticed until close · fast: how much they care about the fast surfaces
  master: { sees: 85, think: 0.22, settle: 0.2, edge: 0.09, shake: 0.018, slip: 0.003, blind: 0, fast: 1, late: 0.3 },
  good: { sees: 44, think: 0.5, settle: 0.24, edge: 0.16, shake: 0.055, slip: 0.025, blind: 0.04, fast: 0.45, late: 0.45 },
  beginner: { sees: 28, think: 0.8, settle: 0.26, edge: 0.26, shake: 0.11, slip: 0.09, blind: 0.13, fast: 0.08, late: 0.6 },
};
export function player(name, c, seed, tune = {}) {
  const p = { ...PLAYERS[name], ...tune }, r = rng(seed), T = table(c), seen = new Map();
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
  const spots = new Map(c.spans.filter((s) => DEADLY.has(s.kind)).map((s) => [s, r() < p.blind]));
  let next = 0, due = null;
  // Boulders are not there until they fall; a blind row is only seen from `late` seconds away.
  const known = (z, lane, me, v) => { const k = T[Math.floor(z)]?.[lane] ?? "rock"; if (!DEADLY.has(k)) return k; const s = c.spans.find((q) => q.lane === lane && z >= q.z0 && z < q.z1 && DEADLY.has(q.kind)); if (s && ((spots.get(s) && s.z0 - me > v * p.late) || (s.kind === "boulder" && s.z0 - me > s.from))) return "rock"; return k; };
  function plan(s) { // the best way through what can be seen: most speed built, fewest leaps, nothing hit
    const v = Math.max(s.v, 9), z0 = Math.floor(s.z), H = Math.max(5, Math.min(Math.round(p.sees - p.think * v), 100)), W = { rock: 0.28,  rough: 0.28 - 0.95 * Math.max(p.fast, 0.12), dead: -60 };
    const G = []; for (let i = 0; i <= H; i++) G.push([0, 1, 2, 3, 4, 5].map((l) => known(z0 + i, l, s.z, v)));
    const best = Array.from({ length: H + 1 }, () => Array(6).fill(0)), act = Array.from({ length: H + 1 }, () => Array(6).fill(-1)), slack = Math.ceil(p.edge * v), rest = Math.ceil(p.settle * v);
    for (let i = H - 1; i >= 0; i--) for (let l = 0; l < 6; l++) {
      const k = G[i][l]; let b = (DEADLY.has(k) ? W.dead : k === "crystal" ? 0.28 + p.fast * (0.25 + 2.4 * glowAt(c, l, z0 + i)) : W[k]) + best[i + 1][l], a = -1;
      for (let m = 0; m < 6; m++) if (m !== l) { const d = ring(l, m), n = Math.max(1, Math.round(RULES.leap[d] * v)), j = Math.min(H, i + n); let bad = 0; for (let q = -2; q < rest; q++) if (j + q >= 0 && j + q <= H && DEADLY.has(G[j + q][m])) bad = 1; const w = -0.5 - 0.35 * d - 0.25 * n + (bad ? W.dead : 0) + best[j][m]; if (w > b + 1e-6) { b = w; a = m; } }
      best[i][l] = b; act[i][l] = a;
    }
    // Walk the plan to its first leap; leave `edge` before a danger rather than on its lip.
    for (let i = 0; i < H; i++) if (act[i][s.lane] >= 0) { let at = i; for (let q = 1; q <= slack; q++) if (i + q <= H && DEADLY.has(G[i + q][s.lane])) { at = Math.max(0, i - (slack - q)); break; } return { in: at / v, to: act[i][s.lane] }; }
    return null;
  }
  return (s) => {
    if (s.done !== null) return null;
    if (due && s.t >= due.t) { const d = due; due = null; next = s.t + 0.05; if (!s.leap && s.hold <= 0) { tap(s, d.to); return d.to; } return null; }
    if (due || s.leap || s.hold > 0 || s.t < next) return null;
    next = s.t + 0.05;
    const m = plan(s);
    if (m && m.in < 0.1 + p.shake * 2) { let to = m.to; if (r() < p.slip) to = mod(to + (r() < 0.5 ? 1 : -1)); due = { t: s.t + Math.max(0, m.in + gauss() * p.shake), to }; }
    return null;
  };
}
export function play(c, name, seed, tune, keep = false) {
  const s = newRun(c, 0), bot = player(name, c, seed, tune), rec = [];
  while (s.done === null && s.t < RULES.clock) { const to = bot(s); step(s); if (keep) rec.push({ t: s.t, z: s.z, v: s.v, lane: s.lane, leap: s.leap && { ...s.leap }, hold: s.hold, clean: s.clean, hits: s.hits, tap: to }); }
  return keep ? { s, rec } : s;
}
