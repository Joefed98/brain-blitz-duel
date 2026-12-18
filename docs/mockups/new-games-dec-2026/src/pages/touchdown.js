// title: Touchdown (mockup)
// captions: {"start":"Pad 1 of 5 on Normal: the craft drops in from the top, the dotted ghost shows where it lands if you do nothing.","play-a":"A gust from the left: tilt into it and burn, the drift gauge turns amber and the ghost slides off the pad.","play-b":"Last metres on pad 4, seven seconds left: level, slow, over the centre mark; fuel low.","win":"Clean touchdown on the centre mark: the pad lights sweep and the score flies up, +38 soft and central.","loss":"Too fast and tilted: the craft breaks up on the pad's edge. (The other loss: the tank runs dry, the engine sputters and the craft drops.)","reveal":"188 / 200: the last pad's flight path traced over the world, burns marked, the touchdown point ringed.","easy":"Easy: a wide pad, low gravity, no wind; 4 pads.","normal":"Normal: a medium pad, light wind with the odd gust; 5 pads.","hard":"Hard: a small pad on a ledge, strong gusts; 6 pads.","expert":"Expert: a raised pad that slides on a rail between two spires; 6 pads.","clip":"Descent, a gust correction (tilt and burn), then a soft central landing with the pad lights sweeping."}
// Touchdown (Retro). A pixel lander drops towards a pad on blocky alien ground. Rotate and thrust against gravity and a
// drifting wind on a limited tank; land slow and level on the pad, nearer the centre mark scores more. Drawn in the Retro
// world's look (Hover's gold saucer and cyan dome, Meteor's purple night with stars and scanlines, Press Start 2P inside
// the world). The world is drawn from the field's width and height in fractions; nothing is random per run.
const PX = '"Press Start 2P", monospace';
const C = { gold: "#FFD84A", goldD: "#B8901C", dome: "#5CD0FF", cyan: "#3DFFE0", mag: "#FF4DFF", green: "#4BFF7A", amber: "#FF9A3C", red: "#FF3B5C", white: "#F4FFF8", lilac: "#B49CFF" };
const LV = {
  easy: { nm: "Easy", padW: 0.44, padX: 0.5, padY: 0.8, pads: 4, safe: 2.0, tilt: 10, wind: 0, gust: 0, grav: "Low", seed: 11 },
  normal: { nm: "Normal", padW: 0.3, padX: 0.5, padY: 0.8, pads: 5, safe: 1.5, tilt: 8, wind: -1, gust: 0.5, grav: "Normal", seed: 22 },
  hard: { nm: "Hard", padW: 0.2, padX: 0.64, padY: 0.7, pads: 6, safe: 1.2, tilt: 6, wind: 3, gust: 1, grav: "Normal", seed: 33, ledge: true },
  expert: { nm: "Expert", padW: 0.18, padX: 0.5, padY: 0.6, pads: 6, safe: 1.0, tilt: 5, wind: -2, gust: 1, grav: "High", seed: 44, mesa: true },
};
const P = 3; // one art pixel, in screen px
const CP = 4; // the craft's pixel: a touch bigger so it reads at a glance

/* ───────── sprites ───────── */
const CRAFT = [
  "....ccc....",
  "...cwccc...",
  "...ccccc...",
  "..ggggggg..",
  ".gGggggGgg.",
  ".ggggggggg.",
  "..ddddddd..",
  "..d.....d..",
  ".d.......d.",
  "dd.......dd",
];
const CRAFT_PAL = { c: C.dome, w: C.white, g: C.gold, G: "#fff3a0", d: C.goldD };
function bitmap(rows, pal, x0, y0, k, extra = {}) {
  const g = s("g", { "shape-rendering": "crispEdges", ...extra });
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") { x++; continue; }
      let x2 = x;
      while (x2 < row.length && row[x2] === ch) x2++;
      g.append(s("rect", { x: x0 + x * k, y: y0 + y * k, width: (x2 - x) * k, height: k, fill: pal[ch] || ch }));
      x = x2;
    }
  });
  return g;
}
const ICONS = {
  down: ["..x..", "..x..", "..x..", "x.x.x", ".xxx.", "..x.."],
  side: ["...x..", "....x.", "xxxxxx", "....x.", "...x.."],
  tilt: ["....x", "...x.", "..x..", ".x...", "xxxxx"],
  wind: ["xxxx..", "....x.", "xxxxx.", "......", "xxx...", "...x.."],
};

