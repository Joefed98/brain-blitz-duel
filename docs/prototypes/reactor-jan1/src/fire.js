/* Idea 1, "Hold the Fire": the whole core is one fire and your thumb moves it about.
   Heat is a number from 0 to 1 in each cell of a round grid. Above LIT it feeds itself and climbs; below, it dies. Gold makes power.
   White for too long breaches the floor. A slow stroke carries heat along. A quick stroke fans it. The rim is open where the thumb is: fire pushed out there is gone. */
{
const N = 30, R = 14.4, C = (N - 1) / 2;
const S = { id: "fire", secs: 60, N, R, C, LIT: .3, GOLD: .55, WHITE: .9, GROW: .06, BASE: .016, SPREAD: .022, BRUSH: 4.6, CARRY: .95, CAP: 1, VENT: .35, FANAT: .62, FAN: .02, BURST: 42, LAMPS: 4, FULL: 30, SURGE: .5 };
const IN = new Uint8Array(N * N), RIM = new Uint8Array(N * N); let AREA = 0;
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const d = Math.hypot(x - C, y - C); if (d <= R) { IN[y * N + x] = 1; AREA++; if (d > R - 1.1) RIM[y * N + x] = 1; } }
const create = (seed) => {
  const r = K.rng(seed * 6007 + 5), T = new Float32Array(N * N), fuel = new Float32Array(N * N), flares = [], rich = [];
  // The deal: where the fuel is rich, and where and when new fire breaks out (shown 1.2 s ahead).
  for (let i = 0; i < 4; i++) { const a = r() * 6.283, d = R * (.25 + .5 * r()); rich.push([C + Math.cos(a) * d, C + Math.sin(a) * d, 3.5 + r() * 2.5]); }
  for (let i = 0; i < N * N; i++) { if (!IN[i]) continue; const x = i % N, y = (i / N) | 0; fuel[i] = .8; for (const q of rich) fuel[i] += .6 * Math.exp(-((x - q[0]) ** 2 + (y - q[1]) ** 2) / (q[2] * q[2])); }
  for (let i = 0; i < N * N; i++) if (IN[i]) { let v = 0; for (const q of rich) v += .62 * Math.exp(-(((i % N) - q[0]) ** 2 + (((i / N) | 0) - q[1]) ** 2) / (q[2] * q[2])); T[i] = Math.min(.44, v * .72); }
  let t = 150; while (t < 58 * 60) { const a = r() * 6.283, d = R * Math.sqrt(r()) * .8; flares.push({ t, x: C + Math.cos(a) * d, y: C + Math.sin(a) * d, s: .8 + r() * .5 }); t += K.ri(r, 130, 250); }
  return { t: 0, T, fuel, flares, hot: new Uint8Array(N * N), dead: new Uint8Array(N * N), slag: [], pw: 0, lamps: S.LAMPS, gold: 0, lit: 0, white: 0, surge: 0, surges: 0, px: -1, py: -1, over: null, ev: [], area: AREA, fan: 0, vel: 0 };
};
const splat = (T, x, y, m) => { const x0 = Math.floor(x), y0 = Math.floor(y), u = x - x0, v = y - y0; for (const [a, b, w] of [[x0, y0, (1 - u) * (1 - v)], [x0 + 1, y0, u * (1 - v)], [x0, y0 + 1, (1 - u) * v], [x0 + 1, y0 + 1, u * v]]) if (a >= 0 && b >= 0 && a < N && b < N) T[b * N + a] += m * w; };
const stroke = (s, x0, y0, x1, y1) => {
  const T = s.T, L = Math.hypot(x1 - x0, y1 - y0); if (L < .01) return; const n = Math.max(1, Math.ceil(L / .9)), vx = (x1 - x0) / n, vy = (y1 - y0) / n, B = S.BRUSH, quick = K.clamp((s.vel - S.FANAT) / .9, 0, 1);
  s.fan = Math.max(s.fan * .8, quick);
  const carry = S.CARRY * (1 - .75 * quick);
  for (let k = 0; k < n; k++) {
    const cx = x0 + vx * k, cy = y0 + vy * k, mv = [], edge = K.clamp((Math.hypot(cx - C, cy - C) - (R - 4.5)) / 3, 0, 1) * S.VENT;
    for (let y = Math.max(0, Math.floor(cy - B)); y <= Math.min(N - 1, cy + B + 1); y++) for (let x = Math.max(0, Math.floor(cx - B)); x <= Math.min(N - 1, cx + B + 1); x++) { const i = y * N + x; if (!IN[i] || T[i] <= 0) continue; const q = ((x - cx) ** 2 + (y - cy) ** 2) / (B * B); if (q >= 1) continue; const f = (1 - q) * (1 - q * .3), o = Math.round(y + vy * 1.6) * N + Math.round(x + vx * 1.6), m = T[i] * f * carry * (IN[o] ? K.clamp((S.CAP - T[o]) / .25, 0, 1) : 1); T[i] = (T[i] - m) * (1 - edge * f); if (quick && T[i] > .08) T[i] += S.FAN * quick * f * s.fuel[i]; mv.push(x + vx, y + vy, m); }
    for (let j = 0; j < mv.length; j += 3) splat(T, mv[j], mv[j + 1], mv[j + 2]);
  }
};
/* inp: { down, x, y } with x and y in cells. */
const step = (s, inp, quiet) => {
  if (s.over) return; s.ev = []; s.t++; const T = s.T; s.fan *= .9;
  if (inp.down) { if (s.px >= 0) { const nx = s.px + (inp.x - s.px) * .5, ny = s.py + (inp.y - s.py) * .5; s.vel += (Math.hypot(nx - s.px, ny - s.py) - s.vel) * .2; stroke(s, s.px, s.py, nx, ny); s.px = nx; s.py = ny; } else { s.px = inp.x; s.py = inp.y; s.vel = 0; } } else s.px = s.py = -1;
  for (const q of s.flares) { const a = s.t - q.t; if (a < 0 || a > 50) { if (a < 0) break; continue; } const B = 2.6; for (let y = Math.max(0, Math.floor(q.y - B)); y <= Math.min(N - 1, q.y + B + 1); y++) for (let x = Math.max(0, Math.floor(q.x - B)); x <= Math.min(N - 1, q.x + B + 1); x++) { const i = y * N + x; if (IN[i] && !s.dead[i]) T[i] += .0105 * q.s * Math.exp(-((x - q.x) ** 2 + (y - q.y) ** 2) / 3.2); } if (a === 1) s.ev.push(["flare", q.x, q.y]); }
  const O = s.buf || (s.buf = new Float32Array(N * N)); O.set(T); let gold = 0, lit = 0, white = 0, worst = -1, wi = -1; const up = 1 + .5 * s.t / 3600;
  for (let i = 0; i < N * N; i++) {
    if (!IN[i]) { T[i] = 0; continue; }
    if (s.dead[i]) { T[i] *= .8; continue; }
    let v = O[i], sum = 0, n = 0; const x = i % N; if (x && IN[i - 1]) { sum += O[i - 1]; n++; } if (x < N - 1 && IN[i + 1]) { sum += O[i + 1]; n++; } if (i >= N && IN[i - N]) { sum += O[i - N]; n++; } if (i < N * N - N && IN[i + N]) { sum += O[i + N]; n++; }
    v += S.SPREAD * (sum - n * O[i]); v += s.fuel[i] * up * (S.BASE + S.GROW * v) / 60; if (RIM[i]) v *= .975; v = K.clamp(v, 0, 1.15); T[i] = v;
    if (v >= S.WHITE) { white++; s.hot[i] = Math.min(250, s.hot[i] + 1); if (s.hot[i] > worst) { worst = s.hot[i]; wi = i; } } else if (s.hot[i]) s.hot[i] = Math.max(0, s.hot[i] - 3);
    if (v >= S.LIT) lit++; if (v >= S.GOLD && v < S.WHITE) gold++;
  }
  s.gold = gold / AREA; s.lit = lit / AREA; s.white = white / AREA; s.worst = worst;
  const was = s.surge; s.surge = s.gold >= S.SURGE ? 1 : 0; if (s.surge && !was) { s.surges++; s.ev.push(["surge"]); } s.pw += s.gold * (s.surge ? 2 : 1) / 60;
  if (worst > S.BURST) { const bx = wi % N, by = (wi / N) | 0; s.lamps--; s.slag.push([bx, by, s.t]); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, d = Math.hypot(x - bx, y - by); if (!IN[i]) continue; if (d < 2.3) { s.dead[i] = 1; s.hot[i] = 0; } else if (d < 5.5) { T[i] *= .5; s.hot[i] = 0; } } s.ev.push(["breach", bx, by]); if (s.lamps <= 0) { s.over = "melt"; return; } }
  if (s.t >= S.secs * 60) s.over = "held";
};
const score = (s) => { const p = K.line(160, s.pw, S.FULL); return [["Power", p, 160], ["Lamps left", K.lamps(s, 10, p), 40]]; };

