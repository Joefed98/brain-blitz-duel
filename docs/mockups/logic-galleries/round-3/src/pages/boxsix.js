// title: Box Six, Killer (mockup)
// Box Six as Killer Sudoku: the same 6 × 6 with 2 × 3 boxes, plus dashed cages, each with its sum in its top-left
// corner; digits never repeat inside a cage. Easy: small cages and some given digits; Expert: big cages and none.
// Cages are grown on a seeded valid fill, so every sum matches a real solution (uniqueness not checked).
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
    return h("div", { class: "btn sm" + (d === sel ? " on" : "") + (done && !hideDone ? " dim" : ""), style: done && hideDone ? { visibility: "hidden" } : { flexDirection: "column", gap: "1px", height: "56px", fontSize: "23px" } },
      h("span", { style: { lineHeight: "25px" } }, d), h("span", { style: { fontSize: "11px", lineHeight: "12px", fontWeight: 600, color: "var(--jz-text-3)" } }, `${6 - counts[d]} left`));
  }));
}
const LV = {
  easy: { size: [2, 2], givens: 8, mine: 6, seed: 4 },
  normal: { size: [2, 3], givens: 3, mine: 8, seed: 6 },
  hard: { size: [2, 4], givens: 1, mine: 7, seed: 8 },
  expert: { size: [3, 5], givens: 0, mine: 6, seed: 12 },
};

