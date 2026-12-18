// title: The Divide (mockup)
// captions: {"start":"Swipe to leave your gold ground; two sparks roam the field.","play-a":"A loop closes: the enclosed land lights in turn, +28% and a beacon.","play-b":"A long exposed trail, and a spark gliding in above it. Close it or run?","win":"Target reached, no cuts: the board lights gold.","loss":"Last life: a spark cuts the wire, the board reddens.","easy":"Easy: one slow spark, claim 55% of the field.","normal":"Normal: two sparks, claim 65%.","hard":"Hard: three sparks that bounce off walls, claim 72%.","expert":"Expert: four faster sparks, claim 78%, an edge patrol late on."}
// The Divide, drawn for the arcade frame (Joulz group). The world is a 20-column grid that fills the screen: a gold two-cell
// border that is yours, gold claimed land, dark open field with a fine grid, gold beacons to enclose, roaming red-orange
// sparks on telegraphed routes, your gold spark, and the cyan wire it trails while out in the open. The wire is exposed:
// a hazard touching it cuts it. Everything is derived from the world's width and height; nothing is random per run.
const OR = "#ff6a2b", OR2 = "#ffb98a", CY = "#22e4ff", GOLD = "#e2c07a", GOLD2 = "#f6e2ab";
const D_LV = {
  easy: { target: 55, nm: "Easy", tail: 0 },
  normal: { target: 65, nm: "Normal", tail: 1.5 },
  hard: { target: 72, nm: "Hard", tail: 2.4 },
  expert: { target: 78, nm: "Expert", tail: 3.4 },
};
const BOLT = "M1.5 -9L-5 1.5H-0.5L-1.5 9L5.5 -2H1Z";
let UID = 0;

function geom(w, hh) {
  const cw = w / 20, rows = Math.max(24, Math.round(hh / cw)), ch = hh / rows;
  return { w, h: hh, cw, ch, rows, B: 2, IC: 16, IR: rows - 4 };
}
const gpx = (g, u) => (g.B + u * g.IC) * g.cw;
const gpy = (g, v) => (g.B + v * g.IR) * g.ch;
const cX = (g, c) => (c + 0.5) * g.cw;
const cY = (g, r) => (r + 0.5) * g.ch;

function ownedGrid(g, rects) {
  const col = (u) => g.B + Math.round(u * g.IC), row = (v) => g.B + Math.round(v * g.IR);
  const o = Array.from({ length: g.rows }, (_, r) => Array.from({ length: 20 }, (_, c) => r < g.B || r >= g.rows - g.B || c < g.B || c >= 20 - g.B));
  for (const [x0, y0, x1, y1] of rects) for (let r = row(y0); r < row(y1); r++) for (let c = col(x0); c < col(x1); c++) o[r][c] = true;
  return o;
}
const isBorder = (g, r, c) => r < g.B || r >= g.rows - g.B || c < g.B || c >= 20 - g.B;
function pctOf(g, o) {
  let n = 0;
  for (let r = g.B; r < g.rows - g.B; r++) for (let c = g.B; c < 20 - g.B; c++) if (o[r][c]) n++;
  return Math.round((100 * n) / (g.IC * g.IR));
}

