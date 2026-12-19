// title: The Divide (mockup)
// captions: {"start": "Swipe anywhere to steer; the thumb rests on the gold strip under the board. Open ground is bevelled smoked glass; your land is raised gold.", "play-a": "The loop closes in the chain window: the claim front floods the new land with gold, its light spilling onto the glass, +22% and Chain ×2.", "play-b": "Close! A plasma spark glides past the wire, lighting the glass orange, and the chain window is down to 1.6 s.", "win": "Target reached with no cuts: the gold pulses, every open bevel catches gold light and the sparks fizzle out.", "loss": "Last life: a spark cuts the wire, the trail shatters, the land it held is lost and the board browns out in red.", "reveal": "The reveal: the finished board with each loop numbered in order, its gain, and the near miss marked.", "easy": "Easy: one slow spark, claim 55% of the field.", "normal": "Normal: two sparks, claim 65%.", "hard": "Hard: three sparks that bounce off the walls, claim 72%.", "expert": "Expert: four faster sparks, claim 78%, and an edge patrol on your own ground late on.", "clip": "Out with 5.6 s left on the chain, a spark glides past (Close!), home in time: the claim front sweeps the gold in, Chain ×2."}
// The Divide, drawn for the arcade frame (Joulz group), round 4 look round. The world is a 20-column grid that fills the field.
// The two materials are Blender plates rendered once per field size (src/3d/divide.py, from the 3D-SCENE block below): open
// ground is bevelled smoked-glass tiles over faint ghost circuitry, your land (the two-cell border and every claim) a raised
// slab of brushed gold with glowing traces, shown through the cells you hold. A third plate (the tiles' bevels alone) is tinted
// and masked so the sparks, the wire and the claim front throw light on the glass. Over that, drawn live: gold beacons, the
// red-orange sparks on lit routes, your gold spark, the cyan wire it trails while out in the open (a hazard touching it cuts
// it, and the land inside it, hatched with "−n% if cut", is lost with a life), and the claim front. Everything is derived
// from the field's own width and height (passed to world()), and from t for the clip; nothing is random per run.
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
let ST = 0; // the clock the current board is drawn at (pulses, plasma, halo)

// ==3D-SCENE== Everything the Blender plates (src/3d/divide.py) and the page share: the grid for a field size and the circuit
// traces etched into your land. The script runs this block through node, so the tiles it renders sit exactly on the cells the
// sim uses (arcade bounds rule) and the live pulses drawn here run along the traces baked into the gold. Plain JS only.
const DV3 = (() => {
  // the field sizes the plates are rendered for (CSS px): the play field and the reveal board at 375×667 and 390×844
  const SIZES = [[359, 537], [374, 714], [359, 426], [374, 603]];
  const TILE = { gap: 2.2, bevel: 2.4, height: 5, claimH: 7 }; // px: the seam between tiles, the bevel, the tile and gold slab heights
  function rnd32(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let x = Math.imul(a ^ (a >>> 15), 1 | a);
      x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
  }
  function geom(w, hh) {
    const cw = w / 20, rows = Math.max(24, Math.round(hh / cw)), ch = hh / rows;
    return { w, h: hh, cw, ch, rows, B: 2, IC: 16, IR: rows - 4 };
  }
  // circuit traces over the whole field (seeded by the grid, so they sit in the same place in every picture): runs along
  // cell centres with a pad at the start and a via at the end
  function pcb(g) {
    const rnd = rnd32(5151 + g.rows), n = Math.round((20 * g.rows) / 6.5), cl = (v, a, b) => Math.max(a, Math.min(b, v));
    const cx = (c) => (c + 0.5) * g.cw, cy = (r) => (r + 0.5) * g.ch;
    let d = "";
    const pads = [], vias = [], lines = [];
    for (let i = 0; i < n; i++) {
      let c = Math.floor(rnd() * 20), r = Math.floor(rnd() * g.rows), dir = Math.floor(rnd() * 4);
      const line = [[cx(c), cy(r)]];
      d += `M${cx(c).toFixed(1)} ${cy(r).toFixed(1)}`;
      pads.push([cx(c), cy(r)]);
      const steps = 2 + Math.floor(rnd() * 3);
      for (let k = 0; k < steps; k++) {
        const len = 1 + Math.floor(rnd() * 3);
        c = cl(c + [len, 0, -len, 0][dir], 0, 19); r = cl(r + [0, len, 0, -len][dir], 0, g.rows - 1);
        d += `L${cx(c).toFixed(1)} ${cy(r).toFixed(1)}`;
        line.push([cx(c), cy(r)]);
        dir = (dir + (rnd() < 0.5 ? 1 : 3)) % 4;
      }
      vias.push([cx(c), cy(r)]);
      lines.push(line);
    }
    return { d, pads, vias, lines };
  }
  const plate = (kind, w, hh) => `assets/3d/divide/${kind}-${Math.round(w)}x${Math.round(hh)}.webp`;
  return { SIZES, TILE, geom, pcb, plate };
})();
// ==END 3D-SCENE==

/* ───────── the grid ───────── */
const geom = DV3.geom;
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
const CHAIN_WIN = 6; // seconds to close the next loop of 5%+ and keep the chain
const T0 = 0.5, T1 = 5.4, SW0 = 5.5, SW1 = 7.4, CLOSE0 = 3.3, CLOSE1 = 5.0;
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
// which way the spark is heading (for the swipe strip): "up", "down", "left", "right" or null when at home
function headingOf(S) {
  if (!S.trail || S.trail.length < 2) return S.hint ? "up" : null;
  const a = S.trail[S.trail.length - 2], b = S.trail[S.trail.length - 1], dx = b[0] - a[0], dy = b[1] - a[1];
  return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up";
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
    const x = clamp((t - SW0) / (SW1 - SW0), 0, 1), f = x * x * (3 - 2 * x); // the front eases in and out: the hero moment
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
  // the chain: the last loop (5%+) closed 0.4 s before the clip starts, so the window to close this one runs out at 5.6 s;
  // this loop closes at 5.4 s, just in time, and the chain goes to x2 with a fresh window
  S.chain = t < T1 ? { n: 1, left: CHAIN_WIN - (t + 0.4) } : { n: 2, left: CHAIN_WIN - (t - T1), pop: clamp((t - T1) / 0.25, 0, 1) * clamp((7.6 - t) / 0.5, 0, 1) };
  return S;
}

