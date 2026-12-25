// Colour Flood · two flood fronts from opposite corners. Every frame is simulated on one seeded
// 10 × 14 board with these rules: each tap repaints one front; a front may not take the other
// front's colour; when the fronts touch they join into one. Paints from flood-redesign.css.
import { btn, T } from "../kit.mjs";

const W = 10, H = 14;
const PAINT = ["#E0508F", "#3D7BFF", "#5EE6C8", "#FFE14D", "#FF8A1F"];
const NAMES = ["Magenta", "Blue", "Mint", "Yellow", "Orange"];
let seed = 21;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
const START = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  // patchy board: copy a neighbour 45 % of the time so colours form blobs, as the bank's boards do
  const up = y ? START[(y - 1) * W + x] : null, left = x ? START[y * W + x - 1] : null;
  const r = rnd();
  START.push(r < 0.14 && up !== null ? up : r < 0.28 && left !== null ? left : Math.floor(rnd() * 5));
}
const nb = (i) => { const x = i % W, y = (i / W) | 0, o = []; if (x) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (y) o.push(i - W); if (y < H - 1) o.push(i + W); return o; };
function grow(cells, set) {
  const q = [...set];
  while (q.length) { const i = q.pop(); for (const j of nb(i)) if (!set.has(j) && cells[j] === cells[i]) { set.add(j); q.push(j); } }
}
function init() {
  const cells = START.slice();
  const A = new Set([0]), B = new Set([W * H - 1]);
  grow(cells, A); grow(cells, B);
  return { cells, A, B, joined: false, moves: 0 };
}
const touching = (s) => [...s.A].some((i) => nb(i).some((j) => s.B.has(j)));
function tap(s0, front, col) {
  const s = { cells: s0.cells.slice(), A: new Set(s0.A), B: new Set(s0.B), joined: s0.joined, moves: s0.moves + 1 };
  const F = s.joined ? new Set([...s.A, ...s.B]) : front === "A" ? s.A : s.B;
  if (!s.joined) { const other = front === "A" ? s.B : s.A; if (s.cells[[...other][0]] === col) throw new Error("locked colour"); }
  for (const i of F) s.cells[i] = col;
  grow(s.cells, F);
  if (s.joined) { s.A = F; s.B = new Set(); }
  else { if (front === "A") s.A = F; else s.B = F; if (touching(s)) { for (const i of s.B) s.A.add(i); for (const i of s.A) s.cells[i] = col; grow(s.cells, s.A); s.B = new Set(); s.joined = true; } }
  return s;
}
const colourOf = (s, f) => { const set = f === "A" ? s.A : s.B; return set.size ? s.cells[[...set][0]] : null; };
const size = (s) => s.A.size + s.B.size;
function options(s) {
  const out = [];
  for (const f of s.joined ? ["A"] : ["A", "B"]) for (let c = 0; c < 5; c++) {
    if (c === colourOf(s, f)) continue;
    if (!s.joined && c === colourOf(s, f === "A" ? "B" : "A")) continue;
    const n = tap(s, f, c); out.push({ f, c, n, gain: size(n) - size(s) });
  }
  return out;
}
/** two-step lookahead greedy: the "great" line and the par shown in the pictures */
function bestLine(s, limit = 40) {
  const line = [];
  while (size(s) < W * H && line.length < limit) {
    let best = null;
    for (const o of options(s)) {
      const second = size(o.n) === W * H ? 0 : Math.max(0, ...options(o.n).map((p) => p.gain));
      const v = o.gain * 1.0 + second * 0.6 ;
      if (!best || v > best.v) best = { ...o, v };
    }
    line.push(best); s = best.n;
  }
  return line;
}
const s0 = init();
const LINE0 = bestLine(s0);
const JOIN = LINE0.findIndex((m) => m.n.joined);
const OPEN = LINE0.slice(0, Math.max(1, Math.min(4, (JOIN < 0 ? 99 : JOIN) - 2)));
const sOpen = OPEN.reduce((s, m) => m.n, s0);
// the turning point: B's best colour now, versus A's options
const bBest = options(sOpen).filter((o) => o.f === "B").sort((a, b) => b.gain - a.gain)[0];
const aOpts = options(sOpen).filter((o) => o.f === "A" && o.c !== bBest.c).sort((a, b) => b.gain - a.gain);
const GREAT = aOpts[0];
const AVG = options(sOpen).find((o) => o.f === "A" && o.c === bBest.c) ?? options(sOpen).filter((o) => o.f === "A").sort((a, b) => b.gain - a.gain)[0];
const restGreat = bestLine(GREAT.n);
const PAR = OPEN.length + 1 + restGreat.length;
const LIMIT = PAR + 6;
const restAvg = bestLine(AVG.n);
const sWin = restGreat.reduce((s, m) => m.n, GREAT.n);
// loss: the average line, then the least useful tap each time, until the move limit
let sLoss = AVG.n;
while (sLoss.moves < LIMIT && size(sLoss) < W * H) { const o = options(sLoss).filter((p) => p.gain > 0).sort((a, b) => a.gain - b.gain)[0] ?? options(sLoss)[0]; sLoss = o.n; }

