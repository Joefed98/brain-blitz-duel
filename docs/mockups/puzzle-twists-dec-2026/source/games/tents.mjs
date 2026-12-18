// Tents and Trees · every tent needs open ground to the campsite gate.
// Colours from src/polish-logic/tents-redesign.css and src/puzzles/tents.tsx.
import { btn, T } from "../kit.mjs";

const COLS = 8, ROWS = 9, Z = 40, OX = 36, OY = 36;
const TREES = [[1, 0], [0, 1], [4, 1], [6, 0], [2, 3], [5, 3], [7, 4], [0, 5], [3, 5], [5, 6], [1, 7], [6, 8], [3, 8]];
const SOL = [[2, 0], [0, 2], [4, 0], [7, 0], [2, 4], [5, 2], [7, 3], [0, 6], [4, 5], [6, 6], [2, 7], [7, 8], [4, 8]];
const GATE = 5; // the gate is in the hedge under column 5
const HIDE_R = [2, 5, 7], HIDE_C = [1, 6];
const k = (x, y) => `${x},${y}`;
const treeSet = new Set(TREES.map(([x, y]) => k(x, y)));

/** BFS through empty ground from the gate square; returns the set reached and parents. */
function reach(tents) {
  const blocked = new Set([...treeSet, ...tents.map(([x, y]) => k(x, y))]);
  const seen = new Map();
  if (blocked.has(k(GATE, ROWS - 1))) return seen;
  const q = [[GATE, ROWS - 1]]; seen.set(k(GATE, ROWS - 1), null);
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS || blocked.has(k(nx, ny)) || seen.has(k(nx, ny))) continue;
      seen.set(k(nx, ny), [x, y]); q.push([nx, ny]);
    }
  }
  return seen;
}
function pathFor(tent, seen) {
  for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
    let c = [tent[0] + dx, tent[1] + dy];
    if (!seen.has(k(...c))) continue;
    const p = [tent];
    while (c) { p.push(c); c = seen.get(k(...c)); }
    return p;
  }
  return null;
}
const counts = () => ({
  r: [...Array(ROWS)].map((_, y) => SOL.filter((t) => t[1] === y).length),
  c: [...Array(COLS)].map((_, x) => SOL.filter((t) => t[0] === x).length),
});

function tree(x, y) {
  const X = OX + x * Z + 20, Y = OY + y * Z;
  return `<ellipse cx="${X}" cy="${Y + 34}" rx="12" ry="3.5" fill="#00000035"/><rect x="${X - 2}" y="${Y + 27}" width="4" height="7" fill="#6b3f1f"/><path d="M${X} ${Y + 5}l9 10h-18z M${X} ${Y + 11}l11 10h-22z M${X} ${Y + 17}l13 11h-26z" fill="#25693a" stroke="#1f5a2e" stroke-width="1"/>`;
}
function tent(x, y, lit, bad) {
  const X = OX + x * Z + 20, Y = OY + y * Z;
  return `<path d="M${X - 15} ${Y + 31}L${X} ${Y + 8}L${X + 15} ${Y + 31}Z" fill="#e59a2f"/><path d="M${X} ${Y + 8}L${X + 15} ${Y + 31}H${X}Z" fill="#f6c063"/><path d="M${X - 4} ${Y + 31}L${X} ${Y + 20}L${X + 4} ${Y + 31}Z" fill="#5a3410"/>
  <circle cx="${X + 11}" cy="${Y + 12}" r="3.6" fill="${lit ? "#ffd45c" : "#4a4a40"}" ${lit ? 'stroke="#fff2b0" stroke-width="1"' : ""}/>${bad ? `<circle cx="${X}" cy="${Y + 20}" r="17" fill="none" stroke="${T.loss}" stroke-width="3"/>` : ""}`;
}
function board({ tents, bad = [], showPath = null, dusk = false, grass = [] }) {
  const c = counts();
  const seen = reach(tents);
  let s = `<svg viewBox="0 0 ${OX + COLS * Z + 6} ${OY + ROWS * Z + 34}">`;
  s += `<rect x="${OX - 4}" y="${OY - 4}" width="${COLS * Z + 8}" height="${ROWS * Z + 8}" rx="8" fill="#2c4a1c"/>`;
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) s += `<rect x="${OX + x * Z}" y="${OY + y * Z}" width="${Z}" height="${Z}" fill="${(x + y) % 2 ? "#4f9a3a" : "#5cab46"}"/>`;
  if (dusk) s += `<rect x="${OX}" y="${OY}" width="${COLS * Z}" height="${ROWS * Z}" fill="#0b1640" opacity=".38"/>`;
  // gate: a gap in the hedge with a wooden arch
  const gx = OX + GATE * Z;
  s += `<rect x="${gx + 2}" y="${OY + ROWS * Z - 1}" width="36" height="10" fill="#c8b48a"/><path d="M${gx + 3} ${OY + ROWS * Z + 24}V${OY + ROWS * Z + 6}Q${gx + 20} ${OY + ROWS * Z - 6} ${gx + 37} ${OY + ROWS * Z + 6}V${OY + ROWS * Z + 24}" fill="none" stroke="#8a5a2b" stroke-width="4"/><text x="${gx + 20}" y="${OY + ROWS * Z + 27}" text-anchor="middle" font-size="14" font-weight="800" fill="${T.text}">Gate</text>`;
  if (showPath) {
    const p = pathFor(showPath, seen);
    if (p) s += `<polyline points="${p.map(([x, y]) => `${OX + x * Z + 20},${OY + y * Z + 20}`).join(" ")} ${gx + 20},${OY + ROWS * Z + 10}" fill="none" stroke="#fff2b0" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/>`;
  }
  for (const [x, y] of grass) s += `<rect x="${OX + x * Z + 8}" y="${OY + y * Z + 8}" width="24" height="24" rx="6" fill="#a6e07a" opacity=".6"/>`;
  for (const [x, y] of TREES) s += tree(x, y);
  for (const t of tents) {
    const ok = !!pathFor(t, seen);
    s += tent(t[0], t[1], ok, bad.some((b) => b[0] === t[0] && b[1] === t[1]));
  }
  const sign = (X, Y, v, met) => `<rect x="${X - 14}" y="${Y - 13}" width="28" height="24" rx="4" fill="${met ? "#f2d27a" : "#8a5a2b"}" stroke="#3a2410" stroke-width="1.5"/><text x="${X}" y="${Y + 5}" text-anchor="middle" font-size="15" font-weight="900" fill="${met ? "#2a1a08" : "#f6ecd3"}">${v}</text>`;
  for (let x = 0; x < COLS; x++) { const have = tents.filter((t) => t[0] === x).length; s += sign(OX + x * Z + 20, 17, HIDE_C.includes(x) ? "?" : c.c[x], !HIDE_C.includes(x) && have === c.c[x]); }
  for (let y = 0; y < ROWS; y++) { const have = tents.filter((t) => t[1] === y).length; s += sign(17, OY + y * Z + 20, HIDE_R.includes(y) ? "?" : c.r[y], !HIDE_R.includes(y) && have === c.r[y]); }
  return s + "</svg>";
}
const CTL = btn("↶ Undo") + btn("⟲ Reset");
const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><path d="M3 23L11 8l8 15z" fill="none" stroke="${T.cat.logic}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="21" cy="9" r="3.4" fill="none" stroke="${T.cat.logic}" stroke-width="2.2"/><path d="M21 12v11M2 24h24" stroke="${T.cat.logic}" stroke-width="2.2"/></svg>`;

