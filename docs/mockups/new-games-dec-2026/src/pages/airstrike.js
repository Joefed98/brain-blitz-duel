// title: Air Strike (mockup)
// captions: {"start":"Serve ready: mallet under the thumb, pillars, a lit goal slot.","play-a":"Banking off the left rail past the pillars; the pad lights up.","play-b":"Sliding wall mid-beat: the puck aims for the open side.","win":"16 goals, 188: flare at the goal slot, the table lit, run card.","loss":"5 goals, 3 pucks past the line: table dims, back line red.","easy":"Easy: wide goal, still pillars, 2 pads, 1 puck.","normal":"Normal: medium goal, pillars and a slow wall, 3 pads.","hard":"Hard: narrow goal, a shield with side gaps, 4 pads.","expert":"Expert: narrow goal, everything moving, 2 pucks."}
// Air Strike (Sports). An air hockey table seen from above, filling the screen: a cabinet deck at the top (the pills sit on it),
// the goal slot in the top rail, my back line and slot at the foot, a lit blue surface with air holes and markings, barriers
// that cast shadows, and a gold mallet under the thumb. Everything is drawn from one geometry (the playfield rectangle).
const LV = {
  easy: { gw: 0.5, pads: [[-1, 0.36], [1, 0.54]], pillars: [[0.3, 0.38], [0.7, 0.38]], wall: null, shield: null, pucks: 1, moving: false },
  normal: { gw: 0.4, pads: [[-1, 0.275], [1, 0.46], [-1, 0.66]], pillars: [[0.3, 0.42], [0.7, 0.42]], wall: { y: 0.15, w: 0.3, x: 0.4, ghosts: [0.3, 0.2] }, shield: null, pucks: 1, moving: false },
  hard: { gw: 0.3, pads: [[-1, 0.3], [1, 0.42], [-1, 0.58], [1, 0.72]], pillars: [[0.28, 0.46], [0.72, 0.46]], wall: null, shield: { y: 0.17, w: 0.5 }, pucks: 1, moving: false },
  expert: { gw: 0.3, pads: [[-1, 0.3], [1, 0.42], [-1, 0.58], [1, 0.72]], pillars: [[0.3, 0.46], [0.7, 0.4]], wall: { y: 0.3, w: 0.26, x: 0.62, ghosts: [0.72, 0.82] }, shield: { y: 0.15, w: 0.5, ghosts: [-0.07, -0.14] }, pucks: 2, moving: true },
};
const RW = 14, DK = 50, RT = 20, RB = 24;
const f2 = (n) => Math.round(n * 100) / 100;
const lgrad = (id, x1, y1, x2, y2, stops, units) => s("linearGradient", { id, x1, y1, x2, y2, gradientUnits: units || "objectBoundingBox" }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const rgrad = (id, cx, cy, r, stops, fx, fy) => s("radialGradient", { id, cx, cy, r, fx: fx ?? cx, fy: fy ?? cy }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const blurF = (id, sd) => s("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: sd }));
const injectStyle = () => { const st = document.createElement("style"); st.textContent = `.runcard .rc-t b{white-space:normal;font-size:17px;line-height:20px;text-wrap:balance}.pills{gap:6px}.pill{padding:0 10px;gap:6px}`; document.head.append(st); };
injectStyle();

function table(w, h, C) {
  const svg = svgEl(w, h, "art"), defs = s("defs");
  svg.append(defs);
  const px = RW, py = DK + RT, pw = w - 2 * RW, ph = h - RB - py;
  const X = (fx) => px + fx * pw, Y = (fy) => py + fy * ph;
  const cx = w / 2, R = rng(C.seed || 7);
  const pr = pw * 0.042, mr = pw * 0.085, pillR = pw * 0.062;
  const win = C.finish === "win", loss = C.finish === "loss";
  const gw = C.gw * pw;
  defs.append(
    lgrad("as-deck", 0, 0, 0, 1, [[0, "#0b101c"], [0.7, "#121a2e"], [1, "#1c2742"]]),
    lgrad("as-rail", 0, 0, 1, 0, [[0, "#0d1322"], [0.55, "#1d2848"], [1, "#2f3f6e"]]),
    lgrad("as-railr", 0, 0, 1, 0, [[0, "#2f3f6e"], [0.45, "#1d2848"], [1, "#0d1322"]]),
    lgrad("as-railh", 0, 0, 0, 1, [[0, "#0d1322"], [0.5, "#1d2848"], [1, "#33437a"]]),
    lgrad("as-surf", 0, 0, 0, 1, [[0, "#115b8c"], [0.45, "#238abf"], [1, "#12598c"]]),
    rgrad("as-spot", 0.5, 0.42, 0.75, [[0, "#d9f6ff", win ? 0.5 : 0.34], [0.5, "#9fe0ff", 0.1], [1, "#7fd0ff", 0]]),
    lgrad("as-gloss", 0, 0, 1, 1, [[0, "#fff", 0.2], [0.34, "#fff", 0.04], [0.5, "#fff", 0], [1, "#fff", 0]]),
    lgrad("as-slot", 0, 0, 0, 1, [[0, "#010206"], [1, "#0b1830"]]),
    lgrad("as-steel", 0, 0, 0, 1, [[0, "#6b7aa6"], [0.5, "#3a4670"], [1, "#1b2240"]]),
    rgrad("as-puck", 0.38, 0.32, 0.8, [[0, "#ffb0b0"], [0.4, "#ff4a4a"], [1, "#a8122a"]]),
    rgrad("as-malb", 0.4, 0.34, 0.85, [[0, "#fff4cf"], [0.4, "#f0cf86"], [0.8, "#b8893a"], [1, "#6e4a14"]]),
    rgrad("as-malk", 0.38, 0.3, 0.85, [[0, "#fffdf0"], [0.35, "#f7dda0"], [1, "#c19444"]]),
    rgrad("as-pillar", 0.4, 0.34, 0.85, [[0, "#9aa8d4"], [0.5, "#4a5683"], [1, "#1a2140"]]),
    rgrad("as-green", 0.5, 0.5, 0.5, [[0, "#b8ff90", 0.9], [1, "#4cc24a", 0]]),
    s("pattern", { id: "as-air", width: 13, height: 13, patternUnits: "userSpaceOnUse" },
      s("circle", { cx: 3.25, cy: 3.25, r: 1.15, fill: "#06385c", opacity: 0.55 }), s("circle", { cx: 9.75, cy: 9.75, r: 1.15, fill: "#06385c", opacity: 0.55 }),
      s("circle", { cx: 3.25, cy: 2.85, r: 0.55, fill: "#bff0ff", opacity: 0.2 }), s("circle", { cx: 9.75, cy: 9.35, r: 0.55, fill: "#bff0ff", opacity: 0.2 })),
    s("pattern", { id: "as-net", width: 6, height: 6, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 0L6 6M6 0L0 6", stroke: "#5b6a9a", "stroke-width": 0.7, opacity: 0.55 })),
    s("clipPath", { id: "as-clip" }, s("rect", { x: px, y: py, width: pw, height: ph, rx: 6 })),
    blurF("as-b2", 2), blurF("as-b4", 4), blurF("as-b8", 8), blurF("as-b14", 14),
  );
  // cabinet and deck
  svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#as-deck)" }));
  svg.append(s("rect", { x: 0, y: DK - 3, width: w, height: 2, fill: "#4cc24a", opacity: win ? 0.95 : loss ? 0.2 : 0.7 }), s("rect", { x: 0, y: DK - 3, width: w, height: 6, fill: "#4cc24a", opacity: win ? 0.4 : 0.14, filter: "url(#as-b4)" }));
  // the playing surface
  const surf = s("g", { "clip-path": "url(#as-clip)" });
  surf.append(s("rect", { x: px, y: py, width: pw, height: ph, fill: "url(#as-surf)" }), s("rect", { x: px, y: py, width: pw, height: ph, fill: "url(#as-air)" }), s("rect", { x: px, y: py, width: pw, height: ph, fill: "url(#as-spot)" }), s("rect", { x: px, y: py, width: pw, height: ph, fill: "url(#as-gloss)" }));
  // markings: centre line, circle, creases, face-off dots, the decal
  const my = Y(0.5), mark = s("g", { fill: "none" });
  mark.append(s("line", { x1: px, y1: my, x2: px + pw, y2: my, stroke: "#ff5a6e", "stroke-width": 4, opacity: 0.85 }), s("line", { x1: px, y1: my, x2: px + pw, y2: my, stroke: "#ff9aa8", "stroke-width": 1.2, opacity: 0.9 }));
  mark.append(s("circle", { cx, cy: my, r: pw * 0.17, stroke: "#eaf8ff", "stroke-width": 2.4, opacity: 0.55 }), s("circle", { cx, cy: my, r: 6, fill: "#ff5a6e", opacity: 0.9 }));
  mark.append(s("path", { d: `M${f2(cx - gw * 0.78)} ${f2(py)}A${f2(gw * 0.78)} ${f2(gw * 0.78)} 0 0 0 ${f2(cx + gw * 0.78)} ${f2(py)}`, stroke: "#eaf8ff", "stroke-width": 2.4, opacity: 0.6 }));
  mark.append(s("path", { d: `M${f2(cx - gw * 0.78)} ${f2(py + ph)}A${f2(gw * 0.78)} ${f2(gw * 0.78)} 0 0 1 ${f2(cx + gw * 0.78)} ${f2(py + ph)}`, stroke: "#eaf8ff", "stroke-width": 2.4, opacity: 0.6 }));
  for (const [fx, fy] of [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8]]) mark.append(s("circle", { cx: X(fx), cy: Y(fy), r: 4.5, fill: "#ff5a6e", opacity: 0.7 }));
  surf.append(mark);
  surf.append(s("text", { x: cx, y: my + pw * 0.17 + 38, "text-anchor": "middle", "font-size": 25, "font-weight": 900, "letter-spacing": 7, fill: "#eaf8ff", opacity: 0.3, style: "font-stretch:125%" }, "AIR HOCKEY"));
  // the pads' glow on the table, then barrier shadows
  for (const [sd, fy, st] of C.pads) {
    const x0 = sd < 0 ? px : px + pw, y0 = Y(fy);
    surf.append(s("ellipse", { cx: x0, cy: y0, rx: 44, ry: 44, fill: "url(#as-green)", opacity: st === "hit" ? 0.35 : 0.6 }));
  }
  svg.append(surf);
  // the rails: bevelled, with a lit green strip on their inner edge
  const rails = s("g");
  rails.append(
    s("rect", { x: 0, y: DK, width: RW, height: h - DK, fill: "url(#as-rail)" }), s("rect", { x: w - RW, y: DK, width: RW, height: h - DK, fill: "url(#as-railr)" }),
    s("rect", { x: 0, y: DK, width: w, height: RT, fill: "url(#as-railh)" }), s("rect", { x: 0, y: h - RB, width: w, height: RB, fill: "url(#as-railh)" }),
    s("rect", { x: px - 1.5, y: py, width: 1.5, height: ph, fill: "#9fb6ec", opacity: 0.55 }), s("rect", { x: px + pw, y: py, width: 1.5, height: ph, fill: "#9fb6ec", opacity: 0.55 }),
    s("rect", { x: px, y: py - 1.5, width: pw, height: 1.5, fill: "#9fb6ec", opacity: 0.55 }),
  );
  const led = loss ? "#ff3b5c" : "#6dff6a";
  rails.append(s("rect", { x: px - 3.5, y: py, width: 2, height: ph, fill: led, opacity: loss ? 0.5 : win ? 1 : 0.8 }), s("rect", { x: px + pw + 1.5, y: py, width: 2, height: ph, fill: led, opacity: loss ? 0.5 : win ? 1 : 0.8 }),
    s("rect", { x: px - 6, y: py, width: 7, height: ph, fill: led, opacity: win ? 0.45 : 0.15, filter: "url(#as-b4)" }), s("rect", { x: px + pw - 1, y: py, width: 7, height: ph, fill: led, opacity: win ? 0.45 : 0.15, filter: "url(#as-b4)" }));
  svg.append(rails);
  // the goal slot in the top rail (net, posts, lit lip) and my slot at the foot
  const slot = (y0, hh, lit, col) => {
    const g = s("g");
    g.append(s("rect", { x: cx - gw / 2, y: y0, width: gw, height: hh, fill: "url(#as-slot)" }), s("rect", { x: cx - gw / 2, y: y0, width: gw, height: hh, fill: "url(#as-net)" }));
    for (const sd of [-1, 1]) g.append(s("rect", { x: cx + sd * gw / 2 - (sd < 0 ? 9 : 0), y: y0 - 2, width: 9, height: hh + 4, rx: 3, fill: "url(#as-steel)", stroke: "#0a0e1c", "stroke-width": 1 }), s("rect", { x: cx + sd * gw / 2 - (sd < 0 ? 7 : -2), y: y0, width: 5, height: 2, rx: 1, fill: "#cfdcff", opacity: 0.7 }));
    return g;
  };
  svg.append(slot(DK + 1, RT + 6, true));
  const foot = slot(h - RB + 2, RB, false);
  svg.append(foot);
  const lipTop = s("g");
  lipTop.append(s("rect", { x: cx - gw / 2 + 9, y: py + 2, width: gw - 18, height: 3, rx: 1.5, fill: win ? "#fff7c8" : "#6dff6a", opacity: win ? 1 : 0.9 }), s("rect", { x: cx - gw / 2, y: py - 6, width: gw, height: 16, fill: win ? "#fff7c8" : "#6dff6a", opacity: win ? 0.6 : 0.28, filter: "url(#as-b4)" }));
  svg.append(lipTop);
  const lipBot = s("g");
  lipBot.append(s("rect", { x: cx - gw / 2 + 9, y: h - RB - 2, width: gw - 18, height: 3, rx: 1.5, fill: loss ? "#ff3b5c" : "#ff8a96", opacity: loss ? 1 : 0.55 }));
  if (loss) lipBot.append(s("rect", { x: px, y: h - RB - 5, width: pw, height: 5, fill: "#ff3b5c", opacity: 0.95 }), s("rect", { x: px, y: h - RB - 40, width: pw, height: 46, fill: "#ff3b5c", opacity: 0.4, filter: "url(#as-b14)" }));
  else lipBot.append(s("rect", { x: px, y: h - RB - 2, width: pw, height: 2, fill: "#ff8a96", opacity: 0.35 }));
  svg.append(lipBot);
  // pads on the rails: lit green when waiting, dim with a gold ring when hit
  for (const [sd, fy, st] of C.pads) {
    const x0 = sd < 0 ? px - 10 : px + pw + 1, y0 = Y(fy), g = s("g");
    const hit = st === "hit";
    g.append(s("rect", { x: x0, y: y0 - 22, width: 9, height: 44, rx: 4, fill: hit ? "#1c4a2c" : "#8bff72", stroke: hit ? "#ffe3a0" : "#eaffd8", "stroke-width": 1.5 }));
    if (!hit) g.append(s("rect", { x: x0 - 3, y: y0 - 26, width: 15, height: 52, rx: 6, fill: "#6dff6a", opacity: 0.45, filter: "url(#as-b4)" }));
    const ax = sd < 0 ? x0 + 14 : x0 - 5;
    g.append(s("path", { d: `M${f2(ax - sd * 3)} ${f2(y0 - 8)}L${f2(ax + sd * 6)} ${f2(y0)}L${f2(ax - sd * 3)} ${f2(y0 + 8)}`, stroke: hit ? "#ffe3a0" : "#eaffd8", "stroke-width": 2.6, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: hit ? 0.9 : 0.8 }));
    if (hit) g.append(s("circle", { cx: sd < 0 ? px + 6 : px + pw - 6, cy: y0, r: 17, fill: "none", stroke: "#ffe3a0", "stroke-width": 2.5, opacity: 0.8 }), s("circle", { cx: sd < 0 ? px + 6 : px + pw - 6, cy: y0, r: 27, fill: "none", stroke: "#ffe3a0", "stroke-width": 1.4, opacity: 0.4 }));
    svg.append(g);
  }
  // barriers
  const bar = s("g");
  const pillar = (fx, fy, ghosts) => {
    const x = X(fx), y = Y(fy);
    if (ghosts) for (const gp of ghosts) bar.append(s("circle", { cx: X(gp[0]), cy: Y(gp[1]), r: pillR, fill: "#5a6aa0", opacity: 0.25 }), s("circle", { cx: X(gp[0]), cy: Y(gp[1]), r: pillR, fill: "none", stroke: "#ffb547", "stroke-width": 2, opacity: 0.3 }));
    bar.append(s("ellipse", { cx: x + 5, cy: y + 9, rx: pillR * 1.08, ry: pillR * 0.95, fill: "#02111f", opacity: 0.55, filter: "url(#as-b4)" }));
    bar.append(s("circle", { cx: x, cy: y, r: pillR + 4, fill: "#ffb547", opacity: 0.3, filter: "url(#as-b4)" }), s("circle", { cx: x, cy: y, r: pillR, fill: "url(#as-pillar)", stroke: "#ffb547", "stroke-width": 3 }), s("circle", { cx: x, cy: y, r: pillR * 0.58, fill: "url(#as-steel)", stroke: "#0a0e1c", "stroke-width": 1 }), s("ellipse", { cx: x - pillR * 0.22, cy: y - pillR * 0.28, rx: pillR * 0.26, ry: pillR * 0.15, fill: "#fff", opacity: 0.55, transform: `rotate(-30 ${f2(x - pillR * 0.22)} ${f2(y - pillR * 0.28)})` }));
  };
  const hazard = (g, x0, y0, ww, hh) => {
    const id = "as-hz" + Math.round(x0 + y0 * 3);
    defs.append(s("clipPath", { id }, s("rect", { x: x0, y: y0, width: ww, height: hh, rx: 4 })));
    const c = s("g", { "clip-path": `url(#${id})` });
    c.append(s("rect", { x: x0, y: y0, width: ww, height: hh, fill: "#262f52" }));
    for (let k = -2; k < ww / 12 + 2; k++) c.append(s("polygon", { points: `${f2(x0 + k * 12)},${y0 + hh} ${f2(x0 + k * 12 + 6)},${y0 + hh} ${f2(x0 + k * 12 + 6 + hh)},${y0} ${f2(x0 + k * 12 + hh)},${y0}`, fill: "#ffb547" }));
    c.append(s("rect", { x: x0, y: y0, width: ww, height: 3, fill: "#fff", opacity: 0.3 }));
    g.append(c, s("rect", { x: x0, y: y0, width: ww, height: hh, rx: 4, fill: "none", stroke: "#0a0e1c", "stroke-width": 1.4 }));
  };
  const wallPiece = (fx, fy, fw, alpha) => {
    const x = X(fx - fw / 2), y = Y(fy) - 8, ww = fw * pw, g = s("g", { opacity: alpha });
    g.append(s("rect", { x: x + 4, y: y + 9, width: ww, height: 16, rx: 5, fill: "#02111f", opacity: 0.5, filter: "url(#as-b4)" }));
    hazard(g, x, y, ww, 16);
    for (const ex of [x, x + ww]) g.append(s("circle", { cx: ex, cy: y + 8, r: 7, fill: "url(#as-pillar)", stroke: "#ffb547", "stroke-width": 2 }));
    bar.append(g);
  };
  const track = (fy) => bar.append(s("rect", { x: px + 6, y: Y(fy) - 3, width: pw - 12, height: 6, rx: 3, fill: "#04223a", opacity: 0.85 }), s("rect", { x: px + 6, y: Y(fy) - 3, width: pw - 12, height: 1.5, fill: "#fff", opacity: 0.18 }));
  if (C.wall) {
    track(C.wall.y);
    if (C.wall.ghosts && C.moving !== false) for (let i = C.wall.ghosts.length - 1; i >= 0; i--) wallPiece(C.wall.ghosts[i], C.wall.y, C.wall.w, 0.22 - i * 0.07);
    wallPiece(C.wall.x, C.wall.y, C.wall.w, 1);
    // arrows at the track's two ends: it slides
    for (const sd of [-1, 1]) { const ax = sd < 0 ? px + 14 : px + pw - 14, ay = Y(C.wall.y); bar.append(s("path", { d: `M${f2(ax - sd * 4)} ${f2(ay - 6)}L${f2(ax + sd * 4)} ${f2(ay)}L${f2(ax - sd * 4)} ${f2(ay + 6)}`, fill: "none", stroke: "#ffb547", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.9 })); }
  }
  if (C.shield) {
    const sy = Y(C.shield.y), sw = C.shield.w * pw;
    const sh = (fx, a) => {
      const x0 = X(fx) - sw / 2, x1 = X(fx) + sw / 2, d = `M${f2(x0)} ${f2(sy + 12)}Q${f2(X(fx))} ${f2(sy - 22)} ${f2(x1)} ${f2(sy + 12)}`;
      const g = s("g", { opacity: a });
      g.append(s("path", { d, stroke: "#02111f", "stroke-width": 14, fill: "none", opacity: 0.4, transform: "translate(5 8)", filter: "url(#as-b4)" }), s("path", { d, stroke: "#9efff0", "stroke-width": 16, fill: "none", opacity: 0.3, filter: "url(#as-b4)" }), s("path", { d, stroke: "#bdfff4", "stroke-width": 9, fill: "none", opacity: 0.55, "stroke-linecap": "round" }), s("path", { d, stroke: "#ffffff", "stroke-width": 2.4, fill: "none", "stroke-linecap": "round", opacity: 0.95, transform: "translate(0 -2)" }));
      for (const ex of [x0, x1]) g.append(s("circle", { cx: ex, cy: sy + 12, r: 8, fill: "url(#as-pillar)", stroke: "#9efff0", "stroke-width": 2.4 }), s("circle", { cx: ex, cy: sy + 12, r: 3, fill: "#d8fff8" }));
      bar.append(g);
    };
    if (C.shield.ghosts) for (let i = C.shield.ghosts.length - 1; i >= 0; i--) sh(0.5 + C.shield.ghosts[i], 0.2 - i * 0.06);
    sh(0.5 + (C.shield.dx || 0), 1);
  }
  for (const p of C.pillars || []) pillar(p[0], p[1], C.moving ? [[p[0] + 0.07, p[1] - 0.03], [p[0] + 0.14, p[1] - 0.06]].map((q) => [q[0], q[1]]) : null);
  svg.append(bar);
  // the bank-shot path: faint, dashed, with a bounce marker
  if (C.bank) {
    const pts = C.bank.map(([a, b]) => [a, b]);
    svg.append(s("polyline", { points: pts.map((p) => f2(p[0]) + "," + f2(p[1])).join(" "), stroke: "#fff", "stroke-width": 2.2, "stroke-dasharray": "2 8", "stroke-linecap": "round", fill: "none", opacity: 0.6 }));
    if (C.bounce) svg.append(s("circle", { cx: C.bounce[0], cy: C.bounce[1], r: 6, fill: "none", stroke: "#fff", "stroke-width": 2, opacity: 0.7 }));
    const e = pts[pts.length - 1], q = pts[pts.length - 2], an = Math.atan2(e[1] - q[1], e[0] - q[0]);
    svg.append(s("path", { d: `M${f2(e[0] - Math.cos(an - 0.5) * 12)} ${f2(e[1] - Math.sin(an - 0.5) * 12)}L${f2(e[0])} ${f2(e[1])}L${f2(e[0] - Math.cos(an + 0.5) * 12)} ${f2(e[1] - Math.sin(an + 0.5) * 12)}`, stroke: "#fff", "stroke-width": 2.4, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.7 }));
  }
  // pucks: air cushion, trail along the shot, shadow, the puck
  const puck = (x, y, trail, o = {}) => {
    const g = s("g", { opacity: o.alpha == null ? 1 : o.alpha });
    if (trail) for (let i = trail.length - 1; i >= 0; i--) { const t = i / trail.length; g.append(s("circle", { cx: trail[i][0], cy: trail[i][1], r: pr * (1 - t * 0.55), fill: "#ff6a6a", opacity: 0.32 * (1 - t) })); }
    g.append(s("ellipse", { cx: x, cy: y, rx: pr * 2.1, ry: pr * 2.1, fill: "#bff0ff", opacity: o.sunk ? 0 : 0.18, filter: "url(#as-b4)" }), s("ellipse", { cx: x + 2.5, cy: y + 5, rx: pr * 1.08, ry: pr * 0.95, fill: "#02111f", opacity: 0.55, filter: "url(#as-b2)" }));
    g.append(s("circle", { cx: x, cy: y + 2, r: pr, fill: "#7a0f20" }), s("circle", { cx: x, cy: y, r: pr, fill: "url(#as-puck)", stroke: "#fff", "stroke-width": 1.4, "stroke-opacity": 0.65 }), s("circle", { cx: x, cy: y, r: pr * 0.62, fill: "none", stroke: "#ffe0e0", "stroke-width": 1.8, opacity: 0.75 }), s("ellipse", { cx: x - pr * 0.3, cy: y - pr * 0.4, rx: pr * 0.32, ry: pr * 0.16, fill: "#fff", opacity: 0.8, transform: `rotate(-30 ${f2(x - pr * 0.3)} ${f2(y - pr * 0.4)})` }));
    svg.append(g);
  };
  for (const p of C.pucks) puck(p.x, p.y, p.trail, p);
  // my mallet, under the thumb in my half
  if (C.mallet) {
    const [mx, my2] = C.mallet, g = s("g");
    if (C.thumb) g.append(s("circle", { cx: mx, cy: my2, r: mr * 1.75, fill: "#fff", opacity: 0.1 }), s("circle", { cx: mx, cy: my2, r: mr * 1.75, fill: "none", stroke: "#fff", "stroke-width": 1.5, "stroke-dasharray": "3 6", opacity: 0.5 }));
    g.append(s("ellipse", { cx: mx + 6, cy: my2 + 11, rx: mr * 1.05, ry: mr * 0.95, fill: "#02111f", opacity: 0.55, filter: "url(#as-b4)" }), s("circle", { cx: mx, cy: my2, r: mr, fill: "url(#as-malb)", stroke: "#6e4a14", "stroke-width": 1.5 }), s("circle", { cx: mx, cy: my2, r: mr * 0.8, fill: "none", stroke: "#fff1c8", "stroke-width": 1.4, opacity: 0.5 }), s("circle", { cx: mx, cy: my2, r: mr * 0.56, fill: "#8a5f18", opacity: 0.6 }), s("circle", { cx: mx - 1, cy: my2 - 2, r: mr * 0.52, fill: "url(#as-malk)", stroke: "#a87a2a", "stroke-width": 1 }), s("ellipse", { cx: mx - mr * 0.18, cy: my2 - mr * 0.26, rx: mr * 0.2, ry: mr * 0.11, fill: "#fff", opacity: 0.85, transform: `rotate(-30 ${f2(mx - mr * 0.18)} ${f2(my2 - mr * 0.26)})` }));
    svg.append(g);
  }
  // finish dressing
  if (win) {
    const fx = s("g");
    fx.append(s("ellipse", { cx, cy: py + 10, rx: pw * 0.55, ry: ph * 0.2, fill: "#fff7c8", opacity: 0.5, filter: "url(#as-b14)" }), s("ellipse", { cx, cy: py + 6, rx: gw * 0.62, ry: 36, fill: "#ffffff", opacity: 0.55, filter: "url(#as-b8)" }));
    for (let i = 0; i < 9; i++) { const a = (-0.8 + (i / 8) * 1.6), l = ph * (0.32 + R() * 0.16); fx.append(s("polygon", { points: `${f2(cx)},${f2(py + 4)} ${f2(cx + Math.sin(a - 0.05) * l)},${f2(py + 4 + Math.cos(a - 0.05) * l)} ${f2(cx + Math.sin(a + 0.05) * l)},${f2(py + 4 + Math.cos(a + 0.05) * l)}`, fill: "#fff7c8", opacity: 0.11 })); }
    for (let i = 0; i < 44; i++) { const a = R() * 3.14, r = 20 + R() * pw * 0.5; fx.append(s("circle", { cx: cx + Math.cos(a) * r * 1.2, cy: py + 6 + Math.sin(a) * r * 1.1, r: 1.4 + R() * 2.6, fill: ["#fff7c8", "#6dff6a", "#ffd27a", "#9efff0"][i % 4], opacity: 0.85 })); }
    svg.append(fx);
  }
  if (loss) svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "#050816", opacity: 0.5 }), s("rect", { x: 0, y: h - 300, width: w, height: 300, fill: "url(#as-redglow)" }));
  defs.append(lgrad("as-redglow", 0, 0, 0, 1, [[0, "#ff3b5c", 0], [1, "#ff3b5c", 0.55]]), rgrad("as-vig", 0.5, 0.5, 0.75, [[0.6, "#03050c", 0], [1, "#03050c", 0.42]]));
  svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#as-vig)", "pointer-events": "none" }));
  return svg;
}

/* ───────── geometry shared by the states ───────── */
const geo = (w, h) => { const px = RW, py = DK + RT, pw = w - 2 * RW, ph = h - RB - py; return { px, py, pw, ph, X: (a) => px + a * pw, Y: (a) => py + a * ph, cx: w / 2 }; };
const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const trailOf = (pts, n, gap) => { // sample points back along the polyline (newest first) every `gap` px
  const out = []; let need = gap, i = pts.length - 1;
  let cur = pts[i];
  while (out.length < n && i > 0) {
    const a = pts[i], b = pts[i - 1], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (d < need) { need -= d; i--; cur = b; continue; }
    cur = lerpP(a, b, need / d); out.push(cur); pts = pts.slice(0, i).concat([cur]); i = pts.length - 1; need = gap;
  }
  return out;
};

page({
  kind: "arcade",
  grp: "sports",
  render(state) {
    const lv = isLevel(state) ? state : "normal";
    const L = LV[lv];
    const SC = { start: [0, 0.02], "play-a": [27, 0.1], "play-b": [74, 0.4], win: [188, 1], loss: [56, 1] };
    const [score, progress] = SC[state] || [0, 0.02];
    return {
      name: "Air Strike",
      sub: "Sports, practice",
      score,
      progress,
      world: (w, h) => {
        const G = geo(w, h), { X, Y, px, py, pw, ph, cx } = G;
        const C = { gw: L.gw, pads: L.pads.map(([s_, y]) => [s_, y, "lit"]), pillars: L.pillars, wall: L.wall, shield: L.shield, moving: L.moving, pucks: [], mallet: [cx, Y(0.8)], thumb: true, seed: 7 };
        if (state === "start") {
          C.pillars = [[0.3, 0.38], [0.7, 0.38], [0.5, 0.2]]; C.wall = null;
          C.pucks = [{ x: cx, y: Y(0.64) }]; C.mallet = [cx, Y(0.8)];
        } else if (state === "play-a") {
          C.pillars = [[0.34, 0.38], [0.66, 0.38], [0.5, 0.2]]; C.wall = null;
          const P0 = [X(0.5), Y(0.6)], T = [X(0.42), py + 4], wx = px + pw * 0.036;
          const Tm = [2 * wx - T[0], T[1]], t = (P0[0] - wx) / (P0[0] - Tm[0]);
          const B = [wx, P0[1] + (Tm[1] - P0[1]) * t];
          const pos = lerpP(B, T, 0.34);
          C.pads[0][2] = "hit"; C.pads[0][1] = (B[1] - py) / ph;
          C.bank = [pos, T]; C.bounce = B;
          C.pucks = [{ x: pos[0], y: pos[1], trail: trailOf([P0, B, pos], 9, 17) }];
          C.mallet = [X(0.47), Y(0.73)];
        } else if (state === "play-b") {
          C.pillars = []; C.wall = { y: 0.16, w: 0.3, x: 0.36, ghosts: [0.27, 0.18] };
          C.pads = [[-1, 0.275, "hit"], [1, 0.46, "lit"], [-1, 0.66, "lit"]];
          const P0 = [X(0.74), Y(0.64)], T = [X(0.62), py + 4], pos = lerpP(P0, T, 0.58);
          C.bank = [pos, T];
          C.pucks = [{ x: pos[0], y: pos[1], trail: trailOf([P0, pos], 8, 16) }];
          C.mallet = [X(0.7), Y(0.7)];
        } else if (state === "win") {
          C.pillars = []; C.wall = null; C.finish = "win"; C.thumb = false;
          C.pads = [[-1, 0.275, "hit"], [1, 0.46, "hit"], [-1, 0.66, "lit"]];
          C.pucks = [{ x: cx + gw(L, pw) * 0.1, y: py + 11, sunk: true, alpha: 1 }];
          C.mallet = [X(0.56), Y(0.66)];
        } else if (state === "loss") {
          C.pillars = []; C.wall = null; C.finish = "loss"; C.thumb = false;
          C.pads = [[-1, 0.275, "hit"], [1, 0.46, "lit"], [-1, 0.66, "lit"]];
          const A = [X(0.46), Y(0.55)], B = [X(0.5), Y(0.86)];
          C.bank = [A, B];
          C.pucks = [{ x: A[0], y: A[1], trail: trailOf([[X(0.4), Y(0.3)], A], 6, 15) }];
          C.mallet = [X(0.8), Y(0.36)];
        } else {
          // the four levels at the start of a round: serve ready, barriers as that level deals them
          C.pillars = L.pillars; C.wall = L.wall; C.shield = L.shield;
          C.pucks = [{ x: cx, y: Y(0.64) }];
          if (L.pucks === 2) C.pucks = [{ x: X(0.36), y: Y(0.62) }, { x: X(0.66), y: Y(0.55), trail: trailOf([[X(0.74), Y(0.7)], [X(0.66), Y(0.55)]], 5, 13) }];
          C.mallet = [cx, Y(0.8)];
          if (lv === "normal") C.wall = { y: 0.14, w: 0.3, x: 0.4, ghosts: [0.31, 0.22] };
        }
        return table(w, h, C);
      },
      overlay: (world, w, h) => {
        const mk = (items) => { const d = h0("div", { class: "pills" }); for (const it of items) d.append(h0("span", { class: "pill " + (it[3] || "") }, it[0], h0("b", { class: it[2] || "" }, it[1]))); return d; };
        const P = pillSets(state, lv);
        world.append(mk(P));
        const j = (txt, x, y, col) => world.append(h0("div", { class: "juice", style: { left: x, top: y, color: col } }, txt));
        const G = geo(w, h);
        if (state === "start") world.append(h0("div", { class: "ctl ctl-hint", style: { left: "0", right: "0", bottom: "32px" } }, "Drag your mallet, hit the puck up the table"));
        if (state === "play-a") { j("Pad", "20%", `${Math.round(G.Y(0.275) + 34)}px`, "#eaffd8"); world.append(h0("div", { class: "ctl ctl-hint", style: { left: "0", right: "0", bottom: "32px" } }, "Drag your mallet")); }
        if (state === "play-b") { j("Next goal ×2", "34%", `${Math.round(G.Y(0.275) + 34)}px`, "#ffe3a0"); world.append(h0("div", { class: "ctl ctl-hint", style: { left: "0", right: "0", bottom: "32px" } }, "Drag your mallet")); }
        if (state === "win") j("Goal", "50%", `${Math.round(G.py + 78)}px`, "#fff7c8");
        if (isLevel(state)) world.append(h0("div", { class: "ctl ctl-hint", style: { left: "0", right: "0", bottom: "32px" } }, "Drag your mallet"));
      },
      run: runFor(state),
    };
  },
});
function gw(L, pw) { return L.gw * pw; }
const h0 = h;
function pillSets(state, lv) {
  const L = LV[lv];
  const n = L.pads.length;
  if (state === "start") return [["Setup", "1/4"], ["Goals", "0"], ["Pads", `0/${n}`], ["", "0:15", "", "gold"]];
  if (state === "play-a") return [["Setup", "1/4"], ["Goals", "3"], ["Pads", "1/3"], ["", "0:09"]];
  if (state === "play-b") return [["Setup", "2/4"], ["Goals", "7"], ["Pads", "4/6"], ["", "0:06", "warn"]];
  if (state === "win") return [["Setup", "4/4"], ["Goals", "16", "good"], ["Pads", "10/12"], ["", "0:00"]];
  if (state === "loss") return [["Setup", "4/4"], ["Goals", "5"], ["Pads", "4/12"], ["", "0:00", "bad", "bad"]];
  return [["Setup", "1/4"], ["Goals", "0"], ["Pads", `0/${n}`], ["", "0:15", "", "gold"]];
}
function runFor(state) {
  if (state === "win") return { win: true, title: "16 goals, 6 in a row", sub: "No puck past your line", score: "188", stats: [["120", "Goals"], ["34", "Pads"], ["19", "Streak"], ["15", "Clean"]] };
  if (state === "loss") return { win: false, title: "5 goals, 3 pucks lost", sub: "Three got past your back line", score: "56", stats: [["38", "Goals"], ["12", "Pads"], ["6", "Streak"], ["0", "Clean"]] };
  return null;
}
