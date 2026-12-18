// title: The Divide (mockup)
// captions: {"start":"Swipe to leave your lit gold ground; two sparks roam the dark field on routes you can see.","play-a":"The loop closes: gold circuitry lights across the new land from the closing point, +21% and a beacon.","play-b":"Close! A spark glides past the exposed wire; the chip shows what a cut would cost.","win":"Target reached with no cuts: every trace on your land lights gold and the sparks fizzle out.","loss":"Last life: a spark cuts the wire, the trail shatters, the land it held is lost and the board reddens.","reveal":"The reveal: the finished board with each loop numbered in order, its gain, and the near miss marked.","easy":"Easy: one slow spark, claim 55% of the field.","normal":"Normal: two sparks, claim 65%.","hard":"Hard: three sparks that bounce off the walls, claim 72%.","expert":"Expert: four faster sparks, claim 78%, and an edge patrol on your own ground late on.","clip":"Out, a spark glides past the wire (Close!), back home, and the new land lights in."}
// The Divide, drawn for the arcade frame (Joulz group). The world is a 20-column grid that fills the field: a gold two-cell
// border that is yours, claimed land with lit gold circuitry, dark open field with a fine grid, gold beacons to enclose,
// red-orange sparks on telegraphed routes, your gold spark, and the cyan wire it trails while out in the open. The wire is
// exposed: a hazard touching it cuts it, and the land inside it (shown hatched with "−n% if cut") is lost with a life.
// Everything is derived from the field's own width and height (passed to world()), and from t for the clip; nothing is
// random per run.
const OR = "#ff6a2b", CY = "#22e4ff", GOLD = "#e2c07a", GOLD2 = "#f6e2ab";
const D_LV = {
  easy: { target: 55, nm: "Easy", tail: 0 },
  normal: { target: 65, nm: "Normal", tail: 1.5 },
  hard: { target: 72, nm: "Hard", tail: 2.4 },
  expert: { target: 78, nm: "Expert", tail: 3.4 },
};
const BOLT = "M1.5 -9L-5 1.5H-0.5L-1.5 9L5.5 -2H1Z";
const DV_MOTIF = '<path d="M4 4H24V24H4Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M4 13H13V24H4Z" fill="currentColor" opacity=".55"/><path d="M13 13V7H20V24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="3 2.4"/><circle cx="20" cy="7" r="2.6" fill="currentColor"/>';
let UID = 0;

/* ───────── the grid ───────── */
function geom(w, hh) {
  const cw = w / 20, rows = Math.max(24, Math.round(hh / cw)), ch = hh / rows;
  return { w, h: hh, cw, ch, rows, B: 2, IC: 16, IR: rows - 4 };
}
const gpx = (g, u) => (g.B + u * g.IC) * g.cw;
const gpy = (g, v) => (g.B + v * g.IR) * g.ch;
const cX = (g, c) => (c + 0.5) * g.cw;
const cY = (g, r) => (r + 0.5) * g.ch;
const colOf = (g, u) => g.B + Math.round(u * g.IC);
const rowOf = (g, v) => g.B + Math.round(v * g.IR);
const isBorder = (g, r, c) => r < g.B || r >= g.rows - g.B || c < g.B || c >= 20 - g.B;
// rects: fractional [u0, v0, u1, v1] of the inner field; cells: [c0, r0, c1, r1) in cells
function ownedGrid(g, rects, cells = []) {
  const o = Array.from({ length: g.rows }, (_, r) => Array.from({ length: 20 }, (_, c) => isBorder(g, r, c)));
  for (const [x0, y0, x1, y1] of rects) for (let r = rowOf(g, y0); r < rowOf(g, y1); r++) for (let c = colOf(g, x0); c < colOf(g, x1); c++) o[r][c] = true;
  for (const [c0, r0, c1, r1] of cells) for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) if (o[r]) o[r][c] = true;
  return o;
}
function pctOf(g, o) {
  let n = 0;
  for (let r = g.B; r < g.rows - g.B; r++) for (let c = g.B; c < 20 - g.B; c++) if (o[r][c]) n++;
  return Math.round((100 * n) / (g.IC * g.IR));
}
const cellPct = (g, nc, nr) => Math.round((100 * nc * nr) / (g.IC * g.IR));

/* ───────── path helpers ───────── */
function polyLen(P, closed) {
  let L = 0;
  const n = closed ? P.length : P.length - 1;
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % P.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); }
  return L;
}
// the point at arc length d along P; returns { x, y, dx, dy, i } (i = index of the segment it is on)
function polyAt(P, d, closed) {
  const n = closed ? P.length : P.length - 1;
  if (closed) { const L = polyLen(P, true); d = ((d % L) + L) % L; }
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= L || i === n - 1) { const f = clamp(d / L, 0, 1); return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, dx: (b[0] - a[0]) / L, dy: (b[1] - a[1]) / L, i }; }
    d -= L;
  }
}
function trailTo(P, d) {
  const p = polyAt(P, d, false);
  return P.slice(0, p.i + 1).concat([[p.x, p.y]]);
}
function nearestOnPoly(pts, x, y, closed = true) {
  let best = null;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / L2, 0, 1);
    const qx = ax + t * dx, qy = ay + t * dy, dd = Math.hypot(qx - x, qy - y), L = Math.sqrt(L2);
    if (!best || dd < best.dd) best = { x: qx, y: qy, dx: dx / L, dy: dy / L, dd };
  }
  return best;
}
function bounceSim(g, p, d, n) {
  const xa = g.B * g.cw + g.cw * 0.5, xb = (20 - g.B) * g.cw - g.cw * 0.5, ya = g.B * g.ch + g.ch * 0.5, yb = (g.rows - g.B) * g.ch - g.ch * 0.5;
  let [x, y] = p, dx = d[0], dy = d[1];
  const L = Math.hypot(dx, dy); dx /= L; dy /= L;
  const pts = [[x, y]], hits = [];
  for (let i = 0; i < n; i++) {
    const tx = dx > 0 ? (xb - x) / dx : (xa - x) / dx, ty = dy > 0 ? (yb - y) / dy : (ya - y) / dy;
    const t = Math.min(tx, ty);
    x += dx * t; y += dy * t; pts.push([x, y]); hits.push([x, y]);
    if (t === tx) dx = -dx; else dy = -dy;
  }
  return { pts, hits };
}
const ringPts = (g) => [[g.cw, g.ch], [g.w - g.cw, g.ch], [g.w - g.cw, g.h - g.ch], [g.cw, g.h - g.ch]];
const fracLoop = (g, pts) => pts.map(([u, v]) => [gpx(g, u), gpy(g, v)]);
// a hazard parked at the point of its route nearest (u, v)
function hzAt(g, kind, pts, at, extra = {}) {
  const n = nearestOnPoly(pts, gpx(g, at[0]), gpy(g, at[1]));
  return { k: kind, pts, x: n.x, y: n.y, dx: n.dx, dy: n.dy, ...extra };
}
function hzBounce(g, p, d, extra = {}) {
  const sim = bounceSim(g, [gpx(g, p[0]), gpy(g, p[1])], d, 3), L = Math.hypot(d[0], d[1]);
  return { k: "bounce", sim, x: sim.pts[0][0], y: sim.pts[0][1], dx: d[0] / L, dy: d[1] / L, ...extra };
}

