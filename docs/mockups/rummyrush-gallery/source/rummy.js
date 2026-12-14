/* Rummy Rush redesign (mockup only, Dec 2026): the Cards & Board table (lit green felt, wood rail, lamp light) with the
   hand laid out on the felt as you'd lay it at a real table: the melds as labelled spreads in the middle, the loose
   cards along the bottom, the stock and discard at the top. Rules, deal and scoring unchanged (rummyRev 1). */

/* Card sizes: the loose row must take eight cards (the hand after a draw), the spreads up to a set of four and a run of
   three side by side; the piles are a size up. Height is left over on both phones, so the rows are spaced to fill it. */
function rrSize() {
  const fw = W - 8 - 8; // felt width less a 4 px margin each side
  const loose = Math.floor(Math.min(84, fw / (1 + 7 * 0.56)));
  const meld = Math.floor(Math.min(loose + 6, (fw - 14) / (2 + 5 * 0.42)));
  const pile = Math.floor(Math.min(meld + 18, H > 700 ? 108 : 86));
  return { loose, meld, pile };
}
const RR = rrSize();
const RUN_STEP = 0.42, LOOSE_STEP = 0.56;
const SUIT_SIGN = { S: "♠", H: "♥", D: "♦", C: "♣" };
const RANK_WORD = { A: "ACES", 2: "TWOS", 3: "THREES", 4: "FOURS", 5: "FIVES", 6: "SIXES", 7: "SEVENS", 8: "EIGHTS", 9: "NINES", 10: "TENS", J: "JACKS", Q: "QUEENS", K: "KINGS" };
const rankOf = (c) => c.slice(0, -1);
const suitOf = (c) => c.slice(-1);
/* A meld's tag: "SET · NINES" or "RUN · 4–7 ♠". */
function meldTag(m) {
  if (rankOf(m[0]) === rankOf(m[1])) return `SET · ${RANK_WORD[rankOf(m[0])]}`;
  return `RUN · ${rankOf(m[0])}–${rankOf(m[m.length - 1])} ${SUIT_SIGN[suitOf(m[0])]}`;
}
const PIP = { A: 1, J: 10, Q: 10, K: 10 };
const pts = (c) => PIP[rankOf(c)] ?? +rankOf(c);

/* One table. o: score, time, turn, stock, discard (top card or null), melds [[cards]], loose [cards], drawn (card id that
   glows), prompt [text, cls], lit (melds lit gold), dimLoose, warnLoose, out (melds moved up and spread wide),
   flying (the discard on its way to the pile), hideHand. Returns the layout. */
