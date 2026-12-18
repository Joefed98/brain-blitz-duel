// title: Outpost (mockup)
// captions: {"start":"A road, eight empty pads and the next three waves, nothing built yet.","play-a":"Wave 3: a pad is picked, its Mortar range ring covers the bend.","play-b":"Wave 6: seven towers up, one heart lost, a shell in the air.","win":"Wave 8 cleared, outpost standing: the run card.","loss":"All four hearts gone: enemies at the door, the outpost dims.","easy":"Easy: 6 waves, one short road, 8 pads, grunts and runners.","normal":"Normal: 8 waves, one road, 8 pads, armoured enemies join.","hard":"Hard: 10 waves, two gates, 10 pads, flyers cross the map.","expert":"Expert: 12 waves, two gates and a fork, 10 pads, shielded enemies."}
// Outpost: the Strategy frame. A lit meadow map, a winding road from the gate to the outpost, stone build pads, three towers
// (Bolt, Frost, Mortar: different shape, colour and letter), enemies with health bars, a wave strip under the pills and the
// tower picker and Send early at the foot. A road-and-pads map, not a base with a turret (Iron Wall).
const WAVES = {
  easy: ["g5", "g4 r2", "g6 r3", "r6 g4", "g8 r4", "g10 r5"],
  normal: ["g5", "g4 a2", "r5 a2", "a4 g6", "r6 a3", "g8 a4", "a5 r6", "a6 g8"],
  hard: ["g6", "g4 f3", "a3 f4", "r6 f5", "a5 g6", "f6 r6", "a6 f5", "r8 f6", "a7 g8", "f8 a6"],
  expert: ["g6 r2", "s2 f4", "s4 a3", "f6 r5", "s5 a4", "r8 f6", "s6 a5", "f8 s5", "a7 r8", "s8 f6", "a8 s6", "f10 s8"],
};
const LV = {
  easy: { waves: 6, pads: 8, seed: 5 },
  normal: { waves: 8, pads: 8, seed: 12 },
  hard: { waves: 10, pads: 10, seed: 21 },
  expert: { waves: 12, pads: 10, seed: 34 },
};
const LV_TAG = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const ROADS = {
  easy: [[[.05, .04], [.42, .09], [.8, .07], [.95, .24], [.72, .38], [.34, .36], [.1, .5], [.16, .68], [.46, .75], [.78, .73], [.9, .9]]],
  normal: [[[.05, .04], [.45, .07], [.85, .06], [.95, .2], [.72, .3], [.35, .27], [.1, .36], [.14, .5], [.45, .55], [.82, .5], [.94, .62], [.7, .74], [.3, .72], [.1, .84], [.4, .94], [.86, .93]]],
  hard: [
    [[.05, .04], [.45, .07], [.82, .06], [.94, .2], [.78, .31], [.52, .36]],
    [[.04, .72], [.2, .52], [.34, .4], [.52, .36]],
    [[.52, .36], [.68, .45], [.9, .5], [.84, .64], [.55, .68], [.3, .8], [.46, .92], [.88, .92]],
  ],
  expert: [
    [[.05, .04], [.45, .07], [.82, .06], [.94, .2], [.78, .31], [.52, .36]],
    [[.04, .72], [.2, .52], [.34, .4], [.52, .36]],
    [[.52, .36], [.64, .45]],
    [[.64, .45], [.9, .5], [.88, .62], [.74, .7]],
    [[.64, .45], [.56, .6], [.74, .7]],
    [[.74, .7], [.5, .76], [.3, .84], [.48, .93], [.88, .92]],
  ],
};
const GATES = { easy: [0], normal: [0], hard: [0, 1], expert: [0, 1] };
const TW = {
  bolt: { name: "Bolt", letter: "B", cost: 60, col: "#ffd43b", dk: "#9a6f00", range: 100 },
  frost: { name: "Frost", letter: "F", cost: 75, col: "#8fe0ff", dk: "#2c7fae", range: 78 },
  mortar: { name: "Mortar", letter: "M", cost: 90, col: "#ff7a45", dk: "#a23c18", range: 88 },
};
const EN = { g: "Grunt", r: "Runner", a: "Armoured", f: "Flyer", s: "Shielded" };