/* ───────── the scenes for every picture ───────── */
function buildScene(state, g, t) {
  const lv = isLevel(state) ? state : "normal", L = D_LV[lv];
  let S;
  if (state === "clip") S = runScene(g, t);
  else if (state === "play-a") S = runScene(g, 6.45);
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
const pcb = DV3.pcb;
function drawCircuit(g, ck, tone, pt) {
  // the traces themselves are baked into the gold plate (src/3d/divide.py); this draws the light on them. tone: "lit" (your
  // land), "new" (lighting right now: the traces burn white), "win" (everything bright); pt: the clock for the pulses that
  // run along the traces (energy flowing through the land you hold)
  const grp = s("g");
  if (tone !== "lit") {
    const hot = tone === "new";
    grp.append(
      s("path", { d: ck.d, fill: "none", stroke: hot ? "#fff3c4" : GOLD2, "stroke-width": 4.2, opacity: hot ? 0.85 : 0.45, filter: "url(#dvBlur3)", "stroke-linejoin": "round" }),
      s("path", { d: ck.d, fill: "none", stroke: "#fffbe8", "stroke-width": 1.5, opacity: hot ? 0.95 : 0.45, "stroke-linejoin": "round" }),
    );
    for (const [x, y] of ck.vias) grp.append(s("circle", { cx: x, cy: y, r: 2.2, fill: "#fffbe8", opacity: hot ? 1 : 0.6 }));
  }
  if (pt != null) {
    // pulses: short bright packets running along every trace, with a soft bloom
    const off = (-pt * 70).toFixed(1);
    grp.append(
      s("path", { d: ck.d, fill: "none", stroke: "#fff6d0", "stroke-width": 5, "stroke-dasharray": "7 58", "stroke-dashoffset": off, "stroke-linecap": "round", opacity: 0.6, filter: "url(#dvBlur3)" }),
      s("path", { d: ck.d, fill: "none", stroke: "#ffffff", "stroke-width": 2, "stroke-dasharray": "7 58", "stroke-dashoffset": off, "stroke-linecap": "round", opacity: tone === "lit" ? 0.8 : 0.95 }),
    );
  }
  return grp;
}
// the gold frame round the board: a bevelled metal moulding (lit from the top left), an engraved line, an inner lip that
// throws a shadow on the field, and a screw head in each corner
function drawFrame(g, u, tone) {
  const fw = g.cw * 0.95, fh = g.ch * 0.95, W = g.w, H = g.h, grp = s("g");
  const hot = tone === "win" ? 1 : 0;
  const side = (id, x1, y1, x2, y2, a, b) => s("linearGradient", { id: id + u, x1, y1, x2, y2 }, s("stop", { offset: 0, "stop-color": a }), s("stop", { offset: 0.55, "stop-color": b }), s("stop", { offset: 1, "stop-color": a }));
  grp.append(s("defs", {},
    side("frT", 0, 0, 0, 1, hot ? "#fff8dc" : "#fff1c4", hot ? "#f1d38c" : "#caa65c"),
    side("frL", 0, 0, 1, 0, hot ? "#ffeeb8" : "#e9cf8a", hot ? "#d6b36a" : "#9c7a38"),
    side("frR", 1, 0, 0, 0, hot ? "#e9cf8a" : "#9c7a38", hot ? "#b8923f" : "#5e4720"),
    side("frB", 0, 1, 0, 0, hot ? "#d8b874" : "#7a5c26", hot ? "#a8843e" : "#3e2e12"),
    s("radialGradient", { id: `scr${u}`, cx: "35%", cy: "30%", r: "75%" }, s("stop", { offset: 0, "stop-color": "#fff6d8" }), s("stop", { offset: 0.6, "stop-color": "#b8923f" }), s("stop", { offset: 1, "stop-color": "#4a3818" }))));
  grp.append(
    s("path", { d: `M0 0H${W}L${W - fw} ${fh}H${fw}Z`, fill: `url(#frT${u})` }),
    s("path", { d: `M0 0L${fw} ${fh}V${H - fh}L0 ${H}Z`, fill: `url(#frL${u})` }),
    s("path", { d: `M${W} 0V${H}L${W - fw} ${H - fh}V${fh}Z`, fill: `url(#frR${u})` }),
    s("path", { d: `M0 ${H}H${W}L${W - fw} ${H - fh}H${fw}Z`, fill: `url(#frB${u})` }),
    // the mitred corners, the engraved line and the outer highlight
    s("path", { d: `M0 0L${fw} ${fh}M${W} 0L${W - fw} ${fh}M0 ${H}L${fw} ${H - fh}M${W} ${H}L${W - fw} ${H - fh}`, stroke: "rgb(60 40 10 / 0.6)", "stroke-width": 1 }),
    s("rect", { x: fw * 0.45, y: fh * 0.45, width: W - fw * 0.9, height: H - fh * 0.9, fill: "none", stroke: "rgb(70 48 12 / 0.55)", "stroke-width": 1.2 }),
    s("rect", { x: fw * 0.45 + 1, y: fh * 0.45 + 1, width: W - fw * 0.9, height: H - fh * 0.9, fill: "none", stroke: "rgb(255 246 214 / 0.35)", "stroke-width": 0.8 }),
    s("rect", { x: 0.75, y: 0.75, width: W - 1.5, height: H - 1.5, fill: "none", stroke: "rgb(255 250 230 / 0.7)", "stroke-width": 1.5, rx: 2 }),
    // the inner lip: a dark line and a soft shadow falling onto the board
    s("rect", { x: fw + 2, y: fh + 2, width: W - fw * 2 - 4, height: H - fh * 2 - 4, fill: "none", stroke: "rgb(0 0 0 / 0.55)", "stroke-width": 5, filter: "url(#dvBlur3)" }),
    s("rect", { x: fw, y: fh, width: W - fw * 2, height: H - fh * 2, fill: "none", stroke: "rgb(30 20 4 / 0.9)", "stroke-width": 1.4 }),
    s("rect", { x: fw - 1.2, y: fh - 1.2, width: W - fw * 2 + 2.4, height: H - fh * 2 + 2.4, fill: "none", stroke: "rgb(255 240 190 / 0.45)", "stroke-width": 0.9 }),
  );
  for (const [x, y] of [[fw / 2, fh / 2], [W - fw / 2, fh / 2], [fw / 2, H - fh / 2], [W - fw / 2, H - fh / 2]]) {
    const r = Math.min(fw, fh) * 0.3;
    grp.append(s("circle", { cx: x, cy: y, r, fill: `url(#scr${u})`, stroke: "rgb(40 28 8 / 0.8)", "stroke-width": 0.8 }),
      s("path", { d: `M${x - r * 0.6} ${y + r * 0.35}L${x + r * 0.6} ${y - r * 0.35}`, stroke: "rgb(40 28 8 / 0.85)", "stroke-width": 1.2 }));
  }
  if (hot) grp.append(s("rect", { x: 0, y: 0, width: W, height: H, fill: "none", stroke: "#fff3c8", "stroke-width": fw * 0.8, opacity: 0.35, filter: "url(#dvBlur6)" }));
  return grp;
}
// the electric front of a claim: a clean bright wavefront (gold glow, white core) with a crackle of lightning re-struck
// every frame riding on it, forked bolts reaching back into the land just claimed, and sparks flung outward
function surgeFront(g, cx, cy, rad, t, f) {
  const grp = s("g"), n = 72, rnd = rng(1000 + Math.floor(t * 24));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * 6.2832, rr = rad + (i % n ? (rnd() - 0.5) * g.cw * 0.55 : 0);
    d += (i ? "L" : "M") + (cx + Math.cos(a) * rr).toFixed(1) + " " + (cy + Math.sin(a) * rr).toFixed(1);
  }
  grp.append(
    s("circle", { cx, cy, r: Math.max(0.1, rad - g.cw * 0.6), fill: "none", stroke: "#ff9a2e", "stroke-width": g.cw * 3, opacity: 0.35, filter: "url(#dvMB1)" }),
    s("circle", { cx, cy, r: rad, fill: "none", stroke: "#ffb347", "stroke-width": g.cw * 1.5, opacity: 0.8, filter: "url(#dvBlur6)" }),
    s("circle", { cx, cy, r: rad, fill: "none", stroke: "#fff3c8", "stroke-width": 5, opacity: 0.95 }),
    s("circle", { cx, cy, r: rad, fill: "none", stroke: "#ffffff", "stroke-width": 2 }),
    s("circle", { cx, cy, r: rad + g.cw * 0.45, fill: "none", stroke: "#9ff3ff", "stroke-width": 1.4, opacity: 0.55 }),
    s("path", { d, fill: "none", stroke: "#9ff3ff", "stroke-width": 3.2, opacity: 0.5, filter: "url(#dvBlur3)" }),
    s("path", { d, fill: "none", stroke: "#ffffff", "stroke-width": 1.3, "stroke-linejoin": "round" }),
  );
  // forked bolts reaching back into the land just claimed
  for (let k = 0; k < 9; k++) {
    const a = rnd() * 6.2832, len = g.cw * (1.2 + rnd() * 1.8);
    let x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad, bd = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let j = 1; j <= 4; j++) { const rr = rad - (len * j) / 4, aj = a + (rnd() - 0.5) * 0.3; bd += `L${(cx + Math.cos(aj) * rr).toFixed(1)} ${(cy + Math.sin(aj) * rr).toFixed(1)}`; }
    grp.append(s("path", { d: bd, fill: "none", stroke: "#fff8e0", "stroke-width": 1.2, opacity: 0.8 }));
  }
  // particles flung outward, older ones further out and smaller
  const pr = rng(4242);
  for (let i = 0; i < 60; i++) {
    const a = pr() * 6.2832, ph = (t * 2.6 + pr()) % 1, dd = rad + g.cw * (0.2 + ph * 2.4) * (0.6 + pr() * 0.6);
    grp.append(s("circle", { cx: cx + Math.cos(a) * dd, cy: cy + Math.sin(a) * dd, r: (1 - ph) * 2 + 0.4, fill: i % 4 ? "#fff3c8" : "#9ff3ff", opacity: ((1 - ph) * f + 0.1).toFixed(2) }));
  }
  return grp;
}

