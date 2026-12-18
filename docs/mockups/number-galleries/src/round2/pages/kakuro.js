// title: Kakuro: round 2
// Round 2: round 1’s Kakuro on today’s gradient; the run you’re in is named by what it still needs, so its clue shows
// once (on the grid) and no digit on the grid is repeated in the figure.
// round-2/kakuro.html?s=easy|normal|hard|expert|clue|notes|win|loss  (&t=seconds freezes the finish)
// Grids are real fills (every run 2–9 squares, no digit twice in a run). Tap a clue to see the digit sets that
// can make it, with the sets your digits already rule out struck through. Pencil notes sit in a clear 3 × 3.
document.head.append(h("style", {}, `
.kk { display: grid; gap: 2px; padding: 2px; background: #0b1d14; border-radius: 10px; box-shadow: 0 8px 24px #0009; }
.kk-c { position: relative; border-radius: 4px; }
.kk-b { background: linear-gradient(135deg, #17442c, #0f3220); }
.kk-b svg { position: absolute; inset: 0; }
.kk-b .a, .kk-b .d { position: absolute; font-weight: 800; color: #d7f5e2; line-height: 1; }
.kk-b .a { right: 4px; top: 4px; }
.kk-b .d { left: 4px; bottom: 4px; }
.kk-b.tap { box-shadow: inset 0 0 0 3px var(--jz-gold); }
.kk-b .bad { color: #ff8a98; }
.kk-b .good { color: #7dffb0; }
.kk-w { background: #f6f1e3; display: grid; place-items: center; font-weight: 800; color: #10233a; }
.kk-w.run { background: #dff4fb; }
.kk-w.sel { box-shadow: inset 0 0 0 3px var(--jz-cyan); background: #c9eefa; }
.kk-w.lit { background: linear-gradient(170deg, #fff3cf, #f1d58f); box-shadow: inset 0 0 0 2px #c99a3c; }
.kk-w.wrong { background: #ffe0e4; color: #b81c33; }
.kk-w .tag { position: absolute; right: 2px; bottom: 1px; font-size: 12px; line-height: 13px; font-weight: 800; color: #0d7a3a; }
.kk-w .ghost { color: #8a96ad; font-weight: 700; }
.kk-n { position: absolute; inset: 3px; display: grid; grid-template-columns: repeat(3, 1fr); grid-template-rows: repeat(3, 1fr); }
.kk-n span { display: grid; place-items: center; font-weight: 700; color: #2d5fa8; line-height: 1; }
.set { display: inline-flex; gap: 3px; word-spacing: 4px; padding: 2px 8px; border-radius: 8px; background: var(--jz-surface-2); font-weight: 800; color: var(--jz-text); font-size: 15px; }
.set.out { background: transparent; color: var(--jz-text-3); text-decoration: line-through; text-decoration-color: var(--jz-loss); box-shadow: inset 0 0 0 1px #2a3866; }
`));

const GRIDS = {
  easy: [[0,0,0,0,0],[0,9,1,6,2],[0,7,2,1,8],[0,4,3,7,5],[0,0,4,8,0]],
  normal: [[0,0,0,0,0,0],[0,1,8,9,2,6],[0,5,2,1,3,8],[0,6,5,0,0,0],[0,9,1,8,5,6],[0,2,3,6,8,1]],
  hard: [[0,0,0,0,0,0,0],[0,0,9,3,0,7,8],[0,0,8,4,0,2,1],[0,2,7,5,3,1,0],[0,4,1,2,9,3,5],[0,7,6,0,0,6,1]],
  expert: [[0,0,0,0,0,0,0],[0,0,8,4,5,1,0],[0,0,6,5,7,8,4],[0,2,7,9,1,5,8],[0,6,9,1,0,2,6],[0,7,1,8,6,4,9],[0,3,2,6,8,9,0]],
};

