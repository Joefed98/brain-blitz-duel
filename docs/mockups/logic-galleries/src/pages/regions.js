// title: Regions (mockup)
// Regions (fillomino), option A, a new stamp: the deal gives every region size in the solution as a starting number
// at least once. Lit tiles tinted by number; a region of the right size is edged in gold. Easy 6 × 6, Normal 7 × 7,
// Hard 8 × 8, Expert 8 × 8 with 12 numbers (instructions.ts). Boards are drawn from a seeded split (uniqueness not
// checked: mockup boards).
const LV = {
  easy: { n: 6, seed: 2, maxK: 5, givens: 16, solved: 0.45 },
  normal: { n: 7, seed: 6, maxK: 6, givens: 17, solved: 0.4 },
  hard: { n: 8, seed: 10, maxK: 6, givens: 20, solved: 0.35 },
  expert: { n: 8, seed: 14, maxK: 7, givens: 12, solved: 0.3 },
};
// today's colour per number, as lit tints
const TINT = { 1: "#9cc3ff", 2: "#ffd970", 3: "#9fe39a", 4: "#f5a3bb", 5: "#c6adff", 6: "#ffbe85", 7: "#86e3dc" };
const INK = { 1: "#1f4fa0", 2: "#8a6200", 3: "#1d7a2a", 4: "#a3264f", 5: "#5a35b0", 6: "#a8520e", 7: "#0f7a72" };

function deal(n, seed, maxK, nGivens) {
  const W = [0, 1, 3, 4, 4, 3, 2, 1];
  for (let attempt = 0; attempt < 30000; attempt++) {
    const r = rng(seed * 7919 + attempt);
    const id = Array.from({ length: n }, () => new Array(n).fill(-1));
    const regs = [];
    const cells = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) cells.push([x, y]);
    for (let i = cells.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j], cells[i]]; }
    for (const [x0, y0] of cells) {
      if (id[y0][x0] !== -1) continue;
      let tot = 0; for (let k = 1; k <= maxK; k++) tot += W[k];
      let pick = r() * tot, k = 1;
      for (; k < maxK; k++) { pick -= W[k]; if (pick < 0) break; }
      const mem = [[x0, y0]]; id[y0][x0] = regs.length;
      while (mem.length < k) {
        const cand = [];
        for (const [x, y] of mem) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < n && ny < n && id[ny][nx] === -1) cand.push([nx, ny]);
        }
        if (!cand.length) break;
        const [cx, cy] = cand[Math.floor(r() * cand.length)];
        id[cy][cx] = regs.length; mem.push([cx, cy]);
      }
      regs.push({ cells: mem, size: mem.length });
    }
    let bad = false;
    for (let y = 0; y < n && !bad; y++) for (let x = 0; x < n && !bad; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < n && ny < n && id[y][x] !== id[ny][nx] && regs[id[y][x]].size === regs[id[ny][nx]].size) bad = true;
    }
    if (bad) continue;
    // option A: one given in a region of every size first, then the rest at random
    const giv = Array.from({ length: n }, () => new Array(n).fill(false));
    const sizes = [...new Set(regs.map((q) => q.size))].sort((a, b) => a - b);
    for (const sz of sizes) {
      const opts = regs.filter((q) => q.size === sz);
      const q = opts[Math.floor(r() * opts.length)];
      const [x, y] = q.cells[Math.floor(r() * q.cells.length)];
      giv[y][x] = true;
    }
    let count = sizes.length;
    for (let tries = 0; tries < 2000 && count < nGivens; tries++) {
      const x = Math.floor(r() * n), y = Math.floor(r() * n);
      const q = regs[id[y][x]];
      if (giv[y][x] || q.cells.filter(([a, b]) => giv[b][a]).length >= Math.ceil(q.size / 2)) continue;
      giv[y][x] = true; count++;
    }
    return { id, regs, giv, sizes };
  }
  throw new Error("no split");
}