const Z = 32, O = 6;
function board(s, { hi = null, ring = null } = {}) {
  let out = `<svg viewBox="0 0 ${W * Z + 2 * O} ${H * Z + 2 * O}"><rect width="${W * Z + 2 * O}" height="${H * Z + 2 * O}" rx="12" fill="#111830"/>`;
  for (let i = 0; i < W * H; i++) {
    const x = i % W, y = (i / W) | 0, X = O + x * Z, Y = O + y * Z;
    const inF = s.A.has(i) || s.B.has(i);
    const c = PAINT[s.cells[i]];
    out += `<rect x="${X + 1.5}" y="${Y + 1.5}" width="${Z - 3}" height="${Z - 3}" rx="9" fill="${c}" opacity="${inF ? 1 : 0.62}"/>`;
    if (inF) out += `<rect x="${X + 5}" y="${Y + 4}" width="${Z - 14}" height="5" rx="2.5" fill="#fff" opacity=".45"/>`;
    if (hi && hi.has(i)) out += `<rect x="${X + 1.5}" y="${Y + 1.5}" width="${Z - 3}" height="${Z - 3}" rx="9" fill="none" stroke="#fff" stroke-width="2.5" stroke-dasharray="4 3"/>`;
  }
  // white rim round each front
  for (const set of [s.A, s.B]) for (const i of set) {
    const x = i % W, y = (i / W) | 0, X = O + x * Z, Y = O + y * Z;
    const edge = (j, d) => (j < 0 || !set.has(j) ? d : "");
    out += `<path d="${edge(y ? i - W : -1, `M${X} ${Y}h${Z}`)}${edge(x < W - 1 ? i + 1 : -1, `M${X + Z} ${Y}v${Z}`)}${edge(y < H - 1 ? i + W : -1, `M${X} ${Y + Z}h${Z}`)}${edge(x ? i - 1 : -1, `M${X} ${Y}v${Z}`)}" stroke="#fff" stroke-width="2.5" fill="none"/>`;
  }
  const corner = (f, x, y) => `<circle cx="${x}" cy="${y}" r="11" fill="${T.bg}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">${f}</text>`;
  if (!s.joined) out += corner("↖", O + 14, O + 14) + corner("↘", O + W * Z - 14, O + H * Z - 14);
  if (ring) out += `<rect x="${O + (ring % W) * Z - 2}" y="${O + ((ring / W) | 0) * Z - 2}" width="${Z + 4}" height="${Z + 4}" rx="10" fill="none" stroke="${T.loss}" stroke-width="3"/>`;
  return out + "</svg>";
}
function pots(s, { chosen = null } = {}) {
  const row = (f) => {
    const mine = colourOf(s, f), other = s.joined ? null : colourOf(s, f === "A" ? "B" : "A");
    return `<div style="display:flex;gap:6px;width:100%"><div style="width:40px;display:grid;place-items:center;font-size:22px;font-weight:900;color:${T.text2}">${s.joined ? "⇄" : f === "A" ? "↖" : "↘"}</div>${PAINT.map((c, k) => {
      const locked = k === other, cur = k === mine, pick = chosen && chosen.f === f && chosen.c === k;
      return `<div class="btn" data-hit style="min-height:46px;background:${c};opacity:${locked ? 0.28 : cur ? 0.55 : 1};${pick ? `box-shadow:0 0 0 3px ${T.bg},0 0 0 5px ${T.gold}` : ""};color:#111830;font-size:18px">${locked ? "🔒" : cur ? "●" : ""}</div>`;
    }).join("")}</div>`;
  };
  return row("A") + (s.joined ? "" : row("B"));
}
const pct = (s) => Math.round((size(s) / (W * H)) * 100);
const motif = (sz) => `<svg width="${sz}" height="${sz}" viewBox="0 0 28 28"><path d="M14 3c5 7 8 11 8 15a8 8 0 0 1-16 0c0-4 3-8 8-15z" fill="none" stroke="${T.cat.logic}" stroke-width="2.4"/><path d="M10 18a4 4 0 0 0 4 4" stroke="${T.cat.logic}" stroke-width="2.2" fill="none"/></svg>`;
const bHi = new Set([...bBest.n.B].filter((i) => !sOpen.B.has(i)));