function runsOf(g) {
  const R = g.length, C = g[0].length, out = [];
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    if (!g[r][c]) continue;
    if (!g[r][c - 1]) { const cells = []; for (let k = c; k < C && g[r][k]; k++) cells.push([r, k]); out.push({ dir: "a", clue: [r, c - 1], cells }); }
    if (!g[r - 1] || !g[r - 1][c]) { const cells = []; for (let k = r; k < R && g[k][c]; k++) cells.push([k, c]); out.push({ dir: "d", clue: [r - 1, c], cells }); }
  }
  for (const ru of out) ru.sum = ru.cells.reduce((a, [r, c]) => a + g[r][c], 0);
  return out;
}
// every set of n different digits 1–9 adding to sum
function sets(sum, n, from = 1) {
  if (n === 0) return sum === 0 ? [[]] : [];
  const out = [];
  for (let d = from; d <= 9; d++) if (d <= sum) for (const rest of sets(sum - d, n - 1, d + 1)) out.push([d, ...rest]);
  return out;
}

page((st, t) => {
  const lvl = st === "clue" || st === "win" || st === "loss" ? "normal" : st === "notes" ? "hard" : st;
  const g = GRIDS[lvl] || GRIDS.normal;
  const R = g.length, C = g[0].length;
  const runs = runsOf(g);
  const whites = [];
  g.forEach((row, r) => row.forEach((v, c) => v && whites.push([r, c])));
  const key = (r, c) => r + "," + c;
  // what the player has written: a fixed share of squares, chosen by a seeded draw
  const R1 = rng({ easy: 4, normal: 8, hard: 12, expert: 21 }[lvl]);
  const share = { easy: 0.45, normal: 0.5, hard: 0.42, expert: 0.4 }[lvl];
  const entry = new Map();
  for (const [r, c] of whites) if (R1() < share) entry.set(key(r, c), g[r][c]);
  const win = st === "win", loss = st === "loss";
  if (win) for (const [r, c] of whites) entry.set(key(r, c), g[r][c]);
  const wrong = new Map();
  if (loss) { wrong.set("2,4", 6); wrong.set("4,2", 2); entry.set("2,4", 6); entry.set("4,2", 2); }
  // pencil notes: a few empty squares, each with its candidates (the true digit among them)
  const notes = new Map();
  const R2 = rng(77);
  const empties = whites.filter(([r, c]) => !entry.has(key(r, c)));
  const nNotes = st === "notes" ? 6 : win || loss ? 0 : 2;
  for (const [r, c] of empties.slice(0, nNotes)) {
    const set = new Set([g[r][c]]);
    while (set.size < 2 + Math.floor(R2() * 3)) set.add(1 + Math.floor(R2() * 9));
    notes.set(key(r, c), [...set].sort());
  }
  // the selected square (first empty without notes) and its across run; on the clue page, a tapped clue
  const selCell = !win && !loss && st !== "clue" ? empties.find(([r, c]) => !notes.has(key(r, c))) : null;
  const tapRun = st === "clue" ? runs.find((ru) => ru.dir === "a" && ru.sum === 11) : null;
  const selRun = tapRun || (selCell ? runs.find((ru) => ru.dir === "a" && ru.cells.some(([r, c]) => r === selCell[0] && c === selCell[1])) : null);
  const inRun = new Set(selRun ? selRun.cells.map(([r, c]) => key(r, c)) : []);

  let fig;
  if (win) fig = { label: "Every run adds up", value: "Solved", tone: "gold", working: [h("span", { class: "ok" }, "✓"), "no digit twice in any run"] };
  else if (loss) fig = { label: "Time’s up", value: `${runs.length - 4} of ${runs.length}`, tone: "loss", working: [h("span", { class: "no" }, "✕"), "two wrong digits break four runs"] };
  else if (tapRun) {
    const all = sets(tapRun.sum, tapRun.cells.length);
    const placed = tapRun.cells.map(([r, c]) => entry.get(key(r, c))).filter(Boolean);
    // a set is out when a digit already written in the run isn’t in it
    const out = (s0) => placed.some((d) => !s0.includes(d));
    fig = { label: `Clue ${tapRun.sum} across, ${tapRun.cells.length} squares: the sets`, value: `${tapRun.sum} in ${tapRun.cells.length}`, working: all.map((s0) => h("span", { class: "set" + (out(s0) ? " out" : "") }, s0.join(" "))) };
  } else if (selRun) {
    const got = selRun.cells.map(([r, c]) => entry.get(key(r, c))).filter(Boolean);
    const sum = got.reduce((a, b) => a + b, 0);
    fig = { label: "This across run", value: `${selRun.sum - sum} to go`, working: [`in ${selRun.cells.length - got.length} ${selRun.cells.length - got.length === 1 ? "square" : "squares"}, no digit twice`] };
  } else fig = { label: "Across run", value: "–", working: [""] };

  const pencil = st === "notes";
  return {
    name: "Kakuro",
    level: lvl,
    goal: "Every run adds to its clue",
    chips: win || loss ? [] : [h("span", { class: "chip" }, `${entry.size} of ${whites.length}`)],
    timer: win ? 0.45 : loss ? 0 : 0.6,
    fig,
    dock: () => {
      if (win) return result(true, "No mistakes", "1 min 12 s left", "+194");
      if (loss) return result(false, "Time’s up", "Right squares still count", "+112");
      const k = (x, cls = "") => h("div", { class: "btn sm " + cls, style: { height: "46px" } }, x);
      return [
        h("div", { class: "row" }, k("1"), k("2"), k("3"), k("4"), k("5"), k("✎ Notes", pencil ? "on" : "")),
        h("div", { class: "row" }, k("6"), k("7"), k("8"), k("9"), k("⌫"), k("Undo")),
      ];
    },
    board: (sw, sh) => {
      const cell = Math.floor(Math.min(62, (sw - 24 - (C - 1) * 2) / C, (sh - 20 - (R - 1) * 2) / R));
      const grid = h("div", { class: "board kk", style: { gridTemplateColumns: `repeat(${C}, ${cell}px)`, gridTemplateRows: `repeat(${R}, ${cell}px)` } });
      const clueFs = Math.round(clamp(cell * 0.26, 12, 16));
      const lit = win ? clamp(t / 1.2, 0, 1) : 1;
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        if (!g[r][c]) {
          const a = runs.find((ru) => ru.dir === "a" && ru.clue[0] === r && ru.clue[1] === c);
          const d = runs.find((ru) => ru.dir === "d" && ru.clue[0] === r && ru.clue[1] === c);
          const el = h("div", { class: "kk-c kk-b" + (tapRun && (d === tapRun || a === tapRun) ? " tap" : "") });
          if (a || d) {
            const sv = s("svg", { viewBox: "0 0 10 10", preserveAspectRatio: "none" });
            sv.append(s("line", { x1: 0, y1: 0, x2: 10, y2: 10, stroke: "#0a2416", "stroke-width": 0.5 }));
            el.append(sv);
            const broken = (ru) => loss && ru.cells.some(([rr, cc]) => wrong.has(key(rr, cc)));
            if (a) el.append(h("span", { class: "a" + (broken(a) ? " bad" : win ? " good" : ""), style: { fontSize: clueFs + "px" } }, a.sum));
            if (d) el.append(h("span", { class: "d" + (broken(d) ? " bad" : win ? " good" : ""), style: { fontSize: clueFs + "px" } }, d.sum));
          } else el.style.background = "#081a10";
          grid.append(el);
          continue;
        }
        const kk = key(r, c);
        const v = entry.get(kk);
        const isSel = selCell && selCell[0] === r && selCell[1] === c;
        const isLit = win && (r + c) / (R + C) <= lit;
        const cls = "kk-c kk-w" + (isSel ? " sel" : inRun.has(kk) ? " run" : "") + (isLit ? " lit" : "") + (wrong.has(kk) ? " wrong" : "");
        const el = h("div", { class: cls, style: { fontSize: Math.round(cell * 0.46) + "px" } });
        if (v) el.append(String(v));
        else if (loss) el.append(h("span", { class: "ghost" }, String(g[r][c])));
        else if (notes.has(kk)) {
          const n = h("div", { class: "kk-n" });
          const fs = Math.max(11, Math.round(cell * 0.24));
          for (let d = 1; d <= 9; d++) n.append(h("span", { style: { fontSize: fs + "px" } }, notes.get(kk).includes(d) ? String(d) : ""));
          el.append(n);
        }
        if (wrong.has(kk)) el.append(h("span", { class: "tag" }, String(g[r][c])));
        grid.append(el);
      }
      return grid;
    },
  };
});