function tick(x, y, sz, col) {
  return s("svg", { width: sz, height: sz, viewBox: "0 0 12 12" }, s("path", { d: "M2.5 6.4 5 8.8 9.6 3.4", fill: "none", stroke: col, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" }));
}

function build(state) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const d = deal(L.n, L.seed, L.maxK, L.givens);
  const { id, regs, giv } = d;
  const n = L.n;
  const win = state === "win", loss = state === "loss";
  // the board's numbers: given, written by the player, or empty; `bad` marks the loss's oversize group
  const val = Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => (giv[y][x] ? regs[id[y][x]].size : 0)));
  const mine = Array.from({ length: n }, () => new Array(n).fill(false));
  const bad = Array.from({ length: n }, () => new Array(n).fill(false));
  const r = rng(L.seed + 3);
  const open = regs.map((q, i) => i).filter((i) => regs[i].cells.some(([x, y]) => !giv[y][x]));
  let partial = -1;
  if (win) for (const q of regs) for (const [x, y] of q.cells) { if (!giv[y][x]) { val[y][x] = q.size; mine[y][x] = true; } }
  else {
    const share = loss ? 0.55 : L.solved;
    const done = open.filter(() => r() < share);
    for (const i of done) for (const [x, y] of regs[i].cells) if (!giv[y][x]) { val[y][x] = regs[i].size; mine[y][x] = true; }
    // one region half written (the one being filled now)
    partial = open.find((i) => !done.includes(i) && regs[i].size >= 3);
    if (partial != null && partial >= 0 && !loss) {
      const q = regs[partial];
      let k = 0;
      for (const [x, y] of q.cells) if (!giv[y][x] && k < Math.floor(q.size / 2)) { val[y][x] = q.size; mine[y][x] = true; k++; }
    }
    if (loss) {
      // a group written one square too big: a region of k plus one square of a neighbour still empty
      for (const i of done) {
        const q = regs[i];
        const nb = q.cells.flatMap(([x, y]) => [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]).find(([x, y]) => x >= 0 && y >= 0 && x < n && y < n && val[y][x] === 0);
        if (!nb) continue;
        val[nb[1]][nb[0]] = q.size; mine[nb[1]][nb[0]] = true;
        for (const [x, y] of q.cells) bad[y][x] = true;
        bad[nb[1]][nb[0]] = true;
        break;
      }
    }
  }
  return { level, L, n, d, val, mine, bad, partial };
}

function board(B, state, t, w, hgt) {
  const { n, d, val, mine, bad } = B;
  const { id, regs, giv } = d;
  const win = state === "win", loss = state === "loss";
  const rim = 8;
  const c = cellFor(n, n, w, hgt, { pad: 6, max: { 6: 50, 7: 47, 8: 45 }[n], min: 34, extraW: 2 * rim, extraH: 2 * rim });
  const bw = n * c + 2 * rim;
  const g = svgBoard(bw, bw,
    s("defs", {},
      s("linearGradient", { id: "tray", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#2b3a63" }), s("stop", { offset: "1", "stop-color": "#151f3b" })),
      s("linearGradient", { id: "sheen", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": 0.5 }), s("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": 0 })),
    ),
    s("rect", { x: 0, y: 0, width: bw, height: bw, rx: 14, fill: "url(#tray)" }),
    s("rect", { x: 0.5, y: 0.5, width: bw - 1, height: bw - 1, rx: 14, fill: "none", stroke: "rgb(255 255 255 / 0.12)" }),
  );
  // the right-size groups (gold edge): every written group whose size matches its number
  const grp = Array.from({ length: n }, () => new Array(n).fill(-1));
  const groups = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!val[y][x] || grp[y][x] !== -1) continue;
    const v = val[y][x], st = [[x, y]], mem = [];
    grp[y][x] = groups.length;
    while (st.length) {
      const [a, b] = st.pop(); mem.push([a, b]);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = a + dx, ny = b + dy;
        if (nx >= 0 && ny >= 0 && nx < n && ny < n && grp[ny][nx] === -1 && val[ny][nx] === v) { grp[ny][nx] = groups.length; st.push([nx, ny]); }
      }
    }
    groups.push({ v, mem, right: mem.length === v, over: mem.length > v });
  }
  const fs = Math.max(15, Math.min(c * 0.5, 28));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = val[y][x];
    const X = rim + x * c, Y = rim + y * c, gp = 2;
    const bright = win ? span(t, 0.1 + (y / n) * 0.8, 0.4 + (y / n) * 0.8) : 0;
    // the tile: a ledge under it, the face, a light across the top
    const face = bad[y][x] ? "#ffb3bf" : v ? TINT[v] : "#e7e1d2";
    g.append(s("rect", { x: X + gp, y: Y + gp + 2, width: c - 2 * gp, height: c - 2 * gp, rx: 6, fill: "rgb(0 0 0 / 0.45)" }));
    g.append(s("rect", { x: X + gp, y: Y + gp, width: c - 2 * gp, height: c - 2 * gp, rx: 6, fill: face, opacity: v ? 1 : 0.82 }));
    if (bright > 0) g.append(s("rect", { x: X + gp, y: Y + gp, width: c - 2 * gp, height: c - 2 * gp, rx: 6, fill: "#fff6d6", opacity: 0.35 * bright }));
    g.append(s("rect", { x: X + gp + 1, y: Y + gp + 1, width: c - 2 * gp - 2, height: (c - 2 * gp) * 0.42, rx: 5, fill: "url(#sheen)" }));
    if (v) g.append(s("text", { x: X + c / 2, y: Y + c / 2 + fs * 0.36, "font-size": fs, "font-weight": giv[y][x] ? 900 : 700, "text-anchor": "middle", fill: bad[y][x] ? "#b0122e" : giv[y][x] ? "#14182a" : INK[v] }, v));
    // a loss shows the answer faintly in squares left empty
    else if (loss && t > 0.4) g.append(s("text", { x: X + c / 2, y: Y + c / 2 + fs * 0.36, "font-size": fs, "font-weight": 700, "text-anchor": "middle", fill: INK[regs[id[y][x]].size], opacity: 0.35 * span(t, 0.4, 0.8) }, regs[id[y][x]].size));
    if (giv[y][x]) g.append(s("rect", { x: X + gp + 2.5, y: Y + gp + 2.5, width: c - 2 * gp - 5, height: c - 2 * gp - 5, rx: 4, fill: "none", stroke: "rgb(20 24 42 / 0.35)", "stroke-width": 1.2 }));
  }
  // edges of groups: gold round right-size ones (all of them on a win, in a sweep), red round an oversize one
  const edgeLines = (mem, col, wdt, op = 1) => {
    const set = new Set(mem.map(([a, b]) => a + "," + b));
    const out = s("g", { opacity: op });
    for (const [a, b] of mem) {
      const X = rim + a * c, Y = rim + b * c;
      if (!set.has(a + "," + (b - 1))) out.append(s("line", { x1: X, y1: Y, x2: X + c, y2: Y }));
      if (!set.has(a + "," + (b + 1))) out.append(s("line", { x1: X, y1: Y + c, x2: X + c, y2: Y + c }));
      if (!set.has(a - 1 + "," + b)) out.append(s("line", { x1: X, y1: Y, x2: X, y2: Y + c }));
      if (!set.has(a + 1 + "," + b)) out.append(s("line", { x1: X + c, y1: Y, x2: X + c, y2: Y + c }));
    }
    for (const l of out.children) { l.setAttribute("stroke", col); l.setAttribute("stroke-width", wdt); l.setAttribute("stroke-linecap", "round"); }
    return out;
  };
  groups.forEach((G) => {
    if (G.over && loss) g.append(edgeLines(G.mem, "var(--jz-loss)", 3.5, span(t, 0.1, 0.4)));
    else if (G.right) {
      const row = Math.min(...G.mem.map(([, b]) => b));
      g.append(edgeLines(G.mem, "#e2b54a", win ? 3.5 : 2.6, win ? span(t, 0.1 + (row / n) * 0.8, 0.4 + (row / n) * 0.8) || 0.0001 : 1));
    }
  });
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bw + "px" } }, g);
  if (win && t >= 1.3) wrap.append(h("div", { class: "banner", style: { top: "0px", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.3, 1.6) } }, "Every region set", h("small", {}, `${regs.length} regions, gold seams`)));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "0px", background: "rgb(20 8 14 / 0.94)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, "answers shown faintly")));
  return wrap;
}