/* ───────── small drawing parts ───────── */
function heartPath(cx, cy, k) {
  return `M${cx} ${cy + 4.6 * k}L${cx - 4.3 * k} ${cy + 0.4 * k}A2.7 2.7 0 0 1 ${cx} ${cy - 2.6 * k}A2.7 2.7 0 0 1 ${cx + 4.3 * k} ${cy + 0.4 * k}Z`;
}
function enemy(type, x, y, hp, k = 1, bar = true) {
  const e = s("g", { transform: `translate(${x} ${y}) scale(${k})` });
  const ol = "#0d1226";
  if (type === "f") {
    e.append(s("ellipse", { cx: 0, cy: 6, rx: 9, ry: 3.4, fill: "rgb(0 0 0 / 0.28)" }),
      s("path", { d: "M-3 -16 L-17 -22 L-13 -11 L-3 -8Z", fill: "#7a4bd6", stroke: ol, "stroke-width": 1.4, "stroke-linejoin": "round" }),
      s("path", { d: "M3 -16 L17 -22 L13 -11 L3 -8Z", fill: "#7a4bd6", stroke: ol, "stroke-width": 1.4, "stroke-linejoin": "round" }),
      s("ellipse", { cx: 0, cy: -13, rx: 6.5, ry: 7, fill: "#a56bff", stroke: ol, "stroke-width": 1.6 }),
      s("path", { d: "M-5 -19l-1 -4 3 2M5 -19l1 -4 -3 2", fill: "#a56bff", stroke: ol, "stroke-width": 1.2 }),
      s("circle", { cx: -2.4, cy: -13.5, r: 1.7, fill: "#ff5a6e" }), s("circle", { cx: 2.4, cy: -13.5, r: 1.7, fill: "#ff5a6e" }));
  } else if (type === "r") {
    e.append(s("ellipse", { cx: 0, cy: 1, rx: 7, ry: 2.6, fill: "rgb(0 0 0 / 0.28)" }),
      s("path", { d: "M-12 -10h-8M-11 -6h-7M-12 -14h-6", stroke: "#ffffff", "stroke-width": 1.6, opacity: 0.6, "stroke-linecap": "round" }),
      s("ellipse", { cx: 0, cy: -8, rx: 7, ry: 9, fill: "#ffa43a", stroke: ol, "stroke-width": 1.6 }),
      s("path", { d: "M-5 -12 Q0 -19 5 -12", fill: "#ffd08a", opacity: 0.9 }),
      s("circle", { cx: 2.2, cy: -10, r: 1.8, fill: "#fff" }), s("circle", { cx: 2.8, cy: -10, r: 0.9, fill: "#0d1226" }));
  } else if (type === "a") {
    e.append(s("ellipse", { cx: 0, cy: 2, rx: 12, ry: 3.4, fill: "rgb(0 0 0 / 0.3)" }),
      s("circle", { cx: 0, cy: -9, r: 11.5, fill: "#8a9bbd", stroke: ol, "stroke-width": 1.8 }),
      s("path", { d: "M-11.2 -9 A11.2 11.2 0 0 1 11.2 -9Z", fill: "#c5d0e8", stroke: ol, "stroke-width": 1.4 }),
      s("rect", { x: -7, y: -8, width: 14, height: 3, rx: 1.5, fill: "#0d1226" }),
      s("path", { d: "M-8 -14 Q0 -19 8 -14", stroke: "#fff", "stroke-width": 1.6, fill: "none", opacity: 0.7 }),
      s("rect", { x: -3, y: -4, width: 6, height: 3, fill: "#5f6f92", opacity: 0.9 }));
  } else {
    e.append(s("ellipse", { cx: 0, cy: 2, rx: 9, ry: 3, fill: "rgb(0 0 0 / 0.28)" }),
      s("circle", { cx: 0, cy: -8, r: 9, fill: "#63d36a", stroke: ol, "stroke-width": 1.6 }),
      s("path", { d: "M-8 -6 Q0 2 8 -6 L8 -3 Q0 4 -8 -3Z", fill: "#3b9c49" }),
      s("ellipse", { cx: -3, cy: -13, rx: 3.2, ry: 2, fill: "#bff5b8", opacity: 0.8 }),
      s("circle", { cx: -3, cy: -8.5, r: 2.2, fill: "#fff" }), s("circle", { cx: 3, cy: -8.5, r: 2.2, fill: "#fff" }),
      s("circle", { cx: -2.5, cy: -8.3, r: 1.1, fill: ol }), s("circle", { cx: 3.5, cy: -8.3, r: 1.1, fill: ol }));
    if (type === "s") e.append(s("circle", { cx: 0, cy: -8, r: 15, fill: "rgb(80 220 255 / 0.2)", stroke: "#7ff0ff", "stroke-width": 1.8 }), s("path", { d: "M-9 -17 A15 15 0 0 1 4 -22", stroke: "#fff", "stroke-width": 1.6, fill: "none", opacity: 0.8 }));
  }
  if (bar) {
    const by = type === "f" ? -31 : type === "a" ? -26 : type === "s" ? -28 : -22, col = hp > 0.6 ? "#46dd75" : hp > 0.3 ? "#ffb547" : "#ff5a6e";
    e.append(s("rect", { x: -12, y: by, width: 24, height: 5, rx: 2.5, fill: "#0d1226", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 0.8 }), s("rect", { x: -11, y: by + 1, width: Math.max(2, 22 * hp), height: 3, rx: 1.5, fill: col }));
  }
  return e;
}
function towerBody(type) {
  const g = s("g", {}), T = TW[type];
  if (type === "bolt") {
    g.append(
      s("rect", { x: -10, y: -7, width: 20, height: 8, rx: 2, fill: "#3b4268", stroke: "#12172e", "stroke-width": 1.4 }),
      s("path", { d: "M-7 -7 L-5 -31 L5 -31 L7 -7Z", fill: "#5d6a9c", stroke: "#12172e", "stroke-width": 1.4, "stroke-linejoin": "round" }),
      s("path", { d: "M-6.5 -14 H6.5 L6 -19 H-6 Z M-5.6 -25 H5.6 L5.3 -29 H-5.3 Z", fill: T.col, stroke: "#12172e", "stroke-width": 0.9 }),
      s("circle", { cx: 0, cy: -37, r: 13, fill: T.col, opacity: 0.3 }),
      s("path", { d: "M-8 -31 L-12 -40 M8 -31 L12 -40", stroke: "#12172e", "stroke-width": 3, "stroke-linecap": "round" }),
      s("path", { d: "M-8 -31 L-12 -40 M8 -31 L12 -40", stroke: T.col, "stroke-width": 1.5, "stroke-linecap": "round" }),
      s("circle", { cx: 0, cy: -37, r: 7, fill: T.col, stroke: "#12172e", "stroke-width": 1.4 }),
      s("circle", { cx: 0, cy: -37, r: 3, fill: "#fffbe0" }),
      s("path", { d: "M1.5 -43 L-2.5 -37 L0.5 -37 L-1.5 -31", stroke: "#12172e", "stroke-width": 1.3, fill: "none" }));
  } else if (type === "frost") {
    g.append(
      s("ellipse", { cx: 0, cy: -1, rx: 13, ry: 6, fill: "#4a6a88", stroke: "#12172e", "stroke-width": 1.4 }),
      s("path", { d: "M-11 -6 L-15 -20 L-7 -12Z", fill: "#7fcdf0", stroke: "#12172e", "stroke-width": 1.2, "stroke-linejoin": "round" }),
      s("path", { d: "M11 -6 L15 -22 L7 -12Z", fill: "#7fcdf0", stroke: "#12172e", "stroke-width": 1.2, "stroke-linejoin": "round" }),
      s("path", { d: "M0 -41 L9 -17 L0 -4 L-9 -17Z", fill: "#a9ecff", stroke: "#12172e", "stroke-width": 1.5, "stroke-linejoin": "round" }),
      s("path", { d: "M0 -41 L9 -17 L0 -4Z", fill: "#4cb7e8" }),
      s("path", { d: "M0 -41 L-9 -17 L-3 -17Z", fill: "#fff", opacity: 0.75 }),
      s("path", { d: "M0 -41 L9 -17 L0 -4 L-9 -17Z", fill: "none", stroke: "#12172e", "stroke-width": 1.5, "stroke-linejoin": "round" }),
      s("path", { d: "M12 -33 l0 5 M9.5 -30.5 l5 0", stroke: "#fff", "stroke-width": 1.4, "stroke-linecap": "round" }));
  } else {
    g.append(
      s("ellipse", { cx: 0, cy: -1, rx: 14, ry: 6, fill: "#7a2f14", stroke: "#12172e", "stroke-width": 1.4 }),
      s("path", { d: "M-14 -1 V-14 A14 6 0 0 0 14 -14 V-1 A14 6 0 0 1 -14 -1Z", fill: "#c4552b", stroke: "#12172e", "stroke-width": 1.4, "stroke-linejoin": "round" }),
      s("ellipse", { cx: 0, cy: -14, rx: 14, ry: 6, fill: "#ff8a52", stroke: "#12172e", "stroke-width": 1.4 }),
      s("g", { transform: "translate(0 -15) rotate(38)" },
        s("rect", { x: -5, y: -26, width: 10, height: 26, rx: 2, fill: "#3b3040", stroke: "#12172e", "stroke-width": 1.4 }),
        s("rect", { x: -6.5, y: -29, width: 13, height: 6, rx: 2, fill: "#ff7a45", stroke: "#12172e", "stroke-width": 1.3 }),
        s("rect", { x: -3, y: -22, width: 2, height: 16, fill: "#7a6a88", opacity: 0.8 })),
      s("circle", { cx: -8, cy: -9, r: 1.6, fill: "#ffd08a" }), s("circle", { cx: 6, cy: -8, r: 1.6, fill: "#ffd08a" }));
  }
  return g;
}
function pad(x, y, mode) {
  // mode: "empty" | "sel" | "built"
  const g = s("g", { transform: `translate(${x} ${y})` });
  if (mode === "sel") g.append(s("ellipse", { cx: 0, cy: 2, rx: 27, ry: 18, fill: "#8e80ff", opacity: 0.5, filter: "url(#gl8)" }));
  g.append(
    s("ellipse", { cx: 0, cy: 7, rx: 21, ry: 9, fill: "rgb(0 0 0 / 0.32)" }),
    s("ellipse", { cx: 0, cy: 4, rx: 19, ry: 11, fill: "#5d627c" }),
    s("ellipse", { cx: 0, cy: 0, rx: 19, ry: 11, fill: "#a3a9c2", stroke: mode === "sel" ? "#d9d1ff" : "#d7dcf0", "stroke-width": mode === "sel" ? 2.2 : 1.2 }),
    s("ellipse", { cx: 0, cy: 0, rx: 13, ry: 7, fill: "#848aa6" }));
  if (mode !== "built") g.append(s("path", { d: "M-5 0h10M0 -4v8", stroke: mode === "sel" ? "#ffffff" : "#e8e4ff", "stroke-width": 2.6, "stroke-linecap": "round" }));
  return g;
}
function badge(type, x, y) {
  const T = TW[type];
  return s("g", { transform: `translate(${x} ${y})` }, s("circle", { r: 8, fill: "#0b0f1c", stroke: T.col, "stroke-width": 1.8 }),
    s("text", { x: 0, y: 3.6, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "#ffffff" }, T.letter));
}
function keep(x, y, dim, hearts, k) {
  const g = s("g", { transform: `translate(${x} ${y}) scale(${k})`, style: dim ? "filter:grayscale(0.75) brightness(0.55)" : "" });
  g.append(
    s("ellipse", { cx: 0, cy: 3, rx: 36, ry: 9, fill: "rgb(0 0 0 / 0.35)" }),
    s("rect", { x: -30, y: -24, width: 60, height: 26, rx: 2, fill: "#c4baa4", stroke: "#2a2640", "stroke-width": 1.8 }),
    s("path", { d: "M-30 -13H30M-18 -24V-13M-6 -13V2M8 -24V-13M20 -13V2", stroke: "#a69c86", "stroke-width": 1.2 }),
    [-30, -18, -6, 6, 18].map((mx) => s("rect", { x: mx, y: -29, width: 11, height: 6, fill: "#c4baa4", stroke: "#2a2640", "stroke-width": 1.4 })),
    s("rect", { x: -13, y: -50, width: 26, height: 28, fill: "#d5ccb6", stroke: "#2a2640", "stroke-width": 1.8 }),
    s("path", { d: "M-16 -50 L0 -66 L16 -50Z", fill: "#7e6cf0", stroke: "#2a2640", "stroke-width": 1.8, "stroke-linejoin": "round" }),
    s("path", { d: "M-6 2 V-9 A6 6 0 0 1 6 -9 V2Z", fill: "#1d1830", stroke: "#2a2640", "stroke-width": 1.4 }),
    s("rect", { x: -3, y: -42, width: 6, height: 9, rx: 3, fill: "#ffd27a" }),
    s("path", { d: "M0 -66 V-80", stroke: "#2a2640", "stroke-width": 2 }),
    s("path", { d: dim ? "M0 -80 L12 -77 L7 -73 L12 -69 L0 -71Z" : "M0 -80 H14 L10 -75 L14 -70 H0Z", fill: dim ? "#8a6a3a" : "#e2c07a", stroke: "#2a2640", "stroke-width": 1.2 }));
  return g;
}
function gate(x, y, k) {
  const g = s("g", { transform: `translate(${x} ${y}) scale(${k})` });
  g.append(
    s("ellipse", { cx: 0, cy: 4, rx: 22, ry: 7, fill: "rgb(0 0 0 / 0.35)" }),
    s("ellipse", { cx: 0, cy: -8, rx: 16, ry: 18, fill: "#ff5a8a", opacity: 0.4, filter: "url(#gl8)" }),
    s("rect", { x: -17, y: -34, width: 10, height: 38, rx: 2, fill: "#7e7a96", stroke: "#1a1630", "stroke-width": 1.6 }),
    s("rect", { x: 7, y: -34, width: 10, height: 38, rx: 2, fill: "#7e7a96", stroke: "#1a1630", "stroke-width": 1.6 }),
    s("ellipse", { cx: 0, cy: -9, rx: 8, ry: 15, fill: "#2b0f33" }),
    s("ellipse", { cx: 0, cy: -9, rx: 6, ry: 12, fill: "none", stroke: "#ff6aa0", "stroke-width": 1.6, "stroke-dasharray": "3 3" }),
    s("path", { d: "M-20 -34 H20 L16 -44 H-16Z", fill: "#a29db8", stroke: "#1a1630", "stroke-width": 1.6, "stroke-linejoin": "round" }),
    s("path", { d: "M-6 -44 L0 -54 L6 -44Z", fill: "#ff5a6e", stroke: "#1a1630", "stroke-width": 1.4 }));
  return g;
}
function tree(x, y, k, seed) {
  const g = s("g", { transform: `translate(${x} ${y}) scale(${k})` }), r = rng(seed);
  const hue = r() < 0.5 ? ["#1f7a3f", "#2f9a52", "#6fd283"] : ["#1b6b45", "#2a8a5e", "#66cfa0"];
  g.append(s("ellipse", { cx: 3, cy: 3, rx: 14, ry: 5, fill: "rgb(0 0 0 / 0.28)" }), s("rect", { x: -2.5, y: -8, width: 5, height: 10, fill: "#6b4528" }),
    s("circle", { cx: 0, cy: -17, r: 13, fill: hue[0] }), s("circle", { cx: -6, cy: -12, r: 9, fill: hue[1] }), s("circle", { cx: 6, cy: -13, r: 9, fill: hue[1] }),
    s("circle", { cx: -4, cy: -21, r: 5, fill: hue[2], opacity: 0.85 }));
  return g;
}
function icon(type, size) {
  const sv = s("svg", { width: size, height: size, viewBox: "0 0 30 30" });
  sv.append(s("g", { transform: "translate(15 24)" }, enemy(type, 0, 0, 1, 0.95, false)));
  return sv;
}
function towerIcon(type, size) {
  const sv = s("svg", { width: size, height: size, viewBox: "0 0 40 48" });
  sv.append(s("ellipse", { cx: 20, cy: 41, rx: 16, ry: 5.5, fill: "#8d93ad" }), s("ellipse", { cx: 20, cy: 40, rx: 16, ry: 5.5, fill: "#b4b9d0" }),
    s("g", { transform: "translate(20 41) scale(0.8)" }, towerBody(type)));
  return sv;
}

