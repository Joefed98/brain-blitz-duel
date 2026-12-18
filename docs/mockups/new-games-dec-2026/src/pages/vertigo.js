// title: Vertigo (mockup)
// captions: {"start":"On the launch pad, the ghost beside you, ramps ahead.","play-a":"Rolling on: steer across for a gem, the ghost 0.8 s ahead.","play-b":"Mid-hop over a gap while a platform slides under the landing.","win":"Far platform reached, ghost beaten by 0.6 s: run card 198.","loss":"Time’s up at checkpoint 3 of 5: ball stalled at the lip, 82.","easy":"Easy: 4 checkpoints, wide ramps, plain gaps.","normal":"Normal: 5 checkpoints, medium ramps, sliding platforms.","hard":"Hard: 6 checkpoints, narrow ramps, a hammer and a tilting ramp.","expert":"Expert: 7 checkpoints, rails with gaps, boost strips, a tighter ghost."}
// Vertigo (Action). A chase view over the ball's shoulder, in one-point perspective: ramps hung high over a city and a sea of
// cloud at sunset. The ball runs forward by itself; the thumb steers across and hops. Everything is projected from one small
// camera model so the course reads as depth: y = horizon + (H - height) / z, x = centre + (X - camera) / z.
const LV = {
  easy: { n: 4, hw: 1.3, gap: [0.55, 0.72], slide: 0, hammer: 0, tilt: 0, rails: false, strips: 1, par: "0:41", seed: 5, dBall: 3.4, bx: -0.2 },
  normal: { n: 5, hw: 1.0, gap: [0.6, 0.82], slide: 1, hammer: 0, tilt: 0, rails: false, strips: 2, par: "0:38", seed: 9, dBall: 3.2, bx: 0.15 },
  hard: { n: 6, hw: 0.8, gap: [0.65, 0.88], slide: 1, hammer: 1, tilt: 1, rails: false, strips: 2, par: "0:36", seed: 14, dBall: 3.0, bx: -0.1 },
  expert: { n: 7, hw: 0.7, gap: [0.8, 1.05], slide: 1, hammer: 1, tilt: 1, rails: true, strips: 3, par: "0:33", seed: 21, dBall: 3.0, bx: 0.1 },
};
const SURF_N = [44, 64, 132], SURF_F = [88, 82, 160], FOG = [255, 165, 135];
const rgb = (c) => `rgb(${c[0] | 0} ${c[1] | 0} ${c[2] | 0})`;
const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1));
const f2 = (n) => Math.round(n * 100) / 100;
const pts = (a) => a.map((p) => f2(p[0]) + "," + f2(p[1])).join(" ");
const poly = (a, at) => s("polygon", { points: pts(a), ...at });
const fogT = (z) => clamp((z - 4.5) / 22, 0, 0.82);
const surfCol = (z) => mixc(mixc(SURF_N, SURF_F, (z - 2) / 9), FOG, fogT(z));
const lgrad = (id, x1, y1, x2, y2, stops, units) => s("linearGradient", { id, x1, y1, x2, y2, gradientUnits: units || "objectBoundingBox" }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const rgrad = (id, cx, cy, r, stops, fx, fy) => s("radialGradient", { id, cx, cy, r, fx: fx ?? cx, fy: fy ?? cy }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const blurF = (id, sd) => s("filter", { id, x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: sd }));

/* ───────── the course: ramps in course distance d (0 = the start line) ───────── */
function buildCourse(L) {
  const R = rng(L.seed);
  const segs = [{ kind: "start", d1: -5, d2: 1.4, cx0: 0, cx1: 0, hw: L.hw * 1.7, e1: 0, e2: 0, tilt: 0, strips: [], gems: [] }];
  let d = 1.4, e = 0, cx = 0;
  const nR = L.n * 3;
  for (let i = 0; i < nR; i++) {
    const gap = L.gap[0] + R() * (L.gap[1] - L.gap[0]);
    const len = 2.5 + R() * 0.9;
    const cx0 = clamp(cx + (R() - 0.5) * 0.5 * L.hw, -0.5 * L.hw, 0.5 * L.hw);
    const cx1 = clamp(cx0 + (R() - 0.5) * 0.7 * L.hw, -0.55 * L.hw, 0.55 * L.hw);
    const e1 = e + (R() - 0.3) * 0.12, e2 = e1 + (R() - 0.35) * 0.3;
    const sg = { kind: "ramp", i, d1: d + gap, d2: d + gap + len, cx0, cx1, hw: L.hw, e1, e2, tilt: 0, strips: [], gems: [], gapD1: d };
    if (i > 0 && i % 3 === 0) sg.gate = true;
    if (L.slide && i % 2 === 1) sg.slide = { off: (R() - 0.5) * 1.1 * L.hw, ph: R() };
    if (L.hammer && i % 3 === 1) sg.hammer = { a: (R() - 0.5) * 1.5, at: 0.55 };
    if (L.tilt && i % 3 === 0 && i > 0) sg.tilt = i % 2 ? 0.16 : -0.16;
    if (L.tilt && i === 0) sg.tilt = 0.15;
    if (L.rails) { sg.rails = true; if (i % 2 === 1) sg.railGap = [0.35, 0.7, 1]; }
    if (i % (4 - Math.min(L.strips, 3) + 1) === 0 || i % 4 === 2) sg.strips.push(i % 2 ? -1 : 1);
    if (L.strips >= 3 && i % 3 === 1) sg.strips = [-1, 1];
    // gems: the safe middle, and one risky edge gem beside a speed strip
    const ng = 2 + (R() < 0.4 ? 1 : 0);
    for (let k = 0; k < ng; k++) sg.gems.push({ t: 0.2 + 0.28 * k + R() * 0.1, x: (R() - 0.5) * L.hw * 0.9, edge: false });
    if (sg.strips.length) sg.gems.push({ t: 0.5 + R() * 0.2, x: sg.strips[0] * L.hw * 0.78, edge: true });
    segs.push(sg);
    d = sg.d2; e = e2; cx = cx1;
  }
  segs.push({ kind: "finish", d1: d + 0.9, d2: d + 8, cx0: 0, cx1: 0, hw: 2.1, e1: e, e2: e, tilt: 0, strips: [], gems: [], gapD1: d });
  return { segs, end: d + 0.9 };
}
const segAt = (C, d) => {
  let best = C.segs[0];
  for (const sg of C.segs) if (sg.d1 <= d) best = sg;
  return best;
};
const segT = (sg, d) => clamp((d - sg.d1) / (sg.d2 - sg.d1), 0, 1);
const cxAt = (sg, d) => lerp(sg.cx0, sg.cx1, segT(sg, d));
const eAt = (sg, d) => lerp(sg.e1, sg.e2, segT(sg, d));

/* ───────── the world behind the course: sunset sky, cloud sea, city lights far below, distant pylons ───────── */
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
    blurF("vz-b3", 3), blurF("vz-b6", 6), blurF("vz-b12", 12), blurF("vz-b1", 1.2),
  );
  svg.append(s("rect", { x: 0, y: 0, width: w, height: hy + 1, fill: "url(#vz-sky)" }), s("rect", { x: 0, y: hy, width: w, height: h - hy, fill: "url(#vz-deep)" }));
  // stars and cirrus high up
  const st = s("g", { opacity: 0.7 });
  for (let i = 0; i < 46; i++) st.append(s("circle", { cx: R() * w, cy: R() * hy * 0.55, r: 0.5 + R() * 0.9, fill: "#fff", opacity: 0.25 + R() * 0.6 }));
  svg.append(st);
  const cir = s("g", { filter: "url(#vz-b6)", opacity: 0.55 });
  for (let i = 0; i < 7; i++) cir.append(s("ellipse", { cx: R() * w, cy: hy * (0.35 + R() * 0.5), rx: 60 + R() * 110, ry: 3 + R() * 5, fill: i % 2 ? "#ffb0a0" : "#d68ac8" }));
  svg.append(cir);
  // the sun, low, half hidden by the haze
  const sx = vx + w * 0.22, sy = hy - 6;
  svg.append(s("circle", { cx: sx, cy: sy, r: w * 0.62, fill: "url(#vz-sun)", opacity: 0.55 }), s("circle", { cx: sx, cy: sy, r: w * 0.11, fill: "#fff3cf" }), s("ellipse", { cx: sx, cy: hy, rx: w * 0.5, ry: 4, fill: "#fff0cc", opacity: 0.45, filter: "url(#vz-b3)" }));
  // city lights far below: a perspective grid, dots thicker toward the horizon
  const city = s("g");
  const k = 3.1, zc0 = 3.1;
  const road = s("g", { stroke: "#ffcf86", "stroke-width": 1, opacity: 0.2, fill: "none" });
  for (let X = -14; X <= 14; X += 1.5) road.append(s("line", { x1: vx + (X * Wpx) / 150, y1: hy + (H * k) / 150, x2: vx + (X * Wpx) / zc0, y2: hy + (H * k) / zc0 }));
  for (let r = 0; r < 18; r++) { const zc = zc0 * Math.pow(1.19, r); const y = hy + (H * k) / zc; road.append(s("line", { x1: 0, x2: w, y1: y, y2: y, "stroke-width": 0.7 })); }
  city.append(road);
  const cols = ["#ffd88a", "#fff4d0", "#7fe6ff", "#ff8fc8"];
  for (let r = 0; r < 34; r++) {
    const zc = zc0 * Math.pow(1.115, r);
    const y = hy + (H * k) / zc;
    if (y > h + 6) continue;
    const dens = 0.34 * (1 + r * 0.02), rad = clamp((2.6 / zc) * 8, 0.45, 2.2);
    const bucket = cols.map(() => []);
    for (let X = -16; X <= 16; X += dens) {
      const px = vx + ((X + (R() - 0.5) * dens) * Wpx) / zc;
      if (px < -4 || px > w + 4 || R() < 0.32) continue;
      bucket[R() < 0.62 ? 0 : R() < 0.5 ? 1 : R() < 0.6 ? 2 : 3].push(`M${f2(px)} ${f2(y + (R() - 0.5) * 2)}l0 0`);
    }
    cols.forEach((c, i) => bucket[i].length && city.append(s("path", { d: bucket[i].join(""), stroke: c, "stroke-width": rad * 2, "stroke-linecap": "round", opacity: clamp(0.95 - r * 0.012, 0.4, 0.95) })));
  }
  svg.append(city);
  // cloud sea: layers, warm and thin at the horizon, cool and big down the screen, blurred by distance
  const cloudRow = (yf, nCl, wd, grad, op, bl) => {
    const g = s("g", { filter: `url(#vz-b${bl})`, opacity: op });
    for (let i = 0; i < nCl; i++) {
      const cx = ((i + 0.3 + R() * 0.4) / nCl) * (w + wd * 0.6) - wd * 0.3, y = hy + H * yf + (R() - 0.5) * H * 0.03;
      const m = 5;
      for (let j = 0; j < m; j++) {
        const rx = wd * (0.16 + R() * 0.12), ry = rx * (0.28 + R() * 0.2);
        g.append(s("ellipse", { cx: cx + (j - (m - 1) / 2) * wd * 0.17, cy: y - ry * (0.5 + 0.4 * (1 - Math.abs(j - 2) / 2)), rx, ry, fill: `url(#${grad})` }));
      }
    }
    svg.append(g);
  };
  cloudRow(0.012, 9, 150, "vz-cw", 0.95, 3);
  cloudRow(0.05, 7, 200, "vz-cw", 0.8, 3);
  cloudRow(0.13, 5, 260, "vz-cm", 0.62, 6);
  cloudRow(0.27, 4, 340, "vz-cm", 0.5, 6);
  cloudRow(0.5, 3, 440, "vz-cc", 0.5, 12);
  cloudRow(0.85, 3, 520, "vz-cc", 0.7, 12);
  // haze on the horizon
  svg.append(s("rect", { x: 0, y: hy - 30, width: w, height: 54, fill: "url(#vz-haze)" }));
  defs.append(lgrad("vz-haze", 0, 0, 0, 1, [[0, "#ff9a78", 0], [0.55, "#ffb38a", 0.55], [1, "#ff9a8a", 0]]));
}
// two far pylons with cables to the course: the reason the ramps are hanging
function pylons(svg, K, Pj) {
  const g = s("g");
  const tower = (X, z, base, top) => {
    const f = fogT(z + 2), col = rgb(mixc([22, 20, 64], FOG, f * 0.7)), rim = rgb(mixc([255, 170, 140], FOG, 0.2));
    const a = Pj(X, base, z), b = Pj(X, top, z), wb = (0.4 * K.Wpx) / z, wt = (0.2 * K.Wpx) / z, lw = Math.max(2.4, (0.13 * K.Wpx) / z);
    for (const sd of [-1, 1]) {
      g.append(s("line", { x1: a[0] + sd * wb, y1: a[1], x2: b[0] + sd * wt, y2: b[1], stroke: col, "stroke-width": lw }));
      g.append(s("line", { x1: a[0] + sd * wb + lw * 0.35, y1: a[1], x2: b[0] + sd * wt + lw * 0.35, y2: b[1], stroke: rim, "stroke-width": 1, opacity: 0.5 }));
    }
    for (let i = 1; i < 9; i++) {
      const t = i / 9, p = Pj(X, lerp(base, top, t), z), ww = lerp(wb, wt, t);
      g.append(s("line", { x1: p[0] - ww, x2: p[0] + ww, y1: p[1], y2: p[1], stroke: col, "stroke-width": lw * 0.55 }));
      if (i < 8) { const q = Pj(X, lerp(base, top, (i + 1) / 9), z), w2 = lerp(wb, wt, (i + 1) / 9); g.append(s("line", { x1: p[0] - ww, y1: p[1], x2: q[0] + w2, y2: q[1], stroke: col, "stroke-width": lw * 0.4, opacity: 0.8 })); }
    }
    g.append(s("line", { x1: b[0] - wt * 1.5, y1: b[1], x2: b[0] + wt * 1.5, y2: b[1], stroke: col, "stroke-width": lw }));
    g.append(s("circle", { cx: b[0], cy: b[1] - 3, r: 8, fill: "#ff3b5c", opacity: 0.45, filter: "url(#vz-b3)" }), s("circle", { cx: b[0], cy: b[1] - 3, r: 2.4, fill: "#ff7b8e" }));
    return b;
  };
  const tl = tower(-3.3, 7.5, -11, 3.7), tr = tower(3.6, 12, -11, 3.9);
  const cab = (b, X, e, z) => { const p = Pj(X, e, z); g.append(s("path", { d: `M${f2(b[0])} ${f2(b[1])}Q${f2((b[0] + p[0]) / 2)} ${f2((b[1] + p[1]) / 2 + 10)} ${f2(p[0])} ${f2(p[1])}`, stroke: "#d9c7ff", "stroke-width": 1, fill: "none", opacity: 0.42 })); };
  cab(tl, -1.05 * K.hw, 0.1, 3.4); cab(tl, -1.05 * K.hw, 0.1, 5.4); cab(tr, 1.05 * K.hw, 0.1, 6); cab(tr, 1.05 * K.hw, 0.1, 9);
  svg.append(g);
}