function cages(sol, seed, [lo, hi]) {
  const r = rng(seed);
  const own = new Array(36).fill(-1);
  const list = [];
  const order = [...Array(36).keys()];
  for (let i = 35; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  // start from the top-left so cages read in order, growing into free neighbours with digits not yet in the cage
  for (let start = 0; start < 36; start++) {
    if (own[start] !== -1) continue;
    const id = list.length, cells = [start], digits = new Set([sol[Math.floor(start / 6)][start % 6]]);
    own[start] = id;
    const want = lo + Math.floor(r() * (hi - lo + 1));
    while (cells.length < want) {
      const opts = [];
      for (const c of cells) {
        const y = Math.floor(c / 6), x = c % 6;
        for (const [dy, dx] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
          const yy = y + dy, xx = x + dx;
          if (yy < 0 || yy > 5 || xx < 0 || xx > 5) continue;
          const n = yy * 6 + xx;
          if (own[n] === -1 && !digits.has(sol[yy][xx])) opts.push(n);
        }
      }
      if (!opts.length) break;
      const n = opts[Math.floor(r() * opts.length)];
      own[n] = id; cells.push(n); digits.add(sol[Math.floor(n / 6)][n % 6]);
    }
    cells.sort((a, b) => a - b);
    list.push({ cells, sum: cells.reduce((a, c) => a + sol[Math.floor(c / 6)][c % 6], 0) });
  }
  return { own, list };
}

function deal(level) {
  const L = LV[level];
  const sol = grid6(L.seed + 100);
  const cg = cages(sol, L.seed * 13 + 5, L.size);
  const given = pickCells(L.seed * 7 + 1, L.givens);
  const mine = pickCells(L.seed * 11 + 3, L.mine, given);
  return { sol, cg, given, mine };
}

// a small drawn tick (no font glyph needed)
const tick = (x, y, k, col) => s("path", { d: `M${x} ${y}l${k * 0.35} ${k * 0.35} l${k * 0.65} ${-k * 0.7}`, fill: "none", stroke: col, "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" });

function killer(state, level, t, w, hgt) {
  const { sol, cg, given, mine } = deal(level);
  const win = state === "win", loss = state === "loss";
  const bandGap = 0, trayPad = 9;
  const c = cellFor(6, 6, w, hgt, { pad: 8, max: 66, min: 40, extraW: bandGap + 2 * trayPad, extraH: 2 * bandGap + 2 * trayPad });
  const bw = 6 * c + bandGap + 2 * trayPad, bh = 6 * c + 2 * bandGap + 2 * trayPad;
  const X = (x) => trayPad + x * c + (x >= 3 ? bandGap : 0);
  const Y = (y) => trayPad + y * c + Math.floor(y / 2) * bandGap;
  const g = svgBoard(bw, bh, TILE_DEFS(),
    s("rect", { x: 0, y: 0, width: bw, height: bh, rx: 16, fill: "url(#tray)" }),
    s("rect", { x: 0.5, y: 0.5, width: bw - 1, height: bh - 1, rx: 15.5, fill: "none", stroke: "rgb(46 211 183 / 0.35)" }),
  );
  const filled = (i) => win || given.has(i) || mine.has(i);
  const empties = [];
  for (let i = 0; i < 36; i++) if (!filled(i)) empties.push(i);
  const sel = win || loss ? -1 : empties[Math.floor(empties.length / 2)];
  const selCage = sel >= 0 ? cg.own[sel] : -1;
  const wrong = loss ? new Set([...mine].slice(0, 2)) : new Set();
  // when each cage completes on a win: in reading order of its first square
  const nC = cg.list.length;
  const cageAt = (k) => 0.1 + (k / nC) * 0.85;
  const sweepAt = (x, y) => 1.05 + (x + y) * 0.05;
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const i = y * 6 + x;
    let fill = "tile";
    if (win && t >= sweepAt(x, y)) fill = "tileGold";
    else if (wrong.has(i) && t >= 0.25) fill = "tileBad";
    else if (i === sel) fill = "tileSel";
    else if (selCage >= 0 && cg.own[i] === selCage) fill = "tileTint";
    // flat squares on one lit board (cages need unbroken lines between squares)
    g.append(s("rect", { x: X(x), y: Y(y), width: c, height: c, fill: `url(#${fill})` }));
  }
  g.append(s("rect", { x: trayPad, y: trayPad, width: 6 * c, height: 6 * c * 0.16, fill: "url(#sheen)", opacity: 0.35 }));
  for (let k = 1; k < 6; k++) {
    const box = { x: k === 3, y: k % 2 === 0 };
    g.append(s("line", { x1: X(k), y1: trayPad, x2: X(k), y2: trayPad + 6 * c, stroke: box.x ? "#26304a" : "#cbbf9f", "stroke-width": box.x ? 3 : 1 }));
    g.append(s("line", { x1: trayPad, y1: Y(k), x2: trayPad + 6 * c, y2: Y(k), stroke: box.y ? "#26304a" : "#cbbf9f", "stroke-width": box.y ? 3 : 1 }));
  }
  g.append(s("rect", { x: trayPad, y: trayPad, width: 6 * c, height: 6 * c, rx: 6, fill: "none", stroke: "#26304a", "stroke-width": 3 }));
  // cage outlines: dashed, inset, corners joined (convex corners pulled in, concave ones pushed out)
  const d = Math.max(4, c * 0.085);
  const same = (y, x, yy, xx) => yy >= 0 && yy < 6 && xx >= 0 && xx < 6 && cg.own[y * 6 + x] === cg.own[yy * 6 + xx];
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const k = cg.own[y * 6 + x];
    const hot = k === selCage;
    const done = win && t >= cageAt(k);
    const col = done ? "#a8843e" : hot ? "#0f9e88" : "#46506c";
    const sw = hot || done ? 2.4 : 1.8;
    const x0 = X(x), x1 = X(x) + c, y0 = Y(y), y1 = Y(y) + c;
    const ext = (side, diag) => (!side ? d : diag ? -d : 0);
    const line = (ax, ay, bx, by) => g.append(s("line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: col, "stroke-width": sw, "stroke-dasharray": "5 3", "stroke-linecap": "butt" }));
    const L = same(y, x, y, x - 1), R = same(y, x, y, x + 1), U = same(y, x, y - 1, x), D = same(y, x, y + 1, x);
    if (!U) line(x0 + ext(L, same(y, x, y - 1, x - 1)), y0 + d, x1 - ext(R, same(y, x, y - 1, x + 1)), y0 + d);
    if (!D) line(x0 + ext(L, same(y, x, y + 1, x - 1)), y1 - d, x1 - ext(R, same(y, x, y + 1, x + 1)), y1 - d);
    if (!L) line(x0 + d, y0 + ext(U, same(y, x, y - 1, x - 1)), x0 + d, y1 - ext(D, same(y, x, y + 1, x - 1)));
    if (!R) line(x1 - d, y0 + ext(U, same(y, x, y - 1, x + 1)), x1 - d, y1 - ext(D, same(y, x, y + 1, x + 1)));
  }
  // digits, then the sums on top
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const i = y * 6 + x, v = sol[y][x];
    const cx = X(x) + c / 2, cy = Y(y) + c / 2 + c * 0.05, fs = c * 0.46;
    if (filled(i)) {
      let val = v, col = given.has(i) ? "#1b1f2e" : "#0f8f7a";
      if (wrong.has(i)) { val = (v % 6) + 1; if (t >= 0.25) col = "#c8243c"; }
      if (win && t >= sweepAt(x, y)) col = "#5a3e08";
      g.append(s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 800, "text-anchor": "middle", fill: col }, val));
      if (wrong.has(i) && t >= 0.5) g.append(s("text", { x: X(x) + c - 8, y: Y(y) + c - 8, "font-size": Math.max(11, c * 0.22), "font-weight": 800, "text-anchor": "end", fill: "#0f8f7a" }, v));
    } else if (loss && t >= 0.4) {
      g.append(s("text", { x: cx, y: cy + fs * 0.36, "font-size": fs, "font-weight": 700, "text-anchor": "middle", fill: "#1b1f2e", opacity: 0.28 * span(t, 0.4, 0.8) }, v));
    }
  }
  const sf = Math.max(12, Math.min(16, c * 0.25));
  cg.list.forEach((q, k) => {
    const i = q.cells[0], x = i % 6, y = Math.floor(i / 6);
    const done = win && t >= cageAt(k);
    const bad = loss && t >= 0.6 && q.cells.some((n) => wrong.has(n));
    const label = String(q.sum);
    const lw = label.length * sf * 0.62 + 7 + (done ? sf : 0);
    const lx = X(x) + d - 2, ly = Y(y) + d - 2;
    g.append(s("rect", { x: lx + 0.5, y: ly + 1.5, width: lw, height: sf + 4, rx: 4, fill: "rgb(40 30 10 / 0.18)" }));
    g.append(s("rect", { x: lx, y: ly, width: lw, height: sf + 4, rx: 4, fill: done ? "#e2c07a" : bad ? "var(--jz-loss)" : k === selCage ? "#0f9e88" : "#f5efe0" }));
    g.append(s("text", { x: lx + 3, y: ly + sf * 0.95, "font-size": sf, "font-weight": 800, fill: done ? "#2a1d05" : bad || k === selCage ? "#fff" : "#3b4663" }, label));
    if (done) g.append(tick(lx + 3 + label.length * sf * 0.62 + 1, ly + sf * 0.55, sf * 0.8, "#2a1d05"));
  });
  if (sel >= 0) g.append(s("rect", { x: X(sel % 6) + 1, y: Y(Math.floor(sel / 6)) + 1, width: c - 2, height: c - 2, rx: 4, fill: "none", stroke: "#12b39a", "stroke-width": 3 }));
  const wrap = h("div", { class: "board", style: { width: bw + "px", height: bh + "px" } }, g);
  if (win && t >= 1.55) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "linear-gradient(180deg,#fff3cf,#e2c07a)", color: "#2a1d05", boxShadow: "0 8px 24px rgb(0 0 0 / 0.45)", opacity: span(t, 1.55, 1.85) } }, "Solved", h("small", {}, `all ${nC} cages add up`)));
  if (loss && t >= 0.9) wrap.append(h("div", { class: "banner", style: { top: "50%", background: "rgb(20 8 14 / 0.92)", color: "var(--jz-loss)", border: "2px solid var(--jz-loss)", opacity: span(t, 0.9, 1.2) } }, "Out of time", h("small", { style: { color: "#ffd0d6" } }, "the answer shown faintly")));
  return wrap;
}