/* ───────── the run we follow (clip, play 1, play 2, win, reveal) ─────────
   Earlier loops own the bottom-left, the right strip and a top-right corner. The loop we watch leaves the bottom border,
   runs up, across and back down; spark 1's route turns just above the wire's top, which is the near miss. */
const PRIOR = [[0, 0.66, 0.3, 1], [0.76, 0.56, 1, 1], [0.6, 0, 1, 0.09]];
const LATER = [[0, 0.09, 0.48, 0.66]];
const BEA_RUN = [[0.15, 0.82], [0.5, 0.76], [0.36, 0.3]];
const T0 = 0.5, T1 = 5.4, SW0 = 5.5, SW1 = 6.9, CLOSE0 = 3.3, CLOSE1 = 5.0;
function plan(g) {
  const bottom = g.B + g.IR, cR = colOf(g, 0.7), cL = colOf(g, 0.32), rT = rowOf(g, 0.5);
  const P = [[cR, bottom], [cR, rT], [cL, rT], [cL, bottom]].map(([c, r]) => [cX(g, c), cY(g, r)]);
  const pathLen = polyLen(P, false);
  // spark 1: a loop whose lower-right corner sits 1.5 cells off the wire's top-right corner
  const xL = cX(g, cL + 1), xR = cX(g, cR) + 1.5 * g.cw, yT = cY(g, rowOf(g, 0.12)), yB = cY(g, rT) - 1.5 * g.ch;
  const H1 = [[xL, yT], [xR, yT], [xR, yB], [xL, yB]];
  const v1 = 4.3 * g.cw, s1 = (xR - xL) + (yB - yT) - v1 * CLOSE0;
  // spark 2: a slower loop in the upper left
  const H2 = fracLoop(g, [[0.04, 0.16], [0.3, 0.16], [0.3, 0.44], [0.04, 0.44]]);
  const v2 = 2.6 * g.cw;
  const region = [cL, rT, cR + 1, bottom];
  return { bottom, cR, cL, rT, P, pathLen, H1, v1, s1, H2, v2, region, gain: cellPct(g, cR + 1 - cL, bottom - rT) };
}
function movingHz(g, pts, s, extra) { const p = polyAt(pts, s, true); return { k: "loop", pts, x: p.x, y: p.y, dx: p.dx, dy: p.dy, ...extra }; }

function runScene(g, t) {
  const p = plan(g), L = D_LV.normal;
  const S = { lv: "normal", L, rects: PRIOR.slice(), cells: [], beacons: BEA_RUN, hz: [], lives: 3, trail: null, spark: p.P[0] };
  S.hz = [movingHz(g, p.H1, p.s1 + p.v1 * t), movingHz(g, p.H2, p.v2 * t + 40)];
  const d = clamp((t - T0) / (T1 - T0), 0, 1) * p.pathLen;
  if (t > T0 && t < T1) {
    S.trail = trailTo(p.P, d);
    const head = S.trail[S.trail.length - 1];
    S.spark = head;
    // what is at stake: the land this wire would enclose if it closed now
    const xs = S.trail.map((q) => q[0]), ys = S.trail.map((q) => q[1]);
    const c0 = Math.round(Math.min(...xs) / g.cw - 0.5), c1 = Math.round(Math.max(...xs) / g.cw - 0.5), r0 = Math.floor(Math.min(...ys) / g.ch);
    S.risk = { c0, c1: c1 + 1, r0, r1: p.bottom, pct: Math.max(1, cellPct(g, c1 + 1 - c0, p.bottom - r0)) };
    // the near miss
    const nm = nearestOnPoly(S.trail, S.hz[0].x, S.hz[0].y, false);
    if (nm.dd < 2.4 * g.cw && t >= CLOSE0 - 0.15) { S.hz[0].danger = true; S.near = { x: nm.x, y: nm.y, hx: S.hz[0].x, hy: S.hz[0].y }; }
    if (t >= CLOSE0 && t <= CLOSE1) S.close = { a: clamp(Math.min((t - CLOSE0) / 0.25, (CLOSE1 - t) / 0.4), 0, 1) };
  } else if (t >= T1) {
    S.spark = p.P[3];
    const f = span(t, SW0, SW1);
    const cx = p.P[3][0], cy = p.P[3][1];
    const far = Math.hypot(p.P[1][0] - cx, p.P[1][1] - cy) + g.cw * 2;
    S.sweep = { region: p.region, cx, cy, rad: f * far, f, done: t >= SW1 };
    S.frontier = p.P; // the closed wire, now the new edge
    S.juiceGain = { pct: p.gain, a: clamp((t - SW0) / 0.3, 0, 1), rise: span(t, SW0, 8) };
    if (t < T1 + 0.5) S.burst = 1 - (t - T1) / 0.5;
    if (S.sweep.done) { S.cells = [p.region]; S.sweep = { ...S.sweep, settle: clamp((t - SW1) / 0.8, 0, 1) }; }
  }
  S.secs = Math.ceil(17 - t);
  S.plan = p;
  return S;
}