/* ───────── the ball and its ghost ───────── */
function ball(svg, defs, id, x, y, r, o = {}) {
  const ghost = o.ghost;
  defs.append(
    rgrad(id + "-b", 0.36, 0.3, 0.8, ghost ? [[0, "#e4fbff"], [0.5, "#6ee3ff"], [1, "#1a7fa8"]] : [[0, "#fff8de"], [0.3, "#f3d68e"], [0.68, "#c0903e"], [1, "#6b4612"]]),
    lgrad(id + "-r", 0, 0, 0, 1, [[0, "#2c2570", 0], [0.5, "#4a3a96", 0.55], [1, "#1a1550", 0.8]]),
    s("clipPath", { id: id + "-c" }, s("circle", { cx: x, cy: y, r })),
  );
  const g = s("g", { opacity: ghost ? 0.62 : 1 });
  g.append(s("circle", { cx: x, cy: y, r, fill: `url(#${id}-b)` }));
  const inner = s("g", { "clip-path": `url(#${id}-c)` });
  if (!ghost) {
    inner.append(
      s("ellipse", { cx: x, cy: y + r * 0.55, rx: r * 1.1, ry: r * 0.75, fill: `url(#${id}-r)` }),
      s("path", { d: `M${f2(x - r)} ${f2(y + r * 0.08)}Q${f2(x)} ${f2(y - r * 0.12)} ${f2(x + r)} ${f2(y + r * 0.08)}`, stroke: "#ffe9c4", "stroke-width": Math.max(0.8, r * 0.07), fill: "none", opacity: 0.55 }),
      s("path", { d: `M${f2(x - r * 0.95)} ${f2(y - r * 0.35)}Q${f2(x)} ${f2(y + r * 0.45)} ${f2(x + r * 0.95)} ${f2(y - r * 0.35)}`, stroke: "#8a5a14", "stroke-width": r * 0.13, fill: "none", opacity: 0.4 }),
      s("path", { d: `M${f2(x + r * 0.6)} ${f2(y - r * 0.7)}A${f2(r)} ${f2(r)} 0 0 1 ${f2(x + r * 0.7)} ${f2(y + r * 0.7)}`, stroke: "#ffb878", "stroke-width": r * 0.14, fill: "none", opacity: 0.6 }),
    );
  }
  g.append(inner);
  g.append(s("ellipse", { cx: x - r * 0.36, cy: y - r * 0.42, rx: r * 0.24, ry: r * 0.14, fill: "#fff", opacity: ghost ? 0.7 : 0.92, transform: `rotate(-35 ${f2(x - r * 0.36)} ${f2(y - r * 0.42)})` }));
  if (ghost) g.append(s("circle", { cx: x, cy: y, r: r - 0.5, fill: "none", stroke: "#bdf4ff", "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  svg.append(g);
}

/* ───────── course pieces ───────── */
function drawSeg(g, defs, K, sg) {
  const { Pj, zOf, dBall, zb } = K;
  const dn = Math.max(sg.d1, dBall - zb + 0.82);
  if (sg.d2 <= dn + 0.02) return;
  const zn = zOf(dn), zf = zOf(sg.d2);
  if (zn > 60) return;
  const hw = sg.hw, tl = sg.tilt * hw, id = "vs" + Math.round(sg.d1 * 100 + 500);
  const cn = cxAt(sg, dn), cf = cxAt(sg, sg.d2), en = eAt(sg, dn), ef = eAt(sg, sg.d2);
  const NL = Pj(cn - hw, en + tl, zn), NR = Pj(cn + hw, en - tl, zn), FL = Pj(cf - hw, ef + tl, zf), FR = Pj(cf + hw, ef - tl, zf);
  const kind = sg.kind;
  const nearC = kind === "start" ? [70, 84, 150] : kind === "finish" ? [96, 92, 176] : surfCol(zn);
  const farC = kind === "start" ? [92, 96, 164] : kind === "finish" ? [136, 112, 186] : surfCol(zf);
  const nc = kind === "ramp" ? nearC : mixc(nearC, FOG, fogT(zn)), fc = kind === "ramp" ? farC : mixc(farC, FOG, fogT(zf));
  defs.append(lgrad(id, 0, NL[1], 0, FL[1], [[0, rgb(nc)], [1, rgb(fc)]], "userSpaceOnUse"));
  const grp = s("g");
  const fogF = fogT((zn + zf) / 2);
  // the slab's front face and hanging struts (only when its near end is in view)
  if (dn === sg.d1) {
    const th = kind === "ramp" ? 0.2 : 0.34;
    const bl = Pj(cn - hw, en + tl - th, zn), br = Pj(cn + hw, en - tl - th, zn);
    defs.append(lgrad(id + "f", 0, NL[1], 0, bl[1], [[0, rgb(mixc([26, 34, 84], FOG, fogT(zn)))], [1, rgb(mixc([8, 12, 38], FOG, fogT(zn) * 0.8))]], "userSpaceOnUse"));
    grp.append(poly([NL, NR, br, bl], { fill: `url(#${id}f)` }));
    for (const p of [bl, br]) grp.append(s("line", { x1: p[0], x2: p[0], y1: p[1], y2: p[1] + 160 * (1 / zn), stroke: "#0a0f2e", "stroke-width": Math.max(0.8, (0.05 * K.Wpx) / zn), opacity: 0.5 * (1 - fogF) }));
  }
  grp.append(poly([NL, NR, FR, FL], { fill: `url(#${id})` }));
  // the lit lips on the two edges
  const lipW = 0.085;
  const lip = (side) => poly([Pj(cn + side * hw, en - side * tl, zn), Pj(cn + side * (hw - lipW * hw), en - side * tl, zn), Pj(cf + side * (hw - lipW * hw), ef - side * tl, zf), Pj(cf + side * hw, ef - side * tl, zf)], { fill: kind === "ramp" ? "#bcd6ff" : "#ffe7b8", opacity: (kind === "ramp" ? 0.5 : 0.6) * (1 - fogF * 0.8) });
  grp.append(lip(-1), lip(1));
  if (kind === "ramp") {
    defs.append(lgrad(id + "h", NL[0] - 1, 0, NR[0] + 1, 0, [[0, "#0a1240", 0.34], [0.3, "#0a1240", 0], [0.72, "#ffb48c", 0], [1, "#ffb48c", 0.3]], "userSpaceOnUse"));
    grp.append(poly([NL, NR, FR, FL], { fill: `url(#${id}h)` }));
    for (let d = Math.ceil(dn / 0.5) * 0.5; d < sg.d2; d += 0.5) {
      if (d <= dn) continue;
      const z = zOf(d), c = cxAt(sg, d), e = eAt(sg, d);
      for (const side of [-1, 1]) { const q = Pj(c + side * hw * 0.955, e - side * tl * 0.955, z); grp.append(s("circle", { cx: q[0], cy: q[1], r: Math.max(0.9, (0.04 * K.Wpx) / z), fill: "#9ef0ff", opacity: 0.85 * (1 - fogF) })); }
    }
  }
  // planks across and a faint centre line
  const step = kind === "ramp" ? 0.5 : 0.7;
  for (let d = Math.ceil(dn / step) * step; d < sg.d2; d += step) {
    if (d <= dn + 0.01) continue;
    const z = zOf(d), c = cxAt(sg, d), e = eAt(sg, d);
    const a = Pj(c - hw, e + tl, z), b = Pj(c + hw, e - tl, z);
    grp.append(s("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#060a26", "stroke-width": Math.max(0.6, (0.035 * K.Wpx) / z), opacity: 0.4 * (1 - fogF) }));
    if (kind === "ramp") { const m = Pj(c, e, z), m2 = Pj(c, e, zOf(d + 0.22)); grp.append(s("line", { x1: m[0], y1: m[1], x2: m2[0], y2: m2[1], stroke: "#cfe0ff", "stroke-width": Math.max(0.6, (0.035 * K.Wpx) / z), opacity: 0.2 * (1 - fogF) })); }
  }
  // speed strips: bright amber chevrons along an edge, a bold line pays
  for (const side of sg.strips) {
    const xa = 0.7, xb = 0.94;
    const sp = (d, off) => { const z = zOf(d), c = cxAt(sg, d), e = eAt(sg, d); return Pj(c + side * hw * off, e - side * tl * off, z); };
    grp.append(poly([sp(dn, xa), sp(dn, xb), sp(sg.d2, xb), sp(sg.d2, xa)], { fill: "#ffb547", opacity: 0.3 * (1 - fogF) }));
    for (let d = Math.ceil(dn / 0.42) * 0.42; d < sg.d2 - 0.3; d += 0.42) {
      if (d <= dn) continue;
      const z = zOf(d);
      grp.append(s("polyline", { points: pts([sp(d + 0.26, xa), sp(d, (xa + xb) / 2), sp(d + 0.26, xb)]), stroke: "#ffd27a", "stroke-width": Math.max(1, (0.05 * K.Wpx) / z), fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.95 * (1 - fogF) }));
    }
  }
  // rails (Expert): low glass walls with gaps
  if (sg.rails) {
    const parts = sg.railGap ? [[sg.d1, lerp(sg.d1, sg.d2, sg.railGap[0])], [lerp(sg.d1, sg.d2, sg.railGap[1]), sg.d2]] : [[sg.d1, sg.d2]];
    for (const side of [-1, 1]) for (const [a0, a1] of parts) {
      const a = Math.max(a0, dn), b = a1;
      if (b <= a + 0.02) continue;
      const q = (d, lift) => { const z = zOf(d), c = cxAt(sg, d), e = eAt(sg, d); return Pj(c + side * hw, e - side * tl + lift, z); };
      grp.append(poly([q(a, 0), q(b, 0), q(b, 0.42), q(a, 0.42)], { fill: "#7fe3ff", opacity: 0.26 * (1 - fogF) }), s("line", { x1: q(a, 0.42)[0], y1: q(a, 0.42)[1], x2: q(b, 0.42)[0], y2: q(b, 0.42)[1], stroke: "#d6f8ff", "stroke-width": Math.max(1, (0.05 * K.Wpx) / zOf(a)), opacity: 0.9 * (1 - fogF) }));
    }
  }
  g.append(grp);
}
function gate(g, K, sg, passed) {
  const { Pj, zOf } = K;
  const d = sg.d1 + 0.05, z = zOf(d);
  if (z < 0.9 || z > 40) return;
  const c = cxAt(sg, d), e = eAt(sg, d), hw = sg.hw + 0.14;
  const f = 1 - fogT(z) * 0.9;
  const col = passed ? "#5dff9a" : "#ffe7a0";
  // checker line across the ramp
  const nC = 10;
  for (let k = 0; k < nC; k++) {
    const x0 = c - sg.hw + (2 * sg.hw * k) / nC, x1 = c - sg.hw + (2 * sg.hw * (k + 1)) / nC;
    g.append(poly([Pj(x0, e, zOf(d - 0.05)), Pj(x1, e, zOf(d - 0.05)), Pj(x1, e, zOf(d + 0.13)), Pj(x0, e, zOf(d + 0.13))], { fill: k % 2 ? "#17204a" : "#fff0c4", opacity: 0.85 * f }));
  }
  const L1 = Pj(c - hw, e, z), L2 = Pj(c - hw, e + 1.25, z), R1 = Pj(c + hw, e, z), R2 = Pj(c + hw, e + 1.25, z);
  const pw = Math.max(1.6, (0.1 * K.Wpx) / z);
  g.append(s("line", { x1: L1[0], y1: L1[1], x2: L2[0], y2: L2[1], stroke: "#cdbfff", "stroke-width": pw, "stroke-linecap": "round", opacity: f }), s("line", { x1: R1[0], y1: R1[1], x2: R2[0], y2: R2[1], stroke: "#cdbfff", "stroke-width": pw, "stroke-linecap": "round", opacity: f }));
  // banner and the row of lamps on the beam
  const b2 = Pj(c - hw, e + 0.92, z), b3 = Pj(c + hw, e + 0.92, z);
  g.append(poly([L2, R2, b3, b2], { fill: passed ? "#1f8f56" : "#3a2f8a", opacity: 0.92 * f }), s("line", { x1: L2[0], y1: L2[1], x2: R2[0], y2: R2[1], stroke: "#efe6ff", "stroke-width": pw * 1.3, opacity: f }));
  for (let k = 0; k < 7; k++) {
    const t = (k + 0.5) / 7, x = lerp(L2[0], R2[0], t), y = lerp(L2[1], R2[1], t) + pw * 1.1;
    g.append(s("circle", { cx: x, cy: y, r: Math.max(2.4, (0.1 * K.Wpx) / z * 1.4), fill: col, opacity: 0.35 * f, filter: "url(#vz-b3)" }), s("circle", { cx: x, cy: y, r: Math.max(1.1, (0.075 * K.Wpx) / z), fill: col, opacity: f }));
  }
}
function gem(g, K, d, X, e, o = {}) {
  const { Pj, zOf } = K;
  const z = zOf(d);
  if (z < 0.95 || z > 30) return;
  const base = Pj(X, e, z), top = Pj(X, e + 0.5, z);
  const r = (0.17 * K.Wpx) / z, rh = r * 1.3, f = 1 - fogT(z) * 0.7;
  const cx = top[0], cy = top[1];
  g.append(s("ellipse", { cx: base[0], cy: base[1], rx: r * 0.85, ry: r * 0.25, fill: "#02030c", opacity: 0.4 * f }), s("circle", { cx, cy, r: r * 2.1, fill: "#37e8ff", opacity: 0.22 * f, filter: "url(#vz-b3)" }));
  const T = [cx, cy - rh], Rg = [cx + r, cy - rh * 0.1], B = [cx, cy + rh], Lf = [cx - r, cy - rh * 0.1], mid = [cx, cy - rh * 0.1];
  g.append(
    poly([T, Rg, mid], { fill: "#aef6ff", opacity: f }), poly([T, mid, Lf], { fill: "#5fe4ff", opacity: f }),
    poly([Rg, B, mid], { fill: "#1aa9d6", opacity: f }), poly([Lf, mid, B], { fill: "#1fcdee", opacity: f }),
    s("polygon", { points: pts([T, Rg, B, Lf]), fill: "none", stroke: "#e6fcff", "stroke-width": Math.max(0.7, r * 0.1), "stroke-linejoin": "round", opacity: 0.85 * f }),
    s("circle", { cx: cx - r * 0.3, cy: cy - rh * 0.55, r: Math.max(0.8, r * 0.14), fill: "#fff", opacity: f }),
  );
}
function hammer(g, K, sg) {
  const { Pj, zOf } = K;
  const d = lerp(sg.d1, sg.d2, sg.hammer.at), z = zOf(d);
  if (z < 1.2 || z > 30) return;
  const c = cxAt(sg, d), e = eAt(sg, d), hw = sg.hw + 0.3, top = 2.35, f = 1 - fogT(z) * 0.85;
  const pw = Math.max(2, (0.16 * K.Wpx) / z);
  const L1 = Pj(c - hw, e, z), L2 = Pj(c - hw, e + top, z), R1 = Pj(c + hw, e, z), R2 = Pj(c + hw, e + top, z);
  g.append(s("line", { x1: L1[0], y1: L1[1], x2: L2[0], y2: L2[1], stroke: "#2a335e", "stroke-width": pw, opacity: f }), s("line", { x1: R1[0], y1: R1[1], x2: R2[0], y2: R2[1], stroke: "#2a335e", "stroke-width": pw, opacity: f }), s("line", { x1: L2[0], y1: L2[1], x2: R2[0], y2: R2[1], stroke: "#3a4580", "stroke-width": pw * 1.1, opacity: f }));
  const piv = Pj(c, e + top, z), arm = 1.85, a = sg.hammer.a;
  const headAt = (an) => Pj(c + arm * Math.sin(an), e + top - arm * Math.cos(an), z);
  const arc = []; for (let k = -6; k <= 6; k++) arc.push(headAt((k / 6) * 0.95));
  g.append(s("polyline", { points: pts(arc), stroke: "#ff5a6e", "stroke-width": Math.max(1, (0.05 * K.Wpx) / z), fill: "none", "stroke-dasharray": "5 4", opacity: 0.55 * f }));
  const sh = Pj(c + arm * Math.sin(a), e, z);
  g.append(s("ellipse", { cx: sh[0], cy: sh[1], rx: (0.5 * K.Wpx) / z, ry: (0.12 * K.Wpx) / z, fill: "#02030c", opacity: 0.4 * f }));
  const hd = headAt(a), ww = (0.78 * K.Wpx) / z, hh = (0.6 * K.Wpx) / z;
  const rot = (a * 180) / Math.PI;
  g.append(s("line", { x1: piv[0], y1: piv[1], x2: hd[0], y2: hd[1], stroke: "#8e9bd6", "stroke-width": Math.max(1.6, (0.1 * K.Wpx) / z), "stroke-linecap": "round", opacity: f }));
  const hg = s("g", { transform: `rotate(${f2(-rot)} ${f2(hd[0])} ${f2(hd[1])})`, opacity: f });
  hg.append(s("rect", { x: hd[0] - ww / 2, y: hd[1] - hh / 2, width: ww, height: hh, rx: hh * 0.18, fill: "#46507f", stroke: "#12183a", "stroke-width": 1.2 }), s("rect", { x: hd[0] - ww / 2 + 2, y: hd[1] - hh / 2 + 2, width: ww - 4, height: hh * 0.3, rx: hh * 0.1, fill: "#8fa0e0", opacity: 0.55 }));
  for (let k = 0; k < 4; k++) hg.append(s("polygon", { points: pts([[hd[0] - ww / 2 + ww * (k / 4) + ww * 0.04, hd[1] + hh / 2], [hd[0] - ww / 2 + ww * (k / 4) + ww * 0.14, hd[1] + hh / 2], [hd[0] - ww / 2 + ww * (k / 4) + ww * 0.2, hd[1] + hh * 0.12], [hd[0] - ww / 2 + ww * (k / 4) + ww * 0.1, hd[1] + hh * 0.12]]), fill: "#ffb547" }));
  g.append(hg);
}
function slider(g, defs, K, sg, state) {
  const { Pj, zOf } = K;
  const d1 = sg.gapD1, d2 = sg.d1;
  const zn = zOf(d1), zf = zOf(d2);
  if (zn < 0.9 || zn > 40) return;
  const c = cxAt(sg, d2), e = eAt(sg, d2), hw = sg.hw;
  const f = 1 - fogT(zn) * 0.85;
  // the track across the gap
  const y0 = (d) => Pj(c - hw * 1.18, e - 0.18, zOf(d)), y1 = (d) => Pj(c + hw * 1.18, e - 0.18, zOf(d));
  for (const d of [d1 + 0.08, d2 - 0.08]) g.append(s("line", { x1: y0(d)[0], y1: y0(d)[1], x2: y1(d)[0], y2: y1(d)[1], stroke: "#ffb547", "stroke-width": Math.max(1, (0.045 * K.Wpx) / zOf(d)), opacity: 0.7 * f }));
  for (const side of [-1, 1]) for (const d of [d1 + 0.08, d2 - 0.08]) { const p = Pj(c + side * hw * 1.18, e - 0.18, zOf(d)); g.append(s("circle", { cx: p[0], cy: p[1], r: Math.max(1.4, (0.07 * K.Wpx) / zOf(d)), fill: "#ffc861", opacity: f })); }
  const X = c + sg.slide.off, pw = hw * 0.5, th = 0.2;
  const dn1 = d1 + (d2 - d1) * 0.05, dn2 = d2 - (d2 - d1) * 0.05;
  const a = Pj(X - pw, e - 0.06, zOf(dn1)), b = Pj(X + pw, e - 0.06, zOf(dn1)), cF = Pj(X + pw, e - 0.06, zOf(dn2)), dF = Pj(X - pw, e - 0.06, zOf(dn2));
  const a2 = Pj(X - pw, e - 0.06 - th, zOf(dn1)), b2 = Pj(X + pw, e - 0.06 - th, zOf(dn1));
  defs.append(lgrad("vzs" + Math.round(d1 * 100), 0, a[1], 0, dF[1], [[0, rgb(mixc([34, 150, 170], FOG, fogT(zn)))], [1, rgb(mixc([70, 190, 200], FOG, fogT(zf)))]], "userSpaceOnUse"));
  g.append(poly([a, b, b2, a2], { fill: rgb(mixc([14, 70, 96], FOG, fogT(zn))) }), poly([a, b, cF, dF], { fill: `url(#vzs${Math.round(d1 * 100)})` }), s("polyline", { points: pts([a, b]), stroke: "#d2fbff", "stroke-width": Math.max(1, (0.05 * K.Wpx) / zn), opacity: 0.9 * f, fill: "none" }));
  // hazard edges and the two arrows that say it slides
  const mid = (t) => Pj(X + pw * t, e - 0.06, zOf((dn1 + dn2) / 2));
  const aw = (0.12 * K.Wpx) / zn;
  for (const sd of [-1, 1]) { const m = mid(sd * 0.55); g.append(s("polygon", { points: pts([[m[0] + sd * aw * 1.3, m[1]], [m[0], m[1] - aw * 0.62], [m[0], m[1] + aw * 0.62]]), fill: "#fff", opacity: 0.85 * f })); }
  if (state && state.motion) for (let k = 1; k <= 3; k++) { const o = k * 0.26 * -Math.sign(sg.slide.off || 1); const aa = Pj(X - pw + o, e - 0.06, zOf(dn1)), bb = Pj(X + pw + o, e - 0.06, zOf(dn1)); g.append(poly([aa, bb, Pj(X + pw + o, e - 0.06, zOf(dn2)), Pj(X - pw + o, e - 0.06, zOf(dn2))], { fill: "#79e4f2", opacity: 0.2 - k * 0.04 })); }
}
function finishPad(g, defs, K, sg, glow) {
  const { Pj, zOf } = K;
  const dc = (sg.d1 + sg.d2) / 2 - 0.2, c = 0, e = sg.e1;
  const ring = (rad, col, w, op) => { const p = []; for (let k = 0; k <= 48; k++) { const an = (k / 48) * Math.PI * 2; p.push(Pj(c + Math.cos(an) * rad, e + 0.01, zOf(dc + Math.sin(an) * rad * 0.8))); } g.append(s("polygon", { points: pts(p), fill: "none", stroke: col, "stroke-width": w, opacity: op })); };
  ring(1.3, "#ffe3a0", 3, 0.95); ring(0.95, "#ffd27a", 2, 0.7); ring(0.6, "#fff3cf", 2.5, 0.9);
  const cp = Pj(c, e, zOf(dc));
  g.append(s("ellipse", { cx: cp[0], cy: cp[1], rx: (1.5 * K.Wpx) / zOf(dc), ry: (0.55 * K.Wpx) / zOf(dc), fill: "#ffe3a0", opacity: glow ? 0.35 : 0.2, filter: "url(#vz-b6)" }));
  // the arch at the far end
  const da = sg.d2 - 0.6, z = zOf(da), hwA = 1.9;
  const L1 = Pj(-hwA, e, z), L2 = Pj(-hwA, e + 2.2, z), R1 = Pj(hwA, e, z), R2 = Pj(hwA, e + 2.2, z);
  const pw = (0.16 * K.Wpx) / z;
  g.append(s("line", { x1: L1[0], y1: L1[1], x2: L2[0], y2: L2[1], stroke: "#e7dcff", "stroke-width": pw }), s("line", { x1: R1[0], y1: R1[1], x2: R2[0], y2: R2[1], stroke: "#e7dcff", "stroke-width": pw }));
  const bn = [L2, R2, Pj(hwA, e + 1.55, z), Pj(-hwA, e + 1.55, z)];
  g.append(poly(bn, { fill: "#2a2370" }));
  for (let k = 0; k < 14; k++) { const t0 = k / 14, t1 = (k + 1) / 14; for (let r = 0; r < 2; r++) if ((k + r) % 2 === 0) g.append(poly([[lerp(bn[0][0], bn[1][0], t0), lerp(bn[0][1], bn[3][1], r / 2)], [lerp(bn[0][0], bn[1][0], t1), lerp(bn[0][1], bn[3][1], r / 2)], [lerp(bn[0][0], bn[1][0], t1), lerp(bn[0][1], bn[3][1], (r + 1) / 2)], [lerp(bn[0][0], bn[1][0], t0), lerp(bn[0][1], bn[3][1], (r + 1) / 2)]], { fill: "#fff0c4" })); }
  g.append(s("line", { x1: L2[0], y1: L2[1], x2: R2[0], y2: R2[1], stroke: "#ffe3a0", "stroke-width": pw * 0.8 }));
}

/* ───────── the scene ───────── */
function scene(w, h, C) {
  const L = C.L, svg = svgEl(w, h, "art"), defs = s("defs");
  svg.append(defs);
  const K = { w, h, hy: Math.round(h * 0.36), vx: w / 2, Wpx: w * 0.5, zb: 1.9, rb: 0.27, hw: L.hw, dBall: C.dBall };
  K.H = h - K.hy;
  const course = C.course, bx = C.bx;
  const eBall = eAt(segAt(course, C.dBall), C.dBall);
  const camX = bx * 0.85;
  K.zOf = (d) => d - K.dBall + K.zb;
  K.Pj = (X, e, z) => [K.vx + ((X - camX) * K.Wpx) / z, K.hy + (K.H - (e - eBall) * K.Wpx) / z];
  backdrop(svg, defs, K);
  pylons(svg, K, K.Pj);
  // a beacon on the far platform, shown while it is still beyond the fog
  const finishSeg = course.segs[course.segs.length - 1];
  const bz = K.zOf(finishSeg.d1);
  if (bz > 24) {
    const bxp = K.vx + (cxAt(course.segs[course.segs.length - 2], course.end) - camX) * K.Wpx * 0.012, byp = K.hy - 2;
    svg.append(s("ellipse", { cx: bxp, cy: byp, rx: 26, ry: 6, fill: "#ffe3a0", opacity: 0.5, filter: "url(#vz-b3)" }), s("rect", { x: bxp - 1.3, y: byp - 46, width: 2.6, height: 46, fill: "#ffe3a0", opacity: 0.5, filter: "url(#vz-b1)" }), s("circle", { cx: bxp, cy: byp, r: 2.6, fill: "#fff6d6" }));
  }
  const cg = s("g");
  const segs = course.segs.filter((sg) => sg.d2 > K.dBall - K.zb + 0.8 && K.zOf(sg.d1) < 60).sort((a, b) => b.d1 - a.d1);
  for (const sg of segs) {
    drawSeg(cg, defs, K, sg);
    if (sg.kind === "ramp" && sg.slide) slider(cg, defs, K, sg, { motion: C.slideMotion });
    if (sg.kind === "finish") finishPad(cg, defs, K, sg, C.finish === "win");
    if (sg.kind === "start") {
      // start line and chevrons on the launch pad
      const z = K.zOf(0.9), c = 0, e = 0;
      if (z > 0.9) {
        const a = K.Pj(c - sg.hw, e, z), b = K.Pj(c + sg.hw, e, z), a2 = K.Pj(c - sg.hw, e, K.zOf(1.1)), b2 = K.Pj(c + sg.hw, e, K.zOf(1.1));
        for (let k = 0; k < 12; k++) cg.append(poly([[lerp(a[0], b[0], k / 12), lerp(a[1], b[1], k / 12)], [lerp(a[0], b[0], (k + 1) / 12), lerp(a[1], b[1], (k + 1) / 12)], [lerp(a2[0], b2[0], (k + 1) / 12), lerp(a2[1], b2[1], (k + 1) / 12)], [lerp(a2[0], b2[0], k / 12), lerp(a2[1], b2[1], k / 12)]], { fill: k % 2 ? "#12183a" : "#fff0c4", opacity: 0.9 }));
        for (let k = 0; k < 3; k++) { const d = -4.6 + k * 1.1, p0 = K.Pj(0, 0, K.zOf(d)), p1 = K.Pj(-0.5, 0, K.zOf(d - 0.35)), p2 = K.Pj(0.5, 0, K.zOf(d - 0.35)); if (K.zOf(d - 0.35) < 0.9) continue; cg.append(s("polyline", { points: pts([p1, p0, p2]), stroke: "#ffe3a0", "stroke-width": 3, fill: "none", opacity: 0.7, "stroke-linejoin": "round", "stroke-linecap": "round" })); }
      }
    }
    if (sg.gate) gate(cg, K, sg, false);
    if (sg.hammer) hammer(cg, K, sg);
    if (!C.noGems && sg.gems) for (const gm of sg.gems) { if (C.taken && C.taken(sg, gm)) continue; const d = lerp(sg.d1, sg.d2, gm.t); gem(cg, K, d, cxAt(sg, d) + gm.x, eAt(sg, d), gm); }
  }
  svg.append(cg);
  // the ghost's par line: a faint cyan dotted path down the course, and the ghost ball on it
  const gh = C.ghost;
  if (gh) {
    const pl = [];
    for (let dd = 0.4; dd < 18; dd += 0.3) { const d = C.dBall + dd, sg = segAt(course, d), z = K.zOf(d); if (sg.kind === "ramp" && d > sg.d2) continue; pl.push(K.Pj(cxAt(sg, d) + ((gh.off || 0) + (gh.line || 0) * Math.sin(d * 0.9)), eAt(sg, d) + 0.02, z)); }
    if (pl.length > 2) svg.append(s("polyline", { points: pts(pl), stroke: "#7fe9ff", "stroke-width": 2, fill: "none", "stroke-dasharray": "2 7", "stroke-linecap": "round", opacity: 0.55 }));
    const dg = C.dBall + gh.d, sgg = segAt(course, dg), zg = K.zOf(dg), p = K.Pj(cxAt(sgg, dg) + ((gh.off || 0) + (gh.line || 0) * Math.sin(dg * 0.9)), eAt(sgg, dg) + K.rb, zg);
    ball(svg, defs, "vzg", p[0], p[1] - (gh.lift || 0) * (K.Wpx / zg), (K.rb * K.Wpx) / zg, { ghost: true });
  }
  // the player's ball: shadow, trail, sphere. It sits in the lower third.
  const bz0 = K.zb, bp = K.Pj(bx, eBall, bz0), rpx = (K.rb * K.Wpx) / bz0;
  const lift = (C.hop || 0) * (K.Wpx / bz0);
  const cx = bp[0], cy = bp[1] - rpx - lift;
  if (!C.fall) svg.append(s("ellipse", { cx, cy: bp[1], rx: rpx * (1.05 - (C.hop || 0) * 0.25), ry: rpx * 0.3, fill: "#02030c", opacity: C.hop ? 0.25 : 0.5, filter: "url(#vz-b3)" }));
  if (C.trail) {
    const tr = s("g");
    for (let i = 7; i >= 1; i--) tr.append(s("circle", { cx: cx - (C.trailSway || 0) * i * 2.2, cy: cy + i * rpx * 0.62 + (C.hop ? -Math.sin(i * 0.5) * 3 : 0), r: rpx * (1 - i * 0.085), fill: "#f3d68e", opacity: 0.24 * (1 - i / 8) }));
    for (const dx of [-0.62, 0, 0.62]) tr.append(s("line", { x1: cx + dx * rpx, y1: cy + rpx * 0.9, x2: cx + dx * rpx - (C.trailSway || 0) * 14, y2: cy + rpx * (3.4 + Math.abs(dx) * -0.8), stroke: "#fff1cc", "stroke-width": 2, opacity: 0.28, "stroke-linecap": "round" }));
    svg.append(tr);
  }
  ball(svg, defs, "vzb", cx, cy, rpx);
  // finish dressing
  const R = rng(401);
  if (C.finish === "win") {
    const fx = s("g");
    fx.append(s("ellipse", { cx, cy: bp[1], rx: rpx * 3.2, ry: rpx * 0.9, fill: "#ffe3a0", opacity: 0.45, filter: "url(#vz-b6)" }), s("rect", { x: cx - rpx * 1.3, y: 0, width: rpx * 2.6, height: bp[1], fill: "url(#vz-beam)", opacity: 0.8, filter: "url(#vz-b12)" }));
    defs.append(lgrad("vz-beam", 0, 0, 0, 1, [[0, "#ffe3a0", 0], [1, "#ffe3a0", 0.4]]));
    for (let i = 0; i < 38; i++) { const a = R() * 6.28, rr = rpx * (1.4 + R() * 4.2); fx.append(s("circle", { cx: cx + Math.cos(a) * rr * 1.1, cy: cy - rpx * 0.5 + Math.sin(a) * rr * 0.8 - rpx, r: 1.2 + R() * 2.4, fill: ["#fff0c4", "#7fe9ff", "#ff9ac8", "#ffd27a"][i % 4], opacity: 0.75 })); }
    svg.append(fx);
  }
  // vignette and the finish tint
  defs.append(rgrad("vz-vig", 0.5, 0.45, 0.8, [[0.55, "#04061a", 0], [1, "#04061a", C.finish === "loss" ? 0.7 : 0.5]]), rgrad("vz-red", 0.5, 0.55, 0.75, [[0.35, "#ff3b5c", 0], [1, "#ff3b5c", 0.4]]));
  svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#vz-vig)" }));
  if (C.finish === "loss") svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "#0a0620", opacity: 0.34 }), s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#vz-red)" }));
  if (C.speed) { const sl = s("g", { stroke: "#fff", "stroke-linecap": "round", opacity: 0.2 }); for (let i = 0; i < 18; i++) { const a = R() * 6.28, r0 = w * (0.42 + R() * 0.15), r1 = r0 + 20 + R() * 40; const cxv = K.vx, cyv = K.hy + 30; sl.append(s("line", { x1: cxv + Math.cos(a) * r0, y1: cyv + Math.sin(a) * r0 * 1.2, x2: cxv + Math.cos(a) * r1, y2: cyv + Math.sin(a) * r1 * 1.2, "stroke-width": 1.4 })); } svg.append(sl); }
  return svg;
}

