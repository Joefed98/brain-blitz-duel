// Trail · regions with exact crossing counts. The answer path below was checked by hand and by
// the assertions at the bottom (king moves, every square once); the region counts are computed
// from it. Colours from src/polish-logic/trail-redesign.css.
import { btn, T } from "../kit.mjs";

const N = 6, Z = 54, O = 10;
const PATH = [[0, 0], [1, 1], [0, 1], [0, 2], [1, 2], [2, 1], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, 1], [4, 1], [3, 1], [2, 2], [3, 2], [4, 2], [5, 2], [5, 3], [4, 3], [3, 3], [2, 3], [1, 3], [0, 3], [0, 4], [1, 4], [0, 5], [1, 5], [2, 4], [2, 5], [3, 5], [3, 4], [4, 4], [4, 5], [5, 5], [5, 4]];
const region = ([x, y]) => (y >= 3 ? "C" : x <= 2 ? "A" : "B");
const REG = { A: { col: "#E2A04A", lab: [O, -36], name: "Orange" }, B: { col: "#A97BFF", lab: [O + 112, -36], name: "Purple" }, C: { col: "#4D8CFF", lab: [O + 224, -36], name: "Blue" } };
const crossings = (p) => { const c = { A: 0, B: 0, C: 0 }; for (let i = 1; i < p.length; i++) { const a = region(p[i - 1]), b = region(p[i]); if (a !== b) { c[a]++; c[b]++; } } return c; };
const NEED = crossings(PATH);
const GIVEN = [1, 9, 15, 22, 27, 33, 36];
// self-check of the answer: king moves, each square once
PATH.forEach((p, i) => { if (i && Math.max(Math.abs(p[0] - PATH[i - 1][0]), Math.abs(p[1] - PATH[i - 1][1])) !== 1) throw new Error(`trail step ${i + 1}`); });
if (new Set(PATH.map(String)).size !== 36) throw new Error("trail repeats a square");

