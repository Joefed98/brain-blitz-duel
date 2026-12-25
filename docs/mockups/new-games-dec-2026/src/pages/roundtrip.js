// title: Round Trip (mockup)
// captions: {"start": "Eleven silver towns on a night map. The ghost thumb sits on Start; the pen lifts off it and rides 46 px above the thumb.", "play-a": "Six legs down: the pen (a spark) runs ahead of the thumb, the town in reach shows its 44 px ring, and the leg so far reads above the pen.", "play-b": "Every town joined, one leg home to go, but two legs cross (marked): a crossing is never in the best loop. 8 s left.", "win": "Closed 1.5% over the best loop (449 km to 442): light runs round the loop and the towns light up in order. +190.", "loss": "Time up with the loop open: the open end glows red, the line home is never drawn and the two missed towns dim. +87.", "reveal": "Your loop over the best one (gold ghost): your detour legs in orange, +7 km.", "easy": "Easy: 8 towns spread wide, 60 s.", "normal": "Normal: 11 towns, 75 s.", "hard": "Hard: 14 towns, closer together, 90 s.", "expert": "Expert: 14 towns and a river. Every crossing costs 20 km, but one ferry route is free; the best loop (452 km) takes it. 90 s.", "clip": "Expert: the loop is drawn town by town, takes the free ferry, pays one 20 km crossing and closes 0.6% over the best."}
// The Logic frame (teal gradient, one big figure, the map centred, dock). The map is a dark survey sheet with towns on it;
// you drag from the Start town through every town and back, and the leg snaps to each town your finger enters. The big
// figure is your length against the best loop's length. The best loop is proved by an exact Held-Karp solve of the dealt
// map (the same code runs in src/roundtrip-solve.mjs, which also checks it by brute force; see games/roundtrip.md).

// <solver> (src/roundtrip-solve.mjs reads this block and runs it unchanged; `rng` is the kit's seeded generator)
const MAP = { w: 120, h: 160 }; // km
const LV = {
  easy: { n: 8, gap: 22, seed: 805, secs: 60 },
  normal: { n: 11, gap: 18, seed: 1133, secs: 75 },
  hard: { n: 14, gap: 15, seed: 1414, secs: 90 },
  expert: { n: 14, gap: 15, seed: 1508, secs: 90, river: true, toll: 20, ferry: true },
};
const riverY = (x) => MAP.h * 0.5 + 7 * Math.sin(x / 19 + 0.8) + 3 * Math.sin(x / 8);
// how many times the straight leg a→b crosses the river (sampled every half km, deterministic)
function riverCrossings(a, b) {
  const steps = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2));
  let n = 0, prev = Math.sign(a.y - riverY(a.x));
  for (let i = 1; i <= steps; i++) {
    const x = a.x + ((b.x - a.x) * i) / steps, y = a.y + ((b.y - a.y) * i) / steps;
    const sd = Math.sign(y - riverY(x));
    if (sd && sd !== prev) { n++; prev = sd; }
  }
  return n;
}
function dealTowns(L) {
  const r = rng(L.seed), T = [];
  while (T.length < L.n) {
    const x = 8 + r() * (MAP.w - 16), y = 8 + r() * (MAP.h - 16);
    if (T.every((p) => Math.hypot(p.x - x, p.y - y) >= L.gap) && (!L.river || Math.abs(y - riverY(x)) >= 9)) T.push({ x, y });
  }
  return T;
}
function baseCost(T, L) {
  return T.map((a) => T.map((b) => Math.hypot(a.x - b.x, a.y - b.y) + (L.river ? L.toll * riverCrossings(a, b) : 0)));
}
// Round 3, the ferry route (Expert): one leg across the river pays no toll. The deal picks it by a fixed rule: of the legs
// joining towns on opposite banks that cross the river once, the shortest one that is NOT already a leg of the toll-only
// best loop. So the ferry is always a real choice (the obvious loop does not use it), never a free gift to the plain route.
function ferryPorts(T, L) {
  const C = baseCost(T, L), B = heldKarp(C).tour, n = T.length;
  const inBest = (a, b) => B.some((v, i) => (v === a && B[(i + 1) % n] === b) || (v === b && B[(i + 1) % n] === a));
  const side = (p) => Math.sign(p.y - riverY(p.x));
  let best = null;
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
    if (side(T[a]) === side(T[b]) || riverCrossings(T[a], T[b]) !== 1 || inBest(a, b)) continue;
    const d = Math.hypot(T[a].x - T[b].x, T[a].y - T[b].y);
    if (!best || d < best.d) best = { a, b, d };
  }
  return [best.a, best.b];
}
function costMatrix(T, L) {
  const C = baseCost(T, L);
  if (L.ferry) { const [a, b] = ferryPorts(T, L); C[a][b] -= L.toll; C[b][a] -= L.toll; }
  return C;
}
// Held-Karp: exact shortest closed loop through every town, starting and ending at town 0. O(2^n · n²).
function heldKarp(C) {
  const n = C.length, m = n - 1, full = 1 << m;
  const dp = new Float64Array(full * m).fill(Infinity), par = new Int8Array(full * m).fill(-1);
  for (let j = 0; j < m; j++) dp[(1 << j) * m + j] = C[0][j + 1];
  for (let S = 1; S < full; S++) {
    for (let j = 0; j < m; j++) {
      if (!(S & (1 << j))) continue;
      const v = dp[S * m + j];
      if (v === Infinity) continue;
      for (let k = 0; k < m; k++) {
        if (S & (1 << k)) continue;
        const S2 = S | (1 << k), nv = v + C[j + 1][k + 1];
        if (nv < dp[S2 * m + k]) { dp[S2 * m + k] = nv; par[S2 * m + k] = j; }
      }
    }
  }
  let best = Infinity, last = -1;
  for (let j = 0; j < m; j++) { const v = dp[(full - 1) * m + j] + C[j + 1][0]; if (v < best) { best = v; last = j; } }
  const tour = [];
  for (let S = full - 1, j = last; j >= 0; ) { tour.push(j + 1); const p = par[S * m + j]; S &= ~(1 << j); j = p; }
  return { len: best, tour: [0, ...tour.reverse()] };
}
const tourLen = (C, t) => t.reduce((a, v, i) => a + C[v][t[(i + 1) % t.length]], 0);
// </solver>