/* ───────── the flight (the clip's path; the reveal traces it) ───────── */
// keys: [t, x, y, angle°] in field fractions; y is the craft's feet. Touchdown at t = 6.6 on the pad centre.
const KEYS = [[0, 0.3, 0.25, 0], [1.2, 0.34, 0.32, 0], [2.4, 0.4, 0.4, 0], [3.0, 0.5, 0.45, -10], [3.6, 0.57, 0.5, -16], [4.2, 0.56, 0.55, -8], [5.0, 0.52, 0.63, 0], [5.8, 0.505, 0.71, 0], [6.6, 0.5, 0.8, 0], [8, 0.5, 0.8, 0]];
const BURNS = [[1.1, 1.8], [3.0, 4.4], [5.4, 6.55]];
function hermite(t) {
  const k = KEYS;
  let i = 0;
  while (i < k.length - 2 && t > k[i + 1][0]) i++;
  const a = k[i], b = k[i + 1];
  const pa = k[Math.max(0, i - 1)], pb = k[Math.min(k.length - 1, i + 2)];
  const u = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const out = [];
  for (const j of [1, 2, 3]) {
    const m0 = (b[j] - pa[j]) / ((b[0] - pa[0]) || 1) * (b[0] - a[0]);
    const m1 = (pb[j] - a[j]) / ((pb[0] - a[0]) || 1) * (b[0] - a[0]);
    out.push(h00 * a[j] + h10 * m0 + h01 * b[j] + h11 * m1);
  }
  if (t >= 6.6) return [0.5, 0.8, 0];
  return out;
}
const burning = (t) => BURNS.some(([a, b]) => t >= a && t <= b);
function flightAt(t) {
  const [x, y, a] = hermite(t);
  const [x1, y1] = hermite(Math.max(0, t - 0.1)), [x2, y2] = hermite(Math.min(6.6, t + 0.1));
  const vy = t >= 6.6 ? 0 : ((y2 - y1) / 0.2) * 6, vx = t >= 6.6 ? 0 : ((x2 - x1) / 0.2) * 4;
  let burn = 0;
  for (const [a0, b0] of BURNS) burn += clamp(t - a0, 0, b0 - a0);
  return { x, y, ang: a, vy, vx, thrust: burning(t), fuel: 0.62 - burn * 0.045 };
}

/* ───────── the ground ───────── */
function terrain(w, h, L) {
  const B = 4 * P, n = Math.ceil(w / B) + 1, R = rng(L.seed);
  const padL = (L.padX - L.padW / 2) * w, padR = (L.padX + L.padW / 2) * w, padY = L.padY * h;
  const cols = [];
  let y = h * 0.82;
  for (let i = 0; i < n; i++) {
    const x = i * B;
    y += (R() - 0.5) * B * 1.6;
    y = clamp(y, h * 0.76, h * 0.9);
    let top = Math.round(y / P) * P;
    if (L.ledge) {
      if (x + B > padL - B * 2 && x < padR + B) top = padY;
      else if (x >= padR + B) top = Math.round((h * 0.86 + (R() - 0.5) * B) / P) * P;
      else top = Math.round((h * 0.66 + (i % 3) * P * 2 - R() * B) / P) * P;
    }
    if (L.mesa) {
      const sp1 = w * 0.2, sp2 = w * 0.8;
      if (Math.abs(x + B / 2 - sp1) < B * 1.2 || Math.abs(x + B / 2 - sp2) < B * 1.2) top = Math.round(h * (0.42 + (i % 2) * 0.03) / P) * P;
      else if (x + B > sp1 + B * 1.2 && x < sp2 - B * 1.2) top = Math.round(h * 0.86 / P) * P;
    }
    if (!L.ledge && !L.mesa && x + B > padL && x < padR) top = padY;
    cols.push([x, top]);
  }
  return { cols, B, padL, padR, padY };
}

