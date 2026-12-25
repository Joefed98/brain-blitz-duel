// Checkout · shared dartboard. Colours from src/puzzles/checkout.tsx (board) and the kit.
import { btn, T } from "../kit.mjs";

const ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
const C = { cream: "#efe3c2", black: "#1b1b1d", red: "#d3343f", green: "#1f9b50", surround: "#14110c", fin: "#47f293", closed: "#2b2e36", closedLine: "#4a4f5c" };
const R = { dbo: 100, dbi: 92, tro: 62, tri: 55, bo: 10, bi: 4.6 };
const cx = 120, cy = 120;
const pol = (r, a) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)];
const ang = (n) => -90 + ORDER.indexOf(n) * 18;
function sector(r1, r2, a1, a2, fill, extra = "") {
  const [x1, y1] = pol(r2, a1), [x2, y2] = pol(r2, a2), [x3, y3] = pol(r1, a2), [x4, y4] = pol(r1, a1);
  return `<path d="M${x1} ${y1}A${r2} ${r2} 0 0 1 ${x2} ${y2}L${x3} ${y3}A${r1} ${r1} 0 0 0 ${x4} ${y4}Z" fill="${fill}" ${extra}/>`;
}

/** closed: {n: targetIndex}; darts: [{n, ring:'s'|'t'|'d'|'bull', gold?}]; aim: label; glow: [n…] open doubles to glow */
function board({ closed = {}, darts = [], aim = null, glow = [], badge = false }) {
  let s = `<svg viewBox="0 0 240 240"><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="${C.closed}"/><line x1="0" y1="0" x2="0" y2="6" stroke="${C.closedLine}" stroke-width="2"/></pattern></defs>
  <circle cx="${cx}" cy="${cy}" r="119" fill="${C.surround}"/><circle cx="${cx}" cy="${cy}" r="119" fill="none" stroke="#22e4ff" stroke-opacity=".12" stroke-width="2"/>`;
  ORDER.forEach((n, i) => {
    const a1 = -99 + i * 18, a2 = a1 + 18;
    const shut = n in closed;
    const single = shut ? "url(#hatch)" : i % 2 ? C.cream : C.black;
    const ringc = shut ? "url(#hatch)" : i % 2 ? C.green : C.red;
    s += sector(R.bo, R.tri, a1, a2, single) + sector(R.tri, R.tro, a1, a2, ringc) + sector(R.tro, R.dbi, a1, a2, single) + sector(R.dbi, R.dbo, a1, a2, ringc);
    if (!shut && glow.includes(n)) s += sector(R.dbi - 1, R.dbo + 1, a1, a2, "none", `stroke="${C.fin}" stroke-width="2.5"`);
    const [tx, ty] = pol(109.5, a1 + 9);
    s += `<text x="${tx}" y="${ty + 4}" text-anchor="middle" font-size="11.5" font-weight="800" fill="${shut ? "#6b7080" : "#f3ead2"}" ${shut ? 'text-decoration="line-through"' : ""}>${n}</text>`;
    if (shut && badge) { const [bx, by] = pol(77, a1 + 9); s += `<circle cx="${bx}" cy="${by}" r="7.5" fill="${T.surface2}" stroke="${T.text3}"/><text x="${bx}" y="${by + 3.6}" text-anchor="middle" font-size="10" font-weight="800" fill="${T.text}">${closed[n] + 1}</text>`; }
  });
  s += `<circle cx="${cx}" cy="${cy}" r="${R.bo}" fill="${C.green}"/><circle cx="${cx}" cy="${cy}" r="${R.bi}" fill="${C.red}"/>`;
  for (const d of darts) {
    const rr = d.ring === "t" ? 58.5 : d.ring === "d" ? 96 : d.ring === "bull" ? 0 : 78;
    const [x, y] = d.ring === "bull" ? [cx, cy] : pol(rr, ang(d.n) + (d.off ?? 0));
    s += `<circle cx="${x}" cy="${y}" r="5.4" fill="${T.gold}" stroke="#3b2c0c" stroke-width="1.6"/>`;
  }
  if (aim) {
    const [x, y] = pol(aim.r, ang(aim.n));
    s += `<circle cx="${x}" cy="${y}" r="9" fill="none" stroke="${T.cyan}" stroke-width="2"/><line x1="${x - 13}" y1="${y}" x2="${x + 13}" y2="${y}" stroke="${T.cyan}" stroke-width="1.4"/><line x1="${x}" y1="${y - 13}" x2="${x}" y2="${y + 13}" stroke="${T.cyan}" stroke-width="1.4"/>
    <rect x="${x + 10}" y="${y - 26}" width="54" height="18" rx="5" fill="${T.bg}" stroke="${T.cyan}"/><text x="${x + 37}" y="${y - 13}" text-anchor="middle" font-size="11" font-weight="800" fill="${T.cyan}">${aim.label}</text>`;
  }
  return s + "</svg>";
}

