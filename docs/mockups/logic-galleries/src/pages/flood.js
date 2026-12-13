// title: Colour Flood (mockup)
// Colour Flood as liquid paint: each patch of one colour is a glossy pool with rounded outer corners, your flood is
// one connected pool from the top-left with a bright rim. Cells never drop under 34 px: the board is 10 wide at every
// level and grows taller (Easy 10 × 10, Normal 10 × 14, Hard 10 × 17, Expert 10 × 24 with stones). Where the rows
// don't fit, the board is a window that follows the flood's edge, with a rail at the side showing where you are.
const LV = {
  easy: { rows: 10, colours: 4, seed: 5, moves: 3, par: 11, spare: 8 },
  normal: { rows: 14, colours: 6, seed: 9, moves: 4, par: 15, spare: 6 },
  hard: { rows: 17, colours: 6, seed: 14, moves: 5, par: 18, spare: 4 },
  expert: { rows: 24, colours: 6, seed: 21, moves: 6, par: 22, spare: 3, stones: true },
};
const COLS = 10;
const PAINT = [
  { base: "#e8425a", hi: "#ff8a9a", lo: "#a51f37" },
  { base: "#3a7bea", hi: "#8db6ff", lo: "#1e4fae" },
  { base: "#f5cf3a", hi: "#fff0a0", lo: "#c39a12" },
  { base: "#33c27a", hi: "#8cf0b8", lo: "#17874f" },
  { base: "#9b5de5", hi: "#cfa8ff", lo: "#6731b0" },
  { base: "#f38a2b", hi: "#ffc58c", lo: "#b65810" },
];
const STONE = -1;

function deal(L) {
  const r = rng(L.seed);
  const g = Array.from({ length: L.rows }, () => new Array(COLS).fill(0));
  for (let y = 0; y < L.rows; y++) for (let x = 0; x < COLS; x++) {
    const k = r();
    // clumpy paint: often copy the left or upper neighbour
    if (x > 0 && k < 0.2) g[y][x] = g[y][x - 1];
    else if (y > 0 && k < 0.36) g[y][x] = g[y - 1][x];
    else g[y][x] = Math.floor(r() * L.colours);
  }
  if (L.stones) for (let i = 0; i < 9; i++) {
    const x = 1 + Math.floor(r() * (COLS - 2)), y = 3 + Math.floor(r() * (L.rows - 4));
    g[y][x] = STONE;
  }
  return g;
}
function region(g) {
  const rows = g.length, c0 = g[0][0];
  const inR = Array.from({ length: rows }, () => new Array(COLS).fill(false));
  const st = [[0, 0]]; inR[0][0] = true;
  while (st.length) {
    const [x, y] = st.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= rows || inR[ny][nx] || g[ny][nx] !== c0) continue;
      inR[ny][nx] = true; st.push([nx, ny]);
    }
  }
  return inR;
}
function paint(g, col) {
  const inR = region(g);
  for (let y = 0; y < g.length; y++) for (let x = 0; x < COLS; x++) if (inR[y][x]) g[y][x] = col;
}
// greedy moves: the colour that grows the pool most
function play(g, n, colours) {
  for (let i = 0; i < n; i++) {
    let best = -1, bestN = -1;
    for (let c = 0; c < colours; c++) {
      if (c === g[0][0]) continue;
      const t = g.map((r) => r.slice()); paint(t, c);
      const k = region(t).flat().filter(Boolean).length;
      if (k > bestN) { bestN = k; best = c; }
    }
    paint(g, best);
  }
  return g;
}