/* ───────── the map ───────── */
function sampleRoad(P) {
  const out = [], n = P.length;
  const at = (i) => P[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), steps = Math.max(2, Math.round(len / 5));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  out.push({ x: P[n - 1][0], y: P[n - 1][1] });
  return out;
}
function buildMap(w, h, level, fin) {
  const y0 = 100, y1 = h - (fin ? 160 : 100);
  const rw = Math.round((26 * w) / 390);
  const X = (u) => 30 + u * (w - 60), Y = (v) => y0 + 24 + v * (y1 - y0 - 44);
  const roads = ROADS[level].map((pts) => sampleRoad(pts.map(([u, v]) => [X(u), Y(v)])));
  const all = roads.flat();
  const last = roads[roads.length - 1], kp = last[last.length - 1];
  const kx = kp.x, ky = kp.y + 2;
  const gates = GATES[level].map((i) => roads[i][0]);
  const dRoad = (x, y) => { let m = 1e9; for (const p of all) { const d = Math.hypot(p.x - x, p.y - y); if (d < m) m = d; } return m; };
  const inKeep = (x, y) => ((x - kx) / 58) ** 2 + ((y - (ky - 50)) / 92) ** 2 < 1;
  const nearGate = (x, y, r) => gates.some((g) => Math.hypot(g.x - x, g.y - (g.y - 8)) < r && Math.hypot(g.x - x, g.y - y) < r);
  const L = LV[level], r = rng(L.seed * 7 + Math.round(w));
  // pads: round the road, best coverage first
  const padR = 18, off = rw / 2 + padR + 4, cands = [];
  for (let i = 4; i < all.length - 4; i += 3) {
    const a = all[i - 2], b = all[i + 2], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    for (const sg of [-1, 1]) {
      const x = all[i].x + (-dy / d) * off * sg, y = all[i].y + (dx / d) * off * sg;
      if (x < 24 || x > w - 24 || y < y0 + 10 || y > y1 - 4) continue;
      if (dRoad(x, y) < rw / 2 + padR - 1 || inKeep(x, y) || gates.some((g) => Math.hypot(g.x - x, g.y - y) < 44)) continue;
      let sc = 0; for (let j = 0; j < all.length; j += 2) if (Math.hypot(all[j].x - x, all[j].y - y) < 76) sc++;
      cands.push({ x, y, sc: sc + r() * 5 });
    }
  }
  cands.sort((p, q) => q.sc - p.sc);
  const pads = [];
  for (const sep of [48, 42, 36]) {
    for (const c of cands) if (pads.length < L.pads && pads.every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= sep) && !pads.includes(c)) pads.push(c);
    if (pads.length >= L.pads) break;
  }
  return { w, h, y0, y1, rw, roads, all, kx, ky, gates, pads, dRoad, inKeep, nearGate, r, kScale: w / 390 };
}
function posOn(M, ri, f) { const R = M.roads[ri]; return R[Math.round(Math.max(0, Math.min(1, f)) * (R.length - 1))]; }
function nearOn(M, padI, shift) {
  let best = null;
  M.roads.forEach((R, ri) => R.forEach((p, i) => { const d = Math.hypot(p.x - M.pads[padI].x, p.y - M.pads[padI].y); if (!best || d < best.d) best = { d, ri, i }; }));
  const R = M.roads[best.ri], i = Math.max(0, Math.min(R.length - 1, best.i + shift));
  return { x: R[i].x, y: R[i].y };
}

