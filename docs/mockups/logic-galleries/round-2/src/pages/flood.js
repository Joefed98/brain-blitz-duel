// title: Colour Flood (mockup)
// Colour Flood, round 2: today's six wet paints and glossy pots, with the mockup's pills. Every square is a glossy pill
// with a wet shine; pills of one colour that touch are joined by a liquid neck, so today's patches still read as
// patches; your flood is one merged pool from the top-left with a white rim, and the squares the last move took in
// show the paint flowing into them through the necks. Cells never drop under 34 px: the board is 10 wide at every
// level and grows taller (Easy 10 × 10, Normal 10 × 14, Hard 10 × 17, Expert 10 × 24 with stones); where the rows
// don't fit, the board is a window that follows the flood's edge, with a rail at the side.
const LV = {
  easy: { rows: 10, colours: 4, seed: 5, moves: 3, par: 11, spare: 8 },
  normal: { rows: 14, colours: 5, seed: 9, moves: 4, par: 15, spare: 6 },
  hard: { rows: 17, colours: 6, seed: 14, moves: 5, par: 18, spare: 4 },
  expert: { rows: 24, colours: 6, seed: 21, moves: 6, par: 22, spare: 3, stones: true },
};
const COLS = 10;
// today's paints (--flood-a … --flood-f): magenta, blue, mint, yellow, orange, violet
const PAINT = [
  { base: "#E0508F", hi: "#ff9cc4", lo: "#9e2a5f", name: "Magenta" },
  { base: "#3D7BFF", hi: "#9cbcff", lo: "#1f4fbf", name: "Blue" },
  { base: "#5EE6C8", hi: "#c4fff1", lo: "#239a82", name: "Mint" },
  { base: "#FFE14D", hi: "#fff6b8", lo: "#c9a312", name: "Yellow" },
  { base: "#FF8A1F", hi: "#ffc68f", lo: "#bd5a06", name: "Orange" },
  { base: "#9C5BFF", hi: "#d2b4ff", lo: "#6a2fd0", name: "Violet" },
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
// dried paint keeps its own hue, sunk halfway into the tray's dark
const grey = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, T = [17, 24, 48];
  return `rgb(${[r, g, b].map((v, i) => Math.round(v + (T[i] - v) * k)).join(" ")})`;
};

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : "normal";
  const L = LV[level];
  const win = state === "win", loss = state === "loss";
  const nMoves = win ? 5 : loss ? 6 : L.moves;
  const g = play(deal(L), nMoves, L.colours);
  const before = region(play(deal(L), nMoves - 1, L.colours));
  const rows = L.rows;
  const rail = 14;
  const c = Math.max(34, Math.min(44, Math.floor((w - 16 - rail) / COLS), Math.floor((hgt - 16) / rows)));
  const vis = Math.min(rows, Math.floor((hgt - 12) / c));
  const windowed = vis < rows;
  const inR = region(g);
  let maxRow = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) if (inR[y][x]) maxRow = Math.max(maxRow, y);
  let top = windowed ? clamp(maxRow - Math.floor(vis * 0.35), 0, rows - vis) : 0;
  // a win: the last pour runs from the corner to the far side, every pill one colour
  const final = win ? 2 : -1;
  const wave = win ? clamp((t - 0.1) / 1.0, 0, 1.05) : 0;
  const waveAt = (x, y) => (x + y) / (COLS + rows);
  if (win && windowed) top = Math.round(lerp(top, rows - vis, wave));
  const bw = COLS * c + (windowed ? rail : 0) + 8, bh = vis * c + 8;
  const ox = 4, oy = 4;
  const colAt = (x, y) => {
    if (g[y][x] === STONE) return STONE;
    if (win && waveAt(x, y) <= wave) return final;
    return g[y][x];
  };
  const pooled = (x, y) => x >= 0 && y >= 0 && x < COLS && y < rows && (win ? colAt(x, y) === final : inR[y][x]);
  const fresh = (x, y) => !win && !loss && inR[y][x] && !before[y][x];
  const dry = (x, y) => loss && !inR[y][x] && g[y][x] !== STONE;
  const defs = s("defs", {},
    s("clipPath", { id: "win" }, s("rect", { x: ox, y: oy, width: COLS * c, height: vis * c, rx: 10 })),
    ...PAINT.map((P, k) => s("linearGradient", { id: "pl" + k, x1: 0, y1: 0, x2: 0, y2: 1 },
      s("stop", { offset: 0, "stop-color": P.hi }), s("stop", { offset: 0.38, "stop-color": P.base }), s("stop", { offset: 1, "stop-color": P.lo }))),
  );
  const svg = svgBoard(bw, bh, defs,
    s("rect", { x: 0, y: 0, width: COLS * c + 8, height: bh, rx: 13, fill: "#0b1022", stroke: "#24345e", "stroke-width": 1.5 }),
  );
  const cells = s("g", { "clip-path": "url(#win)" });
  svg.append(cells);
  cells.append(s("rect", { x: ox, y: oy, width: COLS * c, height: vis * c, fill: "#111830" }));
  const gp = c * 0.07, pr = c * 0.3, nk = c * 0.44;
  const necks = s("g", {}), pills = s("g", {}), shine = s("g", {}), flow = s("g", {});
  cells.append(necks, pills, shine, flow);
  for (let y = Math.max(0, top - 1); y < Math.min(rows, top + vis + 1); y++) for (let x = 0; x < COLS; x++) {
    const col = colAt(x, y);
    const px = ox + x * c, py = oy + (y - top) * c;
    if (col === STONE) { pills.append(stoneCell(px, py, c)); continue; }
    const P = PAINT[col];
    const isDry = dry(x, y);
    // touching squares of one paint join into one glossy patch (the flood is one patch too, of the start's colour)
    const same = (xx, yy) => xx >= 0 && yy >= 0 && xx < COLS && yy < rows && colAt(xx, yy) === col && pooled(xx, yy) === pooled(x, y) && dry(xx, yy) === isDry;
    const up = same(x, y - 1), dn = same(x, y + 1), lf = same(x - 1, y), rt = same(x + 1, y);
    const x0 = px + (lf ? -0.5 : gp), y0 = py + (up ? -0.5 : gp), x1 = px + c + (rt ? 0.5 : -gp), y1 = py + c + (dn ? 0.5 : -gp);
    const tl = !up && !lf ? pr : 0, tr = !up && !rt ? pr : 0, br = !dn && !rt ? pr : 0, bl = !dn && !lf ? pr : 0;
    const base = isDry ? grey(P.base, 0.55) : P.base;
    pills.append(s("path", { d: `M${x0 + tl} ${y0}H${x1 - tr}${tr ? `A${tr} ${tr} 0 0 1 ${x1} ${y0 + tr}` : ""}V${y1 - br}${br ? `A${br} ${br} 0 0 1 ${x1 - br} ${y1}` : ""}H${x0 + bl}${bl ? `A${bl} ${bl} 0 0 1 ${x0} ${y1 - bl}` : ""}V${y0 + tl}${tl ? `A${tl} ${tl} 0 0 1 ${x0 + tl} ${y0}` : ""}Z`, fill: base }));
    if (!isDry) {
      // wet paint: a bright lip along a patch's top, a deep shade along its foot, a glint at its top-left corner
      const ins = (open) => (open ? c * 0.2 : 0);
      if (!up) shine.append(s("rect", { x: px + ins(!lf), y: py + gp + 2, width: c - ins(!lf) - ins(!rt), height: c * 0.17, rx: c * 0.085, fill: P.hi, opacity: 0.85 }));
      if (!dn) shine.append(s("rect", { x: px + ins(!lf), y: py + c - gp - c * 0.15 - 1, width: c - ins(!lf) - ins(!rt), height: c * 0.15, rx: c * 0.075, fill: P.lo, opacity: 0.85 }));
      if (!up && !lf) shine.append(s("ellipse", { cx: px + c * 0.34, cy: py + c * 0.36, rx: c * 0.1, ry: c * 0.06, fill: "#fff", opacity: 0.9, transform: `rotate(-35 ${px + c * 0.34} ${py + c * 0.36})` }));
    } else {
      // dried paint: matte, with a hairline crack
      shine.append(s("path", { d: `M${px + c * 0.3} ${py + c * 0.28}l${c * 0.14} ${c * 0.16}l${-c * 0.06} ${c * 0.12}l${c * 0.16} ${c * 0.18}`, stroke: "#000", "stroke-opacity": 0.35, "stroke-width": 1.4, fill: "none", "stroke-linejoin": "round" }));
    }
    // the last pour: paint flowing in from the old pool to the squares it took
    if (fresh(x, y) && y >= top && y < top + vis) {
      for (const [dx, dy] of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
        const ax = x + dx, ay = y + dy;
        if (ax < 0 || ay < 0 || ax >= COLS || ay >= rows || !before[ay][ax]) continue;
        const sx = px + c / 2 + dx * c * 0.5, sy = py + c / 2 + dy * c * 0.5;
        flow.append(s("path", { d: `M${sx} ${sy}L${px + c / 2 - dx * c * 0.05} ${py + c / 2 - dy * c * 0.05}`, stroke: P.hi, "stroke-width": c * 0.14, "stroke-linecap": "round", opacity: 0.9 }));
        flow.append(s("circle", { cx: px + c / 2 - dx * c * 0.12, cy: py + c / 2 - dy * c * 0.12, r: c * 0.1, fill: P.hi }));
        break;
      }
    }
  }
  // the flood's white rim
  if (!(win && wave >= 1)) {
    const rim = [];
    for (let y = top; y < top + vis; y++) for (let x = 0; x < COLS; x++) {
      if (!pooled(x, y)) continue;
      const px = ox + x * c, py = oy + (y - top) * c;
      if (!pooled(x, y - 1)) rim.push(`M${px} ${py}h${c}`);
      if (!pooled(x, y + 1)) rim.push(`M${px} ${py + c}h${c}`);
      if (!pooled(x - 1, y)) rim.push(`M${px} ${py}v${c}`);
      if (!pooled(x + 1, y)) rim.push(`M${px + c} ${py}v${c}`);
    }
    cells.append(s("path", { d: rim.join(""), stroke: "#fff", "stroke-width": 2.5, "stroke-linecap": "round", fill: "none", opacity: 0.9 }));
  }
  if (top === 0) cells.append(s("circle", { cx: ox + c * 0.5, cy: oy + c * 0.5, r: c * 0.16, fill: "none", stroke: "#fff", "stroke-width": 2, opacity: 0.9 }));
  // a win: a crisp sheen band sweeps across the finished pool
  if (win && t >= 1.1) {
    const k = span(t, 1.1, 1.6), W = COLS * c, H = vis * c;
    const x0 = ox + W * (0.3 + k * 0.35);
    cells.append(s("path", { d: `M${x0} ${oy}h${W * 0.14}l${-W * 0.28} ${H}h${-W * 0.14}Z`, fill: "#fff", opacity: 0.2 }));
  }
  // a loss: the dry patches ringed red
  if (loss) {
    const red = [];
    for (let y = top; y < top + vis; y++) for (let x = 0; x < COLS; x++) {
      if (!dry(x, y)) continue;
      const px = ox + x * c, py = oy + (y - top) * c;
      const out = (xx, yy) => xx < 0 || yy < 0 || xx >= COLS || yy >= rows || !dry(xx, yy);
      if (out(x, y - 1)) red.push(`M${px} ${py}h${c}`);
      if (out(x, y + 1)) red.push(`M${px} ${py + c}h${c}`);
      if (out(x - 1, y)) red.push(`M${px} ${py}v${c}`);
      if (out(x + 1, y)) red.push(`M${px + c} ${py}v${c}`);
    }
    cells.append(s("path", { d: red.join(""), stroke: "var(--jz-loss)", "stroke-width": 3, fill: "none", opacity: span(t, 0.1, 0.5) }));
  }
  if (windowed) {
    const rx = COLS * c + 8 + 3, rh = bh - 8;
    svg.append(
      s("rect", { x: rx, y: 4, width: 8, height: rh, rx: 4, fill: "#16203d" }),
      s("rect", { x: rx, y: 4 + (top / rows) * rh, width: 8, height: (vis / rows) * rh, rx: 4, fill: "var(--jz-text-2)" }),
    );
    if (top + vis < rows) svg.append(s("rect", { x: ox, y: oy + vis * c - 18, width: COLS * c, height: 18, fill: "url(#fadeDown)" }));
    defs.append(s("linearGradient", { id: "fadeDown", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#04060c", "stop-opacity": 0 }), s("stop", { offset: 1, "stop-color": "#04060c", "stop-opacity": 0.75 })));
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, svg);
  if (win && t >= 1.15) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.15, 1.4) } }, "Flooded"));
  if (loss && t >= 0.8) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.8, 1.1) } }, "Paint ran dry"));
  return { el: wrap, cur: g[0][0], level };
}

