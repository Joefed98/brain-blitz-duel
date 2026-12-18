// title: Round Trip (mockup)
// captions: {"start": "Eleven towns and a Start flag: drag out from Start, through every town and home again.", "play-a": "Half drawn: six legs down, the finger pulling the next leg out to the eighth town.", "play-b": "Every town joined, one leg home to go, but two legs cross (marked): a crossing is never in the best loop. 8 s left.", "win": "Closed 1.5% over the best loop (449 km to 442): the towns light up in order round the loop. +190.", "loss": "Time up with the loop open: the open end glows red, the line home is never drawn and the two missed towns dim. +87.", "reveal": "Your loop over the best one (gold ghost): your detour legs in orange, +7 km.", "easy": "Easy: 8 towns spread wide, 60 s.", "normal": "Normal: 11 towns, 75 s.", "hard": "Hard: 14 towns, closer together, 90 s.", "expert": "Expert: 14 towns and a river; every crossing costs a 20 km ferry, so where you cross matters. 90 s."}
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
  expert: { n: 14, gap: 15, seed: 1508, secs: 90, river: true, toll: 20 },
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
function costMatrix(T, L) {
  return T.map((a) => T.map((b) => Math.hypot(a.x - b.x, a.y - b.y) + (L.river ? L.toll * riverCrossings(a, b) : 0)));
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

/* ───────── drawing ───────── */
const LOOP = "#7fefff", LOOP_GLOW = "#22e4ff", DETOUR = "#ff9a52", RED = "#ff5a6e";
let UID = 0;
function mapLayout(w, h, extraBottom = 0) {
  const pad = 14;
  const sc = Math.min((w - 12 - 2 * pad) / MAP.w, (h - 10 - extraBottom - 2 * pad) / MAP.h);
  const bw = Math.round(MAP.w * sc + 2 * pad), bh = Math.round(MAP.h * sc + 2 * pad);
  return { pad, sc, bw, bh, P: (p) => ({ x: pad + p.x * sc, y: pad + p.y * sc }) };
}
function terrain(g, D, X) {
  const id = "rt" + UID++;
  g.append(s("defs", {},
    s("radialGradient", { id: id + "v", cx: "50%", cy: "45%", r: "75%" }, s("stop", { offset: "0", "stop-color": "#123447" }), s("stop", { offset: "1", "stop-color": "#081622" })),
    s("pattern", { id: id + "g", width: 10 * X.sc, height: 10 * X.sc, patternUnits: "userSpaceOnUse", x: X.pad, y: X.pad }, s("path", { d: `M${10 * X.sc} 0H0V${10 * X.sc}`, fill: "none", stroke: "rgb(46 211 183 / 0.07)", "stroke-width": 1 }))));
  g.append(s("rect", { x: 0, y: 0, width: X.bw, height: X.bh, rx: 14, fill: `url(#${id}v)`, stroke: "rgb(255 255 255 / 0.14)" }));
  g.append(s("rect", { x: X.pad, y: X.pad, width: MAP.w * X.sc, height: MAP.h * X.sc, fill: `url(#${id}g)` }));
  // contour rings: hills from the map's seed (look only)
  const r = rng(D.L.seed * 7 + 3);
  for (let k = 0; k < 5; k++) {
    const c = X.P({ x: 10 + r() * 100, y: 10 + r() * 140 }), rx = (10 + r() * 14) * X.sc, ry = rx * (0.55 + r() * 0.35), rot = r() * 180;
    for (let q = 1; q <= 3; q++) g.append(s("ellipse", { cx: c.x, cy: c.y, rx: (rx * q) / 3, ry: (ry * q) / 3, transform: `rotate(${rot.toFixed(1)} ${c.x} ${c.y})`, fill: "none", stroke: "rgb(120 230 210 / 0.08)", "stroke-width": 1.2 }));
  }
  if (D.L.river) {
    let d = "";
    for (let x = 0; x <= MAP.w; x += 2) { const p = X.P({ x, y: riverY(x) }); d += (x ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1); }
    g.append(s("path", { d, fill: "none", stroke: "#1d5d9a", "stroke-width": 4.2 * X.sc, "stroke-linecap": "round", opacity: 0.9 }),
      s("path", { d, fill: "none", stroke: "#4fa3ff", "stroke-width": 1.2 * X.sc, "stroke-linecap": "round", opacity: 0.55, "stroke-dasharray": "6 9" }));
  }
}
function legPath(T, X, order, upto) {
  let d = "";
  for (let i = 0; i <= upto && i < order.length; i++) { const p = X.P(T[order[i]]); d += (i ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1); }
  return d;
}
function ferries(g, D, X, order, legs, closed) {
  if (!D.L.river) return;
  const n = order.length;
  for (let i = 0; i < legs; i++) {
    const a = D.T[order[i]], b = D.T[order[(i + 1) % n]];
    if (!closed && i + 1 >= n) break;
    if (!riverCrossings(a, b)) continue;
    // where it crosses: bisect on the side change
    let lo = 0, hi = 1;
    const side = (u) => Math.sign(a.y + (b.y - a.y) * u - riverY(a.x + (b.x - a.x) * u));
    const s0 = side(0);
    for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (side(mid) === s0) lo = mid; else hi = mid; }
    const p = X.P({ x: a.x + (b.x - a.x) * lo, y: a.y + (b.y - a.y) * lo });
    g.append(s("rect", { x: p.x - 19, y: p.y - 10, width: 38, height: 20, rx: 10, fill: "#0b2c4d", stroke: "#4fa3ff", "stroke-width": 1.6 }),
      s("text", { x: p.x, y: p.y + 4.5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cfe6ff" }, "+20"));
  }
}
// one town: hollow when waiting, filled once joined, lit when the loop closes; Start carries a flag
function town(g, X, p, i, st) {
  const c = X.P(p);
  const lit = st.lit && st.lit(i), joined = st.joined(i), missed = st.missed && st.missed(i);
  if (lit) g.append(s("circle", { cx: c.x, cy: c.y, r: 17, fill: "rgb(127 239 255 / 0.22)" }), s("circle", { cx: c.x, cy: c.y, r: 12.5, fill: "rgb(127 239 255 / 0.35)" }));
  g.append(s("circle", { cx: c.x, cy: c.y + 1.2, r: 9, fill: "rgb(0 0 0 / 0.45)" }));
  if (missed) g.append(s("circle", { cx: c.x, cy: c.y, r: 8.5, fill: "#2a1018", stroke: RED, "stroke-width": 2.2, "stroke-dasharray": "3.5 2.5" }));
  else if (lit) g.append(s("circle", { cx: c.x, cy: c.y, r: 8.5, fill: "#f4feff", stroke: LOOP_GLOW, "stroke-width": 2.4 }));
  else if (joined) g.append(s("circle", { cx: c.x, cy: c.y, r: 8.5, fill: "#cdf8ff", stroke: "#2a7f95", "stroke-width": 2 }));
  else g.append(s("circle", { cx: c.x, cy: c.y, r: 8.5, fill: "#13283a", stroke: "rgb(238 242 255 / 0.75)", "stroke-width": 2.2 }),
    s("circle", { cx: c.x, cy: c.y, r: 2.6, fill: "rgb(238 242 255 / 0.75)" }));
  if (i === 0) {
    // the Start flag, above the town (below it when the town sits at the top edge)
    const up = c.y > 40;
    const fy = up ? c.y - 11 : c.y + 11;
    g.append(s("path", { d: `M${c.x} ${c.y + (up ? -8 : 8)}V${fy + (up ? -15 : 15)}`, stroke: "#eef2ff", "stroke-width": 2, "stroke-linecap": "round" }),
      s("path", { d: `M${c.x} ${fy + (up ? -15 : 15)}l13 4.5l-13 4.5z`, fill: "var(--cat)" }));
    if (st.startRing) g.append(s("circle", { cx: c.x, cy: c.y, r: 14, fill: "none", stroke: "var(--cat)", "stroke-width": 2.4, opacity: 0.9 }), s("circle", { cx: c.x, cy: c.y, r: 20, fill: "none", stroke: "var(--cat)", "stroke-width": 1.6, opacity: 0.45 }));
    const lx = c.x + 16, ly = fy + (up ? -6 : 13);
    const right = lx + 34 < X.bw - 4;
    g.append(s("text", { x: right ? lx : c.x - 8, y: ly, "text-anchor": right ? "start" : "end", "font-size": 12, "font-weight": 800, fill: "#eef2ff", stroke: "#081622", "stroke-width": 3, "paint-order": "stroke" }, "Start"));
  }
}
// the map with a loop on it. v: { order, legs (how many legs drawn), closed, finger: { toward, f }, lit: count lit in order,
//   finish, cross: show the crossing, best: show the best loop as a gold ghost (reveal) }
function mapSvg(D, v, w, h, opts = {}) {
  const X = mapLayout(w, h, opts.extraBottom || 0);
  const full = !!opts.fill;
  const svg = full ? svgEl(w, h, "art") : svgEl(X.bw, X.bh, "board");
  const g = s("g", full ? { transform: `translate(${((w - X.bw) / 2).toFixed(1)} ${(((h - (opts.extraBottom || 0)) - X.bh) / 2).toFixed(1)})` } : {});
  svg.append(g);
  terrain(g, D, X);
  const { T } = D, n = T.length, order = v.order || [0];
  const legs = v.legs || 0;
  const vis = new Set(order.slice(0, legs + 1));
  // the best loop: a gold ghost under everything (reveal only)
  if (v.best) {
    const bd = legPath(T, X, D.best.tour, n - 1) + "Z";
    g.append(s("path", { d: bd, fill: "none", stroke: "var(--jz-gold)", "stroke-width": 12, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.45 }),
      s("path", { d: bd, fill: "none", stroke: "var(--jz-gold)", "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-dasharray": "2 5", "stroke-linecap": "round", opacity: 0.95 }));
  }
  // your loop
  const closed = v.closed;
  const d = legPath(T, X, order, legs) + (closed ? "Z" : "");
  if (legs > 0) {
    const dim = v.finish === "loss";
    g.append(s("path", { d, fill: "none", stroke: LOOP_GLOW, "stroke-width": v.finish === "win" ? 12 : 9, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: dim ? 0.08 : v.finish === "win" ? 0.32 : 0.2 }),
      s("path", { d, fill: "none", stroke: dim ? "#6f9aa6" : LOOP, "stroke-width": v.best ? 3.2 : 4, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    // the win's travelling light: the lit part of the loop glows white
    if (v.finish === "win" && v.lit != null && v.lit < n + 1) {
      const ld = legPath(T, X, [...order, 0], Math.max(0, Math.min(n, v.lit)));
      g.append(s("path", { d: ld, fill: "none", stroke: "#ffffff", "stroke-width": 5.5, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: 0.9 }));
    }
    // detours: your legs that are not in the best loop (reveal)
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
  // the rubber band from the open end to the finger
  if (v.finger) {
    const a = X.P(T[order[legs]]), b = X.P(T[v.finger.toward]);
    const f = { x: lerp(a.x, b.x, v.finger.f), y: lerp(a.y, b.y, v.finger.f) };
    g.append(s("line", { x1: a.x, y1: a.y, x2: f.x, y2: f.y, stroke: LOOP, "stroke-width": 3, "stroke-dasharray": "6 5", "stroke-linecap": "round", opacity: 0.85 }));
    v._finger = f;
  }
  // the open end on a loss: a red end and a red dashed line home that was never drawn
  if (v.finish === "loss") {
    const a = X.P(T[order[legs]]), b = X.P(T[0]);
    g.append(s("line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: RED, "stroke-width": 2.2, "stroke-dasharray": "3 6", "stroke-linecap": "round", opacity: 0.8 }));
  }
  ferries(g, D, X, order, legs, closed);
  if (v.cross) {
    for (const c of crossings(T, closed ? order : order.slice(0, legs + 1)).filter((q) => q.legs[1] < legs)) {
      const p = X.P(c);
      g.append(s("circle", { cx: p.x, cy: p.y, r: 13, fill: "rgb(255 90 110 / 0.22)", stroke: RED, "stroke-width": 2.6 }),
        s("path", { d: `M${p.x - 5} ${p.y - 5}l10 10M${p.x + 5} ${p.y - 5}l-10 10`, stroke: "#ffd0d6", "stroke-width": 2.6, "stroke-linecap": "round" }));
      v._cross = p;
    }
  }
  // towns on top
  const litN = v.lit ?? -1;
  const litSet = new Set(v.finish === "win" ? [...order, 0].slice(0, litN + 1) : []);
  for (let i = 0; i < n; i++) town(g, X, T[i], i, {
    joined: (k) => vis.has(k) || (closed && k === 0),
    lit: v.finish === "win" ? (k) => litSet.has(k) : null,
    missed: v.finish === "loss" ? (k) => !vis.has(k) : null,
    startRing: legs === 0 && !v.best,
  });
  // the open end on a loss glows red
  if (v.finish === "loss") {
    const a = X.P(T[order[legs]]);
    g.append(s("circle", { cx: a.x, cy: a.y, r: 13, fill: "none", stroke: RED, "stroke-width": 3 }), s("circle", { cx: a.x, cy: a.y, r: 19, fill: "none", stroke: RED, "stroke-width": 1.6, opacity: 0.5 }));
  }
  if (v._finger) {
    const f = v._finger;
    g.append(s("circle", { cx: f.x, cy: f.y, r: 20, fill: "rgb(238 242 255 / 0.16)", stroke: "rgb(238 242 255 / 0.7)", "stroke-width": 2 }), s("circle", { cx: f.x, cy: f.y, r: 5, fill: "#eef2ff" }));
  }
  if (D.L.river && !v.best) {
    g.append(s("rect", { x: 8, y: X.bh - 30, width: 150, height: 22, rx: 11, fill: "rgb(6 12 24 / 0.8)", stroke: "#4fa3ff", "stroke-width": 1.2 }),
      s("text", { x: 83, y: X.bh - 14.5, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#cfe6ff" }, "River: +20 km a crossing"));
  }
  // measure for the notes: the closest two towns in px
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
    // a label at a point: the reveal's "+6 km" on the detour
    const p = X.P(opts.tag.at);
    g.append(s("rect", { x: p.x - 27, y: p.y - 26, width: 54, height: 22, rx: 11, fill: "#2a1606", stroke: DETOUR, "stroke-width": 1.6 }),
      s("text", { x: p.x, y: p.y - 10.5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffd2b0" }, opts.tag.text));
  }
  return svg;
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
    const lvKey = isLevel(state) ? state : "normal";
    const D = deal(lvKey), L = D.L, n = D.T.length, best = D.best.len;
    let v, fig, timer = 0.66, secs, dock = dockPlay, after = null, finish = null;
    const figPlay = (len, towns) => ({ value: km(len), unit: "km", sub: [["Best", km(best) + " km"], ["Towns", `${towns} / ${n}`]] });
    if (state === "start") {
      v = { order: [0], legs: 0 };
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
