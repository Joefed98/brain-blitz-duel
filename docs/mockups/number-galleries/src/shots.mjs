// The picture list: one entry per picture, each taken at 375×667 and 390×844. `t` freezes an animation at that
// second; `strip` takes a frame at each time and joins them side by side. `cap` is the index's caption.
const LEVELS = ["easy", "normal", "hard", "expert"];
const levels = (g, caps) => LEVELS.map((l, i) => ({ game: g, name: `${g}-${i + 1}-${l}`, url: `${g}.html?s=${l}`, cap: caps[i] }));
const today = (g) => ({ game: g, name: `${g}-0-today-vs-proposed`, url: `compare.html?g=${g}`, cap: "Today (from the audit, PR 704) beside the proposal, both Normal." });

export const GAMES = [
  { id: "exact", name: "Exact", plan: "Brass number tiles round a lit target; the chain of steps fills in as you build it. The elegance bonus becomes a fewest-steps (par) bonus: 20 at par or fewer, falling to 0 at twice par." },
  { id: "ballpark", name: "Ballpark", plan: "A tall vertical ruler in place of the short line, so placing is precise; a gap bar after each place. Full credit within 3 %, zero at 20 %, bullseye within 1.5 %." },
  { id: "pyramid", name: "Integer Pyramid", plan: "Stone blocks; a gold seam on every right sum; one tempting near-miss decoy at Hard and Expert." },
  { id: "counterweight", name: "Counterweight", plan: "A real tilting beam on chains; the turning force on each side as two bars that meet when it balances. Nothing covers a pill." },
  { id: "kakuro", name: "Kakuro", plan: "Tap a clue to see its possible digit sets; pencil notes clear and readable." },
  { id: "checkout", name: "Checkout", plan: "A big lit dartboard you tap directly, replacing number + Single/Double/Treble + Throw; the ring you must finish on glows. Win: “Game shot”. Loss: bust." },
];

export const SHOTS = [
  // 1. Exact
  today("exact"),
  ...levels("exact", [
    "Easy: a two-digit target, par 2. Step 1 made (77); step 2 waiting for its second number.",
    "Normal: a three-digit target, par 3. 50 × 9 = 450 made; 6 × picked.",
    "Hard: target 1 of 2, par 4. The chain grows a row; the board grows up and down round the centre.",
    "Expert: target 3 of 3, par 5, the tallest chain. Rows shrink to fit at 375×667, never under 34 px.",
  ]),
  { game: "exact", name: "exact-5-par", url: "exact.html?s=par", cap: "How par reads: a fourth step drops under the gold par line; the bonus reads 13 of 20 (full at 3, none at 6)." },
  { game: "exact", name: "exact-6-win", url: "exact.html?s=win", cap: "Win: the chain lights up row by row in gold, the target turns gold; the result strip replaces the controls." },
  { game: "exact", name: "exact-6-win", url: "exact.html?s=win", strip: [0, 0.4, 0.8, 1.2], cap: "Win, frame strip: the chain lighting up." },
  { game: "exact", name: "exact-7-loss-closest", url: "exact.html?s=loss", t: 0.2, cap: "Loss, first: your closest number (440) with its distance, 2 off." },
  { game: "exact", name: "exact-8-loss-route", url: "exact.html?s=loss", t: 2, cap: "Loss, then: a route that worked replaces your chain (cyan, information)." },
  // 2. Ballpark
  today("ballpark"),
  ...levels("ballpark", [
    "Easy: 0 to 10, marked and numbered every tenth; the shortest ruler. Two placed, each with its gap bar.",
    "Normal: 0 to 1, marks without numbers; the ruler grows up and down round the centre.",
    "Hard: −100 to 100, the zero marked; taller again.",
    "Expert: 0 to 10,000, only the ends; the full ruler, about 560 px at 390×844 (all the space between the figure and the controls).",
  ]),
  { game: "ballpark", name: "ballpark-5-placed", url: "ballpark.html?s=placed", cap: "Just placed: the gap bar joins your mark to the true spot (diamond), in amber here, 11 % off." },
  { game: "ballpark", name: "ballpark-6-scoring", url: "ballpark.html?s=scoring", cap: "The new scoring in words, with its bands on the ruler: bullseye within 1.5 %, full credit within 3 %, nothing at 20 %." },
  { game: "ballpark", name: "ballpark-7-win", url: "ballpark.html?s=win", cap: "Win: all five within 3 %; the marks have dropped onto their true spots." },
  { game: "ballpark", name: "ballpark-7-win", url: "ballpark.html?s=win", strip: [0, 0.4, 0.8, 1.4], cap: "Win, frame strip: your marks slide onto their true spots and the gap bars close." },
  { game: "ballpark", name: "ballpark-8-loss", url: "ballpark.html?s=loss", cap: "Loss: one of five in full; the marks have dropped onto their true spots, each still labelled with how far off it was." },
  { game: "ballpark", name: "ballpark-8-loss", url: "ballpark.html?s=loss", strip: [0, 0.4, 0.8, 1.4], cap: "Loss, frame strip: the long gap bars close as the marks drop." },
];
