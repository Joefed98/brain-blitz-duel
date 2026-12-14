// title: Tents and Trees (mockup)
// Tents and Trees as a campsite: mown grass in stripes, pines, canvas tents with guy lines and wooden signposts for
// the counts (gold when the row or column has all its tents, "?" where a count is hidden). The "no tent here" mark is
// a mown patch with a tuft. 8 wide; Easy 8 × 6, Normal 8 × 9, Hard 8 × 11 with half the counts hidden, Expert 8 × 12.
const COLS = 8;
const LV = { easy: { rows: 6, pairs: 8, hidden: 0, seed: 3, placed: 0.5 }, normal: { rows: 9, pairs: 12, hidden: 0, seed: 6, placed: 0.45 }, hard: { rows: 11, pairs: 16, hidden: 0.5, seed: 12, placed: 0.4 }, expert: { rows: 12, pairs: 18, hidden: 0.5, seed: 18, placed: 0.35 } };

function deal(L) {
  const r = rng(L.seed);
  const rows = L.rows;
  const at = Array.from({ length: rows }, () => new Array(COLS).fill(0)); // 1 tent, 2 tree
  const pairs = [];
  for (let attempt = 0; attempt < 4000 && pairs.length < L.pairs; attempt++) {
    const x = Math.floor(r() * COLS), y = Math.floor(r() * rows);
    if (at[y][x]) continue;
    let near = false;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && xx >= 0 && yy < rows && xx < COLS && at[yy][xx] === 1) near = true; }
    if (near) continue;
    const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).filter(([xx, yy]) => xx >= 0 && yy >= 0 && xx < COLS && yy < rows && !at[yy][xx]);
    if (!opts.length) continue;
    const [tx, ty] = opts[Math.floor(r() * opts.length)];
    at[y][x] = 1; at[ty][tx] = 2;
    pairs.push({ tent: [x, y], tree: [tx, ty] });
  }
  const rowN = at.map((row) => row.filter((v) => v === 1).length);
  const colN = [...Array(COLS)].map((_, x) => at.filter((row) => row[x] === 1).length);
  const hideR = rowN.map(() => r() < L.hidden), hideC = colN.map(() => r() < L.hidden);
  return { at, pairs, rowN, colN, hideR, hideC, rows };
}

