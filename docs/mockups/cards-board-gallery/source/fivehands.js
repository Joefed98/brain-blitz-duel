/* Five Hands: bigger cards, hand names as small tags, the bonus-column step with the columns glowing and no column score before the tap. */
const FH_ROWS = [
  ["5C", "5D", "9S", "9H", "KC"],
  ["2H", "6H", "8H", "JH", "QH"],
  ["7S", "7C", "7D", "3S", "10D"],
  ["4C", "5S", "6D", "7H", "8C"],
  ["AS", "AD", "QC", "QS", "2C"],
];
const FH_HAND = [["TWO PAIR", 20], ["FLUSH", 35], ["THREE OF A KIND", 25], ["STRAIGHT", 30], ["TWO PAIR", 20]];
/* Card size: the five-wide rows take the width, unless the phone's height binds first (375 × 667). */
function fhSize() {
  const fw = W - 8, th = H - 52 - 30 - 24;
  const gap = 4, rg = H > 700 ? 12 : 8, nz = H > 700 ? 120 : 96;
  const chFit = (th - 10 - nz - 6 - 4 * rg) / 5;
  return { gap, rg, cw: Math.floor(Math.min((fw - 12 - 4 * gap) / 5, chFit / CARD_AR)) };
}
function fhTable(phone, o) {
  frame(phone, "Five Hands", "♥", o.score, o.time ?? 0.5);
  const R = { t: 30, l: 4, r: 4, b: 24 };
  const T = table(phone, R);
  plaques(T.t, 4, o.plaques);
  const f = T.felt, fw = T.w;
  const { gap, rg, cw } = fhSize();
  const ch = Math.round(cw * CARD_AR);
  const x0 = Math.round((fw - (5 * cw + 4 * gap)) / 2), y0 = 10;
  const cx = (k) => x0 + k * (cw + gap), ry = (r) => y0 + r * (ch + rg);
  const counts = o.counts ?? [5, 5, 5, 5, 5];
  // The bonus-column glow behind each column (the pick step): gold edges, never a score.
  if (o.colLit != null) el(f, "colglow on", { left: cx(o.colLit) - 4, top: y0 - 4, width: cw + 8, height: ry(4) + ch - y0 + 8 });
  if (o.colGlow) for (let k = 0; k < 5; k++) {
    if (o.picked != null && o.picked !== k) continue;
    el(f, "colglow" + (o.picked === k ? " on" : ""), { left: cx(k) - 4, top: y0 - 4, width: cw + 8, height: ry(4) + ch - y0 + 8 });
  }
  for (let r = 0; r < 5; r++) {
    for (let k = 0; k < 5; k++) {
      const x = cx(k), y = ry(r);
      if (k >= counts[r]) { slot(f, x, y, cw, null, { warn: o.warnEmpty }); continue; }
      const flipped = (o.flipped || []).includes(r), flipping = o.flipping === r;
      const rowOn = (o.rowLit || []).includes(r), rowNow = o.rowLighting === r, colOn = o.colLit === k;
      card(f, flipped ? "back" : FH_ROWS[r][k], x, y, cw, {
        dim: o.dimAll || (o.picked != null && o.picked !== k && !flipped),
        lit: (o.colGlow && (o.picked == null || o.picked === k)) || rowOn,
        glow: o.picked === k || rowNow || colOn,
        flip: flipping ? 0.3 : 1,
        z: 10 + r * 6 + k,
      });
    }
    // The row's hand: a small tag on its lower edge (only once the row makes a hand).
    // In the win (o.rowLit), only rows already lit carry their tag, now with the points they add.
    const winning = o.rowLit != null, on = winning && ((o.rowLit || []).includes(r) || o.rowLighting === r);
    const made = winning ? (on ? FH_HAND[r] : null) : o.hands ? o.hands[r] : counts[r] === 5 ? FH_HAND[r] : null;
    if (made && !(o.flipped || []).includes(r)) {
      const t = el(f, "hand" + (on ? " on" : ""), { left: cx(0), top: ry(r) + ch - (on ? 12 : 9), width: 5 * cw + 4 * gap }, null);
      el(t, "handp", {}, on ? `${made[0]} · +${made[1]}` : `${made[0]} · ${made[1]}`);
    }
    if ((o.flipped || []).includes(r)) {
      const plate = el(f, "plate", { left: cx(0) + 10, top: ry(r) + ch / 2 - 17, width: 5 * cw + 4 * gap - 20, height: 34 });
      el(plate, "platek", {}, FH_HAND[r][0]);
      el(plate, "platev", {}, `+${FH_HAND[r][1]}`);
    }
  }
  const nzTop = ry(4) + ch + 14;
  return { T, f, cw, ch, cx, ry, nzTop, nzH: T.h - nzTop - 6, x0 };
}
function nextZone(L, o) {
  const nw = Math.round(L.cw * (H > 700 ? 1.1 : 0.9));
  const ny = L.nzTop + 6;
  card(L.f, o.next, L.x0, ny, nw, { glow: true });
  juice(L.f, L.x0 + nw + 10, ny + 2, `DECK ${o.deck}`);
  juice(L.f, L.x0 + nw + 10, ny + 20, "TAP A ROW", "pill");
  const tw = Math.round(L.cw * 0.5);
  const tx = L.x0 + nw + 10, maxX = L.T.w - tw - 8;
  o.taken.forEach((c, i) => card(L.f, c, Math.min(maxX, tx + i * Math.max(6, Math.min(14, (maxX - tx) / Math.max(1, o.taken.length - 1)))), ny + 44, tw, { dim: true, z: 40 + i }));
}
/* RUN BANKED in Five Hands: the marquee's Score is the only figure on screen, so the header's score steps aside. */
function fhBanked(p, stats, total, sub) {
  banked(p, stats, total, sub);
  p.querySelector(".gfs").style.visibility = "hidden";
}
const fhFrames = [
  { id: "today-pick", tag: "Today", today: true, cap: `Today's pick step: cards ${TODAY.fh} px wide, a "No hand" column on the right, the columns tagged TAP over a "PICK A COLUMN TO ADD" box.`,
    draw: (p) => { const i = document.createElement("img"); i.className = "today"; i.src = `assets/today/fivehands-${SIZE}-pick.png`; p.appendChild(i); } },
  { id: "new-play", tag: "New · play", cap: `New: cards ${fhSize().cw} px wide (today ${TODAY.fh} px, +${Math.round((fhSize().cw / TODAY.fh - 1) * 100)} %); the rows take the whole width (no hand column); a row's hand shows as a small tag on its edge once it makes one. Next card, deck and the cards taken sit along the bottom. One score only: the header's (the hand points times the level's multiplier); the POINTS pill is gone.`,
    draw: (p) => {
      const L = fhTable(p, { score: 78, counts: [4, 4, 3, 3, 3], hands: [["TWO PAIR", 20], null, ["THREE OF A KIND", 25], null, ["PAIR", 15]],
        plaques: [["Turn", "12/20"], ["Hands", "3/5"]] });
      nextZone(L, { next: "QH", deck: 31, taken: ["10C", "KH", "3D", "JS", "9C", "4H", "8D"] });
    } },
  { id: "bonus-1-columns-glow", tag: "Bonus column · 1", cap: "The bonus-column step: all five rows made, the five columns glow to say one must be tapped. No column's hand or points show before the tap.",
    draw: (p) => {
      const L = fhTable(p, { score: 169, colGlow: true, time: 0.22, plaques: [["Turn", "20/20"], ["Hands", "5/5"]] });
      for (let k = 0; k < 5; k++) juice(L.f, L.cx(k) + L.cw / 2 - 16, L.nzTop - 4, "TAP", "pill");
      const b = el(L.f, "ask", { left: L.x0, top: L.nzTop + 26, width: L.T.w - 2 * L.x0 });
      el(b, "askt", {}, "Pick a column to add");
      el(b, "asks", {}, "Its hand joins your five rows");
    } },
  { id: "bonus-2-picked", tag: "Bonus column · 2", cap: "After the tap: only now does the column's hand show, then the reveal line \"This deck's best was N\".",
    draw: (p) => {
      const L = fhTable(p, { score: 189, colGlow: true, picked: 1, time: 0.2, plaques: [["Turn", "20/20"], ["Hands", "6/6"]] });
      const b = el(L.f, "ask on", { left: L.x0, top: L.nzTop + 14, width: L.T.w - 2 * L.x0 });
      el(b, "askt", {}, "Column 2 · Pair +15");
      el(b, "asks", {}, "This deck's best was 196");
    } },
  { id: "win-1-rows-light", tag: "Win · 1", cap: "Win: every card stays face up. Each row lights in turn with its hand name and the points it adds (rows 1–3 lit, row 4 lighting now, row 5 still to come).",
    draw: (p) => fhTable(p, { score: 189, rowLit: [0, 1, 2], rowLighting: 3, time: 0.2, plaques: [["Turn", "20/20"], ["Hands", "6/6"]] }) },
  { id: "win-2-column-lights", tag: "Win · 2", cap: "Then the picked column lights last with its hand and points, before RUN BANKED.",
    draw: (p) => {
      const L = fhTable(p, { score: 189, rowLit: [0, 1, 2, 3, 4], colLit: 1, time: 0.2, plaques: [["Turn", "20/20"], ["Hands", "6/6"]] });
      const t = el(L.f, "hand on", { left: L.x0, top: L.nzTop + 4, width: L.T.w - 2 * L.x0 }, null);
      el(t, "handp", {}, "COLUMN 2 · PAIR · +15");
    } },
  { id: "win-3-run-banked", tag: "Win · banked", cap: "Then RUN BANKED, the one place the multiplier is explained: the five rows and the column make the hand points, times the level's multiplier (scoring unchanged).",
    draw: (p) => {
      fhTable(p, { score: 189, rowLit: [0, 1, 2, 3, 4], colLit: 1, time: 0.2, plaques: [["Turn", "20/20"], ["Hands", "6/6"]] });
      fhBanked(p, [["Rows", "130"], ["Column 2", "+15"], ["Level multiplier", "× 1.3"]], 189, "Two pair · flush · three of a kind · straight · two pair");
    } },
  { id: "loss-1-empty", tag: "Loss · 1", cap: "Loss: the clock runs out before the last turns. The cards dim and the empty spaces show, outlined.",
    draw: (p) => {
      const L = fhTable(p, { score: 59, counts: [5, 4, 4, 4, 4], dimAll: true, warnEmpty: true, time: 0, hands: [["TWO PAIR", 20], null, ["THREE OF A KIND", 25], null, null],
        plaques: [["Turn", "16/20"], ["Hands", "2/5"]] });
      juice(L.f, L.x0, L.nzTop + 10, "TIME · 4 SPACES EMPTY", "pill red");
    } },
  { id: "loss-2-run-banked", tag: "Loss · banked", cap: "Then RUN BANKED: the hands made count; no column is added.",
    draw: (p) => {
      fhTable(p, { score: 59, counts: [5, 4, 4, 4, 4], dimAll: true, time: 0, hands: [["TWO PAIR", 20], null, ["THREE OF A KIND", 25], null, null],
        plaques: [["Turn", "16/20"], ["Hands", "2/5"]] });
      fhBanked(p, [["Rows", "45"], ["Column", "none"], ["Level multiplier", "× 1.3"]], 59, "Time up · 4 spaces empty");
    } },
];
const fhNotes = `
<h2>What changes</h2>
<p>Display only; Five Hands' scoring is unchanged (the frames use an example multiplier of 1.3; the live level's multiplier applies).
One score on screen: the header's. The POINTS pill is gone; the multiplier is explained once, on RUN BANKED.
The win keeps every card face up and lights each row in turn with its hand and points, then the picked column.
The "No hand" column goes and each row's hand becomes a small tag on its edge, so the cards take the width:
${fhSize().cw} px against today's ${TODAY.fh} px on this phone (+${Math.round((fhSize().cw / TODAY.fh - 1) * 100)} %). On 375 × 667 the height binds first
(five rows plus the next card), so the gain there is small; 25 % on that phone would need the next card beside the rows.</p>
<p><b>The bonus column:</b> the columns glow and say "Pick a column to add"; no column's hand or points are drawn before the tap (as today).
<b>"This deck's best was N"</b> needs the deck's exact best on the server at the reveal (today only scripts compute it,
<code>scripts/cards/fiveHandsBest.ts</code>, about 1 s a deck): a server cost to plan, but no stamp, since nothing scores differently.</p>`;
gallery("Five Hands", "Today's pick step beside the redesign: a real card table, bigger cards, hand names as small tags, the bonus-column step that never shows a column's score before the tap, then the in-world finishes before RUN BANKED. Round 3: one score (the header), and a win that lights each face-up row in turn.", fhFrames, fhNotes);
