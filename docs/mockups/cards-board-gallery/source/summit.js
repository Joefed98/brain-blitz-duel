/* Summit (round 2): cards 25 % bigger, the peaks spread down to a slim run figure above the stock. */
const TP_FACES = [
  ["KS", "4H", "QC"],
  ["9C", "5D", "JH", "2S", "10D", "6C"],
  ["3D", "8S", "7H", "AC", "QH", "9D", "4S", "KD", "2H"],
  ["6H", "10S", "5C", "JD", "7C", "3S", "AH", "9H", "8C", "QD"],
];
/* Each place: row, x in units, card. Row 0 tops at 1.5 + 3k; row 1 at 1 + 3k + j; row 2 at 0.5 + i; row 3 at i. */
function tpPlaces() {
  const P = [];
  TP_FACES[0].forEach((c, k) => P.push({ r: 0, x: 1.5 + 3 * k, c, peak: k }));
  TP_FACES[1].forEach((c, n) => P.push({ r: 1, x: 1 + 3 * Math.floor(n / 2) + (n % 2), c, peak: Math.floor(n / 2) }));
  TP_FACES[2].forEach((c, i) => P.push({ r: 2, x: 0.5 + i, c, peak: Math.min(2, Math.floor(i / 3)) }));
  TP_FACES[3].forEach((c, i) => P.push({ r: 3, x: i, c, peak: Math.min(2, Math.floor(i / 3.34)) }));
  return P;
}
function tpTable(phone, o) {
  frame(phone, "Summit", "▲", o.score, o.time ?? 0.6);
  const R = { t: 30, l: 4, r: 4, b: 24 };
  const T = table(phone, R);
  plaques(T.t, 4, o.plaques);
  const f = T.felt, fw = T.w;
  const ty = 10;
  const pscale = H > 700 ? 1.5 : 1.2;
  const cw0 = Math.round(TODAY.tp * 1.25), ph0 = Math.round(cw0 * pscale * CARD_AR);
  // Where the slim RUN figure frees height (the taller phone), the peak cards grow too, up to half as big again as
  // today, so the peaks fill the felt down to the figure with the rows still overlapping by about a third.
  const room = T.h - ph0 - 22 - 36 - 8 - ty;
  const cw = Math.max(cw0, Math.min(Math.round(TODAY.tp * 1.5), Math.floor(room / 3.0 / CARD_AR))), ch = Math.round(cw * CARD_AR);
  const u = (fw - 8 - cw) / 9;
  const pw = Math.round(cw0 * pscale), ph = Math.round(pw * CARD_AR);
  const py = T.h - ph - 22;
  // The slim RUN figure sits above the stock (about 30 px); the peaks fill everything down to it.
  const runTop = py - 36;
  const vy = Math.min(ch * 0.9, (runTop - 8 - ch - ty) / 3);
  const tb = ty + 3 * vy + ch;
  const P = tpPlaces();
  const gone = new Set(o.gone || []);
  const box = (p) => ({ x: 4 + p.x * u, y: ty + p.r * vy });
  P.forEach((p, n) => {
    const b = box(p);
    if (o.lightUp) {
      // The win: the real peak cards return face up where they stood and light one by one (step order below).
      const k = o.lightUp.indexOf(n), on = o.lightUp.length && k >= 0 && k < o.litCount;
      const next = k === o.litCount;
      const c = card(f, p.c, b.x, b.y, cw, { dim: !on && !next, glow: next, lit: on, z: 10 + p.r * 20 + Math.round(p.x * 2) });
      return;
    }
    if (gone.has(n)) return;
    const covered = P.some((q, m) => q.r === p.r + 1 && !gone.has(m) && Math.abs(q.x - p.x) <= 0.5);
    card(f, covered ? "back" : p.c, b.x, b.y, cw, { dim: o.dimAll || (o.dimDown && covered), lit: !covered && (o.lit || []).includes(p.c), z: 10 + p.r * 20 + Math.round(p.x * 2) });
  });
  // Stock left, waste in the middle, the run's last cards fanned to its right; the run counter stands over the waste.
  const wx = Math.round(fw / 2 - pw / 2), sx = Math.max(8, wx - pw - 18);
  if (o.stock > 0) {
    for (let i = Math.min(3, o.stock) - 1; i >= 0; i--) card(f, "back", sx + i * 2, py - i * 2, pw, { dim: o.dimAll });
    juice(f, sx + 4, py + ph + 3, `STOCK ${o.stock}`);
  } else slot(f, sx, py, pw, "0", { warn: !!o.stuck });
  const fan = o.wasteFan || [];
  const fx0 = wx + pw - 2, fstep = Math.min(18, (fw - 6 - fx0 - cw * 0.9) / Math.max(1, fan.length - 1));
  fan.forEach((c, i) => card(f, c, fx0 + i * fstep, py + 10 + i * 3, Math.round(cw * 0.9), { dim: true, rot: 4 + i * 3, z: 5 + i }));
  card(f, o.waste, wx, py, pw, { dim: o.dimAll && !o.keepWaste, z: 40 });
  if (o.run != null) {
    // A slim figure above the stock: RUN, the count (growing and glowing a little as the run builds), the best.
    const rc = el(f, "runc slim" + (o.dimAll ? " off" : ""), { left: Math.max(6, sx - 4), top: runTop, height: 30 });
    el(rc, "runl", {}, "RUN");
    const fs = Math.min(28, 18 + o.run);
    const num = el(rc, "runn", { fontSize: fs, lineHeight: "30px" }, String(o.run));
    const g = Math.min(1, 0.25 + o.run * 0.07);
    num.style.textShadow = `0 1px 0 #3a2508, 0 0 ${4 + o.run * 1.2}px rgba(255,200,90,${g})`;
    el(rc, "runb", {}, `best ${o.best}`);
    if (o.plus) juice(f, Math.max(6, sx - 4) + 60 + fs * 0.6, runTop - 18, o.plus);
  }
  return { T, f, cw, ch, u, vy, ty, P, box, py, pw, ph, wx, sx, runTop };
}
const TP_PLAY = { gone: [19, 20, 21, 24, 25, 9, 10, 14], waste: "8D", stock: 14, run: 6, best: 6, lit: ["7C", "9H", "9C"], score: 34,
  plaques: [["Cleared", "8/28"], ["Stock", "14"], ["Par", "13"]], wasteFan: ["4C", "5H", "6S", "7D"] };
