// title: Minefield (mockup)
// Minefield, today's look upgraded (Joe, round 2: "today's cream tiles, upgraded, not grass"): today's cream covered
// squares, navy revealed squares, coloured numbers and teal slate frame, lit and given depth; the board fills the stage.
// Today's rule kept: a mine hit costs 5 and play goes on, the hit leaving a crater; at the buzzer every mine is shown
// (flags on mines ringed gold, wrong flags struck through). Easy 8 × 12 with 9 mines, Normal 10 × 16 with 16, Hard 26,
// Expert 40 (instructions.ts). Mines are seeded with a clear opening (no-guess solving not checked: mockup boards).
const LV = {
  easy: { cols: 8, rows: 12, mines: 9, seed: 3, open: 1, reach: 4, extra: 1, hits: 0 },
  normal: { cols: 10, rows: 16, mines: 16, seed: 8, open: 1, reach: 4, extra: 1, hits: 1 },
  hard: { cols: 10, rows: 16, mines: 26, seed: 12, open: 1, reach: 3, extra: 1, hits: 1 },
  expert: { cols: 10, rows: 16, mines: 40, seed: 19, open: 1, reach: 2, extra: 1, hits: 2 },
  // the buzzer: Normal's board part played, two hits
  loss: { cols: 10, rows: 16, mines: 16, seed: 8, open: 1, reach: 5, extra: 2, hits: 2 },
};
// today's number colours (MINES_NUMBER_COLOURS)
const NUM = ["", "#45D6F0", "#5CE08A", "#FF9A3D", "#FF6FB5", "#B79BFF", "#F2C75C", "#F5F5F5", "#B7C0CA"];

function field(L, state) {
  const { cols, rows } = L;
  const r = rng(L.seed);
  const sx = Math.floor(cols / 2), sy = Math.floor(rows / 2);
  const mine = Array.from({ length: rows }, () => new Array(cols).fill(false));
  let n = 0;
  while (n < L.mines) {
    const x = Math.floor(r() * cols), y = Math.floor(r() * rows);
    if (mine[y][x] || (Math.abs(x - sx) <= L.open && Math.abs(y - sy) <= L.open)) continue;
    mine[y][x] = true; n++;
  }
  const cnt = (x, y) => { let k = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && mine[yy][xx]) k++; } return k; };
  const num = mine.map((row, y) => row.map((m, x) => (m ? -1 : cnt(x, y))));
  const open = Array.from({ length: rows }, () => new Array(cols).fill(false));
  const flag = Array.from({ length: rows }, () => new Array(cols).fill(false));
  if (state === "win") { for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { open[y][x] = !mine[y][x]; flag[y][x] = mine[y][x]; } return { mine, num, open, flag }; }
  // the opening: a flood from the start
  const st = [[sx, sy]];
  while (st.length) {
    const [x, y] = st.pop();
    if (x < 0 || y < 0 || x >= cols || y >= rows || open[y][x] || mine[y][x] || Math.max(Math.abs(x - sx), Math.abs(y - sy)) > L.reach) continue;
    open[y][x] = true;
    if (num[y][x] === 0) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) st.push([x + dx, y + dy]);
  }
  // mid-play: a few rings of safe squares round the opening revealed, and the mines beside them flagged
  for (let k = 0; k < L.extra; k++) {
    const add = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (open[y][x] || mine[y][x]) continue;
      let near = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (open[y + dy]?.[x + dx]) near = true;
      if (near && r() < 0.45) add.push([x, y]);
    }
    for (const [x, y] of add) open[y][x] = true;
  }
  // a revealed 0 always has every neighbour revealed: where the cut-off flood left one beside a closed tile, close it
  for (let changed = true; changed;) {
    changed = false;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!open[y][x] || num[y][x] !== 0) continue;
      let closed = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < rows && xx >= 0 && xx < cols && !open[yy][xx]) closed = true; }
      if (closed) { open[y][x] = false; changed = true; }
    }
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!mine[y][x]) continue;
    let near = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (open[y + dy]?.[x + dx]) near++;
    if (near >= 2 && r() < 0.6) flag[y][x] = true;
  }
  return { mine, num, open, flag };
}

