// Round 2's picture list: for each game, today | round 2 at Easy, Normal and Expert, then the win and the loss.
// Each picture is taken at 375×667 and 390×844: today's frame (cut from the Dec 2026 audit sheet, PR 704, at the same
// phone size and level) on the left, round 2's page on the right, side by side at the same height. The audit drew every
// board untouched, so it has no finish: the win and loss pictures set today's Normal frame beside them.
export const GAMES = [
  { id: "exact", name: "Exact", plan: "Today’s lit target and brass tiles, kept at today’s size or larger. No “made” box: a made number is an ordinary brass tile with its step’s badge. No empty sockets: used tiles leave and the rest re-centre. The step chain is one small row of pills under the tiles, with a dot for each step par still allows." },
  { id: "ballpark", name: "Ballpark", plan: "The tall vertical ruler, wider, with the number to place in the figure and its handle on the empty right side. No “% off” while you place: the true spots, gap bars (on the right) and how far off each was arrive only when the line is done, and on the reveal." },
  { id: "pyramid", name: "Integer Pyramid", plan: "Stone blocks with a gold seam on every right sum, the pyramid centred with no gap above; the decoy’s explanation kept at Hard and Expert." },
  { id: "counterweight", name: "Counterweight", plan: "A beam that tilts big and physically, grown into the space with bigger weights; the balance shown once (the figure), the force bars unlabelled." },
  { id: "kakuro", name: "Kakuro", plan: "As round 1 (tap a clue for its digit sets, clear notes), on today’s gradient; the run’s clue shown once." },
  { id: "checkout", name: "Checkout", plan: "As round 1 (tap the lit board, the finishing ring glows), on today’s gradient; what’s left to score shown once." },
];

const CAP = { easy: "Easy", normal: "Normal", expert: "Expert", win: "Win", loss: "Loss" };
const pair = (g, i, s, cap, todayLvl, t) => ({
  game: g, name: `${g}-r2-${i}-${s}`, url: `round-2/${g}.html?s=${s}`, today: todayLvl || s, t, cap: `${CAP[s]}: ${cap}`,
});

export const SHOTS = [
  pair("exact", 1, "easy", "a two-digit target, par 2. Step 1 made: its tile carries badge ①; the next step adds to ①."),
  pair("exact", 2, "normal", "a three-digit target, par 3. 50 × 9 made (badge ①), 6 picked with × waiting; two par dots left."),
  pair("exact", 3, "expert", "target 3 of 3, par 5: three steps, two par dots; the board grows by the chain’s second row."),
  pair("exact", 4, "win", "the made tile flies into the target, which turns gold; the chain lights in gold. The figure is the par bonus.", "normal"),
  pair("exact", 5, "loss", "your closest tile is ringed red and the figure says how far off; a route that worked replaces your chain (cyan).", "normal"),
  pair("ballpark", 1, "easy", "0 to 10, numbered every tenth inside the wider track. Two placed: just your marks, no “% off” yet. The handle sits on the right."),
  pair("ballpark", 2, "normal", "0 to 1, marks only; the ruler grows up and down round the centre. Three placed, still nothing said about how close."),
  pair("ballpark", 3, "expert", "0 to 10,000, only the ends: the full height of the stage."),
  pair("ballpark", 4, "win", "the line done: your marks have dropped onto their true spots; the right side shows each gap bar and how far off it was.", "normal"),
  pair("ballpark", 5, "loss", "the line done: long gap bars on the right, in amber and red, each with how far off it was.", "normal"),
  pair("pyramid", 1, "easy", "three rows of stone with the tray under them, both centred together: no gap above. The figure is the stones left."),
  pair("pyramid", 2, "normal", "four rows; gold seams under every right sum so far, the tray right under the pyramid."),
  pair("pyramid", 3, "expert", "six rows; the decoy (one more than a real stone) dropped in: no seam, a red crack, and the figure explains it."),
  pair("pyramid", 4, "win", "every seam gold and the stones lit, from the bottom row up.", "normal"),
  pair("pyramid", 5, "loss", "empty stones show their numbers faintly; the wrong one carries a cross and what it should have been.", "normal"),
  pair("counterweight", 1, "easy", "six notches on today’s cream tiles; the beam grown across the stage, tipped towards the heavier side; the tray stays wooden."),
  pair("counterweight", 2, "normal", "eight notches: three short on the right, so the beam tips well over to the left and the left weights hang low. The balance shows once, in the figure."),
  pair("counterweight", 3, "expert", "ten notches, stacks and no numbers: the figure says which side is heavier and the tilt alone shows by how much."),
  pair("counterweight", 4, "win", "balanced: the beam has swung and settled level and turns gold.", "normal"),
  pair("counterweight", 5, "loss", "time’s up with the beam still tipped; then a way that worked: the ringed weight moves to the cyan notch.", "normal", 2),
  pair("kakuro", 1, "easy", "5 × 5 on today’s gradient: the square you’re on (cyan) and its run; the figure is what the run still needs, so its clue shows once, on the grid."),
  pair("kakuro", 2, "normal", "6 × 6; the grid grows up and down round the centre, pencil notes in a clear 3 × 3."),
  pair("kakuro", 3, "expert", "7 × 7, the largest; squares stay big enough for 12 px notes."),
  pair("kakuro", 4, "win", "the grid lights in gold, every clue ticks green.", "normal"),
  pair("kakuro", 5, "loss", "wrong digits in red with the right one in the corner, the runs they break in red, empty squares show their digit faintly.", "normal"),
  pair("checkout", 1, "easy", "today’s board, lit and tapped directly: finish on any dart, so the whole edge glows; the smallest board."),
  pair("checkout", 2, "normal", "double out, so the double ring glows cyan. What’s left shows once, in the figure; the dart thrown shows once, in the darts row."),
  pair("checkout", 3, "expert", "treble out with minus wedges and exactly 4 darts: the treble ring glows; the biggest board."),
  pair("checkout", 4, "win", "“Game shot” on the board as the finishing double flashes gold; the figure says how many darts it took.", "normal", 0.6),
  pair("checkout", 5, "loss", "T20 takes it past zero: “Bust” on the board, the darts struck out; the figure says by how much.", "normal", 1),
];