function drawRoute(g, h) {
  const grp = s("g", { opacity: h.dim ? 0.3 : 1 });
  // a lit track etched in the glass: a soft orange glow with a fine bright core (no longer a dashed line)
  const stroke = { fill: "none", stroke: "rgb(255 140 80 / 0.42)", "stroke-width": 1, "stroke-linejoin": "round", "stroke-linecap": "round" };
  const glowS = { ...stroke, stroke: "rgb(255 106 43 / 0.26)", "stroke-width": 4, filter: "url(#dvBlur3)" };
  const chev = (x, y, dx, dy, sz) => {
    const px = -dy, py = dx;
    return s("path", { d: `M${x - dx * sz + px * sz} ${y - dy * sz + py * sz}L${x + dx * sz} ${y + dy * sz}L${x - dx * sz - px * sz} ${y - dy * sz - py * sz}`, fill: "none", stroke: "rgb(255 140 80 / 0.85)", "stroke-width": 1.8, "stroke-linecap": "round", "stroke-linejoin": "round" });
  };
  if (h.k === "loop" || h.k === "patrol") {
    const pts = h.pts;
    const d = "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L") + "Z";
    grp.append(s("path", { d, ...glowS }), s("path", { d, ...stroke }));
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], L = Math.hypot(bx - ax, by - ay);
      const n = L > g.w * 0.4 ? 2 : 1;
      for (let k = 1; k <= n; k++) { const f = k / (n + 1); grp.append(chev(ax + (bx - ax) * f, ay + (by - ay) * f, (bx - ax) / L, (by - ay) / L, 4)); }
    }
  } else {
    const pts = h.sim.pts;
    const d = "M" + pts.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L");
    grp.append(s("path", { d, ...glowS }), s("path", { d, ...stroke }));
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
  // a plasma orb: hot corona, two counter-turning spike crowns, a white core and three orbiting embers
  const sp = (ST + (h.x % 7)) * 2.4;
  grp.append(
    s("circle", { cx: x, cy: y, r: r * 1.9, fill: OR, opacity: 0.45, filter: "url(#dvBlur3)" }),
    s("path", { d: starPathD(x, y, r * 1.75, r * 0.7, 9, sp), fill: "#ff3d1f", opacity: 0.75, "stroke-linejoin": "round" }),
    s("path", { d: starPathD(x, y, r * 1.45, r * 0.6, 7, -sp * 1.3), fill: OR, stroke: "#ffd7b3", "stroke-width": 0.8, "stroke-linejoin": "round" }),
    s("circle", { cx: x, cy: y, r: r * 0.78, fill: `url(#hzC${u})` }),
  );
  for (let k = 0; k < 3; k++) { const a = sp * 1.6 + k * 2.094, rr = r * 2.05; grp.append(s("circle", { cx: x + Math.cos(a) * rr, cy: y + Math.sin(a) * rr * 0.8, r: 1.6, fill: "#ffd7b3" })); }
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
  const rot = ((ST || 0) * 140) % 360, rr = r * 1.45, c = 2 * Math.PI * rr;
  grp.append(
    s("circle", { cx: x, cy: y, r: r * 3, fill: `url(#spG${u})` }),
    s("circle", { cx: x, cy: y, r: rr, fill: "none", stroke: ring || GOLD2, "stroke-width": 1.8, "stroke-dasharray": `${c * 0.18} ${c * 0.07}`, transform: `rotate(${rot.toFixed(1)} ${x} ${y})`, opacity: 0.75 }),
    s("circle", { cx: x, cy: y, r, fill: `url(#spB${u})`, stroke: ring || GOLD2, "stroke-width": 2.2 }),
    s("path", { d: BOLT, fill: ring ? "#ffd0d6" : GOLD2, transform: `translate(${x} ${y}) scale(${k})` }),
  );
  return grp;
}

