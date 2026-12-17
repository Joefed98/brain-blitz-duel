// title: Loopline (mockup)
// Loopline as a neon wire on a dark board: metal studs at the grid points, one glowing loop drawn along the edges, each
// number how many of its four sides the loop uses (gold when met, red when over). Easy 5 × 5, Normal 6 × 6, Hard
// 7 × 7, Expert 8 × 8 (instructions.ts). Loops are drawn from a seeded hole-free region (uniqueness not checked).
// Round 3 (Joe): the board grows into the free space. The grid is the same, but its squares may stand up to 1.3 times
// taller than wide, so a width-limited board fills more of the screen's height; the side padding is down to 2 px.
const LV = { easy: { n: 5, seed: 4, frac: 0.5, show: 0.62 }, normal: { n: 6, seed: 9, frac: 0.5, show: 0.55 }, hard: { n: 7, seed: 15, frac: 0.48, show: 0.5 }, expert: { n: 8, seed: 21, frac: 0.47, show: 0.46 } };
const NEON = "#2ed3b7";

function deal(n, seed, frac, show) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const r = rng(seed * 313 + attempt);
    const inn = Array.from({ length: n }, () => new Array(n).fill(false));
    const get = (x, y) => x >= 0 && y >= 0 && x < n && y < n && inn[y][x];
    const ok = () => {
      for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) {
        const a = inn[y][x], b = inn[y][x + 1], c = inn[y + 1][x], d = inn[y + 1][x + 1];
        if ((a && d && !b && !c) || (b && c && !a && !d)) return false;
      }
      // every outside square reaches the board's edge (no holes)
      const seen = Array.from({ length: n + 2 }, () => new Array(n + 2).fill(false));
      const st = [[0, 0]]; seen[0][0] = true;
      while (st.length) {
        const [x, y] = st.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx > n + 1 || ny > n + 1 || seen[ny][nx] || get(nx - 1, ny - 1)) continue;
          seen[ny][nx] = true; st.push([nx, ny]);
        }
      }
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!inn[y][x] && !seen[y + 1][x + 1]) return false;
      return true;
    };
    const sx = Math.floor(n / 2), sy = Math.floor(n / 2);
    inn[sy][sx] = true;
    let cnt = 1;
    const target = Math.round(n * n * frac);
    for (let tries = 0; tries < 6000 && cnt < target; tries++) {
      const x = Math.floor(r() * n), y = Math.floor(r() * n);
      if (inn[y][x] || !(get(x - 1, y) || get(x + 1, y) || get(x, y - 1) || get(x, y + 1))) continue;
      inn[y][x] = true;
      if (ok()) cnt++; else inn[y][x] = false;
    }
    if (cnt < target) continue;
    // edges: h[y][x] is the top edge of square (x, y) (y up to n); v[y][x] the left edge (x up to n)
    const edges = [];
    for (let y = 0; y <= n; y++) for (let x = 0; x < n; x++) if (get(x, y - 1) !== get(x, y)) edges.push({ a: [x, y], b: [x + 1, y] });
    for (let y = 0; y < n; y++) for (let x = 0; x <= n; x++) if (get(x - 1, y) !== get(x, y)) edges.push({ a: [x, y], b: [x, y + 1] });
    // trace the loop's order from its first edge
    const key = (p) => p[0] + "," + p[1];
    const byV = new Map();
    edges.forEach((e, i) => { for (const p of [e.a, e.b]) { const k = key(p); byV.set(k, [...(byV.get(k) || []), i]); } });
    const order = [edges[0].a];
    let cur = edges[0].b, used = new Set([0]);
    order.push(cur);
    while (used.size < edges.length) {
      const nxt = byV.get(key(cur)).find((i) => !used.has(i));
      if (nxt == null) break;
      used.add(nxt);
      const e = edges[nxt];
      cur = key(e.a) === key(cur) ? e.b : e.a;
      order.push(cur);
    }
    const clue = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => [get(x, y - 1), get(x, y + 1), get(x - 1, y), get(x + 1, y)].filter((v) => v !== get(x, y)).length));
    const shown = Array.from({ length: n }, () => Array.from({ length: n }, () => r() < show));
    return { inn, order, clue, shown };
  }
  throw new Error("no loop");
}

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const n = L.n;
  const { order, clue, shown } = deal(n, L.seed, L.frac, L.show);
  const rim = 12;
  const win = state === "win", loss = state === "loss";
  // the finishes keep room above the board for their banner
  const room = hgt - (win || loss ? 64 : 0);
  const c = Math.floor(clamp((w - 4 - 2 * rim) / n, 34, 160));
  const ch = Math.floor(clamp((room - 4 - 2 * rim) / n, c, c * 1.3));
  const bw = n * c + 2 * rim, bh = n * ch + 2 * rim;
  const P = (p) => [rim + p[0] * c, rim + p[1] * ch];
  const E = order.length - 1;

  // which loop edges are drawn: a run of the loop mid-solve, all of it on a win, all but a gap on a loss
  let drawn;
  if (win) drawn = [[0, E]];
  else if (loss) { const g0 = Math.floor(E * 0.55); drawn = [[0, g0], [g0 + 3, E - 1]]; }
  else drawn = [[0, Math.round(E * ({ easy: 0.55, normal: 0.5, hard: 0.45, expert: 0.4 }[level]))]];
  const segs = [];
  for (const [a, b] of drawn) for (let i = a; i < b; i++) segs.push([order[i], order[i + 1]]);
  // one wrong edge on Normal, to show a number gone red
  const wrong = [];
  const counts = Array.from({ length: n }, () => new Array(n).fill(0));
  const addCount = (p, q) => {
    if (p[1] === q[1]) { const x = Math.min(p[0], q[0]); if (p[1] > 0) counts[p[1] - 1][x]++; if (p[1] < n) counts[p[1]][x]++; }
    else { const y = Math.min(p[1], q[1]); if (p[0] > 0) counts[y][p[0] - 1]++; if (p[0] < n) counts[y][p[0]]++; }
  };
  segs.forEach(([p, q]) => addCount(p, q));
  if (level === "normal" && !win && !loss) {
    // find a shown clue already met with a free side, and draw one edge too many there
    outer: for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (!shown[y][x] || counts[y][x] !== clue[y][x] || clue[y][x] === 0 || clue[y][x] > 2) continue;
      const sides = [[[x, y], [x + 1, y]], [[x, y + 1], [x + 1, y + 1]], [[x, y], [x, y + 1]], [[x + 1, y], [x + 1, y + 1]]];
      for (const [p, q] of sides) {
        const k = (a, b) => a + "|" + b;
        const has = segs.some(([a, b]) => (k(a, b) === k(p, q)) || k(b, a) === k(p, q));
        if (!has) { wrong.push([p, q]); addCount(p, q); break outer; }
      }
    }
  }

  const g = svgBoard(bw, bh,
    s("defs", {},
      s("linearGradient", { id: "panel", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#0d1428" }), s("stop", { offset: "1", "stop-color": "#060913" })),
      s("radialGradient", { id: "stud", cx: "35%", cy: "30%", r: "70%" }, s("stop", { offset: "0", "stop-color": "#e8eef8" }), s("stop", { offset: "1", "stop-color": "#59627a" })),
    ),
    s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 14, fill: "#1a2136" }),
    s("rect", { x: 3, y: 3, width: bw - 6, height: bh - 6, rx: 12, fill: "url(#panel)" }),
    s("rect", { x: 3.5, y: 3.5, width: bw - 7, height: bh - 7, rx: 12, fill: "none", stroke: "rgb(255 255 255 / 0.06)" }),
  );
  // faint guide lines between the studs
  for (let i = 0; i <= n; i++) {
    g.append(s("line", { x1: rim + i * c, y1: rim, x2: rim + i * c, y2: rim + n * ch, stroke: "rgb(120 150 220 / 0.08)", "stroke-width": 1 }));
    g.append(s("line", { x1: rim, y1: rim + i * ch, x2: rim + n * c, y2: rim + i * ch, stroke: "rgb(120 150 220 / 0.08)", "stroke-width": 1 }));
  }
  // the numbers
  const fs = Math.max(16, Math.min(c * 0.48, 28));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!shown[y][x]) continue;
    const v = clue[y][x], got = counts[y][x];
    const over = got > v, met = got === v;
    let col = "#dfe7fb";
    if (win) col = "var(--jz-gold)";
    else if (over) col = "var(--jz-loss)";
    else if (loss && !met) col = "var(--jz-loss)";
    else if (met && (v > 0 || got > 0)) col = "var(--jz-gold)";
    g.append(s("text", { x: rim + (x + 0.5) * c, y: rim + (y + 0.5) * ch + fs * 0.36, "font-size": fs, "font-weight": 800, "text-anchor": "middle", fill: col }, v));
    if (over) g.append(s("circle", { cx: rim + (x + 0.5) * c, cy: rim + (y + 0.5) * ch, r: c * 0.3, fill: "none", stroke: "var(--jz-loss)", "stroke-width": 2 }));
  }
  // ✕ marks on a few sides the player ruled out
  if (!win) {
    const r = rng(L.seed + 5);
    const onLoop = new Set(); for (let i = 0; i < E; i++) onLoop.add([order[i], order[i + 1]].map((p) => p.join(",")).sort().join("|"));
    for (let k = 0; k < n * 1.3; k++) {
      const horiz = r() < 0.5, x = Math.floor(r() * (horiz ? n : n + 1)), y = Math.floor(r() * (horiz ? n + 1 : n));
      const p = [x, y], q = horiz ? [x + 1, y] : [x, y + 1];
      if (onLoop.has([p, q].map((v) => v.join(",")).sort().join("|"))) continue;
      const [ax, ay] = P(p), [bx, by] = P(q), mx = (ax + bx) / 2, my = (ay + by) / 2, a = c * 0.07;
      g.append(s("path", { d: `M${mx - a} ${my - a}l${2 * a} ${2 * a}m0 ${-2 * a}l${-2 * a} ${2 * a}`, stroke: "#6c7898", "stroke-width": 1.8, "stroke-linecap": "round" }));
    }
  }
  // the wire: a wide soft-edged sleeve, the neon tube and a white-hot core (all crisp strokes, no blur)
  const wire = (pts, col, alpha = 1) => {
    const d = pts.map((p, i) => (i ? "L" : "M") + P(p).join(" ")).join("");
    return s("g", { opacity: alpha },
      s("path", { d, fill: "none", stroke: col, "stroke-opacity": 0.22, "stroke-width": c * 0.24, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      s("path", { d, fill: "none", stroke: col, "stroke-width": c * 0.11, "stroke-linecap": "round", "stroke-linejoin": "round" }),
      s("path", { d, fill: "none", stroke: "#f2fffc", "stroke-width": Math.max(1.6, c * 0.035), "stroke-linecap": "round", "stroke-linejoin": "round" }),
    );
  };
  for (const [a, b] of drawn) g.append(wire(order.slice(a, b + 1), win && t > 1.3 ? "var(--jz-gold)" : NEON));
  wrong.forEach(([p, q]) => g.append(wire([p, q], "var(--jz-loss)")));

  // win: a pulse of current runs once round the loop, then the loop holds lit in gold
  if (win && t <= 1.3) {
    const d = order.map((p, i) => (i ? "L" : "M") + P(p).join(" ")).join("") + "Z";
    const Ltot = E * (c + ch) / 2 * 1.05, pos = span(t, 0, 1.2) * Ltot, seg = c * 1.6;
    g.append(s("path", { d, fill: "none", stroke: "var(--jz-gold)", "stroke-width": c * 0.11, "stroke-linecap": "round", "stroke-dasharray": `${pos} ${Ltot}` }));
    g.append(s("path", { d, fill: "none", stroke: "#ffffff", "stroke-width": c * 0.16, "stroke-linecap": "round", "stroke-dasharray": `${seg} ${Ltot}`, "stroke-dashoffset": -(pos - seg) }));
  }
  // studs over the wire
  for (let y = 0; y <= n; y++) for (let x = 0; x <= n; x++) g.append(s("circle", { cx: rim + x * c, cy: rim + y * ch, r: Math.max(2.4, c * 0.055), fill: "url(#stud)" }));

  // loss: the two broken ends spark red
  if (loss) {
    const ends = [order[drawn[0][1]], order[drawn[1][0]]];
    const k = 0.6 + 0.4 * Math.abs(Math.sin(t * 9));
    for (const e of ends) {
      const [cx, cy] = P(e);
      const sp = s("g", { opacity: t < 0.1 ? 0 : k });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.3, r1 = c * 0.12, r2 = c * (i % 2 ? 0.26 : 0.36);
        sp.append(s("line", { x1: cx + Math.cos(a) * r1, y1: cy + Math.sin(a) * r1, x2: cx + Math.cos(a) * r2, y2: cy + Math.sin(a) * r2, stroke: i % 2 ? "#ffd0d6" : "var(--jz-loss)", "stroke-width": 2.2, "stroke-linecap": "round" }));
      }
      sp.append(s("circle", { cx, cy, r: c * 0.1, fill: "var(--jz-loss)", stroke: "#fff", "stroke-width": 1.5 }));
      g.append(sp);
    }
  }

  let met = 0, total = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (shown[y][x] && clue[y][x] > 0) { total++; if (counts[y][x] === clue[y][x]) met++; }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px", marginTop: (win || loss ? 64 : 0) + "px" } }, g);
  if (win && t >= 1.4) wrap.append(h("div", { class: "banner", style: { top: "-32px", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.4, 1.7) } }, "Loop closed", h("small", {}, "every number met")));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "-32px", background: "rgb(20 8 14 / 0.94)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, "the loop is still open")));
  return { el: wrap, met, total };
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  let info = { met: 0, total: 0 };
  return {
    name: "Loopline",
    level,
    goal: "Draw one loop round the numbers",
    timer: state === "loss" ? 0 : state === "win" ? 0.4 : 0.63,
    board: (w, hh) => { const b = board(state, t, w, hh); info = b; return b.el; },
    dock: () => state === "win" ? result(true, "Solved", "44 s left", "+188")
      : state === "loss" ? result(false, "Out of time", "Open ends spark red", "+58")
      : undoReset([h("div", { class: "btn quiet", "data-counter": "" })]),
    after: () => { const el = document.querySelector("[data-counter]"); if (el) el.textContent = `Met ${info.met} / ${info.total}`; },
  };
});