function stoneCell(x, y, c) {
  return s("g", {},
    s("rect", { x: x + 2, y: y + 2, width: c - 4, height: c - 4, rx: 7, fill: "#5b6170" }),
    s("path", { d: `M${x + 4} ${y + c * 0.45} Q${x + c / 2} ${y + 3} ${x + c - 4} ${y + c * 0.4}`, stroke: "#8a90a0", "stroke-width": 2, fill: "none" }),
    s("rect", { x: x + 2, y: y + c * 0.62, width: c - 4, height: c * 0.36, rx: 6, fill: "#3d424e" }),
  );
}

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : state === "win" || state === "loss" ? "normal" : "normal";
  const L = LV[level];
  const g = play(deal(L), state === "win" ? 5 : state === "loss" ? 6 : L.moves, L.colours);
  const rows = L.rows;
  const rail = 14;
  const c = Math.max(34, Math.min(40, Math.floor((w - 16 - rail) / COLS), Math.floor((hgt - 16) / rows)));
  const vis = Math.min(rows, Math.floor((hgt - 12) / c));
  const windowed = vis < rows;
  const inR = region(g);
  let maxRow = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) if (inR[y][x]) maxRow = Math.max(maxRow, y);
  // the window follows the flood's edge: the edge sits about a third down the window
  let top = windowed ? clamp(maxRow - Math.floor(vis * 0.35), 0, rows - vis) : 0;
  const final = state === "win" ? (g[0][0] + 2) % L.colours : -1;
  const waveAt = (x, y) => (x + y) / (COLS + rows);
  const wave = state === "win" ? clamp((t - 0.1) / 1.0, 0, 1.05) : 0;
  if (state === "win" && windowed) top = Math.round(lerp(top, rows - vis, wave));
  const bw = COLS * c + (windowed ? rail : 0) + 8, bh = vis * c + 8;
  const ox = 4, oy = 4;
  const colAt = (x, y) => {
    if (g[y][x] === STONE) return STONE;
    if (state === "win" && waveAt(x, y) <= wave) return final;
    return g[y][x];
  };
  const defs = s("defs", {},
    s("clipPath", { id: "win" }, s("rect", { x: ox, y: oy, width: COLS * c, height: vis * c, rx: 10 })),
    s("linearGradient", { id: "gloss", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.55 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
  );
  const svg = svgBoard(bw, bh, defs,
    s("rect", { x: 0, y: 0, width: COLS * c + 8, height: bh, rx: 13, fill: "#0b1022", stroke: "#24345e", "stroke-width": 1.5 }),
  );
  const cells = s("g", { "clip-path": "url(#win)" });
  svg.append(cells);
  // tray under the paint
  cells.append(s("rect", { x: ox, y: oy, width: COLS * c, height: vis * c, fill: "#141a2c" }));
  const same = (x, y, col) => x >= 0 && y >= 0 && x < COLS && y < rows && colAt(x, y) === col;
  const R = c * 0.42;
  for (let y = top; y < top + vis; y++) for (let x = 0; x < COLS; x++) {
    const col = colAt(x, y);
    const px = ox + x * c, py = oy + (y - top) * c;
    if (col === STONE) { cells.append(stoneCell(px, py, c)); continue; }
    const P = PAINT[col];
    const up = same(x, y - 1, col), dn = same(x, y + 1, col), lf = same(x - 1, y, col), rt = same(x + 1, y, col);
    // a corner is rounded when neither side next to it shares the paint: patches read as poured pools
    const tl = !up && !lf ? R : 0, tr = !up && !rt ? R : 0, br = !dn && !rt ? R : 0, bl = !dn && !lf ? R : 0;
    const x0 = px - (lf ? 0.6 : -0.5), y0 = py - (up ? 0.6 : -0.5), x1 = px + c + (rt ? 0.6 : -0.5), y1 = py + c + (dn ? 0.6 : -0.5);
    const d = `M${x0 + tl} ${y0} H${x1 - tr} ${tr ? `A${tr} ${tr} 0 0 1 ${x1} ${y0 + tr}` : ""} V${y1 - br} ${br ? `A${br} ${br} 0 0 1 ${x1 - br} ${y1}` : ""} H${x0 + bl} ${bl ? `A${bl} ${bl} 0 0 1 ${x0} ${y1 - bl}` : ""} V${y0 + tl} ${tl ? `A${tl} ${tl} 0 0 1 ${x0 + tl} ${y0}` : ""} Z`;
    let fill = P.base, op = 1;
    if (state === "loss" && !inR[y][x]) op = lerp(1, 0.45, span(t, 0.2, 1));
    cells.append(s("path", { d, fill, opacity: op }));
    // liquid light: a bright lip along a pool's top edge, a deep shade along its bottom
    if (!up) cells.append(s("rect", { x: px + (lf ? 0 : c * 0.22), y: py + 3, width: c - (lf ? 0 : c * 0.22) - (rt ? 0 : c * 0.22), height: c * 0.2, rx: c * 0.1, fill: P.hi, opacity: 0.75 * op }));
    if (!dn) cells.append(s("rect", { x: px + (lf ? 0 : c * 0.2), y: py + c - c * 0.16 - 1, width: c - (lf ? 0 : c * 0.2) - (rt ? 0 : c * 0.2), height: c * 0.16, rx: c * 0.08, fill: P.lo, opacity: 0.8 * op }));
    if (!up && !lf) cells.append(s("circle", { cx: px + c * 0.3, cy: py + c * 0.32, r: c * 0.07, fill: "#fff", opacity: 0.85 * op }));
  }
  // the flood: a bright rim round your pool
  const inFlood = (x, y) => (state === "win" ? colAt(x, y) === final && x >= 0 : inR[y][x]);
  const rim = [];
  for (let y = top; y < top + vis; y++) for (let x = 0; x < COLS; x++) {
    if (!(state === "win" ? colAt(x, y) === final : inR[y][x])) continue;
    const px = ox + x * c, py = oy + (y - top) * c;
    const isIn = (xx, yy) => xx >= 0 && yy >= 0 && xx < COLS && yy < rows && (state === "win" ? colAt(xx, yy) === final : inR[yy][xx]);
    if (!isIn(x, y - 1)) rim.push(`M${px} ${py}h${c}`);
    if (!isIn(x, y + 1)) rim.push(`M${px} ${py + c}h${c}`);
    if (!isIn(x - 1, y)) rim.push(`M${px} ${py}v${c}`);
    if (!isIn(x + 1, y)) rim.push(`M${px + c} ${py}v${c}`);
  }
  if (state !== "win" || wave < 1) cells.append(s("path", { d: rim.join(""), stroke: "#fff", "stroke-width": 2.5, "stroke-linecap": "round", fill: "none", opacity: 0.9 }));
  void inFlood;
  // the start: a drain-cap in the top-left corner when it's in view
  if (top === 0) cells.append(s("circle", { cx: ox + c * 0.5, cy: oy + c * 0.5, r: c * 0.16, fill: "none", stroke: "#fff", "stroke-width": 2, opacity: 0.9 }));
  // loss: the islands the paint never reached pulse red at their edges
  if (state === "loss") {
    const pulse = 0.5 + 0.5 * Math.sin(t * 9);
    const red = [];
    for (let y = top; y < top + vis; y++) for (let x = 0; x < COLS; x++) {
      if (inR[y][x] || g[y][x] === STONE) continue;
      const px = ox + x * c, py = oy + (y - top) * c;
      const out = (xx, yy) => xx < 0 || yy < 0 || xx >= COLS || yy >= rows || inR[yy][xx] || g[yy][xx] === STONE;
      if (out(x, y - 1)) red.push(`M${px} ${py}h${c}`);
      if (out(x, y + 1)) red.push(`M${px} ${py + c}h${c}`);
      if (out(x - 1, y)) red.push(`M${px} ${py}v${c}`);
      if (out(x + 1, y)) red.push(`M${px + c} ${py}v${c}`);
    }
    cells.append(s("path", { d: red.join(""), stroke: "var(--jz-loss)", "stroke-width": 3, fill: "none", opacity: span(t, 0.1, 0.5) * (0.55 + 0.45 * pulse) }));
  }
  // the window's rail
  if (windowed) {
    const rx = COLS * c + 8 + 3, rh = bh - 8;
    svg.append(
      s("rect", { x: rx, y: 4, width: 8, height: rh, rx: 4, fill: "#16203d" }),
      s("rect", { x: rx, y: 4 + (top / rows) * rh, width: 8, height: (vis / rows) * rh, rx: 4, fill: "var(--jz-text-2)" }),
    );
    // a fade at the window's lower edge says the board carries on
    if (top + vis < rows) svg.append(s("rect", { x: ox, y: oy + vis * c - 18, width: COLS * c, height: 18, fill: "url(#fadeDown)" }));
    defs.append(s("linearGradient", { id: "fadeDown", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#04060c", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#04060c", "stop-opacity": 0.75 })));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, svg);
  if (state === "win" && t >= 1.15) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.15, 1.4) } }, "Flooded", h("small", {}, "One colour, 2 moves under par")));
  if (state === "loss" && t >= 0.8) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.8, 1.1) } }, "Out of moves", h("small", { style: { color: "#ffd0d6" } }, "The red-edged pools stayed dry")));
  return { el: wrap, cur: g[0][0], level, vis, rows, c, windowed };
}

