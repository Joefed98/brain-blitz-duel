// title: Untangle (mockup)
// captions: {"start": "Normal, round 3: nine amethyst beads on silk over velvet, 13 crossings, one steel bead pinned. The ghost thumb shows the 44 px touch ring; the bead rides 50 px above the thumb.", "play-a": "One drag in: 5 crossings left. Clear threads are pearl; crossed threads are ruby, with a ruby knot at each crossing.", "play-b": "Seven seconds left: a bead carried above the thumb, its threads lifted off the velvet, −2 floating above it; 2 crossings at this spot.", "win": "Untangled in 5 moves: the velvet lights, the threads and beads glow amethyst and a light sweeps across the shape.", "loss": "Time's up after 7 moves with 2 crossings left: the velvet darkens and the ruby knots stay ringed.", "reveal": "194 / 200: the lit shape, where each moved bead started (numbered) and the five drags home.", "easy": "Easy: 6 beads, 11 threads, 10 crossings, par 3, no pins, 60 s.", "normal": "Normal: 9 beads, 16 threads, 13 crossings, par 5, 1 pinned, 75 s.", "hard": "Hard: 12 beads, 21 threads, 23 crossings, par 7, 2 pinned, 90 s.", "expert": "Expert: 16 beads, 27 threads, 43 crossings, par 10, 3 pinned, 120 s.", "clip": "Three drags, each bead carried above the thumb with its live change in crossings; the last drop clicks and the shape lights up."}
// The Pattern frame (purple gradient to the foot, one big figure, board centred, dock). The board is a dark slate with dots
// joined by lines. Drag a dot and its lines follow; a line that crosses another turns red and every crossing point carries a
// small marked ring (never colour alone). The big figure is the number of crossings, worked out with a real segment test on
// the drawn positions. A MOVE is one drag: pick one dot up and put it down somewhere else. Undo takes a move back and is free.
//
// The deal is real and deterministic: seeded dots, a planar graph built by adding the shortest lines that cross nothing (each
// dot up to four lines, no line passing over a dot), then `par` dots are moved to seeded spots. Putting those dots back
// untangles it, so the puzzle is always solvable in par moves; any layout with no crossings counts as solved.
const LV = {
  easy: { n: 6, par: 3, secs: 60, seed: 89, pins: 0 },
  normal: { n: 9, par: 5, secs: 75, seed: 32, pins: 1 },
  hard: { n: 12, par: 7, secs: 90, seed: 1214, pins: 2 },
  expert: { n: 16, par: 10, secs: 120, seed: 346, sp: 0.52, gp: 0.3, pins: 3 },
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
    // round 3: pinned beads. From Normal up, `pins` of the dots that are NOT moved by the scramble come nailed down (a steel
    // bead that cannot be dragged). The deal picks the most tempting ones: the dots whose lines cross the most at the start,
    // so the easy "drag whatever is red" move is taken away and you must find the dot that is really out of place. The pins
    // change nothing above (same dots, lines, scramble and par), so the deal stays solvable in par: the par dots are free.
    const inv = Array(L.n).fill(0);
    for (const [i, j] of crossings(S, E)) for (const v of [...E[i], ...E[j]]) inv[v]++;
    const pins = [...Array(L.n).keys()].filter((k) => !pick.includes(k)).sort((a, b) => inv[b] - inv[a] || a - b).slice(0, L.pins);
    return (CACHE[key] = { L, P, E, S, pick, order, steps, counts, seed, pins });
  }
}

// ── drawing (round 3: jewel beads on silk threads over dark velvet) ──
function boardRect(w, h, reserve) {
  const bw = Math.max(200, w - 16), bh = Math.max(200, h - 10 - reserve);
  return { bw, bh, pad: 26 };
}
const toPx = (R, p) => [R.pad + p[0] * (R.bw - 2 * R.pad), R.pad + p[1] * (R.bh - 2 * R.pad)];
// the lift: a dragged bead rides this many px above the fingertip, so the thumb never covers it or its lines
const LIFT = 50;
const BEAD = 14; // drawn radius (28 px bead); the touch target is a 44 px circle (radius 22) round each bead

