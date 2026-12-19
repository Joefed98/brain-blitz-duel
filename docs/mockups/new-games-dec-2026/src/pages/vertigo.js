// title: Vertigo (mockup)
// captions: {"start": "On the launch pad: the Dart flies itself; the ghost thumb shows the touch strip at the bottom (drag, tap, swipe up).", "play-a": "Riding the amber boost strip on the edge: a boost cell fills (+1 boost), a gem taken, one steer from the drop.", "play-b": "Boost spent mid-hop over a gap, 3 s from the gate: the red countdown, a longer amber trail, the finish arch ahead.", "win": "Through the gold finish gate in-world: the deck lights gold, fireworks over the gate, 192.", "loss": "Ran wide on the glass bridge's right turn: the Dart tumbles off into the clouds, the rail lit red where it went over, 84.", "reveal": "The course unrolled into three columns: your line in cyan, hops dashed, the boost in amber, gems taken and missed, 192.", "easy": "Easy: slow, a wide deck, gentle turns and short gaps.", "normal": "Normal: faster; a gap with a hazard edge, then the course bending away.", "hard": "Hard: a narrow glass bridge in a turn, a sliding platform and weak tiles beyond.", "expert": "Expert: fastest and narrowest; a turn of crumbling tiles (amber cracks), long gaps.", "clip": "8 s on Normal: glass bridge, ride the boost strip, swipe up to boost, a boosted hop over a gap, a turn, onto weak tiles."}
// Vertigo (Action), round 3: the premium pass. The world is a Blender (Cycles) render of the floating course in a dusk
// sky (src/3d/vertigo.py), shown as an <img class="art"> filling the field; in the app the 3D engine draws the same
// models live with three.js. The HUD, juice and the touch strip are drawn over it here. The player is the Dart, a small
// craft with a light trail (no ball). Chase camera: 2.0 behind, 0.9 up, looking 3.4 ahead, 70 deg vertical field of view.
// The Dart flies forward on its own; the player steers (drag in the bottom strip), hops (tap) and boosts (swipe up).
// The course below is the same course the .py builds (ported line for line), so the reveal map matches the renders.
const LV = {
  easy: { name: "Easy", v: 2.6, hw: 1.35, bw: 0.62, k: 0.1, weak: 0.18, cols: 3, A: 0, code: "S5 D5 L8 D5 G1.1 D5 R8 D4 B5 D5 G1.1 D5^ L8 D5 T5 D5 R7 D4 F12", seed: 5 },
  normal: { name: "Normal", v: 3.2, hw: 1.0, bw: 0.46, k: 0.14, weak: 0.34, cols: 3, A: 0.55, code: "S5 D4 L7 D4 G1.5 D3 T6 D3 R6 D3 BR5 D4^ G1.6 D3 L6 T5 D3 M2.4 D3 R6 B5 D4 G1.5 D1.2 T5 D4 F12", seed: 9 },
  hard: { name: "Hard", v: 3.9, hw: 0.85, bw: 0.4, k: 0.17, weak: 0.4, cols: 3, A: 0.6, code: "S5 D4 BL6 D2 M2.6 D3 TR6 G1.7 D3 BR6 M2.6 D3 L6 T6 G1.7 BL6 D3 F12", seed: 14 },
  expert: { name: "Expert", v: 4.6, hw: 0.72, bw: 0.34, k: 0.2, weak: 0.46, cols: 3, A: 0.62, code: "S5 D3 TL6 G1.9 BR6 M2.8 TL5 G1.9 BR6 M2.8 TR6 G2 BL6 D3 F12", seed: 21 },
};
const f2 = (n) => Math.round(n * 100) / 100;
const pts = (a) => a.map((p) => f2(p[0]) + "," + f2(p[1])).join(" ");
const lgrad = (id, x1, y1, x2, y2, stops, units) => s("linearGradient", { id, x1, y1, x2, y2, gradientUnits: units || "objectBoundingBox" }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const blurF = (id, sd) => s("filter", { id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: sd }));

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
    if (p.turn) for (const f of [0.32, 0.5, 0.68]) gems.push({ s: lerp(p.s1, p.s2, f), u: p.turn * p.hw * 0.55, h: 0 });
    if (p.boost) for (const f of [0.35, 0.7]) gems.push({ s: lerp(p.s1, p.s2, f), u: p.boost * p.hw * 0.8, h: 0 });
  }
  const end = fin.s1;
  return { L, pieces, fin, end, gems, pieceAt, th: (s) => at(TH, s), e: (s) => at(E, s), x: (s) => at(X, s), z: (s) => at(Z, s) };
}
const COURSES = {};
const courseFor = (k) => (COURSES[k] = COURSES[k] || buildCourse(LV[k]));
const firstPiece = (C, kind, from = 0, turn) => C.pieces.find((p) => p.kind === kind && p.s1 >= from && (turn == null || p.turn === turn));
/* ───────── the reveal board: the course from above, the run's line in the Dart's cyan, boosts in amber ───────── */
function courseMap(w, h, C, run) {
  // the course unrolled into three straight columns, read bottom to top, left to right: the deck's width across, the
  // distance up. Turns are marked beside the deck; your line, every hop and every gem are drawn on it.
  const L = C.L, svg = svgEl(w, h, "art"), defs = s("defs");
  svg.append(defs);
  defs.append(lgrad("vzm-bg", 0, 0, 0, 1, [[0, "#0e0a30"], [0.45, "#2a1658"], [0.8, "#6a2a5e"], [1, "#a84a4e"]]), blurF("vzm-b6", 6), blurF("vzm-b2", 2));
  svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#vzm-bg)" }));
  const R = rng(31), cl = s("g", { filter: "url(#vzm-b6)", opacity: 0.3 });
  for (let i = 0; i < 14; i++) cl.append(s("ellipse", { cx: R() * w, cy: R() * h, rx: 40 + R() * 70, ry: 12 + R() * 20, fill: i % 2 ? "#c97a9a" : "#f0a080" }));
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
      const fill = p.kind === "glass" ? "#7fe3ff" : p.kind === "tiles" ? "#2c2a6a" : p.kind === "finish" ? "#e2c07a" : p.kind === "start" ? "#2e3a86" : "#1e2668";
      svg.append(rect(x, y, c, -hw, hw, { fill, opacity: p.kind === "glass" ? 0.32 : 0.96, stroke: p.kind === "glass" ? "#bff6ff" : p.kind === "finish" ? "#ffe3a0" : "#3fd8ff", "stroke-width": 1.2 }));
      if (p.boost) svg.append(rect(x, y, c, p.boost > 0 ? hw * 0.66 : -hw * 0.92, p.boost > 0 ? hw * 0.92 : -hw * 0.66, { fill: "#ffb547", opacity: 0.8 }));
    }
    if (p.kind === "tiles") {
      const nR = p.rows.length, tl = p.len / nR, nC = p.rows[0].length;
      p.rows.forEach((row, r) => row.forEach((tile, cc) => {
        const s1 = p.s1 + r * tl, s2 = s1 + tl, c = colOf((s1 + s2) / 2);
        const u0 = -p.hw + (2 * p.hw * cc) / nC, u1 = u0 + (2 * p.hw) / nC;
        svg.append(rect(s1 + 0.05, s2 - 0.05, c, u0 + 0.05, u1 - 0.05, { fill: tile.weak ? "#5a1a2a" : "#3a4aa0", stroke: tile.weak ? "#ffb547" : "#3fd8ff", "stroke-width": 1 }));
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
    const flush = () => { if (seg.length > 1) {
      if (!segAir) svg.append(s("polyline", { points: pts(seg), stroke: "#3fd8ff", "stroke-width": 7, fill: "none", opacity: 0.35, filter: "url(#vzm-b2)", "stroke-linejoin": "round", "stroke-linecap": "round" }));
      svg.append(s("polyline", { points: pts(seg), stroke: segAir ? "#f2fdff" : "#8af0ff", "stroke-width": segAir ? 2.4 : 2.8, fill: "none", "stroke-dasharray": segAir ? "3 3" : null, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    } };
    for (let sv = Math.max(0, sA + c * lenCol); sv <= Math.min(run.end, sA + (c + 1) * lenCol) + 1e-6; sv += 0.1) {
      const isAir = air(sv);
      if (segAir !== null && isAir !== segAir) { const last = seg[seg.length - 1]; flush(); seg = [last]; }
      segAir = isAir;
      seg.push(M(sv, run.u(sv), c));
    }
    flush();
    // where a boost was spent: the line turns amber and thick
    for (const [a, b] of run.boosts || []) {
      const bs = [];
      for (let sv = Math.max(a, sA + c * lenCol); sv <= Math.min(b, sA + (c + 1) * lenCol) + 1e-6; sv += 0.1) bs.push(M(sv, run.u(sv), c));
      if (bs.length > 1) svg.append(s("polyline", { points: pts(bs), stroke: "#ffb547", "stroke-width": 4.2, fill: "none", "stroke-linecap": "round", opacity: 0.95 }));
    }
  }
  for (const gm of C.gems) {
    if (gm.s > C.fin.s1) continue;
    const q = M(gm.s, gm.u), got = run.got(gm), r = 4.6;
    svg.append(s("polygon", { points: pts([[q[0], q[1] - r], [q[0] + r * 0.75, q[1]], [q[0], q[1] + r], [q[0] - r * 0.75, q[1]]]), fill: got ? "#5fe4ff" : "#1a1240", stroke: got ? "#e6fcff" : "#ff8a9a", "stroke-width": 1.4 }));
  }
  const lab = (x, y, txt, col) => svg.append(s("text", { x, y, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: col, stroke: "#0b0e2a", "stroke-width": 3, "paint-order": "stroke" }, txt));
  const st = M(sA, 0, 0), fn = M(sB, 0, nCol - 1);
  lab(st[0], st[1] + 18, "Start", "#e7e3ff");
  lab(fn[0], fn[1] - 10, "Finish", "#ffe3a0");
  // a small key along the foot
  const ky2 = h - 8;
  let kx2 = padX + cw + gapX - 4;
  for (const [c, txt, dash] of [["#8af0ff", "Your line"], ["#f2fdff", "Hop", true], ["#ffb547", "Boost"], ["#5fe4ff", "Gem"]]) {
    svg.append(s("line", { x1: kx2, y1: ky2 - 4, x2: kx2 + 14, y2: ky2 - 4, stroke: c, "stroke-width": 2.6, "stroke-dasharray": dash ? "3 3" : null }));
    svg.append(s("text", { x: kx2 + 18, y: ky2, "font-size": 11, "font-weight": 700, fill: "#d8d4f0" }, txt));
    kx2 += 18 + txt.length * 6.1 + 6;
  }
  return svg;
}

/* ───────── the world: the Blender still for this state and phone size ───────── */
const SHOT_SIZES = [[359, 511], [374, 688]];
function artFor(state, w, hh) {
  let best = SHOT_SIZES[0], d = 1e9;
  for (const sz of SHOT_SIZES) { const dd = Math.abs(sz[0] - w) + Math.abs(sz[1] - hh); if (dd < d) { d = dd; best = sz; } }
  return `assets/3d/vertigo/${state}-${best[0]}x${best[1]}.webp`;
}
const clipArt = (t) => `.cache/3d/vertigo/clip/f${String(clamp(Math.round(t * 20), 0, 159)).padStart(4, "0")}.jpg`;

/* ───────── the touch strip: one thumb, the whole bottom band ───────── */
document.head.append(h("style", {}, `
.vz-zone{position:absolute;left:12px;right:12px;top:0;bottom:10px;border-radius:22px;background:linear-gradient(180deg,rgb(255 255 255 / 0.08),rgb(255 255 255 / 0.02));border:1.5px solid rgb(127 233 255 / 0.28);box-shadow:inset 0 1px 0 rgb(255 255 255 / 0.12)}
.vz-zone .ctl-hint{position:absolute;left:0;right:0;top:6px;font-size:12px;line-height:14px}
.vz-zone svg{position:absolute;left:0;top:0}
.vz-band-off .vz-zone{opacity:0.35}
.vz-cells{display:inline-flex;gap:3px;margin-left:2px}
.vz-cells i{width:9px;height:16px;border-radius:3px;background:rgb(255 255 255 / 0.14);border:1px solid rgb(255 181 71 / 0.5)}
.vz-cells i.on{background:linear-gradient(#ffd27a,#ff8a1e);border-color:#ffe0a8;box-shadow:0 0 6px rgb(255 160 60 / 0.8)}
.vz-cells i.half{background:linear-gradient(0deg,#ff8a1e 0 50%,rgb(255 255 255 / 0.14) 50%)}
.field>.vz-vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 80% at 50% 60%,transparent 60%,rgb(10 4 30 / 0.45))}
.juice.vz-boost{color:#ffb547;font-size:20px;text-shadow:0 0 10px rgb(255 140 40 / 0.8),0 2px 4px rgb(0 0 0 / 0.6)}
`));
function controls(band, w, o = {}) {
  const zw = w - 24, zh = 78;
  const zone = h("div", { class: "vz-zone" }, h("div", { class: "ctl-hint" }, "Drag to steer · tap to hop · swipe up to boost"));
  const cx = zw / 2 + clamp(o.steer || 0, -1, 1) * zw * 0.28, cy = 50;
  const g = svgEl(zw, zh, "");
  // the thumb's ring (56 px) and its track
  g.append(s("line", { x1: 30, y1: cy, x2: zw - 30, y2: cy, stroke: "rgb(127 233 255 / 0.25)", "stroke-width": 2, "stroke-dasharray": "3 5" }));
  for (const sd of [-1, 1]) g.append(s("path", { d: `M${f2(cx + sd * 40)} ${cy - 7}l${sd * 7} 7l${-sd * 7} 7`, fill: "none", stroke: "#fff", "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: (o.steer || 0) * sd > 0.2 ? 0.95 : 0.4 }));
  const ringCol = o.hop ? "#ffe3a0" : o.boost ? "#ffb547" : "#7fe9ff";
  g.append(s("circle", { cx, cy, r: 26, fill: o.hop ? "rgb(255 227 160 / 0.22)" : "rgb(127 233 255 / 0.12)", stroke: ringCol, "stroke-width": 2.5 }));
  if (o.boost) g.append(s("path", { d: `M${f2(cx)} ${cy + 12}v-24M${f2(cx - 7)} ${cy - 5}l7 -7l7 7`, fill: "none", stroke: "#ffb547", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  if (o.ghost) {
    // a ghost thumb resting in the strip: the Dart flies well above it
    g.append(s("path", { d: `M${f2(cx - 15)} ${zh + 6}C${f2(cx - 17)} ${cy + 6} ${f2(cx - 14)} ${cy - 16} ${f2(cx)} ${cy - 17}C${f2(cx + 14)} ${cy - 16} ${f2(cx + 17)} ${cy + 6} ${f2(cx + 15)} ${zh + 6}Z`, fill: "rgb(255 255 255 / 0.22)", stroke: "rgb(255 255 255 / 0.6)", "stroke-width": 1.5 }));
    g.append(s("ellipse", { cx, cy: cy - 8, rx: 8, ry: 6, fill: "none", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1.2 }));
  }
  zone.append(g);
  band.append(zone);
  if (o.off) band.classList.add("vz-band-off");
}

/* ───────── the states ───────── */
const VZ_MOTIF = '<path d="M14 3 24 21 14 17 4 21Z" fill="currentColor"/><path d="M11 19.5 14 27l3-7.5" fill="currentColor" opacity=".5"/>';
const juiceAt = (field, txt, x, y, col, op = 1, cls) => field.append(h("div", { class: "juice" + (cls ? " " + cls : ""), style: { left: x + "px", top: y + "px", color: col, opacity: op } }, txt));

page({
  kind: "arcade",
  grp: "action",
  motif: VZ_MOTIF,
  render(state, t) {
    const lv = isLevel(state) ? state : "normal";
    const L = LV[lv], C = courseFor(lv);
    const nGems = C.gems.filter((g) => g.s < C.fin.s1).length;
    const gemsBefore = (sv) => C.gems.filter((g) => g.s < sv).length;
    let score = 0, timer = 1, secs = null, pills, run = null, finish = null, ctl = {}, juice = [], cells = [1, 0, 0];
    const lvPill = [L.name];
    if (state === "start") {
      pills = [lvPill, ["Gems", `0/${nGems}`]];
      juice = [["It flies itself: you steer, hop, boost", 0.5, 0.2, "#fff"]];
      ctl = { ghost: true };
    } else if (state === "play-a") {
      const bp = C.pieces.find((p) => p.boost);
      score = 64; timer = 0.7;
      pills = [lvPill, ["Gems", `${gemsBefore(lerp(bp.s1, bp.s2, 0.5))}/${nGems}`]];
      cells = [1, 0.5, 0];
      juice = [["+1 boost", 0.74, 0.47, "#ffb547", 1, "vz-boost"], ["+1 gem", 0.62, 0.36, "#7fe9ff"]];
      ctl = { steer: 0.75 };
    } else if (state === "play-b") {
      const gp = C.pieces.filter((p) => p.kind === "gap")[2];
      const sb = gp.s1 + 0.85;
      secs = 3; score = 141; timer = 3 / 34;
      pills = [lvPill, ["Gems", `23/${nGems}`]];
      cells = [0, 0, 0];
      juice = [["Boost ×1.5", 0.5, 0.2, "#ffb547", 1, "vz-boost"], ["Hop", 0.76, 0.5, "#fff0c4"]];
      ctl = { boost: true, hop: true };
    } else if (state === "win") {
      score = 192; timer = 0; secs = 0; finish = "win";
      pills = [lvPill, ["Gems", `26/${nGems}`]];
      run = { win: true, title: "Through the gate", sub: "No falls, 26 gems", score: "192", y: 0.86 };
      ctl = { off: true };
    } else if (state === "loss") {
      score = 84; timer = 0.52; secs = 9; finish = "loss";
      const br = firstPiece(C, "glass", 0, 1);
      pills = [lvPill, ["Gems", `${gemsBefore(lerp(br.s1, br.s2, 0.55))}/${nGems}`], "sp", ["Course", "58%", "bad", "bad"]];
      cells = null;
      run = { win: false, title: "Over the edge", sub: "Ran wide on the glass turn", score: "84", y: 0.86 };
      ctl = { off: true };
    } else if (state === "reveal") {
      const base = (sv) => {
        const p = C.pieceAt(sv), f = clamp((sv - p.s1) / p.len, 0, 1);
        if (p.kind === "tiles") { const nR = p.rows.length, r = clamp(Math.floor(f * nR), 0, nR - 1), cc = p.safe[r], nC = p.rows[r].length; return -p.hw + (2 * p.hw * (cc + 0.5)) / nC; }
        return p.turn ? p.turn * p.hw * 0.55 * Math.sin(Math.PI * f) : p.boost ? p.boost * p.hw * 0.78 * Math.sin(Math.PI * f) : 0;
      };
      const uLine = (sv) => { let a = 0; for (let k = -4; k <= 4; k++) a += base(sv + k * 0.1); return a / 9; };
      const missed = new Set([2, 9, 24]);
      const bp = C.pieces.find((p) => p.boost), last = C.pieces[C.pieces.length - 2];
      return {
        name: "Vertigo",
        reveal: {
          score: 192, title: "Finished", sub: "No falls, 2 boosts", mode: "Practice · Normal",
          left: "Course 120 · Gems 38 · Pace 34", right: `${nGems - missed.size}/${nGems} gems`,
          board: (w, hh) => courseMap(w, hh, C, { end: C.fin.s1 + 1, u: uLine, got: (gm) => !missed.has(C.gems.indexOf(gm)), boosts: [[bp.s2 - 0.2, bp.s2 + 4.2], [last.s1 - 0.6, last.s2]] }),
        },
      };
    } else if (state === "clip") {
      return clipState(t);
    } else {
      score = { easy: 22, normal: 30, hard: 24, expert: 26 }[lv];
      timer = 0.9;
      const sb = { easy: () => firstPiece(C, "deck", 0, -1).s1 + 0.6, normal: () => C.pieces.find((p) => p.kind === "gap").s1 - 1.1, hard: () => firstPiece(C, "glass", 0, -1).s1 + 5, expert: () => firstPiece(C, "tiles", 0, -1).s1 - 1.3 }[lv]();
      pills = [lvPill, ["Gems", `${gemsBefore(sb)}/${nGems}`]];
      ctl = { steer: lv === "easy" ? -0.3 : 0 };
    }
    return frame({ art: artFor(state, 0, 0), state, score, timer, secs, pills, run, finish, ctl, juice, cells });
  },
});

function frame({ state, t, score, timer, secs, pills, run, finish, ctl, juice, cells }) {
  const P = pills.map((p) => (p === "sp" ? "sp" : p.length === 1 ? [p[0], null] : p));
  if (cells) P.push("sp", ["Boost", null, null, "vzb"]);
  return {
    name: "Vertigo",
    score,
    timer,
    secs,
    band: 88,
    pills: P,
    world: (w, hh) => h("img", { class: "art", alt: "", src: state === "clip" ? clipArt(t) : artFor(state, w, hh) }),
    controls: (band, w) => controls(band, w, ctl),
    overlay: (field, w, hh) => {
      field.append(h("div", { class: "vz-vig" }));
      for (const [txt, x, y, col, op, cls] of juice) juiceAt(field, txt, x * w, y * hh, col, op, cls);
    },
    finish,
    run,
    after: (field) => {
      const pb = field.querySelector(".pill.vzb");
      if (pb && cells) pb.append(h("span", { class: "vz-cells" }, cells.map((c) => h("i", { class: c >= 1 ? "on" : c > 0 ? "half" : "" }))));
    },
  };
}

/* ───────── the clip: 8 s on Normal, matched to the .py's clip timeline (printed by `vertigo.py --clip`) ───────── */
// glass bridge right turn 1.3-2.8 s (gems 1.8, 2.1, 2.3), the boost strip 2.8-3.35 s (gems 3.25, 3.6; a cell fills at 3.1),
// swipe up to boost 3.35-4.95 s, the boosted hop takes off at 3.73 s (air gems 3.85, 4.0, 4.13), the left turn (gems 5.1,
// 5.35, 5.64), onto weak tiles from 6.15 s.
const CLIP_GEMS = [1.79, 2.07, 2.34, 3.25, 3.6, 3.85, 3.99, 4.13, 5.09, 5.35, 5.64];
function clipState(t) {
  const C = courseFor("normal"), L = C.L;
  const nGems = C.gems.filter((g) => g.s < C.fin.s1).length;
  const got = 9 + CLIP_GEMS.filter((x) => x <= t).length;
  const boost = t >= 3.35 && t < 4.95, hop = t >= 3.73 && t < 4.1;
  const cell2 = t < 2.8 ? 0 : t < 3.1 ? (t - 2.8) / 0.3 * 0.9 : 1;
  const cells = t < 3.35 ? [1, cell2, 0] : [cell2 >= 1 ? 1 : 0, 0, 0];
  const steer = t < 2.6 ? 0 : t < 3.3 ? 0.7 : t < 3.7 ? -0.6 : t < 4.8 ? 0 : t < 5.7 ? -0.6 : t < 6.3 ? 0 : t < 7 ? -0.5 : 0.5;
  const juice = [];
  if (t < 0.9) juice.push(["Go", 0.5, 0.3, "#fff0c4", 1 - t / 0.9]);
  for (const g of CLIP_GEMS) if (t > g && t < g + 0.6 && g !== 3.85 && g !== 3.99) juice.push([g > 3.8 && g < 4.2 ? "+3 gems" : "+1 gem", 0.36, 0.44 - (t - g) * 0.08, "#7fe9ff", 1 - (t - g) / 0.6]);
  if (t > 3.05 && t < 3.6) juice.push(["+1 boost", 0.72, 0.5 - (t - 3.05) * 0.08, "#ffb547", 1 - (t - 3.05) / 0.55, "vz-boost"]);
  if (boost) juice.push(["Boost ×1.5", 0.5, 0.2, "#ffb547", Math.min(1, (4.95 - t) * 3), "vz-boost"]);
  if (hop) juice.push(["Hop", 0.76, 0.52, "#fff0c4", 1 - (t - 3.73) / 0.37]);
  if (t > 5.8) juice.push(["Weak tiles: steer off", 0.5, 0.28, "#ffb547", Math.min(1, (t - 5.8) * 2)]);
  return frame({ state: "clip", t, score: 18 + got * 2 + Math.round(t * 3), timer: 0.62 - t * 0.012, secs: null, pills: [[L.name], ["Gems", `${got}/${nGems}`]], run: null, finish: null, ctl: { steer, hop, boost: boost && t < 3.7 }, juice, cells });
}