function rrTable(phone, o) {
  frame(phone, "Rummy Rush", "♣", o.score, o.time ?? 0.6);
  const T = table(phone, { t: 30, l: 4, r: 4, b: 24 });
  plaques(T.t, 4, [["Turn", String(o.turn)], ["Stock", String(o.stock)], ["Melded", `${o.melded ?? meldCount(o)}/7`]]);
  const f = T.felt, fw = T.w, fh = T.h;
  const pw = RR.pile, ph = Math.round(pw * CARD_AR);
  const mw = RR.meld, mh = Math.round(mw * CARD_AR);
  const lw = RR.loose, lh = Math.round(lw * CARD_AR);
  // Rows: piles, the prompt, the spreads, the loose cards; the spare height spread between them.
  const labelH = 20;
  const used = ph + 18 + labelH + mh + labelH + lh + 22;
  const spare = Math.max(0, fh - used - 16);
  const g = spare / 4;
  const pileY = 10 + g * 0.5;
  const promptY = pileY + ph + 8 + g * 0.35;
  const meldY = promptY + 24 + g * 0.9 + labelH;
  // The loose row sits on the felt's bottom edge; the spreads centre between the prompt and it.
  const looseY = fh - lh - 16;
  const meldMid = (promptY + 24 + looseY - labelH) / 2;
  const meldY2 = Math.round(meldMid - (mh - labelH) / 2);
  // The piles: the stock (face down, its depth drawn) and the discard (face up), with engraved labels.
  const sx = Math.round(fw / 2 - pw - 14), dx = Math.round(fw / 2 + 14);
  for (let k = 3; k >= 1; k--) card(f, "back", sx - k * 1.2, pileY - k * 1.4, pw, { z: 2 });
  card(f, "back", sx, pileY, pw, { z: 3, glow: o.stockGlow });
  el(f, "lbl", { left: sx, top: pileY + ph + 4, width: pw }, "STOCK");
  if (o.discard) card(f, o.discard, dx, pileY, pw, { z: 3, glow: o.discardGlow });
  else slot(f, dx, pileY, pw, o.flying ? null : "EMPTY");
  el(f, "lbl", { left: dx, top: pileY + ph + 4, width: pw }, "DISCARD");
  if (o.flying) card(f, o.flying, dx + 8, pileY + 14, pw * 0.94, { z: 30, rot: 9, glow: true });
  // The prompt: a small pill under the piles (never a banner).
  if (o.prompt) {
    const pr = juice(f, 0, promptY, o.prompt[0], "pill " + (o.prompt[1] || ""));
    pr.style.left = "50%";
    pr.style.transform = "translateX(-50%)";
  }
  // The spreads: each meld fanned on its own lit patch, tagged; with o.out they spread wider and sit higher.
  const melds = o.melds || [];
  const outStep = Math.min(0.62, (fw - 40 - mw) / (Math.max(...melds.map((m) => m.length), 2) - 1) / mw);
  const widths = melds.map((m) => mw + (m.length - 1) * mw * (o.out ? outStep : RUN_STEP));
  const totalW = widths.reduce((a, b) => a + b, 0) + Math.max(0, melds.length - 1) * 16;
  let mx = Math.round((fw - totalW) / 2);
  // Going out: each spread on its own row, fanned wider, the rows centred in the felt below the piles.
  const outRows = o.out ? melds.length : 0;
  const rowH = mh + labelH + 22;
  const outTop = Math.round((promptY + 10 + fh - 16 - outRows * rowH) / 2) + labelH;
  const mY = o.out ? outTop : meldY2;
  if (!melds.length && !o.hideHand) {
    const e = el(f, "mat empty", { left: 12, top: mY - labelH - 4, width: fw - 24, height: mh + labelH + 12 });
    el(e, "matlbl", {}, "No melds yet");
  }
  melds.forEach((m, i) => {
    const w = widths[i];
    if (o.out) mx = Math.round((fw - w) / 2);
    const y = o.out ? mY + i * rowH : mY;
    const mat = el(f, "mat" + (o.lit ? " lit" : ""), { left: mx - 6, top: y - labelH - 4, width: w + 12, height: mh + labelH + 12 });
    el(mat, "matlbl", { "data-fit": "1" }, meldTag(m));
    m.forEach((c, k) => card(f, c, mx + k * mw * (o.out ? outStep : RUN_STEP), y, mw, { z: 10 + k, glow: o.drawn === c, lit: o.lit && o.drawn !== c }));
    mx += w + 16;
  });
  const meldBottom = o.out ? mY + (outRows - 1) * rowH + mh : mY + mh;
  // The loose cards: a row along the bottom; dimmed and tagged with their points at the buzzer.
  const loose = o.loose || [];
  if (loose.length && !o.hideHand) {
    const step = Math.min(lw + 6, (fw - 16 - lw) / Math.max(1, loose.length - 1));
    const rowW = lw + (loose.length - 1) * step;
    const lx = Math.round((fw - rowW) / 2);
    const sum = loose.reduce((a, c) => a + pts(c), 0);
    const head = el(f, "lbl looseh" + (o.warnLoose ? " warn" : ""), { left: 8, top: looseY - labelH, width: fw - 16 },
      o.warnLoose ? `LEFT IN HAND · ${loose.length} ${loose.length === 1 ? "CARD" : "CARDS"} · ${sum} PTS` : `LOOSE · ${loose.length} ${loose.length === 1 ? "CARD" : "CARDS"}`);
    head.dataset.fit = "1";
    loose.forEach((c, k) => {
      const e = card(f, c, lx + k * step, looseY + (o.drawn === c ? -12 : 0), lw, { z: 20 + k, glow: o.drawn === c, dim: o.dimLoose, lift: false });
      if (o.warnLoose) e.classList.add("warn");
    });
  }
  return { T, f, fw, fh, pileY, promptY, meldY: mY, meldBottom, looseY, sx, dx, pw, ph, mw, mh, lw, lh };
}
function meldCount(o) {
  return (o.melds || []).reduce((a, m) => a + m.length, 0);
}
/* RUN BANKED (the Cards & Board marquee), the header's score stepping aside so one figure shows. */
function rrBanked(p, stats, total, sub) {
  banked(p, stats, total, sub);
  p.querySelector(".gfs").style.visibility = "hidden";
}