/* ───────── the scenes for every picture ───────── */
function buildScene(state, g, t) {
  const lv = isLevel(state) ? state : "normal", L = D_LV[lv];
  let S;
  if (state === "clip") S = runScene(g, t);
  else if (state === "play-a") S = runScene(g, 6.05);
  else if (state === "play-b") S = runScene(g, 3.95);
  else {
    S = { lv, L, rects: [], cells: [], beacons: [[0.22, 0.15], [0.86, 0.5], [0.3, 0.78]], hz: [], lives: 3, trail: null };
    const bottom = g.B + g.IR, cM = colOf(g, 0.5);
    S.spark = [cX(g, cM), cY(g, bottom)];
    const RL = fracLoop(g, [[0.8, 0.12], [0.96, 0.12], [0.96, 0.9], [0.8, 0.9]]), TL = fracLoop(g, [[0.06, 0.06], [0.62, 0.06], [0.62, 0.24], [0.06, 0.24]]);
    const stub = () => { S.trail = [[cX(g, cM), cY(g, bottom)], [cX(g, cM), cY(g, bottom - 4)]]; S.spark = S.trail[1]; S.risk = { c0: cM, c1: cM + 1, r0: bottom - 4, r1: bottom, pct: 1 }; };
    if (state === "start") {
      S.hz = [hzAt(g, "loop", RL, [0.96, 0.4]), hzAt(g, "loop", TL, [0.4, 0.06])];
      S.hint = true; S.beacons = [[0.22, 0.15], [0.86, 0.5], [0.28, 0.5]]; S.secs = 60;
    } else if (state === "win") {
      const p = plan(g);
      S.rects = PRIOR.concat(LATER); S.cells = [p.region]; S.beacons = BEA_RUN;
      S.hz = [movingHz(g, p.H1, p.s1 + p.v1 * 2, { dim: true }), movingHz(g, p.H2, 90, { dim: true })];
      S.spark = [cX(g, colOf(g, 0.48)), cY(g, rowOf(g, 0.3))];
      S.fin = "win"; S.secs = 14; S.burst = 0.8;
    } else if (state === "loss") {
      const p = plan(g);
      S.rects = PRIOR.slice(); S.beacons = BEA_RUN; S.lives = 0;
      const mid = (p.P[1][0] + p.P[2][0]) / 2;
      S.trail = [p.P[0], p.P[1], p.P[2], [p.P[2][0], p.P[2][1] + 7 * g.ch]];
      S.spark = S.trail[3];
      S.cut = { x: mid, y: p.P[1][1] };
      S.hz = [{ k: "loop", pts: p.H1, x: mid + g.cw * 0.4, y: p.P[1][1] - g.ch * 0.15, dx: -1, dy: 0, danger: true }, movingHz(g, p.H2, 140)];
      S.risk = { c0: p.cL, c1: p.cR + 1, r0: p.rT, r1: p.bottom, pct: p.gain, lost: true };
      S.fin = "loss"; S.secs = 8;
    } else {
      stub(); S.secs = 60;
      if (lv === "easy") {
        S.beacons = [[0.3, 0.42], [0.72, 0.44], [0.5, 0.82]];
        S.hz = [hzAt(g, "loop", fracLoop(g, [[0.12, 0.22], [0.88, 0.22], [0.88, 0.66], [0.12, 0.66]]), [0.62, 0.22])];
      } else if (lv === "normal") {
        S.hz = [hzAt(g, "loop", RL, [0.96, 0.4]), hzAt(g, "loop", TL, [0.4, 0.06])];
      } else if (lv === "hard") {
        S.beacons = [[0.16, 0.2], [0.84, 0.3], [0.5, 0.58]];
        S.hz = [hzBounce(g, [0.3, 0.3], [0.8, 0.6]), hzBounce(g, [0.74, 0.56], [-0.7, 0.7]), hzBounce(g, [0.4, 0.78], [0.9, -0.45])];
      } else {
        S.beacons = [[0.2, 0.2], [0.82, 0.36], [0.5, 0.6]];
        S.hz = [hzAt(g, "loop", RL, [0.96, 0.3]), hzAt(g, "loop", TL, [0.3, 0.06]), hzBounce(g, [0.26, 0.45], [0.7, 0.7]), hzBounce(g, [0.74, 0.7], [-0.8, -0.5]), hzAt(g, "patrol", ringPts(g), [0.12, 0.5])];
        S.patrol = true;
      }
    }
  }
  // the land that counts now
  S.own = ownedGrid(g, S.rects, S.cells);
  S.pct = pctOf(g, S.own);
  if (S.sweep && !S.sweep.done) S.pct = Math.round(S.pct + S.plan.gain * S.sweep.f);
  S.bea = S.beacons.map(([u, v]) => {
    const r = rowOf(g, v), c = colOf(g, u), x = cX(g, c), y = cY(g, r);
    let got = S.own[r][c], flash = 0;
    if (S.sweep && !S.sweep.done) {
      const [c0, r0, c1, r1] = S.sweep.region;
      if (c >= c0 && c < c1 && r >= r0 && r < r1 && Math.hypot(x - S.sweep.cx, y - S.sweep.cy) < S.sweep.rad) { got = true; flash = 1; }
    }
    return { x, y, got, flash };
  });
  S.got = S.bea.filter((b) => b.got).length;
  return S;
}
const SCORE = { start: 0, "play-a": 118, "play-b": 92, win: 196, loss: 71, easy: 0, normal: 0, hard: 0, expert: 0 };

/* ───────── drawing helpers ───────── */
function starPathD(cx, cy, ro, ri, n, rot) {
  let d = "";
  for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, r = i % 2 ? ri : ro; d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a)).toFixed(1); }
  return d + "Z";
}
function runsD(g, pred) {
  let d = "";
  for (let r = 0; r < g.rows; r++) {
    let c = 0;
    while (c < 20) {
      if (pred(r, c)) { const c0 = c; while (c < 20 && pred(r, c)) c++; d += `M${(c0 * g.cw).toFixed(2)} ${(r * g.ch).toFixed(2)}h${((c - c0) * g.cw).toFixed(2)}v${g.ch.toFixed(2)}h${(-(c - c0) * g.cw).toFixed(2)}z`; } else c++;
    }
  }
  return d;
}
function edgesD(g, o) {
  const own = (r, c) => r >= 0 && r < g.rows && c >= 0 && c < 20 && o[r][c];
  let d = "";
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < 20; c++) {
    if (!o[r][c]) continue;
    const x = c * g.cw, y = r * g.ch;
    if (r > 0 && !own(r - 1, c)) d += `M${x.toFixed(2)} ${y.toFixed(2)}h${g.cw.toFixed(2)}`;
    if (r < g.rows - 1 && !own(r + 1, c)) d += `M${x.toFixed(2)} ${(y + g.ch).toFixed(2)}h${g.cw.toFixed(2)}`;
    if (c > 0 && !own(r, c - 1)) d += `M${x.toFixed(2)} ${y.toFixed(2)}v${g.ch.toFixed(2)}`;
    if (c < 19 && !own(r, c + 1)) d += `M${(x + g.cw).toFixed(2)} ${y.toFixed(2)}v${g.ch.toFixed(2)}`;
  }
  return d;
}
// circuit-board traces over the whole field (seeded by the grid, so they sit in the same place in every picture), shown
// only through your land: runs along cell centres with a pad at the start and a via at the end
function pcb(g) {
  const rnd = rng(5151 + g.rows), n = Math.round((20 * g.rows) / 6.5);
  let d = "";
  const pads = [], vias = [];
  for (let i = 0; i < n; i++) {
    let c = Math.floor(rnd() * 20), r = Math.floor(rnd() * g.rows), dir = Math.floor(rnd() * 4);
    d += `M${cX(g, c).toFixed(1)} ${cY(g, r).toFixed(1)}`;
    pads.push([cX(g, c), cY(g, r)]);
    const steps = 2 + Math.floor(rnd() * 3);
    for (let k = 0; k < steps; k++) {
      const len = 1 + Math.floor(rnd() * 3);
      c = clamp(c + [len, 0, -len, 0][dir], 0, 19); r = clamp(r + [0, len, 0, -len][dir], 0, g.rows - 1);
      d += `L${cX(g, c).toFixed(1)} ${cY(g, r).toFixed(1)}`;
      dir = (dir + (rnd() < 0.5 ? 1 : 3)) % 4;
    }
    vias.push([cX(g, c), cY(g, r)]);
  }
  return { d, pads, vias };
}
function drawCircuit(g, ck, tone) {
  // tone: "lit" (your land), "new" (lighting right now), "win" (everything bright)
  const grp = s("g");
  const a = tone === "lit" ? 0.5 : 0.95, glow = tone === "lit" ? 0.35 : 0.8;
  grp.append(
    s("path", { d: ck.d, fill: "none", stroke: tone === "new" ? "#fff3c4" : GOLD2, "stroke-width": 3.6, opacity: glow, filter: "url(#dvBlur3)", "stroke-linejoin": "round" }),
    s("path", { d: ck.d, fill: "none", stroke: tone === "new" ? "#fffbe8" : GOLD2, "stroke-width": 1.4, opacity: a, "stroke-linejoin": "round" }),
  );
  for (const [x, y] of ck.pads) grp.append(s("circle", { cx: x, cy: y, r: 2.6, fill: "rgb(40 30 10 / 0.85)", stroke: GOLD2, "stroke-width": 1.3, opacity: tone === "lit" ? 0.7 : 1 }));
  for (const [x, y] of ck.vias) grp.append(s("circle", { cx: x, cy: y, r: tone === "lit" ? 1.8 : 2.3, fill: tone === "lit" ? "#e9cf8a" : "#fffbe8" }));
  return grp;
}

