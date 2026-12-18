// Topsy-Turvy · switch holes: filling the marked hole turns the marked wall a quarter turn.
// Colours from src/puzzles/topsyArt.tsx (marbles, cups) and the tray frame.
import { btn, T } from "../kit.mjs";

const Z = 34, N = 10, O = 8;
const COL = { y: "#F5C542", t: "#2FD4C4", p: "#A97BFF", k: "#FF5FA2", b: "#4F8BFF", o: "#FF8A3D" };
const MARK = { y: "dot", t: "tri", p: "sq", k: "dia", b: "cross", o: "bar" };
const BLOCKS = [[0, 2], [3, 0], [4, 6], [9, 5], [1, 6], [8, 7], [3, 9], [5, 1], [0, 9], [9, 0], [4, 2], [2, 4], [6, 8], [8, 9]];
const CUPS = { y: [8, 3], p: [7, 9], b: [2, 8], t: [5, 7], k: [0, 5], o: [9, 2] };
const SWITCH = "b";
const WALL_V = [[6, 3], [6, 4], [6, 5]], WALL_H = [[5, 4], [6, 4], [7, 4]];

function mark(kind, x, y, r, c) {
  if (kind === "dot") return `<circle cx="${x}" cy="${y}" r="${r * 0.32}" fill="${c}"/>`;
  if (kind === "tri") return `<path d="M${x} ${y - r * 0.4}l${r * 0.4} ${r * 0.7}h${-r * 0.8}z" fill="${c}"/>`;
  if (kind === "sq") return `<rect x="${x - r * 0.3}" y="${y - r * 0.3}" width="${r * 0.6}" height="${r * 0.6}" fill="${c}"/>`;
  if (kind === "dia") return `<path d="M${x} ${y - r * 0.42}l${r * 0.42} ${r * 0.42}-${r * 0.42} ${r * 0.42}-${r * 0.42}-${r * 0.42}z" fill="${c}"/>`;
  if (kind === "cross") return `<path d="M${x - r * 0.35} ${y}h${r * 0.7}M${x} ${y - r * 0.35}v${r * 0.7}" stroke="${c}" stroke-width="${r * 0.2}"/>`;
  return `<rect x="${x - r * 0.4}" y="${y - r * 0.12}" width="${r * 0.8}" height="${r * 0.24}" fill="${c}"/>`;
}
const cx = (x) => O + x * Z + Z / 2;

