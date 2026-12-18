// title: Untangle (mockup)
// captions: {"start": "Normal: 9 dots, 16 lines, 13 crossings. Every red line crosses another; each crossing point is ringed.", "play-a": "One drag in: 5 crossings left, the clear lines calm and pale.", "play-b": "Seven seconds left: a dot lifted mid-drag, its lines follow; 2 crossings at this spot.", "win": "Last crossing gone in 5 moves: the shape lights up in Pattern purple and a light sweeps it.", "loss": "Time's up after 7 moves, 2 crossings still red: the board dims, the knots stay ringed.", "reveal": "194 / 200: the lit final shape, where each moved dot started (numbered) and the five drags home.", "easy": "Easy: 6 dots, 11 lines, 10 crossings, par 3 moves, 60 s.", "normal": "Normal: 9 dots, 16 lines, 13 crossings, par 5 moves, 75 s.", "hard": "Hard: 12 dots, 21 lines, 23 crossings, par 7 moves, 90 s.", "expert": "Expert: 16 dots, 27 lines, 43 crossings, par 10 moves, 120 s.", "clip": "Three drags take it from 4 crossings to 0; the last drop clicks and the shape lights up."}
// The Pattern frame (purple gradient to the foot, one big figure, board centred, dock). The board is a dark slate with dots
// joined by lines. Drag a dot and its lines follow; a line that crosses another turns red and every crossing point carries a
// small marked ring (never colour alone). The big figure is the number of crossings, worked out with a real segment test on
// the drawn positions. A MOVE is one drag: pick one dot up and put it down somewhere else. Undo takes a move back and is free.
//
// The deal is real and deterministic: seeded dots, a planar graph built by adding the shortest lines that cross nothing (each
// dot up to four lines, no line passing over a dot), then `par` dots are moved to seeded spots. Putting those dots back
// untangles it, so the puzzle is always solvable in par moves; any layout with no crossings counts as solved.
const LV = {
  easy: { n: 6, par: 3, secs: 60, seed: 89 },
  normal: { n: 9, par: 5, secs: 75, seed: 32 },
  hard: { n: 12, par: 7, secs: 90, seed: 1214 },
  expert: { n: 16, par: 10, secs: 120, seed: 346, sp: 0.52, gp: 0.3 },
};
const RED = "#ff5a6e", LINE = "#c9d3f5", LIT = "#d9b8ff";

// ── geometry: proper crossings only (lines that share a dot never cross) ──
const orient = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function segCross(p1, p2, p3, p4) {
  const d1 = orient(p3, p4, p1), d2 = orient(p3, p4, p2), d3 = orient(p1, p2, p3), d4 = orient(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}
function crossPoint(p1, p2, p3, p4) {
  const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
  const a = p1[0] * p2[1] - p1[1] * p2[0], b = p3[0] * p4[1] - p3[1] * p4[0];
  return [(a * (p3[0] - p4[0]) - (p1[0] - p2[0]) * b) / d, (a * (p3[1] - p4[1]) - (p1[1] - p2[1]) * b) / d];
}
function segDist(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
  const u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L2, 0, 1);
  return Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dy);
}
// every crossing: [edge i, edge j, point]
function crossings(P, E) {
  const out = [];
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) {
    const [a, b] = E[i], [c, d] = E[j];
    if (a === c || a === d || b === c || b === d) continue;
    if (segCross(P[a], P[b], P[c], P[d])) out.push([i, j, crossPoint(P[a], P[b], P[c], P[d])]);
  }
  return out;
}
// no line may run over a dot it doesn't join (so what you see is unambiguous)
const clear = (P, E, gap) => E.every(([a, b]) => P.every((p, k) => k === a || k === b || segDist(p, P[a], P[b]) > gap));