page((state, t) => {
  const B = build(state);
  const sizes = B.d.sizes;
  const sel = B.partial >= 0 && B.partial != null ? B.d.regs[B.partial].size : sizes[Math.min(2, sizes.length - 1)];
  // info row: the new stamp's promise, each size with a tick for "given at least once"
  const info = [
    h("span", { class: "chip new" }, "New: every size given"),
    h("span", { class: "chip", style: { gap: "3px", padding: "0 7px" } },
      ...sizes.map((k) => h("span", { style: { width: "19px", height: "19px", borderRadius: "5px", background: TINT[k], color: "#14182a", fontWeight: 800, fontSize: "13px", display: "grid", placeItems: "center" } }, String(k))),
      tick(0, 0, 14, "var(--jz-win)")),
  ];
  const pad = () => h("div", { class: "row" },
    ...sizes.map((k) => h("div", { class: "btn sm" + (k === sel && !["win", "loss"].includes(state) ? " on" : ""), style: { borderBottom: `4px solid ${TINT[k]}` } }, String(k))),
    h("div", { class: "btn sm" }, s("svg", { width: 24, height: 20, viewBox: "0 0 24 20" }, s("path", { d: "M8 3h13v14H8l-6-7z", fill: "none", stroke: "currentColor", "stroke-width": 2, "stroke-linejoin": "round" }), s("path", { d: "M11 7l6 6m0-6-6 6", stroke: "currentColor", "stroke-width": 2, "stroke-linecap": "round" }))),
  );
  return {
    name: "Regions",
    level: B.level,
    goal: "Fill regions: a region of N squares holds N",
    timer: state === "loss" ? 0 : state === "win" ? 0.36 : 0.6,
    info,
    board: (w, hh) => board(B, state, t, w, hh),
    dock: () => state === "win" ? [result(true, "Every region set", "Sizes all right, 39 s left", "+182")]
      : state === "loss" ? [result(false, "Out of time", "One region one square too big", "+71")]
      : [pad(), undoReset()],
  };
});