/* ---- The reveal: a picture of the run. ---- */
/* The run as turns: where each card came from (stock or discard), what was thrown, and the cards in melds after it. */
const RUN = [
  { from: "S", drew: "8D", threw: "KH", melded: 3 },
  { from: "D", drew: "KH", threw: "KH", melded: 3 },
  { from: "S", drew: "2C", threw: "2C", melded: 3 },
  { from: "S", drew: "9C", threw: "QD", melded: 3 },
  { from: "S", drew: "7S", threw: "8D", melded: 4 },
  { from: "S", drew: "JC", threw: "JC", melded: 4 },
  { from: "S", drew: "9D", threw: "3H", melded: 6 },
  { from: "S", drew: "10H", threw: "10H", melded: 6 },
  { from: "D", drew: "9H", threw: "KC", melded: 7 },
];
function rrReveal(p, o) {
  const r = el(p, "rv");
  const hd = el(r, "rvhd");
  el(hd, "rvname", {}, "Rummy Rush");
  el(hd, "rvsub", {}, o.out ? "You went out" : "Time · the buzzer");
  el(r, "rvscore", {}, String(o.score));
  el(r, "rvline", { "data-fit": "1" }, o.line);
  // The picture: your final table on a small felt, the melds spread and the loose cards beside them.
  const cw = H > 700 ? 58 : 44;
  const pich = Math.round(cw * CARD_AR) + 58 + ((o.loose || []).length ? 22 : 0);
  const pic = el(r, "rvpic", { height: pich });
  el(pic, "baize");
  el(pic, "lamp");
  const looseW = (o.loose || []).length ? cw + ((o.loose.length - 1) * cw * 0.62) + 16 : 0;
  const MATMIN = 112;
  const meldW = (m) => Math.max(MATMIN - 10, cw + (m.length - 1) * cw * 0.5);
  const meldsW = o.melds.reduce((a, m) => a + meldW(m) + 16, -16);
  let x = Math.max(10, Math.round((W - 32 - meldsW - looseW) / 2));
  for (const m of o.melds) {
    const w = meldW(m), cx = x + (w - (cw + (m.length - 1) * cw * 0.5)) / 2;
    const mat = el(pic, "mat lit", { left: x - 5, top: 26, width: w + 10, height: Math.round(cw * CARD_AR) + 30 });
    el(mat, "matlbl", { "data-fit": "1" }, meldTag(m));
    m.forEach((c, k) => card(pic, c, cx + k * cw * 0.5, 48, cw, { z: 5 + k }));
    x += w + 16;
  }
  (o.loose || []).forEach((c, k) => card(pic, c, x + k * cw * 0.62, 48, cw, { z: 20 + k, dim: true }));
  if (o.loose && o.loose.length) {
    const t = el(pic, "lbl warn", { left: x - 8, top: 48 + Math.round(cw * CARD_AR) + 8, width: Math.max(90, W - 32 - x - 4) }, `${o.loose.reduce((a, c) => a + pts(c), 0)} PTS LEFT`);
    t.style.textAlign = "left";
    t.dataset.fit = "1";
  }
  // The turns: a tick a turn, the stock or discard draw, the discarded card, and how many of seven were in melds.
  const tl = el(r, "rvturns");
  el(tl, "rvh", {}, "Your turns");
  const row = el(tl, "rvrow");
  const n = o.turns.length;
  const tw = Math.floor((W - 32 - (n - 1) * 4) / n);
  o.turns.forEach((t, i) => {
    const c = el(row, "rvt" + (t.melded === 7 ? " out" : ""), { width: tw });
    const bar = el(c, "rvbar");
    el(bar, "rvfill", { height: `${Math.round((t.melded / 7) * 100)}%` });
    card(c, t.threw, (tw - Math.min(tw, 30)) / 2, 0, Math.min(tw, 30), { z: 2, dim: t.melded === 7 && false });
    el(c, "rvfrom" + (t.from === "D" ? " d" : ""));
    el(c, "rvn", {}, String(i + 1));
  });
  const key = el(tl, "rvkey");
  el(key, "rvdot");
  el(key, "rvkt", {}, "from the stock");
  el(key, "rvdot d");
  el(key, "rvkt", {}, "from the pile");
  el(key, "rvkt", {}, "· gold: cards in melds");
  const nums = el(r, "rvnums");
  for (const [k, v] of o.nums) {
    const b = el(nums, "rvnum");
    el(b, "rvv", {}, v);
    el(b, "rvk", { "data-fit": "1" }, k);
  }
  return r;
}