function segX(a, b, c, d) {
  const o = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}
function crossings(T, t) {
  const out = [], n = t.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = T[t[i]], b = T[t[(i + 1) % n]], c = T[t[j]], d = T[t[(j + 1) % n]];
    if (segX(a, b, c, d)) {
      const den = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x);
      const u = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / den;
      out.push({ x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y), legs: [i, j] });
    }
  }
  return out;
}
// the loops a player might draw: neighbours of the best loop (move one town, or reverse a run)
function neighbours(best) {
  const n = best.length, out = [];
  for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
    if (i === j) continue;
    const t = best.slice(), [v] = t.splice(i, 1);
    t.splice(j, 0, v);
    out.push(t);
  }
  for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) out.push([...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)]);
  return out;
}
const CACHE = {};
function deal(key) {
  if (CACHE[key]) return CACHE[key];
  const L = LV[key], T = dealTowns(L), C = costMatrix(T, L), B = heldKarp(C);
  const clear = (c) => T.every((p) => Math.hypot(p.x - c.x, p.y - c.y) >= 12);
  const nb = neighbours(B.tour).map((t) => { const xs = crossings(T, t); return { t, len: tourLen(C, t), x: xs.length, clear: xs.every(clear) }; }).filter((q) => q.len > B.len + 1e-6);
  // the good loop: no crossing, about 1.5% over the best (the seeds were picked so one lands between 1.2% and 2.6%)
  const good = nb.filter((q) => !q.x).sort((a, b) => Math.abs(a.len / B.len - 1.015) - Math.abs(b.len / B.len - 1.015))[0];
  // the crossed loop: one crossing, the cheapest such slip
  // (drawn in the direction where the crossing is between legs already drawn, not on the last leg home)
  const orient = (t) => [t, [0, ...t.slice(1).reverse()]].find((u) => crossings(T, u).every((c) => c.legs[1] < u.length - 1));
  const crossed = nb.filter((q) => q.x === 1 && q.clear && orient(q.t)).sort((a, b) => a.len - b.len)[0];
  crossed.t = orient(crossed.t);
  // the rushed loop: nearest town next, from Start
  const nn = [0];
  while (nn.length < T.length) { const at = nn[nn.length - 1]; let bk = -1; for (let k = 0; k < T.length; k++) if (!nn.includes(k) && (bk < 0 || C[at][k] < C[at][bk])) bk = k; nn.push(bk); }
  return (CACHE[key] = { L, T, C, best: B, good: good.t, goodLen: good.len, crossed: crossed.t, nn });
}