/* ───────── the world ───────── */
// sc: { L, craft: {x, y, ang, thrust} | null, fuel, vy, vx, tilt, wind, gust, ghost, finish, lights (0..1), trail, wreck, t }
function worldSvg(w, h, sc) {
  const L = sc.L, T = terrain(w, h, L);
  const svg = svgEl(w, h, "art");
  const t = sc.t ?? 0;
  const defs = s("defs", {},
    s("linearGradient", { id: "td-sky", x1: 0, y1: 0, x2: 0, y2: 1 },
      s("stop", { offset: 0, "stop-color": "#07051a" }), s("stop", { offset: 0.55, "stop-color": "#1a0b3a" }), s("stop", { offset: 1, "stop-color": "#2a0f46" })),
    s("radialGradient", { id: "td-haze", cx: 0.5, cy: 0.95, r: 0.7 }, s("stop", { offset: 0, "stop-color": "#3dffe0", "stop-opacity": 0.16 }), s("stop", { offset: 1, "stop-color": "#3dffe0", "stop-opacity": 0 })),
    s("pattern", { id: "td-scan", width: 4, height: 3, patternUnits: "userSpaceOnUse" }, s("rect", { width: 4, height: 1, fill: "#000", opacity: 0.22 })),
    s("linearGradient", { id: "td-beam", x1: 0, y1: 1, x2: 0, y2: 0 }, s("stop", { offset: 0, "stop-color": C.gold, "stop-opacity": 0.55 }), s("stop", { offset: 1, "stop-color": C.gold, "stop-opacity": 0 })),
    s("filter", { id: "td-gl", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 4 })),
  );
  svg.append(defs, s("rect", { width: w, height: h, fill: "url(#td-sky)" }), s("rect", { width: w, height: h, fill: "url(#td-haze)" }));
  // stars
  const R = rng(L.seed * 7 + 3);
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(R() * w / P) * P, y = Math.floor(R() * h * 0.75 / P) * P, b = R();
    svg.append(s("rect", { x, y, width: b > 0.9 ? P : 2, height: b > 0.9 ? P : 2, fill: b > 0.8 ? C.lilac : C.white, opacity: 0.3 + b * 0.6 }));
  }
  // a ringed planet, low and far
  const pr = Math.round(w * 0.07 / P) * P, pcx = w * 0.17, pcy = h * 0.5;
  const pl = s("g", { "shape-rendering": "crispEdges", opacity: 0.85 });
  for (let yy = -pr; yy < pr; yy += P) for (let xx = -pr; xx < pr; xx += P) {
    if (xx * xx + yy * yy > pr * pr) continue;
    const lit = xx + yy < -pr * 0.3;
    pl.append(s("rect", { x: pcx + xx, y: pcy + yy, width: P, height: P, fill: lit ? "#7a4bd6" : (xx + yy) % (P * 4) === 0 ? "#4a2a8a" : "#5b34a8" }));
  }
  svg.append(pl, s("ellipse", { cx: pcx, cy: pcy, rx: pr * 1.8, ry: pr * 0.36, fill: "none", stroke: C.mag, "stroke-width": P - 1, opacity: 0.55, transform: `rotate(-12 ${pcx} ${pcy})`, "stroke-dasharray": `${P * 2} ${P}` }));
  // wind streaks (drift with the clock in the clip)
  const wind = sc.wind ?? L.wind, gust = sc.gust ?? 0;
  if (wind || gust) {
    const Rw = rng(L.seed + 91), dir = Math.sign(wind || 1);
    const n = 10 + Math.round(gust * 14), len = 10 + Math.abs(wind) * 6 + gust * 26;
    for (let i = 0; i < n; i++) {
      const y = Math.floor((0.12 + Rw() * 0.6) * h / P) * P;
      const sp = 60 + Rw() * 80 + gust * 140;
      const x = ((Rw() * w + dir * sp * t) % (w + 60) + w + 60) % (w + 60) - 30;
      svg.append(s("rect", { x, y, width: len, height: 2, fill: C.white, opacity: 0.18 + gust * 0.22 }));
    }
  }
  // ghost: where the craft lands if you do nothing now
  if (sc.ghost && sc.craft) {
    const g = sc.ghost, c = sc.craft;
    const lx = g.x * w, ly = (L.padY) * h, ok = g.ok;
    const col = ok ? C.green : C.amber;
    const cx = c.x * w, cy = c.y * h + 4;
    const mx = (cx + lx) / 2 + (g.bend || 0) * w, my = (cy + ly) / 2;
    for (let k = 1; k <= 12; k++) {
      const u = k / 12, x = (1 - u) ** 2 * cx + 2 * u * (1 - u) * mx + u * u * lx, y = (1 - u) ** 2 * cy + 2 * u * (1 - u) * my + u * u * ly;
      svg.append(s("rect", { x: Math.round(x / P) * P - 1, y: Math.round(y / P) * P - 1, width: P, height: P, fill: col, opacity: 0.25 + u * 0.55 }));
    }
    svg.append(s("path", { d: `M${lx - 12} ${ly - 8}v6h5M${lx + 12} ${ly - 8}v6h-5`, fill: "none", stroke: col, "stroke-width": 2, "shape-rendering": "crispEdges" }));
  }
  // the ground: blocky columns, a lit neon lip
  const gnd = s("g", { "shape-rendering": "crispEdges" });
  for (const [x, top] of T.cols) {
    gnd.append(s("rect", { x, y: top, width: T.B, height: h - top, fill: "#1b0f36" }));
    for (let yy = top + P * 3; yy < h; yy += P * 4) gnd.append(s("rect", { x: x + ((yy / P) % 2 ? P : P * 2), y: yy, width: P, height: P, fill: "#2c1a52" }));
    gnd.append(s("rect", { x, y: top, width: T.B, height: P, fill: "#6a3fc0" }));
  }
  // cliff sides where columns step
  for (let i = 1; i < T.cols.length; i++) {
    const [x, a] = T.cols[i], b = T.cols[i - 1][1];
    if (a !== b) gnd.append(s("rect", { x: x - (a < b ? 0 : 1), y: Math.min(a, b), width: 1, height: Math.abs(a - b) + P, fill: "#6a3fc0", opacity: 0.7 }));
  }
  svg.append(gnd);
  // expert: the rail the pad slides on
  let padL = T.padL, padR = T.padR;
  const padY = T.padY;
  if (L.mesa) {
    const shift = (sc.slide ?? 0) * w;
    padL += shift; padR += shift;
    const r0 = w * 0.27, r1 = w * 0.73;
    svg.append(s("rect", { x: r0, y: padY + P * 3, width: r1 - r0, height: P, fill: C.lilac, opacity: 0.8, "shape-rendering": "crispEdges" }));
    for (let x = r0; x <= r1; x += P * 6) svg.append(s("rect", { x, y: padY + P * 4, width: P, height: h * 0.86 - padY - P * 4, fill: "#4a2a8a", "shape-rendering": "crispEdges" }));
    const ay = padY + P * 9;
    for (const [ax, d] of [[r0 + 8, -1], [r1 - 8, 1]]) svg.append(s("path", { d: `M${ax} ${ay}l${-d * 8} 0M${ax - d * 8} ${ay}l${d * 4} -4M${ax - d * 8} ${ay}l${d * 4} 4`, stroke: C.cyan, "stroke-width": 2, fill: "none", transform: `translate(${d * 12} 0)` }));
  }
  // the pad: score bands, centre mark, lamps
  const pw = padR - padL, pcxp = (padL + padR) / 2;
  const pad = s("g", { "shape-rendering": "crispEdges" });
  pad.append(s("rect", { x: padL - P, y: padY - P * 2, width: pw + P * 2, height: P * 5, fill: "#0c0820" }));
  const bands = [[1, C.amber], [0.62, C.green], [0.24, C.gold]];
  for (const [f, col] of bands) pad.append(s("rect", { x: pcxp - (pw * f) / 2, y: padY - P * 2, width: pw * f, height: P * 2, fill: col, opacity: sc.finish === "loss" ? 0.45 : 0.95 }));
  pad.append(s("rect", { x: pcxp - P / 2, y: padY - P * 6, width: P, height: P * 4, fill: C.white }));
  const lampN = Math.max(4, Math.round(pw / (P * 6)));
  for (let i = 0; i <= lampN; i++) {
    const x = padL + (pw * i) / lampN - P / 2;
    const ph = sc.lights != null ? clamp(1 - Math.abs(sc.lights * 1.6 - 0.3 - Math.abs(i / lampN - 0.5) * 2) * 2.2, 0, 1) : 0;
    const on = sc.lights != null ? 0.45 + ph * 0.55 : 0.5;
    pad.append(s("rect", { x, y: padY + P, width: P, height: P, fill: sc.lights != null ? C.gold : C.cyan, opacity: on }));
    if (sc.lights != null && ph > 0.3) {
      svg.append(s("rect", { x: x - P, y: padY - h * 0.28 * ph, width: P * 3, height: h * 0.28 * ph, fill: "url(#td-beam)", opacity: ph }));
    }
  }
  svg.append(pad);
  if (sc.lights != null) svg.append(s("ellipse", { cx: pcxp, cy: padY, rx: pw * 0.7, ry: 18, fill: C.gold, opacity: 0.22, filter: "url(#td-gl)" }));
  // windsock on a pole beside the pad
  if (!L.mesa) {
    const sx = padL - P * 6, base = T.cols[Math.floor(sx / T.B)]?.[1] ?? padY, top = base - P * 12;
    const sock = s("g", { "shape-rendering": "crispEdges" }, s("rect", { x: sx, y: top, width: 2, height: base - top, fill: "#8f9bbf" }));
    const ws = wind + (gust ? Math.sign(wind || 1) * gust * 2 : 0), dirx = ws >= 0 ? 1 : -1, ln = Math.min(5, Math.abs(ws) + (ws ? 1 : 0));
    if (ln === 0) for (let k = 0; k < 4; k++) sock.append(s("rect", { x: sx + 2, y: top + k * P, width: P, height: P, fill: k % 2 ? C.white : C.red }));
    else for (let k = 0; k < ln; k++) sock.append(s("rect", { x: sx + 2 + (dirx < 0 ? -P * (k + 1) - 2 : P * k), y: top + Math.floor(k / 2), width: P, height: P * 2 - Math.floor(k / 3), fill: k % 2 ? C.white : C.red }));
    svg.append(sock);
  }
  // reveal: the flight path traced
  if (sc.trail) {
    const pts = [];
    for (let tt = 0; tt <= 6.6; tt += 0.08) { const f = flightAt(tt); pts.push([f.x * w, f.y * h - 15, burning(tt)]); }
    for (const [x, y, b] of pts) svg.append(s("rect", { x: Math.round(x) - 1, y: Math.round(y) - 1, width: b ? P + 1 : P - 1, height: b ? P + 1 : P - 1, fill: b ? C.amber : C.cyan, opacity: b ? 0.95 : 0.7 }));
    // the gust and the correction
    const gx = 0.57 * w, gy = 0.5 * h - 15;
    svg.append(s("circle", { cx: gx, cy: gy, r: 16, fill: "none", stroke: C.amber, "stroke-width": 2, "stroke-dasharray": "4 3" }));
    svg.append(s("text", { x: gx + 22, y: gy + 4, "font-size": 10, fill: C.amber, style: `font-family:${PX}` }, "GUST"));
    svg.append(s("text", { x: 0.3 * w + 14, y: 0.25 * h - 56, "font-size": 10, fill: C.cyan, style: `font-family:${PX}` }, "START"));
  }
  // the craft
  if (sc.craft && !sc.wreck) {
    const c = sc.craft, cx = c.x * w, fy = c.y * h - P * 2, W = 11 * CP, Hh = 10 * CP;
    const g = s("g", { transform: `rotate(${c.ang.toFixed(1)} ${cx} ${fy - Hh / 2})` });
    if (c.thrust) {
      const fl = Math.floor(t * 20) % 2;
      const flame = s("g", { "shape-rendering": "crispEdges" },
        s("rect", { x: cx - CP * 2, y: fy - CP * 3, width: CP * 4, height: CP * 2, fill: C.white }),
        s("rect", { x: cx - CP * 2, y: fy - CP, width: CP * 4, height: CP * (3 + fl), fill: C.gold }),
        s("rect", { x: cx - CP, y: fy + CP * (2 + fl), width: CP * 2, height: CP * 2, fill: C.amber }),
        s("rect", { x: cx - CP / 2, y: fy + CP * (4 + fl), width: CP, height: CP * 2, fill: C.red }));
      g.append(s("ellipse", { cx, cy: fy + CP * 3, rx: 14, ry: 20, fill: C.amber, opacity: 0.4, filter: "url(#td-gl)" }), flame);
    }
    g.append(bitmap(CRAFT, CRAFT_PAL, cx - W / 2, fy - Hh, CP));
    svg.append(g);
    if (c.dust) {
      const Rd = rng(5);
      for (let i = 0; i < 14; i++) {
        const side = i % 2 ? 1 : -1, d = 14 + Rd() * 40 * c.dust;
        svg.append(s("rect", { x: cx + side * d, y: padY - P * (1 + Math.floor(Rd() * 4)), width: P, height: P, fill: "#c9b6ff", opacity: (1 - c.dust) * 0.7 + 0.15 }));
      }
    }
  }
  // the crash: the craft breaks up on the pad's edge, a pixel blast, flung debris and smoke
  if (sc.wreck) {
    const k = sc.wreck, cx = k.x * w, cy = k.y * h - P * 2, Rx = rng(17);
    svg.append(s("circle", { cx, cy: cy - 16, r: 54, fill: C.amber, opacity: 0.28, filter: "url(#td-gl)" }));
    const blast = s("g", { "shape-rendering": "crispEdges" });
    for (let i = 0; i < 90; i++) {
      const a = Math.PI * (1.02 + Rx() * 0.96), d = 6 + Rx() ** 0.8 * 70, q = P * (d < 30 ? 3 : d < 52 ? 2 : 1);
      const col = d < 20 ? C.white : d < 36 ? C.gold : d < 54 ? C.amber : C.red;
      blast.append(s("rect", { x: Math.round((cx + Math.cos(a) * d * 1.15) / P) * P, y: Math.round((cy - 4 + Math.sin(a) * d) / P) * P, width: q, height: q, fill: col }));
    }
    svg.append(blast);
    // the hull on its side, legs snapped
    svg.append(s("g", { transform: `rotate(-62 ${cx + 8} ${cy - 14})` }, bitmap(CRAFT.slice(0, 7), { ...CRAFT_PAL, c: "#4a86a8", g: "#c09a2c", G: "#e0c060", w: "#b5c6dd", d: "#7a5c14" }, cx - 14, cy - 36, CP)));
    // debris: bits of the craft flung out
    const bits = [[-70, -50, 30, C.gold], [56, -66, -40, C.dome], [84, -18, 60, C.goldD], [-44, -88, 15, C.gold], [26, -100, -20, C.white], [-92, -14, 45, C.goldD]];
    for (const [dx, dy, r, col] of bits) svg.append(s("rect", { x: cx + dx, y: cy + dy, width: CP * 3, height: CP * 2, fill: col, transform: `rotate(${r} ${cx + dx} ${cy + dy})`, "shape-rendering": "crispEdges" }));
    // smoke
    for (let i = 0; i < 10; i++) svg.append(s("rect", { x: Math.round((cx - 14 + Rx() * 28 + i * 2) / P) * P, y: Math.round((cy - 74 - i * 10) / P) * P, width: P * (3 + (i % 2)), height: P * (3 + (i % 2)), fill: "#7a7298", opacity: 0.55 - i * 0.045, "shape-rendering": "crispEdges" }));
  }
  // gauges: four big tiles, few words
  if (sc.gauges) {
    const G = sc.gauges, tw = Math.min(64, (w - 54) / 4 - 6), th = 40, y0 = 50;
    const tile = (i, icon, val, col) => {
      const x = 10 + i * (tw + 6);
      const gg = s("g", {});
      gg.append(s("rect", { x, y: y0, width: tw, height: th, rx: 6, fill: "rgb(6 4 18 / 0.78)", stroke: col, "stroke-opacity": 0.55, "stroke-width": 1.5 }));
      gg.append(bitmap(ICONS[icon], { x: col }, x + 7, y0 + 13, 2));
      gg.append(s("text", { x: x + tw - 7, y: y0 + 27, "text-anchor": "end", "font-size": tw < 60 ? 11 : 12, fill: col, style: `font-family:${PX}` }, val));
      svg.append(gg);
    };
    const tone = (v, lim) => (Math.abs(v) <= lim ? C.green : Math.abs(v) <= lim * 1.5 ? C.amber : C.red);
    tile(0, "down", Math.abs(G.vy).toFixed(1), tone(G.vy, L.safe));
    tile(1, "side", Math.abs(G.vx).toFixed(1), tone(G.vx, 0.6));
    tile(2, "tilt", Math.round(Math.abs(G.tilt)) + "°", tone(G.tilt, L.tilt));
    const ws = Math.abs(G.wind);
    const wg = s("g", {});
    tile(3, "wind", (G.wind < 0 ? "<" : G.wind > 0 ? ">" : "") + ws, G.gust ? C.amber : ws ? C.lilac : "#8f9bbf");
    svg.append(wg);
  }
  // fuel tank at the right edge
  if (sc.fuel != null) {
    const fx = w - 26, fy = 56, fh = Math.round(h * 0.34), segs = 12, sh = fh / segs;
    const col = sc.fuel < 0.2 ? C.red : sc.fuel < 0.4 ? C.amber : C.green;
    svg.append(s("rect", { x: fx - 4, y: fy - 4, width: 22, height: fh + 26, rx: 5, fill: "rgb(6 4 18 / 0.78)", stroke: "rgb(255 255 255 / 0.16)" }));
    for (let i = 0; i < segs; i++) {
      const on = (segs - i) / segs <= sc.fuel + 0.001;
      svg.append(s("rect", { x: fx, y: fy + i * sh, width: 14, height: sh - 2, fill: on ? col : "rgb(255 255 255 / 0.12)", "shape-rendering": "crispEdges" }));
    }
    svg.append(s("text", { x: fx + 7, y: fy + fh + 15, "text-anchor": "middle", "font-size": 10, fill: col, style: `font-family:${PX}` }, "F"));
  }
  // scanlines over everything, and the finish tint
  svg.append(s("rect", { width: w, height: h, fill: "url(#td-scan)" }));
  if (sc.finish === "loss") svg.append(s("rect", { width: w, height: h, fill: "#3a0614", opacity: 0.16 }));
  svg.__geo = { padY, pcx: pcxp };
  return svg;
}