/* ───────── the scenes: what is on the field in each of the nine pictures ───────── */
const RL = [[0.8, 0.12], [0.96, 0.12], [0.96, 0.9], [0.8, 0.9]];
const TL = [[0.06, 0.06], [0.62, 0.06], [0.62, 0.24], [0.06, 0.24]];
const BEA = [[0.22, 0.15], [0.86, 0.5], [0.3, 0.78]];
function buildScene(state, g) {
  const lv = isLevel(state) ? state : "normal", L = D_LV[lv];
  const col = (u) => g.B + Math.round(u * g.IC), row = (v) => g.B + Math.round(v * g.IR);
  const bottom = g.B + g.IR;
  const S = { lv, L, state, rects: [], pend: null, beacons: BEA, hz: [], trail: null, spark: [col(0.5), bottom], lives: 3, left: "60 s", cuts: 0, hint: false, col, row, bottom, tmpl: null };
  const stub = (uc, n) => [[col(uc), bottom], [col(uc), bottom - n]];
  if (state === "start") {
    S.hz = [{ k: "loop", pts: RL, at: [0.96, 0.4] }, { k: "loop", pts: TL, at: [0.4, 0.06] }];
    S.hint = true; S.beacons = [[0.22, 0.15], [0.86, 0.5], [0.28, 0.5]];
  } else if (state === "play-a") {
    S.rects = [[0, 0.3, 0.34, 1]];
    const rx0 = col(0.34), rx1 = col(0.72), ry0 = row(0.35);
    S.pend = { r: [0.34, 0.35, 0.72, 1], litTo: 0.6 };
    S.trail = [[rx1, bottom], [rx1, ry0 - 1], [rx0, ry0 - 1]];
    S.spark = [rx0 - 1, ry0 - 1];
    S.hz = [{ k: "loop", pts: RL, at: [0.9, 0.62] }, { k: "loop", pts: TL, at: [0.52, 0.24] }];
    S.left = "34 s"; S.juice = "claim"; S.burst = true;
  } else if (state === "play-b") {
    S.rects = [[0, 0.45, 0.28, 1], [0.66, 0.8, 1, 1]];
    S.trail = [[col(0.58), bottom], [col(0.58), row(0.32)], [col(0.36), row(0.32)], [col(0.36), row(0.56)]];
    S.spark = [col(0.36), row(0.56)];
    S.hz = [
      { k: "loop", pts: [[0.12, 0.06], [0.86, 0.06], [0.86, 0.24], [0.12, 0.24]], at: [0.5, 0.24], danger: true },
      { k: "loop", pts: [[0.8, 0.12], [0.96, 0.12], [0.96, 0.7], [0.8, 0.7]], at: [0.96, 0.5] },
    ];
    S.lives = 2; S.left = "21 s"; S.juice = "close"; S.cuts = 1;
  } else if (state === "win") {
    const ty0 = 0.8;
    let ty = ty0;
    const mk = (t) => [[0, 0, 0.45, 1], [0.45, t, 1, 1]];
    for (; ty > 0.3; ty -= 0.02) if (pctOf(g, ownedGrid(g, mk(ty))) >= L.target + 2) break;
    S.rects = mk(ty);
    S.beacons = [[0.12, 0.2], [0.3, 0.76], [0.84, 0.74]];
    S.hz = [{ k: "loop", pts: [[0.56, 0.08], [0.94, 0.08], [0.94, ty - 0.07], [0.56, ty - 0.07]], at: [0.75, 0.08], dim: true }, { k: "loop", pts: [[0.6, 0.16], [0.9, 0.16], [0.9, ty - 0.14], [0.6, ty - 0.14]], at: [0.9, 0.2], dim: true }];
    S.spark = [col(0.62), row(ty)];
    S.fin = "win"; S.left = "22 s"; S.burst = true; S.juiceAt = [0.72, ty + 0.1]; S.ty = ty;
  } else if (state === "loss") {
    S.rects = [[0, 0.45, 0.34, 1], [0.34, 0.72, 0.78, 1]];
    S.beacons = [[0.22, 0.15], [0.6, 0.55], [0.16, 0.68]];
    S.trail = [[col(0.78), bottom], [col(0.78), row(0.4)], [col(0.56), row(0.4)]];
    S.spark = [col(0.56), row(0.4)];
    S.cut = [col(0.78), row(0.62)];
    S.hz = [{ k: "loop", pts: [[0.78, 0.12], [0.96, 0.12], [0.96, 0.78], [0.78, 0.78]], at: [0.78, 0.62], danger: true }, { k: "loop", pts: TL, at: [0.3, 0.06] }];
    S.fin = "loss"; S.lives = 0; S.left = "14 s"; S.cuts = 3;
  } else {
    // level pictures: the start of a round, the spark a few cells out on its wire
    S.trail = stub(0.5, 4); S.spark = [col(0.5), bottom - 4];
    if (lv === "easy") {
      S.beacons = [[0.3, 0.42], [0.72, 0.44], [0.5, 0.82]];
      S.hz = [{ k: "loop", pts: [[0.12, 0.22], [0.88, 0.22], [0.88, 0.66], [0.12, 0.66]], at: [0.62, 0.22] }];
    } else if (lv === "normal") {
      S.hz = [{ k: "loop", pts: RL, at: [0.96, 0.4] }, { k: "loop", pts: TL, at: [0.4, 0.06] }];
    } else if (lv === "hard") {
      S.beacons = [[0.16, 0.2], [0.84, 0.3], [0.5, 0.58]];
      S.hz = [{ k: "bounce", p: [0.3, 0.3], d: [0.8, 0.6] }, { k: "bounce", p: [0.74, 0.56], d: [-0.7, 0.7] }, { k: "bounce", p: [0.4, 0.78], d: [0.9, -0.45] }];
    } else {
      S.beacons = [[0.2, 0.2], [0.82, 0.36], [0.5, 0.6]];
      S.hz = [{ k: "loop", pts: RL, at: [0.96, 0.3] }, { k: "loop", pts: TL, at: [0.3, 0.06] }, { k: "bounce", p: [0.26, 0.45], d: [0.7, 0.7] }, { k: "bounce", p: [0.74, 0.7], d: [-0.8, -0.5] }, { k: "patrol", at: [0.12, 0.5] }];
      S.patrol = true;
    }
  }
  // the land that counts: what is lit now
  const rects = S.rects.slice();
  if (S.pend) rects.push([S.pend.r[0], S.pend.r[1], S.pend.litTo, S.pend.r[3]]);
  S.own = ownedGrid(g, rects);
  S.pct = pctOf(g, S.own);
  S.got = S.beacons.filter(([u, v]) => S.own[row(v)][col(u)]).length;
  if (S.pend) {
    const full = ownedGrid(g, S.rects.concat([S.pend.r]));
    S.gain = pctOf(g, full) - pctOf(g, ownedGrid(g, S.rects));
  }
  const land = Math.min(100, Math.round((100 * S.pct) / L.target)), bea = Math.round((50 * S.got) / 3);
  S.score = S.fin === "win" ? 196 : land + bea;
  return S;
}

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
function circuit(g, seed, n) {
  const rnd = rng(seed);
  let d = "";
  const nodes = [];
  for (let i = 0; i < n; i++) {
    let c = Math.floor(rnd() * 21), r = Math.floor(rnd() * (g.rows + 1)), dir = rnd() < 0.5 ? 0 : 1;
    d += `M${(c * g.cw).toFixed(1)} ${(r * g.ch).toFixed(1)}`;
    const steps = 2 + Math.floor(rnd() * 4);
    for (let k = 0; k < steps; k++) {
      const len = 1 + Math.floor(rnd() * 3), sg = rnd() < 0.5 ? -1 : 1;
      if (dir === 0) c += sg * len; else r += sg * len;
      d += `L${(c * g.cw).toFixed(1)} ${(r * g.ch).toFixed(1)}`;
      dir = 1 - dir;
    }
    nodes.push([c * g.cw, r * g.ch]);
  }
  return { d, nodes };
}
function nearestOnPoly(pts, x, y) {
  let best = null;
  for (let i = 0; i < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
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
    x += dx * t; y += dy * t; pts.push([x, y]); hits.push([x, y, t === tx ? "v" : "h"]);
    if (t === tx) dx = -dx; else dy = -dy;
  }
  return { pts, hits };
}
function ringPts(g) {
  const ix = g.cw * 1, iy = g.ch * 1;
  return [[ix, iy], [g.w - ix, iy], [g.w - ix, g.h - iy], [ix, g.h - iy]];
}