function drawRoute(g, h) {
  const grp = s("g", { opacity: h.dim ? 0.3 : 1 });
  const stroke = { fill: "none", stroke: "rgb(255 120 60 / 0.55)", "stroke-width": 1.6, "stroke-dasharray": "4 5", "stroke-linejoin": "round", "stroke-linecap": "round" };
  const chev = (x, y, dx, dy, sz) => {
    const px = -dy, py = dx;
    return s("path", { d: `M${x - dx * sz + px * sz} ${y - dy * sz + py * sz}L${x + dx * sz} ${y + dy * sz}L${x - dx * sz - px * sz} ${y - dy * sz - py * sz}`, fill: "none", stroke: "rgb(255 140 80 / 0.85)", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" });
  };
  if (h.k === "loop" || h.k === "patrol") {
    const pts = h.pts;
    grp.append(s("path", { d: "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L") + "Z", ...stroke }));
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, by - ay);
      const n = L > g.w * 0.4 ? 2 : 1;
      for (let k = 1; k <= n; k++) { const f = k / (n + 1); grp.append(chev(ax + (bx - ax) * f, ay + (by - ay) * f, (bx - ax) / L, (by - ay) / L, 4)); }
    }
  } else {
    const pts = h.sim.pts;
    grp.append(s("path", { d: "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L"), ...stroke }));
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay);
      grp.append(chev((ax + bx) / 2, (ay + by) / 2, (bx - ax) / L, (by - ay) / L, 4));
    }
    for (const [x, y] of h.sim.hits) grp.append(s("circle", { cx: x, cy: y, r: 3.2, fill: "none", stroke: "rgb(255 140 80 / 0.9)", "stroke-width": 1.6 }));
  }
  return grp;
}

function drawHazard(g, h, tailCells, u) {
  const r = g.cw * 0.6, grp = s("g", { opacity: h.dim ? 0.45 : 1 });
  const { x, y } = h, bx = -h.dx, by = -h.dy;
  grp.append(s("circle", { cx: x, cy: y, r: r * 3.2, fill: `url(#hzG${u})` }));
  if (tailCells > 0 && !h.dim) {
    const L = tailCells * g.cw, ex = x + bx * L, ey = y + by * L, px = -by, py = bx, wv = r * 0.95;
    const id = `tl${u}_${UID++}`;
    grp.append(s("defs", {}, s("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: x, y1: y, x2: ex, y2: ey }, s("stop", { offset: 0, "stop-color": OR, "stop-opacity": 0.85 }), s("stop", { offset: 1, "stop-color": OR, "stop-opacity": 0 }))));
    grp.append(s("path", { d: `M${x + px * wv} ${y + py * wv}L${ex} ${ey}L${x - px * wv} ${y - py * wv}Z`, fill: `url(#${id})` }));
  }
  if (h.danger) {
    grp.append(s("circle", { cx: x, cy: y, r: r * 2.5, fill: "none", stroke: "#ff5a6e", "stroke-width": 1.8, "stroke-dasharray": "3 4" }));
    grp.append(s("circle", { cx: x, cy: y, r: r * 1.9, fill: "none", stroke: "rgb(255 90 110 / 0.5)", "stroke-width": 1.2 }));
  }
  if (h.dim) {
    // fizzled out at the win: a hollow star
    grp.append(s("path", { d: starPathD(x, y, r * 1.4, r * 0.55, 8, 0.2), fill: "none", stroke: "#ffb98a", "stroke-width": 1.2 }));
    return grp;
  }
  grp.append(
    s("path", { d: starPathD(x, y, r * 1.55, r * 0.55, 8, 0.2), fill: OR, stroke: "#ffd7b3", "stroke-width": 0.8, "stroke-linejoin": "round" }),
    s("circle", { cx: x, cy: y, r: r * 0.55, fill: "#fff3e0" }),
  );
  return grp;
}

function drawBeacon(g, b, u) {
  const { x, y, got, flash } = b, r = g.cw * 0.62, grp = s("g");
  grp.append(s("circle", { cx: x, cy: y, r: r * (flash ? 4 : 2.8), fill: `url(#bcG${u})`, opacity: got ? 1 : 0.6 }));
  if (!got) {
    grp.append(
      s("circle", { cx: x, cy: y, r: r * 1.05, fill: "rgb(6 8 15 / 0.6)", stroke: GOLD, "stroke-width": 2, "stroke-dasharray": "4 3" }),
      s("path", { d: `M${x} ${y - r * 0.55}L${x + r * 0.5} ${y}L${x} ${y + r * 0.55}L${x - r * 0.5} ${y}Z`, fill: GOLD2 }),
    );
  } else {
    grp.append(
      s("path", { d: starPathD(x, y, r * 1.6, r * 0.9, 8, 0), fill: GOLD2, opacity: 0.8 }),
      s("circle", { cx: x, cy: y, r: r * 1.05, fill: GOLD, stroke: "#fff6d8", "stroke-width": 1.6 }),
      s("path", { d: `M${x - r * 0.45} ${y}L${x - r * 0.1} ${y + r * 0.38}L${x + r * 0.5} ${y - r * 0.38}`, fill: "none", stroke: "#1a1405", "stroke-width": 2.2, "stroke-linecap": "round", "stroke-linejoin": "round" }),
    );
    if (flash) grp.append(s("circle", { cx: x, cy: y, r: r * 2.4, fill: "none", stroke: "#fff6d8", "stroke-width": 2, opacity: 0.7 }));
  }
  return grp;
}

function drawTrail(g, pts, tone) {
  const d = "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L");
  const a = tone === "red" ? "#ff3b5c" : tone === "gold" ? GOLD2 : CY, b = tone === "red" ? "#ffd0d6" : tone === "gold" ? "#fffbe8" : "#e8fdff";
  const grp = s("g");
  const base = { d, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
  grp.append(
    s("path", { ...base, stroke: a, "stroke-width": g.cw * 0.9, opacity: 0.55, filter: "url(#dvBlur6)" }),
    s("path", { ...base, stroke: a, "stroke-width": 4.5 }),
    s("path", { ...base, stroke: b, "stroke-width": 1.8 }),
  );
  return grp;
}
// the cut wire: short pieces along the trail, knocked off line and fading the further they are from the cut
function drawShattered(g, pts, cut) {
  const grp = s("g"), rnd = rng(31), piece = g.cw * 1.1;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / piece));
    for (let k = 0; k < n; k++) {
      const f0 = (k + 0.12) / n, f1 = (k + 0.82) / n;
      let x0 = ax + (bx - ax) * f0, y0 = ay + (by - ay) * f0, x1 = ax + (bx - ax) * f1, y1 = ay + (by - ay) * f1;
      const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dist = Math.hypot(mx - cut.x, my - cut.y) / g.cw;
      const kick = Math.max(0, 3.2 - dist * 0.25) * g.cw * 0.35, ang = (rnd() - 0.5) * 1.1;
      const ox = (rnd() - 0.5) * kick + (mx - cut.x) * 0.04, oy = (rnd() - 0.2) * kick + g.ch * 0.15 * Math.min(1, dist / 10);
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const rot = (x, y) => [mx + ox + (x - mx) * ca - (y - my) * sa, my + oy + (x - mx) * sa + (y - my) * ca];
      [x0, y0] = rot(x0, y0); [x1, y1] = rot(x1, y1);
      const near = dist < 4;
      grp.append(s("path", { d: `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`, stroke: near ? "#ff8a96" : "#8a5560", "stroke-width": near ? 3.4 : 2.6, "stroke-linecap": "round", opacity: clamp(1 - dist / 40, 0.35, 1) }));
    }
  }
  // sparks thrown from the cut
  for (let i = 0; i < 14; i++) { const a = rnd() * 6.28, dd = g.cw * (1 + rnd() * 2.6); grp.append(s("circle", { cx: cut.x + Math.cos(a) * dd, cy: cut.y + Math.sin(a) * dd, r: 1 + rnd() * 1.4, fill: i % 3 ? "#ffd0d6" : "#fff" })); }
  return grp;
}

