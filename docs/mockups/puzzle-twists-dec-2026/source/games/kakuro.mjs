// Kakuro · a limited supply of a few digits across the whole grid. The grid was found by search
// (README): 12 answers with today's rules, exactly one with "no 2s, one 6".
// Colours from src/polish-number/redesign.css.
import { btn, T } from "../kit.mjs";

const L = ["XXXXXX", "XWWXWW", "XWWWWW", "XXWWWX", "XWWWWW", "XWWXWW"];
const SOL = { "1,1": 1, "1,2": 9, "1,4": 1, "1,5": 4, "2,1": 5, "2,2": 7, "2,3": 3, "2,4": 8, "2,5": 9, "3,2": 8, "3,3": 7, "3,4": 9, "4,1": 7, "4,2": 6, "4,3": 5, "4,4": 4, "4,5": 3, "5,1": 1, "5,2": 3, "5,4": 7, "5,5": 4 };
// clue cells: [y, x, across, down]
const RUNS = [
  { d: "a", y: 1, x: 0, sum: 10, cells: [[1, 1], [1, 2]] }, { d: "a", y: 1, x: 3, sum: 5, cells: [[1, 4], [1, 5]] },
  { d: "a", y: 2, x: 0, sum: 32, cells: [[2, 1], [2, 2], [2, 3], [2, 4], [2, 5]] }, { d: "a", y: 3, x: 1, sum: 24, cells: [[3, 2], [3, 3], [3, 4]] },
  { d: "a", y: 4, x: 0, sum: 25, cells: [[4, 1], [4, 2], [4, 3], [4, 4], [4, 5]] }, { d: "a", y: 5, x: 0, sum: 4, cells: [[5, 1], [5, 2]] },
  { d: "a", y: 5, x: 3, sum: 11, cells: [[5, 4], [5, 5]] }, { d: "d", y: 0, x: 1, sum: 6, cells: [[1, 1], [2, 1]] },
  { d: "d", y: 3, x: 1, sum: 8, cells: [[4, 1], [5, 1]] }, { d: "d", y: 0, x: 2, sum: 33, cells: [[1, 2], [2, 2], [3, 2], [4, 2], [5, 2]] },
  { d: "d", y: 1, x: 3, sum: 15, cells: [[2, 3], [3, 3], [4, 3]] }, { d: "d", y: 0, x: 4, sum: 29, cells: [[1, 4], [2, 4], [3, 4], [4, 4], [5, 4]] },
  { d: "d", y: 0, x: 5, sum: 13, cells: [[1, 5], [2, 5]] }, { d: "d", y: 3, x: 5, sum: 7, cells: [[4, 5], [5, 5]] },
];
const SUPPLY = { 2: 0, 6: 1 };
const Z = 56;