/* ───────── the states ───────── */
const GEMS = { easy: [3, 10], normal: [4, 12], hard: [4, 14], expert: [4, 16] };
const COURSES = {};
const courseFor = (k) => (COURSES[k] = COURSES[k] || buildCourse(LV[k]));
const injectStyle = () => { const st = document.createElement("style"); st.textContent = `.runcard .rc-t b{white-space:normal;font-size:17px;line-height:20px;text-wrap:balance}.vz-steer{border-radius:38px;background:rgb(4 6 12 / 0.4);border:1.5px solid rgb(255 255 255 / 0.28);flex-direction:column;gap:2px}.vz-row{display:flex;align-items:center;justify-content:center;gap:12px}.vz-pills2{top:48px}`; document.head.append(st); };
injectStyle();

function controls(world, w) {
  const bw = w - 24 - 76 - 10;
  const bar = h("div", { class: "ctl vz-steer", style: { left: "12px", bottom: "16px", width: bw + "px", height: "76px" } },
    h("div", { class: "vz-row" },
      svgEl(34, 22, "", s("path", { d: "M14 3 5 11l9 8M28 3 19 11l9 8", fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.8 })),
      svgEl(46, 46, "", s("circle", { cx: 23, cy: 23, r: 20, fill: "rgb(255 255 255 / 0.1)", stroke: "#fff", "stroke-width": 2.5, opacity: 0.9 }), s("circle", { cx: 23, cy: 23, r: 9, fill: "#fff", opacity: 0.85 })),
      svgEl(34, 22, "", s("path", { d: "M6 3l9 8-9 8M20 3l9 8-9 8", fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.8 })),
    ),
    h("div", { class: "ctl-hint" }, "Drag to steer"),
  );
  const hop = h("div", { class: "ctl ctl-btn gold", style: { right: "12px", bottom: "16px" } }, "Hop");
  world.append(bar, hop);
}
function pillRows(world, a, b) {
  const mk = (items, cls) => { const d = h("div", { class: "pills " + (cls || "") }); for (const it of items) { if (it === "sp") d.append(h("span", { class: "sp" })); else d.append(h("span", { class: "pill " + (it[3] || "") }, it[0], h("b", { class: it[2] || "" }, it[1]))); } return d; };
  world.append(mk(a), mk(b, "vz-pills2"));
}