// today's pennant: a red flag on a pale pole, lit
function flagIcon(cx, cy, c, gold) {
  const u = c / 36;
  return s("g", {},
    s("ellipse", { cx: cx - 1 * u, cy: cy + 11 * u, rx: 8 * u, ry: 2 * u, fill: "rgb(60 40 20 / 0.35)" }),
    s("rect", { x: cx - 6 * u, y: cy + 8 * u, width: 11 * u, height: 2.6 * u, rx: 1, fill: gold ? "#b8892e" : "#c9ced6" }),
    s("rect", { x: cx - 2 * u, y: cy - 11 * u, width: 2.4 * u, height: 20 * u, rx: 1, fill: gold ? "#c99a3a" : "url(#pole)" }),
    s("path", { d: `M${cx + 0.4 * u} ${cy - 11 * u} L${cx + 11 * u} ${cy - 6 * u} L${cx + 0.4 * u} ${cy - 0.5 * u} Z`, fill: gold ? "url(#goldFlag)" : "url(#redFlag)" }),
    s("path", { d: `M${cx + 0.4 * u} ${cy - 11 * u} L${cx + 7 * u} ${cy - 7.8 * u} L${cx + 0.4 * u} ${cy - 7 * u} Z`, fill: "#fff", opacity: 0.35 }),
  );
}
// today's mine: a red disc with a black cross, given a lit dome
function mineIcon(cx, cy, c, op = 1) {
  const r = c * 0.29, k = r * 0.55;
  return s("g", { opacity: op },
    s("circle", { cx, cy: cy + c * 0.03, r, fill: "rgb(0 0 0 / 0.35)" }),
    s("circle", { cx, cy, r, fill: "url(#mineBall)" }),
    s("path", { d: `M${cx - k} ${cy - k}L${cx + k} ${cy + k}M${cx + k} ${cy - k}L${cx - k} ${cy + k}`, stroke: "#0B0D11", "stroke-width": Math.max(2, c * 0.085), "stroke-linecap": "round" }),
    s("ellipse", { cx: cx - r * 0.38, cy: cy - r * 0.45, rx: r * 0.32, ry: r * 0.18, fill: "#fff", opacity: 0.45 }),
  );
}
// a crater where a mine was hit: the square blown open, a scorched bowl with a jagged rim, the spent mine in it
function crater(px, py, c, seed, ch = c) {
  const r = rng(seed), cx = px + c / 2, cy = py + ch / 2;
  const pts = [], cracks = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, rr = c * (i % 2 ? 0.34 : 0.44) * (0.92 + r() * 0.14); pts.push(`${cx + Math.cos(a) * rr},${cy + Math.sin(a) * rr}`); }
  for (let i = 0; i < 4; i++) { const a = r() * Math.PI * 2; cracks.push(`M${cx + Math.cos(a) * c * 0.4} ${cy + Math.sin(a) * c * 0.4}L${cx + Math.cos(a + 0.2) * c * 0.5} ${cy + Math.sin(a + 0.2) * c * 0.5}`); }
  const k = c * 0.08;
  return s("g", {},
    s("rect", { x: px + 1, y: py + 1, width: c - 2, height: ch - 2, rx: 3, fill: "url(#scorch)" }),
    s("path", { d: cracks.join(""), stroke: "#1a0a0a", "stroke-width": 1.3, "stroke-linecap": "round" }),
    s("polygon", { points: pts.join(" "), fill: "url(#bowl)", stroke: "#ff8a3d", "stroke-width": 1.6, "stroke-linejoin": "round" }),
    // the spent mine: blackened iron with its cross, a last ember
    s("circle", { cx, cy: cy + c * 0.04, r: c * 0.15, fill: "#1b1d22", stroke: "#3a3f48", "stroke-width": 1 }),
    s("path", { d: `M${cx - k} ${cy + c * 0.04 - k}L${cx + k} ${cy + c * 0.04 + k}M${cx + k} ${cy + c * 0.04 - k}L${cx - k} ${cy + c * 0.04 + k}`, stroke: "#E8414A", "stroke-width": Math.max(1.6, c * 0.05), "stroke-linecap": "round" }),
  );
}