// ── the deal ──
const CACHE = {};
function deal(key) {
  if (CACHE[key]) return CACHE[key];
  const L = LV[key];
  const minD = (L.sp || 0.58) / Math.sqrt(L.n), gap = minD * (L.gp || 0.36);
  for (let seed = L.seed; ; seed++) {
    const r = rng(seed);
    const P = [];
    for (let tries = 0; P.length < L.n && tries < 4000; tries++) {
      const p = [0.06 + 0.88 * r(), 0.06 + 0.88 * r()];
      if (P.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > minD)) P.push(p);
    }
    if (P.length < L.n) continue;
    // shortest lines first, each added only if it crosses nothing, passes over no dot, and both dots have room
    const pairs = [];
    for (let i = 0; i < L.n; i++) for (let j = i + 1; j < L.n; j++) pairs.push([i, j, Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1])]);
    pairs.sort((x, y) => x[2] - y[2]);
    const E = [], deg = Array(L.n).fill(0);
    for (const [i, j] of pairs) {
      if (deg[i] >= 4 || deg[j] >= 4) continue;
      if (!clear(P, [[i, j]], gap)) continue;
      if (E.some(([a, b]) => a !== i && a !== j && b !== i && b !== j && segCross(P[a], P[b], P[i], P[j]))) continue;
      E.push([i, j]); deg[i]++; deg[j]++;
    }
    if (deg.some((d) => d < 2)) continue;
    // connected?
    const seen = new Set([0]), stack = [0];
    while (stack.length) { const v = stack.pop(); for (const [a, b] of E) { const o = a === v ? b : b === v ? a : -1; if (o >= 0 && !seen.has(o)) { seen.add(o); stack.push(o); } } }
    if (seen.size < L.n) continue;
    // scramble: move `par` dots to seeded spots
    const pick = [];
    while (pick.length < L.par) { const k = Math.floor(r() * L.n); if (!pick.includes(k)) pick.push(k); }
    const S = P.map((p) => p.slice());
    let ok = true;
    for (const k of pick) {
      let placed = false;
      for (let tries = 0; tries < 1500 && !placed; tries++) {
        const p = [0.06 + 0.88 * r(), 0.06 + 0.88 * r()];
        if (Math.hypot(p[0] - P[k][0], p[1] - P[k][1]) < 0.3) continue;
        if (![...S, ...P].every((q, m) => m % L.n === k || Math.hypot(p[0] - q[0], p[1] - q[1]) > minD)) continue;
        const was = S[k]; S[k] = p;
        if (clear(S, E, gap)) placed = true; else S[k] = was;
      }
      if (!placed) ok = false;
    }
    if (!ok) continue;
    // the order a careful player puts them back: each step, the dot whose return removes the most crossings
    const order = [], steps = [S.map((p) => p.slice())];
    let cur = S.map((p) => p.slice()), left = pick.slice();
    while (left.length) {
      let best = null;
      for (const k of left) {
        const T = cur.map((p) => p.slice()); T[k] = P[k].slice();
        const c = crossings(T, E).length;
        if (!best || c < best.c) best = { k, c, T };
      }
      order.push(best.k); left = left.filter((k) => k !== best.k); cur = best.T; steps.push(cur);
    }
    if (!steps.every((T) => clear(T, E, gap))) continue;
    const counts = steps.map((T) => crossings(T, E).length);
    // the deal must start properly tangled, no step may add crossings, and every one of the par moves must be needed
    if (counts[0] < L.n * 1.4 || counts[L.par - 1] === 0 || counts.some((c, i) => i && c > counts[i - 1])) continue;
    return (CACHE[key] = { L, P, E, S, pick, order, steps, counts, seed });
  }
}

// ── drawing ──
function boardRect(w, h, reserve) {
  const bw = Math.max(200, w - 16), bh = Math.max(200, h - 10 - reserve);
  return { bw, bh, pad: 26 };
}
const toPx = (R, p) => [R.pad + p[0] * (R.bw - 2 * R.pad), R.pad + p[1] * (R.bh - 2 * R.pad)];