export const FLOOD_FACTS = { PAR, LIMIT, greatGain: GREAT.gain, avgGain: AVG.gain, bBestGain: bBest.gain, avgTotal: OPEN.length + 1 + restAvg.length, lossMoves: sLoss.moves, lossPct: pct(sLoss) };
export default {
  id: "flood", name: "Colour Flood", category: "logic", clock: 60, motif, best: 168,
  twist: "Two fronts",
  goal: "Flood the board from both corners until they meet",
  frames: [
    {
      id: "twist", title: "The twist: two fronts, top-left ↖ and bottom-right ↘, each with its own row of pots. Each tap paints one front; a front can’t take the other’s colour (the lock). When the fronts touch they join.",
      secondsLeft: 50, status: `Par ${PAR} · limit ${LIMIT}`,
      figure: { value: String(sOpen.moves), label: `Moves · par ${PAR}`, sub: `${pct(sOpen)}% flooded` },
      board: board(sOpen), controls: pots(sOpen),
    },
    {
      id: "great", title: `Great move: ↖ takes ${NAMES[GREAT.c]} and leaves ${NAMES[bBest.c]} free, the colour ↘ needs next (dashed: ${bBest.gain} squares for ↘).`,
      secondsLeft: 46, status: `Par ${PAR} · limit ${LIMIT}`, race: { me: pct(GREAT.n) / 100, rivals: [0.3, 0.42, 0.25] }, score: { label: "You", value: `${pct(GREAT.n)}%` },
      figure: { value: String(GREAT.n.moves), label: `Moves · par ${PAR}`, sub: `↘ can still take ${NAMES[bBest.c]}` },
      board: board(GREAT.n, { hi: bHi }), controls: pots(GREAT.n, { chosen: { f: "B", c: bBest.c } }),
    },
    {
      id: "average", title: `Average move: ↖ takes ${NAMES[AVG.c]}, a fair tap for ↖ (+${AVG.gain}), but it locks ${NAMES[AVG.c]} away from ↘, who needed it most. This line needs ${OPEN.length + 1 + restAvg.length} moves, not ${PAR}.`,
      secondsLeft: 46, status: `Par ${PAR} · limit ${LIMIT}`,
      figure: { value: String(AVG.n.moves), label: `Moves · par ${PAR}`, sub: `↘ is locked out of ${NAMES[AVG.c]}` },
      board: board(AVG.n, { hi: bHi }), toast: { text: `${NAMES[AVG.c]} is locked for ↘`, tone: "bad" }, controls: pots(AVG.n),
    },
    {
      id: "win", title: `Win: the fronts met mid-board and the whole board is one colour in ${sWin.moves} moves, par. The wave plays as today and the edge lights gold.`,
      secondsLeft: 24, status: `Par ${PAR} · limit ${LIMIT}`, finish: "win", score: { label: "Best", value: 189 },
      figure: { value: String(sWin.moves), label: `Moves · par ${PAR}`, sub: "Flooded" },
      board: board(sWin), controls: pots(sWin),
    },
    {
      id: "loss", title: `Loss: the average line, then taps that gained little. The move limit (par + 6) ran out with ${pct(sLoss)}% flooded; the paint runs dry as today.`,
      secondsLeft: 9, status: `Par ${PAR} · limit ${LIMIT}`, finish: "loss",
      figure: { value: String(sLoss.moves), of: String(LIMIT), label: "Moves · the limit", sub: `${pct(sLoss)}% flooded: paint ran dry` },
      board: board(sLoss), controls: pots(sLoss),
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): the board as you left it, with the par line one tab away.",
      reveal: {
        score: 189, tier: "Par", detail: "150 + 19 speed + 20 par moves", third: "Par line",
        summary: ["100% flooded", `${sWin.moves} moves`, `par ${PAR}`],
        board: board(sWin), legend: ["Fronts met at move " + (restGreat.findIndex((m) => m.n.joined) + OPEN.length + 2), "↖ and ↘ · the two corners"],
      },
    },
  ],
};