const TP_LATE = { gone: [19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 9, 10, 11, 12, 14, 15, 16, 17, 3], waste: "JC", stock: 11, run: 11, best: 11,
  lit: ["10D", "QH"], score: 99, time: 0.48, plaques: [["Cleared", "19/28"], ["Stock", "11"], ["Par", "13"]], wasteFan: ["7S", "8H", "9D", "10C"], plus: "+1" };
const allGone = Array.from({ length: 28 }, (_, i) => i);
const TP_WIN = { gone: allGone, waste: "KH", stock: 6, run: 12, best: 12, score: 170, time: 0.44, plaques: [["Cleared", "28/28"], ["Stock", "6"], ["Par", "13"]] };
/* Light order: each peak in turn (left, middle, right), bottom row to its top card. */
const TP_LIGHT_ORDER = (() => {
  const P = tpPlaces(), order = [];
  for (let k = 0; k < 3; k++) for (let r = 3; r >= 0; r--) P.forEach((q, n) => { if (q.peak === k && q.r === r) order.push(n); });
  return order;
})();
const tpFrames = [
  { id: "today-play", tag: "Today", today: true, cap: `Today: blue table, cards ${TODAY.tp} px wide, the run a small "Run 0 (best 0)" line, felt left bare under the piles.`,
    draw: (p) => { const i = document.createElement("img"); i.className = "today"; i.src = `assets/today/tripeaks-${SIZE}-play.png`; p.appendChild(i); } },
  { id: "new-play-run-6", tag: "New · play", cap: `New: cards ${H > 700 ? Math.round(TODAY.tp * 1.5) + " px wide (+50 %: the slim RUN figure frees the height)" : Math.round(TODAY.tp * 1.25) + " px wide (+25 %)"}, the peaks spread down to the piles; a slim RUN figure stands over the stock, the playable cards lit.`,
    draw: (p) => tpTable(p, TP_PLAY) },
  { id: "new-play-run-11", tag: "New · run grows", cap: "As the run builds the figure grows a little and glows brighter (here a run of 11); it resets when the stock is turned.",
    draw: (p) => tpTable(p, TP_LATE) },
  { id: "win-1-peaks-light", tag: "Win · 1", cap: "Win, beat 1: the last card goes and the peaks' real cards come back face up where they stood, then light one by one: the left peak bottom to top, then the middle (here lighting its top card).",
    draw: (p) => tpTable(p, { ...TP_WIN, lightUp: TP_LIGHT_ORDER, litCount: 18 }) },
  { id: "win-2-peaks-lit", tag: "Win · 2", cap: "Win, beat 2: every card of all three peaks lit, a small \"SUMMIT CLEAR\" on the felt.",
    draw: (p) => {
      const L = tpTable(p, { ...TP_WIN, lightUp: TP_LIGHT_ORDER, litCount: 28, score: 194 });
      juice(L.f, L.wx + L.pw + 12, L.py + 12, "SUMMIT CLEAR", "pill");
    } },
  { id: "win-3-run-banked", tag: "Win · banked", cap: "Then RUN BANKED with the proposed parts: Cards 120 + Longest run 30 + Stock par 25 + Speed 25 = 200.",
    draw: (p) => {
      tpTable(p, { gone: allGone, waste: "KH", stock: 6, run: 12, best: 12, score: 194, time: 0.44, plaques: [["Cleared", "28/28"], ["Stock", "6"], ["Par", "13"]] });
      banked(p, [["Cards", "120 / 120"], ["Longest run", "30 / 30"], ["Stock par", "25 / 25"], ["Speed", "19 / 25"]], 194, "All 28 cleared · run of 12 · 0:31");
    } },
  { id: "loss-1-dim", tag: "Loss · 1", cap: "Loss: the stock is spent and nothing plays. The cards left go dim where they lie; the empty stock place and a small \"NO PLAYS LEFT\" say why.",
    draw: (p) => {
      const L = tpTable(p, { ...TP_LATE, stock: 0, run: 0, best: 11, dimAll: true, stuck: true, plus: null, waste: "4D", keepWaste: true, score: 111, time: 0.2, plaques: [["Cleared", "19/28"], ["Stock", "0"], ["Par", "13"]] });
      juice(L.f, L.wx + 4, L.runTop + 4, "NO PLAYS LEFT", "pill red");
    } },
  { id: "loss-2-run-banked", tag: "Loss · banked", cap: "Then RUN BANKED: Cards and Longest run pay on any run; Stock par and Speed wait for a clear.",
    draw: (p) => {
      tpTable(p, { ...TP_LATE, stock: 0, run: 0, best: 11, dimAll: true, plus: null, waste: "4D", score: 111, time: 0.2, plaques: [["Cleared", "19/28"], ["Stock", "0"], ["Par", "13"]] });
      banked(p, [["Cards", "81 / 120"], ["Longest run", "30 / 30"], ["Stock par", "clear only"], ["Speed", "clear only"]], 111, "Stock spent · 19 of 28 cleared");
    } },
];
const tpNotes = `
<h2>Proposed scoring parts (Normal)</h2>
<table><tr><th>Part</th><th>Today (tripeaksRev 5)</th><th>Proposed</th><th>How it pays</th></tr>
<tr><td>Cards</td><td>105</td><td>120</td><td>a straight line over the 28 peak cards (Overcharge still counts its cards twice)</td></tr>
<tr><td>Peak tops</td><td>30</td><td>folded into Cards</td><td></td></tr>
<tr><td>Clear</td><td>10</td><td>folded into Cards</td><td></td></tr>
<tr><td>Longest run</td><td>10</td><td>30</td><td>3 for each card in the longest run, full at 10</td></tr>
<tr><td>Stock par</td><td>20</td><td>25</td><td>cleared only: full at par or fewer stock turns</td></tr>
<tr><td>Speed</td><td>25</td><td>25</td><td>cleared only: full by the level's "full by" time</td></tr>
<tr><th>Total</th><th>200</th><th>200</th><th></th></tr></table>
<p><span class="stamp">Needs a new stamp at build time</span> (tripeaksRev 6). The slim run figure, the bigger cards, the peaks lighting and the dim finish are display only.</p>`;
gallery("Summit", "Today's live screen beside the redesign: a real card table, cards a quarter bigger, a slim run figure above the stock that grows and glows, the peaks filling the space, then the in-world win and loss finishes before RUN BANKED.", tpFrames, tpNotes);