// today's glossy paint pot: a wet ball of paint with a highlight; the colour you're on sits back
function pot(col, cur) {
  const P = PAINT[col], id = "pot" + col;
  const svg = s("svg", { width: 34, height: 34, viewBox: "0 0 34 34" },
    s("defs", {}, s("radialGradient", { id, cx: "38%", cy: "32%", r: "70%" }, s("stop", { offset: 0, "stop-color": P.hi }), s("stop", { offset: 0.45, "stop-color": P.base }), s("stop", { offset: 1, "stop-color": P.lo }))),
    s("ellipse", { cx: 17, cy: 30, rx: 11, ry: 3, fill: "#000", opacity: 0.35 }),
    s("circle", { cx: 17, cy: 16, r: 13, fill: `url(#${id})` }),
    s("ellipse", { cx: 12.5, cy: 10.5, rx: 5, ry: 3, fill: "#fff", opacity: 0.75, transform: "rotate(-30 12.5 10.5)" }),
  );
  return h("div", { class: "btn", style: { height: "52px", padding: "0", opacity: col === cur ? 0.35 : 1 } }, svg);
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
    dock: () => state === "win" ? result(true, "Under par", `${used} moves, par ${L.par}`, "+192")
      : state === "loss" ? result(false, "Out of moves", `All ${L.par + L.spare} used`, "+64")
      : h("div", { class: "row", "data-pots": "", style: { height: "52px" } }),
    after: () => {
      const row = document.querySelector("[data-pots]");
      if (!row) return;
      row.append(h("div", { style: { flex: "0 0 74px", display: "flex", flexDirection: "column", justifyContent: "center", lineHeight: "1" } },
        h("span", { style: { fontSize: "13px", fontWeight: 600, color: "var(--jz-text-3)" } }, "Moves"),
        h("span", { style: { fontSize: "22px", fontWeight: 800, fontStretch: "115%", marginTop: "3px" } }, `${used}`, h("span", { style: { fontSize: "15px", color: "var(--jz-text-3)" } }, ` / ${L.par + L.spare}`)),
        h("span", { style: { fontSize: "12px", fontWeight: 600, color: "var(--jz-gold)", marginTop: "3px" } }, `par ${L.par}`)));
      for (let k = 0; k < L.colours; k++) row.append(pot(k, cur));
    },
  };
});