page((state, t) => {
  const level = LEVELS.includes(state) ? state : "normal";
  const { sol, cg, given, mine } = deal(level);
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 36; i++) if (given.has(i) || mine.has(i)) counts[sol[Math.floor(i / 6)][i % 6]]++;
  const fin = state === "win" || state === "loss";
  // the selected square's cage, for the info row
  const empties = []; for (let i = 0; i < 36; i++) if (!given.has(i) && !mine.has(i)) empties.push(i);
  const sel = empties[Math.floor(empties.length / 2)];
  const q = cg.list[cg.own[sel]];
  const inSum = q.cells.filter((n) => given.has(n) || mine.has(n)).reduce((a, n) => a + sol[Math.floor(n / 6)][n % 6], 0);
  return {
    name: "Box Six",
    sub: "Logic, Killer",
    level,
    goal: "1 to 6 once in every row, column and box; each cage adds to its sum",
    timer: state === "loss" ? 0 : state === "win" ? 0.4 : 0.66,
    // in play the chips; at the finish the banner and the result strip carry the figures, each once
    info: fin ? null
      : [h("span", { class: "chip" }, "Filled ", h("b", {}, `${given.size + mine.size} / 36`)), h("span", { class: "chip gold" }, "This cage ", h("b", {}, `${inSum} of ${q.sum}`), h("span", { style: { marginLeft: "-5px" } }, `, ${q.cells.length} squares`))],
    board: (w, hh) => killer(state, level, t, w, hh),
    dock: () => state === "win" ? result(true, "Solved", "no mistakes, 36 s left", "+190")
      : state === "loss" ? result(false, "Not solved", "2 wrong squares, 2 cages broken", "+78")
      : [pad6(counts, 0, level === "easy"), h("div", { class: "row" }, h("div", { class: "btn" }, "Pencil"), level === "expert" ? h("div", { class: "btn" }, "Check") : null, h("div", { class: "btn" }, "Clear"))],
  };
});