function hazardsResolve(g, S) {
  return S.hz.map((h) => {
    if (h.k === "loop") {
      const pts = h.pts.map(([u, v]) => [gpx(g, u), gpy(g, v)]);
      const n = nearestOnPoly(pts, gpx(g, h.at[0]), gpy(g, h.at[1]));
      return { ...h, pts, x: n.x, y: n.y, dx: n.dx, dy: n.dy };
    }
    if (h.k === "bounce") {
      const sim = bounceSim(g, [gpx(g, h.p[0]), gpy(g, h.p[1])], h.d, 3);
      const L = Math.hypot(h.d[0], h.d[1]);
      return { ...h, sim, x: sim.pts[0][0], y: sim.pts[0][1], dx: h.d[0] / L, dy: h.d[1] / L };
    }
    const pts = ringPts(g);
    const n = nearestOnPoly(pts, gpx(g, h.at[0]), gpy(g, h.at[1]));
    return { ...h, pts, x: n.x, y: n.y, dx: n.dx, dy: n.dy };
  });
}

function drawRoute(g, h, dim) {
  const grp = s("g", { opacity: dim ? 0.35 : 1 });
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
    for (const [x, y, ax] of h.sim.hits) grp.append(s("circle", { cx: x, cy: y, r: 3.2, fill: "none", stroke: "rgb(255 140 80 / 0.9)", "stroke-width": 1.6 }));
  }
  return grp;
}