const EARLY = [[4, 0], [7, 0], [5, 2], [7, 3]];
export default {
  id: "tents", name: "Tents and Trees", category: "logic", clock: 90, motif, best: 178,
  twist: "A way to the gate",
  goal: "One tent per tree; every tent can walk to the gate",
  frames: [
    {
      id: "twist", title: "The twist: each tent needs open ground, not trees or tents, all the way to the gate. A tent with a way out lights its lantern.",
      secondsLeft: 77, status: "Tents 4/13",
      figure: { value: "4", of: "13", label: "Tents · lanterns lit 4", sub: "Trees and tents block the way" },
      board: board({ tents: EARLY, showPath: [5, 2] }), controls: CTL,
    },
    {
      id: "great", title: "Great move: the corner tree’s tent goes at the top, beside open ground, and the corner square becomes grass.",
      secondsLeft: 66, status: "Tents 6/13", race: { me: 0.46, rivals: [0.3, 0.38, 0.54] }, score: { label: "You", value: "6/13" },
      figure: { value: "6", of: "13", label: "Tents · all lanterns lit", sub: "Corner square marked as grass" },
      board: board({ tents: [...EARLY, [2, 0], [0, 2]], grass: [[0, 0]], showPath: [2, 0] }), controls: CTL,
    },
    {
      id: "average", title: "Average move: a tent in the corner beside its tree. Fine by today’s rules, but two trees seal it in, so its lantern stays dark.",
      secondsLeft: 64, status: "Tents 5/13",
      figure: { value: "5", of: "13", label: "Tents · 1 lantern dark", sub: "Sealed in: no open ground to the gate" },
      board: board({ tents: [...EARLY, [0, 0]], bad: [[0, 0]] }),
      toast: { text: "No way to the gate from this tent", tone: "bad" }, controls: CTL,
    },
    {
      id: "win", title: "Win: every count met and every lantern lit; dusk falls as today. The board’s edge lights gold.",
      secondsLeft: 34, status: "Tents 13/13", finish: "win", score: { label: "Best", value: 192 },
      figure: { value: "13", of: "13", label: "Camp pitched", sub: "No wrong tents: full clean bonus" },
      board: board({ tents: SOL, dusk: true }), controls: CTL,
    },
    {
      id: "loss", title: "Loss: the sealed corner tent stayed, so the top row’s counts never worked out before the buzzer.",
      secondsLeft: 0, status: "Tents 9/13", finish: "loss",
      figure: { value: "9", of: "13", label: "Time up", sub: "One tent sealed in at the corner" },
      board: board({ tents: [...EARLY, [0, 0], [2, 4], [4, 5], [0, 6]], bad: [[0, 0]] }), controls: CTL,
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): the solution, with the gate and the open ground drawn.",
      reveal: {
        score: 192, tier: "Clean camp", detail: "150 + 22 speed + 20 clean camp",
        summary: ["13 of 13 right", "0 wrong", "13 lanterns lit"],
        board: board({ tents: SOL }),
        legend: ["Lit lantern · has a way out", "Gate · bottom edge"],
      },
    },
  ],
};