let UID = 0;
// a ghost thumb (start and clip): the pad at (x, y), the hand coming in from the lower right
function thumb(x, y, a = 1) {
  return s("g", { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(-28)`, opacity: a, "pointer-events": "none" },
    s("rect", { x: -21, y: -14, width: 42, height: 120, rx: 21, fill: "rgb(255 244 236 / 0.13)", stroke: "rgb(255 255 255 / 0.5)", "stroke-width": 1.4 }),
    s("ellipse", { cx: 0, cy: -2, rx: 12, ry: 15, fill: "none", stroke: "rgb(255 255 255 / 0.32)", "stroke-width": 1.2 }));
}
// st: { P (unit coords), E, pins: [k], drag: { k, from }, finish, sweep (0..1), marks: [{ from, to, n }] (reveal),
//       snap: { k, a }, ghost: { k } (start: the thumb on a bead) }
function board(st, w, hh, reserve = 0) {
  const R = boardRect(w, hh, reserve);
  const id = "u" + UID++;
  const svg = svgEl(R.bw, R.bh, "board");
  svg.style.overflow = "visible"; // the thumb may leave the board (it carries the bead above it)
  const px = st.P.map((p) => toPx(R, p));
  const X = crossings(px, st.E);
  const bad = new Set(X.flatMap(([i, j]) => [i, j]));
  const lit = st.finish === "win", lose = st.finish === "loss";
  const pins = new Set(st.pins || []);
  const ref = (k) => `url(#${id}${k})`;
  svg.append(s("defs", {},
    // velvet: a deep plum pile, lit from the upper left, with a fine seeded nap (feTurbulence with a fixed seed)
    s("radialGradient", { id: id + "vel", cx: "34%", cy: "26%", r: "92%" },
      s("stop", { offset: 0, "stop-color": lit ? "#3b1f6e" : "#2a1650" }), s("stop", { offset: 0.55, "stop-color": lit ? "#1d0f3e" : "#140a2c" }), s("stop", { offset: 1, "stop-color": "#07040f" })),
    s("filter", { id: id + "nap", x: 0, y: 0, width: "100%", height: "100%" },
      s("feTurbulence", { type: "fractalNoise", baseFrequency: 0.85, numOctaves: 2, seed: 7, result: "n" }),
      s("feColorMatrix", { in: "n", type: "matrix", values: "0 0 0 0 0.75  0 0 0 0 0.6  0 0 0 0 1  0 0 0 0.55 -0.12" })),
    s("radialGradient", { id: id + "vig", cx: "50%", cy: "50%", r: "72%" }, s("stop", { offset: 0.6, "stop-color": "#000", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#000", "stop-opacity": 0.55 })),
    // the frame: a brushed pewter rim with a lilac sheen
    s("linearGradient", { id: id + "rim", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#e9defc" }), s("stop", { offset: 0.3, "stop-color": "#6f5f93" }), s("stop", { offset: 0.62, "stop-color": "#cbbcee" }), s("stop", { offset: 1, "stop-color": "#3b3060" })),
    // amethyst bead: a deep cut stone with a hot core
    s("radialGradient", { id: id + "am", cx: "36%", cy: "30%", r: "78%" },
      s("stop", { offset: 0, "stop-color": "#ffffff" }), s("stop", { offset: 0.16, "stop-color": lit ? "#f4e6ff" : "#eadbff" }), s("stop", { offset: 0.46, "stop-color": lit ? "#c084ff" : "#a46cf2" }), s("stop", { offset: 0.82, "stop-color": lit ? "#6a22c8" : "#4b1c94" }), s("stop", { offset: 1, "stop-color": "#22094a" })),
    // steel bead (pinned)
    s("radialGradient", { id: id + "st", cx: "36%", cy: "30%", r: "80%" },
      s("stop", { offset: 0, "stop-color": "#ffffff" }), s("stop", { offset: 0.22, "stop-color": "#dfe5f2" }), s("stop", { offset: 0.6, "stop-color": "#7a849c" }), s("stop", { offset: 1, "stop-color": "#262b3a" })),
    // ruby knot at a crossing
    s("radialGradient", { id: id + "rb", cx: "38%", cy: "32%", r: "75%" }, s("stop", { offset: 0, "stop-color": "#ffd6dc" }), s("stop", { offset: 0.35, "stop-color": "#ff4d68" }), s("stop", { offset: 1, "stop-color": "#5a0718" })),
    s("radialGradient", { id: id + "glow", cx: "50%", cy: "50%", r: "50%" }, s("stop", { offset: 0, "stop-color": "#c48bff", "stop-opacity": 0.75 }), s("stop", { offset: 1, "stop-color": "#c48bff", "stop-opacity": 0 })),
    s("filter", { id: id + "soft", x: "-50%", y: "-50%", width: "200%", height: "200%" }, s("feGaussianBlur", { stdDeviation: 2.6 })),
    s("filter", { id: id + "bloom", x: "-30%", y: "-30%", width: "160%", height: "160%" }, s("feGaussianBlur", { stdDeviation: 5 })),
    s("linearGradient", { id: id + "sw", x1: 0, y1: 0, x2: 1, y2: 0.35 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0 }), s("stop", { offset: 0.5, "stop-color": "#fff", "stop-opacity": 0.26 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
    s("clipPath", { id: id + "c" }, s("rect", { x: 3, y: 3, width: R.bw - 6, height: R.bh - 6, rx: 14 })),
  ));
  // the case: pewter rim, velvet bed, nap, vignette, a soft top light
  svg.append(
    s("rect", { x: 0.5, y: 0.5, width: R.bw - 1, height: R.bh - 1, rx: 17, fill: "#0a0614", stroke: ref("rim"), "stroke-width": 1.6 }),
    s("rect", { x: 3, y: 3, width: R.bw - 6, height: R.bh - 6, rx: 14, fill: ref("vel") }));
  const g = svg.appendChild(s("g", { "clip-path": ref("c") }));
  g.append(s("rect", { x: 0, y: 0, width: R.bw, height: R.bh, filter: ref("nap"), opacity: 0.5 }),
    s("ellipse", { cx: R.bw * 0.3, cy: -R.bh * 0.06, rx: R.bw * 0.75, ry: R.bh * 0.32, fill: lit ? "rgb(200 150 255 / 0.16)" : "rgb(190 160 255 / 0.08)" }),
    s("rect", { x: 0, y: 0, width: R.bw, height: R.bh, fill: ref("vig") }),
    // a thin inner stitch line round the bed
    s("rect", { x: 9, y: 9, width: R.bw - 18, height: R.bh - 18, rx: 10, fill: "none", stroke: "rgb(214 190 255 / 0.16)", "stroke-width": 1, "stroke-dasharray": "3 4" }));
  // win: the untangled faces fill with light (every triangle of threads with no bead inside it)
  if (lit) {
    const has = (a, b) => st.E.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
    const inside = (p, a, b, c) => { const o1 = orient(a, b, p), o2 = orient(b, c, p), o3 = orient(c, a, p); return (o1 > 0 && o2 > 0 && o3 > 0) || (o1 < 0 && o2 < 0 && o3 < 0); };
    const n = px.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
      if (!has(a, b) || !has(b, c) || !has(a, c)) continue;
      if (px.some((p, k) => k !== a && k !== b && k !== c && inside(p, px[a], px[b], px[c]))) continue;
      g.append(s("polygon", { points: [px[a], px[b], px[c]].map((q) => q.join(",")).join(" "), fill: "#b26bff", "fill-opacity": 0.08 + 0.05 * ((a + b + c) % 3) }));
    }
  }
  // reveal: where each moved bead started, and the drag that brought it home
  for (const m of st.marks || []) {
    const a = toPx(R, m.from), b = toPx(R, m.to);
    g.append(s("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "rgb(240 230 255 / 0.6)", "stroke-width": 1.8, "stroke-dasharray": "2 5", "stroke-linecap": "round" }),
      s("circle", { cx: a[0], cy: a[1], r: 12, fill: "rgb(10 5 22 / 0.75)", stroke: "rgb(230 215 255 / 0.7)", "stroke-width": 1.4, "stroke-dasharray": "3 3" }),
      s("text", { x: a[0], y: a[1] + 4.5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, String(m.n)));
  }
  // threads: each a silk cord with a drop shadow on the velvet, a body and a sheen. Pearl when clear, ruby when crossed,
  // lit lilac on the win. The lifted bead's threads cast a longer, softer shadow (they are off the cloth).
  const thread = (a, b, i) => {
    const x = bad.has(i), up = st.drag && (a === st.drag.k || b === st.drag.k);
    const [p, q] = [px[a], px[b]];
    const dy = up ? 6 : 2.2;
    g.append(s("line", { x1: p[0] + 1, y1: p[1] + dy, x2: q[0] + 1, y2: q[1] + dy, stroke: "#000", "stroke-width": up ? 5 : 4, "stroke-linecap": "round", opacity: up ? 0.35 : 0.55, filter: ref("soft") }));
    if (lit) g.append(s("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: "#b26bff", "stroke-width": 10, "stroke-linecap": "round", opacity: 0.75, filter: ref("bloom") }));
    const body = lit ? "#b98cf0" : x ? "#c21f42" : "#8a82ad", sheen = lit ? "#fbf4ff" : x ? "#ffb3c0" : "#f2eeff";
    const dimA = lose && !x ? 0.42 : 1;
    g.append(s("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: body, "stroke-width": x ? 3.8 : 3.4, "stroke-linecap": "round", opacity: dimA * (x || lit || up ? 1 : 0.85) }),
      s("line", { x1: p[0] - 0.5, y1: p[1] - 0.7, x2: q[0] - 0.5, y2: q[1] - 0.7, stroke: sheen, "stroke-width": 1.1, "stroke-linecap": "round", opacity: dimA * (lit ? 0.95 : x ? 0.8 : 0.55) }));
  };
  st.E.forEach(([a, b], i) => thread(a, b, i));
  // each crossing: a small ruby knot set in a dark collet (a shape as well as a colour)
  for (const [, , c] of X) {
    g.append(s("circle", { cx: c[0], cy: c[1] + 1.5, r: 7, fill: "#000", opacity: 0.5, filter: ref("soft") }),
      s("circle", { cx: c[0], cy: c[1], r: 6.6, fill: "#1a0208", stroke: "#ff8096", "stroke-width": 1.4 }),
      s("circle", { cx: c[0], cy: c[1], r: 4.2, fill: ref("rb") }),
      s("circle", { cx: c[0] - 1.4, cy: c[1] - 1.6, r: 1.2, fill: "#fff", opacity: 0.9 }));
    if (lose) g.append(s("circle", { cx: c[0], cy: c[1], r: 13, fill: "none", stroke: "#ff5a6e", "stroke-width": 1.6, opacity: 0.75 }), s("circle", { cx: c[0], cy: c[1], r: 19, fill: "none", stroke: "#ff5a6e", "stroke-width": 1, opacity: 0.35 }));
  }
  // the drag's pick-up spot: a pressed dimple in the velvet
  if (st.drag) { const a = toPx(R, st.drag.from); g.append(s("ellipse", { cx: a[0], cy: a[1] + 1, rx: 12, ry: 10, fill: "rgb(0 0 0 / 0.4)" }), s("circle", { cx: a[0], cy: a[1], r: 14, fill: "none", stroke: "rgb(230 215 255 / 0.35)", "stroke-width": 1.2, "stroke-dasharray": "3 4" })); }
  // the beads
  const bead = (p, k) => {
    const up = st.drag && st.drag.k === k, pin = pins.has(k);
    const r = up ? BEAD + 3 : BEAD;
    if (lit) g.append(s("circle", { cx: p[0], cy: p[1], r: 30, fill: ref("glow") }));
    // contact shadow (tight) or lifted shadow (wide, offset, faint)
    if (up) g.append(s("ellipse", { cx: p[0] + 6, cy: p[1] + 16, rx: 15, ry: 7, fill: "#000", opacity: 0.45, filter: ref("bloom") }));
    else g.append(s("ellipse", { cx: p[0] + 1.5, cy: p[1] + 5, rx: r * 0.95, ry: r * 0.5, fill: "#000", opacity: 0.6, filter: ref("soft") }));
    g.append(s("circle", { cx: p[0], cy: p[1], r, fill: ref(pin ? "st" : "am"), stroke: pin ? "#eef2ff" : lit ? "#f3e6ff" : "rgb(240 225 255 / 0.55)", "stroke-width": up ? 1.8 : 1 }));
    // facets: a soft table and a crisp glint, a coloured rim light below
    g.append(s("path", { d: `M${p[0] - r * 0.62} ${p[1] - r * 0.1} Q${p[0] - r * 0.5} ${p[1] - r * 0.66} ${p[0] + r * 0.05} ${p[1] - r * 0.7}`, fill: "none", stroke: "#fff", "stroke-width": 1.6, "stroke-linecap": "round", opacity: 0.55 }),
      s("circle", { cx: p[0] - r * 0.34, cy: p[1] - r * 0.4, r: r * 0.17, fill: "#fff", opacity: 0.95 }),
      s("path", { d: `M${p[0] - r * 0.55} ${p[1] + r * 0.58} Q${p[0]} ${p[1] + r * 0.95} ${p[0] + r * 0.62} ${p[1] + r * 0.5}`, fill: "none", stroke: pin ? "#b7c3de" : "#f3a6ff", "stroke-width": 1.4, "stroke-linecap": "round", opacity: 0.6 }));
    // a pinned bead: a dark pin head through its centre, and a fine ring of stitches round it (shape, not colour alone)
    if (pin) g.append(s("circle", { cx: p[0], cy: p[1], r: 4.4, fill: "#1b1f2c", stroke: "#f4f6ff", "stroke-width": 1.2 }),
      s("circle", { cx: p[0] - 1, cy: p[1] - 1.2, r: 1.2, fill: "#fff" }),
      s("circle", { cx: p[0], cy: p[1], r: r + 5, fill: "none", stroke: "rgb(230 236 255 / 0.55)", "stroke-width": 1.2, "stroke-dasharray": "2 3" }));
    if (lit) g.append(s("path", { d: `M${p[0] + r * 0.55} ${p[1] - r * 1.25}l1.6 3.6 3.6 1.6-3.6 1.6-1.6 3.6-1.6-3.6-3.6-1.6 3.6-1.6z`, fill: "#fff", opacity: (k % 3 === 0) ? 0.95 : 0 }));
  };
  px.forEach((p, k) => bead(p, k));
  if (st.snap) {
    const p = px[st.snap.k], a = st.snap.a;
    g.append(s("circle", { cx: p[0], cy: p[1], r: 16 + 24 * a, fill: "none", stroke: "#f3e6ff", "stroke-width": 3 * (1 - a), opacity: 1 - a }));
  }
  if (lose) g.append(s("rect", { x: 0, y: 0, width: R.bw, height: R.bh, fill: "rgb(4 2 10 / 0.28)" }));
  // win: a light sweep across the lit shape
  if (lit) {
    const sx = -R.bw * 0.6 + (R.bw * 1.8) * (st.sweep ?? 0.55);
    g.append(s("rect", { x: sx, y: -20, width: R.bw * 0.5, height: R.bh + 40, fill: ref("sw"), transform: "skewX(-14)" }));
  }
  // the lift: the finger sits LIFT px below the bead it carries; a fine tether joins them, and the live change in
  // crossings floats above the bead (never under the thumb)
  if (st.drag) {
    const p = px[st.drag.k], f = [p[0], p[1] + LIFT];
    svg.append(s("line", { x1: p[0], y1: p[1] + BEAD + 4, x2: f[0], y2: f[1] - 22, stroke: "rgb(240 230 255 / 0.55)", "stroke-width": 1.4, "stroke-dasharray": "2 3" }),
      s("circle", { cx: f[0], cy: f[1], r: 22, fill: "rgb(255 255 255 / 0.1)", stroke: "rgb(255 255 255 / 0.6)", "stroke-width": 1.6 }));
    if (st.thumb !== false) svg.append(thumb(f[0], f[1] + 4, 0.62));
    if (st.delta != null) {
      const txt = st.delta < 0 ? "−" + -st.delta : st.delta > 0 ? "+" + st.delta : "±0";
      const good = st.delta < 0, ty = Math.max(16, p[1] - BEAD - 22);
      svg.append(s("rect", { x: p[0] - 24, y: ty - 13, width: 48, height: 26, rx: 13, fill: "rgb(10 6 22 / 0.88)", stroke: good ? "#c48bff" : "#ff5a6e", "stroke-width": 1.4 }),
        s("text", { x: p[0], y: ty + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: good ? "#f0e2ff" : "#ffc0c9" }, txt));
    }
  }
  // the start: a ghost thumb on a bead, its 44 px touch ring, and the bead already lifted above it
  if (st.ghost) {
    const p = px[st.ghost.k];
    svg.append(s("circle", { cx: p[0], cy: p[1], r: 22, fill: "none", stroke: "rgb(255 255 255 / 0.75)", "stroke-width": 1.6, "stroke-dasharray": "4 3" }));
    // the thumb's pad on the bead; as the drag starts the bead floats up to ride LIFT px above it (dashed ghost)
    const up = Math.max(BEAD + 6, p[1] - LIFT);
    svg.append(s("circle", { cx: p[0], cy: up, r: BEAD, fill: "none", stroke: "rgb(240 230 255 / 0.75)", "stroke-width": 1.4, "stroke-dasharray": "3 3" }),
      s("path", { d: `M${p[0]} ${p[1] - 25}V${up + BEAD + 5}m-4 5 4-5 4 5`, fill: "none", stroke: "rgb(240 230 255 / 0.75)", "stroke-width": 1.6, "stroke-linecap": "round", "stroke-linejoin": "round" }));
    svg.append(thumb(p[0] + 3, p[1] + 6, 0.7));
  }
  const wrap = h("div", { class: "board", style: { width: R.bw + "px", height: R.bh + "px", marginBottom: reserve + "px", filter: "drop-shadow(0 14px 22px rgb(0 0 0 / 0.5))" } });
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
    const pins = D.pins;
    let st = { P: D.S, E, pins }, moves = 0, timer = state === "start" ? 1 : 0.96, secs = null, fin = null, run = null;
    if (state === "start") {
      // the ghost thumb on the first bead a careful player lifts: its 44 px touch ring, and the lift above the thumb
      st.ghost = { k: D.order[0] };
    }
    else if (state === "play-a") { st.P = D.steps[1]; moves = 1; timer = 0.78; }
    else if (state === "play-b") {
      // the fourth drag, 80% of the way home: its lines follow it, and the count is the live one at this spot
      const k = D.order[2], P = D.steps[2].map((p) => p.slice());
      const from = P[k]; P[k] = along(from, D.P[k], 0.8);
      st = { P, E, pins, drag: { k, from }, delta: count(P, E) - count(D.steps[2], E) }; moves = 2; timer = 7 / L.secs; secs = 7;
    }
    else if (state === "win") { st = { P: D.P, E, pins, finish: "win", sweep: 0.55 }; moves = L.par; timer = 34 / L.secs; fin = "win"; }
    else if (state === "loss") {
      // time out: four of five dots home, the last still out, so its lines still cross
      st = { P: D.steps[L.par - 1], E, pins, finish: "loss" }; moves = L.par + 2; timer = 0; secs = 0; fin = "loss";
    }
    else if (state === "clip") {
      // three drags (dots 3, 4 and 5 home), the last one clicks, the shape lights and a sweep crosses it
      const T = [[0.3, 1.7], [2.3, 3.7], [4.3, 5.6]];
      let P = D.steps[2].map((p) => p.slice()), drag = null, snap = null, pickC = 0;
      moves = 2;
      T.forEach(([a, b], i) => {
        const k = D.order[2 + i];
        if (t >= b) { P[k] = D.P[k].slice(); moves = 3 + i; if (t < b + 0.5) snap = { k, a: (t - b) / 0.5 }; }
        else if (t > a) { const from = D.steps[2 + i][k]; P[k] = along(from, D.P[k], (t - a) / (b - a)); drag = { k, from }; pickC = count(D.steps[2 + i], E); }
      });
      const done = t >= 5.6;
      st = { P, E, pins, drag, snap, delta: drag ? count(P, E) - pickC : null, finish: done ? "win" : null, sweep: done ? clamp((t - 5.8) / 1.8, 0, 1) : 0 };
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
          board: (w, hh) => board({ P: D.P, E, pins, finish: "win", sweep: 0.2, marks }, w, hh),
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
        h("div", { style: { fontSize: "13px", lineHeight: "16px", fontWeight: 600, color: "var(--jz-text-2)", textAlign: "center" } }, pins.length ? "Steel beads are pinned · one drag is one move" : "One drag is one move · Undo is free"),
      ],
    };
  },
});