function drawHazard(g, h, tailCells, u) {
  const r = g.cw * 0.6, grp = s("g", { opacity: h.dim ? 0.5 : 1 });
  const { x, y } = h, bx = -h.dx, by = -h.dy;
  grp.append(s("circle", { cx: x, cy: y, r: r * 3.2, fill: `url(#hzG${u})` }));
  if (tailCells > 0 && !h.dim) {
    const L = tailCells * g.cw, ex = x + bx * L, ey = y + by * L, px = -by, py = bx, wv = r * 0.95;
    const id = `tl${UID++}`;
    grp.append(s("defs", {}, s("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1: x, y1: y, x2: ex, y2: ey }, s("stop", { offset: 0, "stop-color": OR, "stop-opacity": 0.85 }), s("stop", { offset: 1, "stop-color": OR, "stop-opacity": 0 }))));
    grp.append(s("path", { d: `M${x + px * wv} ${y + py * wv}L${ex} ${ey}L${x - px * wv} ${y - py * wv}Z`, fill: `url(#${id})` }));
  }
  if (h.danger) {
    grp.append(s("circle", { cx: x, cy: y, r: r * 2.5, fill: "none", stroke: "#ff5a6e", "stroke-width": 1.8, "stroke-dasharray": "3 4" }));
    grp.append(s("circle", { cx: x, cy: y, r: r * 1.9, fill: "none", stroke: "rgb(255 90 110 / 0.5)", "stroke-width": 1.2 }));
  }
  grp.append(
    s("path", { d: starPathD(x, y, r * 1.55, r * 0.55, 8, 0.2), fill: OR, stroke: "#ffd7b3", "stroke-width": 0.8, "stroke-linejoin": "round" }),
    s("circle", { cx: x, cy: y, r: r * 0.55, fill: "#fff3e0" }),
  );
  return grp;
}

function drawBeacon(g, x, y, got, u) {
  const r = g.cw * 0.62, grp = s("g");
  grp.append(s("circle", { cx: x, cy: y, r: r * 2.8, fill: `url(#bcG${u})`, opacity: got ? 1 : 0.6 }));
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
  }
  return grp;
}

function drawTrail(g, cells, red, clipId) {
  const pts = cells.map(([c, r]) => [cX(g, c), cY(g, r)]);
  const d = "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L");
  const a = red ? "#ff3b5c" : CY, b = red ? "#ffd0d6" : "#e8fdff";
  const grp = s("g", clipId ? { "clip-path": `url(#${clipId})` } : {});
  const base = { d, fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" };
  grp.append(
    s("path", { ...base, stroke: a, "stroke-width": g.cw * 0.9, opacity: 0.55, filter: "url(#blur6)" }),
    s("path", { ...base, stroke: a, "stroke-width": 4.5 }),
    s("path", { ...base, stroke: b, "stroke-width": 1.8 }),
  );
  return grp;
}

function drawSpark(g, x, y, ring, u) {
  const r = g.cw * 0.9, k = (r * 1.45) / 9, grp = s("g");
  grp.append(
    s("circle", { cx: x, cy: y, r: r * 3, fill: `url(#spG${u})` }),
    s("circle", { cx: x, cy: y, r, fill: "#0b1020", stroke: ring || GOLD2, "stroke-width": 2.2 }),
    s("path", { d: BOLT, fill: GOLD2, transform: `translate(${x} ${y}) scale(${k})` }),
  );
  return grp;
}

function drawBoard(g, S, u) {
  const own = S.own, L = S.L, win = S.fin === "win", loss = S.fin === "loss";
  const root = svgEl(g.w, g.h, "art");
  const defs = s("defs", {},
    s("pattern", { id: `gridP${u}`, width: g.cw, height: g.ch, patternUnits: "userSpaceOnUse" }, s("path", { d: `M0 0H${g.cw}M0 0V${g.ch}`, stroke: "rgb(130 165 255 / 0.11)", "stroke-width": 1, fill: "none" })),
    s("pattern", { id: `gridG${u}`, width: g.cw, height: g.ch, patternUnits: "userSpaceOnUse" }, s("path", { d: `M0 0H${g.cw}M0 0V${g.ch}`, stroke: "rgb(255 236 170 / 0.17)", "stroke-width": 1, fill: "none" })),
    s("radialGradient", { id: `bg${u}`, cx: "50%", cy: "45%", r: "75%" }, s("stop", { offset: 0, "stop-color": "#101a36" }), s("stop", { offset: 1, "stop-color": "#050810" })),
    s("linearGradient", { id: `claim${u}`, x1: 0, y1: 0, x2: 0.4, y2: 1 }, s("stop", { offset: 0, "stop-color": "#f1d89a", "stop-opacity": win ? 0.62 : 0.4 }), s("stop", { offset: 1, "stop-color": "#b8923f", "stop-opacity": win ? 0.5 : 0.28 })),
    s("linearGradient", { id: `bord${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#e2c07a", "stop-opacity": win ? 0.42 : 0.26 }), s("stop", { offset: 1, "stop-color": "#a8843e", "stop-opacity": win ? 0.34 : 0.2 })),
    s("radialGradient", { id: `hzG${u}` }, s("stop", { offset: 0, "stop-color": "#ff6a2b", "stop-opacity": 0.6 }), s("stop", { offset: 1, "stop-color": "#ff6a2b", "stop-opacity": 0 })),
    s("radialGradient", { id: `bcG${u}` }, s("stop", { offset: 0, "stop-color": "#f6e2ab", "stop-opacity": 0.5 }), s("stop", { offset: 1, "stop-color": "#f6e2ab", "stop-opacity": 0 })),
    s("radialGradient", { id: `spG${u}` }, s("stop", { offset: 0, "stop-color": "#f6e2ab", "stop-opacity": 0.7 }), s("stop", { offset: 1, "stop-color": "#f6e2ab", "stop-opacity": 0 })),
    s("filter", { id: "blur6", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 5 })),
    s("filter", { id: "blur3", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 2.4 })),
    s("filter", { id: "redTint" }, s("feColorMatrix", { type: "matrix", values: "0.85 0.55 0.1 0 0.05  0.12 0.2 0.04 0 0  0.1 0.1 0.08 0 0.02  0 0 0 1 0" })),
    s("clipPath", { id: `own${u}` }, s("path", { d: runsD(g, (r, c) => own[r][c]) })),
  );
  root.append(defs);
  const board = s("g", loss ? { filter: "url(#redTint)" } : {});
  root.append(board);
  board.append(
    s("rect", { width: g.w, height: g.h, fill: "#050810" }),
    s("rect", { width: g.w, height: g.h, fill: `url(#bg${u})` }),
    s("rect", { width: g.w, height: g.h, fill: `url(#gridP${u})` }),
  );
  // the enclosed region still waiting to be lit: a faint cyan tint inside the wire
  if (S.pend) {
    const [x0, y0, x1, y1] = S.pend.r, c0 = S.col(x0), c1 = S.col(x1), r0 = S.row(y0), r1 = S.row(y1);
    board.append(s("rect", { x: c0 * g.cw, y: r0 * g.ch, width: (c1 - c0) * g.cw, height: (r1 - r0) * g.ch, fill: "rgb(34 228 255 / 0.07)" }));
  }
  board.append(
    s("path", { d: runsD(g, (r, c) => own[r][c] && !isBorder(g, r, c)), fill: `url(#claim${u})` }),
    s("path", { d: runsD(g, (r, c) => own[r][c] && isBorder(g, r, c)), fill: `url(#bord${u})` }),
  );
  // circuit traces, inner glow and the fine grid, all kept inside your ground
  const ck = circuit(g, 5151, 70), clip = s("g", { "clip-path": `url(#own${u})` });
  clip.append(
    s("rect", { width: g.w, height: g.h, fill: `url(#gridG${u})` }),
    s("path", { d: ck.d, fill: "none", stroke: "rgb(255 232 160 / 0.3)", "stroke-width": 1.2, "stroke-linejoin": "round" }),
    ...ck.nodes.map(([x, y]) => s("circle", { cx: x, cy: y, r: 2, fill: "rgb(40 30 10 / 0.8)", stroke: "rgb(255 232 160 / 0.5)", "stroke-width": 1.1 })),
    s("path", { d: edgesD(g, own), fill: "none", stroke: GOLD, "stroke-width": g.cw * 0.9, opacity: win ? 0.8 : 0.5, filter: "url(#blur6)" }),
  );
  board.append(clip);
  // the border's outer rail
  const rl = g.cw * 0.42, rlv = g.ch * 0.42;
  board.append(s("path", { d: `M${rl} ${rlv}H${g.w - rl}V${g.h - rlv}H${rl}Z`, fill: "none", stroke: "rgb(255 232 160 / 0.42)", "stroke-width": 1.4 }));
  // the frontier: where your ground ends and the open field begins
  board.append(
    s("path", { d: edgesD(g, own), fill: "none", stroke: GOLD2, "stroke-width": 5, "stroke-linecap": "square", opacity: 0.5, filter: "url(#blur3)" }),
    s("path", { d: edgesD(g, own), fill: "none", stroke: GOLD2, "stroke-width": 1.9, "stroke-linecap": "square" }),
  );
  // the claim wave: a bright band where the enclosed land is lighting in turn
  if (S.pend) {
    const wx = S.col(S.pend.litTo) * g.cw, y0 = S.row(S.pend.r[1]) * g.ch, y1 = S.row(S.pend.r[3]) * g.ch;
    board.append(s("defs", {}, s("linearGradient", { id: `wv${u}`, x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#fff6d8", "stop-opacity": 0 }), s("stop", { offset: 0.8, "stop-color": "#fff6d8", "stop-opacity": 0.5 }), s("stop", { offset: 1, "stop-color": "#ffffff", "stop-opacity": 0.85 }))),
      s("rect", { x: wx - g.cw * 3.2, y: y0, width: g.cw * 3.2, height: y1 - y0, fill: `url(#wv${u})` }),
      s("rect", { x: wx - 1.2, y: y0, width: 2.4, height: y1 - y0, fill: "#fffbe8" }));
  }
  // beacons
  for (const [bu, bv] of S.beacons) {
    const r = S.row(bv), c = S.col(bu);
    board.append(drawBeacon(g, cX(g, c), cY(g, r), own[r][c], u));
  }
  // telegraphed routes, then everything that moves
  const hz = hazardsResolve(g, S);
  for (const h of hz) board.append(drawRoute(g, h, h.dim));
  // win: a light sweep and a warm bloom over the lit board
  if (win) {
    board.append(
      s("defs", {}, s("linearGradient", { id: `sw${u}`, x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0.3, "stop-color": "#fff3c8", "stop-opacity": 0 }), s("stop", { offset: 0.5, "stop-color": "#fff3c8", "stop-opacity": 0.3 }), s("stop", { offset: 0.7, "stop-color": "#fff3c8", "stop-opacity": 0 }))),
      s("rect", { width: g.w, height: g.h, fill: `url(#sw${u})`, "clip-path": `url(#own${u})` }),
    );
  }
  const top = s("g");
  if (S.trail) {
    let clipId = null;
    if (S.pend) {
      clipId = `tc${u}`;
      top.append(s("defs", {}, s("clipPath", { id: clipId }, s("rect", { x: S.col(S.pend.litTo) * g.cw, y: 0, width: g.w, height: g.h }))));
    }
    top.append(drawTrail(g, S.trail, loss, clipId));
    if (!S.pend && !loss) {
      const rnd = rng(77);
      for (let i = 0; i < 9; i++) { const [c, r] = S.trail[Math.floor(rnd() * S.trail.length)]; top.append(s("circle", { cx: cX(g, c) + (rnd() - 0.5) * g.cw * 1.4, cy: cY(g, r) + (rnd() - 0.5) * g.ch * 1.4, r: 1.2 + rnd() * 1.2, fill: "#bff6ff" })); }
    }
  }
  for (const h of hz) top.append(drawHazard(g, h, h.dim ? 0 : L.tail, u));
  // the edge patrol, drawn on your ground (Expert)
  if (S.cut) {
    const [c, r] = S.cut, x = cX(g, c), y = cY(g, r);
    top.append(
      s("circle", { cx: x, cy: y, r: g.cw * 2.8, fill: "#ff4d6a", opacity: 0.35, filter: "url(#blur6)" }),
      s("path", { d: starPathD(x, y, g.cw * 2.1, g.cw * 0.5, 10, 0.1), fill: "#fff", opacity: 0.9 }),
      s("path", { d: starPathD(x, y, g.cw * 1.4, g.cw * 0.4, 10, 0.5), fill: "#ff4d6a" }),
    );
    // jagged flash running back along the wire
    const rnd = rng(31);
    const pts = S.trail.map(([cc, rr]) => [cX(g, cc), cY(g, rr)]);
    let dpath = `M${pts[0][0]} ${pts[0][1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / (g.cw * 0.9)));
      for (let k = 1; k <= n; k++) { const f = k / n, off = k === n ? 0 : (rnd() - 0.5) * g.cw * 0.9, nx = ax + (bx - ax) * f + (Math.abs(by - ay) > Math.abs(bx - ax) ? off : 0), ny = ay + (by - ay) * f + (Math.abs(by - ay) > Math.abs(bx - ax) ? 0 : off); dpath += `L${nx.toFixed(1)} ${ny.toFixed(1)}`; }
    }
    top.append(s("path", { d: dpath, fill: "none", stroke: "#ffffff", "stroke-width": 1.4, opacity: 0.9, "stroke-linejoin": "round" }));
  }
  const [sc, sr] = S.spark;
  top.append(drawSpark(g, cX(g, sc), cY(g, sr), loss ? "#ff5a6e" : null, u));
  if (S.burst) {
    const x = cX(g, sc), y = cY(g, sr);
    for (const [k, o] of [[2.1, 0.8], [3.2, 0.5], [4.4, 0.28]]) top.append(s("circle", { cx: x, cy: y, r: g.cw * k, fill: "none", stroke: GOLD2, "stroke-width": 2, opacity: o }));
    const rnd = rng(9);
    for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, d = g.cw * (2 + rnd() * 3); top.append(s("circle", { cx: x + Math.cos(a) * d, cy: y + Math.sin(a) * d, r: 1.3 + rnd() * 1.5, fill: GOLD2 })); }
  }
  root.append(top);
  if (S.patrol) {
    // label chip for the patrol sits in the overlay (HTML); nothing extra here
  }
  // the finish: win glows gold at the edges, loss reddens the whole board
  if (win) {
    root.append(
      s("defs", {}, s("radialGradient", { id: `wb${u}`, cx: "50%", cy: "50%", r: "70%" }, s("stop", { offset: 0.55, "stop-color": "#ffe9a8", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#ffe9a8", "stop-opacity": 0.28 }))),
      s("rect", { width: g.w, height: g.h, fill: `url(#wb${u})` }),
      s("rect", { x: 2, y: 2, width: g.w - 4, height: g.h - 4, fill: "none", stroke: GOLD2, "stroke-width": 3, opacity: 0.85, rx: 8 }),
    );
  }
  if (loss) {
    root.append(
      s("defs", {}, s("radialGradient", { id: `lv${u}`, cx: "50%", cy: "50%", r: "75%" }, s("stop", { offset: 0.3, "stop-color": "#ff1f3d", "stop-opacity": 0.08 }), s("stop", { offset: 1, "stop-color": "#ff1f3d", "stop-opacity": 0.5 }))),
      s("rect", { width: g.w, height: g.h, fill: `url(#lv${u})` }),
      s("rect", { x: 2, y: 2, width: g.w - 4, height: g.h - 4, fill: "none", stroke: "#ff5a6e", "stroke-width": 3, opacity: 0.9, rx: 8 }),
    );
  }
  // the swipe hint: an arrow up from the spark, and a finger
  if (S.hint) {
    const x = cX(g, sc), y = cY(g, sr), len = g.ch * 7;
    root.append(
      s("path", { d: `M${x} ${y - g.cw * 1.8}V${y - len}`, fill: "none", stroke: "rgb(246 226 171 / 0.9)", "stroke-width": 3, "stroke-dasharray": "2 8", "stroke-linecap": "round" }),
      s("path", { d: `M${x - g.cw * 0.8} ${y - len + g.cw * 0.9}L${x} ${y - len}L${x + g.cw * 0.8} ${y - len + g.cw * 0.9}`, fill: "none", stroke: GOLD2, "stroke-width": 3.4, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      s("circle", { cx: x, cy: y - len * 0.45, r: g.cw * 1.15, fill: "rgb(255 255 255 / 0.14)", stroke: "rgb(255 255 255 / 0.7)", "stroke-width": 2 }),
    );
    for (const sg of [-1, 1]) root.append(s("path", { d: `M${x + sg * g.cw * 2.2 - sg * g.cw * 0.5} ${y - g.cw * 0.7}L${x + sg * g.cw * 2.2 + sg * g.cw * 0.4} ${y}L${x + sg * g.cw * 2.2 - sg * g.cw * 0.5} ${y + g.cw * 0.7}`, fill: "none", stroke: "rgb(246 226 171 / 0.6)", "stroke-width": 2.8, "stroke-linecap": "round", "stroke-linejoin": "round" }));
  }
  return root;
}

function livesPill(n, bad) {
  const svg = svgEl(66, 18, "");
  svg.style.flex = "none";
  for (let i = 0; i < 3; i++) {
    const on = i < n;
    svg.append(s("path", { d: BOLT, transform: `translate(${10 + i * 23} 9) scale(1)`, fill: on ? GOLD2 : "none", stroke: on ? GOLD2 : "rgb(255 255 255 / 0.4)", "stroke-width": on ? 0 : 1.4, "stroke-linejoin": "round" }));
  }
  const pill = h("span", { class: "pill" + (bad ? " bad" : ""), style: { marginLeft: "auto", padding: "0 10px" } }, svg);
  return pill;
}

page({
  kind: "arcade",
  grp: "joulz",
  render(state) {
    const g = geom(innerWidth, innerHeight - 56);
    const S = buildScene(state, g);
    const L = S.L;
    return {
      name: "The Divide",
      sub: `Joulz · ${L.nm} · ${S.left}`,
      score: S.score,
      progress: S.fin === "win" ? 1 : S.fin === "loss" ? clamp(S.pct / L.target, 0, 1) : clamp(S.pct / L.target, 0, 1),
      pills: [
        ["Land", `${S.pct}/${L.target}%`, S.pct >= L.target ? "gold" : "", S.pct >= L.target ? "gold" : ""],
        ["Beacons", `${S.got}/3`, S.got === 3 ? "gold" : ""],
      ],
      world: (w, hh) => drawBoard(geom(w, hh), S, ++UID),
      overlay(world, w, hh) {
        const g2 = geom(w, hh);
        world.querySelector(".pills").append(livesPill(S.lives, S.fin === "loss"));
        const at = (u, v, txt, color, extra) => world.append(h("div", { class: "juice", style: { left: gpx(g2, u) + "px", top: gpy(g2, v) + "px", color, ...extra } }, txt));
        if (S.hint) {
          const y = cY(g2, S.spark[1]) - g2.ch * 7;
          world.append(h("div", { style: { position: "absolute", left: "50%", transform: "translateX(-50%)", top: y - 74 + "px", zIndex: 4, background: "rgb(4 6 12 / 0.72)", border: "1px solid rgb(246 226 171 / 0.5)", borderRadius: "14px", padding: "6px 14px", textAlign: "center", whiteSpace: "nowrap" } },
            h("div", { style: { fontSize: "17px", fontWeight: 800, color: "#f6e2ab", lineHeight: "21px" } }, "Swipe to steer"),
            h("div", { style: { fontSize: "13px", fontWeight: 600, color: "#b5c6dd", lineHeight: "17px" } }, "Leave your ground, then come back")));
        }
        if (S.juice === "claim") at(0.16, 0.62, `+${S.gain}%`, "#fff1c4", { fontSize: "26px" });
        if (S.juice === "close") at(0.5, 0.145, "Close!", "#ff9a63", { fontSize: "19px" });
        if (S.fin === "win") at(0.5, S.ty + 0.09, "Target reached", "#fff1c4", { fontSize: "20px" });
        if (S.fin === "loss") world.append(h("div", { class: "juice", style: { left: cX(g2, S.cut[0]) - g2.cw * 6 + "px", top: cY(g2, S.cut[1]) - g2.ch * 4 + "px", color: "#ffd0d6", fontSize: "20px" } }, "Trail cut"));
        if (S.patrol) world.append(h("div", { class: "ctl-hint", style: { position: "absolute", left: "12px", top: g2.h - g2.ch * 2 - 56 + "px", zIndex: 4, background: "rgb(4 6 12 / 0.7)", border: "1px solid rgb(255 120 60 / 0.7)", borderRadius: "14px", padding: "4px 11px", color: "#ffb98a" } }, "Edge patrol in the last 15 s"));
      },
      run: S.fin === "win"
        ? { win: true, title: "Target reached", sub: `${S.pct}% claimed, no cuts`, score: "196", stats: [[S.pct + "%", "Land"], ["3/3", "Beacons"], ["0", "Cuts"], ["0:38", "Time"]] }
        : S.fin === "loss"
        ? { win: false, title: "Out of lives", sub: `Third cut at ${S.pct}% claimed`, score: String(S.score), stats: [[S.pct + "%", "Land"], [S.got + "/3", "Beacons"], ["3", "Cuts"], ["0:46", "Time"]] }
        : null,
    };
  },
});
