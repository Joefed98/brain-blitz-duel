// Heave · the gold crate becomes a pressure-plate crate. Colours from src/puzzles/pushRoomArt.tsx.
import { btn, T } from "../kit.mjs";

const MAP = [
  "#########",
  "#o..#..o#",
  "#...S...#",
  "#...#...#",
  "#...#...#",
  "#P..#..o#",
  "#...#...#",
  "#o..#.o.#",
  "#########",
];
const Z = 40;
function tile(x, y, ch) {
  const X = x * Z, Y = y * Z;
  if (ch === "#") return `<rect x="${X}" y="${Y}" width="${Z}" height="${Z}" fill="#9b412a"/><rect x="${X}" y="${Y}" width="${Z}" height="${Z - 7}" fill="#ab4b33"/><path d="M${X} ${Y + 11}h${Z}M${X} ${Y + 22}h${Z}M${X + 20} ${Y}v11M${X + 10} ${Y + 11}v11M${X + 30} ${Y + 11}v11M${X + 20} ${Y + 22}v11" stroke="#913c26" stroke-width="1.5"/>`;
  return `<rect x="${X + 1}" y="${Y + 1}" width="${Z - 2}" height="${Z - 2}" rx="3" fill="#f6ecd3" stroke="#e0d0ab" stroke-width="1.5"/>`;
}
const mark = (x, y) => `<circle cx="${x * Z + 20}" cy="${y * Z + 20}" r="11" fill="#3a3a44" stroke="#E2C07A" stroke-width="2.5"/><path d="M${x * Z + 20} ${y * Z + 14}l6 6-6 6-6-6z" fill="#E2C07A"/>`;
function plate(x, y, pressed) {
  const X = x * Z, Y = y * Z;
  return `<rect x="${X + 5}" y="${Y + 5}" width="30" height="30" rx="4" fill="#5d6577" stroke="${pressed ? "#47f293" : "#9aa3b6"}" stroke-width="3"/><rect x="${X + 11}" y="${Y + 11}" width="18" height="18" rx="2" fill="${pressed ? "#3a6a4e" : "#7c8596"}"/>`;
}
function shutter(x, y, open) {
  const X = x * Z, Y = y * Z;
  if (open) return `<rect x="${X + 1}" y="${Y + 1}" width="38" height="38" rx="3" fill="#f6ecd3" stroke="#e0d0ab"/><path d="M${X + 4} ${Y + 8}h32M${X + 4} ${Y + 32}h32" stroke="#9aa3b6" stroke-width="3"/><rect x="${X + 2}" y="${Y}" width="36" height="5" fill="#5b6373"/><circle cx="${X + 20}" cy="${Y + 2.5}" r="3.4" fill="#47f293"/>`;
  return `<rect x="${X}" y="${Y}" width="40" height="40" fill="#5b6373"/>${[0, 1, 2, 3].map((i) => `<rect x="${X + 2}" y="${Y + 3 + i * 9}" width="36" height="6" rx="1" fill="#7c8596"/>`).join("")}<rect x="${X + 14}" y="${Y + 15}" width="12" height="10" rx="2" fill="#3a3f4b"/><circle cx="${X + 20}" cy="${Y + 20}" r="3" fill="#E5484D"/>`;
}
function crate(x, y, gold, home) {
  const X = x * Z + 4, Y = y * Z + 4, w = 32;
  const f = gold ? ["#fff0b8", "#d9ad3c", "#8a6418"] : ["#f1c27f", "#c98a46", "#7c4a1c"];
  return `<rect x="${X}" y="${Y}" width="${w}" height="${w}" rx="3" fill="${f[1]}" stroke="${f[2]}" stroke-width="2"/><path d="M${X + 3} ${Y + 3}L${X + w - 3} ${Y + w - 3}M${X + w - 3} ${Y + 3}L${X + 3} ${Y + w - 3}" stroke="${f[2]}" stroke-width="2.4"/><rect x="${X + 2}" y="${Y + 2}" width="${w - 4}" height="5" fill="${f[0]}" opacity=".7"/>${[[0, 0], [w - 7, 0], [0, w - 7], [w - 7, w - 7]].map(([a, b]) => `<rect x="${X + a}" y="${Y + b}" width="7" height="7" fill="#9aa3b6"/>`).join("")}${home ? `<circle cx="${X + 16}" cy="${Y + 16}" r="7" fill="#E2C07A" stroke="#3b2c0c" stroke-width="1.5"/>` : ""}${gold ? `<rect x="${X + 9}" y="${Y + 23}" width="14" height="5" rx="1" fill="#5d6577"/>` : ""}`;
}
const worker = (x, y) => `<circle cx="${x * Z + 20}" cy="${y * Z + 20}" r="13" fill="#1d2a4d"/><circle cx="${x * Z + 20}" cy="${y * Z + 20}" r="10" fill="#ff8a3d"/><circle cx="${x * Z + 20}" cy="${y * Z + 18}" r="6.5" fill="#fff"/>`;