function board({ vals, sel = null, bad = [], win = false, wrong = [] }) {
  let s = `<svg viewBox="0 0 ${6 * Z + 12} ${6 * Z + 12}"><defs><linearGradient id="clue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#17442c"/><stop offset="1" stop-color="#0f3220"/></linearGradient></defs><rect width="${6 * Z + 12}" height="${6 * Z + 12}" rx="12" fill="#0b1d14"/>`;
  const clueAt = {};
  for (const r of RUNS) { const k = `${r.y},${r.x}`; (clueAt[k] ??= {})[r.d] = r; }
  const runState = (r) => {
    const v = r.cells.map(([y, x]) => vals[`${y},${x}`]);
    if (v.some((d) => !d)) return bad.includes(r) ? "bad" : "";
    return v.reduce((a, b) => a + b, 0) === r.sum ? "ok" : "bad";
  };
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    const X = 6 + x * Z, Y = 6 + y * Z, k = `${y},${x}`;
    if (L[y][x] === "W") {
      const v = vals[k], isWrong = wrong.includes(k);
      s += `<rect x="${X + 2}" y="${Y + 2}" width="${Z - 4}" height="${Z - 4}" rx="5" fill="${win ? "#f2d27a" : isWrong ? "#ffd9de" : "#f6f1e3"}" ${sel === k ? `stroke="${T.cyan}" stroke-width="3.5"` : ""}/>`;
      if (v) s += `<text x="${X + Z / 2}" y="${Y + Z / 2 + 10}" text-anchor="middle" font-size="28" font-weight="900" fill="${isWrong ? "#b3122e" : "#10233a"}">${v}</text>`;
      continue;
    }
    const c = clueAt[k];
    if (!c) { s += `<rect x="${X + 2}" y="${Y + 2}" width="${Z - 4}" height="${Z - 4}" rx="5" fill="#081a10"/>`; continue; }
    s += `<rect x="${X + 2}" y="${Y + 2}" width="${Z - 4}" height="${Z - 4}" rx="5" fill="url(#clue)"/><line x1="${X + 4}" y1="${Y + 4}" x2="${X + Z - 4}" y2="${Y + Z - 4}" stroke="#2f6b49" stroke-width="1.5"/>`;
    const col = (r) => { const st = runState(r); return st === "ok" ? "#7dffb0" : st === "bad" ? "#ff8a98" : "#d7f5e2"; };
    if (c.a) s += `<text x="${X + Z - 7}" y="${Y + 22}" text-anchor="end" font-size="17" font-weight="800" fill="${col(c.a)}">${c.a.sum}</text>`;
    if (c.d) s += `<text x="${X + 7}" y="${Y + Z - 8}" font-size="17" font-weight="800" fill="${col(c.d)}">${c.d.sum}</text>`;
  }
  return s + "</svg>";
}
function pad(vals) {
  const used = {}; for (const v of Object.values(vals)) used[v] = (used[v] ?? 0) + 1;
  const key = (d) => {
    if (!(d in SUPPLY)) return btn(String(d), { style: "font-size:22px" });
    const left = SUPPLY[d] - (used[d] ?? 0);
    return btn(`${d}<small style="color:${left > 0 ? "#7dffb0" : "#ff8a98"}">${SUPPLY[d] === 0 ? "none" : `${left} left`}</small>`, { style: "font-size:22px;flex-direction:column;gap:0;box-shadow:inset 0 0 0 2px #2f6b49", off: left <= 0 });
  };
  return [1, 2, 3, 4, 5].map(key).join("") + btn("Notes", { style: "font-size:14px" }) + `<div style="flex-basis:100%;height:0"></div>` + [6, 7, 8, 9].map(key).join("") + btn("Clear", { style: "font-size:14px;flex:2" });
}
const pick = (keys) => Object.fromEntries(keys.map((k) => [k, SOL[k]]));
const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><rect x="3" y="3" width="22" height="22" rx="3" fill="none" stroke="${T.cat.number}" stroke-width="2.4"/><path d="M3 3l9 9M14 3v22M3 14h22" stroke="${T.cat.number}" stroke-width="2"/></svg>`;

const EARLY = ["1,1", "2,1", "1,2", "2,2", "1,4", "1,5", "2,5"];
const GREAT = { ...pick([...EARLY, "3,2", "4,2", "5,2", "5,1", "4,1"]) };
const AVG = { ...pick(EARLY), "4,5": 6, "5,5": 1 };
export default {
  id: "kakuro", name: "Kakuro", category: "number", clock: 120, motif, best: 174,
  twist: "Limited digits",
  goal: "Every run adds to its clue; no digit twice in a run",
  frames: [
    {
      id: "twist", title: "The twist: a few digits come in a limited supply for the whole grid, shown on their keys (here: no 2s, one 6). Every other digit is free as today.",
      secondsLeft: 101, status: "7 / 21",
      figure: { value: "1", label: "Six for the whole grid", sub: "And no 2s at all" },
      board: board({ vals: pick(EARLY), sel: "4,5" }), controls: pad(pick(EARLY)),
    },
    {
      id: "great", title: "Great move: the one 6 goes where the 33 column and the 25 row cross, the only square that can’t do without it.",
      secondsLeft: 82, status: "12 / 21", race: { me: 0.57, rivals: [0.3, 0.45, 0.6] }, score: { label: "You", value: "12/21" },
      figure: { value: "0", label: "Sixes left", sub: "Spent where both runs need it" },
      board: board({ vals: GREAT, sel: "4,3" }), controls: pad(GREAT),
    },
    {
      id: "average", title: "Average move: 6 and 1 make the 7 at the bottom right. Both digits are legal there, but it spends the only 6 and the grid can no longer be finished.",
      secondsLeft: 88, status: "9 / 21",
      figure: { value: "0", label: "Sixes left", sub: "The 33 column still needs a 6" },
      board: board({ vals: AVG, sel: "5,5" }), toast: { text: "That was the only 6", tone: "bad" }, controls: pad(AVG),
    },
    {
      id: "win", title: "Win: every run adds up, the 6 used once and no 2 anywhere. The grid turns gold as today, and the board’s edge lights gold.",
      secondsLeft: 44, status: "21 / 21", finish: "win", score: { label: "Best", value: 190 },
      figure: { value: "21", of: "21", label: "Squares right", sub: "No digit broke a rule: full clean bonus" },
      board: board({ vals: SOL, win: true }), controls: pad(SOL),
    },
    {
      id: "loss", title: "Loss: the average line. The 6 stayed in the corner, the 33 column could not add up without it, and the clock ran out.",
      secondsLeft: 0, status: "14 / 21", finish: "loss",
      figure: { value: "12", of: "21", label: "Right at the buzzer", sub: "The 6 was spent in the wrong run" },
      board: board({ vals: { ...AVG, "3,2": 8, "2,3": 3, "3,3": 7, "3,4": 9, "2,4": 8, "4,4": 4, "5,4": 7 }, wrong: ["4,5", "5,5"], bad: [RUNS[9]] }), controls: pad(AVG),
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): the solution, with the limited digits ringed so the player sees where the supply went.",
      reveal: {
        score: 190, tier: "Clean grid", detail: "150 + 20 speed + 20 clean grid",
        summary: ["21 of 21 right", "0 rule breaks", "6 used once"],
        board: board({ vals: SOL, sel: "4,2" }),
        legend: ["Ringed · the one 6", "No 2s anywhere"],
      },
    },
  ],
};