function board(state, t, w, hgt) {
  const level = LEVELS.includes(state) ? state : state === "loss" ? "loss" : "normal";
  const L = LV[level];
  const { cols, rows } = L;
  const F = field(L, state);
  const win = state === "win", loss = state === "loss";
  // the hits: mines beside the revealed area, not flagged, blown into craters (play went on)
  const hits = [];
  for (let y = 0; y < rows && hits.length < L.hits; y++) for (let x = 0; x < cols && hits.length < L.hits; x++) {
    if (!F.mine[y][x] || F.flag[y][x]) continue;
    let near = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (F.open[y + dy]?.[x + dx]) near++;
    if (near >= 2 && !hits.some(([hx, hy]) => Math.abs(hx - x) + Math.abs(hy - y) < 4)) hits.push([x, y]);
  }
  const isHit = (x, y) => hits.some(([hx, hy]) => hx === x && hy === y);
  // a wrong flag at the buzzer: one flag on a safe square, so the reveal shows the strike
  let wrongFlag = null;
  if (loss) {
    outer: for (let y = rows - 1; y >= 0; y--) for (let x = 0; x < cols; x++) {
      if (F.mine[y][x] || F.open[y][x]) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (F.open[y + dy]?.[x + dx]) { wrongFlag = [x, y]; break outer; }
    }
  }
  const rim = 6;
  const c = cellFor(cols, rows, w, hgt, { pad: 1, max: 60, min: 20, extraW: 2 * rim, extraH: 2 * rim });
  // round 3 (Joe): no empty band above Reveal / Flag. A width-limited board takes taller squares, up to 1.25×,
  // until it reaches 8 px from the controls.
  const ch = Math.max(c, Math.min(Math.floor(c * 1.25), Math.floor((hgt - 8 - 2 * rim - 3) / rows)));
  const bw = cols * c + 2 * rim, bh = rows * ch + 2 * rim;
  const ox = rim, oy = rim;
  const defs = s("defs", {},
    s("linearGradient", { id: "cover", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#FFFDF6" }), s("stop", { offset: 0.55, "stop-color": "#EEE9DD" }), s("stop", { offset: 1, "stop-color": "#DCD5C5" })),
    s("linearGradient", { id: "open", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#18203A" }), s("stop", { offset: 1, "stop-color": "#222B48" })),
    s("linearGradient", { id: "frame", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#3F7A72" }), s("stop", { offset: 0.5, "stop-color": "#1C4440" }), s("stop", { offset: 1, "stop-color": "#0F2A27" })),
    s("linearGradient", { id: "redFlag", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ff6a6a" }), s("stop", { offset: 1, "stop-color": "#d81f2a" })),
    s("linearGradient", { id: "goldFlag", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff1c2" }), s("stop", { offset: 1, "stop-color": "#d9ab4f" })),
    s("linearGradient", { id: "pole", x1: 0, y1: 0, x2: 1, y2: 0 }, s("stop", { offset: 0, "stop-color": "#f3f5f8" }), s("stop", { offset: 1, "stop-color": "#a9b0bb" })),
    s("radialGradient", { id: "mineBall", cx: "36%", cy: "32%", r: "72%" }, s("stop", { offset: 0, "stop-color": "#ff8a8f" }), s("stop", { offset: 0.5, "stop-color": "#E8414A" }), s("stop", { offset: 1, "stop-color": "#8e1c24" })),
    s("radialGradient", { id: "bowl", cx: "50%", cy: "58%", r: "60%" }, s("stop", { offset: 0, "stop-color": "#0a0507" }), s("stop", { offset: 0.7, "stop-color": "#231012" }), s("stop", { offset: 1, "stop-color": "#5a2a22" })),
    s("radialGradient", { id: "scorch", cx: "50%", cy: "50%", r: "70%" }, s("stop", { offset: 0, "stop-color": "#7a2a14" }), s("stop", { offset: 0.6, "stop-color": "#4a1810" }), s("stop", { offset: 1, "stop-color": "#2a1012" })),
    s("radialGradient", { id: "lamp", cx: "50%", cy: "0%", r: "90%" }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.16 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
  );
  const g = svgBoard(bw, bh, defs,
    s("rect", { x: 0, y: 3, width: bw, height: bh - 3, rx: 14, fill: "rgb(0 0 0 / 0.45)" }),
    s("rect", { x: 0, y: 0, width: bw, height: bh - 3, rx: 14, fill: "url(#frame)" }),
    s("rect", { x: 1, y: 1, width: bw - 2, height: bh - 5, rx: 13, fill: "none", stroke: "rgb(190 240 230 / 0.28)" }),
    s("rect", { x: ox - 1, y: oy - 1, width: cols * c + 2, height: rows * ch + 2, rx: 4, fill: "#0C2826" }),
  );
  for (const [sx, sy] of [[5, 5], [bw - 5, 5], [5, bh - 8], [bw - 5, bh - 8]]) g.append(s("circle", { cx: sx, cy: sy, r: 2.2, fill: "#9FC9C1", stroke: "#0F2A27", "stroke-width": 0.8 }));
  const fs = Math.max(12, c * 0.64);
  const showAt = (x, y) => 0.15 + (Math.hypot(x - cols / 2, y - rows / 2) / Math.hypot(cols / 2, rows / 2)) * 0.6;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const px = ox + x * c, py = oy + y * ch, cx = px + c / 2, cy = py + ch / 2;
    if (isHit(x, y)) { g.append(crater(px, py, c, x * 31 + y, ch)); continue; }
    if (F.open[y][x]) {
      // revealed: sunk into the slate, shadow along the top, a faint foot
      g.append(s("rect", { x: px + 1, y: py + 1, width: c - 2, height: ch - 2, rx: 3, fill: "url(#open)" }));
      g.append(s("rect", { x: px + 1, y: py + 1, width: c - 2, height: Math.max(2, c * 0.08), rx: 2, fill: "rgb(0 0 0 / 0.45)" }));
      g.append(s("rect", { x: px + 2, y: py + ch - 2.5, width: c - 4, height: 1, fill: "#33406A", opacity: 0.8 }));
      const v = F.num[y][x];
      if (v > 0) {
        g.append(s("text", { x: cx, y: cy + fs * 0.36 + 1, "font-size": fs, "font-weight": 900, "text-anchor": "middle", fill: "rgb(0 0 0 / 0.7)" }, v));
        g.append(s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 900, "text-anchor": "middle", fill: NUM[v] }, v));
      }
      continue;
    }
    // covered: today's cream square, raised, lit from above, a ledge below
    g.append(s("rect", { x: px + 1, y: py + 1.5, width: c - 2, height: ch - 2, rx: 4, fill: "#A9A291" }));
    g.append(s("rect", { x: px + 1, y: py + 1, width: c - 2, height: ch - 3.5, rx: 4, fill: "url(#cover)" }));
    g.append(s("rect", { x: px + 2.5, y: py + 2, width: c - 5, height: 1.4, rx: 0.7, fill: "#fff" }));
    g.append(s("rect", { x: px + 3, y: py + 3, width: c - 6, height: ch * 0.36, rx: 3, fill: "#fff", opacity: 0.35 }));
    const flagged = F.flag[y][x] || (wrongFlag && wrongFlag[0] === x && wrongFlag[1] === y);
    const mineShown = loss && F.mine[y][x] && t >= showAt(x, y);
    if (flagged) {
      const gold = win && t >= 0.1 + ((x + y) / (cols + rows)) * 0.8;
      g.append(flagIcon(cx, cy - 1, c, gold));
      if (loss && t >= 0.9) {
        if (F.mine[y][x]) g.append(s("circle", { cx, cy: cy - 1, r: c * 0.41, fill: "none", stroke: "#F2C75C", "stroke-width": Math.max(2, c / 13) }));
        else g.append(s("path", { d: `M${px + c * 0.18} ${py + ch * 0.18}L${px + c * 0.82} ${py + ch * 0.78}`, stroke: "#c8243c", "stroke-width": Math.max(2.5, c / 11), "stroke-linecap": "round" }));
      }
    } else if (mineShown) {
      g.append(mineIcon(cx, cy - 1, c, 0.92));
    }
  }
  // a soft lamp from above across the whole field
  g.append(s("rect", { x: ox, y: oy, width: cols * c, height: rows * ch, fill: "url(#lamp)", "pointer-events": "none" }));
  // win: the flags turn gold in a sweep, sparkles across the cleared field
  if (win) {
    const r = rng(77);
    for (let i = 0; i < 26; i++) {
      const x = ox + 6 + r() * (cols * c - 12), y = oy + 6 + r() * (rows * ch - 12), at = r() * 1.1;
      const k = Math.sin(Math.PI * clamp((t - at) / 0.5, 0, 1));
      if (k <= 0 && t < 2) continue;
      const sz = (t >= 2 ? 0.45 : k) * c * 0.28;
      g.append(s("path", { d: `M${x} ${y - sz}Q${x} ${y} ${x + sz} ${y}Q${x} ${y} ${x} ${y + sz}Q${x} ${y} ${x - sz} ${y}Q${x} ${y} ${x} ${y - sz}Z`, fill: "#fff6d6", opacity: 0.9 }));
    }
  }
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, g);
  const mineCount = L.mines;
  if (win && t >= 1.1) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.1, 1.4) } }, "Field cleared", h("small", {}, `all ${mineCount} mines flagged`)));
  if (loss && t >= 1.2) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.9)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", boxShadow: "0 8px 24px rgb(0 0 0 / 0.5)", opacity: span(t, 1.2, 1.5) } }, "Buzzer", h("small", { style: { color: "#ffd0d6" } }, "every mine shown")));
  const safe = F.open.flat().filter(Boolean).length;
  return { el: wrap, safe, total: cols * rows - L.mines, flags: F.flag.flat().filter(Boolean).length + (wrongFlag ? 1 : 0), hits: hits.length, mines: L.mines };
}

function toggle(flagOn) {
  const half = (on, label, icon) => h("div", { style: { flex: "1 1 0", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", fontSize: "20px", fontWeight: 800, color: on ? "var(--jz-on-gold)" : "var(--jz-text-2)", position: "relative", zIndex: 1 } }, icon, label);
  const tap = s("svg", { width: 24, height: 24, viewBox: "0 0 24 24" }, s("rect", { x: 3, y: 3, width: 18, height: 18, rx: 4, fill: "none", stroke: "currentColor", "stroke-width": 2.2 }), s("path", { d: "M8 12h8M12 8v8", stroke: "currentColor", "stroke-width": 2.2, "stroke-linecap": "round" }));
  const pen = s("svg", { width: 24, height: 24, viewBox: "0 0 24 24" }, s("path", { d: "M7 21V3", stroke: "currentColor", "stroke-width": 2.4, "stroke-linecap": "round" }), s("path", { d: "M7 3l12 4.5L7 12z", fill: "currentColor" }));
  return h("div", { style: { position: "relative", height: (innerHeight < 700 ? 54 : 64) + "px", borderRadius: "18px", background: "var(--jz-surface)", boxShadow: "inset 0 2px 6px rgb(0 0 0 / 0.6), 0 0 0 1px var(--jz-line)", display: "flex", padding: "5px" } },
    h("div", { style: { position: "absolute", top: "5px", bottom: "5px", width: "calc(50% - 5px)", left: flagOn ? "50%" : "5px", borderRadius: "14px", background: "linear-gradient(180deg,#f0d59a,var(--jz-gold))", boxShadow: "0 3px 0 var(--jz-gold-ledge), inset 0 1px 0 rgb(255 255 255 / 0.6)" } }),
    half(!flagOn, "Reveal", tap), half(flagOn, "Flag", pen));
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const fin = state === "win" || state === "loss";
  let info = null;
  // each figure in one place: in play the chips; at the finish the banner names the mines and the strip the rest
  const chips = fin ? (state === "loss" ? [h("span", { class: "chip bad", "data-hits": "" })] : [])
    : [h("span", { class: "chip", "data-safe": "" }), h("span", { class: "chip", "data-mines": "" }), h("span", { class: "chip", "data-hits": "" })];
  const flagMark = () => s("svg", { width: 12, height: 13, viewBox: "0 0 12 13" }, s("path", { d: "M2 12.5V1", stroke: "#d9dde2", "stroke-width": 1.8, "stroke-linecap": "round" }), s("path", { d: "M2.6 1l8 3.2-8 3.3z", fill: "#ff4b4b" }));
  const craterMark = () => s("svg", { width: 13, height: 13, viewBox: "0 0 13 13" }, s("circle", { cx: 6.5, cy: 6.5, r: 5.5, fill: "#3a1418", stroke: "#c0584a", "stroke-width": 1.2 }), s("circle", { cx: 6.5, cy: 7, r: 2.6, fill: "#E8414A" }));
  return {
    name: "Minefield",
    level,
    goal: fin ? "Reveal every safe square" : "Clear the field",
    chips,
    timer: state === "loss" ? 0 : state === "win" ? 0.3 : 0.7,
    board: (w, hh) => { info = board(state, t, w, hh); return info.el; },
    dock: () => state === "win" ? result(true, "Cleared", "no hits, 24 s left", "+192")
      : state === "loss" ? result(false, "Time's up", "@SAFE@ safe squares opened", "+104")
      : toggle(state === "hard"),
    after: () => {
      const set = (sel, ...kids) => { const el = document.querySelector(sel); if (el) el.replaceChildren(...kids); };
      set("[data-safe]", h("b", {}, `${info.safe}/${info.total}`));
      set("[data-mines]", flagMark(), h("b", {}, `${info.mines - info.flags}`), " left");
      if (fin) set("[data-hits]", craterMark(), h("b", {}, `${info.hits}`), " hits, −", 5 * info.hits);
      else set("[data-hits]", craterMark(), h("b", {}, `${info.hits}`));
      const sub = document.querySelector(".result .rt span");
      if (sub) sub.textContent = sub.textContent.replace("@SAFE@", `${info.safe} of ${info.total}`);
      fitText(document.querySelector(".goal-t"));
    },
  };
});