function board({ crates, gold, man, open, trail = [] }) {
  let s = `<svg viewBox="0 0 360 360">`;
  MAP.forEach((row, y) => [...row].forEach((ch, x) => { s += ch === "S" ? shutter(x, y, open) : tile(x, y, ch); }));
  MAP.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "o") s += mark(x, y); if (ch === "P") s += plate(x, y, gold[0] === x && gold[1] === y); }));
  for (const [x, y] of trail) s += `<circle cx="${x * Z + 20}" cy="${y * Z + 20}" r="4" fill="#B26BFF" opacity=".75"/>`;
  const onMark = (x, y) => MAP[y][x] === "o";
  for (const [x, y] of crates) s += crate(x, y, false, onMark(x, y));
  s += crate(gold[0], gold[1], true, onMark(gold[0], gold[1]));
  s += worker(...man);
  return s + "</svg>";
}
const CTL = btn("↶ Undo <small>+1 move</small>") + btn("⟲ Reset");

const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><rect x="5" y="7" width="16" height="16" rx="2" fill="none" stroke="${T.cat.pattern}" stroke-width="2.4"/><path d="M5 7l16 16M21 7L5 23" stroke="${T.cat.pattern}" stroke-width="2"/><path d="M23 15h4" stroke="${T.cat.pattern}" stroke-width="2.4"/></svg>`;

export default {
  id: "push", name: "Heave", category: "pattern", clock: 120, motif, best: 181,
  twist: "Pressure-plate crate",
  goal: "Push every crate onto a mark",
  frames: [
    {
      id: "twist", title: "The twist: while the gold crate sits on the steel plate, the shutter in the middle wall stays open. Off the plate, it shuts.",
      secondsLeft: 104, status: "Par 31",
      figure: { value: "6", label: "Moves · par 31", sub: "Shutter open: the gold crate is on the plate" },
      board: board({ crates: [[2, 2], [6, 2], [6, 4], [2, 6]], gold: [1, 5], man: [2, 5], open: true }),
      controls: CTL,
    },
    {
      id: "great", title: "Great move: park the gold crate first, then send a crate through the open shutter. The right side has three marks and only two crates.",
      secondsLeft: 88, status: "Par 31", race: { me: 0.4, rivals: [0.2, 0.2, 0.6] }, score: { label: "You", value: "2/5" },
      figure: { value: "11", label: "Moves · 2 of 5 crates home", sub: "The crate goes through while the shutter is open" },
      board: board({ crates: [[5, 2], [7, 1], [6, 4], [2, 6]], gold: [1, 5], man: [4, 2], open: true, trail: [[2, 2], [3, 2]] }),
      controls: CTL,
    },
    {
      id: "average", title: "Average move: the gold crate straight onto the nearest mark. A good push, but the shutter never opens and the right side stays a crate short.",
      secondsLeft: 92, status: "Par 31",
      figure: { value: "5", label: "Moves · 1 of 5 crates home", sub: "Shutter shut: the right side can’t be finished" },
      board: board({ crates: [[2, 2], [6, 2], [6, 4], [2, 6]], gold: [1, 1], man: [1, 2], open: false }),
      toast: { text: "Shutter shut: 3 marks, 2 crates on the right", tone: "bad" },
      controls: btn("↶ Undo <small>+1 move</small>") + btn("⟲ Reset", { gold: true }),
    },
    {
      id: "win", title: "Win: every crate home, the gold crate last, leaving the plate as the final push. Undo still costs a move. The edge lights gold.",
      secondsLeft: 47, status: "Par 31", finish: "win", score: { label: "Best", value: 192 },
      figure: { value: "31", label: "Moves · all 5 home", sub: "Par 31: full par points" },
      board: board({ crates: [[1, 1], [7, 1], [7, 5], [6, 7]], gold: [1, 7], man: [1, 6], open: false }),
      controls: CTL,
    },
    {
      id: "loss", title: "Loss: the average line. Reset gives the board back but keeps the moves, and time ran out with the shutter shut.",
      secondsLeft: 0, status: "Par 31", finish: "loss",
      figure: { value: "3", of: "5", label: "Time up · 23 moves", sub: "Shutter shut: two crates short of a mark" },
      board: board({ crates: [[2, 3], [7, 1], [6, 7], [2, 6]], gold: [1, 1], man: [3, 3], open: false }),
      controls: CTL,
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): the fewest-pushes line, with the plate and shutter shown open only while the gold crate sat on it.",
      reveal: {
        score: 192, tier: "Par", detail: "150 + 22 speed + 20 par pushes", third: "Fewest",
        summary: ["5 of 5 home", "31 moves", "par 31"],
        board: board({ crates: [[1, 1], [7, 1], [7, 5], [6, 7]], gold: [1, 7], man: [1, 6], open: false, trail: [[1, 5], [1, 6]] }),
        legend: ["Gold · last push off the plate", "Plate opened the shutter for 19 moves"],
      },
    },
  ],
};