/* ───────── drawing (round 3: a luxe night map: engraved ink sheet, silver medallion towns, a line of light) ───────── */
const LOOP = "#7fefff", LOOP_GLOW = "#22e4ff", DETOUR = "#ff9a52", RED = "#ff5a6e";
const ENGRAVE = "rgb(200 236 228 / 0.10)";
// the lifted pen: the drawing point rides this many px above the fingertip, so the thumb never hides the town ahead
const PEN_LIFT = 46;
const REACH = 22; // a town joins when the pen comes within 22 px of it (a 44 px target round every town)
let UID = 0;
function mapLayout(w, h, extraBottom = 0) {
  const pad = 16;
  const sc = Math.min((w - 12 - 2 * pad) / MAP.w, (h - 10 - extraBottom - 2 * pad) / MAP.h);
  const bw = Math.round(MAP.w * sc + 2 * pad), bh = Math.round(MAP.h * sc + 2 * pad);
  return { pad, sc, bw, bh, P: (p) => ({ x: pad + p.x * sc, y: pad + p.y * sc }) };
}
function ferryOf(D) { return D.L.ferry ? ferryPorts(D.T, D.L) : null; }
function thumbGhost(x, y, a = 0.7) {
  return s("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(-28)`, opacity: a },
    s("rect", { x: -21, y: -14, width: 42, height: 120, rx: 21, fill: "rgb(255 244 236 / 0.13)", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1.4 }),
    s("ellipse", { cx: 0, cy: -2, rx: 12, ry: 15, fill: "none", stroke: "rgb(255 255 255 / 0.32)", "stroke-width": 1.2 }));
}
function terrain(svg, g, D, X, id, mood) {
  const ref = (k) => `url(#${id}${k})`;
  svg.append(s("defs", {},
    s("radialGradient", { id: id + "v", cx: "42%", cy: "34%", r: "85%" },
      s("stop", { offset: 0, "stop-color": mood === "win" ? "#17465a" : "#12324a" }), s("stop", { offset: 0.6, "stop-color": "#0a1d2e" }), s("stop", { offset: 1, "stop-color": "#040a13" })),
    s("filter", { id: id + "grain", x: 0, y: 0, width: "100%", height: "100%" },
      s("feTurbulence", { type: "fractalNoise", baseFrequency: 0.75, numOctaves: 3, seed: 11, result: "n" }),
      s("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0.8  0 0 0 0 0.95  0 0 0 0 1  0 0 0 0.5 -0.14" })),
    s("linearGradient", { id: id + "rim", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#e8f6f4" }), s("stop", { offset: 0.35, "stop-color": "#5f7f86" }), s("stop", { offset: 0.65, "stop-color": "#c9e4e2" }), s("stop", { offset: 1, "stop-color": "#2f4a55" })),
    s("radialGradient", { id: id + "silver", cx: "35%", cy: "30%", r: "80%" }, s("stop", { offset: 0, "stop-color": "#ffffff" }), s("stop", { offset: 0.45, "stop-color": "#c9d4dc" }), s("stop", { offset: 1, "stop-color": "#4b5966" })),
    s("radialGradient", { id: id + "enamel", cx: "40%", cy: "35%", r: "75%" }, s("stop", { offset: 0, "stop-color": "#e6fdff" }), s("stop", { offset: 0.45, "stop-color": "#5fe0ef" }), s("stop", { offset: 1, "stop-color": "#0d6b7d" })),
    s("radialGradient", { id: id + "ink", cx: "40%", cy: "35%", r: "75%" }, s("stop", { offset: 0, "stop-color": "#1f3a4e" }), s("stop", { offset: 1, "stop-color": "#08131e" })),
    s("radialGradient", { id: id + "halo", cx: "50%", cy: "50%", r: "50%" }, s("stop", { offset: 0, "stop-color": "#7fefff", "stop-opacity": 0.6 }), s("stop", { offset: 1, "stop-color": "#7fefff", "stop-opacity": 0 })),
    s("radialGradient", { id: id + "vig", cx: "50%", cy: "50%", r: "70%" }, s("stop", { offset: 0.62, "stop-color": "#000", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.5 })),
    s("filter", { id: id + "soft", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 2.4 })),
    s("filter", { id: id + "bloom", x: "-20%", y: "-20%", width: "140%", height: "140%" }, s("feGaussianBlur", { stdDeviation: 4.5 })),
    s("clipPath", { id: id + "c" }, s("rect", { x: 3, y: 3, width: X.bw - 6, height: X.bh - 6, rx: 12 })),
  ));
  // the sheet in a silver frame: ink ground, paper grain, a soft lamp from the upper left, a vignette
  g.append(s("rect", { x: 0.5, y: 0.5, width: X.bw - 1, height: X.bh - 1, rx: 15, fill: "#040a13", stroke: ref("rim"), "stroke-width": 1.6 }));
  const m = s("g", { "clip-path": ref("c") });
  g.append(m);
  m.append(s("rect", { x: 0, y: 0, width: X.bw, height: X.bh, fill: ref("v") }),
    s("rect", { x: 0, y: 0, width: X.bw, height: X.bh, filter: ref("grain"), opacity: 0.45 }),
    s("ellipse", { cx: X.bw * 0.28, cy: X.bh * 0.02, rx: X.bw * 0.8, ry: X.bh * 0.3, fill: "rgb(160 240 230 / 0.06)" }));
  // graticule every 20 km, engraved
  for (let x = 20; x < MAP.w; x += 20) { const a = X.P({ x, y: 0 }), b = X.P({ x, y: MAP.h }); m.append(s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: ENGRAVE, "stroke-width": 0.8 })); }
  for (let y = 20; y < MAP.h; y += 20) { const a = X.P({ x: 0, y }), b = X.P({ x: MAP.w, y }); m.append(s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: ENGRAVE, "stroke-width": 0.8 })); }
  // engraved hills: fine concentric contours from the map's seed (look only)
  const r = rng(D.L.seed * 7 + 3);
  for (let k = 0; k < 5; k++) {
    const c = X.P({ x: 10 + r() * 100, y: 10 + r() * 140 }), rx = (10 + r() * 14) * X.sc, ry = rx * (0.55 + r() * 0.35), rot = r() * 180;
    for (let q = 1; q <= 5; q++) m.append(s("ellipse", { cx: c.x, cy: c.y, rx: (rx * q) / 5 + q * 0.6, ry: (ry * q) / 5, transform: `rotate(${rot.toFixed(1)} ${c.x} ${c.y})`, fill: "none", stroke: "rgb(190 235 225 / 0.09)", "stroke-width": q === 5 ? 1.1 : 0.7 }));
  }
  // a compass rose, engraved, in the emptiest corner
  const corners = [[0.16, 0.12], [0.84, 0.12], [0.16, 0.9], [0.84, 0.9]].map(([u, w2]) => ({ x: u * MAP.w, y: w2 * MAP.h }));
  const far = corners.map((c) => ({ c, d: Math.min(...D.T.map((p) => Math.hypot(p.x - c.x, p.y - c.y))) })).sort((a, b) => b.d - a.d)[0].c;
  const cc = X.P(far), R1 = 15;
  const rose = s("g", { opacity: 0.55 });
  rose.append(s("circle", { cx: cc.x, cy: cc.y, r: R1 + 4, fill: "none", stroke: "rgb(210 240 235 / 0.35)", "stroke-width": 0.8 }),
    s("circle", { cx: cc.x, cy: cc.y, r: R1 + 7, fill: "none", stroke: "rgb(210 240 235 / 0.2)", "stroke-width": 0.6, "stroke-dasharray": "1 3" }));
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, L2 = k % 2 ? R1 * 0.55 : R1, w2 = k % 2 ? 2.2 : 3.4;
    const tip = [cc.x + Math.sin(a) * L2, cc.y - Math.cos(a) * L2], l = [cc.x + Math.sin(a - Math.PI / 2) * w2, cc.y - Math.cos(a - Math.PI / 2) * w2], rr = [cc.x + Math.sin(a + Math.PI / 2) * w2, cc.y - Math.cos(a + Math.PI / 2) * w2];
    rose.append(s("path", { d: `M${l[0]} ${l[1]}L${tip[0]} ${tip[1]}L${rr[0]} ${rr[1]}Z`, fill: k === 0 ? "rgb(220 245 240 / 0.7)" : "rgb(220 245 240 / 0.25)", stroke: "rgb(220 245 240 / 0.5)", "stroke-width": 0.6 }));
  }
  rose.append(s("text", { x: cc.x, y: cc.y - R1 - 9, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: "rgb(220 245 240 / 0.85)", "letter-spacing": 1 }, "N"));
  m.append(rose);
  if (D.L.river) {
    let d = "";
    for (let x = -2; x <= MAP.w + 2; x += 2) { const p = X.P({ x, y: riverY(x) }); d += (d ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1); }
    m.append(s("path", { d, fill: "none", stroke: "#0b2a4a", "stroke-width": 6.4 * X.sc, "stroke-linecap": "round" }),
      s("path", { d, fill: "none", stroke: "#1f5f9e", "stroke-width": 4.2 * X.sc, "stroke-linecap": "round", opacity: 0.95 }),
      s("path", { d, fill: "none", stroke: "#8cc8ff", "stroke-width": 0.9, "stroke-linecap": "round", opacity: 0.55, transform: `translate(0 ${(-1.2 * X.sc).toFixed(1)})` }),
      s("path", { d, fill: "none", stroke: "#cfe6ff", "stroke-width": 0.8 * X.sc, "stroke-linecap": "round", opacity: 0.35, "stroke-dasharray": "3 11" }));
    // the ferry route: a dotted sea lane between the two ports, a small boat on it, an anchor at each port
    const F = ferryOf(D);
    if (F) {
      const a = X.P(D.T[F[0]]), b = X.P(D.T[F[1]]);
      m.append(s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#9fd2ff", "stroke-width": 2, "stroke-dasharray": "1 6", "stroke-linecap": "round", opacity: 0.9 }));
      const t = 0.5, mx = lerp(a.x, b.x, t), my = lerp(a.y, b.y, t), ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
      m.append(s("g", { transform: `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${(ang > 90 || ang < -90 ? ang + 180 : ang).toFixed(1)})` },
        s("path", { d: "M-10 -1 L10 -1 L6 5 L-7 5Z", fill: "#e8f4ff", stroke: "#0b2a4a", "stroke-width": 1 }),
        s("rect", { x: -4, y: -7, width: 7, height: 6, rx: 1.2, fill: "#9fd2ff", stroke: "#0b2a4a", "stroke-width": 0.8 })));
    }
  }
  m.append(s("rect", { x: 0, y: 0, width: X.bw, height: X.bh, fill: ref("vig") }));
  // a fine double rule just inside the frame, with small diamonds at the corners
  m.append(s("rect", { x: 7, y: 7, width: X.bw - 14, height: X.bh - 14, rx: 8, fill: "none", stroke: "rgb(210 240 235 / 0.22)", "stroke-width": 0.8 }));
  for (const [cx, cy] of [[7, 7], [X.bw - 7, 7], [7, X.bh - 7], [X.bw - 7, X.bh - 7]]) m.append(s("path", { d: `M${cx} ${cy - 3.5}l3.5 3.5-3.5 3.5-3.5-3.5z`, fill: "rgb(220 245 240 / 0.5)" }));
  return m;
}
function legPath(T, X, order, upto) {
  let d = "";
  for (let i = 0; i <= upto && i < order.length; i++) { const p = X.P(T[order[i]]); d += (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1); }
  return d;
}
// toll badges where your legs cross the river (none on the ferry route, which is free: it carries a "Ferry" tag instead)
function tolls(g, D, X, order, legs, closed) {
  if (!D.L.river) return;
  const n = order.length, F = ferryOf(D);
  for (let i = 0; i < legs; i++) {
    const ia = order[i], ib = order[(i + 1) % n];
    if (!closed && i + 1 >= n) break;
    const a = D.T[ia], b = D.T[ib];
    if (!riverCrossings(a, b)) continue;
    const free = F && ((F[0] === ia && F[1] === ib) || (F[0] === ib && F[1] === ia));
    let lo = 0, hi = 1;
    const side = (u) => Math.sign(a.y + (b.y - a.y) * u - riverY(a.x + (b.x - a.x) * u));
    const s0 = side(0);
    for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (side(mid) === s0) lo = mid; else hi = mid; }
    const p = X.P({ x: a.x + (b.x - a.x) * lo, y: a.y + (b.y - a.y) * lo });
    const w2 = free ? 52 : 40;
    g.append(s("rect", { x: p.x - w2 / 2, y: p.y - 11, width: w2, height: 22, rx: 11, fill: free ? "#0d3a3e" : "#0b2c4d", stroke: free ? "#7fefff" : "#4fa3ff", "stroke-width": 1.6 }),
      s("text", { x: p.x, y: p.y + 4.5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: free ? "#dffbff" : "#cfe6ff" }, free ? "Ferry" : "+20"));
  }
}
// one town: a silver medallion with an enamel face. Ink-dark when waiting, teal enamel once joined, white-hot when the
// loop closes and the light passes; Start carries a flag
function town(g, X, p, i, st, id) {
  const ref = (k) => `url(#${id}${k})`;
  const c = X.P(p);
  const lit = st.lit && st.lit(i), joined = st.joined(i), missed = st.missed && st.missed(i), next = st.next === i;
  if (lit) g.append(s("circle", { cx: c.x, cy: c.y, r: 24, fill: ref("halo") }));
  if (next) g.append(s("circle", { cx: c.x, cy: c.y, r: REACH, fill: "rgb(127 239 255 / 0.1)", stroke: "rgb(127 239 255 / 0.75)", "stroke-width": 1.4, "stroke-dasharray": "4 3" }));
  g.append(s("ellipse", { cx: c.x + 1, cy: c.y + 3, rx: 9.5, ry: 6, fill: "#000", opacity: 0.6, filter: ref("soft") }));
  if (missed) {
    g.append(s("circle", { cx: c.x, cy: c.y, r: 9.5, fill: "#2a1018", stroke: RED, "stroke-width": 2.2, "stroke-dasharray": "3.5 2.5" }));
    return;
  }
  g.append(s("circle", { cx: c.x, cy: c.y, r: 10, fill: ref("silver") }),
    s("circle", { cx: c.x, cy: c.y, r: 7, fill: lit ? "#f6feff" : joined ? ref("enamel") : ref("ink"), stroke: "rgb(20 40 50 / 0.8)", "stroke-width": 0.8 }));
  if (!joined && !lit) g.append(s("circle", { cx: c.x, cy: c.y, r: 4.3, fill: "none", stroke: "rgb(210 235 245 / 0.55)", "stroke-width": 0.8 }), s("circle", { cx: c.x, cy: c.y, r: 1.4, fill: "rgb(220 240 250 / 0.8)" }));
  g.append(s("circle", { cx: c.x - 3.2, cy: c.y - 3.6, r: 1.6, fill: "#fff", opacity: 0.9 }));
  if (i === 0) {
    const up = c.y > 40;
    const fy = up ? c.y - 11 : c.y + 11;
    g.append(s("path", { d: `M${c.x} ${c.y + (up ? -9 : 9)}V${fy + (up ? -15 : 15)}`, stroke: "#eef2ff", "stroke-width": 2, "stroke-linecap": "round" }),
      s("path", { d: `M${c.x} ${fy + (up ? -15 : 15)}l13 4.5l-13 4.5z`, fill: "var(--cat)", stroke: "#073c36", "stroke-width": 0.8 }));
    if (st.startRing) g.append(s("circle", { cx: c.x, cy: c.y, r: 15, fill: "none", stroke: "var(--cat)", "stroke-width": 2.2, opacity: 0.9 }), s("circle", { cx: c.x, cy: c.y, r: 21, fill: "none", stroke: "var(--cat)", "stroke-width": 1.4, opacity: 0.45 }));
    const lx = c.x + 16, ly = fy + (up ? -6 : 13);
    const right = lx + 34 < X.bw - 4;
    g.append(s("text", { x: right ? lx : c.x - 8, y: ly, "text-anchor": right ? "start" : "end", "font-size": 12, "font-weight": 800, fill: "#eef2ff", stroke: "#06121d", "stroke-width": 3, "paint-order": "stroke", "letter-spacing": 0.4 }, "Start"));
  }
}
// the map with a loop on it. v: { order, legs (how many legs drawn), closed, finger: { toward, f } (the pen's spot on its
//   way to the next town), lit: count lit in order, finish, cross: show the crossing, best: the best loop as a gold ghost
//   (reveal), thumb: draw the ghost thumb under the pen, ghostStart: the start picture's thumb on Start }
function mapSvg(D, v, w, h, opts = {}) {
  const X = mapLayout(w, h, opts.extraBottom || 0);
  const full = !!opts.fill;
  const id = "rt" + UID++;
  const svg = full ? svgEl(w, h, "art") : svgEl(X.bw, X.bh, "board");
  svg.style.overflow = "visible";
  const g0 = s("g", full ? { transform: `translate(${((w - X.bw) / 2).toFixed(1)} ${(((h - (opts.extraBottom || 0)) - X.bh) / 2).toFixed(1)})` } : {});
  svg.append(g0);
  const g = terrain(svg, g0, D, X, id, v.finish);
  const ref = (k) => `url(#${id}${k})`;
  const { T } = D, n = T.length, order = v.order || [0];
  const legs = v.legs || 0;
  const vis = new Set(order.slice(0, legs + 1));
  if (v.best) {
    const bd = legPath(T, X, D.best.tour, n - 1) + "Z";
    g.append(s("path", { d: bd, fill: "none", stroke: "var(--jz-gold)", "stroke-width": 12, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.4 }),
      s("path", { d: bd, fill: "none", stroke: "var(--jz-gold)", "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-dasharray": "2 5", "stroke-linecap": "round", opacity: 0.95 }));
  }
  // your loop: a line of light. A shadow on the sheet, a wide bloom, a teal core and a white-hot thread down its middle
  const closed = v.closed;
  const d = legPath(T, X, order, legs) + (closed ? "Z" : "");
  if (legs > 0) {
    const dim = v.finish === "loss";
    const win = v.finish === "win";
    g.append(s("path", { d, fill: "none", stroke: "#000", "stroke-width": 5, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.5, filter: ref("soft"), transform: "translate(1.5 3)" }));
    if (!dim) g.append(s("path", { d, fill: "none", stroke: LOOP_GLOW, "stroke-width": win ? 14 : 10, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: win ? 0.6 : 0.42, filter: ref("bloom") }));
    g.append(s("path", { d, fill: "none", stroke: dim ? "#5d828c" : LOOP, "stroke-width": v.best ? 3.2 : 3.8, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    if (!dim) g.append(s("path", { d, fill: "none", stroke: "#ffffff", "stroke-width": 1.2, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.75 }));
    if (win && v.lit != null && v.lit < n + 1) {
      const ld = legPath(T, X, [...order, 0], Math.max(0, Math.min(n, v.lit)));
      g.append(s("path", { d: ld, fill: "none", stroke: "#ffffff", "stroke-width": 9, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.55, filter: ref("bloom") }),
        s("path", { d: ld, fill: "none", stroke: "#ffffff", "stroke-width": 4.5, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.95 }));
    }
    if (v.best) {
      const bestE = new Set(D.best.tour.map((a, i) => [a, D.best.tour[(i + 1) % n]].sort((x, y) => x - y).join("-")));
      for (let i = 0; i < n; i++) {
        const a = order[i], b = order[(i + 1) % n];
        if (bestE.has([a, b].sort((x, y) => x - y).join("-"))) continue;
        const p = X.P(T[a]), q = X.P(T[b]);
        g.append(s("line", { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: DETOUR, "stroke-width": 4.2, "stroke-linecap": "round" }));
      }
    }
  }
  // the rubber band from the open end to the pen
  if (v.finger) {
    const a = X.P(T[order[legs]]), b = X.P(T[v.finger.toward]);
    const f = { x: lerp(a.x, b.x, v.finger.f), y: lerp(a.y, b.y, v.finger.f) };
    g.append(s("line", { x1: a.x, y1: a.y, x2: f.x, y2: f.y, stroke: LOOP, "stroke-width": 3, "stroke-dasharray": "6 5", "stroke-linecap": "round", opacity: 0.9 }));
    v._finger = f;
    v._leg = Math.hypot(T[order[legs]].x - T[v.finger.toward].x, T[order[legs]].y - T[v.finger.toward].y) * v.finger.f;
  }
  if (v.finish === "loss") {
    const a = X.P(T[order[legs]]), b = X.P(T[0]);
    g.append(s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: RED, "stroke-width": 2.2, "stroke-dasharray": "3 6", "stroke-linecap": "round", opacity: 0.8 }));
  }
  tolls(g, D, X, order, legs, closed);
  if (v.cross) {
    for (const c of crossings(T, closed ? order : order.slice(0, legs + 1)).filter((q) => q.legs[1] < legs)) {
      const p = X.P(c);
      g.append(s("circle", { cx: p.x, cy: p.y, r: 13, fill: "rgb(255 90 110 / 0.22)", stroke: RED, "stroke-width": 2.6 }),
        s("path", { d: `M${p.x - 5} ${p.y - 5}l10 10M${p.x + 5} ${p.y - 5}l-10 10`, stroke: "#ffd0d6", "stroke-width": 2.6, "stroke-linecap": "round" }));
      v._cross = p;
    }
  }
  const litN = v.lit ?? -1;
  const litSet = new Set(v.finish === "win" ? [...order, 0].slice(0, litN + 1) : []);
  // the town in reach of the pen gets its 44 px ring
  const next = v.finger && v.finger.f >= 0.55 ? v.finger.toward : null;
  for (let i = 0; i < n; i++) town(g, X, T[i], i, {
    joined: (k) => vis.has(k) || (closed && k === 0),
    lit: v.finish === "win" ? (k) => litSet.has(k) : null,
    missed: v.finish === "loss" ? (k) => !vis.has(k) : null,
    startRing: legs === 0 && !v.best,
    next,
  }, id);
  if (v.finish === "loss") {
    const a = X.P(T[order[legs]]);
    g.append(s("circle", { cx: a.x, cy: a.y, r: 14, fill: "none", stroke: RED, "stroke-width": 3 }), s("circle", { cx: a.x, cy: a.y, r: 20, fill: "none", stroke: RED, "stroke-width": 1.6, opacity: 0.5 }));
    g.append(s("rect", { x: 0, y: 0, width: X.bw, height: X.bh, fill: "rgb(2 6 12 / 0.25)" }));
  }
  if (v.finish === "win") g.append(s("rect", { x: 0, y: 0, width: X.bw, height: X.bh, fill: "rgb(127 239 255 / 0.05)" }));
  // the pen: a bright spark at the drawing point. The fingertip sits PEN_LIFT px below it (a ring and a ghost thumb), and
  // the live length of the leg floats above the pen, so nothing you need is under the thumb
  if (v._finger) {
    const f = v._finger, ft = { x: f.x, y: f.y + PEN_LIFT };
    g0.append(s("circle", { cx: f.x, cy: f.y, r: 12, fill: ref("halo") }),
      s("circle", { cx: f.x, cy: f.y, r: 4.2, fill: "#ffffff" }),
      s("circle", { cx: f.x, cy: f.y, r: 7.5, fill: "none", stroke: "#bff8ff", "stroke-width": 1.4 }));
    if (v.thumb !== false) {
      const gx = full ? 0 : 0;
      g0.append(s("line", { x1: f.x + gx, y1: f.y + 10, x2: ft.x, y2: ft.y - 20, stroke: "rgb(220 250 255 / 0.55)", "stroke-width": 1.3, "stroke-dasharray": "2 3" }),
        s("circle", { cx: ft.x, cy: ft.y, r: 20, fill: "rgb(255 255 255 / 0.08)", stroke: "rgb(255 255 255 / 0.55)", "stroke-width": 1.5 }),
        thumbGhost(ft.x, ft.y + 4, 0.6));
    }
    if (v.legTag !== false) {
      const ty = Math.max(14, f.y - 26), txt = "+" + Math.round(v._leg) + " km";
      g0.append(s("rect", { x: f.x - 31, y: ty - 12, width: 62, height: 24, rx: 12, fill: "rgb(4 14 22 / 0.9)", stroke: "rgb(127 239 255 / 0.7)", "stroke-width": 1.2 }),
        s("text", { x: f.x, y: ty + 4.5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#dffbff" }, txt));
    }
  }
  // the start: a ghost thumb on Start; the pen lifts off it and rides above the thumb as the drag begins
  if (v.ghostStart) {
    const c = X.P(T[0]);
    const up = { x: c.x, y: c.y - PEN_LIFT };
    g0.append(s("circle", { cx: up.x, cy: up.y, r: 6, fill: "none", stroke: "rgb(220 250 255 / 0.8)", "stroke-width": 1.4, "stroke-dasharray": "2 2" }),
      s("path", { d: `M${c.x} ${c.y - 24}V${up.y + 10}m-4 5 4-5 4 5`, fill: "none", stroke: "rgb(220 250 255 / 0.8)", "stroke-width": 1.5, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      thumbGhost(c.x + 3, c.y + 7, 0.65));
  }
  if (D.L.river && !v.best) {
    const F = ferryOf(D);
    const tw = F ? 214 : 150;
    g.append(s("rect", { x: 10, y: X.bh - 32, width: tw, height: 22, rx: 11, fill: "rgb(4 12 22 / 0.86)", stroke: "#4fa3ff", "stroke-width": 1.2 }),
      s("text", { x: 10 + tw / 2, y: X.bh - 16.5, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#cfe6ff" }, F ? "River +20 km a crossing · ferry free" : "River: +20 km a crossing"));
  }
  let mn = Infinity;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) mn = Math.min(mn, Math.hypot(T[i].x - T[j].x, T[i].y - T[j].y) * X.sc);
  svg.setAttribute("data-minpx", mn.toFixed(1));
  if (opts.legend) {
    const ly = h - 12;
    const items = [["Best loop", "var(--jz-gold)", "2 4"], ["Your loop", LOOP, ""], ["Your detour", DETOUR, ""]];
    const step = Math.min(118, (w - 16) / 3);
    const x0 = (w - step * 3) / 2 + 6;
    items.forEach(([t, col, dash], i) => {
      const x = x0 + i * step;
      svg.append(s("line", { x1: x, y1: ly - 4, x2: x + 18, y2: ly - 4, stroke: col, "stroke-width": 4, "stroke-dasharray": dash, "stroke-linecap": "round" }),
        s("text", { x: x + 24, y: ly, "font-size": 12, "font-weight": 700, fill: "#d9e4f5" }, t));
    });
  }
  if (opts.tag) {
    const p = X.P(opts.tag.at);
    g.append(s("rect", { x: p.x - 27, y: p.y - 26, width: 54, height: 22, rx: 11, fill: "#2a1606", stroke: DETOUR, "stroke-width": 1.6 }),
      s("text", { x: p.x, y: p.y - 10.5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffd2b0" }, opts.tag.text));
  }
  const wrap = full ? svg : document.createElement("div");
  if (!full) { wrap.className = "board"; Object.assign(wrap.style, { width: X.bw + "px", height: X.bh + "px", filter: "drop-shadow(0 14px 22px rgb(0 0 0 / 0.5))" }); wrap.append(svg); }
  return wrap;
}
const km = (v) => String(Math.round(v));
const pct = (v) => (v >= 0 ? "+" : "") + (v * 100).toFixed(1) + "%";
// the puzzle standard: closed = 150 + length (25, full at the best loop, 0 at +10%) + speed (25, full by 30 s, 0 at the
// buzzer); not closed = up to 120 by the share of legs drawn
const scoreClosed = (over, secsUsed, L) => 150 + Math.round(25 * clamp(1 - over / 0.1, 0, 1)) + Math.round(25 * clamp((L.secs - secsUsed) / (L.secs - 30), 0, 1));
const scoreOpen = (legs, n) => Math.round((120 * legs) / n);
const legSum = (C, order, legs) => { let a = 0; for (let i = 0; i < legs; i++) a += C[order[i]][order[(i + 1) % order.length]]; return a; };
// a hint toast at the stage's top
function toast(stage, text, tone) {
  const el = h("div", { style: { position: "absolute", left: "12px", right: "12px", top: "6px", zIndex: 6, display: "flex", justifyContent: "center", pointerEvents: "none" } },
    h("div", { style: { maxWidth: "100%", display: "flex", alignItems: "center", gap: "8px", padding: "7px 12px", borderRadius: "14px", background: "rgb(6 8 15 / 0.86)", border: `1.5px solid ${tone}`, boxShadow: "0 6px 18px rgb(0 0 0 / 0.45)" } },
      h("span", { style: { width: "10px", height: "10px", borderRadius: "50%", background: tone, flex: "none" } }),
      h("span", { style: { fontSize: "13px", lineHeight: "16px", fontWeight: 700, color: "#eef2ff", minWidth: 0 } }, text)));
  stage.append(el);
}
const dockPlay = () => h("div", { class: "row" },
  h("div", { class: "btn" }, ICON.undo(), "Undo leg"),
  h("div", { class: "btn" }, ICON.reset(), "Clear"));

page({
  kind: "puzzle",
  cat: "logic",
  motif: '<path d="M6 10 14 4.5 23.5 9.5 21.5 22 9 23Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="6" cy="10" r="2.8" fill="currentColor"/><circle cx="14" cy="4.5" r="2.8" fill="currentColor"/><circle cx="23.5" cy="9.5" r="2.8" fill="currentColor"/><circle cx="21.5" cy="22" r="2.8" fill="currentColor"/><circle cx="9" cy="23" r="2.8" fill="currentColor"/>',
  render(state, t) {
    const lvKey = isLevel(state) ? state : state === "clip" ? "expert" : "normal";
    const D = deal(lvKey), L = D.L, n = D.T.length, best = D.best.len;
    let v, fig, timer = 0.66, secs, dock = dockPlay, after = null, finish = null;
    const figPlay = (len, towns) => ({ value: km(len), unit: "km", sub: [["Best", km(best) + " km"], ["Towns", `${towns} / ${n}`]] });
    if (state === "start") {
      v = { order: [0], legs: 0, ghostStart: true };
      fig = figPlay(0, 0); timer = 1;
      after = (stage) => toast(stage, "Drag from Start through every town and home", "var(--cat)");
    } else if (state === "play-a") {
      const k = Math.ceil(n / 2);
      v = { order: D.good, legs: k, finger: { toward: D.good[k + 1], f: 0.62 } };
      fig = figPlay(legSum(D.C, D.good, k), k + 1); timer = 0.58;
    } else if (state === "play-b") {
      v = { order: D.crossed, legs: n - 1, finger: { toward: 0, f: 0.45 }, cross: true };
      fig = figPlay(legSum(D.C, D.crossed, n - 1), n); timer = 8 / L.secs; secs = 8;
      after = (stage) => toast(stage, "Legs cross: a crossing is never in the best loop", RED);
    } else if (state === "win" || (state === "clip" && t >= 6.2)) {
      const lit = state === "clip" ? Math.floor(lerp(0, n + 1, (t - 6.2) / 1.1)) : n + 1;
      v = { order: D.good, legs: n, closed: true, finish: "win", lit };
      const settle = state === "clip" ? span(t, 6.2, 7.2) : 1;
      fig = { value: km(D.goodLen), unit: "km", sub: [["Best", km(best) + " km"], ["Over", pct(settle * (D.goodLen / best - 1))]], tone: "gold" };
      timer = state === "clip" ? 0.5 : 0.52; finish = "win";
      dock = () => result(true, "Loop closed", `${pct(D.goodLen / best - 1)} over the best loop`, "+" + scoreClosed(D.goodLen / best - 1, 41, L));
    } else if (state === "loss") {
      const legs = n - 3;
      v = { order: D.nn, legs, finish: "loss" };
      fig = { value: km(legSum(D.C, D.nn, legs)), unit: "km", sub: [["Best", km(best) + " km"], ["Towns", `${legs + 1} / ${n}`]], tone: "bad" };
      timer = 0; secs = 0; finish = "loss";
      dock = () => result(false, "Time up, loop not closed", `${n - legs - 1} towns missed`, "+" + scoreOpen(legs, n));
    } else if (state === "clip") {
      // draw the good loop leg by leg (0.3 s to 6.2 s), the finger running ahead
      const per = 5.9 / n, x = (t - 0.3) / per, legs = clamp(Math.floor(x), 0, n);
      const f = clamp(x - legs, 0, 1);
      v = { order: D.good, legs, finger: legs < n && t > 0.3 ? { toward: legs + 1 < n ? D.good[legs + 1] : 0, f: f * 0.98 } : null };
      fig = figPlay(legSum(D.C, D.good, legs), Math.min(n, legs + 1));
      timer = lerp(0.82, 0.5, t / 6.2);
    } else {
      // a level picture: about two fifths drawn, the finger on its way
      const k = Math.max(2, Math.round(n * 0.4));
      v = { order: D.good, legs: k, finger: { toward: D.good[k + 1], f: 0.5 } };
      fig = figPlay(legSum(D.C, D.good, k), k + 1);
      timer = 0.7;
    }
    if (state === "reveal") {
      // the detour: the first leg of yours not in the best loop
      const bestE = new Set(D.best.tour.map((a, i) => [a, D.best.tour[(i + 1) % n]].sort((x, y) => x - y).join("-")));
      let at = D.T[0];
      for (let i = 0; i < n; i++) { const a = D.good[i], b = D.good[(i + 1) % n]; if (!bestE.has([a, b].sort((x, y) => x - y).join("-"))) { at = { x: (D.T[a].x + D.T[b].x) / 2, y: (D.T[a].y + D.T[b].y) / 2 }; break; } }
      const diff = D.goodLen - best;
      return {
        name: "Round Trip",
        reveal: {
          score: scoreClosed(D.goodLen / best - 1, 41, L), title: pct(D.goodLen / best - 1), sub: "over best",
          mode: "Practice · Normal", left: `Yours ${km(D.goodLen)} km`, right: `Best ${km(best)} km`,
          board: (w, hh) => mapSvg(D, { order: D.good, legs: n, closed: true, best: true }, w, hh, { fill: true, extraBottom: 26, legend: true, tag: { at, text: "+" + km(diff) + " km" } }),
        },
      };
    }
    return {
      name: "Round Trip",
      goal: `Loop through all ${n} towns, as short as you can`,
      level: lvKey, timer, secs, best: "171",
      fig, finish,
      board: (w, hh) => mapSvg(D, v, w, hh),
      dock, after,
    };
  },
});