function board({ path, win = false, bad = null, warn = [] }) {
  const used = crossings(path);
  const at = new Map(path.map((p, i) => [String(p), i + 1]));
  let s = `<svg viewBox="0 -40 ${N * Z + 2 * O} ${N * Z + 2 * O + 40}"><rect width="${N * Z + 2 * O}" height="${N * Z + 2 * O}" rx="12" fill="#123a3e"/>`;
  // region tints
  s += `<rect x="${O}" y="${O}" width="${3 * Z}" height="${3 * Z}" fill="${REG.A.col}" opacity=".16"/><rect x="${O + 3 * Z}" y="${O}" width="${3 * Z}" height="${3 * Z}" fill="${REG.B.col}" opacity=".16"/><rect x="${O}" y="${O + 3 * Z}" width="${6 * Z}" height="${3 * Z}" fill="${REG.C.col}" opacity=".16"/>`;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const n = at.get(String([x, y])), g = GIVEN.includes(PATH.findIndex((p) => p[0] === x && p[1] === y) + 1);
    const X = O + x * Z + Z / 2, Y = O + y * Z + Z / 2;
    const fill = win ? "#f2c75c" : g ? "#fffaf0" : n ? "#d8fff5" : "#3a4352";
    s += `<circle cx="${X}" cy="${Y + 2}" r="21" fill="#00000050"/><circle cx="${X}" cy="${Y}" r="21" fill="${fill}" stroke="${g ? "#d6a640" : n ? "#7fdcc6" : "#2a313d"}" stroke-width="${g ? 3 : 2}"/>`;
  }
  if (path.length > 1) s += `<polyline points="${path.map(([x, y]) => `${O + x * Z + Z / 2},${O + y * Z + Z / 2}`).join(" ")}" fill="none" stroke="${win ? "#f2c75c" : "#2ee6c4"}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/><polyline points="${path.map(([x, y]) => `${O + x * Z + Z / 2},${O + y * Z + Z / 2}`).join(" ")}" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".8"/>`;
  // crossing marks: a short bar where the path crossed a region line
  for (let i = 1; i < path.length; i++) if (region(path[i - 1]) !== region(path[i])) {
    const mx = O + ((path[i - 1][0] + path[i][0]) / 2) * Z + Z / 2, my = O + ((path[i - 1][1] + path[i][1]) / 2) * Z + Z / 2;
    s += `<circle cx="${mx}" cy="${my}" r="7" fill="#fff" stroke="#123a3e" stroke-width="2"/>`;
  }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const idx = PATH.findIndex((p) => p[0] === x && p[1] === y) + 1, n = at.get(String([x, y]));
    const show = GIVEN.includes(idx) ? idx : n;
    if (show) s += `<text x="${O + x * Z + Z / 2}" y="${O + y * Z + Z / 2 + 7}" text-anchor="middle" font-size="19" font-weight="900" fill="#10233a">${show}</text>`;
  }
  // region lines
  s += `<path d="M${O} ${O + 3 * Z}H${O + 6 * Z}M${O + 3 * Z} ${O}V${O + 3 * Z}" stroke="#fff" stroke-width="4" stroke-dasharray="10 6"/>`;
  for (const [r, v] of Object.entries(REG)) {
    const over = used[r] > NEED[r] || warn.includes(r);
    const [lx, ly] = v.lab;
    s += `<rect x="${lx}" y="${ly}" width="104" height="30" rx="9" fill="${over ? T.loss : "#0b1d22"}" stroke="${v.col}" stroke-width="3"/><circle cx="${lx + 15}" cy="${ly + 15}" r="7" fill="${v.col}"/><text x="${lx + 62}" y="${ly + 21}" text-anchor="middle" font-size="16" font-weight="900" fill="${used[r] === NEED[r] && !over ? "#7dffb0" : "#fff"}">⇄ ${used[r]} / ${NEED[r]}</text>`;
  }
  const end = path[path.length - 1];
  if (!win) s += `<circle cx="${O + end[0] * Z + Z / 2}" cy="${O + end[1] * Z + Z / 2}" r="25" fill="none" stroke="${bad ? T.loss : "#2ee6c4"}" stroke-width="3"/>`;
  return s + "</svg>";
}
const CTL = btn("↶ Undo") + btn("⟲ Reset");
const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><path d="M5 22L11 9l6 10 6-13" fill="none" stroke="${T.cat.logic}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5" cy="22" r="2.6" fill="${T.cat.logic}"/></svg>`;

const AVG = [...PATH.slice(0, 5), [1, 3]];
export default {
  id: "trail", name: "Trail", category: "logic", clock: 120, motif, best: 175,
  twist: "Crossing counts",
  goal: "One path from 1 to 36; cross each region’s line exactly as often as its badge says",
  frames: [
    {
      id: "twist", title: "The twist: the board is split into regions, each with a badge “⇄ used / needed”: how many times the path must cross that region’s line. A white dot marks each crossing. Fewer fixed numbers are needed (7, not 10).",
      secondsLeft: 109, status: "5 / 36",
      figure: { value: "5", of: "36", label: "Squares on the path", sub: "Blue region: exactly one crossing" },
      board: board({ path: PATH.slice(0, 5) }), controls: CTL,
    },
    {
      id: "great", title: "Great move: 6 goes up-right and the path stays in the orange region. Blue has one crossing, so it must be entered once and finished in one go.",
      secondsLeft: 96, status: "14 / 36", race: { me: 0.39, rivals: [0.2, 0.33, 0.5] }, score: { label: "You", value: "14/36" },
      figure: { value: "14", of: "36", label: "Squares on the path", sub: "Orange 1 of 3, purple 1 of 4 crossings" },
      board: board({ path: PATH.slice(0, 14) }), controls: CTL,
    },
    {
      id: "average", title: "Average move: 6 straight down. A legal step, but it spends blue’s only crossing; coming back out for the rest of the board would make two.",
      secondsLeft: 104, status: "6 / 36",
      figure: { value: "6", of: "36", label: "Squares on the path", sub: "Blue’s one crossing is spent too early" },
      board: board({ path: AVG, warn: ["C"], bad: true }), toast: { text: "Blue allows one crossing: you’d have to leave", tone: "bad" }, controls: CTL,
    },
    {
      id: "win", title: "Win: one path through all 36, every badge exact. The path turns gold as today, and the board’s edge lights gold.",
      secondsLeft: 52, status: "36 / 36", finish: "win", score: { label: "Best", value: 191 },
      figure: { value: "36", of: "36", label: "Trail complete", sub: "No undo: full clean bonus" },
      board: board({ path: PATH, win: true }), controls: CTL,
    },
    {
      id: "loss", title: "Loss: after the average line the path left blue again (2 of 1), undid, and ran out of time. Today’s loss look: the break ringed red.",
      secondsLeft: 0, status: "23 / 36", finish: "loss",
      figure: { value: "23", of: "36", label: "Squares on the path", sub: "Blue crossed twice: one too many" },
      board: board({ path: [...AVG, [2, 2], [2, 1], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [5, 1], [4, 1], [3, 1], [3, 2], [4, 2], [5, 2], [5, 3], [4, 3], [3, 3], [2, 3]], bad: true }), controls: CTL,
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): the solution path with its crossing dots and every badge met.",
      reveal: {
        score: 191, tier: "Clean path", detail: "150 + 21 speed + 20 clean path",
        summary: ["36 of 36", "0 undos", "3 badges exact"],
        board: board({ path: PATH }),
        legend: ["White dot · a crossing", "Badge · crossings used / needed"],
      },
    },
  ],
};