/* ───────── page styles and controls ───────── */
(() => {
  const css = document.createElement("style");
  css.textContent = `
  .td-ctl{display:flex;align-items:center;gap:10px;width:100%;max-width:420px}
  .td-rot{width:68px;height:68px;border-radius:50%;flex:none;display:grid;place-items:center;background:rgb(4 6 12 / .62);border:2px solid rgb(255 255 255 / .32);color:#eef2ff;box-shadow:0 4px 0 #03050a}
  .td-rot.on,.td-thr.on{background:#e2c07a;border-color:#fbedc4;color:#06080f}
  .td-thr{flex:1 1 auto;height:68px;border-radius:20px;display:flex;align-items:center;justify-content:center;gap:10px;background:rgb(4 6 12 / .62);border:2px solid rgb(255 255 255 / .32);color:#eef2ff;font-size:17px;font-weight:800;letter-spacing:.6px;box-shadow:0 4px 0 #03050a}
  .td-hint{position:absolute;z-index:4;left:0;right:0;display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none}
  .td-hint span{font-size:13px;line-height:16px;font-weight:700;color:rgb(255 255 255 / .92);text-shadow:0 1px 3px rgb(0 0 0 / .85);background:rgb(6 4 18 / .55);padding:3px 9px;border-radius:9px}
  .td-hint b{color:#FFD84A}
  `;
  document.head.append(css);
})();
const rotIcon = (dir) => s("svg", { width: 30, height: 30, viewBox: "0 0 30 30" },
  s("g", { transform: dir > 0 ? "" : "translate(30 0) scale(-1 1)" },
    s("path", { d: "M22 10a9 9 0 1 0 1 9", fill: "none", stroke: "currentColor", "stroke-width": 3.4, "stroke-linecap": "round" }),
    s("path", { d: "M24 3v8h-8", fill: "none", stroke: "currentColor", "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" })));
