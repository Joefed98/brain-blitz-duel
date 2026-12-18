// title: Vertigo (mockup)
// captions: {"start": "On the launch pad: the ball will run by itself; you only steer and hop.", "play-a": "Running a left turn on the inside line, a gem taken, the view banking with the turn.", "play-b": "Mid-hop over a gap, 3 s from the gate: the red countdown; weak tiles wobble on the landing, one beat ahead.", "win": "Through the finish gate in-world: the deck lights gold, 192.", "loss": "Ran wide on the glass bridge's right turn: the ball drops into the clouds, 84.", "reveal": "The course unrolled into three columns: your line in gold, hops dashed, gems taken and missed, 192.", "easy": "Easy: slow, a wide deck, gentle turns and short gaps.", "normal": "Normal: faster; a gap to hop, then weak tiles wobbling on the deck beyond it.", "hard": "Hard: a narrow glass bridge in a turn, then a platform sliding across the next gap.", "expert": "Expert: fastest and narrowest; a turn of crumbling tiles, gem arcs over long gaps, speed lines.", "clip": "8 s on Normal: the run off the straight, steer through a left turn, hop a gap, onto weak tiles."}
// Vertigo (Action), round 2: an auto-runner. The ball runs forward by itself down a suspended course; the player only
// steers (drag the pad) and hops (the gold button). The camera sits behind the ball and turns with the track, so turns
// bank the view. The course is laid out in world space from a heading that bends through the turns; every point is
// projected from a camera behind the ball: X across, Z ahead, y = horizon + (H - height) / Z.
const LV = {
  easy: { name: "Easy", v: 2.6, hw: 1.35, bw: 0.62, k: 0.1, weak: 0.18, cols: 3, A: 0, code: "S5 D5 L8 D5 G1.1 D5 R8 D4 B5 D5 G1.1 D5^ L8 D5 T5 D5 R7 D4 F12", seed: 5 },
  normal: { name: "Normal", v: 3.2, hw: 1.0, bw: 0.46, k: 0.14, weak: 0.34, cols: 3, A: 0.55, code: "S5 D4 L7 D4 G1.5 D3 T6 D3 R6 D3 BR5 D4^ G1.6 D3 L6 T5 D3 M2.4 D3 R6 B5 D4 G1.5 D1.2 T5 D4 F12", seed: 9 },
  hard: { name: "Hard", v: 3.9, hw: 0.85, bw: 0.4, k: 0.17, weak: 0.4, cols: 3, A: 0.6, code: "S5 D4 BL6 D2 M2.6 D3 TR6 G1.7 D3 BR6 M2.6 D3 L6 T6 G1.7 BL6 D3 F12", seed: 14 },
  expert: { name: "Expert", v: 4.6, hw: 0.72, bw: 0.34, k: 0.2, weak: 0.46, cols: 3, A: 0.62, code: "S5 D3 TL6 G1.9 BR6 M2.8 TL5 G1.9 BR6 M2.8 TR6 G2 BL6 D3 F12", seed: 21 },
};
const SURF_N = [46, 62, 132], SURF_F = [92, 84, 162], FOG = [255, 168, 138];
const rgb = (c) => `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0})`;
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1));
const f2 = (n) => Math.round(n * 100) / 100;
const pts = (a) => a.map((p) => f2(p[0]) + "," + f2(p[1])).join(" ");
const poly = (a, at) => s("polygon", { points: pts(a), ...at });
const fogT = (z) => clamp((z - 5) / 24, 0, 0.84);
const surfCol = (z) => mixc(mixc(SURF_N, SURF_F, (z - 2) / 10), FOG, fogT(z));
const frac = (x) => x - Math.floor(x);
const smooth = (x) => { const c = clamp(x, 0, 1); return c * c * (3 - 2 * c); };
const lgrad = (id, x1, y1, x2, y2, stops, units) => s("linearGradient", { id, x1, y1, x2, y2, gradientUnits: units || "objectBoundingBox" }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const rgrad = (id, cx, cy, r, stops) => s("radialGradient", { id, cx, cy, r }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const blurF = (id, sd) => s("filter", { id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: sd }));
// keyframes [[t, v], …] → a smooth value at t
const keys = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], smooth((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; };

/* ───────── the course: pieces along the track distance s, laid out in world space from a bending heading ───────── */
function buildCourse(L) {
  const R = rng(L.seed);
  const pieces = [];
  let s0 = -5, nBoost = 0;
  for (const tok of L.code.split(" ")) {
    const m = tok.match(/^([A-Z]+)([\d.]+)(\^?)$/);
    const code = m[1], len = parseFloat(m[2]);
    const kind = { S: "start", D: "deck", L: "deck", R: "deck", B: "glass", BL: "glass", BR: "glass", T: "tiles", TL: "tiles", TR: "tiles", G: "gap", M: "mover", F: "finish" }[code];
    const turn = code.endsWith("L") && code !== "L" ? -1 : code.endsWith("R") && code !== "R" ? 1 : code === "L" ? -1 : code === "R" ? 1 : 0;
    const hw = kind === "glass" ? L.bw : kind === "start" ? L.hw * 1.5 : kind === "finish" ? 2.1 : L.hw;
    const p = { kind, s1: s0, s2: s0 + len, len, hw, k: turn * L.k, turn, i: pieces.length };
    if (m[3]) p.boost = nBoost++ % 2 ? -1 : 1;
    if (kind === "tiles") {
      // rows of tiles across; a seeded set are weak (they wobble one beat ahead, then drop), always leaving a walkable column
      p.rows = []; p.safe = [];
      const n = Math.round(len / 0.8);
      let safe = 1;
      for (let r = 0; r < n; r++) {
        if (r > 0 && R() < 0.5) safe = clamp(safe + (R() < 0.5 ? -1 : 1), 0, L.cols - 1);
        const row = [];
        for (let c = 0; c < L.cols; c++) row.push({ weak: c !== safe && R() < L.weak + (r > 1 ? 0.25 : 0) });
        p.rows.push(row); p.safe.push(safe);
      }
    }
    if (kind === "mover") p.mover = { ph: R() * 6.28, A: L.A * L.hw };
    pieces.push(p);
    s0 += len;
  }
  const fin = pieces[pieces.length - 1];
  // the centreline in world space, sampled every 0.05
  const DS = 0.05, S0 = -8, n = Math.ceil((fin.s2 + 16 - S0) / DS);
  const X = new Float64Array(n), Z = new Float64Array(n), TH = new Float64Array(n), E = new Float64Array(n);
  let x = 0, z = S0, th = 0, e = 0;
  const pieceAt = (s) => { for (let i = pieces.length - 1; i >= 0; i--) if (pieces[i].s1 <= s) return pieces[i]; return pieces[0]; };
  for (let i = 0; i < n; i++) {
    const s = S0 + i * DS, p = pieceAt(s);
    X[i] = x; Z[i] = z; TH[i] = th; E[i] = e;
    const k = s > fin.s2 ? 0 : p.k;
    th += k * DS;
    x += Math.sin(th) * DS; z += Math.cos(th) * DS;
    // a gentle downhill run, a small drop across each gap so a hop lands
    e += (p.kind === "gap" || p.kind === "mover" ? -0.13 / p.len : p.kind === "finish" || p.kind === "start" ? 0 : -0.012) * DS;
  }
  const at = (arr, s) => { const f = clamp((s - S0) / DS, 0, n - 1.001), i = Math.floor(f); return lerp(arr[i], arr[i + 1], f - i); };
  // gems: an arc over every gap and sliding platform (a hop collects it), the inside line of every turn, the boost strips
  const gems = [];
  for (const p of pieces) {
    if (p.kind === "gap" || p.kind === "mover") for (const [o, hh] of [[-0.45, 0.42], [0, 0.72], [0.45, 0.42]]) gems.push({ s: (p.s1 + p.s2) / 2 + o * p.len, u: 0, h: hh, air: true });
    if (p.turn) for (const f of [0.32, 0.5, 0.68]) gems.push({ s: lerp(p.s1, p.s2, f), u: -p.turn * p.hw * 0.55, h: 0 });
    if (p.boost) for (const f of [0.35, 0.7]) gems.push({ s: lerp(p.s1, p.s2, f), u: p.boost * p.hw * 0.8, h: 0 });
  }
  const end = fin.s1;
  return { L, pieces, fin, end, gems, pieceAt, th: (s) => at(TH, s), e: (s) => at(E, s), x: (s) => at(X, s), z: (s) => at(Z, s) };
}
const COURSES = {};
const courseFor = (k) => (COURSES[k] = COURSES[k] || buildCourse(LV[k]));
const firstPiece = (C, kind, from = 0, turn) => C.pieces.find((p) => p.kind === kind && p.s1 >= from && (turn == null || p.turn === turn));

/* ───────── the world behind the course: sunset sky, cloud sea, city lights far below ───────── */
function backdrop(svg, defs, K) {
  const { w, h, hy, H, vx, Wpx } = K;
  const R = rng(77);
  defs.append(
    lgrad("vz-sky", 0, 0, 0, 1, [[0, "#12113c"], [0.3, "#3a2a84"], [0.6, "#a8407f"], [0.86, "#ff8a6a"], [1, "#ffc890"]]),
    lgrad("vz-deep", 0, 0, 0, 1, [[0, "#f6a98a"], [0.05, "#d9789a"], [0.18, "#7a479b"], [0.45, "#2a2468"], [1, "#080c28"]]),
    rgrad("vz-sun", 0.5, 0.5, 0.5, [[0, "#fff1c4", 1], [0.25, "#ffc178", 0.75], [0.6, "#ff7f6a", 0.25], [1, "#ff5a7a", 0]]),
    rgrad("vz-cw", 0.5, 0.25, 0.85, [[0, "#ffe0c4"], [0.55, "#f2a3a8"], [1, "#9a5aa6"]]),
    rgrad("vz-cm", 0.5, 0.25, 0.85, [[0, "#e6c5e0"], [0.5, "#9a7ac4"], [1, "#503e94"]]),
    rgrad("vz-cc", 0.5, 0.25, 0.85, [[0, "#9a9ad8"], [0.5, "#4f4fa6"], [1, "#222668"]]),
    lgrad("vz-haze", 0, 0, 0, 1, [[0, "#ff9a78", 0], [0.55, "#ffb38a", 0.55], [1, "#ff9a8a", 0]]),
    blurF("vz-b3", 3), blurF("vz-b6", 6), blurF("vz-b12", 12), blurF("vz-b1", 1.2),
  );
  const ext = w * 0.6;
  svg.append(s("rect", { x: -ext, y: -h, width: w + 2 * ext, height: hy + h + 1, fill: "url(#vz-sky)" }), s("rect", { x: -ext, y: hy, width: w + 2 * ext, height: h * 2, fill: "url(#vz-deep)" }));
  const st = s("g", { opacity: 0.7 });
  for (let i = 0; i < 46; i++) st.append(s("circle", { cx: R() * w, cy: R() * hy * 0.55, r: 0.5 + R() * 0.9, fill: "#fff", opacity: 0.25 + R() * 0.6 }));
  svg.append(st);
  const cir = s("g", { filter: "url(#vz-b6)", opacity: 0.55 });
  for (let i = 0; i < 7; i++) cir.append(s("ellipse", { cx: R() * w, cy: hy * (0.35 + R() * 0.5), rx: 60 + R() * 110, ry: 3 + R() * 5, fill: i % 2 ? "#ffb0a0" : "#d68ac8" }));
  svg.append(cir);
  // the sun slides across as the course turns
  const sx = vx + w * 0.22 - K.yaw * w * 0.75, sy = hy - 6;
  svg.append(s("circle", { cx: sx, cy: sy, r: w * 0.62, fill: "url(#vz-sun)", opacity: 0.55 }), s("circle", { cx: sx, cy: sy, r: w * 0.11, fill: "#fff3cf" }), s("ellipse", { cx: sx, cy: hy, rx: w * 0.5, ry: 4, fill: "#fff0cc", opacity: 0.45, filter: "url(#vz-b3)" }));
  // city lights far below: a perspective grid, dots thicker toward the horizon
  const city = s("g");
  const k = 3.1, zc0 = 3.1;
  const road = s("g", { stroke: "#ffcf86", "stroke-width": 1, opacity: 0.2, fill: "none" });
  const shift = frac(-K.yaw * 3) * 1.5;
  for (let X = -16; X <= 16; X += 1.5) road.append(s("line", { x1: vx + ((X + shift) * Wpx) / 150, y1: hy + (H * k) / 150, x2: vx + ((X + shift) * Wpx) / zc0, y2: hy + (H * k) / zc0 }));
  for (let r = 0; r < 18; r++) { const zc = zc0 * Math.pow(1.19, r); const y = hy + (H * k) / zc; road.append(s("line", { x1: -ext, x2: w + ext, y1: y, y2: y, "stroke-width": 0.7 })); }
  city.append(road);
  const cols = ["#ffd88a", "#fff4d0", "#7fe6ff", "#ff8fc8"];
  for (let r = 0; r < 30; r++) {
    const zc = zc0 * Math.pow(1.12, r);
    const y = hy + (H * k) / zc;
    if (y > h + 40) continue;
    const dens = 0.36 * (1 + r * 0.02), rad = clamp((2.6 / zc) * 8, 0.45, 2.2);
    const bucket = cols.map(() => []);
    for (let X = -20; X <= 20; X += dens) {
      const px = vx + ((X + (R() - 0.5) * dens) * Wpx) / zc;
      if (px < -ext || px > w + ext || R() < 0.34) continue;
      bucket[R() < 0.62 ? 0 : R() < 0.5 ? 1 : R() < 0.6 ? 2 : 3].push(`M${f2(px)} ${f2(y + (R() - 0.5) * 2)}l0 0`);
    }
    cols.forEach((c, i) => bucket[i].length && city.append(s("path", { d: bucket[i].join(""), stroke: c, "stroke-width": rad * 2, "stroke-linecap": "round", opacity: clamp(0.95 - r * 0.012, 0.4, 0.95) })));
  }
  svg.append(city);
  const cloudRow = (yf, nCl, wd, grad, op, bl) => {
    const g = s("g", { filter: `url(#vz-b${bl})`, opacity: op });
    for (let i = 0; i < nCl; i++) {
      const cx = ((i + 0.3 + R() * 0.4) / nCl) * (w + 2 * ext) - ext, y = hy + H * yf + (R() - 0.5) * H * 0.03;
      for (let j = 0; j < 5; j++) {
        const rx = wd * (0.16 + R() * 0.12), ry = rx * (0.28 + R() * 0.2);
        g.append(s("ellipse", { cx: cx + (j - 2) * wd * 0.17, cy: y - ry * (0.5 + 0.4 * (1 - Math.abs(j - 2) / 2)), rx, ry, fill: `url(#${grad})` }));
      }
    }
    svg.append(g);
  };
  cloudRow(0.012, 12, 150, "vz-cw", 0.95, 3);
  cloudRow(0.05, 9, 200, "vz-cw", 0.8, 3);
  cloudRow(0.13, 7, 260, "vz-cm", 0.62, 6);
  cloudRow(0.27, 5, 340, "vz-cm", 0.5, 6);
  cloudRow(0.5, 4, 440, "vz-cc", 0.5, 12);
  cloudRow(0.85, 4, 520, "vz-cc", 0.7, 12);
  svg.append(s("rect", { x: -ext, y: hy - 30, width: w + 2 * ext, height: 54, fill: "url(#vz-haze)" }));
}

/* ───────── the ball ───────── */
function ball(g, defs, id, x, y, r, roll = 0, o = {}) {
  defs.append(
    rgrad(id + "-b", 0.36, 0.3, 0.8, [[0, "#fff8de"], [0.3, "#f3d68e"], [0.68, "#c0903e"], [1, "#6b4612"]]),
    lgrad(id + "-r", 0, 0, 0, 1, [[0, "#2c2570", 0], [0.5, "#4a3a96", 0.55], [1, "#1a1550", 0.8]]),
    s("clipPath", { id: id + "-c" }, s("circle", { cx: x, cy: y, r })),
  );
  const b = s("g", { opacity: o.op ?? 1 });
  b.append(s("circle", { cx: x, cy: y, r, fill: `url(#${id}-b)` }));
  const inner = s("g", { "clip-path": `url(#${id}-c)` });
  inner.append(s("ellipse", { cx: x, cy: y + r * 0.55, rx: r * 1.1, ry: r * 0.75, fill: `url(#${id}-r)` }));
  // two bands that roll down the face as the ball runs forward
  for (const ph of [0, 0.5]) {
    const o2 = frac(roll + ph) * 2 - 1, half = Math.sqrt(1 - o2 * o2), yy = y + o2 * r;
    inner.append(s("path", { d: `M${f2(x - r * half)} ${f2(yy)}Q${f2(x)} ${f2(yy + r * 0.35 * half)} ${f2(x + r * half)} ${f2(yy)}`, stroke: "#7a4c10", "stroke-width": Math.max(1, r * 0.14), fill: "none", opacity: 0.55 * half }));
  }
  inner.append(s("path", { d: `M${f2(x + r * 0.6)} ${f2(y - r * 0.7)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(x + r * 0.7)} ${f2(y + r * 0.7)}`, stroke: "#ffb878", "stroke-width": r * 0.14, fill: "none", opacity: 0.6 }));
  b.append(inner);
  b.append(s("ellipse", { cx: x - r * 0.36, cy: y - r * 0.42, rx: r * 0.24, ry: r * 0.14, fill: "#fff", opacity: 0.92, transform: `rotate(-35 ${f2(x - r * 0.36)} ${f2(y - r * 0.42)})` }));
  g.append(b);
}

/* ───────── the scene: a camera behind the ball ───────── */
// V: { C (course), sb (ball distance), ub (ball across), hop (ball lift), T (clock for movers and wobble), v (speed),
//      fall: { s, u, e } the ball off the edge (camera stays), finish: "win" | "loss", speed (speed lines) }
function scene(w, h, V) {
  const C = V.C, L = C.L, svg = svgEl(w, h, "art"), defs = s("defs");
  svg.append(defs);
  const K = { w, h, hy: Math.round(h * 0.34), vx: w / 2, Wpx: w * 0.5, zb: V.zb || 1.9 };
  K.H = h - K.hy;
  const camS = V.camS ?? V.sb, camU = (V.camU ?? V.ub) * 0.7;
  const yaw = C.th(camS + 1.4);
  K.yaw = yaw - C.th(0);
  const eRef = C.e(camS);
  const thB = C.th(camS);
  const camX = C.x(camS) + Math.cos(thB) * camU - Math.sin(yaw) * K.zb, camZ = C.z(camS) - Math.sin(thB) * camU - Math.cos(yaw) * K.zb;
  const dX = Math.sin(yaw), dZ = Math.cos(yaw), rX = Math.cos(yaw), rZ = -Math.sin(yaw);
  // a track point (s, u across, lift above the deck) → [screen x, screen y, depth]
  const P = (sv, u, lift = 0) => {
    const th = C.th(sv), wx = C.x(sv) + Math.cos(th) * u - camX, wz = C.z(sv) - Math.sin(th) * u - camZ;
    const Z = wx * dX + wz * dZ, Xc = wx * rX + wz * rZ, Y = C.e(sv) + lift - eRef;
    const zz = Math.max(Z, 0.05);
    return [K.vx + (Xc * K.Wpx) / zz, K.hy + (K.H - Y * K.Wpx) / zz, Z];
  };
  const zOf = (sv) => P(sv, 0)[2];
  // the view banks into a turn
  const kAhead = C.pieceAt(camS + 2.4).k;
  const roll = V.roll ?? -kAhead * (V.v || 0) * 5.5;
  const world = s("g", { transform: `rotate(${f2(roll)} ${f2(K.vx)} ${f2(h * 0.7)})` });
  svg.append(world);
  backdrop(world, defs, K);
  const items = [];
  const add = (z, fn) => items.push({ z, fn });
  const sNear = camS - K.zb + 0.35, sFar = camS + 46;
  const T = V.T || 0;
  // pylons beside the course, each with cables to the deck
  for (let sp = 6; sp < C.fin.s2; sp += 13) {
    const side = Math.round(sp / 13) % 2 ? 1 : -1, z = zOf(sp);
    if (z < 6 || z > 42) continue;
    add(z + 0.4, (g) => {
      const p = C.pieceAt(sp), hw = Math.max(p.hw, 0.8), u = side * (hw + 2.2);
      const a = P(sp, u, -7), b = P(sp, u, 3.6), f = fogT(z);
      const col = rgb(mixc([22, 20, 64], FOG, f * 0.7)), lw = Math.max(2, (0.13 * K.Wpx) / z), wb = (0.4 * K.Wpx) / z, wt = (0.2 * K.Wpx) / z;
      for (const sd of [-1, 1]) g.append(s("line", { x1: a[0] + sd * wb, y1: a[1], x2: b[0] + sd * wt, y2: b[1], stroke: col, "stroke-width": lw }));
      for (let i = 1; i < 9; i++) { const q = P(sp, u, lerp(-7, 3.6, i / 9)), ww = lerp(wb, wt, i / 9); g.append(s("line", { x1: q[0] - ww, x2: q[0] + ww, y1: q[1], y2: q[1], stroke: col, "stroke-width": lw * 0.55 })); }
      g.append(s("circle", { cx: b[0], cy: b[1] - 3, r: 8, fill: "#ff3b5c", opacity: 0.45, filter: "url(#vz-b3)" }), s("circle", { cx: b[0], cy: b[1] - 3, r: 2.4, fill: "#ff7b8e" }));
      for (const ds of [-2.2, 2.2]) { const q = P(sp + ds, side * p.hw, 0); if (q[2] > 0.8) g.append(s("path", { d: `M${f2(b[0])} ${f2(b[1])}Q${f2((b[0] + q[0]) / 2)} ${f2((b[1] + q[1]) / 2 + 10)} ${f2(q[0])} ${f2(q[1])}`, stroke: "#d9c7ff", "stroke-width": 1, fill: "none", opacity: 0.4 * (1 - f) })); }
    });
  }
  // the deck pieces, row by row
  const rowsOf = (a, b) => {
    const out = [];
    let sv = a;
    out.push(a);
    while (sv < b - 1e-6) { const z = Math.max(zOf(sv), 0.5); const st = z < 5 ? 0.25 : z < 12 ? 0.5 : 1; sv = Math.min(b, (Math.floor(sv / st + 1e-6) + 1) * st); out.push(sv); }
    return out;
  };
  for (const p of C.pieces) {
    if (p.kind === "gap" || p.s2 < sNear || p.s1 > sFar) continue;
    if (p.kind === "mover") { moverItems(p); continue; }
    const a = Math.max(p.s1, sNear), b = Math.min(p.s2, sFar);
    const hw = p.hw, glass = p.kind === "glass", fin = p.kind === "finish", start = p.kind === "start";
    if (p.kind === "tiles") { tileItems(p, a, b); continue; }
    const rs = rowsOf(a, b);
    for (let i = rs.length - 2; i >= 0; i--) {
      const s1 = rs[i], s2 = rs[i + 1];
      const NL = P(s1, -hw), NR = P(s1, hw), FL = P(s2, -hw), FR = P(s2, hw);
      if (NL[2] < 0.45 || NR[2] < 0.45) continue;
      const zq = (NL[2] + FL[2]) / 2, fg = fogT(zq);
      add(zq, (g) => {
        const th = glass ? 0.1 : 0.22;
        // the side faces, when a turn shows them
        if (NL[0] > K.vx - 2 && !glass) g.append(poly([NL, FL, P(s2, -hw, -th), P(s1, -hw, -th)], { fill: rgb(mixc([16, 20, 58], FOG, fg * 0.8)) }));
        if (NR[0] < K.vx + 2 && !glass) g.append(poly([NR, FR, P(s2, hw, -th), P(s1, hw, -th)], { fill: rgb(mixc([16, 20, 58], FOG, fg * 0.8)) }));
        const col = fin ? mixc(V.finish === "win" ? [196, 150, 70] : [104, 96, 176], FOG, fg) : start ? mixc([70, 84, 150], FOG, fg) : surfCol(zq);
        g.append(poly([NL, NR, FR, FL], glass ? { fill: rgb(mixc([120, 230, 255], FOG, fg * 0.6)), opacity: 0.3 } : { fill: rgb(col) }));
        // planks, edge lips and the edge lights
        if (!glass && Math.abs(s1 * 2 - Math.round(s1 * 2)) < 0.01) g.append(s("line", { x1: NL[0], y1: NL[1], x2: NR[0], y2: NR[1], stroke: "#060a26", "stroke-width": Math.max(0.6, (0.035 * K.Wpx) / zq), opacity: 0.4 * (1 - fg) }));
        if (glass) for (const u of [-0.5, 0, 0.5]) { const q1 = P(s1, u * hw), q2 = P(s2, u * hw); g.append(s("line", { x1: q1[0], y1: q1[1], x2: q2[0], y2: q2[1], stroke: "#c8f6ff", "stroke-width": 0.8, opacity: 0.35 * (1 - fg) })); }
        const lipC = glass ? "#a6f4ff" : fin && V.finish === "win" ? "#ffe3a0" : start || fin ? "#ffe7b8" : "#bcd6ff";
        const lw = glass ? 0.16 : 0.085;
        for (const sd of [-1, 1]) g.append(poly([P(s1, sd * hw), P(s1, sd * hw * (1 - lw)), P(s2, sd * hw * (1 - lw)), P(s2, sd * hw)], { fill: lipC, opacity: (glass ? 0.95 : 0.55) * (1 - fg * 0.8) }));
        if (Math.abs(s1 * 2 - Math.round(s1 * 2)) < 0.01) for (const sd of [-1, 1]) { const q = P(s1, sd * hw * 0.96); g.append(s("circle", { cx: q[0], cy: q[1], r: Math.max(0.9, ((glass ? 0.06 : 0.04) * K.Wpx) / zq), fill: glass ? "#e8fdff" : "#9ef0ff", opacity: 0.85 * (1 - fg) })); }
        // boost strip: amber chevrons along one edge
        if (p.boost) {
          const sd = p.boost, xa = 0.66, xb = 0.92;
          g.append(poly([P(s1, sd * hw * xa), P(s1, sd * hw * xb), P(s2, sd * hw * xb), P(s2, sd * hw * xa)], { fill: "#ffb547", opacity: 0.32 * (1 - fg) }));
          if (Math.abs(s1 * 2 - Math.round(s1 * 2)) < 0.01) g.append(s("polyline", { points: pts([P(s1 + 0.24, sd * hw * xa), P(s1, sd * hw * (xa + xb) / 2), P(s1 + 0.24, sd * hw * xb)]), stroke: "#ffd27a", "stroke-width": Math.max(1, (0.05 * K.Wpx) / zq), fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.95 * (1 - fg) }));
        }
        // a hazard edge before a gap: read it from far off
        const next = C.pieces[p.i + 1];
        if (next && (next.kind === "gap" || next.kind === "mover") && s2 > p.s2 - 0.45) {
          const sa = Math.max(s1, p.s2 - 0.4);
          for (let c = 0; c < 8; c++) g.append(poly([P(sa, -hw + (2 * hw * c) / 8), P(sa, -hw + (2 * hw * (c + 1)) / 8), P(s2, -hw + (2 * hw * (c + 1)) / 8), P(s2, -hw + (2 * hw * c) / 8)], { fill: c % 2 ? "#1a1030" : "#ffb547", opacity: 0.9 * (1 - fg) }));
        }
      });
    }
    // the slab's front face and its hanging struts
    const prev = C.pieces[p.i - 1];
    if (p.s1 >= sNear && zOf(p.s1) > 0.6 && (!prev || prev.kind === "gap" || prev.kind === "mover")) {
      const z = zOf(p.s1), fg = fogT(z), th = glass ? 0.1 : start || fin ? 0.34 : 0.22;
      add(z - 0.01, (g) => {
        const A = P(p.s1, -hw), B = P(p.s1, hw), Ab = P(p.s1, -hw, -th), Bb = P(p.s1, hw, -th);
        g.append(poly([A, B, Bb, Ab], { fill: rgb(mixc(glass ? [60, 150, 190] : [14, 20, 56], FOG, fg * 0.8)), opacity: glass ? 0.7 : 1 }));
        if (!glass) for (const q of [Ab, Bb]) g.append(s("line", { x1: q[0], x2: q[0], y1: q[1], y2: q[1] + 160 / z, stroke: "#0a0f2e", "stroke-width": Math.max(0.8, (0.05 * K.Wpx) / z), opacity: 0.5 * (1 - fg) }));
      });
    }
    if (start) startDressing(p);
    if (fin) finishItems(p);
  }
  function tileItems(p, a, b) {
    const nR = p.rows.length, tl = p.len / nR, nC = p.rows[0].length;
    for (let r = nR - 1; r >= 0; r--) {
      const t1 = p.s1 + r * tl, t2 = t1 + tl;
      if (t2 < a || t1 > b) continue;
      const mid = (t1 + t2) / 2, ahead = mid - V.sb;
      for (let c = 0; c < nC; c++) {
        const tile = p.rows[r][c];
        let drop = 0, wob = 0;
        if (tile.weak) { if (ahead < 1.3) drop = (1.3 - ahead) * 1.6; else if (ahead < 5.6) wob = 1; }
        if (ahead < -1.1) drop = Math.max(drop, (-1.1 - ahead) * 0.9);
        
        drop = drop * drop * 0.9;
        const ua = -p.hw + (2 * p.hw * c) / nC + 0.04, ub = -p.hw + (2 * p.hw * (c + 1)) / nC - 0.04;
        const sa = t1 + 0.04, sb2 = t2 - 0.04;
        const zq = zOf(mid);
        if (zq < 0.5 || drop > 2.6) continue;
        add(zq - c * 0.0001, (g) => {
          const fg = fogT(zq);
          const j = wob ? 0.05 * Math.sin(T * 34 + r * 1.7 + c * 2.3) : 0;
          const lift = (u, sv) => -drop + (wob ? j * (u > (ua + ub) / 2 ? 1 : -1) * (sv > mid ? 1 : -1) : 0);
          const q = [[sa, ua], [sa, ub], [sb2, ub], [sb2, ua]].map(([sv, u]) => P(sv, u, lift(u, sv)));
          const qb = [[sa, ua], [sa, ub]].map(([sv, u]) => P(sv, u, lift(u, sv) - 0.2));
          const op = drop > 0 ? clamp(1 - drop / 2.6, 0, 1) : 1;
          g.append(poly([q[0], q[1], qb[1], qb[0]], { fill: rgb(mixc([14, 18, 52], FOG, fg * 0.8)), opacity: op }));
          const base = tile.weak && wob ? [150, 70, 92] : surfCol(zq).map((v, i) => v + [10, 6, 0][i]);
          g.append(poly(q, { fill: rgb(mixc(base, FOG, tile.weak && wob ? fg * 0.6 : 0)), opacity: op }));
          g.append(s("polygon", { points: pts(q), fill: "none", stroke: tile.weak && (wob || drop) ? "#ffb547" : "#c4d8ff", "stroke-width": Math.max(0.7, (0.04 * K.Wpx) / zq), opacity: (tile.weak && wob ? 0.95 : 0.4) * (1 - fg * 0.8) * op }));
          if (tile.weak && wob) {
            const c0 = P(mid, (ua + ub) / 2, lift(0, mid)), k1 = P(sa + 0.1, ua + 0.12, 0), k2 = P(sb2 - 0.12, ub - 0.1, 0);
            g.append(s("polyline", { points: pts([k1, c0, k2]), stroke: "#2a0812", "stroke-width": Math.max(0.8, (0.05 * K.Wpx) / zq), fill: "none", opacity: 0.8 * (1 - fg) }));
          }
        });
      }
    }
  }
  function moverItems(p) {
    const m = p.mover, off = m.A * Math.sin(T * 2.2 + m.ph), pw = L.hw * 0.62;
    const sa = p.s1 + 0.1, sb2 = p.s2 - 0.1, z = zOf((sa + sb2) / 2);
    if (z < 0.6 || z > 46) return;
    add(z + 0.3, (g) => {
      const fg = fogT(z);
      for (const sv of [p.s1 + 0.05, p.s2 - 0.05]) { const A = P(sv, -L.hw * 1.25, -0.2), B = P(sv, L.hw * 1.25, -0.2); g.append(s("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "#ffb547", "stroke-width": Math.max(1, (0.045 * K.Wpx) / zOf(sv)), opacity: 0.75 * (1 - fg) })); for (const q of [A, B]) g.append(s("circle", { cx: q[0], cy: q[1], r: Math.max(1.4, (0.07 * K.Wpx) / zOf(sv)), fill: "#ffc861", opacity: 1 - fg })); }
    });
    add(z, (g) => {
      const fg = fogT(z);
      const a = P(sa, off - pw, -0.06), b = P(sa, off + pw, -0.06), c = P(sb2, off + pw, -0.06), d = P(sb2, off - pw, -0.06), a2 = P(sa, off - pw, -0.26), b2 = P(sa, off + pw, -0.26);
      g.append(poly([a, b, b2, a2], { fill: rgb(mixc([14, 70, 96], FOG, fg)) }), poly([a, b, c, d], { fill: rgb(mixc([52, 176, 192], FOG, fg * 0.8)) }), s("polyline", { points: pts([a, b]), stroke: "#d2fbff", "stroke-width": Math.max(1, (0.05 * K.Wpx) / z), opacity: 0.9 * (1 - fg), fill: "none" }));
      const mid = (t) => P((sa + sb2) / 2, off + pw * t, -0.06), aw = (0.12 * K.Wpx) / z;
      for (const sd of [-1, 1]) { const q = mid(sd * 0.55); g.append(s("polygon", { points: pts([[q[0] + sd * aw * 1.3, q[1]], [q[0], q[1] - aw * 0.62], [q[0], q[1] + aw * 0.62]]), fill: "#fff", opacity: 0.85 * (1 - fg) })); }
    });
  }
  function startDressing(p) {
    const z = zOf(-0.1);
    if (z < 0.7) return;
    add(z - 0.02, (g) => {
      const hw = p.hw;
      for (let k = 0; k < 12; k++) g.append(poly([P(-0.15, -hw + (2 * hw * k) / 12), P(-0.15, -hw + (2 * hw * (k + 1)) / 12), P(0.1, -hw + (2 * hw * (k + 1)) / 12), P(0.1, -hw + (2 * hw * k) / 12)], { fill: k % 2 ? "#12183a" : "#fff0c4", opacity: 0.9 }));
    });
    for (const d of [-1.7, -0.75]) { const zz = zOf(d); if (zz > 0.8) add(zz, (g) => g.append(s("polyline", { points: pts([P(d - 0.4, -0.5), P(d, 0), P(d - 0.4, 0.5)]), stroke: "#ffe3a0", "stroke-width": Math.max(1.5, 6 / zz), fill: "none", opacity: 0.75, "stroke-linejoin": "round", "stroke-linecap": "round" }))); }
  }
  function finishItems(p) {
    const da = p.s1 + 0.6, z = zOf(da);
    if (z < 0.5 || z > 46) return;
    const win = V.finish === "win";
    add(z - 0.02, (g) => {
      const fg = fogT(z), hwA = p.hw + 0.1, top = 2.3;
      // the checker line on the deck
      for (let k = 0; k < 14; k++) g.append(poly([P(da - 0.12, -p.hw + (2 * p.hw * k) / 14), P(da - 0.12, -p.hw + (2 * p.hw * (k + 1)) / 14), P(da + 0.12, -p.hw + (2 * p.hw * (k + 1)) / 14), P(da + 0.12, -p.hw + (2 * p.hw * k) / 14)], { fill: k % 2 ? "#12183a" : "#fff0c4", opacity: 0.92 * (1 - fg) }));
      const L1 = P(da, -hwA), L2 = P(da, -hwA, top), R1 = P(da, hwA), R2 = P(da, hwA, top);
      const pw = Math.max(2, (0.16 * K.Wpx) / z);
      if (win) g.append(s("ellipse", { cx: (L2[0] + R2[0]) / 2, cy: L2[1], rx: Math.abs(R2[0] - L2[0]) * 0.7, ry: (1.4 * K.Wpx) / z, fill: "#ffe3a0", opacity: 0.35, filter: "url(#vz-b12)" }));
      g.append(s("line", { x1: L1[0], y1: L1[1], x2: L2[0], y2: L2[1], stroke: "#e7dcff", "stroke-width": pw, opacity: 1 - fg * 0.7 }), s("line", { x1: R1[0], y1: R1[1], x2: R2[0], y2: R2[1], stroke: "#e7dcff", "stroke-width": pw, opacity: 1 - fg * 0.7 }));
      const bn = [L2, R2, P(da, hwA, top - 0.62), P(da, -hwA, top - 0.62)];
      g.append(poly(bn, { fill: win ? "#8a5a12" : "#2a2370", opacity: 1 - fg * 0.6 }));
      for (let k = 0; k < 16; k++) for (let r = 0; r < 2; r++) if ((k + r) % 2 === 0) {
        const q = (kk, rr) => [lerp(lerp(bn[0][0], bn[1][0], kk / 16), lerp(bn[3][0], bn[2][0], kk / 16), rr / 2), lerp(lerp(bn[0][1], bn[1][1], kk / 16), lerp(bn[3][1], bn[2][1], kk / 16), rr / 2)];
        g.append(poly([q(k, r), q(k + 1, r), q(k + 1, r + 1), q(k, r + 1)], { fill: win ? "#ffe3a0" : "#fff0c4", opacity: 1 - fg * 0.6 }));
      }
      g.append(s("line", { x1: L2[0], y1: L2[1], x2: R2[0], y2: R2[1], stroke: "#ffe3a0", "stroke-width": pw * 0.8 }));
      for (let k = 0; k < 9; k++) { const x = lerp(L2[0], R2[0], (k + 0.5) / 9), y = lerp(L2[1], R2[1], (k + 0.5) / 9) - pw; g.append(s("circle", { cx: x, cy: y, r: Math.max(1.2, (0.07 * K.Wpx) / z), fill: win ? "#fff6d6" : "#ffe7a0", opacity: 1 - fg })); }
    });
    // a beacon on the far platform while it is still in the haze
    if (z > 22) add(z + 1, (g) => { const q = P(p.s1 + 1, 0); g.append(s("ellipse", { cx: q[0], cy: q[1], rx: 26, ry: 6, fill: "#ffe3a0", opacity: 0.5, filter: "url(#vz-b3)" }), s("rect", { x: q[0] - 1.3, y: q[1] - 46, width: 2.6, height: 46, fill: "#ffe3a0", opacity: 0.5, filter: "url(#vz-b1)" })); });
  }
  // gems still ahead
  for (const gm of C.gems) {
    if (gm.s < V.sb + 0.15 && !V.keepGems) continue;
    const z = zOf(gm.s);
    if (z < 0.9 || z > 30) continue;
    add(z - 0.05, (g) => {
      const base = P(gm.s, gm.u, 0), top = P(gm.s, gm.u, gm.h + 0.42), r = (0.16 * K.Wpx) / z, rh = r * 1.3, f = 1 - fogT(z) * 0.7, cx = top[0], cy = top[1];
      if (!gm.air) g.append(s("ellipse", { cx: base[0], cy: base[1], rx: r * 0.85, ry: r * 0.25, fill: "#02030c", opacity: 0.4 * f }));
      g.append(s("circle", { cx, cy, r: r * 2.1, fill: "#37e8ff", opacity: 0.22 * f, filter: "url(#vz-b3)" }));
      const Tp = [cx, cy - rh], Rg = [cx + r, cy - rh * 0.1], B = [cx, cy + rh], Lf = [cx - r, cy - rh * 0.1], mid = [cx, cy - rh * 0.1];
      g.append(poly([Tp, Rg, mid], { fill: "#aef6ff", opacity: f }), poly([Tp, mid, Lf], { fill: "#5fe4ff", opacity: f }), poly([Rg, B, mid], { fill: "#1aa9d6", opacity: f }), poly([Lf, mid, B], { fill: "#1fcdee", opacity: f }), s("polygon", { points: pts([Tp, Rg, B, Lf]), fill: "none", stroke: "#e6fcff", "stroke-width": Math.max(0.7, r * 0.1), "stroke-linejoin": "round", opacity: 0.85 * f }));
    });
  }
  // the ball: on the deck, in the air, or over the edge
  const rb = 0.27;
  if (V.fall) {
    const F = V.fall, q = P(F.s, F.u, F.e + rb), r = (rb * K.Wpx) / q[2], edge = P(F.edgeS, F.edgeU, 0);
    add(q[2], (g) => {
      // the line it took off the edge, and the streaks of the drop
      g.append(s("path", { d: `M${f2(edge[0])} ${f2(edge[1])}Q${f2(lerp(edge[0], q[0], 0.7))} ${f2(edge[1] - 6)} ${f2(q[0])} ${f2(q[1])}`, stroke: "#ff8a9a", "stroke-width": 2, fill: "none", "stroke-dasharray": "3 5", opacity: 0.85 }));
      for (const dx of [-0.55, 0, 0.55]) g.append(s("line", { x1: q[0] + dx * r, y1: q[1] - r * 1.1, x2: q[0] + dx * r * 0.7, y2: q[1] - r * (3.4 - Math.abs(dx)), stroke: "#fff1cc", "stroke-width": 2, opacity: 0.5, "stroke-linecap": "round" }));
      ball(g, defs, "vzb", q[0], q[1], r, F.roll || 0, { op: 0.95 });
    });
    add(zOf(F.edgeS) - 0.02, (g) => { g.append(s("ellipse", { cx: edge[0], cy: edge[1], rx: (0.55 * K.Wpx) / zOf(F.edgeS), ry: (0.16 * K.Wpx) / zOf(F.edgeS), fill: "#ff3b5c", opacity: 0.8, filter: "url(#vz-b3)" })); const e0 = P(F.edgeS - 0.9, F.edgeU * 0.96, 0); g.append(s("line", { x1: e0[0], y1: e0[1], x2: edge[0], y2: edge[1], stroke: "#ff5a6e", "stroke-width": 3, "stroke-linecap": "round" })); });
  } else {
    const onDeck = !["gap", "mover"].includes(C.pieceAt(V.sb).kind);
    const g0 = P(V.sb, V.ub, 0), q = P(V.sb, V.ub, rb + (V.hop || 0)), r = (rb * K.Wpx) / q[2];
    add(q[2] - 0.2, (g) => {
      if (onDeck || V.hop < 0.2) g.append(s("ellipse", { cx: g0[0], cy: g0[1], rx: r * (1.05 - (V.hop || 0) * 0.3), ry: r * 0.3, fill: "#02030c", opacity: V.hop ? 0.28 : 0.5, filter: "url(#vz-b3)" }));
      if (V.v > 0.5) {
        const tr = s("g");
        const sway = V.sway || 0;
        for (let i = 6; i >= 1; i--) tr.append(s("circle", { cx: q[0] - sway * i * 2.4, cy: q[1] + i * r * 0.5 + (V.hop ? i * 1.6 : 0), r: r * (1 - i * 0.09), fill: "#f3d68e", opacity: 0.2 * (1 - i / 7) }));
        for (const dx of [-0.62, 0, 0.62]) tr.append(s("line", { x1: q[0] + dx * r, y1: q[1] + r * 0.9, x2: q[0] + dx * r - sway * 14, y2: q[1] + r * (3.2 - Math.abs(dx) * 0.8), stroke: "#fff1cc", "stroke-width": 2, opacity: 0.28, "stroke-linecap": "round" }));
        g.append(tr);
      }
      ball(g, defs, "vzb", q[0], q[1], r, V.sb * 1.3);
      if (V.finish === "win") {
        const R = rng(401), fx = s("g");
        fx.append(s("ellipse", { cx: q[0], cy: g0[1], rx: r * 3.4, ry: r * 0.9, fill: "#ffe3a0", opacity: 0.5, filter: "url(#vz-b6)" }));
        for (let i = 0; i < 40; i++) { const a = R() * 6.28, rr = r * (1.5 + R() * 4.4); fx.append(s("circle", { cx: q[0] + Math.cos(a) * rr * 1.15, cy: q[1] - r * 0.4 + Math.sin(a) * rr * 0.8, r: 1.2 + R() * 2.4, fill: ["#fff0c4", "#7fe9ff", "#ff9ac8", "#ffd27a"][i % 4], opacity: 0.8 })); }
        g.append(fx);
      }
    });
  }
  items.sort((a, b) => b.z - a.z);
  const cg = s("g");
  for (const it of items) it.fn(cg);
  world.append(cg);
  // win: fireworks over the gate
  if (V.finish === "win") {
    const R = rng(55), fw = s("g");
    for (const [fx, fy, rr, col] of [[0.22, 0.14, 34, "#ffd27a"], [0.78, 0.1, 40, "#7fe9ff"], [0.6, 0.24, 26, "#ff9ac8"]]) {
      const cx = w * fx, cy = h * fy;
      fw.append(s("circle", { cx, cy, r: rr * 0.5, fill: col, opacity: 0.25, filter: "url(#vz-b6)" }));
      for (let k = 0; k < 14; k++) { const a = (k / 14) * 6.28 + R() * 0.2; fw.append(s("line", { x1: cx + Math.cos(a) * rr * 0.35, y1: cy + Math.sin(a) * rr * 0.35, x2: cx + Math.cos(a) * rr, y2: cy + Math.sin(a) * rr, stroke: col, "stroke-width": 2, "stroke-linecap": "round", opacity: 0.85 })); }
    }
    svg.append(fw);
  }
  // speed lines streaming past the edges
  if (V.speed) {
    const R = rng(9), sl = s("g", { stroke: "#fff", "stroke-linecap": "round" });
    const cx = K.vx, cy = K.hy + K.H * 0.12, D = Math.hypot(w, h) * 0.62;
    for (let i = 0; i < 26; i++) {
      let a = R() * 6.28;
      if (Math.sin(a) > 0.55 && Math.abs(Math.cos(a)) < 0.5) a += 1.2;
      const ph = frac(R() + T * (0.9 + V.speed * 0.5)), r0 = D * lerp(0.32, 1, ph), len = 18 + 50 * ph;
      sl.append(s("line", { x1: cx + Math.cos(a) * r0, y1: cy + Math.sin(a) * r0, x2: cx + Math.cos(a) * (r0 + len), y2: cy + Math.sin(a) * (r0 + len), "stroke-width": 1 + ph * 1.6, opacity: (0.22 + V.speed * 0.16) * Math.sin(Math.PI * ph) }));
    }
    svg.append(sl);
  }
  // vignette and the finish tint
  defs.append(rgrad("vz-vig", 0.5, 0.45, 0.8, [[0.55, "#04061a", 0], [1, "#04061a", V.finish === "loss" ? 0.7 : 0.45]]), rgrad("vz-red", 0.5, 0.55, 0.75, [[0.35, "#ff3b5c", 0], [1, "#ff3b5c", 0.42]]));
  svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#vz-vig)" }));
  if (V.finish === "loss") svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#vz-red)" }));
  K.P = P;
  V.K = K;
  return svg;
}

/* ───────── the reveal board: the course from above, the run's line in gold ───────── */
function courseMap(w, h, C, run) {
  // the course unrolled into three straight columns, read bottom to top, left to right: the deck's width across, the
  // distance up. Turns are marked beside the deck; your line, every hop and every gem are drawn on it.
  const L = C.L, svg = svgEl(w, h, "art"), defs = s("defs");
  svg.append(defs);
  defs.append(lgrad("vzm-bg", 0, 0, 0, 1, [[0, "#1a1650"], [0.55, "#2b2068"], [1, "#4a2560"]]), blurF("vzm-b6", 6), blurF("vzm-b2", 2));
  svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#vzm-bg)" }));
  const R = rng(31), cl = s("g", { filter: "url(#vzm-b6)", opacity: 0.3 });
  for (let i = 0; i < 14; i++) cl.append(s("ellipse", { cx: R() * w, cy: R() * h, rx: 40 + R() * 70, ry: 12 + R() * 20, fill: i % 2 ? "#9a7ac4" : "#d68ac8" }));
  svg.append(cl);
  const sA = -1.5, sB = C.fin.s1 + 2.2, nCol = 3, lenCol = (sB - sA) / nCol;
  const padX = 12, gapX = 10, top = 26, bot = 34;
  const cw = (w - 2 * padX - (nCol - 1) * gapX) / nCol, colH = h - top - bot, ky = colH / lenCol;
  const maxHw = L.hw * 1.25, kx = (cw * 0.5) / (maxHw + 0.45);
  const colOf = (sv) => clamp(Math.floor((sv - sA) / lenCol), 0, nCol - 1);
  const M = (sv, u, c = colOf(sv)) => [padX + c * (cw + gapX) + cw / 2 + u * kx, top + colH - (sv - sA - c * lenCol) * ky];
  // each column's faint lane and its arrow
  for (let c = 0; c < nCol; c++) {
    const x0 = padX + c * (cw + gapX);
    svg.append(s("rect", { x: x0, y: top - 6, width: cw, height: colH + 12, rx: 10, fill: "#0b0e2a", opacity: 0.32 }));
    if (c < nCol - 1) svg.append(s("path", { d: `M${f2(x0 + cw / 2)} ${top - 9}q${f2((cw + gapX) / 2)} -12 ${f2(cw + gapX)} 0`, stroke: "#b9b2ff", "stroke-width": 1.4, fill: "none", "stroke-dasharray": "3 3", opacity: 0.55 }));
  }
  // a span of a piece, cut into its columns
  const spans = (a, b) => { const out = []; let x = a; while (x < b - 1e-6) { const c = colOf(x + 1e-6), e = Math.min(b, sA + (c + 1) * lenCol); out.push([x, e, c]); x = e; } return out; };
  const rect = (a, b, c, u0, u1, at) => { const p = M(a, u0, c), q = M(b, u1, c); return s("rect", { x: Math.min(p[0], q[0]), y: q[1], width: Math.abs(q[0] - p[0]), height: p[1] - q[1], ...at }); };
  for (const p of C.pieces) {
    const a = Math.max(p.s1, sA), b = Math.min(p.s2, sB);
    if (b <= a) continue;
    const hw = Math.min(p.hw, maxHw);
    for (const [x, y, c] of spans(a, b)) {
      if (p.kind === "gap") continue;
      if (p.kind === "mover") { const q = M((x + y) / 2, 0, c); svg.append(rect(x + 0.15, y - 0.15, c, -L.hw * 0.62, L.hw * 0.62, { fill: "#34b0c0", rx: 2 }), s("path", { d: `M${f2(q[0] - kx * L.hw * 1.1)} ${f2(q[1])}h${f2(kx * L.hw * 2.2)}`, stroke: "#fff", "stroke-width": 1.4, "stroke-dasharray": "2 2", opacity: 0.8 })); continue; }
      const fill = p.kind === "glass" ? "#7fe3ff" : p.kind === "tiles" ? "#5a4a90" : p.kind === "finish" ? "#e2c07a" : p.kind === "start" ? "#5a62a8" : "#4a5aa8";
      svg.append(rect(x, y, c, -hw, hw, { fill, opacity: p.kind === "glass" ? 0.4 : 0.95, stroke: p.kind === "glass" ? "#d6f8ff" : "none", "stroke-width": 1 }));
      if (p.boost) svg.append(rect(x, y, c, p.boost > 0 ? hw * 0.66 : -hw * 0.92, p.boost > 0 ? hw * 0.92 : -hw * 0.66, { fill: "#ffb547", opacity: 0.8 }));
    }
    if (p.kind === "tiles") {
      const nR = p.rows.length, tl = p.len / nR, nC = p.rows[0].length;
      p.rows.forEach((row, r) => row.forEach((tile, cc) => {
        const s1 = p.s1 + r * tl, s2 = s1 + tl, c = colOf((s1 + s2) / 2);
        const u0 = -p.hw + (2 * p.hw * cc) / nC, u1 = u0 + (2 * p.hw) / nC;
        svg.append(rect(s1 + 0.05, s2 - 0.05, c, u0 + 0.05, u1 - 0.05, { fill: tile.weak ? "#7a2a40" : "#6a74c0", stroke: tile.weak ? "#ffb547" : "none", "stroke-width": 1 }));
      }));
    }
    if (p.turn) {
      const q = M((a + b) / 2, -p.turn * (hw + 0.28)), rr = 6, sd = p.turn;
      svg.append(s("path", { d: `M${f2(q[0])} ${f2(q[1] + rr)}q0 ${-rr * 1.6} ${f2(sd * rr * 1.2)} ${-rr * 1.6}`, stroke: "#ffe3a0", "stroke-width": 2, fill: "none", "stroke-linecap": "round" }),
        s("path", { d: `M${f2(q[0] + sd * rr * 1.2)} ${f2(q[1] - rr * 0.6 - 3.5)}l${f2(sd * 3.5)} 3.5l${f2(-sd * 3.5)} 3.5`, stroke: "#ffe3a0", "stroke-width": 2, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" }));
    }
  }
  // the start and finish lines
  for (const [sv, col] of [[0, "#fff0c4"], [C.fin.s1 + 0.6, "#fff0c4"]]) { const A = M(sv, -L.hw * 1.2), B = M(sv, L.hw * 1.2); svg.append(s("line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: col, "stroke-width": 3, "stroke-dasharray": "4 4" })); }
  // your line: gold on the deck, white and dashed through the air
  const air = (sv) => C.pieces.some((p) => (p.kind === "gap" || p.kind === "mover") && sv > p.s1 - 0.55 && sv < p.s2 + 0.5);
  for (let c = 0; c < nCol; c++) {
    let seg = [], segAir = null;
    const flush = () => { if (seg.length > 1) svg.append(s("polyline", { points: pts(seg), stroke: segAir ? "#fff6d6" : "#ffe3a0", "stroke-width": segAir ? 2.4 : 2.8, fill: "none", "stroke-dasharray": segAir ? "3 3" : null, "stroke-linejoin": "round", "stroke-linecap": "round" })); };
    for (let sv = Math.max(0, sA + c * lenCol); sv <= Math.min(run.end, sA + (c + 1) * lenCol) + 1e-6; sv += 0.1) {
      const isAir = air(sv);
      if (segAir !== null && isAir !== segAir) { const last = seg[seg.length - 1]; flush(); seg = [last]; }
      segAir = isAir;
      seg.push(M(sv, run.u(sv), c));
    }
    flush();
  }
  for (const gm of C.gems) {
    if (gm.s > C.fin.s1) continue;
    const q = M(gm.s, gm.u), got = run.got(gm), r = 4.6;
    svg.append(s("polygon", { points: pts([[q[0], q[1] - r], [q[0] + r * 0.75, q[1]], [q[0], q[1] + r], [q[0] - r * 0.75, q[1]]]), fill: got ? "#5fe4ff" : "#1a1650", stroke: got ? "#e6fcff" : "#ff8a9a", "stroke-width": 1.4 }));
  }
  const lab = (x, y, txt, col) => svg.append(s("text", { x, y, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: col, stroke: "#0b0e2a", "stroke-width": 3, "paint-order": "stroke" }, txt));
  const st = M(sA, 0, 0), fn = M(sB, 0, nCol - 1);
  lab(st[0], st[1] + 18, "Start", "#e7e3ff");
  lab(fn[0], fn[1] - 10, "Finish", "#ffe3a0");
  // a small key along the foot
  const ky2 = h - 8;
  let kx2 = padX + cw + gapX + 2;
  for (const [c, txt, dash] of [["#ffe3a0", "Your line"], ["#fff6d6", "Hop", true], ["#5fe4ff", "Gem"]]) {
    svg.append(s("line", { x1: kx2, y1: ky2 - 4, x2: kx2 + 14, y2: ky2 - 4, stroke: c, "stroke-width": 2.6, "stroke-dasharray": dash ? "3 3" : null }));
    svg.append(s("text", { x: kx2 + 18, y: ky2, "font-size": 11, "font-weight": 700, fill: "#d8d4f0" }, txt));
    kx2 += 18 + txt.length * 6.2 + 10;
  }
  return svg;
}

/* ───────── the control band: a steer pad and the Hop button ───────── */
document.head.append(h("style", {}, `
.vz-pad{flex:1 1 auto;height:72px;border-radius:36px;background:rgb(4 6 12 / 0.45);border:1.5px solid rgb(255 255 255 / 0.26);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative}
.vz-pad .vz-row{display:flex;align-items:center;gap:14px}
.vz-pad .ctl-hint{font-size:12px;line-height:14px}
.vz-hop{flex:none;width:76px;height:76px;border-radius:50%;background:rgb(226 192 122 / 0.92);color:var(--jz-on-gold);border:2px solid #fbedc4;display:grid;place-items:center;font-size:16px;font-weight:800}
.vz-hop.on{transform:scale(0.92);box-shadow:0 0 0 6px rgb(226 192 122 / 0.3),0 0 26px rgb(255 227 160 / 0.7);background:#ffe3a0}
.vz-band-off{opacity:0.35}
`));
function controls(band, o = {}) {
  const lit = (on) => (on ? 1 : 0.45);
  const steer = o.steer || 0;
  const thumb = 23 + clamp(steer, -1, 1) * 9;
  const pad = h("div", { class: "vz-pad" },
    h("div", { class: "vz-row" },
      svgEl(34, 22, "", s("path", { d: "M14 3 5 11l9 8M28 3 19 11l9 8", fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: lit(steer < -0.2) })),
      svgEl(46, 46, "", s("circle", { cx: 23, cy: 23, r: 20, fill: "rgb(255 255 255 / 0.1)", stroke: "#fff", "stroke-width": 2.5, opacity: 0.9 }), s("circle", { cx: thumb, cy: 23, r: 9, fill: "#fff", opacity: 0.9 })),
      svgEl(34, 22, "", s("path", { d: "M6 3l9 8-9 8M20 3l9 8-9 8", fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: lit(steer > 0.2) })),
    ),
    h("div", { class: "ctl-hint" }, "Drag to steer"));
  const hop = h("div", { class: "vz-hop" + (o.hop ? " on" : "") }, "Hop");
  band.append(pad, hop);
  if (o.off) band.classList.add("vz-band-off");
}

/* ───────── the states ───────── */
const VZ_MOTIF = '<path d="M10.5 26 13 8h2l2.5 18Z" fill="currentColor" opacity=".45"/><circle cx="14" cy="18.5" r="5" fill="currentColor"/><path d="M4 9l3.5 1.5M24 9l-3.5 1.5M3 15h4M25 15h-4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>';
const juiceAt = (field, txt, x, y, col, op = 1) => field.append(h("div", { class: "juice", style: { left: x + "px", top: y + "px", color: col, opacity: op } }, txt));

page({
  kind: "arcade",
  grp: "action",
  motif: VZ_MOTIF,
  render(state, t) {
    const lv = isLevel(state) ? state : "normal";
    const L = LV[lv], C = courseFor(lv);
    const nGems = C.gems.filter((g) => g.s < C.fin.s1).length;
    const gemsBefore = (sv) => C.gems.filter((g) => g.s < sv).length;
    const V = { C, sb: 1, ub: 0, hop: 0, v: L.v, T: 3.1, speed: 0 };
    let score = 0, timer = 1, secs = null, pills, run = null, finish = null, ctl = {}, juice = [], speedX = 1.0;
    const gapN = (n) => C.pieces.filter((p) => p.kind === "gap")[n];
    if (state === "start") {
      Object.assign(V, { sb: -2.7, ub: 0, v: 0, T: 0 });
      pills = [[L.name], ["Gems", `0/${nGems}`], "sp", ["Speed", "×1.0"]];
      juice = [["Steer and hop: it runs itself", 0.5, 0.44, "#fff"]];
      ctl = {};
    } else if (state === "play-a") {
      const turn = firstPiece(C, "deck", 0, -1);
      const sb = lerp(turn.s1, turn.s2, 0.52);
      Object.assign(V, { sb, ub: -0.5, v: 3.4, sway: -0.5, speed: 0.6, T: 2.3 });
      score = 38; timer = 0.82; speedX = 1.1;
      pills = [[L.name], ["Gems", `${gemsBefore(sb)}/${nGems}`], "sp", ["Speed", "×1.1"]];
      juice = [["+1 gem", 0.3, 0.52, "#7fe9ff"]];
      ctl = { steer: -0.8 };
    } else if (state === "play-b") {
      const gp = gapN(2);
      const sb = gp.s1 + 0.85;
      Object.assign(V, { sb, ub: 0.05, hop: 0.72, v: 3.8, speed: 1, T: 5.4 });
      secs = Math.max(3, Math.round((C.fin.s1 - sb) / 3.8));
      score = 141; timer = secs / 34; speedX = 1.2;
      pills = [[L.name], ["Gems", `${gemsBefore(sb)}/${nGems}`], "sp", ["Speed", "×1.2"]];
      juice = [["Hop", 0.72, 0.5, "#fff0c4"], ["Wobbling: next beat", 0.5, 0.2, "#ffb547"]];
      ctl = { hop: true };
    } else if (state === "win") {
      const sb = C.fin.s1 + 0.95;
      Object.assign(V, { sb, ub: 0, v: 3.8, finish: "win", T: 7, zb: 2.9 });
      score = 192; timer = 0; secs = 0; finish = "win";
      pills = [[L.name], ["Gems", `22/${nGems}`], "sp", ["Speed", "×1.2"]];
      run = { win: true, title: "Through the gate", sub: "No falls, 22 gems", score: "192", y: 0.17 };
      ctl = { off: true };
    } else if (state === "loss") {
      const br = firstPiece(C, "glass", 0, 1);
      const edgeS = lerp(br.s1, br.s2, 0.55);
      const edgeU = -br.hw;
      Object.assign(V, { sb: edgeS, ub: -br.hw * 0.7, camS: edgeS - 0.6, camU: -br.hw * 0.3, v: 0, finish: "loss", T: 4, roll: 4,
        fall: { s: edgeS + 1.0, u: edgeU - 0.85, e: -1.0, edgeS, edgeU, roll: 0.3 } });
      secs = Math.round((C.fin.s1 - edgeS) / 3.6);
      score = 84; timer = 0.52; finish = "loss";
      pills = [[L.name], ["Gems", `${gemsBefore(edgeS)}/${nGems}`], "sp", ["Course", "58%", "bad", "bad"]];
      run = { win: false, title: "Over the edge", sub: "Ran wide on the glass turn", score: "84", y: 0.16 };
      ctl = { off: true };
    } else if (state === "reveal") {
      const base = (sv) => {
        const p = C.pieceAt(sv), f = clamp((sv - p.s1) / p.len, 0, 1);
        if (p.kind === "tiles") { const nR = p.rows.length, r = clamp(Math.floor(f * nR), 0, nR - 1), cc = p.safe[r], nC = p.rows[r].length; return -p.hw + (2 * p.hw * (cc + 0.5)) / nC; }
        return p.turn ? -p.turn * p.hw * 0.55 * Math.sin(Math.PI * f) : p.boost ? p.boost * p.hw * 0.78 * Math.sin(Math.PI * f) : 0;
      };
      const uLine = (sv) => { let a = 0; for (let k = -4; k <= 4; k++) a += base(sv + k * 0.1); return a / 9; };
      const missed = new Set([2, 9, 17, 24]);
      return {
        name: "Vertigo",
        reveal: {
          score: 192, title: "Finished", sub: "No falls", mode: "Practice · Normal",
          left: "Course 120 · Gems 38 · Pace 34", right: `${nGems - missed.size}/${nGems} gems`,
          board: (w, hh) => courseMap(w, hh, C, { end: C.fin.s1 + 1, u: uLine, got: (gm) => !missed.has(C.gems.indexOf(gm)) }),
        },
      };
    } else if (state === "clip") {
      return clipState(t);
    } else {
      // the level pictures: a stretch that shows what the level adds
      const at = {
        easy: () => { const p = firstPiece(C, "deck", 0, -1); return { sb: p.s1 + 0.6, ub: -0.2, T: 1 }; },
        normal: () => { const g = gapN(0); return { sb: g.s1 - 1.1, ub: 0, T: 2 }; },
        hard: () => { const p = firstPiece(C, "glass", 0, -1); return { sb: p.s1 + 5.0, ub: 0.08, T: 0.6 }; },
        expert: () => { const p = firstPiece(C, "tiles", 0, -1); return { sb: p.s1 - 1.3, ub: -p.hw + (2 * p.hw * (p.safe[0] + 0.5)) / 3, T: 1.4 }; },
      }[lv]();
      Object.assign(V, at, { v: L.v, speed: { easy: 0, normal: 0.4, hard: 0.8, expert: 1.2 }[lv], sway: at.ub * 0.6 });
      speedX = { easy: 1.0, normal: 1.1, hard: 1.2, expert: 1.4 }[lv];
      score = { easy: 22, normal: 30, hard: 24, expert: 26 }[lv];
      timer = 0.9;
      pills = [[L.name], ["Gems", `${gemsBefore(V.sb)}/${nGems}`], "sp", ["Speed", "×" + speedX.toFixed(1)]];
      ctl = { steer: at.ub < -0.1 ? -0.5 : at.ub > 0.05 ? 0.3 : 0 };
    }
    return frame({ V, score, timer, secs, pills, run, finish, ctl, juice });
  },
});

function frame({ V, score, timer, secs, pills, run, finish, ctl, juice }) {
  return {
    name: "Vertigo",
    score,
    timer,
    secs,
    band: 96,
    pills: pills.map((p) => (p === "sp" ? "sp" : p.length === 1 ? [p[0], null] : p)),
    world: (w, hh) => scene(w, hh, V),
    controls: (band) => controls(band, ctl),
    overlay: (field, w, hh) => { for (const [txt, x, y, col, op] of juice) juiceAt(field, txt, x * w, y * hh, col, op); },
    finish,
    run,
  };
}

/* ───────── the clip: 8 s on Normal: the rush off a straight, steer through a left turn, hop a gap, onto falling tiles ── */
function clipState(t) {
  const C = courseFor("normal"), L = C.L;
  const turn = firstPiece(C, "deck", 0, -1), gap = C.pieces.find((p) => p.kind === "gap");
  // speed rises a little through the clip; s(t) is its integral, tuned so the hop lands over the first gap
  const v0 = 3.0, v1 = 3.6, s0 = turn.s1 - 4.2;
  const sAt = (tt) => s0 + v0 * tt + ((v1 - v0) / 16) * tt * tt;
  const sb = sAt(t), v = v0 + ((v1 - v0) / 8) * t;
  // the hop: take off 0.55 before the gap, 0.68 s in the air
  let tOff = 0; for (let k = 0; k < 800; k++) { if (sAt(k / 100) >= gap.s1 - 0.55) { tOff = k / 100; break; } }
  const air = 0.68, hp = (t - tOff) / air;
  const hop = hp > 0 && hp < 1 ? 0.78 * 4 * hp * (1 - hp) : 0;
  // steering: drift to the inside of the turn, back to the middle for the gap, then onto the tiles' safe column
  const tIn = (turn.s1 - s0) / v0, tOut = tIn + turn.len / 3.2;
  const tiles = C.pieces.find((p) => p.kind === "tiles");
  const r0 = tiles.safe;
  const safeU = (c) => -tiles.hw + (2 * tiles.hw * (c + 0.5)) / tiles.rows[0].length;
  const tTiles = tOff + air + 0.6;
  const ub = keys([[0, 0], [tIn - 0.2, 0.05], [tIn + 0.9, -0.52], [tOut - 0.5, -0.5], [tOut + 0.3, 0], [tOff, 0], [tOff + air + 0.2, 0], [tTiles, safeU(r0[0])], [8, safeU(r0[2])]], t);
  const steer = clamp((keys([[0, 0], [tIn - 0.2, 0.05], [tIn + 0.9, -0.52], [tOut - 0.5, -0.5], [tOut + 0.3, 0], [tOff, 0], [tOff + air + 0.2, 0], [tTiles, safeU(r0[0])], [8, safeU(r0[2])]], t + 0.08) - ub) * 9, -1, 1);
  const nGems = C.gems.filter((g) => g.s < C.fin.s1).length;
  const got = C.gems.filter((g) => g.s < sb).length;
  const V = { C, sb, ub, hop, v, T: t, speed: 0.6 + t * 0.06, sway: steer * 0.5 };
  const juice = [];
  if (t < 0.9) juice.push(["Go", 0.5, 0.3, "#fff0c4", 1 - t / 0.9]);
  const turnGem = C.gems.find((g) => g.s > turn.s1 && g.s < turn.s2);
  const tg = (turnGem.s - s0) / v0;
  if (t > tg && t < tg + 0.8) juice.push(["+1 gem", 0.32, 0.5 - (t - tg) * 0.06, "#7fe9ff", 1 - (t - tg) / 0.8]);
  if (t > tOff - 0.05 && t < tOff + 0.5) juice.push(["Hop", 0.72, 0.52, "#fff0c4", 1 - (t - tOff) / 0.55]);
  if (t > tOff + air && t < tOff + air + 1) juice.push(["+3 gems", 0.5, 0.38 - (t - tOff - air) * 0.05, "#7fe9ff", 1 - (t - tOff - air)]);
  if (t > tTiles - 0.6 && t < 8) juice.push(["Weak tiles: steer off", 0.5, 0.2, "#ffb547", Math.min(1, (t - tTiles + 0.6) * 2)]);
  return frame({ V, score: 18 + got * 2, timer: 1 - (sb / C.fin.s1) * 0.95, secs: null, pills: [[L.name], ["Gems", `${got}/${nGems}`], "sp", ["Speed", "×" + (1 + t * 0.02).toFixed(1)]], run: null, finish: null, ctl: { steer, hop: hop > 0.02 && hp < 0.35 }, juice });
}