function pine(px, py, c) {
  const cx = px + c / 2;
  return s("g", {},
    s("ellipse", { cx: cx + c * 0.06, cy: py + c * 0.86, rx: c * 0.3, ry: c * 0.08, fill: "rgb(0 0 0 / 0.25)" }),
    s("rect", { x: cx - c * 0.05, y: py + c * 0.68, width: c * 0.1, height: c * 0.18, fill: "#6b3f1d" }),
    s("path", { d: `M${cx} ${py + c * 0.36}L${cx + c * 0.34} ${py + c * 0.74}H${cx - c * 0.34}Z`, fill: "#1f5a2e" }),
    s("path", { d: `M${cx} ${py + c * 0.22}L${cx + c * 0.27} ${py + c * 0.54}H${cx - c * 0.27}Z`, fill: "#25693a" }),
    s("path", { d: `M${cx} ${py + c * 0.08}L${cx + c * 0.19} ${py + c * 0.36}H${cx - c * 0.19}Z`, fill: "#2f7d45" }),
    s("path", { d: `M${cx} ${py + c * 0.08}L${cx - c * 0.19} ${py + c * 0.36}H${cx}Z M${cx} ${py + c * 0.22}L${cx - c * 0.27} ${py + c * 0.54}H${cx}Z M${cx} ${py + c * 0.36}L${cx - c * 0.34} ${py + c * 0.74}H${cx}Z`, fill: "#4aa463", opacity: 0.55 }),
  );
}
function tent(px, py, c, { bad = false, ghost = false, lantern = 0 } = {}) {
  const l = px + c * 0.14, rgt = px + c * 0.86, top = py + c * 0.2, base = py + c * 0.8, mid = px + c / 2;
  if (ghost) return s("path", { d: `M${l} ${base}L${mid} ${top}L${rgt} ${base}Z`, fill: "rgb(255 90 110 / 0.12)", stroke: "var(--jz-loss)", "stroke-width": 2, "stroke-dasharray": "5 4", "stroke-linejoin": "round" });
  const g = s("g", {},
    // guy lines to pegs
    s("path", { d: `M${mid} ${top}L${px + c * 0.04} ${base + c * 0.06}M${mid} ${top}L${px + c * 0.96} ${base + c * 0.06}`, stroke: "#f3ead2", "stroke-width": 1, opacity: 0.8 }),
    s("ellipse", { cx: mid, cy: base + 1, rx: c * 0.4, ry: c * 0.07, fill: "rgb(0 0 0 / 0.25)" }),
    s("path", { d: `M${l} ${base}L${mid} ${top}L${rgt} ${base}Z`, fill: "#e59a2f" }),
    s("path", { d: `M${l} ${base}L${mid} ${top}L${mid} ${base}Z`, fill: "#f6c063" }),
    s("path", { d: `M${mid - c * 0.12} ${base}L${mid} ${py + c * 0.46}L${mid + c * 0.12} ${base}Z`, fill: lantern ? "#ffd45c" : "#5a3410" }),
    s("path", { d: `M${mid} ${top - c * 0.06}V${top + 1}`, stroke: "#6b3f1d", "stroke-width": 2 }),
  );
  if (lantern) g.prepend(
    s("circle", { cx: mid, cy: py + c * 0.66, r: c * 0.5 * lantern, fill: "#ffd45c", opacity: 0.22 }),
    s("circle", { cx: mid, cy: py + c * 0.66, r: c * 0.5 * lantern, fill: "none", stroke: "#ffd45c", "stroke-width": 1.5, opacity: 0.7 }),
  );
  if (bad) g.append(s("circle", { cx: mid, cy: py + c / 2, r: c * 0.46, fill: "none", stroke: "var(--jz-loss)", "stroke-width": 3 }));
  return g;
}
// the "no tent" mark: a mown patch with a tuft
function grass(px, py, c) {
  const cx = px + c / 2, cy = py + c / 2;
  return s("g", {},
    s("ellipse", { cx, cy: cy + c * 0.1, rx: c * 0.3, ry: c * 0.18, fill: "#a6e07a", opacity: 0.55 }),
    s("path", { d: `M${cx - c * 0.12} ${cy + c * 0.16}Q${cx - c * 0.14} ${cy - c * 0.02} ${cx - c * 0.2} ${cy - c * 0.12}M${cx} ${cy + c * 0.16}Q${cx} ${cy - c * 0.06} ${cx + c * 0.02} ${cy - c * 0.2}M${cx + c * 0.12} ${cy + c * 0.16}Q${cx + c * 0.14} ${cy} ${cx + c * 0.21} ${cy - c * 0.1}`, stroke: "#245e1a", "stroke-width": Math.max(2, c * 0.06), "stroke-linecap": "round", fill: "none" }),
  );
}
function sign(cx, cy, c, text, met, hidden) {
  const w = c * 0.66, hh = c * 0.5;
  const fs = Math.min(18, c * 0.42);
  return s("g", {},
    s("rect", { x: cx - 2, y: cy, width: 4, height: hh * 0.75, fill: "#4a2c12" }),
    s("rect", { x: cx - w / 2, y: cy - hh / 2, width: w, height: hh, rx: 4, fill: met ? "#f5d46e" : "#6a3f1c", stroke: met ? "#fff0b8" : "#3a200b", "stroke-width": 1.5 }),
    s("path", { d: `M${cx - w / 2 + 3} ${cy - hh / 2 + 3}h${w - 6}`, stroke: met ? "#fffbe6" : "#93613a", "stroke-width": 1.5, "stroke-linecap": "round" }),
    s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 800, "text-anchor": "middle", fill: met ? "#2a1d05" : hidden ? "#f3d9a8" : "#fff6e2" }, text),
  );
}

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const D = deal(L);
  const { at, pairs, rowN, colN, hideR, hideC, rows } = D;
  const win = state === "win", loss = state === "loss";
  const signW = 0.82;
  const c = cellFor(COLS + signW, rows + signW, w, hgt, { pad: 8, min: 30, max: 50 });
  const ox = Math.round(c * signW) + 2, oy = Math.round(c * signW) + 2;
  const bw = ox + COLS * c + 8, bh = oy + rows * c + 8;
  const r = rng(L.seed + 50);
  // the player's camp so far: tents in reading order, grass marks on some empty squares
  const order = pairs.map((p, i) => i).sort((a, b) => pairs[a].tent[1] - pairs[b].tent[1] || pairs[a].tent[0] - pairs[b].tent[0]);
  const nPlaced = win ? pairs.length : loss ? Math.round(pairs.length * 0.65) : Math.round(pairs.length * L.placed);
  const placed = new Set(order.slice(0, nPlaced));
  const mine = Array.from({ length: rows }, () => new Array(COLS).fill(0)); // 1 tent, 3 grass
  placed.forEach((i) => { const [x, y] = pairs[i].tent; mine[y][x] = 1; });
  let wrongAt = null;
  if (loss) {
    // a tent with no tree beside it
    for (let y = rows - 1; y >= 0 && !wrongAt; y--) for (let x = 0; x < COLS && !wrongAt; x++) {
      if (at[y][x] || mine[y][x]) continue;
      const tree = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at[y + dy]?.[x + dx] === 2);
      if (!tree) { wrongAt = [x, y]; mine[y][x] = 1; }
    }
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) if (!at[y][x] && !mine[y][x] && r() < (win ? 0 : 0.28)) mine[y][x] = 3;

  const defs = s("defs", {}, s("linearGradient", { id: "dusk", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#0c1640" }), s("stop", { offset: 1, "stop-color": "#2a1840" })));
  const svg = svgBoard(bw, bh, defs);
  // the field: a dark earth border, then mown stripes
  svg.append(s("rect", { x: ox - 4, y: oy - 4, width: COLS * c + 8, height: rows * c + 8, rx: 8, fill: "#2c4a1c" }));
  for (let y = 0; y < rows; y++) svg.append(s("rect", { x: ox, y: oy + y * c, width: COLS * c, height: c, fill: y % 2 ? "#4f9a3a" : "#5cab46" }));
  for (let x = 0; x <= COLS; x++) svg.append(s("path", { d: `M${ox + x * c} ${oy}v${rows * c}`, stroke: "rgb(20 60 15 / 0.35)", "stroke-width": 1 }));
  for (let y = 0; y <= rows; y++) svg.append(s("path", { d: `M${ox} ${oy + y * c}h${COLS * c}`, stroke: "rgb(20 60 15 / 0.35)", "stroke-width": 1 }));
  // signposts
  const rowHave = mine.map((row) => row.filter((v) => v === 1).length);
  const colHave = [...Array(COLS)].map((_, x) => mine.filter((row) => row[x] === 1).length);
  rowN.forEach((n, y) => svg.append(sign(ox - c * signW / 2 - 2, oy + (y + 0.5) * c - c * 0.06, c, hideR[y] && !win ? "?" : n, rowHave[y] === n && (!hideR[y] || win), hideR[y])));
  colN.forEach((n, x) => svg.append(sign(ox + (x + 0.5) * c, oy - c * signW / 2 - c * 0.1, c, hideC[x] && !win ? "?" : n, colHave[x] === n && (!hideC[x] || win), hideC[x])));
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
    const px = ox + x * c, py = oy + y * c;
    if (at[y][x] === 2) svg.append(pine(px, py, c));
    else if (mine[y][x] === 3) svg.append(grass(px, py, c));
  }
  // dusk falls on a win, then each tent's lantern lights in turn
  if (win) svg.append(s("rect", { x: ox, y: oy, width: COLS * c, height: rows * c, fill: "url(#dusk)", opacity: 0.55 * span(t, 0, 0.4) }));
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) {
    if (mine[y][x] !== 1) continue;
    const px = ox + x * c, py = oy + y * c;
    const k = order.findIndex((i) => pairs[i].tent[0] === x && pairs[i].tent[1] === y);
    const lantern = win ? span(t, 0.35 + (k / pairs.length) * 0.6, 0.5 + (k / pairs.length) * 0.6) : 0;
    svg.append(tent(px, py, c, { bad: !!wrongAt && wrongAt[0] === x && wrongAt[1] === y && t > 0.3, lantern }));
  }
  if (loss) pairs.forEach((p, i) => { if (!placed.has(i)) svg.append(s("g", { opacity: span(t, 0.2, 0.6) }, tent(ox + p.tent[0] * c, oy + p.tent[1] * c, c, { ghost: true }))); });
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, svg);
  const mid = oy + (rows * c) / 2 + "px";
  if (win && t >= 1.2) wrap.append(h("div", { class: "banner", style: { top: mid, left: ox + (COLS * c) / 2 + "px", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.2, 1.45) } }, "Camp’s full", h("small", {}, `${pairs.length} tents, every tree paired`)));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: mid, left: ox + (COLS * c) / 2 + "px", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, "Missing tents outlined, one with no tree")));
  return { el: wrap, have: rowHave.reduce((a, b) => a + b, 0), total: pairs.length };
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  let info = { have: 0, total: 0 };
  return {
    name: "Tents and Trees",
    level,
    goal: "Pitch one tent beside every tree",
    timer: state === "loss" ? 0 : state === "win" ? 0.42 : 0.65,
    board: (w, hh) => { const b = board(state, t, w, hh); info = b; return b.el; },
    dock: () => state === "win" ? result(true, "Every tree has its tent", "No two tents touching, 29 s left", "+187")
      : state === "loss" ? result(false, "Out of time", "4 tents missing, 1 with no tree", "+66")
      : undoReset([h("div", { class: "btn quiet", "data-count": "" })]),
    after: () => { const el = document.querySelector("[data-count]"); if (el) el.replaceChildren(`Tents ${info.have} / ${info.total}`); },
  };
});
