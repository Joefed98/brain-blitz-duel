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
  // 3. Integer Pyramid
  today("pyramid"),
  ...levels("pyramid", [
    "Easy: three rows of stone, no spare stones in the tray.",
    "Normal: four rows; gold seams under every right sum so far. The pyramid stays centred as it grows.",
    "Hard: five rows; one tempting near-miss decoy hides in the tray (one more than a real stone).",
    "Expert: six rows, the tallest; again one decoy. Stones shrink to fit at 375×667, numbers never under 15 px.",
  ]),
  { game: "pyramid", name: "pyramid-5-decoy", url: "pyramid.html?s=decoy", cap: "The decoy dropped in: no seam, a red crack and a cross; the working shows the real sum." },
  { game: "pyramid", name: "pyramid-6-win", url: "pyramid.html?s=win", cap: "Win: every seam gold and the stones lit." },
  { game: "pyramid", name: "pyramid-6-win", url: "pyramid.html?s=win", strip: [0, 0.4, 0.8, 1.2], cap: "Win, frame strip: the pyramid lights from the bottom row up." },
  { game: "pyramid", name: "pyramid-7-loss", url: "pyramid.html?s=loss", cap: "Loss: empty stones show their numbers faintly; the wrong stone carries a cross and what it should have been." },
  // 4. Counterweight
  today("counterweight"),
  ...levels("counterweight", [
    "Easy: six notches; the beam hangs on a chain and tips towards the heavier side. The force bars sit under the weights.",
    "Normal: eight notches; the right bar falls 3 short of the middle, so the bars don’t meet.",
    "Hard: ten notches with fixed iron weights (padlocked); longer chains, so the board grows down.",
    "Expert: ten notches, more weights and stacks; no numbers under the beam, so the figure reads in words and the bars alone show the gap.",
  ]),
  { game: "counterweight", name: "counterweight-5-win", url: "counterweight.html?s=win", cap: "Win: one more hang levels the beam; the bars meet in the middle and turn gold." },
  { game: "counterweight", name: "counterweight-5-win", url: "counterweight.html?s=win", strip: [0, 0.3, 0.6, 1.2], cap: "Win, frame strip: the beam swings and settles level." },
  { game: "counterweight", name: "counterweight-6-loss", url: "counterweight.html?s=loss", t: 0.2, cap: "Loss, first: no hangs left, the beam stays tipped, 2 short on the right." },
  { game: "counterweight", name: "counterweight-7-loss-route", url: "counterweight.html?s=loss", t: 2, cap: "Loss, then: a way that worked, the 1 moved to notch 3 (cyan ghost)." },
  // 5. Kakuro
  today("kakuro"),
  ...levels("kakuro", [
    "Easy: 5 × 5. The square you’re on (cyan) and its across run (pale blue); the figure is that run’s total so far.",
    "Normal: 6 × 6; the grid grows up and down round the centre.",
    "Hard: 7 across by 6 down.",
    "Expert: 7 × 7, the largest; squares stay 50 px or more at 375×667 so notes keep 12 px.",
  ]),
  { game: "kakuro", name: "kakuro-5-clue-sets", url: "kakuro.html?s=clue", cap: "Tap a clue (gold ring): the figure names it and lists every digit set that makes it; a set your digits rule out is struck through (11 in 2 with a 5 written leaves only 5 6)." },
  { game: "kakuro", name: "kakuro-6-notes", url: "kakuro.html?s=notes", cap: "Pencil on (Notes lit): notes sit in a 3 × 3, each digit in its own place, never under 11 px." },
  { game: "kakuro", name: "kakuro-7-win", url: "kakuro.html?s=win", cap: "Win: the grid lights in gold, every clue ticks green." },
  { game: "kakuro", name: "kakuro-7-win", url: "kakuro.html?s=win", strip: [0, 0.4, 0.8, 1.2], cap: "Win, frame strip: the light runs across the grid." },
  { game: "kakuro", name: "kakuro-8-loss", url: "kakuro.html?s=loss", cap: "Loss: wrong digits in red with the right one in the corner, the runs they break shown in red, empty squares show their digit faintly." },
  // 6. Checkout
  today("checkout"),
  ...levels("checkout", [
    "Easy: finish on any dart, so the whole board’s edge glows softly; small targets. The smallest board.",
    "Normal: finish on a double, so the double ring glows cyan. One dart in (T19), 40 left.",
    "Hard: the gold x4 ring, two minus wedges (red) and exactly 4 darts; a bigger board.",
    "Expert: odd targets, minus wedges, exactly 4 darts and a treble finish, so the treble ring glows; the biggest board.",
  ]),
  { game: "checkout", name: "checkout-5-tap", url: "checkout.html?s=tap", cap: "Tap the board directly: the segment under the thumb lights and a call-out above it reads D20 = 40. The tap is the throw." },
  { game: "checkout", name: "checkout-6-win", url: "checkout.html?s=win", t: 0.6, cap: "Win: “Game shot” on the board, the finishing double flashing gold and the last dart gold in the darts row." },
  { game: "checkout", name: "checkout-6-win", url: "checkout.html?s=win", strip: [0, 0.2, 0.4, 0.6], cap: "Win, frame strip: “Game shot” arrives as the double flashes." },
  { game: "checkout", name: "checkout-7-bust", url: "checkout.html?s=loss", t: 1, cap: "Loss: T20 takes 97 past zero: “Bust”, the darts struck out." },
  { game: "checkout", name: "checkout-7-bust", url: "checkout.html?s=loss", strip: [0.3, 1, 2], cap: "Loss, frame strip: the dart lands (−20), BUST, then the board starts again at 97 with 3 darts." },
];