const TARGETS = [{ v: 40, d: 1 }, { v: 56, d: 2 }, { v: 8, d: 1 }, { v: 81, d: 3 }, { v: 36, d: 1 }];
// states: done, act, dead, or plain; fin = the double that checked it out
function chips(state) {
  return `<div class="chips">${TARGETS.map((t, i) => {
    const st = state[i] ?? {};
    const pips = "•".repeat(t.d);
    return `<div class="chip ${st.k ?? ""}">${t.v}<i>${st.k === "done" ? `✓ ${st.fin}` : st.k === "dead" ? "✕ no finish" : `${pips} ${t.d} dart${t.d > 1 ? "s" : ""}`}</i></div>`;
  }).join("")}</div>`;
}
const dartRow = (ds) => `<div class="chips">${[0, 1, 2].map((i) => `<div class="chip" style="font-size:15px;${ds[i] ? "" : `color:${T.text3}`}">${ds[i] ?? `Dart ${i + 1}`}</div>`).join("")}</div>`;
const CTL = btn("↶ Undo dart") + btn("⟲ Reset round");

const motif = (s) => `<svg width="${s}" height="${s}" viewBox="0 0 28 28"><circle cx="14" cy="14" r="12" fill="none" stroke="${T.cat.number}" stroke-width="2.4"/><circle cx="14" cy="14" r="6.5" fill="none" stroke="${T.cat.number}" stroke-width="2.4"/><circle cx="14" cy="14" r="2" fill="${T.cat.number}"/></svg>`;

export default {
  id: "checkout", name: "Checkout", category: "number", clock: 90, motif, best: 176,
  twist: "Shared dartboard",
  goal: "Check out all five targets on one board",
  frames: [
    {
      id: "twist", title: "The twist: one board for all five targets. The double that finishes a target closes its whole wedge (20 is gone after the 40).",
      secondsLeft: 74, status: "1 of 5",
      figure: { value: "56", label: "Target 2 · two darts", sub: "Finish on an open double" },
      above: chips([{ k: "done", fin: "D20" }, { k: "act" }]),
      board: board({ closed: { 20: 0 }, aim: { n: 12, r: 58.5, label: "T12 = 36" } }),
      below: dartRow([]), controls: CTL,
    },
    {
      id: "great", title: "Great move: 56 as T12, D10. The 8 still has D4, its only one-dart finish. In a room the race strip shows each rival’s targets.",
      secondsLeft: 61, status: "2 of 5", race: { me: 0.4, rivals: [0.2, 0.4, 0.6] }, score: { label: "You", value: "2/5" },
      figure: { value: "8", label: "Target 3 · one dart", sub: "D4 is still open" },
      above: chips([{ k: "done", fin: "D20" }, { k: "done", fin: "D10" }, { k: "act" }]),
      board: board({ closed: { 20: 0, 10: 1 }, glow: [4], darts: [{ n: 12, ring: "t" }, { n: 10, ring: "d" }] }),
      below: dartRow(["T12 · 36", "D10 · 20"]), controls: CTL,
    },
    {
      id: "average", title: "Average move: 56 as T16, D4. A perfectly good checkout, but it closes D4, so the 8 can’t be finished in one dart.",
      secondsLeft: 58, status: "2 of 5",
      figure: { value: "8", label: "No checkout left", sub: "8 in one dart needs D4" },
      above: chips([{ k: "done", fin: "D20" }, { k: "done", fin: "D4" }, { k: "dead" }]),
      board: board({ closed: { 20: 0, 4: 1 }, darts: [{ n: 16, ring: "t" }, { n: 4, ring: "d" }] }),
      toast: { text: "D4 closed: the 8 has no finish", tone: "bad" },
      below: dartRow(["T16 · 48", "D4 · 8"]), controls: btn("↶ Undo dart", { off: true }) + btn("⟲ Reset round", { gold: true }),
    },
    {
      id: "win", title: "Win: five checkouts on five different doubles in 7 darts, the fewest possible. The board’s edge lights gold.",
      secondsLeft: 31, status: "5 of 5", finish: "win", score: { label: "Best", value: 196 },
      figure: { value: "5", of: "5", label: "Checked out in 7 darts", sub: "Fewest possible: 7" },
      above: chips([{ k: "done", fin: "D20" }, { k: "done", fin: "D10" }, { k: "done", fin: "D4" }, { k: "done", fin: "D12" }, { k: "done", fin: "D18" }]),
      board: board({ closed: { 20: 0, 10: 1, 4: 2, 12: 3, 18: 4 }, darts: [{ n: 18, ring: "d" }] }),
      below: dartRow(["D18 · 36"]), controls: CTL,
    },
    {
      id: "loss", title: "Loss: the average line left the 8 with no finish. Reset costs the darts already thrown; the clock ran out first.",
      secondsLeft: 0, status: "2 of 5", finish: "loss",
      figure: { value: "2", of: "5", label: "Time up", sub: "The 8 had no checkout left" },
      above: chips([{ k: "done", fin: "D20" }, { k: "done", fin: "D4" }, { k: "dead" }]),
      board: board({ closed: { 20: 0, 4: 1 } }),
      below: dartRow([]), controls: CTL,
    },
    {
      id: "reveal", title: "Answer reveal (#745 B): score on top; the board shows which double closed for which target.",
      reveal: {
        score: 196, tier: "Checked out", detail: "150 + 26 speed + 15 fewest darts + 5 no busts",
        summary: ["5 of 5 checked out", "7 darts", "0 busts"], third: "Fewest",
        board: board({ closed: { 20: 0, 10: 1, 4: 2, 12: 3, 18: 4 }, badge: true }),
        legend: ["Badge · the target it finished", "Hatched · closed"],
      },
    },
  ],
};