// a soft-edged mask of a region of cells (spreading `ex` cells past it), so light can spill past the edge of new land
function softRegion(g, id, [c0, r0, c1, r1], ex) {
  return s("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: g.w, height: g.h },
    s("rect", { x: (c0 - ex) * g.cw, y: (r0 - ex) * g.ch, width: (c1 - c0 + ex * 2) * g.cw, height: (r1 - r0 + ex * 2) * g.ch, fill: "#fff", filter: `url(#dvMB${ex > 1.5 ? 2 : 1})` }));
}
// a jagged bolt from (x0, y0) to (x1, y1), re-struck by rnd
function boltD(x0, y0, x1, y1, rnd, n = 6, amp = 0.22) {
  const L = Math.hypot(x1 - x0, y1 - y0), px = -(y1 - y0) / L, py = (x1 - x0) / L;
  let d = `M${x0.toFixed(1)} ${y0.toFixed(1)}`;
  for (let i = 1; i <= n; i++) {
    const f = i / n, j = i === n ? 0 : (rnd() - 0.5) * 2 * amp * L * Math.sin(Math.PI * f);
    d += `L${(x0 + (x1 - x0) * f + px * j).toFixed(1)} ${(y0 + (y1 - y0) * f + py * j).toFixed(1)}`;
  }
  return d;
}
// the claim, under the HUD: the gold floods the new land behind the front, a molten band just behind it, and the tiles
// flip one by one as the wave reaches them (cell by cell, so it reads as the board's own cells turning)
function drawSweep(g, S, u, ck) {
  const W = S.sweep, [c0, r0, c1, r1] = W.region, grp = s("g");
  const rx = c0 * g.cw, ry = r0 * g.ch, rw = (c1 - c0) * g.cw, rh = (r1 - r0) * g.ch;
  const regId = `reg${u}`, cirId = `cir${u}`, hotId = `hot${u}`, rad = Math.max(0.1, W.rad);
  grp.append(s("defs", {},
    s("clipPath", { id: regId }, s("rect", { x: rx, y: ry, width: rw, height: rh })),
    s("clipPath", { id: cirId }, s("circle", { cx: W.cx, cy: W.cy, r: rad })),
    s("mask", { id: hotId, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: g.w, height: g.h }, s("circle", { cx: W.cx, cy: W.cy, r: Math.max(0.1, rad - g.cw * 1.6), fill: "none", stroke: "#fff", "stroke-width": g.cw * 3.4, filter: "url(#dvMB1)" }))));
  const lit = s("g", { "clip-path": `url(#${regId})` }), inner = s("g", W.done ? {} : { "clip-path": `url(#${cirId})` });
  const fresh = W.done ? 1 - W.settle : 1;
  inner.append(plateImg(g, "claim"));
  if (fresh > 0.01) {
    // the fresh land: hottest just behind the front, cooling towards the closing point (a radial mask)
    const coolId = `cool${u}`, cg = `coolG${u}`;
    grp.append(s("defs", {},
      s("radialGradient", { id: cg, gradientUnits: "userSpaceOnUse", cx: W.cx, cy: W.cy, r: Math.max(1, rad) }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": W.done ? 1 : 0.12 }), s("stop", { offset: 0.7, "stop-color": "#fff", "stop-opacity": W.done ? 1 : 0.3 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 1 })),
      s("mask", { id: coolId, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: g.w, height: g.h }, s("rect", { width: g.w, height: g.h, fill: W.done ? "#fff" : `url(#${cg})` }))));
    const fg = s("g", { mask: `url(#${coolId})`, opacity: fresh.toFixed(2) });
    fg.append(plateImg(g, "claim", { filter: "url(#dvHot)", opacity: 0.45 }), drawCircuit(g, ck, "new", ST));
    inner.append(fg);
  }
  if (!W.done) {
    // the molten band just behind the front
    const band = plateImg(g, "claim", { filter: "url(#dvHot)", mask: `url(#${hotId})` });
    inner.append(band, s("circle", { cx: W.cx, cy: W.cy, r: Math.max(0.1, rad - g.cw * 1.2), fill: "none", stroke: "#fff4d0", "stroke-width": g.cw * 2.4, opacity: 0.35, filter: "url(#dvMB1)" }));
  }
  lit.append(inner);
  if (!W.done) {
    // the tiles flipping: each cell the front has just crossed flashes white-gold and fades; the cells just ahead of it
    // pre-charge cyan
    const wave = s("g");
    wave.style.mixBlendMode = "screen";
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) {
      const d = Math.hypot(cX(g, c) - W.cx, cY(g, r) - W.cy), k = (rad - d) / (g.cw * 2.4);
      if (k > 0 && k < 1) wave.append(s("rect", { x: c * g.cw + 1.2, y: r * g.ch + 1.2, width: g.cw - 2.4, height: g.ch - 2.4, rx: 2, fill: "#ffe09a", opacity: (Math.pow(1 - k, 1.5) * 0.7).toFixed(2) }));
      else if (k <= 0 && k > -0.4) wave.append(s("rect", { x: c * g.cw + 1.5, y: r * g.ch + 1.5, width: g.cw - 3, height: g.ch - 3, rx: 2, fill: "none", stroke: "#9ff3ff", "stroke-width": 1.4, opacity: ((1 + k / 0.4) * 0.7).toFixed(2) }));
    }
    lit.append(wave);
  }
  grp.append(lit);
  return grp;
}
// the claim, over everything (so the bloom catches it): the electric front, the closed wire turning white-hot gold where
// the front has passed, and arcs leaping off the front where it meets the open field, throwing sparks
function sweepTop(g, S, u) {
  const W = S.sweep, [c0, r0, c1, r1] = W.region, grp = s("g"), rad = Math.max(0.1, W.rad);
  const rx = c0 * g.cw, ry = r0 * g.ch, rx1 = c1 * g.cw, ry1 = r1 * g.ch, regId = `regT${u}`, inId = `inT${u}`;
  grp.append(s("defs", {},
    s("clipPath", { id: regId }, s("rect", { x: rx, y: ry, width: rx1 - rx, height: ry1 - ry })),
    s("mask", { id: inId, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: g.w, height: g.h }, s("circle", { cx: W.cx, cy: W.cy, r: rad, fill: "#fff" }))));
  if (S.frontier) {
    const goldW = drawTrail(g, S.frontier, "gold"); goldW.setAttribute("mask", `url(#${inId})`);
    grp.append(goldW);
  }
  // the front's glow, spilling a little past the new land
  const xg = `xgT${u}`;
  grp.append(s("defs", {}, softRegion(g, xg, W.region, 0.6)));
  const spill = s("g", { mask: `url(#${xg})` }, s("circle", { cx: W.cx, cy: W.cy, r: rad, fill: "none", stroke: "#ffc45e", "stroke-width": g.cw * 2.4, opacity: 0.45, filter: "url(#dvMB1)" }));
  spill.style.mixBlendMode = "screen";
  grp.append(spill);
  const fr = s("g", { "clip-path": `url(#${regId})` });
  fr.append(s("circle", { cx: W.cx, cy: W.cy, r: rad, fill: "none", stroke: "#fff1c4", "stroke-width": g.cw * 1.4, opacity: 0.55, filter: "url(#dvBlur6)" }));
  fr.append(surgeFront(g, W.cx, W.cy, rad, ST, 1 - W.f * 0.5));
  grp.append(fr);
  // where the front meets the edge of the new land: arcs jump out onto the open tiles
  const rnd = rng(500 + Math.floor(ST * 20)), hits = [];
  for (const x of [rx, rx1]) { const dy = Math.sqrt(Math.max(0, rad * rad - (x - W.cx) ** 2)); for (const y of [W.cy - dy, W.cy + dy]) if (y > ry && y < ry1 && rad > Math.abs(x - W.cx)) hits.push([x, y, x === rx ? -1 : 1, 0]); }
  for (const y of [ry, ry1]) { const dx = Math.sqrt(Math.max(0, rad * rad - (y - W.cy) ** 2)); for (const x of [W.cx - dx, W.cx + dx]) if (x > rx && x < rx1 && rad > Math.abs(y - W.cy)) hits.push([x, y, 0, y === ry ? -1 : 1]); }
  for (const [x, y, nx, ny] of hits) {
    if (x <= g.cw * 2 || x >= g.w - g.cw * 2 || y <= g.ch * 2 || y >= g.h - g.ch * 2) continue; // not into the border
    const sg = s("circle", { cx: x, cy: y, r: g.cw * 3.2, fill: `url(#spG${u})`, opacity: 0.8 });
    sg.style.mixBlendMode = "screen";
    grp.append(sg, s("circle", { cx: x, cy: y, r: g.cw * 0.9, fill: "#ffe7a0", opacity: 0.7, filter: "url(#dvBlur3)" }), s("circle", { cx: x, cy: y, r: 2.6, fill: "#fff" }));
    for (let k = 0; k < 3; k++) {
      const a = Math.atan2(ny, nx) + (rnd() - 0.5) * 1.6, len = g.cw * (1.4 + rnd() * 2.2);
      const d = boltD(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, rnd, 5, 0.3);
      grp.append(s("path", { d, fill: "none", stroke: "#9ff3ff", "stroke-width": 3, opacity: 0.5, filter: "url(#dvBlur3)" }), s("path", { d, fill: "none", stroke: "#ffffff", "stroke-width": 1.3, "stroke-linejoin": "round" }));
    }
    for (let k = 0; k < 10; k++) {
      const a = Math.atan2(ny, nx) + (rnd() - 0.5) * 2.4, ph = (ST * 3 + rnd()) % 1, dd = g.cw * (0.5 + ph * 3.4);
      grp.append(s("circle", { cx: x + Math.cos(a) * dd, cy: y + Math.sin(a) * dd + ph * ph * g.ch, r: (1 - ph) * 1.8 + 0.5, fill: k % 3 ? "#fff3c8" : "#9ff3ff", opacity: (1 - ph).toFixed(2) }));
    }
  }
  return grp;
}
// the edge of your land split by which way it faces the key light (top left): the lit lip (open ground above or to the
// left of gold) and the shaded lip (open ground below or to the right)
function edgesSplit(g, o) {
  const own = (r, c) => r >= 0 && r < g.rows && c >= 0 && c < 20 && o[r][c];
  let lit = "", dark = "";
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < 20; c++) {
    if (!o[r][c]) continue;
    const x = c * g.cw, y = r * g.ch;
    if (r > 0 && !own(r - 1, c)) lit += `M${x.toFixed(2)} ${y.toFixed(2)}h${g.cw.toFixed(2)}`;
    if (c > 0 && !own(r, c - 1)) lit += `M${x.toFixed(2)} ${y.toFixed(2)}v${g.ch.toFixed(2)}`;
    if (r < g.rows - 1 && !own(r + 1, c)) dark += `M${x.toFixed(2)} ${(y + g.ch).toFixed(2)}h${g.cw.toFixed(2)}`;
    if (c < 19 && !own(r, c + 1)) dark += `M${(x + g.cw).toFixed(2)} ${y.toFixed(2)}v${g.ch.toFixed(2)}`;
  }
  return { lit, dark };
}
// the Blender plates (src/3d/divide.py): open glass, your gold, and the bevel-light pass the page tints and masks
const plateImg = (g, kind, extra = {}) => s("image", { href: DV3.plate(kind, g.w, g.h), x: 0, y: 0, width: g.w, height: g.h, preserveAspectRatio: "none", ...extra });
// light falling on the open tiles' bevels: the rim plate, tinted, through a soft mask, added like light
function rimLight(g, u, maskKids, tint, op = 1, blur = 0) {
  const id = `rl${u}_${UID++}`;
  const m = s("mask", { id, maskUnits: "userSpaceOnUse", x: 0, y: 0, width: g.w, height: g.h });
  const holder = s("g", blur ? { filter: `url(#dvMB${blur})` } : {});
  for (const k of [].concat(maskKids)) holder.append(k);
  m.append(holder);
  const img = plateImg(g, "rim", { mask: `url(#${id})`, filter: `url(#dvT${tint})`, opacity: op });
  img.style.mixBlendMode = "screen";
  return [s("defs", {}, m), img];
}
// the plates as hidden <img>s too, so the shooters wait for them before the picture is taken
function preload(host, g) {
  for (const k of ["open", "claim", "rim"]) host.append(h("img", { src: DV3.plate(k, g.w, g.h), alt: "", style: { display: "none" } }));
}
const glowDot = (g, u, x, y, r) => s("circle", { cx: x, cy: y, r, fill: `url(#rlG${u})` });