/* Test players: one thumb, seeing the core late. beginner drags the whitest patch any old way; good drags it to the darkest place inside, and off the edge once the core is nearly all gold;
   master tries a few strokes in its head (it runs the fire on for a second) and picks the one that leaves the most gold. */
const SK = { beginner: { see: 24, rest: 26, v: .42, err: 2.2, wait: .72 }, good: { see: 15, rest: 13, v: .5, err: 1.1, wait: .76 }, master: { see: 9, rest: 6, v: .5, err: .5, wait: .6 } };
const blur = (T, x, y, r) => { let a = 0, n = 0; for (let j = Math.floor(y - r); j <= y + r; j++) for (let i = Math.floor(x - r); i <= x + r; i++) if (i >= 0 && j >= 0 && i < N && j < N && IN[j * N + i] && (i - x) ** 2 + (j - y) ** 2 <= r * r) { a += T[j * N + i]; n++; } return n ? a / n : 0; };
const clone = (s, T) => ({ ...s, T: Float32Array.from(T), hot: Uint8Array.from(s.hot), dead: Uint8Array.from(s.dead), slag: [], buf: null, ev: [] });
const bot = (kind, seed) => {
  const k = SK[kind], r = K.rng(seed * 77 + 3), hist = []; let go = null, rest = 30;
  return (s) => {
    if (s.t % 3 === 0) { hist.push(Float32Array.from(s.T)); if (hist.length > k.see / 3 + 1) hist.shift(); }
    if (go) { const p = go.p; go.d += go.v; const u = Math.min(1, go.d / go.L), e = { down: true, x: K.lerp(p[0], p[2], u), y: K.lerp(p[1], p[3], u) }; if (go.d >= go.L + 1.2) { go = null; rest = k.rest; } return e; }
    if (rest-- > 0 || !hist.length) return { down: false, x: 0, y: 0 };
    const T = hist[0], spots = []; for (let y = 2; y < N; y += 2) for (let x = 2; x < N; x += 2) if (IN[y * N + x] && !s.dead[y * N + x]) spots.push([x, y, blur(T, x, y, 2)]);
    spots.sort((a, b) => b[2] - a[2]); const h = spots[0]; if (h[2] < (k.wait)) { rest = 4; if (kind !== "master") return { down: false, x: 0, y: 0 }; }
    const j = () => K.gauss(r) * k.err, mk = (x0, y0, x1, y1, v) => ({ p: [x0 + j(), y0 + j(), x1 + j(), y1 + j()], v, d: 0, L: Math.max(.5, Math.hypot(x1 - x0, y1 - y0)) });
    if (kind === "beginner") { const a = r() * 6.283, L = 7 + r() * 5; go = mk(h[0], h[1], h[0] + Math.cos(a) * L, h[1] + Math.sin(a) * L, k.v * (.7 + r() * 1.1)); return { down: false, x: 0, y: 0 }; }
    const near = spots.filter(q => { const d = Math.hypot(q[0] - h[0], q[1] - h[1]); return d > 4 && d < 13; }).sort((a, b) => a[2] - b[2]);
    if (kind === "good") { const rim = (q) => Math.hypot(q[0] - C, q[1] - C) > R - 5, full = s.gold + s.white > .55, c = near.find(q => rim(q) === full) || near[0] || h; go = mk(h[0], h[1], c[0], c[1], k.v); return { down: false, x: 0, y: 0 }; }
    let best = null, bv = -1e9; const ideas = [null]; for (const a of [h, spots[3], spots[8]]) for (let q = 0; q < 5; q++) { const c = near[Math.floor(r() * r() * near.length)]; if (c && a) ideas.push(mk(a[0], a[1], c[0], c[1], k.v)); }
    const cold = spots.filter(q => q[2] > .12 && q[2] < .36); if (cold.length) { const c = cold[Math.floor(r() * cold.length)]; ideas.push(mk(c[0] - 4, c[1], c[0] + 4, c[1], 1.6)); }
    for (const g of ideas) { const z = clone(s, T); let v = 0; const n = 75; for (let t = 0; t < n; t++) { const u = g ? Math.min(1, (t * g.v) / g.L) : 1, on = g && u < 1; step(z, on ? { down: true, x: K.lerp(g.p[0], g.p[2], u), y: K.lerp(g.p[1], g.p[3], u) } : { down: false }, 1); v += z.gold * (z.surge ? 2 : 1) - z.white * 1.5; if (z.over) break; } v -= (s.lamps - z.lamps) * 60; v += 40 * z.gold - 60 * z.white; if (v > bv) { bv = v; best = g; } }
    if (best) go = best; else rest = 8; return { down: false, x: 0, y: 0 };
  };
};
const scrub = (v) => (d) => { let t = 0; return () => { t += v; return { down: true, x: C + Math.sin(t) * 11 * Math.cos(t * .137), y: C + Math.sin(t) * 11 * Math.sin(t * .137) }; }; };
const mindless = { "slow scribble": scrub(.05), "quick scribble": scrub(.16) };
const note = (o) => "| mean gold " + (o.reduce((n, s) => n + s.pw / (s.t / 60), 0) / o.length).toFixed(2) + ", surges " + (o.reduce((n, s) => n + s.surges, 0) / o.length).toFixed(1) + ", lasted " + (o.reduce((n, s) => n + s.t / 60, 0) / o.length).toFixed(0) + " s";
G.fire = { ...S, S, IN, RIM, AREA, create, step, score, bot, mindless, note, idle: () => ({ down: false, x: 0, y: 0 }) };
}
