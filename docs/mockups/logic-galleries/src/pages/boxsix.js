// title: Box Six (mockup)
// Box Six as it plays today (6 × 6, 2 × 3 boxes, given digits), restyled: lit ivory tiles in a dark tray, the board
// centred and as large as the space allows, the pad only 1 to 6. Givens by level as today: Easy 25, Normal 14, Hard 11,
// Expert 8 (instructions.ts). Grids are seeded valid fills (uniqueness not checked: mockup boards).
// --- the shared 6 × 6 core (the same in boxsix.js and boxsix-killer.js): a seeded valid grid, 2 × 3 boxes ---
function grid6(seed) {
  const r = rng(seed);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const digits = shuffle([1, 2, 3, 4, 5, 6]);
  // rows: shuffle the three bands of two rows and the rows inside each; columns: the two stacks of three and inside
  const rows = shuffle([0, 1, 2]).flatMap((b) => shuffle([0, 1]).map((k) => b * 2 + k));
  const cols = shuffle([0, 1]).flatMap((b) => shuffle([0, 1, 2]).map((k) => b * 3 + k));
  return rows.map((y) => cols.map((x) => digits[(x + 3 * (y % 2) + Math.floor(y / 2)) % 6]));
}
const boxOf = (y, x) => Math.floor(y / 2) * 2 + Math.floor(x / 3);
function pickCells(seed, n, avoid = new Set()) {
  const r = rng(seed);
  const all = [];
  for (let i = 0; i < 36; i++) if (!avoid.has(i)) all.push(i);
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return new Set(all.slice(0, n));
}
const TILE_DEFS = () => s("defs", {},
  s("linearGradient", { id: "tile", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fffaf0" }), s("stop", { offset: 1, "stop-color": "#ece3cd" })),
  s("linearGradient", { id: "tileSel", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#e6fffa" }), s("stop", { offset: 1, "stop-color": "#bff2e7" })),
  s("linearGradient", { id: "tileTint", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#f1f8f3" }), s("stop", { offset: 1, "stop-color": "#dfeee4" })),
  s("linearGradient", { id: "tileGold", x1: 0, y1: 0, x2: 1, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff3cf" }), s("stop", { offset: 0.55, "stop-color": "#f4d98e" }), s("stop", { offset: 1, "stop-color": "#d9b264" })),
  s("linearGradient", { id: "tileBad", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#ffe8eb" }), s("stop", { offset: 1, "stop-color": "#ffc9d0" })),
  s("linearGradient", { id: "tray", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#1d3b45" }), s("stop", { offset: 1, "stop-color": "#0d1e28" })),
  s("linearGradient", { id: "sheen", x1: 0, y1: 0, x2: 0, y2: 1 }, s("stop", { offset: 0, "stop-color": "#fff", "stop-opacity": 0.7 }), s("stop", { offset: 1, "stop-color": "#fff", "stop-opacity": 0 })),
);
// one lit tile: a raised ivory square with a ledge and a top sheen
function tile(x, y, c, fill) {
  return s("g", {},
    s("rect", { x: x + 1, y: y + 3, width: c - 2, height: c - 2, rx: 7, fill: "rgb(0 0 0 / 0.38)" }),
    s("rect", { x: x + 1, y: y + 1, width: c - 2, height: c - 2, rx: 7, fill: `url(#${fill})`, stroke: "rgb(120 100 60 / 0.25)", "stroke-width": 1 }),
    s("rect", { x: x + 3, y: y + 2.5, width: c - 6, height: c * 0.32, rx: 5, fill: "url(#sheen)", opacity: 0.55 }),
  );
}
// the digit pad: only 1 to 6; on Easy a digit whose six are all placed is hidden
function pad6(counts, sel, hideDone) {
  return h("div", { class: "row" }, [1, 2, 3, 4, 5, 6].map((d) => {
    const done = counts[d] >= 6;
    return h("div", { class: "btn sm" + (d === sel ? " on" : "") + (done && !hideDone ? " dim" : ""), style: done && hideDone ? { visibility: "hidden" } : { flexDirection: "column", gap: "0px" } },
      h("span", { style: { lineHeight: "22px" } }, d), h("span", { style: { fontSize: "11px", lineHeight: "12px", fontWeight: 600, color: "var(--jz-text-3)" } }, `${6 - counts[d]} left`));
  }));
}
const LV = { easy: { givens: 25, mine: 5, seed: 3 }, normal: { givens: 14, mine: 7, seed: 5 }, hard: { givens: 11, mine: 6, seed: 9 }, expert: { givens: 8, mine: 5, seed: 13 } };

function deal(level) {
  const L = LV[level];
  const sol = grid6(L.seed);
  const given = pickCells(L.seed * 7 + 1, L.givens);
  const mine = pickCells(L.seed * 11 + 3, L.mine, given);
  return { sol, given, mine };
}

function sudoku(state, level, t, w, hgt) {
  const { sol, given, mine } = deal(level);
  const win = state === "win", loss = state === "loss";
  const bandGap = 6, trayPad = 9;
  const c = cellFor(6, 6, w, hgt, { pad: 8, max: 66, min: 40, extraW: bandGap + 2 * trayPad, extraH: 2 * bandGap + 2 * trayPad });
  const bw = 6 * c + bandGap + 2 * trayPad, bh = 6 * c + 2 * bandGap + 2 * trayPad;
  const X = (x) => trayPad + x * c + (x >= 3 ? bandGap : 0);
  const Y = (y) => trayPad + y * c + Math.floor(y / 2) * bandGap;
  const g = svgBoard(bw, bh, TILE_DEFS(),
    s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 16, fill: "url(#tray)" }),
    s("rect", { x: 0.5, y: 0.5, width: bw - 1, height: bh - 1, rx: 15.5, fill: "none", stroke: "rgb(46 211 183 / 0.35)" }),
  );
  // the selected square (an empty one) and its row, column and box, lightly tinted
  const empties = [];
  for (let i = 0; i < 36; i++) if (!given.has(i) && !mine.has(i)) empties.push(i);
  const sel = win || loss ? -1 : empties[Math.floor(empties.length / 2)];
  const sy = Math.floor(sel / 6), sx = sel % 6;
  const wrong = loss ? new Set([...mine].slice(0, 2)) : new Set();
  const pencil = !win && !loss && level !== "easy" ? empties.filter((i) => i !== sel).slice(0, 2) : [];
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const i = y * 6 + x;
    const goldAt = 0.1 + (x + y) * 0.07;
    let fill = "tile";
    if (win && t >= goldAt) fill = "tileGold";
    else if (wrong.has(i) && t >= 0.25) fill = "tileBad";
    else if (i === sel) fill = "tileSel";
    else if (sel >= 0 && (y === sy || x === sx || boxOf(y, x) === boxOf(sy, sx))) fill = "tileTint";
    g.append(tile(X(x), Y(y), c, fill));
    const cx = X(x) + c / 2, cy = Y(y) + c / 2;
    const fs = c * 0.5;
    const d = sol[y][x];
    if (given.has(i) || mine.has(i) || win) {
      let val = d, col = given.has(i) ? "#1b1f2e" : "#0f8f7a";
      if (wrong.has(i)) { val = (d % 6) + 1; col = t >= 0.25 ? "#c8243c" : col; }
      if (win && t >= goldAt) col = given.has(i) ? "#3a2a08" : "#6b4a0c";
      g.append(s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 800, "text-anchor": "middle", fill: col }, val));
      if (wrong.has(i) && t >= 0.5) g.append(s("text", { x: X(x) + c - 7, y: Y(y) + 15, "font-size": Math.max(11, c * 0.22), "font-weight": 800, "text-anchor": "end", fill: "#0f8f7a" }, d));
    } else if (loss && t >= 0.4) {
      // the answer, faint, in every square left empty
      g.append(s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 700, "text-anchor": "middle", fill: "#1b1f2e", opacity: 0.28 * span(t, 0.4, 0.8) }, d));
    } else if (pencil.includes(i)) {
      const opts = [d, (d % 6) + 1, ((d + 2) % 6) + 1].sort();
      const pf = Math.max(11, c * 0.21);
      opts.forEach((v) => g.append(s("text", { x: X(x) + c * (0.2 + ((v - 1) % 3) * 0.3), y: Y(y) + c * (0.33 + Math.floor((v - 1) / 3) * 0.36), "font-size": pf, "font-weight": 700, "text-anchor": "middle", fill: "#4a5a7a" }, v)));
    }
  }
  if (sel >= 0) g.append(s("rect", { x: X(sx) + 1, y: Y(sy) + 1, width: c - 2, height: c - 2, rx: 7, fill: "none", stroke: "#12b39a", "stroke-width": 3 }));
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, g);
  if (win && t >= 1.05) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.05, 1.35) } }, "Solved", h("small", {}, "every row, column and box")));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Time", h("small", { style: { color: "#ffd0d6" } }, "2 wrong, the answer shown faintly")));
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 36; i++) if (given.has(i) || mine.has(i)) counts[sol[Math.floor(i / 6)][i % 6]]++;
  return { el: wrap, filled: given.size + mine.size, counts, selDigit: 0 };
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const b = (() => { const { sol, given, mine } = deal(level); const counts = [0, 0, 0, 0, 0, 0, 0]; for (let i = 0; i < 36; i++) if (given.has(i) || mine.has(i)) counts[sol[Math.floor(i / 6)][i % 6]]++; return { counts, filled: given.size + mine.size }; })();
  const fin = state === "win" || state === "loss";
  return {
    name: "Box Six",
    level,
    goal: "Fill the grid: 1 to 6 once in each row, column and box",
    timer: state === "loss" ? 0 : state === "win" ? 0.44 : 0.68,
    info: [h("span", { class: "chip" }, "Filled ", h("b", {}, `${state === "win" ? 36 : b.filled} / 36`)), level === "expert" && !fin ? h("span", { class: "chip warn" }, "Clashes show on Check") : h("span", { class: "chip" }, "Clashes ", h("b", {}, state === "loss" ? 2 : 0))],
    board: (w, hh) => sudoku(state, level, t, w, hh).el,
    dock: () => state === "win" ? result(true, "Solved", "6 × 6, 41 s left", "+188")
      : state === "loss" ? result(false, "Out of time", "31 of 36 squares, 2 wrong", "+84")
      : [pad6(b.counts, 0, level === "easy"), h("div", { class: "row" }, h("div", { class: "btn" }, "Pencil"), level === "expert" ? h("div", { class: "btn" }, "Check") : null, h("div", { class: "btn" }, "Clear"))],
  };
});