function worldSvg(w, h, sc) {
  const M = buildMap(w, h, sc.lvKey, sc.fin);
  const svg = svgEl(w, h, "art");
  const defs = s("defs", {},
    s("filter", { id: "gl8", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 7 })),
    s("filter", { id: "gl3", x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: 2.5 })),
    s("linearGradient", { id: "grass", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#2f9650" }), s("stop", { offset: 0.5, "stop-color": "#27874a" }), s("stop", { offset: 1, "stop-color": "#1c6a40" })),
    s("radialGradient", { id: "sun", cx: "28%", cy: "8%", r: "75%" }, s("stop", { offset: 0, "stop-color": "#fff6c8", "stop-opacity": 0.34 }), s("stop", { offset: 1, "stop-color": "#fff6c8", "stop-opacity": 0 })),
    s("radialGradient", { id: "vig", cx: "50%", cy: "46%", r: "75%" }, s("stop", { offset: 0.55, "stop-color": "#06140f", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#06140f", "stop-opacity": 0.55 })),
    s("linearGradient", { id: "pond", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#5ac8f0" }), s("stop", { offset: 1, "stop-color": "#2a86c4" })),
    s("linearGradient", { id: "footg", gradientUnits: "userSpaceOnUse", x1: 0, y1: h - 150, x2: 0, y2: h }, s("stop", { offset: 0, "stop-color": "#0b0f1c", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#0b0f1c", "stop-opacity": 0.9 })),
  );
  svg.append(defs, s("rect", { width: w, height: h, fill: "url(#grass)" }));
  const r = M.r;
  // meadow: light and dark patches, grass tufts
  for (let i = 0; i < 16; i++) svg.append(s("ellipse", { cx: r() * w, cy: r() * h, rx: 30 + r() * 70, ry: 18 + r() * 40, fill: r() < 0.5 ? "#3cae5e" : "#1b6a3c", opacity: 0.2 }));
  for (let i = 0; i < 90; i++) { const x = r() * w, y = r() * h; svg.append(s("path", { d: `M${x} ${y}l-2 -4M${x} ${y}l0 -5M${x} ${y}l2 -4`, stroke: r() < 0.5 ? "#59c77a" : "#145a35", "stroke-width": 1.2, opacity: 0.7, "stroke-linecap": "round" })); }
  svg.append(s("rect", { width: w, height: h, fill: "url(#sun)" }));
  // pond, in the largest gap
  let pb = null;
  for (let i = 0; i < 200; i++) { const x = 40 + r() * (w - 80), y = M.y0 + 20 + r() * (M.y1 - M.y0 - 30), d = Math.min(M.dRoad(x, y), ...M.pads.map((p) => Math.hypot(p.x - x, p.y - y))); if (!pb || d > pb.d) pb = { x, y, d }; }
  if (pb && pb.d > 42) svg.append(s("ellipse", { cx: pb.x, cy: pb.y + 3, rx: 30, ry: 17, fill: "#165a45" }), s("ellipse", { cx: pb.x, cy: pb.y, rx: 28, ry: 15, fill: "url(#pond)", stroke: "#bff1ff", "stroke-width": 1.5 }), s("path", { d: `M${pb.x - 12} ${pb.y - 3}q6 -4 12 0M${pb.x + 2} ${pb.y + 3}q6 -4 12 0`, stroke: "#ffffff", "stroke-width": 1.6, fill: "none", opacity: 0.7, "stroke-linecap": "round" }));
  const pondX = pb && pb.d > 42 ? pb : null;
  // road: shadow, kerb, surface, centre dashes
  const pathD = (R) => R.map((p, i) => (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1)).join("");
  const rd = M.roads.map(pathD);
  const layer = (wd, col, dy, extra) => rd.forEach((d) => svg.append(s("path", Object.assign({ d, fill: "none", stroke: col, "stroke-width": wd, "stroke-linecap": "round", "stroke-linejoin": "round", transform: `translate(0 ${dy})` }, extra || {}))));
  layer(M.rw + 12, "#0e3a24", 3, { opacity: 0.55 });
  layer(M.rw + 6, "#7a5a2c", 0);
  layer(M.rw, "#d6b27a", 0);
  layer(M.rw - 8, "#e3c690", 0, { opacity: 0.55 });
  layer(2, "#f4e2b8", 0, { "stroke-dasharray": "4 10", opacity: 0.7 });
  // trees: wherever there is room
  const trees = [];
  for (let i = 0; i < 70; i++) {
    const x = r() * w, y = 10 + r() * (h - 20);
    if (y < 96 && y > 44 && false) continue;
    if (M.dRoad(x, y) < M.rw / 2 + 20 || M.pads.some((p) => Math.hypot(p.x - x, p.y - y) < 34) || M.inKeep(x, y) || M.gates.some((g) => Math.hypot(g.x - x, g.y - y) < 40) || (pondX && Math.hypot(pondX.x - x, pondX.y - y) < 44)) continue;
    if (y > M.y1 + 6 && y < h - 92 - 0) continue;
    trees.push({ x, y, k: 0.8 + r() * 0.5, seed: i + 3 });
  }
  // range ring of the selected pad
  if (sc.sel) {
    const P = M.pads[sc.sel.p], rr = TW[sc.sel.t].range * M.kScale;
    svg.append(s("circle", { cx: P.x, cy: P.y, r: rr, fill: "rgb(142 128 255 / 0.18)" }), s("circle", { cx: P.x, cy: P.y, r: rr, fill: "none", stroke: "#e5deff", "stroke-width": 2.2, "stroke-dasharray": "7 6" }));
  }
  // the things that stand up, sorted down the screen
  const items = [];
  trees.forEach((t) => items.push({ y: t.y, draw: () => tree(t.x, t.y, t.k, t.seed) }));
  M.pads.forEach((p, i) => {
    const tw = sc.towers.find((q) => q.p === i), isSel = sc.sel && sc.sel.p === i;
    items.push({ y: p.y, draw: () => {
      const g = s("g", {});
      g.append(pad(p.x, p.y, tw ? "built" : isSel ? "sel" : "empty"));
      if (tw) { g.append(s("g", { transform: `translate(${p.x} ${p.y + 2})` }, towerBody(tw.t)), badge(tw.t, p.x + 18, p.y + 6)); }
      return g;
    } });
  });
  sc.enemies.forEach((e) => {
    const pt = e.pt || posOn(M, e.r, e.f);
    e.pos = pt;
    items.push({ y: pt.y + 1, draw: () => {
      const g = s("g", {});
      if (e.slow) g.append(s("ellipse", { cx: pt.x, cy: pt.y + 2, rx: 17, ry: 7, fill: "rgb(127 224 255 / 0.4)", stroke: "#8fe0ff", "stroke-width": 1.6 }));
      g.append(enemy(e.t, pt.x, pt.y - (e.t === "f" ? 12 : 0), e.hp, 1.1 * Math.max(0.9, M.kScale)));
      return g;
    } });
  });
  items.sort((a, b) => a.y - b.y);
  // gates and the keep first/last
  M.gates.forEach((g) => svg.append(gate(g.x, g.y + 6, M.kScale)));
  items.forEach((it) => svg.append(it.draw()));
  const kk = 0.92 * Math.max(0.9, M.kScale);
  svg.append(keep(M.kx, M.ky, sc.fin === "loss", 0, kk));
  const hs = s("g", {});
  for (let i = 0; i < 4; i++) hs.append(s("path", { d: heartPath(M.kx - 33 + i * 22, M.ky - 100 * kk * 0.78, 1.5), fill: i < sc.hearts ? "#ff5a6e" : "rgb(255 255 255 / 0.2)", stroke: "#2a1018", "stroke-width": 1.2 }));
  svg.append(hs);
  // shots
  sc.shots.forEach((sh) => {
    const T = sc.towers[sh.tw], P = M.pads[T.p], e = sc.enemies[sh.en].pos;
    const fx = P.x, fy = P.y - 36, ex = e.x, ey = e.y - 10;
    if (sh.k === "bolt") {
      const pts = [[fx, fy]]; const n = 5;
      for (let i = 1; i < n; i++) { const t = i / n; pts.push([fx + (ex - fx) * t + (i % 2 ? 5 : -5), fy + (ey - fy) * t + (i % 2 ? -3 : 4)]); }
      pts.push([ex, ey]);
      const d = "M" + pts.map((p) => p[0].toFixed(1) + " " + p[1].toFixed(1)).join("L");
      svg.append(s("path", { d, fill: "none", stroke: "#ffd43b", "stroke-width": 7, opacity: 0.5, filter: "url(#gl3)" }), s("path", { d, fill: "none", stroke: "#fffbe0", "stroke-width": 2.4, "stroke-linejoin": "round" }),
        s("path", { d: `M${ex - 8} ${ey}H${ex + 8}M${ex} ${ey - 8}V${ey + 8}M${ex - 5} ${ey - 5}L${ex + 5} ${ey + 5}`, stroke: "#fffbe0", "stroke-width": 1.6, "stroke-linecap": "round" }));
    } else if (sh.k === "frost") {
      const t = 0.62, sx = fx + (ex - fx) * t, sy = fy + (ey - fy) * t, a = (Math.atan2(ey - fy, ex - fx) * 180) / Math.PI;
      svg.append(s("path", { d: `M${fx} ${fy}L${sx} ${sy}`, stroke: "#8fe0ff", "stroke-width": 2, opacity: 0.45, "stroke-dasharray": "2 5" }),
        s("g", { transform: `translate(${sx} ${sy}) rotate(${a})` }, s("path", { d: "M-8 0 L0 -4 L9 0 L0 4Z", fill: "#dff8ff", stroke: "#2c7fae", "stroke-width": 1.4 })));
    } else {
      const t = 0.55, sx = fx + (ex - fx) * t, sy = fy + (ey - fy) * t - 34 * Math.sin(Math.PI * t);
      const cxp = (fx + ex) / 2, cyp = Math.min(fy, ey) - 52;
      svg.append(s("path", { d: `M${fx} ${fy}Q${cxp} ${cyp} ${ex} ${e.y + 1}`, fill: "none", stroke: "#ffb347", "stroke-width": 1.8, "stroke-dasharray": "3 6", opacity: 0.8 }),
        s("ellipse", { cx: ex, cy: e.y + 1, rx: 26, ry: 12, fill: "rgb(255 140 60 / 0.22)", stroke: "#ffb347", "stroke-width": 1.8, "stroke-dasharray": "5 4" }),
        s("circle", { cx: sx, cy: sy, r: 5.5, fill: "#2a2030", stroke: "#ff8a52", "stroke-width": 2 }), s("circle", { cx: sx - 1.5, cy: sy - 1.5, r: 1.6, fill: "#fff", opacity: 0.8 }));
    }
  });
  // finish effects
  if (sc.fin === "win") {
    const rb = rng(88);
    svg.append(s("circle", { cx: M.kx, cy: M.ky - 30, r: 70, fill: "#ffd23f", opacity: 0.2, filter: "url(#gl8)" }));
    for (let i = 0; i < 30; i++) { const a = rb() * Math.PI * 2, d = 30 + rb() * 80; svg.append(s("path", { d: starPath(M.kx + Math.cos(a) * d, M.ky - 34 + Math.sin(a) * d * 0.8, 3 + rb() * 4, 1.4), fill: ["#ffd23f", "#fff3a0", "#8e80ff", "#ffffff"][Math.floor(rb() * 4)], opacity: 0.9 })); }
  }
  svg.append(s("rect", { width: w, height: h, fill: "url(#vig)" }));
  if (sc.fin === "loss") {
    svg.append(s("rect", { width: w, height: h, fill: "rgb(30 4 12 / 0.45)" }), s("rect", { x: 0, y: 0, width: w, height: h, fill: "none", stroke: "rgb(255 59 92 / 0.45)", "stroke-width": 12 }));
    const sm = rng(5); for (let i = 0; i < 6; i++) svg.append(s("circle", { cx: M.kx - 16 + sm() * 36, cy: M.ky - 60 - i * 10, r: 5 + i * 1.8, fill: "#2a2430", opacity: 0.5 - i * 0.05 }));
  }
  svg.append(s("rect", { width: w, height: h, fill: "url(#footg)" }));
  svg.__M = M;
  return svg;
}
function starPath(cx, cy, ro, ri) {
  let d = "";
  for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 4, rr = i % 2 ? ri : ro; d += (i ? "L" : "M") + (cx + rr * Math.cos(a)).toFixed(1) + " " + (cy + rr * Math.sin(a)).toFixed(1); }
  return d + "Z";
}

/* ───────── scenes ───────── */
function wavesText(level, from, n) {
  return WAVES[level].slice(from, from + n).map((t, i) => ({ n: from + i + 1, mix: t.split(" ").map((q) => [q[0], +q.slice(1)]) }));
}
function scene(state, M0) {
  const lvKey = isLevel(state) ? state : "normal";
  const L = LV[lvKey];
  const sc = { lvKey, L, state, fin: state === "win" ? "win" : state === "loss" ? "loss" : "", wave: 0, coins: 150, hearts: 4, towers: [], sel: null, pick: null, enemies: [], shots: [], strip: [], score: 0, progress: 0.02, juice: [], early: false, hint: "" };
  const G = (r, f, t, hp = 1, extra = {}) => Object.assign({ r, f, t, hp }, extra);
  if (state === "start") {
    sc.strip = wavesText("normal", 0, 3); sc.hint = "Tap a pad, then pick a tower";
  } else if (state === "play-a") {
    sc.wave = 3; sc.coins = 140; sc.score = 41; sc.progress = 0.3;
    sc.towers = [{ p: 0, t: "bolt" }, { p: 1, t: "frost" }, { p: 2, t: "bolt" }, { p: 4, t: "mortar" }];
    sc.sel = { p: 3, t: "mortar" }; sc.pick = "mortar";
    sc.strip = wavesText("normal", 3, 3);
    sc.later = [["bolt", 0, 3, "a", 0.7], ["frost", 1, 0, "r", 0.5, true], ["mortar", 3, 6, "a", 0.9]];
    sc.extra = [[0.05, "r", 1], [0.12, "r", 0.9], [0.62, "a", 1], [0.7, "r", 1], [0.8, "r", 1]];
    sc.juice = [{ k: "coin", word: "+12" }];
  } else if (state === "play-b") {
    sc.wave = 6; sc.coins = 20; sc.hearts = 3; sc.score = 112; sc.progress = 0.72;
    sc.towers = [{ p: 0, t: "bolt" }, { p: 1, t: "frost" }, { p: 2, t: "bolt" }, { p: 3, t: "mortar" }, { p: 4, t: "mortar" }, { p: 5, t: "frost" }, { p: 6, t: "bolt" }];
    sc.strip = wavesText("normal", 6, 2); sc.early = true;
    sc.later = [["bolt", 6, 2, "a", 0.3], ["mortar", 4, 5, "a", 0.6], ["frost", 5, 0, "g", 0.4, true]];
    sc.extra = [[0.08, "g", 1], [0.2, "a", 1], [0.33, "g", 0.8], [0.5, "r", 1]];
    sc.juice = [{ k: "heart", word: "-1" }];
  } else if (state === "win") {
    sc.wave = 8; sc.coins = 40; sc.hearts = 3; sc.score = 169; sc.progress = 1;
    sc.towers = [{ p: 0, t: "bolt" }, { p: 1, t: "frost" }, { p: 2, t: "bolt" }, { p: 3, t: "mortar" }, { p: 4, t: "mortar" }, { p: 5, t: "frost" }, { p: 6, t: "bolt" }, { p: 7, t: "mortar" }];
  } else if (state === "loss") {
    sc.wave = 6; sc.coins = 12; sc.hearts = 0; sc.score = 69; sc.progress = 0.7;
    sc.towers = [{ p: 0, t: "bolt" }, { p: 1, t: "frost" }, { p: 2, t: "bolt" }, { p: 3, t: "mortar" }, { p: 4, t: "bolt" }];
    sc.extra = [[0.93, "a", 0.4], [0.9, "r", 0.6], [0.86, "a", 0.8], [0.82, "g", 1], [0.77, "a", 1], [0.7, "r", 1], [0.62, "a", 1]];
  } else {
    sc.wave = 2; sc.coins = 130; sc.score = 14; sc.progress = 0.08;
    const first = WAVES[lvKey][1].split(" ").map((q) => [q[0], +q.slice(1)]);
    sc.strip = wavesText(lvKey, 2, 3);
    sc.towers = [{ p: 0, t: "bolt" }, { p: 1, t: "frost" }];
    sc.mix = first;
  }
  return sc;
}
function placeEnemies(sc, M) {
  const roads = M.roads.length, tail = roads - 1;
  const out = [];
  if (sc.state === "play-a" || sc.state === "play-b") {
    sc.later.forEach(([k, ti, shift, t, hp, slow]) => {
      const pad = sc.towers[ti].p, pt = nearOn(M, pad, shift);
      out.push({ pt, t, hp, slow: !!slow, k, tw: ti });
    });
    sc.extra.forEach(([f, t, hp], i) => out.push({ r: 0, f, t, hp }));
    sc.enemies = out;
    sc.shots = [];
    sc.later.forEach(([k], i) => sc.shots.push({ k, tw: sc.later[i][1], en: i }));
    if (sc.state === "play-b") { // the armoured one at the door
      const door = M.roads[tail][M.roads[tail].length - 16];
      sc.enemies.push({ pt: door, t: "a", hp: 0.18 });
    }
  } else if (sc.state === "loss") {
    sc.extra.forEach(([f, t, hp]) => out.push({ r: tail, f, t, hp }));
    sc.enemies = out;
  } else if (sc.mix) {
    // the wave that has just walked in, split across the gates
    let i = 0;
    const lanes = sc.lvKey === "expert" || sc.lvKey === "hard" ? [0, 1] : [0];
    for (const [t, n] of sc.mix) for (let q = 0; q < Math.min(n, 3); q++, i++) {
      const lane = lanes[i % lanes.length];
      out.push({ r: lane, f: 0.04 + Math.floor(i / lanes.length) * 0.07 + (t === "f" ? 0.06 : 0), t, hp: 1 });
    }
    sc.enemies = out;
  }
}

/* ───────── controls ───────── */
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .pills.op .pill{padding:0 9px;gap:5px}
  .pips{display:inline-flex;gap:2px;align-items:center}
  .wstrip{position:absolute;z-index:4;left:12px;right:12px;top:48px;height:46px;display:flex;gap:6px}
  .wchip{flex:1 1 0;min-width:0;height:46px;border-radius:12px;background:rgb(4 6 12 / .68);border:1px solid rgb(255 255 255 / .14);display:flex;align-items:center;gap:4px;padding:0 5px}
  .wchip.next{border-color:rgb(142 128 255 / .8)}
  .wchip .wn{font-size:13px;font-weight:800;color:var(--jz-text-2);width:26px;flex:none;line-height:14px}
  .wchip .wn small{display:block;font-size:13px;font-weight:600;color:var(--jz-text-3)}
  .wchip .ei{display:flex;align-items:center;gap:0}
  .wchip .ei b{font-size:14px;font-weight:800;color:var(--jz-text);margin-left:-3px;margin-right:4px}
  .wchip.last{flex:0 0 auto;padding:0 12px;font-size:13px;font-weight:700;color:var(--jz-gold);border-color:rgb(226 192 122 / .6)}
  .foot{position:absolute;z-index:4;left:0;right:0;bottom:0;padding:10px 12px 16px;display:flex;gap:8px;align-items:stretch}
  .tb{flex:1 1 0;min-width:0;height:66px;border-radius:12px;background:rgb(4 6 12 / .72);border:1px solid rgb(255 255 255 / .16);box-shadow:0 3px 0 var(--jz-ledge-2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0}
  .tb.sel{border:2px solid var(--jz-cyan);background:rgb(34 52 110 / .85)}
  .tb.dim{opacity:.5}
  .tb .tn{font-size:13px;line-height:14px;font-weight:700;color:var(--jz-text)}
  .tb .tc{display:flex;align-items:center;gap:3px;font-size:14px;line-height:16px;font-weight:800;color:var(--jz-gold)}
  .tb.dim .tc{color:var(--jz-loss)}
  .send{flex:1.5 1 0;min-width:0;height:66px;flex-direction:column;gap:0;padding:0 6px;font-size:16px;line-height:19px;font-weight:800}
  .send small{font-size:13px;line-height:15px;font-weight:700;opacity:.8}
  .send.off{opacity:.45}
  `;
  document.head.append(css);
})();
function coinSvg(sz) {
  return s("svg", { width: sz, height: sz, viewBox: "0 0 12 12" }, s("circle", { cx: 6, cy: 6, r: 5.4, fill: "#e2c07a", stroke: "#a8843e", "stroke-width": 1 }), s("circle", { cx: 6, cy: 6, r: 3, fill: "none", stroke: "#fbedc4", "stroke-width": 1 }));
}
function heartSvg(on) {
  return s("svg", { width: 15, height: 14, viewBox: "0 0 10 9" }, s("path", { d: "M5 9 L1.1 5.1 A2.45 2.45 0 0 1 5 1.9 A2.45 2.45 0 0 1 8.9 5.1Z", fill: on ? "#ff5a6e" : "rgb(255 255 255 / 0.2)" }));
}

page({
  kind: "arcade",
  grp: "strategy",
  render(state) {
    const sc = scene(state);
    const L = sc.L, fin = !!sc.fin;
    const holder = {};
    const p = {
      name: "Outpost",
      sub: "Strategy, practice, " + LV_TAG[sc.lvKey],
      score: sc.score,
      progress: sc.progress,
      pills: [["Wave", `${sc.wave}/${L.waves}`, sc.fin === "win" ? "good" : "acc"], ["Coins", String(sc.coins), "gold"], ["Hearts", null]],
      world: (w, hgt) => {
        const M0 = buildMap(w, hgt, sc.lvKey, sc.fin);
        placeEnemies(sc, M0);
        return worldSvg(w, hgt, sc);
      },
      overlay(world, w, hgt) {
        const pills = world.querySelector(".pills");
        pills.classList.add("op");
        pills.children[2].append(h("span", { class: "pips" }, [0, 1, 2, 3].map((i) => heartSvg(i < sc.hearts))));
        if (fin) return;
        // wave strip
        const strip = h("div", { class: "wstrip" });
        sc.strip.forEach((wv, i) => {
          strip.append(h("div", { class: "wchip" + (i === 0 ? " next" : "") },
            h("div", { class: "wn" }, "W" + wv.n),
            ...wv.mix.map(([t, n]) => h("span", { class: "ei" }, icon(t, 24), h("b", {}, String(n))))));
        });
        if (sc.strip.length < 3) strip.append(h("div", { class: "wchip last" }, "Final wave"));
        world.append(strip);
        // the foot: the tower picker and Send early
        const foot = h("div", { class: "foot" });
        for (const k of ["bolt", "frost", "mortar"]) {
          const T = TW[k];
          foot.append(h("div", { class: "tb" + (sc.pick === k ? " sel" : "") + (sc.coins < T.cost ? " dim" : "") }, towerIcon(k, 30), h("span", { class: "tn" }, T.name), h("span", { class: "tc" }, coinSvg(12), String(T.cost))));
        }
        foot.append(h("div", { class: "btn gold send" + (sc.state === "start" ? " off" : "") }, "Send early", h("small", {}, sc.state === "start" ? "no wave yet" : "+20 coins")));
        world.append(foot);
        // hints and juice, over the map
        const M = world.querySelector("svg.art").__M;
        if (sc.hint) world.append(h("div", { class: "ctl-hint", style: { position: "absolute", left: 0, right: 0, bottom: "104px", zIndex: 4 } }, sc.hint));
        if (sc.state === "play-a") {
          const e = sc.enemies[0].pos;
          world.append(h("div", { class: "juice", style: { left: e.x + 4 + "px", top: e.y - 36 + "px", color: "#e2c07a", fontSize: "15px" } }, "+12"));
          const P = M.pads[3];
          world.append(h("div", { class: "ctl-hint", style: { position: "absolute", left: 0, right: 0, bottom: "104px", zIndex: 4 } }, "Mortar range: it covers the bend"));
        }
        if (sc.state === "play-b") world.append(h("div", { class: "juice", style: { left: M.kx + "px", top: M.ky - 112 * Math.max(0.9, M.kScale) * 0.8 - 18 + "px", color: "#ff5a6e", fontSize: "17px" } }, "-1"));
      },
    };
    if (sc.fin === "win") p.run = { win: true, title: "Outpost held", sub: "8 of 8 waves, one heart lost", score: "+169", stats: [["8/8", "Waves"], ["3/4", "Hearts"], ["40", "Coins left"], ["3", "Sent early"]] };
    if (sc.fin === "loss") p.run = { win: false, title: "Outpost fell", sub: "wave 6 of 8, all four hearts lost", score: "+69", stats: [["5/8", "Waves held"], ["0/4", "Hearts"], ["12", "Coins left"], ["1", "Sent early"]] };
    return p;
  },
});