let UID = 0;
// st: { P (unit coords), E, drag: { k, from }, finish, lit (0..1 sweep), marks: [{from, to, n}] (reveal), snap: { k, a } }
function board(st, w, hh, reserve = 0) {
  const R = boardRect(w, hh, reserve);
  const id = "u" + UID++;
  const svg = svgEl(R.bw, R.bh, "board");
  const px = st.P.map((p) => toPx(R, p));
  const X = crossings(px, st.E);
  const bad = new Set(X.flatMap(([i, j]) => [i, j]));
  const lit = st.finish === "win";
  const lose = st.finish === "loss";
  svg.append(s("defs", {},
    s("radialGradient", { id: id + "d", cx: "38%", cy: "32%", r: "72%" }, s("stop", { offset: 0, "stop-color": "#ffffff" }), s("stop", { offset: 0.42, "stop-color": lit ? "#e6ccff" : "#dfe5ff" }), s("stop", { offset: 1, "stop-color": lit ? "#8a4fe0" : "#6c7ab8" })),
    s("radialGradient", { id: id + "g", cx: "50%", cy: "50%", r: "50%" }, s("stop", { offset: 0, "stop-color": "#b26bff", "stop-opacity": 0.55 }), s("stop", { offset: 1, "stop-color": "#b26bff", "stop-opacity": 0 })),
    s("filter", { id: id + "f", x: "-20%", y: "-20%", width: "140%", height: "140%" }, s("feGaussianBlur", { stdDeviation: 4 })),
    s("linearGradient", { id: id + "s", x1: 0, y1: 0, x2: 1, y2: 0.35 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }), s("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.32 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
    s("clipPath", { id: id + "c" }, s("rect", { x: 0, y: 0, width: R.bw, height: R.bh, rx: 16 })),
    s("pattern", { id: id + "p", width: 22, height: 22, patternUnits: "userSpaceOnUse" }, s("circle", { cx: 11, cy: 11, r: 1, fill: "rgb(255 255 255 / 0.07)" })),
  ));
  svg.append(s("rect", { x: 0, y: 0, width: R.bw, height: R.bh, rx: 16, fill: lit ? "rgb(22 10 48 / 0.72)" : "rgb(4 6 14 / 0.55)", stroke: lit ? "rgb(214 176 255 / 0.5)" : "rgb(255 255 255 / 0.12)", "stroke-width": 1 }),
    s("rect", { x: 0, y: 0, width: R.bw, height: R.bh, rx: 16, fill: `url(#${id}p)` }));
  const g = svg.appendChild(s("g", { "clip-path": `url(#${id}c)` }));
  // win: the untangled faces fill with light (every triangle of lines with no dot inside it)
  if (lit) {
    const has = (a, b) => st.E.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const inside = (p, a, b, c) => { const o1 = orient(a, b, p), o2 = orient(b, c, p), o3 = orient(c, a, p); return (o1 > 0 && o2 > 0 && o3 > 0) || (o1 < 0 && o2 < 0 && o3 < 0); };
    const n = px.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
      if (!has(a, b) || !has(b, c) || !has(a, c)) continue;
      if (px.some((p, k) => k !== a && k !== b && k !== c && inside(p, px[a], px[b], px[c]))) continue;
      g.append(s("polygon", { points: [px[a], px[b], px[c]].map((q) => q.join(",")).join(" "), fill: "#b26bff", "fill-opacity": 0.1 + 0.06 * ((a + b + c) % 3) }));
    }
  }
  // reveal: where each moved dot started, and the drag that brought it home
  for (const m of st.marks || []) {
    const a = toPx(R, m.from), b = toPx(R, m.to);
    g.append(s("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "rgb(255 255 255 / 0.55)", "stroke-width": 2, "stroke-dasharray": "5 5", "stroke-linecap": "round" }),
      s("circle", { cx: a[0], cy: a[1], r: 12, fill: "rgb(4 6 14 / 0.6)", stroke: "rgb(255 255 255 / 0.55)", "stroke-width": 1.6, "stroke-dasharray": "3 3" }),
      s("text", { x: a[0], y: a[1] + 4.5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, String(m.n)));
  }
  // lines: calm when clear, red when crossed; the lifted dot's lines are brighter
  st.E.forEach(([a, b], i) => {
    const x = bad.has(i), dragged = st.drag && (a === st.drag.k || b === st.drag.k);
    const col = lit ? LIT : x ? RED : LINE;
    if (lit) g.append(s("line", { x1: px[a][0], y1: px[a][1], x2: px[b][0], y2: px[b][1], stroke: "#b26bff", "stroke-width": 9, "stroke-linecap": "round", opacity: 0.7, filter: `url(#${id}f)` }));
    g.append(s("line", { x1: px[a][0], y1: px[a][1], x2: px[b][0], y2: px[b][1], stroke: col, "stroke-width": lit ? 3.6 : x ? 3.4 : 3, "stroke-linecap": "round", opacity: lose && !x ? 0.4 : x || lit || dragged ? 1 : 0.62 }));
  });
  // each crossing point: a dark ring with a red centre
  for (const [, , c] of X) g.append(s("circle", { cx: c[0], cy: c[1], r: 6.5, fill: "#2a0610", stroke: RED, "stroke-width": 2.2 }), s("circle", { cx: c[0], cy: c[1], r: 2.2, fill: "#fff" }));
  if (lose) for (const [, , c] of X) g.append(s("circle", { cx: c[0], cy: c[1], r: 13, fill: "none", stroke: RED, "stroke-width": 1.6, opacity: 0.7 }));
  // the drag's pick-up spot
  if (st.drag) { const a = toPx(R, st.drag.from); g.append(s("circle", { cx: a[0], cy: a[1], r: 14, fill: "none", stroke: "rgb(255 255 255 / 0.4)", "stroke-width": 1.6, "stroke-dasharray": "4 4" })); }
  // dots: 28 px across (the touch target is 44 px), the lifted one bigger with a shadow and the finger's halo
  px.forEach((p, k) => {
    const up = st.drag && st.drag.k === k;
    if (lit) g.append(s("circle", { cx: p[0], cy: p[1], r: 26, fill: `url(#${id}g)` }));
    if (up) g.append(s("ellipse", { cx: p[0] + 5, cy: p[1] + 11, rx: 16, ry: 8, fill: "rgb(0 0 0 / 0.45)" }), s("circle", { cx: p[0], cy: p[1], r: 27, fill: "rgb(255 255 255 / 0.08)", stroke: "rgb(255 255 255 / 0.45)", "stroke-width": 1.6 }));
    const r = up ? 17 : 14;
    g.append(s("circle", { cx: p[0], cy: p[1] + 2, r, fill: "rgb(0 0 0 / 0.4)" }), s("circle", { cx: p[0], cy: p[1], r, fill: `url(#${id}d)`, stroke: up ? "#fff" : "rgb(255 255 255 / 0.5)", "stroke-width": up ? 2 : 1.2 }));
  });
  if (st.snap) {
    const p = px[st.snap.k], a = st.snap.a;
    g.append(s("circle", { cx: p[0], cy: p[1], r: 16 + 22 * a, fill: "none", stroke: "#fff", "stroke-width": 3 * (1 - a), opacity: 1 - a }));
  }
  // win: a light sweep across the lit shape
  if (lit) {
    const sx = -R.bw * 0.6 + (R.bw * 1.8) * (st.sweep ?? 0.55);
    g.append(s("rect", { x: sx, y: -20, width: R.bw * 0.5, height: R.bh + 40, fill: `url(#${id}s)`, transform: `skewX(-14)` }));
  }
  const wrap = h("div", { class: "board", style: { width: R.bw + "px", height: R.bh + "px", marginBottom: reserve + "px" } });
  wrap.append(svg);
  return wrap;
}

// the board's own crossing count (in unit space; the same as on screen, since scaling keeps crossings)
const count = (P, E) => crossings(P, E).length;
const UT_MOTIF = '<g stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"><path d="M6 21 14 6 22 21Z"/><path d="M6 21 14 15 22 21M14 6V15"/></g><g fill="currentColor"><circle cx="6" cy="21" r="3"/><circle cx="22" cy="21" r="3"/><circle cx="14" cy="6" r="3"/><circle cx="14" cy="15" r="3"/></g>';

// a smooth drag from a to b with a slight arc, as a thumb moves
function along(a, b, x) {
  const e = x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const nx = -(b[1] - a[1]), ny = b[0] - a[0], arc = 0.12 * Math.sin(Math.PI * e);
  return [a[0] + (b[0] - a[0]) * e + nx * arc, a[1] + (b[1] - a[1]) * e + ny * arc];
}

page({
  kind: "puzzle",
  cat: "pattern",
  motif: UT_MOTIF,
  render(state, t) {
    const key = isLevel(state) ? state : "normal";
    const D = deal(key), L = D.L, E = D.E;
    const C0 = D.counts[0];
    let st = { P: D.S, E }, moves = 0, timer = state === "start" ? 1 : 0.96, secs = null, fin = null, run = null;
    if (state === "play-a") { st.P = D.steps[1]; moves = 1; timer = 0.78; }
    else if (state === "play-b") {
      // the fourth drag, 80% of the way home: its lines follow it, and the count is the live one at this spot
      const k = D.order[3], P = D.steps[3].map((p) => p.slice());
      const from = P[k]; P[k] = along(from, D.P[k], 0.8);
      st = { P, E, drag: { k, from } }; moves = 3; timer = 7 / L.secs; secs = 7;
    }
    else if (state === "win") { st = { P: D.P, E, finish: "win", sweep: 0.55 }; moves = L.par; timer = 34 / L.secs; fin = "win"; }
    else if (state === "loss") {
      // time out: four of five dots home, the last still out, so its lines still cross
      st = { P: D.steps[L.par - 1], E, finish: "loss" }; moves = L.par + 2; timer = 0; secs = 0; fin = "loss";
    }
    else if (state === "clip") {
      // three drags (dots 3, 4 and 5 home), the last one clicks, the shape lights and a sweep crosses it
      const T = [[0.3, 1.7], [2.3, 3.7], [4.3, 5.6]];
      let P = D.steps[2].map((p) => p.slice()), drag = null, snap = null;
      moves = 2;
      T.forEach(([a, b], i) => {
        const k = D.order[2 + i];
        if (t >= b) { P[k] = D.P[k].slice(); moves = 3 + i; if (t < b + 0.5) snap = { k, a: (t - b) / 0.5 }; }
        else if (t > a) { const from = D.steps[2 + i][k]; P[k] = along(from, D.P[k], (t - a) / (b - a)); drag = { k, from }; }
      });
      const done = t >= 5.6;
      st = { P, E, drag, snap, finish: done ? "win" : null, sweep: done ? clamp((t - 5.8) / 1.8, 0, 1) : 0 };
      timer = (L.secs - 26 - t) / L.secs; fin = done ? "win" : null;
      if (t >= 6.4) run = { win: true, title: "Untangled", sub: `${moves} moves, level with par`, score: "194", y: 0.93 };
    }
    const n = count(st.P, E);
    if (fin === "win" && state !== "clip") run = { win: true, title: "Untangled", sub: `${L.par} moves, level with par`, score: "194", y: 0.93 };
    if (fin === "loss") run = { win: false, title: "Time's up", sub: `${n} crossings left of ${C0}`, score: String(Math.round(120 * (1 - n / C0))), y: 0.93 };

    if (state === "reveal") {
      const marks = D.order.map((k, i) => ({ from: D.S[k], to: D.P[k], n: i + 1 }));
      return {
        name: "Untangle",
        reveal: {
          score: 194, title: "Untangled", sub: "Level with par, in 41 s", mode: "Practice · Normal",
          left: `Moves ${L.par} · par ${L.par}`, right: `Crossings ${C0} to 0`,
          board: (w, hh) => board({ P: D.P, E, finish: "win", sweep: 0.2, marks }, w, hh),
        },
      };
    }
    const reserve = run || state === "clip" ? 60 : 0;
    return {
      name: "Untangle",
      goal: "Uncross every line",
      level: key,
      timer, secs,
      best: "188",
      chips: [h("span", { class: "chip" + (moves > L.par ? " warn" : "") }, "Moves ", h("b", {}, String(moves)), ` · par ${L.par}`)],
      fig: { value: String(n), unit: n === 1 ? "crossing" : "crossings", sub: [["Started at", String(C0)]], tone: n === 0 && fin === "win" ? "gold" : fin === "loss" ? "bad" : "" },
      board: (w, hh) => board(st, w, hh, reserve),
      run,
      finish: fin,
      // the plaque sits in the strip kept free under the board
      after: (stage) => { const fp = stage.querySelector(".finplaque"); if (fp) fp.style.top = `calc(100% - ${reserve / 2 + 2}px)`; },
      dock: () => [
        h("div", { class: "row" },
          h("div", { class: "btn" + (fin || moves === 0 ? " dim" : "") }, ICON.undo(), "Undo"),
          h("div", { class: "btn" + (fin || moves === 0 ? " dim" : "") }, ICON.reset(), "Reset")),
        h("div", { style: { fontSize: "13px", lineHeight: "16px", fontWeight: 600, color: "var(--jz-text-2)", textAlign: "center" } }, "One move is one drag of one dot. Undo is free."),
      ],
    };
  },
});
