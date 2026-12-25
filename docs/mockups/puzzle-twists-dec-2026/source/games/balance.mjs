// Counterweight · one shared tray across the visible scales. Colours from src/puzzles/balance.tsx.
// The example was found by an exhaustive search (README): exactly one way to hang all five tray
// weights so both scales balance, and a balanced first scale (3 and 5) that leaves the second
// scale impossible.
import { btn, T } from "../kit.mjs";

const A_FIXED = { 4: 6, [-1]: 3 };
const B_FIXED = { 1: 9, 3: 9, [-3]: 1 };
const TRAY = [2, 3, 4, 5, 7];

function scale(label, fixed, hung, oy, opts = {}) {
  const all = { ...fixed, ...hung };
  const torque = Object.entries(all).reduce((s, [n, w]) => s + Number(n) * w, 0);
  const L = Object.entries(all).filter(([n]) => n < 0).reduce((s, [n, w]) => s - n * w, 0);
  const R = torque + L;
  const bal = torque === 0;
  const tilt = Math.max(-7, Math.min(7, torque * 0.35));
  const cx = 170, by = oy + 62;
  let s = `<g>`;
  s += `<text x="12" y="${oy + 16}" font-size="13" font-weight="800" fill="${T.text}">${label}</text>`;
  // turning-force bars
  const mx = Math.max(L, R, 1);
  s += `<rect x="${cx - 6 - (L / 40) * 64}" y="${oy + 6}" width="${(L / 40) * 64}" height="9" rx="3" fill="${bal ? "#47f293" : "#4D8CFF"}"/><rect x="${cx + 6}" y="${oy + 6}" width="${(R / 40) * 64}" height="9" rx="3" fill="${bal ? "#47f293" : "#FF8A3D"}"/>`;
  s += `<text x="${cx - 12}" y="${oy + 30}" text-anchor="end" font-size="12" font-weight="800" fill="${T.text2}">${L}</text><text x="${cx + 12}" y="${oy + 30}" font-size="12" font-weight="800" fill="${T.text2}">${R}</text>`;
  s += `<text x="${328}" y="${oy + 16}" text-anchor="end" font-size="12" font-weight="800" fill="${bal ? "#47f293" : T.text3}">${bal ? "✓ Balanced" : opts.dead ? "✕ Can’t balance" : ""}</text>`;
  // post
  s += `<path d="M${cx - 16} ${oy + 140}L${cx} ${by}L${cx + 16} ${oy + 140}Z" fill="#8e6634"/><rect x="${cx - 40}" y="${oy + 138}" width="80" height="8" rx="3" fill="#5c4222"/>`;
  s += `<g transform="rotate(${tilt} ${cx} ${by})">`;
  s += `<rect x="${cx - 150}" y="${by - 6}" width="300" height="12" rx="6" fill="#d8ad6c" stroke="#8e6634" stroke-width="2"/>`;
  for (let n = -4; n <= 4; n++) {
    if (!n) continue;
    const x = cx + n * 35;
    s += `<circle cx="${x}" cy="${by}" r="3" fill="#8e6634"/>`;
    s += `<text x="${x}" y="${by - 11}" text-anchor="middle" font-size="11" font-weight="700" fill="${T.text3}">${Math.abs(n)}</text>`;
    const w = all[n];
    if (w) {
      const fx = n in fixed;
      const g = fx ? ["#c4d0cb", "#4b5d56"] : ["#9af0b6", "#1f7f49"];
      s += `<line x1="${x}" y1="${by + 4}" x2="${x}" y2="${by + 20}" stroke="#8e6634" stroke-width="2"/><path d="M${x - 15} ${by + 48}Q${x - 15} ${by + 20} ${x} ${by + 20}Q${x + 15} ${by + 20} ${x + 15} ${by + 48}Z" fill="${g[1]}"/><path d="M${x - 11} ${by + 44}Q${x - 11} ${by + 24} ${x} ${by + 24}Q${x + 11} ${by + 24} ${x + 11} ${by + 44}Z" fill="${g[0]}"/><text x="${x}" y="${by + 42}" text-anchor="middle" font-size="15" font-weight="900" fill="#0b120e">${w}</text>`;
    }
  }
  s += `<circle cx="${cx}" cy="${by}" r="6" fill="${bal ? T.gold : "#5c4222"}"/></g>`;
  if (opts.ring) s += `<rect x="3" y="${oy}" width="334" height="150" rx="12" fill="none" stroke="${opts.ring}" stroke-width="2.5"/>`;
  return s + "</g>";
}
function board(aHung, bHung, opts = {}) {
  return `<svg viewBox="0 0 340 310">${scale("Scale A", A_FIXED, aHung, 0, opts.a ?? {})}${scale("Scale B", B_FIXED, bHung, 158, opts.b ?? {})}</svg>`;
}
const tray = (used, sel) => `<div class="chips" style="margin-top:2px"><div style="font-size:12px;font-weight:700;color:${T.text3};align-self:center;width:44px;line-height:14px">Shared tray</div>${TRAY.map((w) => `<div class="chip ${sel === w ? "act" : ""}" data-hit style="${used.includes(w) ? "opacity:.3" : ""};background:${used.includes(w) ? T.surface : "#16402a"};border-color:${sel === w ? T.gold : "#1f7f49"}">${w}</div>`).join("")}</div>`;
const CTL = btn("↶ Undo") + btn("Next pair ›", { off: true });