function drawSpark(g, x, y, ring, u) {
  const r = g.cw * 0.9, k = (r * 1.45) / 9, grp = s("g");
  grp.append(
    s("circle", { cx: x, cy: y, r: r * 3, fill: `url(#spG${u})` }),
    s("circle", { cx: x, cy: y, r, fill: "#0b1020", stroke: ring || GOLD2, "stroke-width": 2.2 }),
    s("path", { d: BOLT, fill: ring ? "#ffd0d6" : GOLD2, transform: `translate(${x} ${y}) scale(${k})` }),
  );
  return grp;
}

function drawBoard(g, S, u, opts = {}) {
  const own = S.own, L = S.L, win = S.fin === "win", loss = S.fin === "loss";
  const root = svgEl(g.w, g.h, "art");
  const ck = pcb(g);
  const defs = s("defs", {},
    s("pattern", { id: `gridP${u}`, width: g.cw, height: g.ch, patternUnits: "userSpaceOnUse" }, s("path", { d: `M0 0H${g.cw}M0 0V${g.ch}`, stroke: "rgb(130 165 255 / 0.11)", "stroke-width": 1, fill: "none" })),
    s("pattern", { id: `gridG${u}`, width: g.cw, height: g.ch, patternUnits: "userSpaceOnUse" }, s("path", { d: `M0 0H${g.cw}M0 0V${g.ch}`, stroke: "rgb(255 236 170 / 0.12)", "stroke-width": 1, fill: "none" })),
    s("pattern", { id: `hatch${u}`, width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, s("path", { d: "M0 0V8", stroke: S.risk && S.risk.lost ? "rgb(255 90 110 / 0.45)" : "rgb(34 228 255 / 0.32)", "stroke-width": 2 })),
    s("radialGradient", { id: `bg${u}`, cx: "50%", cy: "45%", r: "75%" }, s("stop", { offset: 0, "stop-color": "#101a36" }), s("stop", { offset: 1, "stop-color": "#050810" })),
    s("linearGradient", { id: `claim${u}`, x1: 0, y1: 0, x2: 0.4, y2: 1 }, s("stop", { offset: 0, "stop-color": "#f1d89a", "stop-opacity": win ? 0.5 : 0.3 }), s("stop", { offset: 1, "stop-color": "#b8923f", "stop-opacity": win ? 0.42 : 0.22 })),
    s("linearGradient", { id: `bord${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#e2c07a", "stop-opacity": win ? 0.4 : 0.24 }), s("stop", { offset: 1, "stop-color": "#a8843e", "stop-opacity": win ? 0.32 : 0.18 })),
    s("radialGradient", { id: `hzG${u}` }, s("stop", { offset: 0, "stop-color": "#ff6a2b", "stop-opacity": 0.6 }), s("stop", { offset: 1, "stop-color": "#ff6a2b", "stop-opacity": 0 })),
    s("radialGradient", { id: `bcG${u}` }, s("stop", { offset: 0, "stop-color": "#f6e2ab", "stop-opacity": 0.5 }), s("stop", { offset: 1, "stop-color": "#f6e2ab", "stop-opacity": 0 })),
    s("radialGradient", { id: `spG${u}` }, s("stop", { offset: 0, "stop-color": "#f6e2ab", "stop-opacity": 0.7 }), s("stop", { offset: 1, "stop-color": "#f6e2ab", "stop-opacity": 0 })),
    s("filter", { id: "dvBlur6", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 5 })),
    s("filter", { id: "dvBlur3", x: "-20%", y: "-20%", width: "140%", height: "140%" }, s("feGaussianBlur", { stdDeviation: 2.2 })),
    s("filter", { id: "dvRed" }, s("feColorMatrix", { type: "matrix", values: "0.85 0.55 0.1 0 0.05  0.12 0.2 0.04 0 0  0.1 0.1 0.08 0 0.02  0 0 0 1 0" })),
    s("clipPath", { id: `own${u}` }, s("path", { d: runsD(g, (r, c) => own[r][c]) })),
  );
  root.append(defs);
  const board = s("g", loss ? { filter: "url(#dvRed)" } : {});
  root.append(board);
  board.append(
    s("rect", { width: g.w, height: g.h, fill: "#050810" }),
    s("rect", { width: g.w, height: g.h, fill: `url(#bg${u})` }),
    s("rect", { width: g.w, height: g.h, fill: `url(#gridP${u})` }),
  );
  // what is at stake: the land the exposed wire would enclose, hatched
  if (S.risk && S.trail) {
    const R = S.risk;
    board.append(s("rect", { x: R.c0 * g.cw, y: R.r0 * g.ch, width: (R.c1 - R.c0) * g.cw, height: (R.r1 - R.r0) * g.ch, fill: `url(#hatch${u})` }));
  }
  // your land: gold fill, gold grid, lit circuitry, inner glow
  board.append(
    s("path", { d: runsD(g, (r, c) => own[r][c] && !isBorder(g, r, c)), fill: `url(#claim${u})` }),
    s("path", { d: runsD(g, (r, c) => own[r][c] && isBorder(g, r, c)), fill: `url(#bord${u})` }),
  );
  const clip = s("g", { "clip-path": `url(#own${u})` });
  clip.append(
    s("rect", { width: g.w, height: g.h, fill: `url(#gridG${u})` }),
    drawCircuit(g, ck, win ? "win" : "lit"),
    s("path", { d: edgesD(g, own), fill: "none", stroke: GOLD, "stroke-width": g.cw * 0.9, opacity: win ? 0.8 : 0.5, filter: "url(#dvBlur6)" }),
  );
  board.append(clip);
  // the land being claimed right now: it lights from the closing point outward, circuitry first
  if (S.sweep) {
    const W = S.sweep, [c0, r0, c1, r1] = W.region;
    const rx = c0 * g.cw, ry = r0 * g.ch, rw = (c1 - c0) * g.cw, rh = (r1 - r0) * g.ch;
    const regId = `reg${u}`, cirId = `cir${u}`;
    board.append(s("defs", {},
      s("clipPath", { id: regId }, s("rect", { x: rx, y: ry, width: rw, height: rh })),
      s("clipPath", { id: cirId }, s("circle", { cx: W.cx, cy: W.cy, r: Math.max(0.1, W.rad) }))));
    if (!W.done) board.append(s("rect", { x: rx, y: ry, width: rw, height: rh, fill: "rgb(34 228 255 / 0.08)" }));
    const lit = s("g", { "clip-path": `url(#${regId})` }), inner = s("g", W.done ? {} : { "clip-path": `url(#${cirId})` });
    const fresh = W.done ? 1 - W.settle : 1;
    inner.append(s("rect", { x: rx, y: ry, width: rw, height: rh, fill: `url(#claim${u})` }), s("rect", { x: rx, y: ry, width: rw, height: rh, fill: `url(#gridG${u})` }));
    if (fresh > 0.01) {
      const ng = drawCircuit(g, ck, "new"); ng.setAttribute("opacity", fresh.toFixed(2));
      inner.append(ng, s("rect", { x: rx, y: ry, width: rw, height: rh, fill: "#fff3c8", opacity: (0.16 * fresh).toFixed(2) }));
    }
    lit.append(inner);
    if (!W.done) {
      // the bright front of the sweep
      lit.append(
        s("circle", { cx: W.cx, cy: W.cy, r: Math.max(0.1, W.rad), fill: "none", stroke: "#fffbe8", "stroke-width": g.cw * 0.9, opacity: 0.45, filter: "url(#dvBlur6)" }),
        s("circle", { cx: W.cx, cy: W.cy, r: Math.max(0.1, W.rad), fill: "none", stroke: "#fffbe8", "stroke-width": 2.2 }),
      );
    }
    board.append(lit);
  }
  // the border's outer rail
  const rl = g.cw * 0.42, rlv = g.ch * 0.42;
  board.append(s("path", { d: `M${rl} ${rlv}H${g.w - rl}V${g.h - rlv}H${rl}Z`, fill: "none", stroke: "rgb(255 232 160 / 0.42)", "stroke-width": 1.4 }));
  // the frontier: where your ground ends and the open field begins
  board.append(
    s("path", { d: edgesD(g, own), fill: "none", stroke: GOLD2, "stroke-width": 5, "stroke-linecap": "square", opacity: 0.5, filter: "url(#dvBlur3)" }),
    s("path", { d: edgesD(g, own), fill: "none", stroke: GOLD2, "stroke-width": 1.9, "stroke-linecap": "square" }),
  );
  for (const b of S.bea) board.append(drawBeacon(g, b, u));
  for (const h of S.hz) board.append(drawRoute(g, h));
  if (win) {
    board.append(
      s("defs", {}, s("linearGradient", { id: `sw${u}`, x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0.3, "stop-color": "#fff3c8", "stop-opacity": 0 }), s("stop", { offset: 0.5, "stop-color": "#fff3c8", "stop-opacity": 0.3 }), s("stop", { offset: 0.7, "stop-color": "#fff3c8", "stop-opacity": 0 }))),
      s("rect", { width: g.w, height: g.h, fill: `url(#sw${u})`, "clip-path": `url(#own${u})` }),
    );
  }
  const top = s("g");
  // the wire: cyan while exposed, gold where the sweep has reached, shattered when cut
  if (S.frontier && S.sweep && !S.sweep.done) {
    const mId = `fm${u}`;
    top.append(s("defs", {}, s("mask", { id: mId }, s("rect", { width: g.w, height: g.h, fill: "#fff" }), s("circle", { cx: S.sweep.cx, cy: S.sweep.cy, r: Math.max(0.1, S.sweep.rad), fill: "#000" }))));
    const cyan = drawTrail(g, S.frontier, "cyan"); cyan.setAttribute("mask", `url(#${mId})`);
    top.append(cyan);
  }
  if (S.trail && !S.cut) {
    top.append(drawTrail(g, S.trail, "cyan"));
    // the wire hums: a few motes along it
    const rnd = rng(77);
    for (let i = 0; i < 9; i++) { const p = S.trail[Math.floor(rnd() * S.trail.length)]; top.append(s("circle", { cx: p[0] + (rnd() - 0.5) * g.cw * 1.4, cy: p[1] + (rnd() - 0.5) * g.ch * 1.4, r: 1.2 + rnd() * 1.2, fill: "#bff6ff" })); }
    if (S.near) {
      // where the spark passes nearest: the wire flares white
      const { x, y, hx, hy } = S.near;
      top.append(
        s("circle", { cx: x, cy: y, r: g.cw * 1.6, fill: "#ffffff", opacity: 0.35, filter: "url(#dvBlur6)" }),
        s("path", { d: `M${x} ${y}L${hx} ${hy}`, stroke: "#ffb98a", "stroke-width": 1.4, "stroke-dasharray": "2 3", opacity: 0.9 }),
      );
    }
  }
  if (S.cut) top.append(drawShattered(g, S.trail, S.cut));
  for (const h of S.hz) top.append(drawHazard(g, h, h.dim ? 0 : L.tail, u));
  if (S.cut) {
    const { x, y } = S.cut;
    top.append(
      s("circle", { cx: x, cy: y, r: g.cw * 2.8, fill: "#ff4d6a", opacity: 0.4, filter: "url(#dvBlur6)" }),
      s("path", { d: starPathD(x, y, g.cw * 2.1, g.cw * 0.5, 10, 0.1), fill: "#fff", opacity: 0.9 }),
      s("path", { d: starPathD(x, y, g.cw * 1.4, g.cw * 0.4, 10, 0.5), fill: "#ff4d6a" }),
    );
  }
  const [sx, sy] = S.spark;
  top.append(drawSpark(g, sx, sy, loss ? "#ff5a6e" : null, u));
  if (S.burst > 0) {
    for (const [k, o] of [[2.1, 0.8], [3.2, 0.5], [4.4, 0.28]]) top.append(s("circle", { cx: sx, cy: sy, r: g.cw * k * (1.6 - S.burst * 0.6), fill: "none", stroke: GOLD2, "stroke-width": 2, opacity: o * S.burst }));
    const rnd = rng(9);
    for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, d = g.cw * (2 + rnd() * 3) * (1.5 - S.burst * 0.5); top.append(s("circle", { cx: sx + Math.cos(a) * d, cy: sy + Math.sin(a) * d, r: 1.3 + rnd() * 1.5, fill: GOLD2, opacity: S.burst })); }
  }
  root.append(top);
  if (opts.marks) opts.marks(root);
  // the finish: win glows gold at the edges, loss reddens the whole board
  if (win) {
    root.append(
      s("defs", {}, s("radialGradient", { id: `wb${u}`, cx: "50%", cy: "50%", r: "70%" }, s("stop", { offset: 0.55, "stop-color": "#ffe9a8", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#ffe9a8", "stop-opacity": 0.28 }))),
      s("rect", { width: g.w, height: g.h, fill: `url(#wb${u})` }),
    );
  }
  if (loss) {
    root.append(
      s("defs", {}, s("radialGradient", { id: `lv${u}`, cx: "50%", cy: "50%", r: "75%" }, s("stop", { offset: 0.3, "stop-color": "#ff1f3d", "stop-opacity": 0.06 }), s("stop", { offset: 1, "stop-color": "#ff1f3d", "stop-opacity": 0.45 }))),
      s("rect", { width: g.w, height: g.h, fill: `url(#lv${u})` }),
    );
  }
  // the swipe hint: an arrow up from the spark, and a finger
  if (S.hint) {
    const len = g.ch * 7;
    root.append(
      s("path", { d: `M${sx} ${sy - g.cw * 1.8}V${sy - len}`, fill: "none", stroke: "rgb(246 226 171 / 0.9)", "stroke-width": 3, "stroke-dasharray": "2 8", "stroke-linecap": "round" }),
      s("path", { d: `M${sx - g.cw * 0.8} ${sy - len + g.cw * 0.9}L${sx} ${sy - len}L${sx + g.cw * 0.8} ${sy - len + g.cw * 0.9}`, fill: "none", stroke: GOLD2, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      s("circle", { cx: sx, cy: sy - len * 0.45, r: g.cw * 1.15, fill: "rgb(255 255 255 / 0.14)", stroke: "rgb(255 255 255 / 0.7)", "stroke-width": 2 }),
    );
  }
  return root;
}

// beacons (three diamonds) and lives (three bolts) share one pill; `lost` marks the life that has just gone (cracked, red)
function statusPill(got, n, lost) {
  const svg = svgEl(118, 18, "");
  svg.style.flex = "none";
  for (let i = 0; i < 3; i++) {
    const x = 7 + i * 16, on = i < got;
    svg.append(s("path", { d: `M${x} 2.5L${x + 6} 9L${x} 15.5L${x - 6} 9Z`, fill: on ? GOLD2 : "none", stroke: on ? GOLD2 : "rgb(255 255 255 / 0.45)", "stroke-width": 1.4, "stroke-linejoin": "round" }));
  }
  svg.append(s("path", { d: "M57 2V16", stroke: "rgb(255 255 255 / 0.22)", "stroke-width": 1 }));
  for (let i = 0; i < 3; i++) {
    const x = 70 + i * 19, on = i < n, gone = i === lost;
    svg.append(s("path", { d: BOLT, transform: `translate(${x} 9)`, fill: on ? GOLD2 : "none", stroke: on ? GOLD2 : gone ? "#ff5a6e" : "rgb(255 255 255 / 0.4)", "stroke-width": on ? 0 : 1.4, "stroke-linejoin": "round" }));
    if (gone) svg.append(s("path", { d: `M${x - 6} 3L${x + 6} 15`, stroke: "#ff5a6e", "stroke-width": 1.6, "stroke-linecap": "round" }));
  }
  return h("span", { class: "pill" + (lost != null ? " bad" : got === 3 ? " gold" : ""), style: { padding: "0 10px" } }, svg);
}
const LAND_ICON = () => { const v = svgEl(14, 14, ""); v.append(s("rect", { x: 1, y: 1, width: 12, height: 12, rx: 2, fill: "none", stroke: GOLD2, "stroke-width": 1.6 }), s("rect", { x: 1, y: 6.5, width: 6.5, height: 6.5, fill: GOLD2 })); return v; };
function chip(field, x, y, text, tone, a = 1) {
  const col = tone === "bad" ? "#ff8a96" : tone === "warn" ? "#ffb98a" : "#9ff3ff";
  const el = h("div", { style: { position: "absolute", left: x + "px", top: y + "px", transform: "translate(-50%, -50%)", zIndex: 4, background: "rgb(4 6 12 / 0.8)", border: `1.5px solid ${col}`, borderRadius: "12px", padding: "3px 9px", fontSize: "13px", lineHeight: "16px", fontWeight: 800, color: col, whiteSpace: "nowrap", opacity: a } }, text);
  field.append(el);
  return el;
}

page({
  kind: "arcade",
  grp: "joulz",
  motif: DV_MOTIF,
  render(state, t) {
    const lvKey = isLevel(state) ? state : "normal", L = D_LV[lvKey];
    if (state === "clip") t = clamp(t > 8 ? 8 : t, 0, 8);
    let S = null, G = null;
    const make = (w, hh) => { G = geom(w, hh); S = buildScene(state, G, t); return S; };
    if (state === "reveal") {
      return {
        name: "The Divide",
        reveal: {
          score: 196, title: "Won", sub: "No cuts", mode: "Practice · Normal",
          left: "Land 74% · target 65%", right: "Beacons 3/3",
          board(w, hh) {
            const g = geom(w, hh), Sw = buildScene("win", g, 99);
            Sw.burst = 0; Sw.fin = null; Sw.hz = Sw.hz.map((z) => ({ ...z, dim: true }));
            const p = plan(g);
            const info = document.querySelector(".rv-info span");
            if (info) info.textContent = `Land ${Sw.pct}% · target 65%`;
            // the loops in the order they were closed, with what each gained
            const loops = [
              { r: PRIOR[0] }, { r: PRIOR[2] }, { r: PRIOR[1] }, { c: p.region, near: true }, { r: LATER[0] },
            ].map((o) => {
              if (o.c) { const [c0, r0, c1, r1] = o.c; return { ...o, x0: c0 * g.cw, y0: r0 * g.ch, x1: c1 * g.cw, y1: r1 * g.ch, pct: cellPct(g, c1 - c0, r1 - r0) }; }
              const [u0, v0, u1, v1] = o.r, c0 = colOf(g, u0), c1 = colOf(g, u1), r0 = rowOf(g, v0), r1 = rowOf(g, v1);
              return { ...o, x0: c0 * g.cw, y0: r0 * g.ch, x1: c1 * g.cw, y1: r1 * g.ch, pct: cellPct(g, c1 - c0, r1 - r0) };
            });
            return drawBoard(g, Sw, ++UID, {
              marks(root) {
                loops.forEach((o, i) => {
                  root.append(s("rect", { x: o.x0 + 1.5, y: o.y0 + 1.5, width: o.x1 - o.x0 - 3, height: o.y1 - o.y0 - 3, fill: "none", stroke: "#fff6d8", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.8, rx: 3 }));
                  const big = o.y1 - o.y0 > 60 && o.x1 - o.x0 > 70;
                  const cx = (o.x0 + o.x1) / 2, cy = big ? (o.y0 + o.y1) / 2 : o.y0 + (o.y1 - o.y0) / 2;
                  const lab = big ? `+${o.pct}%` : null;
                  root.append(s("circle", { cx, cy: lab ? cy - 10 : cy, r: 12, fill: "#06080f", stroke: GOLD2, "stroke-width": 2 }),
                    s("text", { x: cx, y: (lab ? cy - 10 : cy) + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: GOLD2 }, String(i + 1)));
                  if (lab) root.append(s("text", { x: cx, y: cy + 18, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff6d8", stroke: "#06080f", "stroke-width": 3, "paint-order": "stroke" }, lab));
                  if (o.near) {
                    const nx = p.P[1][0] + g.cw * 0.9, ny = p.P[1][1] - g.ch * 1.1;
                    root.append(s("circle", { cx: nx, cy: ny, r: g.cw * 1.4, fill: "none", stroke: "#ffb98a", "stroke-width": 2, "stroke-dasharray": "3 3" }),
                      s("text", { x: nx + g.cw * 1.7, y: ny + 4, "font-size": 13, "font-weight": 800, fill: "#ffb98a", stroke: "#06080f", "stroke-width": 3, "paint-order": "stroke" }, "Close!"));
                  }
                });
              },
            });
          },
        },
      };
    }
    const secs0 = state === "clip" ? Math.ceil(17 - t) : state === "play-a" ? 11 : state === "play-b" ? 13 : state === "win" ? 14 : state === "loss" ? 8 : 60;
    const score = state === "clip" ? Math.round(t < T1 ? 92 : 92 + 26 * span(t, SW0, SW1)) : SCORE[state] ?? 0;
    return {
      name: "The Divide",
      score,
      timer: secs0 / 60,
      secs: secs0,
      world: (w, hh) => { make(w, hh); return drawBoard(G, S, ++UID); },
      get pills() {
        const tone = S.pct >= L.target ? "gold" : "";
        return [[L.nm, null, "", "lvl"], ["", `${S.pct}/${L.target}%`, tone, "land " + tone], "sp"];
      },
      overlay(field) {
        const g = G;
        const pills = field.querySelector(".pills");
        pills.querySelector(".lvl").style.cssText = "color:#eef2ff;font-weight:800;border-color:rgb(226 192 122 / 0.6)";
        pills.querySelector(".land").prepend(LAND_ICON());
        pills.append(statusPill(S.got, S.lives, S.fin === "loss" ? 0 : null));
        // what a cut would cost, on the wire itself
        if (S.trail && S.risk && !S.cut && S.risk.pct >= 2) {
          const R = S.risk, narrow = R.c1 - R.c0 < 5;
          const x = narrow ? R.c0 * g.cw - g.cw * 3.4 : ((R.c0 + R.c1) / 2) * g.cw, y = ((R.r0 + R.r1) / 2) * g.ch + (narrow ? 0 : g.ch * 3);
          chip(field, clamp(x, 60, g.w - 60), y, `−${R.pct}% if cut`, S.close ? "warn" : "");
        }
        if (S.close) {
          const hz = S.hz[0];
          field.append(h("div", { class: "juice", style: { left: clamp(hz.x, 50, g.w - 50) + "px", top: hz.y - g.ch * 2.6 + "px", color: "#ffb98a", fontSize: "24px", opacity: S.close.a } }, "Close!"));
        }
        if (S.juiceGain && S.juiceGain.a > 0) {
          const [c0, r0, c1, r1] = S.plan.region, x = ((c0 + c1) / 2) * g.cw, y = ((r0 + r1) / 2) * g.ch - S.juiceGain.rise * g.ch * 3;
          field.append(h("div", { class: "juice", style: { left: x + "px", top: y + "px", color: "#fff1c4", fontSize: "28px", opacity: S.juiceGain.a } }, `+${S.juiceGain.pct}%`));
        }
        if (S.hint) {
          const y = S.spark[1] - g.ch * 7;
          field.append(h("div", { style: { position: "absolute", left: "50%", transform: "translateX(-50%)", top: y - 74 + "px", zIndex: 4, background: "rgb(4 6 12 / 0.72)", border: "1px solid rgb(246 226 171 / 0.5)", borderRadius: "14px", padding: "6px 14px", textAlign: "center", whiteSpace: "nowrap" } },
            h("div", { style: { fontSize: "17px", fontWeight: 800, color: "#f6e2ab", lineHeight: "21px" } }, "Swipe to steer"),
            h("div", { style: { fontSize: "13px", fontWeight: 600, color: "#b5c6dd", lineHeight: "17px" } }, "Leave your ground, then come back")));
        }
        if (S.fin === "loss") {
          const R = S.risk;
          chip(field, clamp(((R.c0 + R.c1) / 2) * g.cw, 70, g.w - 70), ((R.r0 + R.r1) / 2) * g.ch + g.ch * 4, `Cut: −${R.pct}% lost`, "bad");
          field.append(h("div", { class: "juice", style: { left: S.cut.x + "px", top: S.cut.y - g.ch * 3 + "px", color: "#ffd0d6", fontSize: "20px" } }, "Trail cut"));
          const lp = pills.lastElementChild.getBoundingClientRect(), fr = field.getBoundingClientRect();
          field.append(h("div", { class: "juice", style: { left: lp.left - fr.left + 18 + "px", top: lp.bottom - fr.top + 16 + "px", color: "#ff8a96", fontSize: "16px" } }, "−1 life"));
        }
        if (S.patrol) field.append(h("div", { class: "ctl-hint", style: { position: "absolute", left: "12px", top: g.h - g.ch * 2 - 40 + "px", zIndex: 4, background: "rgb(4 6 12 / 0.7)", border: "1px solid rgb(255 120 60 / 0.7)", borderRadius: "14px", padding: "4px 11px", color: "#ffb98a" } }, "Edge patrol in the last 15 s"));
      },
      get run() {
        if (S.fin === "win") return { win: true, title: "Target reached", sub: `${S.pct}% claimed, no cuts`, score: "196", y: 0.6 };
        if (S.fin === "loss") return { win: false, title: "Out of lives", sub: `Third cut at ${S.pct}% claimed`, score: String(SCORE.loss), y: 0.22 };
        return null;
      },
      finish: state === "win" ? "win" : state === "loss" ? "loss" : null,
    };
  },
});