function board({ balls, home = [], turned = false, ghost = true, trails = [], bad = null }) {
  let s = `<svg viewBox="0 0 ${N * Z + 2 * O} ${N * Z + 2 * O}"><defs>${Object.entries(COL).map(([k, c]) => `<radialGradient id="m${k}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".25" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity=".75"/></radialGradient>`).join("")}</defs>`;
  s += `<rect width="${N * Z + 2 * O}" height="${N * Z + 2 * O}" rx="10" fill="#2a2f3e"/><rect x="${O}" y="${O}" width="${N * Z}" height="${N * Z}" fill="#0b0e16"/>`;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) s += `<rect x="${O + x * Z + 1}" y="${O + y * Z + 1}" width="${Z - 2}" height="${Z - 2}" rx="3" fill="#232a3c"/>`;
  for (const [x, y] of BLOCKS) s += `<rect x="${O + x * Z + 1}" y="${O + y * Z + 1}" width="${Z - 2}" height="${Z - 2}" rx="4" fill="#b9bdc9"/><rect x="${O + x * Z + 3}" y="${O + y * Z + 3}" width="${Z - 6}" height="${Z - 12}" rx="3" fill="#eceef3"/>`;
  for (const [k, [x, y]] of Object.entries(CUPS)) {
    const filled = home.includes(k);
    s += `<circle cx="${cx(x)}" cy="${cx(y)}" r="13" fill="${filled ? COL[k] : "#05070c"}" stroke="${COL[k]}" stroke-width="3"/>${mark(MARK[k], cx(x), cx(y), 13, filled ? "#05070c" : COL[k])}`;
    if (k === SWITCH) s += `<circle cx="${cx(x)}" cy="${cx(y)}" r="16.5" fill="none" stroke="#fff" stroke-width="1.6" stroke-dasharray="4 3"/><path d="M${cx(x) + 12} ${cx(y) - 14}a7 7 0 1 1 -6 -3" fill="none" stroke="#fff" stroke-width="2"/><path d="M${cx(x) + 3} ${cx(y) - 20}l4 3-4 3" fill="#fff"/>`;
  }
  // the turning wall and its ghost (the other way it can face)
  const draw = (cells, ghostOnly) => {
    const [a, , c] = cells; const horiz = a[1] === c[1];
    const x = O + Math.min(a[0], c[0]) * Z + 3, y = O + Math.min(a[1], c[1]) * Z + 3;
    const w = horiz ? 3 * Z - 6 : Z - 6, h = horiz ? Z - 6 : 3 * Z - 6;
    return ghostOnly ? `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="none" stroke="#c9ced8" stroke-opacity=".55" stroke-width="1.6" stroke-dasharray="5 4"/>`
      : `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="#c9ced8" stroke="#4F8BFF" stroke-width="3"/><path d="${horiz ? `M${x + 10} ${y + 4}l-6 ${h - 8}M${x + 30} ${y + 4}l-6 ${h - 8}M${x + 74} ${y + 4}l-6 ${h - 8}M${x + 94} ${y + 4}l-6 ${h - 8}` : `M${x + 4} ${y + 12}l${w - 8} -6M${x + 4} ${y + 32}l${w - 8} -6M${x + 4} ${y + 76}l${w - 8} -6M${x + 4} ${y + 96}l${w - 8} -6`}" stroke="#4F8BFF" stroke-width="3" opacity=".6"/>`;
  };
  if (ghost) s += draw(turned ? WALL_V : WALL_H, true);
  s += draw(turned ? WALL_H : WALL_V, false);
  s += `<circle cx="${cx(6)}" cy="${cx(4)}" r="6" fill="${T.gold}" stroke="#3b2c0c" stroke-width="1.5"/>`;
  for (const t of trails) s += `<polyline points="${t.pts.map(([x, y]) => `${cx(x)},${cx(y)}`).join(" ")}" fill="none" stroke="${COL[t.k]}" stroke-width="4" stroke-opacity=".45" stroke-linecap="round"/>`;
  for (const [k, [x, y]] of Object.entries(balls)) s += `<circle cx="${cx(x)}" cy="${cx(y) + 1.5}" r="12.5" fill="#00000060"/><circle cx="${cx(x)}" cy="${cx(y)}" r="12.5" fill="url(#m${k})"/>${mark(MARK[k], cx(x), cx(y), 12.5, "#0b0e16")}`;
  if (bad) s += `<circle cx="${cx(bad[0])}" cy="${cx(bad[1])}" r="16.5" fill="none" stroke="${T.loss}" stroke-width="3"/>`;
  return s + "</svg>";
}
const A = { style: "font-size:26px" };
const pad = btn("←", A) + btn("↑", A) + btn("↓", A) + btn("→", A) + `<div style="flex-basis:100%;height:0"></div>` + btn("↶ Undo") + btn("⟲ Reset");
const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><rect x="3" y="3" width="22" height="22" rx="4" fill="none" stroke="${T.cat.pattern}" stroke-width="2.4" transform="rotate(12 14 14)"/><circle cx="17" cy="17" r="4" fill="${T.cat.pattern}"/></svg>`;

const START = { y: [1, 3], p: [7, 0], b: [0, 8], t: [2, 2], k: [3, 5], o: [9, 4] };
export default {
  id: "gravity", name: "Topsy-Turvy", category: "pattern", clock: 120, motif, best: 183,
  twist: "Switch holes",
  goal: "Roll every ball into its own hole",
  frames: [
    {
      id: "twist", title: "The twist: the blue hole is a switch (dashed ring). The tilt that fills it turns the striped wall a quarter turn round its gold pin; the dashed outline shows where it goes.",
      secondsLeft: 108, status: "Board 1 of 3",
      figure: { value: "0", label: "Tilts · par 4 · limit 12", sub: "The wall blocks row 3 now, columns 5 to 7 once it turns" },
      board: board({ balls: START }), controls: pad,
    },
    {
      id: "great", title: "Great move: send purple home down column 7 while the wall still stands upright (no ball drops on the first tilt, as today); only then fill the switch.",
      secondsLeft: 99, status: "Board 1 of 3", race: { me: 0.17, rivals: [0.1, 0.1, 0.27] }, score: { label: "You", value: "1/18" },
      figure: { value: "2", label: "Tilts · par 4", sub: "Purple home; next, tilt right to fill the switch" },
      board: board({ balls: { y: [1, 3], b: [0, 8], t: [2, 3], k: [3, 8], o: [9, 4] }, home: ["p"], trails: [{ k: "p", pts: [[7, 0], [7, 9]] }] }), controls: pad,
    },
    {
      id: "average", title: "Average move: tilt right first. Blue fills the switch, a fine move on its own, but the wall turns across column 7 and purple now stops on it.",
      secondsLeft: 97, status: "Board 1 of 3",
      figure: { value: "2", label: "Tilts · par 4", sub: "Purple is stuck above the turned wall" },
      board: board({ balls: { y: [5, 3], p: [7, 3], t: [3, 2], k: [3, 8], o: [9, 4] }, home: ["b"], turned: true, bad: [7, 3] }),
      toast: { text: "The turned wall blocks column 7", tone: "bad" }, controls: pad,
    },
    {
      id: "win", title: "Win: three boards at par, 13 tilts. Undo and Reset give tilts back, as today. The board’s edge lights gold.",
      secondsLeft: 61, status: "Board 3 of 3", finish: "win", score: { label: "Best", value: 197 },
      figure: { value: "13", label: "Tilts · par 13", sub: "All 18 balls home" },
      board: board({ balls: {}, home: Object.keys(CUPS), turned: true, ghost: false }), controls: pad,
    },
    {
      id: "loss", title: "Loss: after the average line the wall is stuck turned, because a filled hole stays filled. Purple can’t reach home and the tilts run out.",
      secondsLeft: 0, status: "Board 1 of 3", finish: "loss",
      figure: { value: "12", of: "12", label: "Tilts used · 5 of 6 home", sub: "Purple never got past the wall" },
      board: board({ balls: { p: [7, 3] }, home: ["y", "b", "t", "k", "o"], turned: true, bad: [7, 3] }), controls: pad,
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): the shortest routes with the switch tilt marked, as today’s “Shortest routes”.",
      reveal: {
        score: 197, tier: "Par", detail: "150 + 27 speed + 20 par tilts", third: "Shortest",
        summary: ["18 of 18 home", "13 tilts", "par 13"],
        board: board({ balls: {}, home: Object.keys(CUPS), turned: true, ghost: true, trails: [{ k: "p", pts: [[7, 0], [7, 9]] }, { k: "b", pts: [[0, 8], [2, 8]] }, { k: "y", pts: [[1, 3], [8, 3]] }] }),
        legend: ["Tilt 1 · purple first", "Tilt 2 · switch, wall turns", "Tilt 3 · yellow"],
      },
    },
  ],
};