const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><path d="M3 11h22" stroke="${T.cat.number}" stroke-width="2.6" stroke-linecap="round"/><path d="M14 11v12M9 24h10" stroke="${T.cat.number}" stroke-width="2.4" stroke-linecap="round"/><circle cx="6" cy="16" r="3" fill="${T.cat.number}"/><circle cx="22" cy="16" r="3" fill="${T.cat.number}"/></svg>`;

const SOL_A = { 2: 2, [-3]: 3, [-4]: 4 };
const SOL_B = { [-1]: 5, [-4]: 7 };
const TRAP_A = { [-2]: 3, [-3]: 5 };

export default {
  id: "balance", name: "Counterweight", category: "number", clock: 120, motif, best: 172,
  twist: "One tray for the scales in view",
  goal: "Balance both scales with every tray weight",
  frames: [
    {
      id: "twist", title: "The twist: two scales in view share one tray. Every tray weight must hang somewhere, so a weight spent on Scale A is gone for Scale B.",
      secondsLeft: 106, status: "Pair 1 of 2",
      figure: { value: "5", label: "Weights to share between A and B", sub: "Moving a weight to the other scale counts as a hang" },
      board: board({}, {}), below: tray([], 5), controls: CTL,
    },
    {
      id: "great", title: "Great move: A takes 2, 3 and 4, leaving 5 and 7, the only pair that can lift Scale B’s heavy right side.",
      secondsLeft: 84, status: "Pair 1 of 2", race: { me: 0.25, rivals: [0.125, 0.25, 0.375] }, score: { label: "You", value: "1/4" },
      figure: { value: "3", label: "Hangs · par 5", sub: "5 and 7 are left for Scale B" },
      board: board(SOL_A, {}, { a: { ring: "#47f293" } }), below: tray([2, 3, 4], 7), controls: CTL,
    },
    {
      id: "average", title: "Average move: 3 and 5 also balance Scale A. But then 2, 4 and 7 can’t balance B anywhere, and moving one across costs a hang.",
      secondsLeft: 80, status: "Pair 1 of 2",
      figure: { value: "2", label: "Hangs · par 5", sub: "2, 4 and 7 can’t balance Scale B" },
      board: board(TRAP_A, {}, { a: { ring: "#47f293" }, b: { dead: true, ring: T.loss } }), below: tray([3, 5], null),
      toast: { text: "No way to balance B with 2, 4 and 7", tone: "bad" }, controls: CTL,
    },
    {
      id: "win", title: "Win: both scales of the second pair balanced with five hangs, par. The board’s edge lights gold.",
      secondsLeft: 39, status: "Pair 2 of 2", finish: "win", score: { label: "Best", value: 193 },
      figure: { value: "4", of: "4", label: "Scales balanced", sub: "10 hangs · par 10" },
      board: board(SOL_A, SOL_B), below: tray([2, 3, 4, 5, 7], null), controls: btn("↶ Undo") + btn("Done", { gold: true }),
    },
    {
      id: "loss", title: "Loss: the average split, then weights moved back and forth until the clock ran out. Scale A is balanced, B never is.",
      secondsLeft: 0, status: "Pair 1 of 2", finish: "loss",
      figure: { value: "1", of: "4", label: "Time up · 9 hangs", sub: "Scale B was a weight short" },
      board: board(TRAP_A, { [-4]: 7, 2: 4, [-2]: 2 }, { b: { dead: true } }), below: tray([2, 3, 4, 5, 7], null), controls: CTL,
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): the only arrangement, with each tray weight tagged by the scale it went to.",
      reveal: {
        score: 193, tier: "Par", detail: "150 + 23 speed + 20 par hangs",
        summary: ["4 of 4 balanced", "10 hangs", "par 10"],
        board: board(SOL_A, SOL_B),
        legend: ["Green · from the tray", "Grey · fixed"],
      },
    },
  ],
};