function drawBoard(g, S, u, opts = {}) {
  const own = S.own, L = S.L, win = S.fin === "win", loss = S.fin === "loss";
  const root = svgEl(g.w, g.h, "art");
  const ck = pcb(g);
  const tint = (id, r, gg, b) => s("filter", { id: `dvT${id}`, "color-interpolation-filters": "sRGB" }, s("feColorMatrix", { type: "matrix", values: `${r} 0 0 0 0  0 ${gg} 0 0 0  0 0 ${b} 0 0  0 0 0 1 0` }));
  const openD = runsD(g, (r, c) => !own[r][c]);
  const defs = s("defs", {},
    s("pattern", { id: `hatch${u}`, width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, s("path", { d: "M0 0V8", stroke: S.risk && S.risk.lost ? "rgb(255 90 110 / 0.4)" : "rgb(34 228 255 / 0.26)", "stroke-width": 2 })),
    s("radialGradient", { id: `hzG${u}` }, s("stop", { offset: 0, "stop-color": "#ff6a2b", "stop-opacity": 0.6 }), s("stop", { offset: 1, "stop-color": "#ff6a2b", "stop-opacity": 0 })),
    s("radialGradient", { id: `bcG${u}` }, s("stop", { offset: 0, "stop-color": "#f6e2ab", "stop-opacity": 0.5 }), s("stop", { offset: 1, "stop-color": "#f6e2ab", "stop-opacity": 0 })),
    s("radialGradient", { id: `spG${u}` }, s("stop", { offset: 0, "stop-color": "#f6e2ab", "stop-opacity": 0.7 }), s("stop", { offset: 1, "stop-color": "#f6e2ab", "stop-opacity": 0 })),
    s("radialGradient", { id: `rlG${u}` }, s("stop", { offset: 0, "stop-color": "#fff" }), s("stop", { offset: 0.35, "stop-color": "#fff", "stop-opacity": 0.6 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
    s("radialGradient", { id: `hzC${u}`, cx: "40%", cy: "38%" }, s("stop", { offset: 0, "stop-color": "#ffffff" }), s("stop", { offset: 0.55, "stop-color": "#fff0d0" }), s("stop", { offset: 1, "stop-color": "#ffb070" })),
    s("radialGradient", { id: `spB${u}`, cx: "38%", cy: "32%", r: "80%" }, s("stop", { offset: 0, "stop-color": "#2a3560" }), s("stop", { offset: 1, "stop-color": "#070a16" })),
    // the room: a soft key from the top left and a falloff to the bottom right, over the rendered plates
    s("radialGradient", { id: `key${u}`, cx: "12%", cy: "6%", r: "95%" }, s("stop", { offset: 0, "stop-color": "#dfe8ff", "stop-opacity": 0.1 }), s("stop", { offset: 0.5, "stop-color": "#dfe8ff", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0 })),
    s("radialGradient", { id: `vig${u}`, cx: "42%", cy: "40%", r: "78%" }, s("stop", { offset: 0.5, "stop-color": "#000", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.36 })),
    s("filter", { id: "dvBloom", x: "-20%", y: "-20%", width: "140%", height: "140%" }, s("feGaussianBlur", { stdDeviation: 7 })),
    s("filter", { id: "dvBlur6", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 5 })),
    s("filter", { id: "dvBlur3", x: "-20%", y: "-20%", width: "140%", height: "140%" }, s("feGaussianBlur", { stdDeviation: 2.2 })),
    s("filter", { id: "dvMB1", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: g.cw * 0.8 })),
    s("filter", { id: "dvMB2", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: g.cw * 2 })),
    s("filter", { id: "dvHot", "color-interpolation-filters": "sRGB" }, s("feComponentTransfer", {}, s("feFuncR", { type: "linear", slope: 1.55, intercept: 0.08 }), s("feFuncG", { type: "linear", slope: 1.35, intercept: 0.04 }), s("feFuncB", { type: "linear", slope: 0.85, intercept: 0 }))),
    tint("Gold", 1, 0.78, 0.42), tint("Hot", 1, 0.92, 0.7), tint("Or", 1, 0.42, 0.16), tint("Cy", 0.25, 0.85, 1), tint("Red", 1, 0.25, 0.32), tint("Cool", 0.55, 0.7, 1),
    s("filter", { id: "dvRed" }, s("feColorMatrix", { type: "matrix", values: "0.78 0.12 0 0 0.01  0.03 0.4 0 0 0  0 0.02 0.22 0 0  0 0 0 1 0" })), // the brown-out: the land's power fails
    s("clipPath", { id: `own${u}` }, s("path", { d: runsD(g, (r, c) => own[r][c]) })),
    s("clipPath", { id: `open${u}` }, s("path", { d: openD || "M0 0" })),
  );
  root.append(defs);
  const board = s("g", loss ? { filter: "url(#dvRed)" } : {});
  root.append(board);
  // 1. the open field: smoked-glass tiles over dark ghost circuitry (Blender), the room's key light and falloff
  board.append(plateImg(g, "open"), s("rect", { width: g.w, height: g.h, fill: `url(#key${u})` }));
  // 2. light on the open tiles' bevels: your spark (gold), each plasma spark (orange), the exposed wire (cyan), the cut (red)
  const [sx, sy] = S.spark;
  const lights = [];
  lights.push(...rimLight(g, u, glowDot(g, u, sx, sy, g.cw * 5.5), "Gold", 0.95));
  for (const hz of S.hz) if (!hz.dim) lights.push(...rimLight(g, u, glowDot(g, u, hz.x, hz.y, g.cw * 4.2), "Or", 0.9));
  if (S.trail && !S.cut) lights.push(...rimLight(g, u, s("path", { d: "M" + S.trail.map((p) => p.map((n) => n.toFixed(1)).join(" ")).join("L"), fill: "none", stroke: "#fff", "stroke-width": g.cw * 2.2, "stroke-linejoin": "round", "stroke-linecap": "round" }), "Cy", 0.85, 1));
  if (S.cut) lights.push(...rimLight(g, u, glowDot(g, u, S.cut.x, S.cut.y, g.cw * 7), "Red", 1));
  if (S.sweep && !S.sweep.done) {
    // the claim front's light spilling past the new land onto the open tiles round it, and a fainter ring running on
    // across the whole field (the shock of the claim catching every bevel it passes)
    const W = S.sweep, [c0, r0, c1, r1] = W.region, rid = `srg${u}`;
    lights.push(s("defs", {}, s("clipPath", { id: rid }, s("rect", { x: c0 * g.cw, y: r0 * g.ch, width: (c1 - c0) * g.cw, height: (r1 - r0) * g.ch }))));
    const ring = s("g", { "clip-path": `url(#${rid})` }, s("circle", { cx: W.cx, cy: W.cy, r: Math.max(0.1, W.rad), fill: "none", stroke: "#fff", "stroke-width": g.cw * 4.5 }));
    lights.push(...rimLight(g, u, s("g", {}, ring), "Hot", 1, 2));
    lights.push(...rimLight(g, u, s("g", {}, s("circle", { cx: W.cx, cy: W.cy, r: Math.max(0.1, W.rad), fill: "none", stroke: "#fff", "stroke-width": g.cw * 1.6, "clip-path": `url(#${rid})` })), "Hot", 1, 1));
    // the front carrying on as light past the edge of the new land, onto the open tiles round it, fading over 4 cells
    lights.push(s("defs", {}, softRegion(g, `sxg${u}`, W.region, 2.5)));
    lights.push(...rimLight(g, u, s("g", {}, s("circle", { cx: W.cx, cy: W.cy, r: Math.max(0.1, W.rad), fill: "none", stroke: "#fff", "stroke-width": g.cw * 2.2, mask: `url(#sxg${u})` })), "Hot", 1, 1));
    const shock = W.rad * 1.35 + g.cw * 3;
    lights.push(...rimLight(g, u, s("circle", { cx: W.cx, cy: W.cy, r: shock, fill: "none", stroke: "#fff", "stroke-width": g.cw * 1.4 }), "Gold", (1 - W.f) * 0.4, 1));
  }
  // the finishes light every open bevel: gold for a win, red for the last cut
  if (win || loss) lights.push(...rimLight(g, u, s("rect", { width: g.w, height: g.h, fill: "#fff" }), win ? "Gold" : "Red", win ? 0.45 : 0.55));
  board.append(...lights);
  // 3. what is at stake: the land the exposed wire would enclose, hatched over the glass
  if (S.risk && S.trail) {
    const R = S.risk;
    board.append(s("rect", { x: R.c0 * g.cw, y: R.r0 * g.ch, width: (R.c1 - R.c0) * g.cw, height: (R.r1 - R.r0) * g.ch, fill: R.lost ? "rgb(255 60 90 / 0.08)" : "rgb(34 228 255 / 0.06)" }),
      s("rect", { x: R.c0 * g.cw, y: R.r0 * g.ch, width: (R.c1 - R.c0) * g.cw, height: (R.r1 - R.r0) * g.ch, fill: `url(#hatch${u})` }));
  }
  // 4. the raised gold slab's shadow on the open tiles (a soft contact shadow, longer away from the light)
  const ES = edgesSplit(g, own);
  const shade = s("g", { "clip-path": `url(#open${u})` });
  shade.append(
    s("path", { d: ES.dark, fill: "none", stroke: "#000", "stroke-width": g.cw * 0.9, opacity: 0.75, filter: "url(#dvBlur3)", transform: `translate(${(g.cw * 0.22).toFixed(1)} ${(g.ch * 0.26).toFixed(1)})` }),
    s("path", { d: ES.lit + ES.dark, fill: "none", stroke: "#000", "stroke-width": g.cw * 0.5, opacity: 0.55, filter: "url(#dvBlur3)" }),
  );
  board.append(shade);
  // 5. your land: the gold plate through the cells you hold, its traces running with light
  board.append(plateImg(g, "claim", { "clip-path": `url(#own${u})` }));
  if (win) board.append(plateImg(g, "claim", { "clip-path": `url(#own${u})`, filter: "url(#dvHot)", opacity: 0.3 }));
  const clip = s("g", { "clip-path": `url(#own${u})` });
  clip.append(drawCircuit(g, ck, win ? "win" : "lit", ST));
  board.append(clip);
  // the claim being made right now: the gold floods in behind an energy front from the closing point
  if (S.sweep) board.append(drawSweep(g, S, u, ck));
  // 6. the gold slab's lip: bright where it faces the key light, dark where it faces away, then the room's falloff
  board.append(
    s("path", { d: ES.dark, fill: "none", stroke: "#3a2808", "stroke-width": 2.6, "stroke-linecap": "square", opacity: 0.9 }),
    s("path", { d: ES.lit, fill: "none", stroke: GOLD2, "stroke-width": 5, opacity: 0.45, filter: "url(#dvBlur3)" }),
    s("path", { d: ES.lit, fill: "none", stroke: "#fff6dc", "stroke-width": 1.6, "stroke-linecap": "square" }),
    s("path", { d: ES.dark, fill: "none", stroke: GOLD, "stroke-width": 1, "stroke-linecap": "square", opacity: 0.7, transform: "translate(-1.2 -1.2)" }),
    s("rect", { width: g.w, height: g.h, fill: `url(#vig${u})` }),
  );
  board.append(drawFrame(g, u, win ? "win" : null));
  for (const b of S.bea) board.append(drawBeacon(g, b, u));
  for (const h of S.hz) board.append(drawRoute(g, h));
  if (win) {
    board.append(
      s("defs", {}, s("linearGradient", { id: `sw${u}`, x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0.3, "stop-color": "#fff3c8", "stop-opacity": 0 }), s("stop", { offset: 0.5, "stop-color": "#fff3c8", "stop-opacity": 0.16 }), s("stop", { offset: 0.7, "stop-color": "#fff3c8", "stop-opacity": 0 }))),
      s("rect", { width: g.w, height: g.h, fill: `url(#sw${u})`, "clip-path": `url(#own${u})` }),
    );
  }
  const top = s("g");
  // the wire: cyan while exposed, white-hot gold where the claim front has reached, shattered when cut
  if (S.frontier && S.sweep && !S.sweep.done) {
    const mId = `fm${u}`;
    top.append(s("defs", {}, s("mask", { id: mId }, s("rect", { width: g.w, height: g.h, fill: "#fff" }), s("circle", { cx: S.sweep.cx, cy: S.sweep.cy, r: Math.max(0.1, S.sweep.rad), fill: "#000" }))));
    const cyan = drawTrail(g, S.frontier, "cyan"); cyan.setAttribute("mask", `url(#${mId})`);
    top.append(cyan, sweepTop(g, S, u));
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
  top.append(drawSpark(g, sx, sy, loss ? "#ff5a6e" : null, u));
  if (S.burst > 0) {
    for (const [k, o] of [[2.1, 0.8], [3.2, 0.5], [4.4, 0.28]]) top.append(s("circle", { cx: sx, cy: sy, r: g.cw * k * (1.6 - S.burst * 0.6), fill: "none", stroke: GOLD2, "stroke-width": 2, opacity: o * S.burst }));
    const rnd = rng(9);
    for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, d = g.cw * (2 + rnd() * 3) * (1.5 - S.burst * 0.5); top.append(s("circle", { cx: sx + Math.cos(a) * d, cy: sy + Math.sin(a) * d, r: 1.3 + rnd() * 1.5, fill: GOLD2, opacity: S.burst })); }
  }
  // bloom: a blurred copy of everything bright (wire, sparks, plasma) laid underneath, added like light
  const bloom = top.cloneNode(true);
  bloom.setAttribute("filter", "url(#dvBloom)");
  bloom.setAttribute("opacity", "0.6");
  bloom.style.mixBlendMode = "screen";
  root.append(bloom, top);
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
      s("defs", {}, s("radialGradient", { id: `lv${u}`, cx: "50%", cy: "50%", r: "75%" }, s("stop", { offset: 0.3, "stop-color": "#ff1f3d", "stop-opacity": 0.06 }), s("stop", { offset: 1, "stop-color": "#ff1f3d", "stop-opacity": 0.3 }))),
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

// the swipe strip under the board: the thumb rests here (a swipe anywhere steers, but a swipe started on the strip never
// covers the spark). A compass shows the spark's heading; at the start a ghost thumb shows where the hand sits.
function drawStrip(band, bw, bh, S) {
  const W = bw - 24, H = bh - 10, svg = svgEl(W, H, ""), u = ++UID;
  svg.append(s("defs", {},
    s("linearGradient", { id: `st${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#2a2210" }), s("stop", { offset: 1, "stop-color": "#0d0a04" })),
    s("linearGradient", { id: `sr${u}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#f6e2ab" }), s("stop", { offset: 1, "stop-color": "#7a5c26" }))));
  svg.append(s("rect", { x: 1, y: 1, width: W - 2, height: H - 2, rx: 16, fill: `url(#st${u})`, stroke: `url(#sr${u})`, "stroke-width": 1.6 }),
    s("rect", { x: 4, y: 4, width: W - 8, height: H * 0.42, rx: 13, fill: "#fff6d8", opacity: 0.05 }));
  // ridges: a grip texture either side of the compass
  for (let i = 0; i < 9; i++) for (const sg of [-1, 1]) { const x = W / 2 + sg * (44 + i * 9); svg.append(s("path", { d: `M${x} ${H * 0.3}V${H * 0.7}`, stroke: "#f6e2ab", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.18 - i * 0.015 })); }
  const hd = headingOf(S), cx = W / 2, cy = H / 2, fin = !!S.fin;
  svg.append(s("circle", { cx, cy, r: 19, fill: "#06080f", stroke: "rgb(246 226 171 / 0.4)", "stroke-width": 1.4 }));
  for (const [dir, ax, ay] of [["up", 0, -1], ["right", 1, 0], ["down", 0, 1], ["left", -1, 0]]) {
    const on = dir === hd && !fin, x = cx + ax * 11, y = cy + ay * 11, px = -ay, py = ax;
    svg.append(s("path", { d: `M${x - ax * 4 + px * 5} ${y - ay * 4 + py * 5}L${x + ax * 4} ${y + ay * 4}L${x - ax * 4 - px * 5} ${y - ay * 4 - py * 5}`, fill: "none", stroke: on ? "#fff6d8" : "rgb(246 226 171 / 0.35)", "stroke-width": on ? 3 : 2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    if (on) svg.append(s("circle", { cx: x, cy: y, r: 7, fill: "#f6e2ab", opacity: 0.25, filter: "url(#dvBlur3)" }));
  }
  band.append(svg);
  band.append(h("div", { class: "ctl-hint", style: { position: "absolute", left: "26px", top: (H / 2 - 8) + "px", color: "#f6e2ab", textAlign: "left" } }, "Swipe"));
  band.append(h("div", { class: "ctl-hint", style: { position: "absolute", right: "26px", top: (H / 2 - 8) + "px", color: "#b5c6dd", textAlign: "right" } }, S.hint ? "" : hd && !fin ? "Heading " + hd : fin ? "Run over" : "At home"));
  if (S.hint) {
    // the ghost thumb: a right thumb resting on the strip, well below the board
    const tw = svgEl(70, 84, "");
    tw.style.cssText = `position:absolute;left:${bw * 0.6}px;top:${-26}px;pointer-events:none;z-index:3`;
    tw.append(s("path", { d: "M18 84C10 64 8 44 16 26C22 12 44 10 50 26C56 42 54 64 48 84Z", fill: "rgb(255 255 255 / 0.16)", stroke: "rgb(255 255 255 / 0.75)", "stroke-width": 2, "stroke-dasharray": "5 4" }),
      s("circle", { cx: 33, cy: 38, r: 22, fill: "none", stroke: "#f6e2ab", "stroke-width": 2, opacity: 0.8 }));
    band.append(tw);
  }
}

document.head.append(h("style", {}, ".juice{-webkit-text-stroke:0;paint-order:stroke fill;text-shadow:0 0 3px rgb(6 8 15 / 0.95),0 2px 6px rgb(6 8 15 / 0.9),0 0 14px rgb(6 8 15 / 0.7)}"));
page({
  kind: "arcade",
  grp: "joulz",
  motif: DV_MOTIF,
  render(state, t) {
    const lvKey = isLevel(state) ? state : "normal", L = D_LV[lvKey];
    if (state === "clip") t = clamp(t > 8 ? 8 : t, 0, 8);
    ST = state === "clip" ? t : ({ "play-a": 6.45, "play-b": 3.95 }[state] ?? 2.3);
    let S = null, G = null;
    const make = (w, hh) => { G = geom(w, hh); S = buildScene(state, G, t); return S; };
    if (state === "reveal") {
      return {
        name: "The Divide",
        reveal: {
          score: 196, title: "Won", sub: "No cuts", mode: "Practice · Normal",
          left: "Land 74% · target 65%", right: "Beacons 3/3",
          board(w, hh, stage) {
            const g = geom(w, hh), Sw = buildScene("win", g, 99);
            preload(stage, g);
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
      band: 62,
      world: (w, hh, field) => { make(w, hh); preload(field, G); return drawBoard(G, S, ++UID); },
      controls: (band, bw, bh) => drawStrip(band, bw, bh, S),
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
        // the chain meter, top right under the pills (away from the thumb): x1, x2, x3 and the window draining
        if (S.chain) {
          const C = S.chain, warn = C.n === 1 && C.left < 2, col = C.n > 1 ? "#9ff3ff" : warn ? "#ffb98a" : "#f6e2ab";
          const el = h("div", { style: { position: "absolute", right: "10px", top: "48px", zIndex: 4, display: "flex", alignItems: "center", gap: "8px", background: "rgb(4 6 12 / 0.78)", border: `1.5px solid ${col}`, borderRadius: "14px", padding: "4px 10px 4px 9px", boxShadow: C.n > 1 ? "0 0 16px rgb(34 228 255 / 0.45)" : "none" } },
            h("div", { style: { fontSize: "13px", fontWeight: 800, color: "#b5c6dd", lineHeight: "16px" } }, "Chain"),
            h("div", { style: { fontSize: "18px", fontWeight: 900, color: col, lineHeight: "20px", fontStretch: "115%" } }, "×" + C.n),
            h("div", { style: { width: "46px", height: "6px", borderRadius: "3px", background: "rgb(255 255 255 / 0.14)", overflow: "hidden" } }, h("i", { style: { display: "block", height: "100%", width: clamp(C.left / CHAIN_WIN, 0, 1) * 100 + "%", background: col } })),
            h("div", { style: { fontSize: "13px", fontWeight: 800, color: col, lineHeight: "16px", minWidth: "30px", textAlign: "right" } }, Math.max(0, C.left).toFixed(1) + " s"));
          field.append(el);
        }
        if (S.chain && S.chain.pop > 0) {
          const [c0, r0, c1, r1] = S.plan.region, x = ((c0 + c1) / 2) * g.cw, y = ((r0 + r1) / 2) * g.ch - S.juiceGain.rise * g.ch * 3 - 34;
          field.append(h("div", { class: "juice", style: { left: x + "px", top: y + "px", color: "#9ff3ff", fontSize: "20px", opacity: S.chain.pop } }, "Chain ×2"));
        }
        if (S.hint) {
          const y = S.spark[1] - g.ch * 7;
          field.append(h("div", { style: { position: "absolute", left: "50%", transform: "translateX(-50%)", top: y - 74 + "px", zIndex: 4, background: "rgb(4 6 12 / 0.72)", border: "1px solid rgb(246 226 171 / 0.5)", borderRadius: "14px", padding: "6px 14px", textAlign: "center", whiteSpace: "nowrap" } },
            h("div", { style: { fontSize: "17px", fontWeight: 800, color: "#f6e2ab", lineHeight: "21px" } }, "Swipe to steer"),
            h("div", { style: { fontSize: "13px", fontWeight: 600, color: "#b5c6dd", lineHeight: "17px" } }, "Swipe anywhere: your thumb rests on the strip")));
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