page({
  kind: "arcade",
  grp: "action",
  render(state) {
    const lv = isLevel(state) ? state : "normal";
    const L = LV[lv], course = courseFor(lv);
    const nRamp = L.n * 3;
    const rampAt = (i) => course.segs.find((sg) => sg.kind === "ramp" && sg.i === i);
    const C = { L, course, dBall: 0.2, bx: 0, trail: false, ghost: { d: 1.6 }, taken: null };
    let pills, score = 0, progress = 0, run = null, controlsOn = true;
    const cp = (n) => ["Checkpoint", `${n}/${L.n}`];
    if (state === "start") {
      Object.assign(C, { dBall: 0.15, bx: 0, ghost: { d: 0.9, off: 0.55, line: 0.1 } });
      pills = [[["Checkpoint", `0/${L.n}`], ["Time", "1:00", "", "gold"]], [["Gems", "0/12"], ["Ghost", "par " + L.par]]];
    } else if (state === "play-a") {
      const r = rampAt(4);
      Object.assign(C, { dBall: lerp(r.d1, r.d2, 0.5), bx: -0.3, trail: true, trailSway: -0.6, speed: true, ghost: { d: 3.1, line: 0.12 }, taken: (sg, gm) => sg.i < 4 || (sg.i === 4 && gm.t < 0.5) });
      pills = [[["Checkpoint", "1/5"], ["Time", "0:46"]], [["Gems", "4/12"], ["Ghost", "−0.8 s", "good"]]];
      score = 44; progress = 0.3;
    } else if (state === "play-b") {
      const r = rampAt(8);
      Object.assign(C, { dBall: lerp(r.d1, r.d2, 0.9), bx: 0.12, hop: 0.55, trail: true, slideMotion: true, ghost: { d: 4.2, line: -0.1, lift: 0 }, taken: (sg, gm) => sg.i < 8 || (sg.i === 8 && gm.t < 0.85) });
      pills = [[["Checkpoint", "2/5"], ["Time", "0:27"]], [["Gems", "8/12"], ["Ghost", "+0.4 s", "warn"]]];
      score = 91; progress = 0.55;
    } else if (state === "win") {
      const f = course.segs[course.segs.length - 1];
      Object.assign(C, { dBall: f.d1 + 2.4, bx: 0.05, finish: "win", trail: false, ghost: null, hop: 0.15, noGems: true });
      controlsOn = false;
      pills = [[["Checkpoint", "5/5"], ["Time", "0:23"]], [["Gems", "11/12"], ["Ghost", "−0.6 s", "good"]]];
      score = 198; progress = 1;
      run = { win: true, title: "Far platform reached", sub: "Ghost beaten by 0.6 s, no falls", score: "198", stats: [["120", "Course"], ["40", "Time"], ["23", "Gems"], ["15", "Clean"]] };
    } else if (state === "loss") {
      const r = rampAt(11);
      Object.assign(C, { dBall: r.d2 - 0.42, bx: 0.05, finish: "loss", trail: false, ghost: { d: 8, line: 0 }, taken: (sg, gm) => sg.i < 11 || (sg.i === 11 && gm.t < 0.9) });
      controlsOn = false;
      pills = [[["Checkpoint", "3/5"], ["Time", "0:00", "bad", "bad"]], [["Gems", "7/12"], ["Ghost", "+8.1 s", "bad"]]];
      score = 82; progress = 0.6;
      run = { win: false, title: "Time’s up at checkpoint 3 of 5", sub: "2 falls, 7 of 12 gems", score: "82", stats: [["62", "Course"], ["0", "Time"], ["15", "Gems"], ["5", "Clean"]] };
    } else {
      const i0 = { easy: 1, normal: 4, hard: 4, expert: 4 }[lv];
      const r = rampAt(i0);
      Object.assign(C, { dBall: lerp(r.d1, r.d2, 0.48), bx: L.bx, trail: true, trailSway: 0.2, ghost: { d: 2.4, line: 0.1 }, speed: lv === "expert", slideMotion: true, taken: (sg, gm) => sg.i < i0 || (sg.i === i0 && gm.t < 0.48) });
      pills = [[["Checkpoint", `${Math.floor(i0 / 3)}/${L.n}`], ["Time", "0:52"]], [["Gems", `${GEMS[lv][0]}/${GEMS[lv][1]}`], ["Ghost", "par " + L.par]]];
      score = 12 + i0 * 9; progress = (i0 + 0.3) / nRamp;
    }
    C.passed = state === "start" ? -1 : 0;
    return {
      name: "Vertigo",
      sub: "Action, practice",
      score,
      progress,
      world: (w, hgt) => scene(w, hgt, C),
      overlay: (world, w) => {
        pillRows(world, pills[0], pills[1]);
        if (controlsOn) controls(world, w);
        const juice = (txt, x, y, col) => world.append(h("div", { class: "juice", style: { left: x, top: y, color: col } }, txt));
        if (state === "play-a") juice("+1 gem", "34%", "52%", "#7fe9ff");
        if (state === "play-b") juice("Hop", "76%", "57%", "#fff0c4");
        if (state === "start") juice("Steer across, tap to hop", "50%", "52%", "#fff");
        if (state === "win") juice("Ghost beaten", "50%", "30%", "#fff0c4");
        if (state === "expert") juice("Edge boost", "79%", "60%", "#ffd27a");
      },
      run,
    };
  },
});
