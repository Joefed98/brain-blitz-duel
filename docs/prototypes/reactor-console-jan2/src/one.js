/* The reactor itself, with two ways to work it. Same orders, same pay, same look.
   "One Thumb": hold the core and the fire grows by itself and goes where the thumb goes. Let go and the rods slam in.
   "Two Hands": the left hand holds the rods back on a lever, and how far back is how big the fire is; the other thumb pushes the fire about
   and can come and go. Let go of the lever and the rods slam in.
   Each gauge reads the size of the fire, tilted by where it is: pushing it all the way to one machine's port adds TILT there and takes
   half of that from each of the others. So three orders fit one fire only if they are not too far apart.
   Whatever needles are in their brackets at the slam are carried out together. */
for (const way of ["one", "two"]) {
const two = way === "two", DIR = [[-Math.cos(Math.PI / 6), .5], [0, -1], [Math.cos(Math.PI / 6), .5]];   // Heat lower left, Power at the top, Pressure lower right
const S = { secs: 60, n: 3, names: ["Heat", "Power", "Pressure"], EMBER: 6, TILT: 23, RED: 95, PULL: 190, DRAG: 26, BLOW: 36, FULL: two ? 3200 : 3200, RATE: [46, 62], SWELL: 7, MULT: [0, 1, 2, 5], LO: 12, HI: 86 };
const gauges = (x, y, f) => DIR.map(d => f + S.TILT * (x * d[0] + y * d[1]));
const grow = (t) => (t >= O.DOWN ? 20 : t >= O.PEAK ? 29 : O.at(t, 17, 25)) / 60;
const create = (seed) => {
  const r = K.rng(seed * 6571 + 17), o = O.deal(r, 3, S.LO, S.HI, 2), moods = [{ t: 0, x: 0, y: 0, z: 0 }];
  // The core's mood: a pull on the fire, new every few seconds and stronger as the minute goes on.
  for (let t = 7 * 60; t < O.END;) { const a = r() * 6.283, z = (r() < .5 ? -1 : 1) * O.at(t, .3, 1) * S.SWELL, m = O.at(t, .1, .3) * (.7 + .5 * r()); moods.push({ t, x: Math.cos(a) * m, y: Math.sin(a) * m, z }); t += t > O.DOWN ? K.ri(r, 90, 150) : K.ri(r, 200, 400); }
  // The Shutdown order: three marks that one fire can always meet.
  const a = r() * 6.283, d = .35 + .4 * r(), last = gauges(Math.cos(a) * d, Math.sin(a) * d, 48 + 14 * r()).map(Math.round);
  return { t: 0, names: S.names, o, moods, last, mood: [0, 0, 0], x: 0, y: 0, vx: 0, vy: 0, f: S.EMBER, g: [6, 6, 6], lock: 0, held: false, need: false, red: [0, 0, 0], lamps: O.LAMPS, awake: [1, 1, 1], lo: S.LO, hi: S.HI, slams: 0, over: null, ev: [] };
};
const slam = (s) => {
  const o = s.o; s.held = false;
  if (o.down) { if (s.f < 20 && s.t < O.END) return; s.slams++; o.down.got = s.g.map((v, i) => O.hitAt(v, s.last[i], o.down.half)); s.ev.push(["shutdown", o.down.got, s.g.slice()]); s.over = "held"; return; }
  if (s.f < 11) return;
  const js = [0, 1, 2].map(i => O.inside(s, i, s.g)), on = js.map(j => j < 0 ? 0 : O.hit(s, j, s.g)), n = on.filter(Boolean).length; let sum = 0;
  js.forEach((j, i) => { if (j >= 0) sum += O.worth(s, j, on[i], s.g); });
  const got = n ? O.earn(s, sum * S.MULT[n]) : 0; s.ev.push(["slam", on, n, got, s.f]); js.forEach(j => { if (j >= 0) O.file(s, j); });
  o.boards[n]++; s.slams++; s.lock = 14;
};
/* inp: { down, x, y, cool, rods }. x and y run from -1 to 1 across the core. `rods` is the lever, null when let go, else 0 to 1. */
const step = (s, inp) => {
  if (s.over) return; s.ev = []; s.t++; s.cooling = !!inp.cool; s.demo = inp.rods;
  let m = s.moods[0]; for (const q of s.moods) if (q.t <= s.t) m = q; s.mood[0] += (m.x - s.mood[0]) * .04; s.mood[1] += (m.y - s.mood[1]) * .04; s.mood[2] += (m.z - s.mood[2]) * .04;
  if (s.t === O.DOWN) { if (s.held) slam(s); s.o.tickets.fill(null); s.o.down = { half: 4.5, got: [0, 0, 0] }; s.lock = 50; s.need = true; s.ev.push(["down"]); }
  O.tick(s); if (s.over) return;
  const hold = two ? inp.rods != null : inp.down; if (!hold) s.need = false; if (s.lock > 0) { s.lock--; s.f += (S.EMBER - s.f) * .25; }
  const down = hold && !s.lock && !s.need; let tx = s.mood[0], ty = s.mood[1];
  if (inp.down) { const d = Math.hypot(inp.x, inp.y), k = d > 1 ? 1 / d : 1; tx += inp.x * k; ty += inp.y * k; }
  s.vx += ((tx - s.x) * S.PULL - s.vx * S.DRAG) / 60; s.vy += ((ty - s.y) * S.PULL - s.vy * S.DRAG) / 60; s.x += s.vx / 60; s.y += s.vy / 60;
  const d = Math.hypot(s.x, s.y); if (d > 1) { s.x /= d; s.y /= d; }
  if (s.held && !down) { slam(s); if (s.over) return; }
  if (down) { s.held = true; const by = two ? K.clamp(S.EMBER + inp.rods * 92 + s.mood[2] - s.f, -S.RATE[1] / 60, S.RATE[0] / 60) : grow(s.t) * (inp.cool ? -1 : 1); s.f = K.clamp(s.f + by, S.EMBER, 110); } else if (!s.lock) s.f += (S.EMBER - s.f) * .1;
  s.g = gauges(s.x, s.y, s.f).map(v => K.clamp(v, 0, 100));
  for (let i = 0; i < 3; i++) { if (s.g[i] >= S.RED) { if (++s.red[i] === 1) s.ev.push(["red", i]); } else s.red[i] = Math.max(0, s.red[i] - 2); }
  const b = s.red.findIndex(v => v > S.BLOW); if (b >= 0) { s.ev.push(["blow", b]); O.lose(s); s.red.fill(0); s.held = false; s.need = true; s.lock = 45; if (s.over) return; }
  if (s.t >= O.END) { if (s.held) slam(s); s.over = "held"; }
};
const score = (s) => O.score(s, S.FULL);

/* Made-up players. Each looks at the needles late, picks a plan, puts a thumb down roughly where it thinks the place is,
   corrects from the needles, and lets go when it thinks they are in. `plan` is what it thinks about; the rest is its hands and eyes. */
const SK = {
  beginner: { see: 24, think: 40, map: .34, fix: .03, shake: .05, v: 1.6, timing: 7, cool: 0, sure: .9 },
  good: { see: 16, think: 22, map: .2, fix: .06, shake: .03, v: 2.6, timing: 4, cool: .5, sure: .8 },
  master: { see: 11, think: 12, map: .1, fix: .1, shake: .015, v: 4, timing: 2, cool: 1, sure: .85 },
};
const GRID = []; for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) if (Math.hypot(i, j) <= 6.8) for (let f = 12; f <= 88; f += 4) GRID.push([i / 7, j / 7, f, ...gauges(i / 7, j / 7, f)]);
const GOOD = GRID.filter(q => Math.max(q[3], q[4], q[5]) <= 92).sort((a, b) => a[2] - b[2]);
/* The best place for a set of orders, each [gauge, mark(g), half]. Smaller fires are quicker. */
const bestPlace = (want) => {
  let b = null, bc = 1e9; const g = [0, 0, 0];
  for (const q of GOOD) { let c = q[2] * .008; if (c > bc) break; g[0] = q[3]; g[1] = q[4]; g[2] = q[5]; for (const w of want) { const e = (g[w[0]] - w[1](g)) / w[2]; c += e * e; if (c > bc) break; } if (c < bc) { bc = c; b = q; } }
  if (!b) return null; let err = 0; for (const w of want) err = Math.max(err, Math.abs(b[3 + w[0]] - w[1]([b[3], b[4], b[5]])) / w[2]); return { x: b[0], y: b[1], f: b[2], err };
};
const wants = (s, l) => s.o.down ? [0, 1, 2].map(i => [i, () => s.last[i], 4.5]) : l.map(j => [O.gaugeOf(s, j), g => O.mark(s, j, g), s.o.tickets[j].half]);
/* Every way of picking at most one order from each gauge. */
const sets = (s, up) => { let out = [[]]; for (let i = 0; i < 3; i++) out = out.flatMap(l => [l, ...up.filter(j => O.gaugeOf(s, j) === i).map(j => [...l, j])]); return out.filter(l => l.length); };
const choose = (s, plan, k) => {
  const place = l => bestPlace(wants(s, l)), o = s.o; if (o.down) return { list: [0, 1, 2], p: place() };
  const up = [...o.tickets.keys()].filter(j => o.tickets[j] && o.tickets[j].left > 70); if (!up.length) return null;
  const old = up.slice().sort((a, b) => o.tickets[a].left - o.tickets[b].left), one = (l, n) => { const seen = new Set(); return l.filter(j => { const i = O.gaugeOf(s, j); return !seen.has(i) && seen.add(i); }).slice(0, n); };
  const low = up.slice().sort((a, b) => o.tickets[a].v - o.tickets[b].v), high = low.slice().reverse(), fixed = { "highest two": () => one(high, 2), "highest each": () => one(high, 3), oldest: () => one(old, 1), "oldest two": () => one(old, 2), "oldest each": () => one(old, 3), lowest: () => one(low, 1), "lowest two": () => one(low, 2), "lowest each": () => one(low, 3) }[plan];
  if (fixed) { const l = fixed(); return { list: l, p: place(l) }; }
  let b = null, bv = -1; for (const l of sets(s, up)) {
    if (plan === "pairs" && l.length > 2) continue; const p = place(l); if (!p || p.err > .75) continue;
    let v = l.reduce((n, j) => n + O.worth(s, j, 1, gauges(p.x, p.y, p.f)) + (o.tickets[j].urgent && o.tickets[j].left < 300 ? 14 / S.MULT[l.length] : 0), 0) * S.MULT[l.length] * Math.pow(k.sure, l.length - 1);
    v /= (p.f - S.EMBER) / (grow(s.t) * 60) + .9; if (v > bv) { bv = v; b = { list: l, p }; }
  }
  // Nothing fits: wait for a better board rather than waste a fire.
  return b || { list: [old[0]], p: place([old[0]]) };
};
const bot = (kind, seed, rule) => {
  const k = SK[kind], r = K.rng(seed * 91 + 5), plan = rule || { beginner: "oldest", good: "pairs", master: "best" }[kind], hist = []; let go = null, wait = 20, tx = 0, ty = 0, ex = 0, ey = 0, slip = 0, over = 0, lev = 0, ht = 0, ez = 0, wz = 0, wx = 0, wy = 0;
  return (s) => {
    ht = s.held ? ht + 1 : 0; hist.push([s.x, s.y, s.f, tx, ty, s.g, lev]); if (hist.length > k.see + 1) hist.shift(); const h = hist[0];
    const off = { down: two, x: tx, y: ty, cool: false, rods: null };
    if (!go || s.lock) { if (go) { go = null; wait = k.think * (.8 + .4 * r()); } if (wait-- > 0) return off; go = choose(s, plan, k); if (!go || !go.p) { go = null; wait = 6; return off; } const a = r() * 6.283, m = Math.abs(K.gauss(r)) * k.map * 1.4; ex = Math.cos(a) * m; ey = Math.sin(a) * m; slip = K.gauss(r) * k.timing * 1.6; over = 0; go.t = 0; lev = 0; ez = K.gauss(r) * k.map * 30; }
    go.t++; const o = s.o;
    if (!o.down && go.list.some(i => !o.tickets[i])) { const l = go.list.filter(i => o.tickets[i]); if (!l.length) { go = null; wait = k.think; return off; } go.list = l; }
    // Re-aim as brackets move: the same plan, looked at again four times a second.
    if (go.t % 15 === 0 && !o.down) { const l = go.list.filter(i => o.tickets[i]); if (l.some(i => o.tickets[i].kind !== "set")) { go.p = bestPlace(wants(s, l)) || go.p; } }
    // What it has learned of the pull, from where the needles say the fire is.
    if (go.t > 12) { wx += (h[0] - h[3] - wx) * k.fix; wy += (h[1] - h[4] - wy) * k.fix; } ex *= 1 - k.fix; ey *= 1 - k.fix;
    const gx = go.p.x - wx + ex + K.gauss(r) * k.shake, gy = go.p.y - wy + ey + K.gauss(r) * k.shake, d = Math.hypot(gx - tx, gy - ty), v = k.v / 60 * Math.min(1, d * 5 + .1); if (d > .001) { const q = Math.min(1, v / d); tx += (gx - tx) * q; ty += (gy - ty) * q; }
    if (two) { const settled = Math.abs(h[2] - (S.EMBER + h[6] * 92 + wz)) < 9; if (go.t > k.see && settled) wz += (h[2] - S.EMBER - h[6] * 92 - wz) * k.fix; ez *= 1 - k.fix; const want = K.clamp((go.p.f - wz + ez - S.EMBER) / 92, 0, 1); lev += K.clamp(want - lev, -k.v / 50, k.v / 50); }
    // Where the fire must be by now, given what it saw and what its own thumb has done since.
    let f = h[2]; if (two) for (let q = Math.max(0, hist.length - ht); q < hist.length; q++) f += K.clamp(S.EMBER + hist[q][6] * 92 + wz - f, -S.RATE[1] / 60, S.RATE[0] / 60); else if (s.held) f += (go.cool ? -1 : 1) * grow(s.t) * Math.min(k.see, ht);
    const px = h[0] + (tx - h[3]) * .8, py = h[1] + (ty - h[4]) * .8, late = two ? slip * .25 : grow(s.t) * slip, g = gauges(px, py, f + late);
    const ins = wants(s, go.list).filter(w => Math.abs(g[w[0]] - w[1](g)) <= w[2] * (kind === "master" ? .5 : .62)).length;
    const hot = [0, 1, 2].some(i => g[i] > S.RED);
    // One chance: wait until the needles are seen to be in.
    const seen = !o.down || O.END - s.t < 30 || [0, 1, 2].every(i => Math.abs(h[5][i] - s.last[i]) <= (kind === "beginner" ? 9 : 5));
    const spare = o.down ? O.END - s.t > 20 : true;
    if (ht > 8 && ins === go.list.length && seen && f > 12) { const l = { ...off }; go = null; wait = k.think * (.8 + .4 * r()); return l; }
    // Past the place: a better player eases off with the coolant, a worse one lets go with whatever is in.
    go.cool = hot && k.cool ? true : f > go.p.f + 2.5 ? k.cool > r() * .9 || go.cool : f < go.p.f - 2.5 ? false : go.cool;
    if (!two && f > go.p.f + 3.5 && !go.cool) over++; if (go.t > 330 && !o.down || hot && !k.cool && s.red.some(v => v > 6) || over > 14 && spare && !(o.down && k.cool)) { go = null; wait = k.think; return off; }
    return { down: true, x: tx, y: ty, cool: !!go.cool, rods: two ? lev : null };
  };
};
const rules = { "the oldest order": "oldest", "the lowest mark": "lowest", "the oldest two": "oldest two", "the oldest on every gauge": "oldest each", "the lowest two": "lowest two", "the lowest on every gauge": "lowest each", "the highest two": "highest two", "the highest on every gauge": "highest each" };
const mindless = { "hold 1.5 s, let go, in the middle": () => { let n = 0; return () => { const on = n++ % 110 < 90; return { down: on, x: 0, y: 0, cool: false, rods: on ? .5 : null }; }; } };
G[way] = { ...S, S, id: way, create, step, score, gauges, grow, DIR, bot, rules, mindless, bestPlace, idle: () => ({ down: false, x: 0, y: 0, rods: null }) };
}