const flameIcon = () => s("svg", { width: 22, height: 26, viewBox: "0 0 22 26" }, s("path", { d: "M11 1C13 7 19 9 19 16a8 8 0 0 1-16 0c0-4 3-6 4-9 1 3 2 4 4 4-1-3-1-6 0-10Z", fill: "currentColor" }));
function controls(press) {
  return (band) => {
    band.append(h("div", { class: "td-ctl" },
      h("div", { class: "td-rot" + (press.l ? " on" : "") }, rotIcon(-1)),
      h("div", { class: "td-rot" + (press.r ? " on" : "") }, rotIcon(1)),
      h("div", { class: "td-thr" + (press.t ? " on" : "") }, flameIcon(), "THRUST")));
  };
}

/* ───────── the states ───────── */
const TD_MOTIF = '<g fill="currentColor"><rect x="11" y="4" width="6" height="4"/><rect x="7" y="8" width="14" height="7"/><rect x="7" y="15" width="3" height="3"/><rect x="18" y="15" width="3" height="3"/><rect x="5" y="18" width="3" height="3"/><rect x="20" y="18" width="3" height="3"/><rect x="2" y="23" width="24" height="2"/></g>';

function scene(state, t) {
  const lvKey = isLevel(state) ? state : "normal", L = LV[lvKey];
  const sc = { L, lvKey, t, pad: 1, score: 0, timer: 0.95, secs: null, press: {}, hint: null, juice: null };
  const G = (vy, vx, tilt, wind, gust) => ({ vy, vx, tilt, wind, gust });
  if (state === "start") {
    Object.assign(sc, { craft: { x: 0.3, y: 0.3, ang: 0 }, fuel: 1, ghost: { x: 0.4, ok: false, bend: -0.04 }, gauges: G(0.6, 0.2, 0, -1, 0), timer: 1 });
    sc.hint = { y: 0.52, lines: [["Hold ", "THRUST", " to slow your fall"], ["Land under ", "1.5", " and level, on the pad"]] };
  } else if (state === "play-a") {
    Object.assign(sc, { pad: 2, score: 36, timer: 0.62, craft: { x: 0.56, y: 0.47, ang: -14, thrust: true }, fuel: 0.66, gust: 1, ghost: { x: 0.74, ok: false, bend: 0.06 }, gauges: G(1.3, 0.9, -14, 4, 1), press: { l: true, t: true } });
    sc.juice = { x: 0.3, y: 0.36, txt: "GUST", col: C.amber };
  } else if (state === "play-b") {
    Object.assign(sc, { pad: 4, score: 112, timer: 0.09, secs: 7, craft: { x: 0.505, y: 0.73, ang: -2, thrust: true }, fuel: 0.24, ghost: { x: 0.5, ok: true }, gauges: G(0.7, 0.1, -2, -1, 0), press: { t: true } });
  } else if (state === "win") {
    Object.assign(sc, { pad: 5, score: 188, timer: 0.22, craft: { x: 0.5, y: 0.8, ang: 0, dust: 0.6 }, fuel: 0.31, lights: 0.55, finish: "win", gauges: G(0.4, 0.0, 1, -1, 0) });
    sc.juice = { x: 0.5, y: 0.6, txt: "+38", sub: "SOFT & CENTRAL", col: C.gold };
    sc.run = { win: true, title: "Clean touchdown", sub: "Five pads, all on the board", score: "188", y: 0.36 };
  } else if (state === "loss") {
    Object.assign(sc, { pad: 3, score: 64, timer: 0.4, wreck: { x: 0.37, y: 0.8 }, fuel: 0.4, finish: "loss", gauges: G(3.1, 1.4, 14, 3, 1), gust: 0.4 });
    sc.run = { win: false, title: "Crashed on pad 3", sub: "Too fast: 3.1 down, 14° tilt", score: "64", y: 0.36 };
  } else if (isLevel(state)) {
    const at = { easy: [0.4, 0.3, 0], normal: [0.36, 0.32, 0], hard: [0.42, 0.3, 6], expert: [0.5, 0.36, 0] }[state];
    const wind = L.wind, gust = state === "hard" || state === "expert" ? 0.8 : 0;
    Object.assign(sc, { craft: { x: at[0], y: at[1], ang: at[2], thrust: state !== "easy" }, fuel: 1, ghost: { x: L.padX + (state === "hard" ? -0.06 : 0.02), ok: state !== "hard", bend: 0.03 }, gust, timer: 1, gauges: G(state === "easy" ? 0.5 : 0.9, state === "hard" ? 0.7 : 0.2, at[2], wind, gust), slide: state === "expert" ? 0.06 : 0 });
  }
  return sc;
}

