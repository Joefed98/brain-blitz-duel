// title: Puck Rush (mockup)
// captions: {"start":"Puck on the spot, the keeper bot centred: its cyan ring is its reach, the gold lip is the open goal.","play-a":"Wind-up: pull back to aim. The keeper reads the straight line; the bank off the left rail goes the other way.","play-b":"A straight shot into the keeper's reach: Saved. The rebound comes back for a one-timer. Red countdown.","win":"10th goal: the lamp, the net and the rails light gold; the keeper is left on the wrong side.","loss":"Time up on 6 of 10: the keeper holds the last puck, the goal lamp red, the table dims.","reveal":"Reveal: every shot drawn on the finished table, goals in gold, saves in cyan, the best bank marked.","easy":"Easy: wide goal, slow keeper with a short reach, 8 goals.","normal":"Normal: medium goal, keeper reach a bit wider, 10 goals.","hard":"Hard: narrower goal, quicker keeper, a pillar in front of the goal.","expert":"Expert: narrow goal, quick keeper with a long reach, two pillars and a sliding bar.","clip":"Clip: wind-up, a bank off the left rail wrong-foots the keeper, goal; then a straight one-timer is saved."}
// Puck Rush (Sports; was "Air Strike"). An air hockey table seen from above, filling the field. At the top a keeper bot
// mallet patrols the goal on a short track; its dashed cyan ring is how far it can reach before a shot arrives, and the
// goal lip lights gold where the keeper cannot get to. You play from your half with the gold mallet: drag back from the
// puck to wind up (the aim line shows the path, banks included) and let go to shoot. The keeper reads the puck's line
// and moves to meet it, so the skill is the bank that sends it the wrong way, and the one-timer while it is still out of
// position. Everything is drawn from one geometry (the playfield rectangle).
const LV = {
  easy: { gw: 0.54, reach: 0.05, kr: 0.068, target: 8, pillars: [], bar: null },
  normal: { gw: 0.46, reach: 0.08, kr: 0.072, target: 10, pillars: [], bar: null },
  hard: { gw: 0.4, reach: 0.1, kr: 0.076, target: 10, pillars: [[0.5, 0.32]], bar: null },
  expert: { gw: 0.34, reach: 0.12, kr: 0.078, target: 12, pillars: [[0.3, 0.36], [0.7, 0.36]], bar: { y: 0.55, w: 0.28, x: 0.42, ghosts: [0.52, 0.62] } },
};
const LVN = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" };
const RW = 12, DK = 48, RT = 18, RB = 16;
const KY = 0.075; // keeper track, share of the play height
const f2 = (n) => Math.round(n * 100) / 100;
const CY = "#5ee6ff", GOLD = "#ffd98a";
const lgrad = (id, x1, y1, x2, y2, stops) => s("linearGradient", { id, x1, y1, x2, y2 }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const rgrad = (id, cx, cy, r, stops) => s("radialGradient", { id, cx, cy, r }, stops.map(([o, c, a]) => s("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a })));
const blurF = (id, sd) => s("filter", { id, x: "-60%", y: "-60%", width: "220%", height: "220%" }, s("feGaussianBlur", { stdDeviation: sd }));
document.head.append(h("style", {}, `.pills{gap:6px}.pill{padding:0 10px;gap:6px}.pr-hint{font-size:13px;line-height:16px;font-weight:700;color:rgb(255 255 255 / .88);text-align:center;display:flex;align-items:center;gap:8px}.pr-hint i{width:18px;height:18px;border-radius:50%;border:2px solid #ffd98a;display:block;flex:none}.juice.sm{font-size:14px;font-weight:800}`));

/* ───────── geometry ───────── */
function geo(w, h, L) {
  const px = RW, py = DK + RT, pw = w - 2 * RW, ph = h - RB - py;
  const g = { w, h, px, py, pw, ph, cx: w / 2, X: (a) => px + a * pw, Y: (a) => py + a * ph };
  g.gw = L.gw * pw; g.kr = L.kr * pw; g.reach = g.kr + L.reach * pw; g.ky = g.Y(KY);
  g.pr = pw * 0.044; g.mr = pw * 0.08; g.pillR = pw * 0.055;
  g.gl = g.cx - g.gw / 2; g.gr = g.cx + g.gw / 2;
  g.kx = (a) => g.cx + a * (g.gw / 2); // keeper x from -1 (left post) to 1 (right post)
  return g;
}
// a bank off a side rail: from P to target T, bouncing off the left (-1) or right (1) rail
function bankPath(G, P, T, side) {
  const wx = side < 0 ? G.px + G.pr : G.px + G.pw - G.pr;
  const Tm = [2 * wx - T[0], T[1]], k = (P[0] - wx) / (P[0] - Tm[0]);
  return [P, [wx, P[1] + (Tm[1] - P[1]) * k], T];
}
const lerpP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const plen = (pts) => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
function along(pts, d) { // the point at distance d along a polyline
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l) return lerpP(a, b, l ? d / l : 0);
    d -= l;
  }
  return pts[pts.length - 1];
}
function trailBack(pts, d, n, gap) { const out = []; for (let i = 1; i <= n; i++) if (d - i * gap > 0) out.push(along(pts, d - i * gap)); return out; }

/* ───────── the table ─────────
   C: { L, keeper: { x (-1..1), eye ([dx, dy] read direction), ghosts: [x…], state: "idle"|"save"|"beaten"|"hold" },
        pucks: [{ x, y, trail, alpha }], mallet: [x, y], pull (wind-up anchor), aim (polyline), read (polyline), bounce,
        open (light the open goal), finish, netFlash 0..1, shots (reveal), seed } */
function table(w, h, C) {
  const L = C.L, G = geo(w, h, L), { px, py, pw, ph, cx, X, Y } = G;
  const svg = svgEl(w, h, "art"), defs = s("defs");
  svg.append(defs);
  const win = C.finish === "win", loss = C.finish === "loss", R = rng(C.seed || 11);
  defs.append(
    lgrad("pr-deck", 0, 0, 0, 1, [[0, "#070b14"], [1, "#111a2e"]]),
    lgrad("pr-railv", 0, 0, 1, 0, [[0, "#0a0f1c"], [0.6, "#18223e"], [1, "#2a3864"]]),
    lgrad("pr-railr", 0, 0, 1, 0, [[0, "#2a3864"], [0.4, "#18223e"], [1, "#0a0f1c"]]),
    lgrad("pr-railh", 0, 0, 0, 1, [[0, "#0a0f1c"], [0.5, "#18223e"], [1, "#2e3c6c"]]),
    lgrad("pr-surf", 0, 0, 0, 1, [[0, "#0a2c46"], [0.5, "#0f4266"], [1, "#0b3050"]]),
    rgrad("pr-spot", 0.5, 0.45, 0.7, [[0, "#bdefff", 0.24], [0.55, "#7fd0ff", 0.06], [1, "#7fd0ff", 0]]),
    rgrad("pr-goalglow", 0.5, 0, 0.9, [[0, GOLD, 0.65], [1, GOLD, 0]]),
    lgrad("pr-slot", 0, 0, 0, 1, [[0, "#010206"], [1, "#081428"]]),
    lgrad("pr-steel", 0, 0, 0, 1, [[0, "#6b7aa6"], [0.5, "#3a4670"], [1, "#1b2240"]]),
    rgrad("pr-puck", 0.38, 0.32, 0.8, [[0, "#ffb0b0"], [0.4, "#ff4a4a"], [1, "#a8122a"]]),
    rgrad("pr-malb", 0.4, 0.34, 0.85, [[0, "#fff4cf"], [0.4, "#f0cf86"], [0.8, "#b8893a"], [1, "#6e4a14"]]),
    rgrad("pr-malk", 0.38, 0.3, 0.85, [[0, "#fffdf0"], [0.35, "#f7dda0"], [1, "#c19444"]]),
    rgrad("pr-keep", 0.4, 0.32, 0.9, [[0, "#8a98c4"], [0.45, "#323c62"], [1, "#0c1124"]]),
    rgrad("pr-pillar", 0.4, 0.34, 0.85, [[0, "#9aa8d4"], [0.5, "#4a5683"], [1, "#1a2140"]]),
    rgrad("pr-vig", 0.5, 0.5, 0.75, [[0.6, "#03050c", 0], [1, "#03050c", 0.45]]),
    lgrad("pr-red", 0, 0, 0, 1, [[0, "#ff3b5c", 0.35], [0.4, "#ff3b5c", 0], [1, "#ff3b5c", 0]]),
    s("pattern", { id: "pr-air", width: 13, height: 13, patternUnits: "userSpaceOnUse" },
      s("circle", { cx: 3.25, cy: 3.25, r: 1.1, fill: "#031a2c", opacity: 0.7 }), s("circle", { cx: 9.75, cy: 9.75, r: 1.1, fill: "#031a2c", opacity: 0.7 }),
      s("circle", { cx: 3.25, cy: 2.85, r: 0.5, fill: "#bff0ff", opacity: 0.16 }), s("circle", { cx: 9.75, cy: 9.35, r: 0.5, fill: "#bff0ff", opacity: 0.16 })),
    s("pattern", { id: "pr-net", width: 6, height: 6, patternUnits: "userSpaceOnUse" }, s("path", { d: "M0 0L6 6M6 0L0 6", stroke: win ? "#ffe9b0" : "#5b6a9a", "stroke-width": 0.8, opacity: win ? 0.8 : 0.55 })),
    s("clipPath", { id: "pr-clip" }, s("rect", { x: px, y: py, width: pw, height: ph, rx: 6 })),
    blurF("pr-b2", 2), blurF("pr-b4", 4), blurF("pr-b8", 8), blurF("pr-b14", 14),
  );
  // cabinet deck (the pills sit on it) and the goal lamp in its middle
  svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#pr-deck)" }));
  const lampCol = win || C.lamp === "gold" ? GOLD : loss ? "#ff3b5c" : "#3a4670";
  svg.append(s("rect", { x: cx - 26, y: DK - 18, width: 52, height: 16, rx: 8, fill: "#0b1020", stroke: "#2a3864", "stroke-width": 1.2 }));
  if (lampCol !== "#3a4670") svg.append(s("ellipse", { cx, cy: DK - 10, rx: 46, ry: 18, fill: lampCol, opacity: 0.5, filter: "url(#pr-b8)" }));
  svg.append(s("rect", { x: cx - 20, y: DK - 15, width: 40, height: 10, rx: 5, fill: lampCol, opacity: lampCol === "#3a4670" ? 0.9 : 1 }), s("rect", { x: cx - 16, y: DK - 14, width: 18, height: 2.5, rx: 1.2, fill: "#fff", opacity: 0.45 }));
  // surface
  const surf = s("g", { "clip-path": "url(#pr-clip)" });
  surf.append(s("rect", { x: px, y: py, width: pw, height: ph, fill: "url(#pr-surf)" }), s("rect", { x: px, y: py, width: pw, height: ph, fill: "url(#pr-air)" }), s("rect", { x: px, y: py, width: pw, height: ph, fill: "url(#pr-spot)" }));
  // markings in the group green: centre line, circle, the goal crease and my crease, the shooting spot
  const my = Y(0.5), mk = s("g", { fill: "none" });
  mk.append(s("line", { x1: px, y1: my, x2: px + pw, y2: my, stroke: "#4cc24a", "stroke-width": 3, opacity: 0.7 }), s("circle", { cx, cy: my, r: pw * 0.16, stroke: "#c8f5ff", "stroke-width": 2, opacity: 0.32 }));
  const cr = G.gw * 0.62 + G.reach * 0.2;
  mk.append(s("path", { d: `M${f2(cx - cr)} ${f2(py)}A${f2(cr)} ${f2(cr * 0.9)} 0 0 0 ${f2(cx + cr)} ${f2(py)}`, stroke: "#c8f5ff", "stroke-width": 2, opacity: 0.38 }));
  mk.append(s("path", { d: `M${f2(cx - pw * 0.22)} ${f2(py + ph)}A${f2(pw * 0.22)} ${f2(pw * 0.2)} 0 0 1 ${f2(cx + pw * 0.22)} ${f2(py + ph)}`, stroke: "#c8f5ff", "stroke-width": 2, opacity: 0.32 }));
  mk.append(s("circle", { cx, cy: Y(0.72), r: 5, fill: "#4cc24a", opacity: 0.8 }));
  surf.append(mk);
  if (win) surf.append(s("rect", { x: px, y: py, width: pw, height: ph * 0.6, fill: "url(#pr-goalglow)" }));
  svg.append(surf);
  // rails with a lit strip on the inner edge (green; gold on a win; red on a loss)
  const led = win ? GOLD : loss ? "#ff3b5c" : "#6dff6a";
  svg.append(
    s("rect", { x: 0, y: DK, width: RW, height: h - DK, fill: "url(#pr-railv)" }), s("rect", { x: w - RW, y: DK, width: RW, height: h - DK, fill: "url(#pr-railr)" }),
    s("rect", { x: 0, y: DK, width: w, height: RT, fill: "url(#pr-railh)" }), s("rect", { x: 0, y: h - RB, width: w, height: RB, fill: "url(#pr-railh)" }),
    s("rect", { x: px - 3, y: py, width: 2, height: ph, fill: led, opacity: loss ? 0.55 : win ? 1 : 0.75 }), s("rect", { x: px + pw + 1, y: py, width: 2, height: ph, fill: led, opacity: loss ? 0.55 : win ? 1 : 0.75 }),
    s("rect", { x: px - 6, y: py, width: 7, height: ph, fill: led, opacity: win ? 0.5 : 0.15, filter: "url(#pr-b4)" }), s("rect", { x: px + pw - 1, y: py, width: 7, height: ph, fill: led, opacity: win ? 0.5 : 0.15, filter: "url(#pr-b4)" }),
  );
  // bounce flash on a rail
  if (C.bounce) svg.append(s("ellipse", { cx: C.bounce[0], cy: C.bounce[1], rx: 10, ry: 30 * (C.bounceA ?? 1), fill: "#fff", opacity: 0.5 * (C.bounceA ?? 1), filter: "url(#pr-b4)" }), s("circle", { cx: C.bounce[0], cy: C.bounce[1], r: 7, fill: "none", stroke: "#fff", "stroke-width": 2, opacity: 0.75 * (C.bounceA ?? 1) }));
  // the goal slot in the top rail: net (bulging on a goal), steel posts
  const gy = DK + 1, gh = RT + 4;
  const nf = C.netFlash || 0;
  svg.append(s("rect", { x: G.gl, y: gy, width: G.gw, height: gh, fill: "url(#pr-slot)" }), s("rect", { x: G.gl, y: gy, width: G.gw, height: gh, fill: "url(#pr-net)" }));
  if (nf > 0 || win) {
    const a = win ? 1 : nf;
    svg.append(s("rect", { x: G.gl, y: gy, width: G.gw, height: gh, fill: GOLD, opacity: 0.45 * a }), s("ellipse", { cx: C.netAt ?? cx, cy: gy + 2, rx: G.gw * 0.4, ry: gh * 0.9, fill: "#fff7dc", opacity: 0.55 * a, filter: "url(#pr-b4)" }));
  }
  for (const sd of [-1, 1]) svg.append(s("rect", { x: (sd < 0 ? G.gl - 9 : G.gr), y: gy - 2, width: 9, height: gh + 4, rx: 3, fill: "url(#pr-steel)", stroke: "#0a0e1c", "stroke-width": 1 }));
  // the goal lip: gold where it is open (out of the keeper's reach), cyan where the keeper covers it
  const kxp = G.kx(C.keeper ? C.keeper.x : 0);
  const lipY = py + 1;
  if (C.open && !win && !loss) {
    const segs = [[G.gl, Math.max(G.gl, Math.min(G.gr, kxp - G.reach))], [Math.max(G.gl, Math.min(G.gr, kxp + G.reach)), G.gr]];
    svg.append(s("rect", { x: G.gl, y: lipY, width: G.gw, height: 3, fill: CY, opacity: 0.55 }));
    for (const [a, b] of segs) if (b - a > 4) svg.append(s("rect", { x: a, y: lipY - 4, width: b - a, height: 12, fill: GOLD, opacity: 0.45, filter: "url(#pr-b4)" }), s("rect", { x: a, y: lipY, width: b - a, height: 4, rx: 2, fill: GOLD }));
  } else svg.append(s("rect", { x: G.gl, y: lipY, width: G.gw, height: 3, fill: win ? GOLD : loss ? "#ff3b5c" : "#6dff6a", opacity: win || loss ? 1 : 0.6 }));
  // blockers: pillars and the sliding bar
  const bar = s("g");
  for (const [fx, fy] of L.pillars) {
    const x = X(fx), y = Y(fy), r = G.pillR;
    bar.append(s("ellipse", { cx: x + 4, cy: y + 7, rx: r * 1.05, ry: r * 0.95, fill: "#020a14", opacity: 0.6, filter: "url(#pr-b4)" }), s("circle", { cx: x, cy: y, r: r + 4, fill: "#ffb547", opacity: 0.25, filter: "url(#pr-b4)" }), s("circle", { cx: x, cy: y, r, fill: "url(#pr-pillar)", stroke: "#ffb547", "stroke-width": 2.6 }), s("circle", { cx: x, cy: y, r: r * 0.55, fill: "url(#pr-steel)", stroke: "#0a0e1c", "stroke-width": 1 }));
  }
  if (L.bar) {
    const by = Y(L.bar.y), bw = L.bar.w * pw;
    bar.append(s("rect", { x: px + 6, y: by - 3, width: pw - 12, height: 6, rx: 3, fill: "#04182a", opacity: 0.9 }));
    const piece = (fx, a) => { const x = X(fx) - bw / 2, g = s("g", { opacity: a }); g.append(s("rect", { x: x + 3, y: by - 1, width: bw, height: 14, rx: 5, fill: "#020a14", opacity: 0.5, filter: "url(#pr-b4)" }), s("rect", { x, y: by - 7, width: bw, height: 14, rx: 5, fill: "#2a3358", stroke: "#ffb547", "stroke-width": 2.4 }), s("rect", { x: x + 6, y: by - 4, width: bw - 12, height: 2.5, rx: 1.2, fill: "#fff", opacity: 0.3 })); bar.append(g); };
    for (let i = L.bar.ghosts.length - 1; i >= 0; i--) piece(L.bar.ghosts[i], 0.2 - i * 0.07);
    piece(L.bar.x, 1);
    for (const sd of [-1, 1]) { const ax = sd < 0 ? px + 14 : px + pw - 14; bar.append(s("path", { d: `M${f2(ax - sd * 4)} ${f2(by - 6)}L${f2(ax + sd * 4)} ${f2(by)}L${f2(ax - sd * 4)} ${f2(by + 6)}`, fill: "none", stroke: "#ffb547", "stroke-width": 2.4, "stroke-linecap": "round", "stroke-linejoin": "round" })); }
  }
  svg.append(bar);
  // the reveal's shot map: every shot from where it was hit to where it ended
  if (C.shots) {
    for (const sh of C.shots) {
      const goal = sh.goal, col = goal ? GOLD : CY, pts = sh.pts.map((p) => f2(p[0]) + "," + f2(p[1])).join(" ");
      if (sh.best) svg.append(s("polyline", { points: pts, stroke: GOLD, "stroke-width": 9, fill: "none", opacity: 0.3, filter: "url(#pr-b4)", "stroke-linejoin": "round" }));
      svg.append(s("polyline", { points: pts, stroke: col, "stroke-width": sh.best ? 3.4 : 2, fill: "none", opacity: sh.best ? 1 : goal ? 0.6 : 0.6, "stroke-dasharray": goal ? null : "5 5", "stroke-linejoin": "round", "stroke-linecap": "round" }));
      const a = sh.pts[0], e = sh.pts[sh.pts.length - 1];
      svg.append(s("circle", { cx: a[0], cy: a[1], r: 4, fill: col, opacity: 0.9 }));
      if (!goal) svg.append(s("path", { d: `M${f2(e[0] - 5)} ${f2(e[1] - 5)}L${f2(e[0] + 5)} ${f2(e[1] + 5)}M${f2(e[0] + 5)} ${f2(e[1] - 5)}L${f2(e[0] - 5)} ${f2(e[1] + 5)}`, stroke: CY, "stroke-width": 2.4, "stroke-linecap": "round" }));
      for (const b of sh.pts.slice(1, -1)) svg.append(s("circle", { cx: b[0], cy: b[1], r: 3.5, fill: "#fff", opacity: 0.8 }));
    }
  }
  // the aim line (wind-up): dashed white with the bank marked, an arrow at the end
  if (C.aim) {
    const pts = C.aim, A = C.aimA ?? 1;
    svg.append(s("polyline", { points: pts.map((p) => f2(p[0]) + "," + f2(p[1])).join(" "), stroke: "#fff", "stroke-width": 7, fill: "none", opacity: 0.12 * A, "stroke-linejoin": "round" }), s("polyline", { points: pts.map((p) => f2(p[0]) + "," + f2(p[1])).join(" "), stroke: "#fff", "stroke-width": 2.6, "stroke-dasharray": "3 8", "stroke-linecap": "round", fill: "none", opacity: 0.9 * A, "stroke-linejoin": "round" }));
    for (const b of pts.slice(1, -1)) svg.append(s("circle", { cx: b[0], cy: b[1], r: 6, fill: "none", stroke: "#fff", "stroke-width": 2, opacity: 0.85 * A }));
    const e = pts[pts.length - 1], q = pts[pts.length - 2], an = Math.atan2(e[1] - q[1], e[0] - q[0]);
    svg.append(s("path", { d: `M${f2(e[0] - Math.cos(an - 0.5) * 12)} ${f2(e[1] - Math.sin(an - 0.5) * 12)}L${f2(e[0])} ${f2(e[1])}L${f2(e[0] - Math.cos(an + 0.5) * 12)} ${f2(e[1] - Math.sin(an + 0.5) * 12)}`, stroke: "#fff", "stroke-width": 2.8, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", opacity: 0.95 * A }));
  }
  // the keeper's read: where it thinks the puck is going (cyan, dotted, from the puck to the goal line)
  if (C.read) svg.append(s("polyline", { points: C.read.map((p) => f2(p[0]) + "," + f2(p[1])).join(" "), stroke: CY, "stroke-width": 2, "stroke-dasharray": "1 6", "stroke-linecap": "round", fill: "none", opacity: 0.85 * (C.readA ?? 1) }));
  // the keeper bot: reach ring, ghosts of its slide, the body with its cyan LED and eye
  if (C.keeper) {
    const K = C.keeper, ky = G.ky, kr = G.kr;
    svg.append(s("rect", { x: G.gl - kr * 0.4, y: ky - 3, width: G.gw + kr * 0.8, height: 6, rx: 3, fill: "#04182a", opacity: 0.9 }), s("rect", { x: G.gl - kr * 0.4, y: ky - 3, width: G.gw + kr * 0.8, height: 1.5, fill: CY, opacity: 0.35 }));
    if (K.ghosts) K.ghosts.forEach((gx, i) => svg.append(s("circle", { cx: G.kx(gx), cy: ky, r: kr, fill: CY, opacity: 0.1 - i * 0.03 }), s("circle", { cx: G.kx(gx), cy: ky, r: kr, fill: "none", stroke: CY, "stroke-width": 1.5, opacity: 0.3 - i * 0.1 })));
    if (K.ring !== false && !win) svg.append(s("circle", { cx: kxp, cy: ky, r: G.reach, fill: CY, opacity: 0.07 }), s("circle", { cx: kxp, cy: ky, r: G.reach, fill: "none", stroke: CY, "stroke-width": 1.8, "stroke-dasharray": "4 6", opacity: 0.7 }));
    const g = s("g", { transform: K.state === "beaten" ? `rotate(-14 ${f2(kxp)} ${f2(ky)})` : null });
    g.append(s("ellipse", { cx: kxp + 4, cy: ky + 9, rx: kr * 1.05, ry: kr * 0.9, fill: "#020a14", opacity: 0.6, filter: "url(#pr-b4)" }));
    if (K.state === "save") g.append(s("circle", { cx: kxp, cy: ky, r: kr + 14, fill: "#dffaff", opacity: 0.35 * (K.flash ?? 1), filter: "url(#pr-b8)" }), s("circle", { cx: kxp, cy: ky, r: kr + 9, fill: "none", stroke: "#fff", "stroke-width": 3, opacity: 0.85 * (K.flash ?? 1) }));
    g.append(s("circle", { cx: kxp, cy: ky, r: kr + 3, fill: CY, opacity: K.state === "beaten" ? 0.15 : 0.4, filter: "url(#pr-b4)" }));
    g.append(s("circle", { cx: kxp, cy: ky, r: kr, fill: "url(#pr-keep)", stroke: K.state === "beaten" ? "#5a7090" : CY, "stroke-width": 2.6 }));
    g.append(s("circle", { cx: kxp, cy: ky, r: kr * 0.55, fill: "#1a2240", stroke: "#4a5683", "stroke-width": 1.2 }));
    const [ex, ey] = K.eye || [0, 1], an = Math.atan2(ey, ex);
    const ec = [kxp + Math.cos(an) * kr * 0.58, ky + Math.sin(an) * kr * 0.58];
    g.append(s("path", { d: `M${f2(ec[0] - Math.sin(an) * kr * 0.3)} ${f2(ec[1] + Math.cos(an) * kr * 0.3)}L${f2(ec[0] + Math.sin(an) * kr * 0.3)} ${f2(ec[1] - Math.cos(an) * kr * 0.3)}`, stroke: K.state === "beaten" ? "#ff8a9a" : "#e8fdff", "stroke-width": 3.2, "stroke-linecap": "round" }));
    g.append(s("ellipse", { cx: kxp - kr * 0.25, cy: ky - kr * 0.35, rx: kr * 0.28, ry: kr * 0.13, fill: "#fff", opacity: 0.45, transform: `rotate(-30 ${f2(kxp - kr * 0.25)} ${f2(ky - kr * 0.35)})` }));
    svg.append(g);
  }
  // pucks: trail, air cushion, shadow, the puck
  for (const p of C.pucks || []) {
    const g = s("g", { opacity: p.alpha ?? 1 }), pr = G.pr;
    if (p.trail) p.trail.forEach((q, i) => { const k = i / p.trail.length; g.append(s("circle", { cx: q[0], cy: q[1], r: pr * (1 - k * 0.55), fill: "#ff6a6a", opacity: 0.34 * (1 - k) })); });
    g.append(s("ellipse", { cx: p.x, cy: p.y, rx: pr * 2, ry: pr * 2, fill: "#bff0ff", opacity: 0.14, filter: "url(#pr-b4)" }), s("ellipse", { cx: p.x + 2.5, cy: p.y + 5, rx: pr * 1.05, ry: pr * 0.92, fill: "#020a14", opacity: 0.6, filter: "url(#pr-b2)" }));
    g.append(s("circle", { cx: p.x, cy: p.y + 2, r: pr, fill: "#7a0f20" }), s("circle", { cx: p.x, cy: p.y, r: pr, fill: "url(#pr-puck)", stroke: "#fff", "stroke-width": 1.4, "stroke-opacity": 0.65 }), s("circle", { cx: p.x, cy: p.y, r: pr * 0.6, fill: "none", stroke: "#ffe0e0", "stroke-width": 1.6, opacity: 0.75 }));
    svg.append(g);
  }
  // the wind-up band from the puck back to my mallet
  if (C.pull) {
    const [a, b] = C.pull;
    svg.append(s("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: GOLD, "stroke-width": 3, "stroke-dasharray": "2 5", "stroke-linecap": "round", opacity: 0.85 }));
  }
  // my mallet
  if (C.mallet) {
    const [mx, my2] = C.mallet, mr = G.mr;
    svg.append(s("ellipse", { cx: mx + 5, cy: my2 + 10, rx: mr * 1.05, ry: mr * 0.95, fill: "#020a14", opacity: 0.6, filter: "url(#pr-b4)" }), s("circle", { cx: mx, cy: my2, r: mr, fill: "url(#pr-malb)", stroke: "#6e4a14", "stroke-width": 1.5 }), s("circle", { cx: mx, cy: my2, r: mr * 0.8, fill: "none", stroke: "#fff1c8", "stroke-width": 1.4, opacity: 0.5 }), s("circle", { cx: mx - 1, cy: my2 - 2, r: mr * 0.52, fill: "url(#pr-malk)", stroke: "#a87a2a", "stroke-width": 1 }), s("ellipse", { cx: mx - mr * 0.18, cy: my2 - mr * 0.26, rx: mr * 0.2, ry: mr * 0.11, fill: "#fff", opacity: 0.85, transform: `rotate(-30 ${f2(mx - mr * 0.18)} ${f2(my2 - mr * 0.26)})` }));
  }
  // finishes in the world
  if (win) {
    const fx = s("g");
    fx.append(s("ellipse", { cx: C.netAt ?? cx, cy: py + 4, rx: G.gw * 0.7, ry: 40, fill: "#fff", opacity: 0.45, filter: "url(#pr-b8)" }));
    for (let i = 0; i < 9; i++) { const a = -0.8 + (i / 8) * 1.6, l = ph * (0.3 + R() * 0.16); fx.append(s("polygon", { points: `${f2(cx)},${f2(py + 4)} ${f2(cx + Math.sin(a - 0.05) * l)},${f2(py + 4 + Math.cos(a - 0.05) * l)} ${f2(cx + Math.sin(a + 0.05) * l)},${f2(py + 4 + Math.cos(a + 0.05) * l)}`, fill: "#fff7c8", opacity: 0.1 })); }
    for (let i = 0; i < 40; i++) { const a = R() * 3.14, r = 20 + R() * pw * 0.48; fx.append(s("circle", { cx: cx + Math.cos(a) * r * 1.15, cy: py + 6 + Math.sin(a) * r * 1.05, r: 1.4 + R() * 2.4, fill: [GOLD, "#6dff6a", "#fff7c8", "#ffb547"][i % 4], opacity: 0.85 })); }
    svg.append(fx);
  }
  if (loss) svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "#050816", opacity: 0.42 }), s("rect", { x: 0, y: DK, width: w, height: ph * 0.6, fill: "url(#pr-red)" }));
  if (loss) svg.append(s("ellipse", { cx, cy: DK - 10, rx: 40, ry: 14, fill: "#ff3b5c", opacity: 0.45, filter: "url(#pr-b8)" }), s("rect", { x: cx - 20, y: DK - 15, width: 40, height: 10, rx: 5, fill: "#ff3b5c" }), s("rect", { x: G.gl, y: lipY, width: G.gw, height: 3, fill: "#ff3b5c" }));
  svg.append(s("rect", { x: 0, y: 0, width: w, height: h, fill: "url(#pr-vig)", "pointer-events": "none" }));
  return svg;
}

/* ───────── states ───────── */
const SPOT = [0.5, 0.72];
function baseC(lv) { return { L: LV[lv], keeper: { x: 0, eye: [0, 1], state: "idle" }, pucks: [], open: true, seed: 11 }; }
// the clip: 0–0.6 s the puck slides to the spot; 0.6–2.4 wind-up (aim swings from straight to the bank); 2.4 the hit;
// 2.5–3.2 to the left rail while the keeper follows the line left; 3.2–3.85 bank to the right corner, keeper too late;
// 3.85 goal. 5.2–8: the next puck, a straight one-timer at 6.5 into the keeper's reach: saved, rebound.
function clipC(G, t) {
  const L = LV.normal, C = baseC("normal"), { X, Y, cx } = G;
  const P = [X(0.56), Y(0.7)], T = [G.cx + G.gw * 0.3, G.py + 2], bank = bankPath(G, P, T, -1);
  const straightT = [cx - G.gw * 0.05, G.py + 2];
  const res = { C, j: [], goals: 3, score: 36 };
  if (t < 5.2) {
    const back = [X(0.7), Y(0.9)];
    // the puck arrives on its spot
    let puck = t < 0.6 ? lerpP([X(0.5), Y(0.98)], P, span(t, 0, 0.6)) : P;
    // wind-up: aim from straight (0) to bank (1)
    const sw = span(t, 1.0, 2.0);
    const aimT = lerpP(straightT, bank[1], sw);
    if (t >= 0.6 && t < 2.45) {
      const dir = [aimT[0] - P[0], aimT[1] - P[1]], dl = Math.hypot(...dir), u = [dir[0] / dl, dir[1] / dl];
      const pullD = G.mr + G.pr + 6 + 46 * span(t, 0.7, 1.6);
      C.mallet = [P[0] - u[0] * pullD, P[1] - u[1] * pullD];
      C.pull = [P, C.mallet];
      C.aim = shotPath(G, P, u);
      C.aimA = span(t, 0.7, 1.0);
      // the keeper reads the straight line and leans to it
      C.keeper.x = lerp(0, -0.12, span(t, 1.0, 2.2));
      C.keeper.eye = [P[0] - G.kx(C.keeper.x), P[1] - G.ky];
      C.read = [P, [cx - G.gw * 0.08, G.ky]]; C.readA = span(t, 0.9, 1.3) * 0.9;
      if (t > 1.9) res.j.push(["Bank", bank[1][0] + 34, bank[1][1] + 6, "#fff", "sm"]);
    } else if (t < 0.6) {
      C.mallet = [lerp(back[0], X(0.6), span(t, 0, 0.6)), lerp(back[1], Y(0.86), span(t, 0, 0.6))];
    }
    if (t >= 2.45) {
      const total = plen(bank), d1 = Math.hypot(bank[1][0] - P[0], bank[1][1] - P[1]);
      const d = t < 3.85 ? total * ((t - 2.45) / 1.4) : total;
      puck = along(bank, d);
      C.pucks = [{ x: puck[0], y: puck[1], trail: trailBack(bank, d, 8, 13), alpha: t > 3.85 ? Math.max(0, 1 - (t - 3.85) * 3) : 1 }];
      C.mallet = lerpP([X(0.53), Y(0.78)], [X(0.5), Y(0.82)], span(t, 2.5, 3.5));
      // keeper: chases the puck's line left before the bounce, then can't get back
      const tb = 2.45 + 1.4 * (d1 / total);
      const kLeft = -0.85, kx = t < tb ? lerp(-0.12, kLeft, span(t, 2.5, tb + 0.05)) : lerp(kLeft, 0.05, span(t, tb + 0.12, 4.6));
      C.keeper.x = kx;
      C.keeper.ghosts = t > 2.6 && t < 4.4 ? [kx + (t < tb ? 0.12 : -0.12), kx + (t < tb ? 0.24 : -0.24)] : null;
      C.keeper.eye = [puck[0] - G.kx(kx), puck[1] - G.ky];
      if (t >= tb && t < tb + 0.5) { C.bounce = bank[1]; C.bounceA = 1 - (t - tb) / 0.5; }
      if (t > tb - 0.1 && t < 3.85) res.j.push(["Bank", bank[1][0] + 34, bank[1][1] + 6, "#fff", "sm"]);
      if (t >= 3.85) {
        C.keeper.state = t < 4.9 ? "beaten" : "idle";
        C.netFlash = Math.max(0, 1 - (t - 3.85) / 1.2); C.netAt = T[0];
        C.lamp = t < 5.0 ? "gold" : null;
        res.goals = 4; res.score = 52;
        if (t < 5.1) res.j.push(["Goal", cx, G.py + 150, GOLD], ["Wrong-footed +4", cx, G.py + 178, "#fff", "sm"]);
      }
      if (t < 3.85) C.pucks[0].alpha = 1;
    } else C.pucks = [{ x: puck[0], y: puck[1] }];
    return res;
  }
  // 5.2–8: next serve, a quick straight one-timer, saved
  res.goals = 4; res.score = 52;
  const P2 = [X(0.42), Y(0.66)];
  const serveFrom = [X(0.2), Y(0.98)];
  const S = [cx + G.gw * 0.12, G.ky + G.kr * 0.9];
  C.keeper.x = lerp(0.05, 0.08, span(t, 5.2, 6));
  if (t < 6.5) {
    const pk = lerpP(serveFrom, P2, span(t, 5.2, 6.4));
    C.pucks = [{ x: pk[0], y: pk[1] }];
    C.mallet = lerpP([X(0.5), Y(0.84)], [P2[0] - 8, P2[1] + G.mr + G.pr + 2], span(t, 5.6, 6.45));
    C.keeper.eye = [pk[0] - G.kx(C.keeper.x), pk[1] - G.ky];
    if (t > 6.0) { C.read = [P2, [S[0], G.ky]]; C.readA = 0.8; }
  } else {
    const path = [P2, S], tot = plen(path);
    const tHit = 7.05;
    let pk, tr;
    if (t < tHit) { const d = tot * ((t - 6.5) / (tHit - 6.5)); pk = along(path, d); tr = trailBack(path, d, 7, 12); C.keeper.x = lerp(0.08, 0.14, span(t, 6.5, 7.0)); }
    else { // rebound back down the table
      C.keeper.x = 0.14;
      const R2 = [S, [X(0.3), Y(0.62)]], d = Math.min(plen(R2), plen(R2) * ((t - tHit) / 0.95)); pk = along(R2, d); tr = trailBack(R2, d, 6, 12);
      C.keeper.state = "save"; C.keeper.flash = Math.max(0, 1 - (t - tHit) / 0.8);
      res.j.push(["Saved", G.kx(C.keeper.x) + G.kr + 44, G.ky + 34, CY]);
    }
    C.pucks = [{ x: pk[0], y: pk[1], trail: tr }];
    C.keeper.eye = [pk[0] - G.kx(C.keeper.x), pk[1] - G.ky];
    C.mallet = lerpP([P2[0] - 4, P2[1] + 30], [X(0.4), Y(0.8)], span(t, 6.55, 7.4));
  }
  return res;
}
// a shot from P along u, bouncing off the side rails, to the goal line
function shotPath(G, P, u) {
  const pts = [P], lo = G.px + G.pr, hi = G.px + G.pw - G.pr, top = G.py + 2;
  let p = P, d = [u[0], u[1]];
  for (let k = 0; k < 4; k++) {
    const tt = (top - p[1]) / d[1];
    const xe = p[0] + d[0] * tt;
    if (xe >= lo && xe <= hi) { pts.push([xe, top]); break; }
    const wx = xe < lo ? lo : hi, tw = (wx - p[0]) / d[0];
    p = [wx, p[1] + d[1] * tw]; pts.push(p); d = [-d[0], d[1]];
  }
  return pts;
}

page({
  kind: "arcade",
  grp: "sports",
  motif: '<path d="M6 4h16" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="M9.5 8.5a4.5 4.5 0 0 0 9 0Z" fill="currentColor"/><path d="M11 23 4 15l12-5" stroke="currentColor" stroke-width="1.8" stroke-dasharray="1.5 2.5" stroke-linecap="round" fill="none"/><circle cx="12" cy="23" r="3.2" fill="currentColor"/>',
  render(state, t) {
    const lv = isLevel(state) ? state : "normal";
    const L = LV[lv];
    const SC = { start: [0, 1, null], "play-a": [36, 0.7, null], "play-b": [64, 0.14, 8], win: [186, 0.32, null], loss: [92, 0, 0], clip: [36, 0.55, null] };
    let [score, timer, secs] = SC[state] || [0, 1, null];
    const juice = [];
    let goals = { start: 0, "play-a": 3, "play-b": 5, win: 10, loss: 6 }[state] ?? 0;
    if (state === "reveal") return revealOf();
    let clip = null;
    const out = {
      name: "Puck Rush",
      score, timer, secs,
      band: 40,
      world: (w, h) => {
        const G = geo(w, h, L), { X, Y, cx } = G;
        const C = baseC(lv);
        const P = [X(SPOT[0]), Y(SPOT[1])];
        if (state === "clip") { clip = clipC(G, t); Object.assign(C, clip.C); juice.push(...clip.j); }
        else if (state === "start" || isLevel(state)) {
          C.pucks = [{ x: P[0], y: P[1] }];
          C.mallet = [cx, Y(0.88)];
          C.keeper.eye = [0, 1];
          if (state === "start") juice.push(["Keeper reach", G.kx(0), G.ky + G.reach + 14, CY, "sm"], ["Open", (G.gr + G.kx(0) + G.reach) / 2 + 2, G.py + 22, GOLD, "sm"]);
        } else if (state === "play-a") {
          const P1 = [X(0.56), Y(0.7)], T = [cx + G.gw * 0.3, G.py + 2], bank = bankPath(G, P1, T, -1);
          C.keeper.x = -0.12;
          C.keeper.eye = [P1[0] - G.kx(-0.12), P1[1] - G.ky];
          C.pucks = [{ x: P1[0], y: P1[1] }];
          C.aim = bank;
          C.read = [P1, [cx - G.gw * 0.08, G.ky]];
          const u = [P1[0] - bank[1][0], P1[1] - bank[1][1]], ul = Math.hypot(...u);
          C.mallet = [P1[0] + u[0] / ul * (G.mr + G.pr + 52), P1[1] + u[1] / ul * (G.mr + G.pr + 52)];
          C.pull = [P1, C.mallet];
          juice.push(["Bank", bank[1][0] + 34, bank[1][1] + 6, "#fff", "sm"], ["Keeper reads straight", G.kx(-0.12) + 20, G.ky + G.reach + 16, CY, "sm"]);
        } else if (state === "play-b") {
          const P1 = [X(0.38), Y(0.62)], S = [cx + G.gw * 0.1, G.ky + G.kr * 0.9];
          C.keeper.x = 0.12; C.keeper.state = "save"; C.keeper.flash = 0.9;
          const R2 = [S, [X(0.3), Y(0.5)]], d = plen(R2) * 0.55, pk = along(R2, d);
          C.pucks = [{ x: pk[0], y: pk[1], trail: trailBack(R2, d, 5, 12) }];
          C.keeper.eye = [pk[0] - G.kx(0.12), pk[1] - G.ky];
          C.aim = null;
          C.shots = [{ pts: [P1, S], goal: false }];
          C.mallet = [X(0.34), Y(0.8)];
          juice.push(["Saved", G.kx(0.12) + G.kr + 40, G.ky + 30, CY], ["One-time the rebound", cx, Y(0.7), "#fff", "sm"]);
        } else if (state === "win") {
          C.finish = "win"; C.open = false;
          const T = [cx + G.gw * 0.3, G.py - 4];
          C.netAt = T[0];
          C.keeper.x = -0.7; C.keeper.state = "beaten"; C.keeper.eye = [0.8, -0.4]; C.keeper.ring = false;
          C.pucks = [{ x: T[0], y: G.py - 6 }];
          C.mallet = [X(0.5), Y(0.8)];
          juice.push(["Goal 10", cx, G.py + 70, GOLD]);
        } else if (state === "loss") {
          C.finish = "loss"; C.open = false;
          C.keeper.x = 0.05; C.keeper.state = "idle"; C.keeper.eye = [0, 1];
          C.pucks = [{ x: G.kx(0.05) + 4, y: G.ky + G.kr + G.pr - 1 }];
          C.mallet = [X(0.62), Y(0.78)];
          C.shots = null;
        }
        return table(w, h, C);
      },
      pills: null,
      controls: (band) => {
        const txt = state === "win" || state === "loss" ? (state === "win" ? "Target reached: run over" : "Time up") : "Drag back from the puck, let go to shoot";
        band.append(h("div", { class: "pr-hint" }, state === "win" || state === "loss" ? null : h("i"), txt));
      },
      overlay: (field) => {
        if (clip) { goals = clip.goals; }
        const pills = h("div", { class: "pills" },
          h("span", { class: "pill" + (state === "win" ? " gold" : state === "loss" ? " bad" : "") }, "Goals", h("b", { class: state === "win" ? "good" : state === "loss" ? "bad" : "" }, `${goals}/${L.target}`)),
          h("span", { class: "sp" }),
          h("span", { class: "pill" }, h("b", {}, LVN[lv])));
        field.append(pills);
        for (const [txt, x, y, col, cls] of juice) field.append(h("div", { class: "juice" + (cls ? " " + cls : ""), style: { left: Math.round(x) + "px", top: Math.round(y) + "px", color: col } }, txt));
      },
      run: state === "win" ? { win: true, title: "10 goals, 7 wrong-footed", sub: "Target reached with 19 s to spare", score: "186", y: 0.6 }
        : state === "loss" ? { win: false, title: "Time up: 6 of 10", sub: "The keeper saved 9 of 15 shots", score: "92", y: 0.6 } : null,
      finish: state === "win" ? "win" : state === "loss" ? "loss" : null,
    };
    if (state === "clip") {
      // score and timer follow the clip's own clock
      out.timer = 0.55 - t * 0.012;
      const origOverlay = out.overlay;
      out.overlay = (field, w, h) => { origOverlay(field, w, h); };
      out.after = () => { const b = document.querySelector(".hz-r b"); if (b && clip) b.textContent = String(clip.score); };
    }
    return out;
  },
});

// the reveal: the finished table with every shot of the run (goals gold, saves cyan dashed with a cross), the best bank lit
function revealOf() {
  return {
    name: "Puck Rush",
    reveal: {
      score: 186, title: "Won", sub: "19 s left", mode: "Practice · Normal",
      left: "15 shots, 10 goals", right: "Best: bank off the left rail",
      board: (w, h) => {
        const G = geo(w, h, LV.normal), { X, Y, cx } = G;
        const C = baseC("normal");
        C.open = false; C.keeper.x = 0; C.keeper.ring = false;
        // the run's 15 shots, as fractions of the table: [from, to-goal x (-1..1) or "save" keeper x, bank side]
        const RUN = [
          [[0.3, 0.7], -0.7, 0], [[0.62, 0.64], 0.8, 0], [[0.5, 0.74], null, 0, 0.1], [[0.4, 0.6], 0.6, -1], [[0.7, 0.72], -0.6, 1],
          [[0.36, 0.78], null, 0, -0.2], [[0.24, 0.62], 0.85, 0], [[0.66, 0.6], -0.8, 0], [[0.48, 0.66], null, 0, 0.05], [[0.74, 0.66], -0.5, 1],
          [[0.3, 0.68], 0.5, -1], [[0.55, 0.78], null, 0, 0.15], [[0.44, 0.62], -0.85, 0], [[0.6, 0.76], null, 0, -0.05],
        ];
        const shots = RUN.map(([f, gx, side, kx]) => {
          const P = [X(f[0]), Y(f[1])];
          if (gx == null) return { pts: [P, [G.kx(kx), G.ky + G.kr * 0.8]], goal: false };
          const T = [cx + gx * G.gw / 2 * 0.85, G.py + 2];
          return { pts: side ? bankPath(G, P, T, side) : [P, T], goal: true };
        });
        const bestP = [X(0.58), Y(0.7)];
        shots.push({ pts: bankPath(G, bestP, [cx + G.gw * 0.32, G.py + 2], -1), goal: true, best: true });
        C.shots = shots;
        const svg = table(w, h, C);
        return svg;
      },
    },
    after: (stage) => {
      const r = stage.getBoundingClientRect(), G = geo(r.width, r.height, LV.normal);
      const bank = bankPath(G, [G.X(0.58), G.Y(0.7)], [G.cx + G.gw * 0.32, G.py + 2], -1);
      stage.append(h("div", { class: "juice sm", style: { left: Math.round(bank[1][0] + 46) + "px", top: Math.round(bank[1][1] - 16) + "px", color: GOLD, background: "rgb(4 6 12 / .7)", padding: "2px 8px", borderRadius: "10px" } }, "Best bank"));
      const key = h("div", { class: "pills", style: { top: "8px" } },
        h("span", { class: "pill" }, h("b", { style: { color: GOLD } }, "10"), "goals"),
        h("span", { class: "pill" }, h("b", { style: { color: CY } }, "5"), "saved"));
      stage.append(key);
    },
  };
}
