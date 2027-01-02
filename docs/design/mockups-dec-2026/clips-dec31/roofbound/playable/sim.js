// Roofbound, the lava sprint, as a playable prototype. Not game code: floats, seconds and metres.
// Six surfaces in a ring (0 to 5). Press another surface to leap to it; hold your own to slide.
// Speed comes from four things: clean running, crystal, leaving late, and smashing a wall on a full charge.
export const RULES = {
  start: 9, jog: 10, most: 40, // m/s: at the gun, after a stumble, and the most there can be
  ground: { rock: [17, 0.24], rough: [12, 0.5] }, // the speed each surface pulls you towards, and how hard
  climb: { every: 0.3, most: 6 }, // every clean second lifts what the ground will carry
  vein: { grow: 60, dull: [23, 0.2], bright: [38, 0.44] }, // crystal is slow at its start and fierce at its end
  air: [8, 0.3], leap: [0, 0.24, 0.34, 0.46], buffer: 0.16, // seconds in the air: next door, two round, right across; a press this late in a leap is kept
  late: { window: 0.3, best: 0.12, kick: [0.6, 1.6] }, // leave with this little time to the danger ahead and you are kicked on
  slide: { pull: [13, 0.3], least: 0.3 }, // a slide builds nothing; a quick press still ducks for this long
  charge: { fill: 2.5, dash: 0.62, armed: 0.9, smash: 10, burn: 4 }, // seconds of crystal to fill; how much shorter a dash is; how long after landing it still breaks rock; the kick through it, and the seconds that speed then holds without fading
  grace: 0.075, // touch a danger and press within this long, and it counts as a very late leap
  hold: [0.45, 0.6, 0.75, 0.9, 1], safe: 1.1, clock: 90, length: 2300,
};
export const rng = (s) => { let a = s >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const ring = (a, b) => { const d = Math.abs(a - b) % 6; return Math.min(d, 6 - d); };
const mod = (n) => ((n % 6) + 6) % 6;
export const DEADLY = new Set(["spikes", "lava", "wave", "boulder", "wall", "block", "bar"]);

/* ------------------------------------------------------------------ the cave */
export function deal(seed, length = RULES.length) {
  const r = rng(seed), spans = [], parts = [], floors = [0, 5];
  const pick = (a) => a[Math.floor(r() * a.length)], between = (a, b) => a + r() * (b - a), ALL = [0, 1, 2, 3, 4, 5];
  const put = (lane, z0, z1, kind, more = {}) => z1 > z0 && spans.push({ lane: mod(lane), z0, z1, kind, ...more });
  const others = (keep) => ALL.filter((l) => !keep.includes(l));
  const some = (list, n) => { const a = [...list], o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; };
  let z = 40, open = pick(floors); // `open` is always free: the proof there is a way through without a charge
  const row = (at, deep, shut) => shut.forEach((l) => put(l, at, at + deep, "spikes"));
  const bar = (l, at) => put(l, at, at + 1.6, "bar");
  // Rows of danger with crystal between. `many`: surfaces shut a row; `bars`: how often a long vein runs on under a low bar.
  function rows(len, gap, many, hot, bars, blocks) {
    const end = z + len; let vein = null;
    while (z < end) {
      const g = between(...gap), next = mod(open + pick([-1, 1, 1, -1, 2, -2])), at = z + g, taken = vein ? [vein.lane] : [];
      if (!vein && r() < hot) { const lane = pick(others([open])); vein = { lane, z0: z + between(2, 5), left: 1 + Math.floor(r() * 3), walled: r() < blocks }; }
      else if (r() < hot * 0.7) put(pick(others([open, ...taken])), z + between(1, 5), at - 1, "crystal");
      if (r() < 0.55) put(open, z + 4, at - 2, "rough"); // the lazy way through is the slow way
      let shut = some(others([next, vein?.lane ?? next, mod(next + pick([1, -1, 3]))]), many); if (!shut.includes(open) && open !== next && open !== vein?.lane) shut[0] = open;
      if (vein) { vein.left--; if (vein.left < 0) { put(vein.lane, vein.z0, at, "crystal"); if (vein.lane !== next && !shut.includes(vein.lane)) shut.push(vein.lane); vein = null; } else if (vein.walled && vein.left === 0) { put(vein.lane, at, at + 2.4, "block"); } else if (r() < bars) bar(vein.lane, at + 1); }
      row(at, between(3, 5), shut); open = next; z = at + 5;
    }
    if (vein) put(vein.lane, vein.z0, z, "crystal");
  }
  const PARTS = {
    open: (len) => rows(len, [32, 40], 3, 0.85, 0.45, 0.35),
    spikes: (len) => rows(len, [24, 30], 3, 0.6, 0.5, 0.25),
    low(len) { // low bars right across: some surfaces have a bar to slide under, the rest are spikes
      const end = z + len; while (z < end) { const g = between(26, 33), at = z + g, lanes = [open, mod(open + 3), ...some(others([open, mod(open + 3)]), 1)]; if (r() < 0.8) put(open, z + 3, at + 12, "crystal"); row(at, 3, others(lanes)); lanes.forEach((l) => bar(l, at + 0.7)); z = at + 4; if (r() < 0.6) { const nx = mod(open + pick([-1, 1])); const at2 = z + between(24, 30); row(at2, 4, [open, mod(nx + 3), mod(nx + 2)]); put(nx, z + 6, at2 + 8, "crystal"); open = nx; z = at2 + 4; } }
    },
    vault(len) { // a feeder of crystal, a rock wall across the fast line, and the best crystal in the cave behind it
      const end = z + len;
      while (z < end) {
        const feed = r() < 0.5 ? open : mod(open + pick([-1, 1])), way = pick([1, -1]), prize = mod(feed + way * pick([1, 1, 2])), round = mod(feed - way), a = z + 4, b = a + between(60, 68), w = b + between(5, 9);
        put(feed, a, b, "crystal"); if (r() < 0.6) bar(feed, a + (b - a) * between(0.42, 0.6)); row(a + (b - a) * 0.5, 4, some(others([feed, mod(feed + 3), open, round]), 2));
        put(feed, b, b + 5, "spikes"); put(mod(feed + 3), b, b + 5, "spikes");
        put(prize, b - 14, w, "crystal"); put(prize, w, w + 2.4, "block"); put(prize, w + 2.4, w + 58, "crystal", { hot: 0.55 });
        others([prize, round, feed]).forEach((l) => put(l, w + 1, w + 30, "rough")); put(round, w - 2, w + 26, "rough"); [mod(prize + 1), mod(prize - 1)].filter((l) => l !== round && l !== feed).forEach((l) => put(l, w + 6, w + 11, "spikes"));
        row(w + 36, 4, some(others([prize, round]), 3)); open = round; z = w + 54;
      }
    },
    flood(len) { // the two floors go under, then waves climb the walls while the roof drops teeth
      const high = others(floors), a = z + 18, b = z + len; parts.at(-1).flood = { a: a - 6, b };
      floors.forEach((l) => put(l, a, b - 3, "lava")); if (!high.includes(open)) open = pick([1, 4]); put(open, z + 18, z + 42, "crystal"); let y = z + between(40, 46);
      while (y < b - 14) { const next = pick([mod(open + 1), mod(open - 1), mod(open + 3)].filter((l) => high.includes(l))), shut = [open, ...some(high.filter((l) => l !== next && l !== open), r() < 0.35 ? 1 : 0)]; shut.forEach((l) => put(l, y, y + (l === 1 || l === 4 ? 8 : 4), l === 1 || l === 4 ? "wave" : "spikes")); const g = between(27, 34); if (r() < 0.8) put(next, y + 4, y + g, "crystal"); open = next; y += g; }
      z = b;
    },
    rocks(len) { // boulders come out of the roof: dust first, then the rock
      const end = z + len;
      while (z < end) { const g = between(24, 30), next = mod(open + pick([-1, 1, 2, -2])), drop = some(others([next, mod(next + 3)]), 2); if (!drop.includes(open)) drop[0] = open; if (r() < 0.5) put(next, z + 8, z + g + 14, "crystal"); z += g; drop.forEach((l, i) => put(l, z + i * 2, z + i * 2 + 3.6, "boulder", { from: 56 })); open = next; z += 6; }
    },
    narrow(len) { // one surface at a time, stepping round the ring
      const end = z + len, way = pick([1, -1]); let at = z + 16; put(open, at - 6, at + 24, "crystal"); others([open]).forEach((l) => put(l, at, at + 26, "wall")); at += 26;
      while (at < end) { const next = mod(open + way), over = 15, seg = between(28, 34); others([open, next]).forEach((l) => put(l, at, at + over, "wall")); others([next]).forEach((l) => put(l, at + over, at + over + seg, "wall")); put(next, at + 3, at + over + seg, r() < 0.75 ? "crystal" : "rock"); if (r() < 0.5) bar(next, at + over + seg * 0.55); open = next; at += over + seg; }
      z = at + 5;
    },
  };
  const add = (kind, len) => { parts.push({ kind, z0: z }); PARTS[kind](len); parts.at(-1).z1 = z; };
  const first = ["open", "spikes", "low", "vault", "rocks", "flood", "narrow"], size = { open: 120, spikes: 120, low: 110, vault: 215, rocks: 105, flood: 130, narrow: 120 };
  first.forEach((k) => add(k, k === "open" ? 100 : k === "vault" ? 60 : size[k] * 0.85)); // one of each to start; then dealt, never the same twice running, a vault at least every third
  let last = "narrow", since = 2; while (z < length - 150) { const k = since >= 2 ? "vault" : pick(first.filter((q) => q !== last && q !== "vault")); since = k === "vault" ? 0 : since + 1; add(k, size[k] * between(0.9, 1.2)); last = k; }
  parts.push({ kind: "run in", z0: z, z1: length });
  return index({ seed, length, spans: spans.filter((s) => s.z0 < length - 30 && s.kind !== "rock").map((s, i) => ({ ...s, z1: Math.min(s.z1, length), id: i })).sort((a, b) => a.z0 - b.z0), parts });
}
const CELL = 8;
function index(c) { c.cells = Array.from({ length: 6 }, () => []); for (const s of c.spans) for (let i = Math.floor(s.z0 / CELL); i <= Math.floor(s.z1 / CELL); i++) (c.cells[s.lane][i] ??= []).push(s); return c; }
/** What is underfoot: a danger if there is one there, else the surface. */
export function spanAt(c, lane, z) { let k = null; for (const s of c.cells[lane][Math.floor(z / CELL)] ?? []) if (z >= s.z0 && z < s.z1) { if (DEADLY.has(s.kind)) return s; if (!k || s.kind === "crystal") k = s; } return k; }
export const kindAt = (c, lane, z) => spanAt(c, lane, z)?.kind ?? "rock";
/** The next danger on a surface, looking as far as `far` metres. */
export function ahead(c, lane, z, far, skip) { let best = null; for (let i = Math.floor(z / CELL); i <= Math.floor((z + far) / CELL); i++) for (const s of c.cells[lane][i] ?? []) if (DEADLY.has(s.kind) && s.z1 > z && s.z0 <= z + far && !(skip?.has(s)) && (!best || s.z0 < best.z0)) best = s; return best; }
export const glowOf = (s, z) => Math.min(1, (s.hot ?? 0) + (z - s.z0) / RULES.vein.grow);

/* ------------------------------------------------------------------ the run */
export function newRun(c, lane = 0) { return { c, t: 0, z: 0, v: RULES.start, lane, leap: null, want: null, held: null, slide: null, charge: 0, armed: 0, burn: 0, hold: 0, safe: 0, doom: null, hits: 0, clean: 0, done: null, over: false, log: [], air: 0, on: { rock: 0, crystal: 0, rough: 0, slide: 0 }, leaps: 0, top: 0, lates: 0, dashes: 0, smashes: 0, slides: 0, broken: new Set(), used: new Set() }; }
const note = (s, what, more) => s.log.push({ t: s.t, z: s.z, lane: s.lane, what, ...more });
const kickOf = (left) => { const { window: w, best, kick } = RULES.late; return left > w ? 0 : kick[0] + (kick[1] - kick[0]) * Math.min(1, (w - left) / (w - best)); };
function leap(s, lane) {
  const d = ring(s.lane, lane), full = s.charge >= 1, near = s.doom?.span ?? ahead(s.c, s.lane, s.z, s.v * RULES.late.window, s.broken);
  if (near && !s.used.has(near)) { const left = Math.max(0, (near.z0 - s.z) / s.v), k = kickOf(left); if (k > 0) { s.used.add(near); s.v = Math.min(RULES.most, s.v + k); s.lates++; note(s, "late", { kick: k, left }); } }
  if (full) { s.charge = 0; s.dashes++; note(s, "dash", { to: lane }); }
  s.slide = null; s.doom = null; s.leap = { from: s.lane, to: lane, t0: s.t, t1: s.t + RULES.leap[d] * (full ? RULES.charge.dash : 1), d, dash: full }; s.leaps++; note(s, "leap", { to: lane, d, dash: full });
}
function duck(s) { if (!s.slide) { s.slide = { t0: s.t, until: s.t + RULES.slide.least }; s.slides++; note(s, "slide"); } if (s.doom?.span.kind === "bar") s.doom = null; }
/** A finger goes down on a surface. */
export function press(s, lane) { if (s.over || s.hold > 0) return; s.held = lane; if (s.leap) { if (lane !== s.leap.to && s.leap.t1 - s.t <= RULES.buffer) s.want = lane; return; } if (lane === s.lane) duck(s); else leap(s, lane); }
export function release(s) { s.held = null; }
function hit(s, span) { note(s, "hit", { kind: span.kind, v: s.v }); s.hold = RULES.hold[Math.min(s.hits, 4)]; s.hits++; s.holdLen = s.hold; s.safe = s.hold + RULES.safe; s.clean = 0; s.charge = 0; s.armed = 0; s.burn = 0; s.slide = null; s.held = null; s.doom = null; s.v = 3.2; }
export function step(s, dt = 1 / 60) {
  if (s.over) return; s.t += dt; s.clean += dt; s.safe = Math.max(0, s.safe - dt); s.armed = Math.max(0, s.armed - dt); s.burn = Math.max(0, s.burn - dt);
  const R = RULES, lift = Math.min(R.climb.most, s.clean * R.climb.every), pull = ([eq, k]) => { if (s.burn <= 0 || eq > s.v) s.v += (eq - s.v) * (1 - Math.exp(-k * dt)); };
  if (s.hold > 0) { s.hold -= dt; s.v = 3.2; if (s.hold <= 0) { s.hold = 0; s.v = R.jog; } }
  else if (s.leap) { pull(R.air); s.air += dt; if (s.t >= s.leap.t1) { s.lane = s.leap.to; if (s.leap.dash) s.armed = R.charge.armed; s.leap = null; note(s, "land"); if (s.want !== null) { const w = s.want; s.want = null; if (w !== s.lane) leap(s, w); } else if (s.held === s.lane) duck(s); } }
  if (!s.leap && s.hold <= 0) {
    if (s.slide && s.held !== s.lane && s.t >= s.slide.until) s.slide = null;
    const span = spanAt(s.c, s.lane, s.z), k = span?.kind ?? "rock"; let ground = k;
    if (DEADLY.has(k)) {
      ground = "rock"; if (s.broken.has(span)) ground = "crystal";
      else if (k === "bar" && s.slide) { ground = "crystal"; if (!s.used.has(span)) { s.used.add(span); note(s, "under"); } }
      else if (k === "block" && s.armed > 0) { s.broken.add(span); s.armed = 0; s.burn = R.charge.burn; s.smashes++; s.v = Math.min(R.most, s.v + R.charge.smash); note(s, "smash"); }
      else if (s.safe <= 0) { if (!s.doom) s.doom = { span, t: s.t + R.grace }; else if (s.t >= s.doom.t) return hit(s, s.doom.span), (s.z += s.v * dt), void 0; }
    } else if (s.doom && s.t >= s.doom.t) return hit(s, s.doom.span), void 0;
    if (ground === "crystal") { const q = span.kind === "crystal" ? glowOf(span, s.z) : 0.4, { dull, bright } = R.vein; if (s.charge < 1) { s.charge = Math.min(1, s.charge + (dt / R.charge.fill) * (0.7 + 0.6 * q)); if (s.charge >= 1) note(s, "full"); } if (s.slide) pull(R.slide.pull); else pull([lift * 0.5 + dull[0] + (bright[0] - dull[0]) * q, dull[1] + (bright[1] - dull[1]) * q]); }
    else if (s.slide) pull(R.slide.pull); else { const [eq, h] = R.ground[ground] ?? R.ground.rock; pull([eq + (ground === "rock" ? lift : 0), h]); }
    s.on[s.slide ? "slide" : ground in s.on ? ground : "rock"] += dt;
  }
  s.z += s.v * dt; s.top = Math.max(s.top, s.v); if (s.z >= s.c.length) { s.done = s.t; s.over = true; s.z = s.c.length; note(s, "home"); } else if (s.t >= R.clock) { s.over = true; note(s, "time"); }
}

/* ------------------------------------------------------------------ made-up players
   sees: metres read ahead · think: seconds lost to deciding · settle: seconds wanted on a surface before its next danger · edge: seconds kept before a danger
   shake: timing error, seconds · slip: presses the wrong surface · blind: dangers noticed late · fast: how much crystal counts · brave: tries for the late kick · plan: carries a charge to a wall on purpose */
export const PLAYERS = {
  master: { sees: 88, think: 0.2, settle: 0.2, edge: 0.1, shake: 0.022, slip: 0.003, blind: 0, fast: 1, brave: 1, plan: 1, late: 0.3 },
  good: { sees: 48, think: 0.5, settle: 0.28, edge: 0.24, shake: 0.085, slip: 0.05, blind: 0.09, fast: 0.4, brave: 0.3, plan: 0.25, late: 0.45 },
  beginner: { sees: 34, think: 0.7, settle: 0.3, edge: 0.34, shake: 0.12, slip: 0.08, blind: 0.14, fast: 0.15, brave: 0, plan: 0, late: 0.6 },
};
const Q = 6; // the charge, in fifths, for planning
export function player(name, c, seed, tune = {}) {
  const p = { ...PLAYERS[name], ...tune }, r = rng(seed), blind = new Set(c.spans.filter((s) => DEADLY.has(s.kind) && r() < p.blind)); let next = 0, due = null, letGo = 0;
  const gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r());
  const seen = (sp, me, v) => !(sp.kind === "boulder" && sp.z0 - me > sp.from) && !(blind.has(sp) && sp.z0 - me > v * p.late);
  function plan(s) {
    const v = Math.max(s.v, 10), z0 = s.z, H = Math.max(8, Math.min(90, Math.round(p.sees - p.think * v))), R = RULES, lift = Math.min(R.climb.most, s.clean * R.climb.every), per = (eq, k) => (k * (eq - v)) / v, gain = (x) => (x > 0 ? x * p.fast : x * Math.max(p.fast, 0.2));
    const N = H + 1, G = [], CH = []; // per lane and metre: kind (0 ground, 1 deadly, 2 bar, 3 block), worth of the ground, charge gained
    for (let l = 0; l < 6; l++) { const g = new Uint8Array(N), w = new Float32Array(N), q = new Float32Array(N); for (let i = 0; i < N; i++) { const z = z0 + i + 0.5, sp = spanAt(c, l, z), k = sp?.kind; if (sp && DEADLY.has(k) && !s.broken.has(sp) && !(k === "block" && l === s.lane && s.armed > (sp.z0 - z0) / v) && seen(sp, z0, v)) { g[i] = k === "bar" && p.slide !== 0 ? 2 : k === "block" ? 3 : 1; w[i] = per(17 + lift, 0.24); } else if (k === "crystal") { const u = glowOf(sp, z), { dull, bright } = R.vein; w[i] = gain(per(lift * 0.5 + dull[0] + (bright[0] - dull[0]) * u, dull[1] + (bright[1] - dull[1]) * u)); q[i] = ((0.7 + 0.6 * u) / R.charge.fill / v) * (Q - 1); } else w[i] = k === "rough" ? gain(per(12, 0.5)) : per(17 + lift, 0.24); } G.push(g); CH.push(w, q); }
    const bad = G.map((g) => { const a = new Int16Array(N + 1); for (let i = 0; i < N; i++) a[i + 1] = a[i] + (g[i] ? 1 : 0); return a; }), nx = G.map((g) => { const a = new Int16Array(N); let d = 999; for (let i = N - 1; i >= 0; i--) { d = g[i] ? 0 : d + 1; a[i] = d; } return a; });
    const size = 6 * Q, best = new Float32Array((N + 1) * size), act = new Int8Array(N * size).fill(-1), rest = Math.ceil(p.settle * v), slideCost = (R.slide.pull[1] * (R.slide.pull[0] - v) * 0.42) * 0.7;
    const T = [0, 1, 2, 3].map((d) => Math.max(1, Math.round(R.leap[d] * v))), TD = [0, 1, 2, 3].map((d) => Math.max(1, Math.round(R.leap[d] * R.charge.dash * v))), airOf = (n) => (R.air[1] * (R.air[0] - v) * n) / v;
    for (let l = 0; l < 6; l++) for (let q = 0; q < Q; q++) best[H * size + l * Q + q] = p.plan * q * 1.3;
    for (let i = H - 1; i >= 0; i--) for (let l = 0; l < 6; l++) { const g = G[l][i], w = CH[l * 2][i], up = CH[l * 2 + 1][i];
      for (let q = 0; q < Q; q++) {
        const f = Math.min(Q - 1, q + up), f0 = Math.floor(f), fr = f - f0, stay = best[(i + 1) * size + l * Q + f0] * (1 - fr) + best[(i + 1) * size + l * Q + Math.min(Q - 1, f0 + 1)] * fr;
        let b = stay + w + (g === 1 || g === 3 ? -60 : g === 2 ? slideCost / 1.6 : 0), a = -1;
        if (g !== 1 && g !== 3) { const full = q === Q - 1, left = nx[l][i] / v, kick = p.brave && nx[l][i] < 900 ? kickOf(Math.max(left, p.edge)) * p.brave * (nx[l][i] >= 1 ? 1 : 0) : 0;
          for (let m = 0; m < 6; m++) if (m !== l) { const d = ring(l, m), n = (full ? TD : T)[d], j = Math.min(H, i + n); let x = airOf(n) - 0.15 + kick - (left < p.edge - 0.6 / v ? 9 : 0), at = j, okay = true;
            if (full && p.plan > 0) { const reach = Math.min(H, Math.round(i + n + R.charge.armed * v * 0.8)); let bl = -1; for (let y = j; y < reach; y++) { if (G[m][y] === 3) { bl = y; break; } if (G[m][y]) break; } if (bl >= 0) { let e = bl; while (e < H && G[m][e] === 3) e++; for (let y = j; y < e; y++) x += CH[m * 2][y]; x += R.charge.smash * (1 + R.charge.burn * 0.24) * p.plan; at = e; okay = false; } }
            if (okay && bad[m][Math.min(N, j + rest)] - bad[m][Math.max(0, j - 2)]) x -= 60; x += best[at * size + m * Q]; if (!full) x += best[at * size + m * Q + q] - best[at * size + m * Q];
            if (x > b + 1e-5) { b = x; a = m; } } }
        best[i * size + l * Q + q] = b; act[i * size + l * Q + q] = a; } }
    let q = Math.min(Q - 1, s.charge >= 1 ? Q - 1 : Math.min(Q - 2, s.charge * (Q - 1)));
    for (let i = 0; i < H; i++) { const l = s.lane, a = act[i * size + l * Q + Math.floor(q)]; q = Math.min(Q - 1, q + CH[l * 2 + 1][i]); if (G[l][i] === 2 && a < 0) { const sp = ahead(c, l, z0 + i - 1, 4, s.broken); return { slide: sp, in: ((sp?.z0 ?? z0 + i) - z0) / v - Math.max(0.08, p.edge) }; } if (a >= 0) { const sp = ahead(c, l, z0 + i, v * 0.45, s.broken); let t = i / v; if (sp && seen(sp, z0, v)) { const u = (sp.z0 - z0) / v - p.edge; if (Math.abs(u - t) < 1.1 / v) t = u; } return { in: Math.max(0, t), to: a }; } }
    return null;
  }
  return (s) => {
    if (s.over) return null; if (letGo && s.t >= letGo) { letGo = 0; release(s); }
    if (due) { if (s.t < due.t) return null; const d = due; due = null; next = s.t + 0.05; if (s.leap || s.hold > 0) return null; if (d.slide) { press(s, s.lane); letGo = s.t + Math.max(0.05, (d.slide.z1 - s.z) / s.v + 0.06 + Math.abs(gauss()) * p.shake); return s.lane; } press(s, d.to); letGo = s.t + 0.08; return d.to; }
    if (s.leap || s.hold > 0 || s.slide || s.t < next) return null; next = s.t + 0.05;
    const m = plan(s); if (m && m.in < 0.1 + p.shake * 2) { if (m.slide) due = { t: s.t + Math.max(0, m.in + gauss() * p.shake * 0.8), slide: m.slide }; else { let to = m.to; if (r() < p.slip) to = mod(to + (r() < 0.5 ? 1 : -1)); if (to !== s.lane) due = { t: s.t + Math.max(0, m.in + gauss() * p.shake), to }; } }
    return null;
  };
}
export function play(c, name, seed, tune) { const s = newRun(c, 0), bot = player(name, c, seed, tune); while (!s.over) { bot(s); step(s); } return s; }