page({
  kind: "arcade",
  grp: "retro",
  bodyClass: "retro",
  motif: TD_MOTIF,
  render(state, t) {
    if (state === "reveal") {
      const L = LV.normal;
      return {
        name: "Touchdown",
        reveal: {
          score: 188, title: "Landed", sub: "Fuel 31%", mode: "Practice · Normal",
          left: "Pad 5 · 0.4 down · 1° · 1 px off", right: "Soft & central",
          board: (w, hh) => worldSvg(w, hh, { L, t: 0, craft: { x: 0.5, y: 0.8, ang: 0 }, trail: true, lights: 0.4, wind: -1 }),
        },
      };
    }
    let sc;
    if (state === "clip") {
      const f = flightAt(t), L = LV.normal;
      const gust = t > 2.3 && t < 4.6 ? Math.sin(((t - 2.3) / 2.3) * Math.PI) : 0;
      const landed = t >= 6.6;
      sc = {
        L, lvKey: "normal", t, pad: 5, score: landed ? 150 + Math.round(38 * span(t, 6.7, 7.3)) : 150, timer: 0.3 - t * 0.012, secs: null,
        craft: { x: f.x, y: f.y, ang: f.ang, thrust: f.thrust, dust: landed ? clamp((t - 6.6) / 1.2, 0, 1) : 0 },
        fuel: f.fuel, gust: gust * 1.2, wind: -1,
        ghost: landed ? null : { x: clamp(f.x + f.vx * 0.12, 0.2, 0.85), ok: Math.abs(f.x + f.vx * 0.12 - 0.5) < 0.12 && f.vy < 1.6, bend: f.vx * 0.04 },
        gauges: { vy: f.vy, vx: f.vx, tilt: f.ang, wind: gust > 0.3 ? 4 : -1, gust: gust > 0.3 },
        press: { l: t > 2.8 && t < 3.6, r: t > 4.0 && t < 4.6, t: f.thrust },
        lights: landed ? clamp((t - 6.6) / 1.2, 0, 1) : null,
        finish: t > 7.0 ? "win" : null,
      };
      if (gust > 0.3) sc.juice = { x: 0.24, y: 0.34, txt: "GUST", col: C.amber };
      if (landed && t > 6.75) sc.juice = { x: 0.5, y: 0.6 - 0.04 * span(t, 6.75, 7.6), txt: "+38", sub: "SOFT & CENTRAL", col: C.gold };
    } else sc = scene(state, t);
    const L = sc.L, fin = !!sc.finish && state !== "clip";
    return {
      name: "Touchdown",
      score: sc.score,
      timer: sc.timer,
      secs: sc.secs,
      fieldClass: "",
      finish: sc.finish,
      band: fin ? 0 : innerHeight < 700 ? 84 : 96,
      pills: [["Pad", `${sc.pad}/${L.pads}`, "acc"], "sp", [L.nm, null]],
      world: (w, hh) => worldSvg(w, hh, sc),
      controls: fin ? null : controls(sc.press),
      overlay(field, w, hh) {
        if (sc.hint) {
          field.append(h("div", { class: "td-hint", style: { top: sc.hint.y * 100 + "%" } },
            sc.hint.lines.map(([a, b, c]) => h("span", {}, a, h("b", {}, b), c))));
        }
        if (sc.juice) {
          const j = sc.juice;
          field.append(h("div", { class: "juice", style: { left: j.x * w + "px", top: j.y * hh + "px", color: j.col, fontFamily: PX, fontSize: j.sub ? "22px" : "13px" } }, j.txt));
          if (j.sub) field.append(h("div", { class: "juice", style: { left: j.x * w + "px", top: j.y * hh + 26 + "px", color: C.white, fontFamily: PX, fontSize: "11px" } }, j.sub));
        }
      },
      run: sc.run,
    };
  },
});