const HAND0 = { melds: [["4S", "5S", "6S"]], loose: ["9D", "9C", "3H", "QD"] };
const rrFrames = [
  { id: "today-play", tag: "Today", today: true, cap: `Today, a few turns in: the hand ${TODAY.hand} px wide along the bottom, melds marked by a thin gold line, a wide empty band in the middle.`,
    draw: (p) => { const i = document.createElement("img"); i.className = "today"; i.src = `assets/today/rummy-${SIZE}-play.jpg`; p.appendChild(i); } },
  { id: "new-start", tag: "New · draw", cap: `New: the hand laid on the felt. Melds as tagged spreads in the middle (${RR.meld} px cards), loose cards along the bottom (${RR.loose} px, today ${TODAY.hand} px, +${Math.round((RR.loose / TODAY.hand - 1) * 100)} %), the piles ${RR.pile} px at the top. One figure: the header's score.`,
    draw: (p) => rrTable(p, { score: 64, turn: 4, stock: 40, discard: "QC", ...HAND0, prompt: ["DRAW · TAP THE STOCK OR THE DISCARD"] }) },
  { id: "new-drawn", tag: "New · discard", cap: "After a draw: the 7♠ lands on the run it extends (lifted, gold), the run's tag grows to 4–7 ♠; eight cards on the felt, the prompt asks for a discard.",
    draw: (p) => rrTable(p, { score: 86, turn: 5, stock: 39, discard: "QC", melds: [["4S", "5S", "6S", "7S"]], loose: ["9D", "9C", "3H", "QD"], drawn: "7S", prompt: ["DISCARD · TAP A CARD"] }) },
  { id: "one-away", tag: "New · one away", cap: "One away: a small juice pill names the cards that would take you out, and the discard glows when it is one of them.",
    draw: (p) => rrTable(p, { score: 118, turn: 9, stock: 35, discard: "9H", discardGlow: true, melds: [["4S", "5S", "6S", "7S"]], loose: ["9D", "9C", "KC"], prompt: ["ONE AWAY · 9♥ OR 9♠"] }) },
  { id: "win-1-rummy", tag: "Win · 1", cap: "Win: the 9♥ completes the set, the King goes to the pile, and the two spreads slide up and open wide, lit gold under the lamp. \"RUMMY!\" is the only word, small, on the felt.",
    draw: (p) => {
      const L = rrTable(p, { score: 186, turn: 9, stock: 35, discard: null, melds: [["4S", "5S", "6S", "7S"], ["9D", "9C", "9H"]], loose: [], lit: true, out: true, flying: "KC", time: 0.42 });
      const j = juice(L.f, 0, L.meldBottom + 16, "RUMMY! · OUT IN 9 TURNS");
      j.style.left = "50%";
      j.style.transform = "translateX(-50%)";
      sparks(L.f, L.fw / 2, (L.meldY + L.meldBottom) / 2, L.fw * 0.46);
    } },
  { id: "win-2-run-banked", tag: "Win · banked", cap: "Then RUN BANKED: the four parts as today (melded, went out, quick out, speed), the score once.",
    draw: (p) => {
      rrTable(p, { score: 186, turn: 9, stock: 35, discard: "KC", melds: [["4S", "5S", "6S", "7S"], ["9D", "9C", "9H"]], loose: [], lit: true, out: true, time: 0.42 });
      rrBanked(p, [["Melded", "7 of 7 · 110"], ["Went out", "20"], ["Quick out · 9 turns", "36"], ["Speed · 21.4 s", "20"]], 186, "Run 4–7 ♠ · set of nines");
    } },
  { id: "loss-1-buzzer", tag: "Loss · 1", cap: "Loss (the buzzer): your melds stay lit; the cards left over dim on the felt under a red outline, their points counted on their row. \"TIME\" in red, small.",
    draw: (p) => {
      const L = rrTable(p, { score: 77, turn: 14, stock: 30, discard: "JD", melds: [["4S", "5S", "6S"], ["QC", "QD", "QS"]], loose: ["9C", "KH"], lit: true, dimLoose: true, warnLoose: true, time: 0 });
      const t = juice(L.f, 0, L.promptY, "TIME · ONE CARD SHORT", "pill red");
      t.style.left = "50%";
      t.style.transform = "translateX(-50%)";
    } },
  { id: "loss-2-run-banked", tag: "Loss · banked", cap: "Then RUN BANKED: melded counts the six cards in melds; no out, quick out or speed.",
    draw: (p) => {
      rrTable(p, { score: 77, turn: 14, stock: 30, discard: "JD", melds: [["4S", "5S", "6S"], ["QC", "QD", "QS"]], loose: ["9C", "KH"], lit: true, dimLoose: true, warnLoose: true, time: 0 });
      rrBanked(p, [["Melded", "6 of 7 · 77"], ["Went out", "0"], ["Left in hand", "9♣ K♥ · 19 pts"]], 77, "The buzzer · one card short");
    } },
  { id: "today-reveal", tag: "Today · reveal", today: true, cap: "Today's reveal: four numbers and a still of the final table.",
    draw: (p) => { const i = document.createElement("img"); i.className = "today"; i.src = `assets/today/rummy-${SIZE}-reveal.jpg`; p.appendChild(i); } },
  { id: "reveal-win", tag: "Reveal · out", cap: "New reveal: the score, one line, a picture of your final table (spreads tagged), and your turns as a strip: each turn's thrown card, where you drew from, and a gold bar for the cards in melds after it, the last turn lit.",
    draw: (p) => rrReveal(p, { out: true, score: 186, line: "Out in 9 turns · 21.4 s · 2 from the pile", melds: [["4S", "5S", "6S", "7S"], ["9D", "9C", "9H"]], loose: [], turns: RUN,
      nums: [["Melded", "7/7"], ["Turns", "9"], ["Out in", "21.4 s"]] }) },
  { id: "reveal-loss", tag: "Reveal · buzzer", cap: "The same reveal after the buzzer: the cards left over dimmed with their points, the strip ending short of seven.",
    draw: (p) => rrReveal(p, { out: false, score: 77, line: "6 of 7 melded at the buzzer · 19 pts left", melds: [["4S", "5S", "6S"], ["QC", "QD", "QS"]], loose: ["9C", "KH"],
      turns: RUN.slice(0, 8).map((t, i) => ({ ...t, melded: Math.min(6, t.melded) })).concat([{ from: "S", drew: "JD", threw: "JD", melded: 6 }]).concat([{ from: "S", drew: "2D", threw: "2D", melded: 6 }]),
      nums: [["Melded", "6/7"], ["Turns", "10"], ["Left", "19 pts"]] }) },
];
/* Gold sparks round the spreads (the win's light, drawn once; display only). */
function sparks(parent, cx, cy, r) {
  const NS = "http://www.w3.org/2000/svg";
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("class", "fx");
  s.setAttribute("width", W);
  s.setAttribute("height", H);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26; i++) {
    const a = rnd() * Math.PI * 2, d = r * (0.7 + rnd() * 0.5);
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.55;
    const c = document.createElementNS(NS, "circle");
    c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", 1 + rnd() * 2.2);
    c.setAttribute("fill", i % 3 ? "#FFE7A6" : "#fff");
    c.setAttribute("opacity", 0.55 + rnd() * 0.45);
    s.appendChild(c);
  }
  parent.appendChild(s);
}
const rrNotes = `
<h2>What changes (display only)</h2>
<p>Rules, deal and scoring are unchanged (<span class="stamp">rummyRev 1</span>, still unregistered): drawing, discarding, going out and the buzzer work as today; this is the look and layout only.</p>
<p><b>The hand on the felt.</b> Today the hand is one row along the bottom with melds marked by a thin gold line under them, and a wide empty band above it. Here the melds are laid in the middle as tagged spreads ("RUN · 4–7 ♠", "SET · NINES") on a faint lit patch, and the loose cards sit along the bottom, so what you have and what you still need read at a glance. Every card is still in your hand and any card is tapped to discard, as today. On Hard and Expert, which show no melds today, every card stays in the bottom row in suit order and the middle shows the table's lamp only.</p>
<p><b>Card sizes</b> on this phone: loose ${RR.loose} px (today ${TODAY.hand} px), spreads ${RR.meld} px, piles ${RR.pile} px (today ${TODAY.pile} px). The signed-off card games' cards are about ${TODAY.games} px here, so the loose row is ${Math.round((RR.loose / TODAY.games - 1) * 100)} % bigger than theirs.</p>
<p><b>Finishes on the table.</b> Going out: the spreads open up and light gold, the last discard flies to the pile, a small "RUMMY!" on the felt, then RUN BANKED. The buzzer: the melds stay lit, the cards left over dim under a red outline with their points, then RUN BANKED.</p>
<p><b>The reveal</b> is a picture of the run: your final table and a strip of your turns (what you threw, where you drew from, a gold bar for the cards in melds after each turn). It reads only what the server already stores from the replay, so it needs the replay's per-turn figures in the stored breakdown (no stamp).</p>`;
gallery("Rummy Rush", "Today's Rummy Rush (first half, draft PR #699) beside the redesign on the Cards & Board table signed off on 14 Dec 2026: lit green felt, a wood rail and lamp light, bigger cards, the melds laid out as tagged spreads, in-world finishes before RUN BANKED, and a reveal that draws the run.", rrFrames, rrNotes);