// a paint droplet button
function drop(col, cur, sel) {
  const P = PAINT[col];
  const svg = s("svg", { width: 30, height: 36, viewBox: "0 0 30 36" },
    s("path", { d: "M15 2C15 2 4 15 4 23a11 11 0 0 0 22 0C26 15 15 2 15 2Z", fill: P.base, stroke: P.lo, "stroke-width": 1.5 }),
    s("path", { d: "M9 22a6 6 0 0 1 3-6", stroke: P.hi, "stroke-width": 3, "stroke-linecap": "round", fill: "none" }),
    s("circle", { cx: 10.5, cy: 27, r: 1.8, fill: "#fff", opacity: 0.8 }),
  );
  return h("div", { class: "btn" + (sel ? " on" : ""), style: { height: "52px", padding: "0", opacity: col === cur ? 0.35 : 1 } }, svg);
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const used = state === "win" ? L.par - 2 : state === "loss" ? L.par + L.spare : L.moves;
  let cur = 0;
  return {
    name: "Colour Flood",
    level,
    goal: "Flood the whole board with one colour",
    timer: state === "loss" ? 0.3 : state === "win" ? 0.45 : 0.68,
    board: (w, hh) => { const b = board(state, t, w, hh); cur = b.cur; return b.el; },
    dock: () => state === "win" ? result(true, "Flooded in one colour", `${used} moves, par ${L.par}`, "+192")
      : state === "loss" ? result(false, "Out of moves", `${L.par + L.spare} of ${L.par + L.spare} used, 38 squares dry`, "+64")
      : h("div", { class: "row", "data-pots": "", style: { height: "52px" } }),
    after: () => {
      const row = document.querySelector("[data-pots]");
      if (!row) return;
      row.append(h("div", { style: { flex: "0 0 74px", display: "flex", flexDirection: "column", justifyContent: "center", lineHeight: "1" } },
        h("span", { style: { fontSize: "13px", fontWeight: 600, color: "var(--jz-text-3)" } }, "Moves"),
        h("span", { style: { fontSize: "22px", fontWeight: 800, fontStretch: "115%", marginTop: "3px" } }, `${used}`, h("span", { style: { fontSize: "15px", color: "var(--jz-text-3)" } }, ` / ${L.par + L.spare}`)),
        h("span", { style: { fontSize: "12px", fontWeight: 600, color: "var(--jz-gold)", marginTop: "3px" } }, `par ${L.par}`)));
      for (let k = 0; k < L.colours; k++) row.append(drop(k, cur, false));
    },
  };
});
