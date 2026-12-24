/**
 * What a win and a loss are, game by game (docs/build-dec-2026/README.md "Win or loss"). Written from each game's page
 * (docs/gameplay/games/<id>.md); it adds no rule. `win` completes "a win is when ...". `losses` are the causes a finish may
 * be asked for: "clock" is time running out, the rest are the signed pictures' own names.
 *
 * `open` marks what a page does not decide, with the reading a session builds on until Joe settles it. An empty `win`
 * means the page names no win at all. Words for people and checks: nothing in the app branches on this file.
 */
export interface OutcomeRule {
  win: string;
  losses: readonly string[];
  open?: string;
}

export const OUTCOMES = {
  wordslide: { win: "every row is a valid word", losses: ["clock"] },
  letterwheel: { win: "every crossword slot is filled", losses: ["clock"] },
  wordsearch: {
    win: "every listed word is found (the hidden message is a bonus, not the win)",
    losses: ["clock"],
  },
  strikeout: { win: "all five words are solved", losses: ["clock", "strikes"] },
  swapword: { win: "all six words are correct", losses: ["clock", "swaps"] },
  tilegrid: { win: "every tile is used in one legal connected crossword", losses: ["clock"] },
  wordhunt: {
    win: "the word-value target is reached (play goes on to the buzzer for tiles)",
    losses: ["clock"],
  },
  wordsmith: { win: "the word-value target is reached", losses: ["clock", "stuck"] },
  wordthief: {
    win: "the bank target is reached (play goes on for extra value)",
    losses: ["clock"],
  },
  checkout: { win: "every target is checked out", losses: ["clock"] },
  kakuro: { win: "every square is filled with every sum met", losses: ["clock"] },
  numline: {
    win: "",
    losses: ["clock"],
    open: 'The page gives no finish: "Placing all 15 markers alone never guarantees 150". Reading until Joe decides: the stored verdict (is_correct).',
  },
  balance: { win: "every scale balances", losses: ["clock"] },
  numpyramid: { win: "every stone in both pairs is right", losses: ["clock"] },
  target: { win: "every target is made", losses: ["clock"] },
  spotdiff: {
    win: "every difference is found inside the miss allowance",
    losses: ["clock", "misses"],
  },
  pairmatch: { win: "every pair is matched", losses: ["clock"] },
  maze: { win: "the exit is reached with every required key", losses: ["clock"] },
  bomb: { win: "the bomb is defused", losses: ["clock"] },
  commonground: { win: "the pair goal is reached", losses: ["clock"] },
  cups: {
    win: "all 12 shuffles are played with at least 10 right (11 on Expert)",
    losses: ["clock", "answer"],
  },
  landing: { win: "the full period is survived with no collision", losses: ["collision"] },
  push: { win: "every crate is on a mark", losses: ["clock"] },
  gravity: { win: "every board is cleared", losses: ["clock"] },
  pipes: { win: "every pipe is wet with every opening matched", losses: ["clock"] },
  blockparty: { win: "every free square is covered with the edges matched", losses: ["clock"] },
  unblock: { win: "every marked vehicle is at its gate at once", losses: ["clock"] },
  iceslide: { win: "the gold exit is reached", losses: ["clock"] },
  laser: { win: "all six gems are lit in one safe firing", losses: ["clock"] },
  flow: { win: "every pair is joined and the board is full", losses: ["clock"] },
  trio: { win: "the trio goal is reached (play goes on for extras)", losses: ["clock"] },
  blueprint: { win: "every shadow matches", losses: ["clock"] },
  untangle: { win: "no threads cross", losses: ["clock"] },
  rings: { win: "every jewel meets its mark", losses: ["clock"] },
  tents: { win: "every rule of the field is met", losses: ["clock"] },
  lightup: { win: "every square is lit with every wall met and no clash", losses: ["clock"] },
  trail: { win: "one path fills the board with every clue and crossing met", losses: ["clock"] },
  bridges: { win: "every island is joined with every number and reef met", losses: ["clock"] },
  shikaku: { win: "the grid is covered by valid rectangles", losses: ["clock"] },
  nonogram: { win: "every row and column matches", losses: ["clock"] },
  minesweeper: { win: "every safe square is open", losses: ["clock"] },
  sudoku: { win: "the grid is complete and correct", losses: ["clock"] },
  safe: { win: "the safe opens", losses: ["clock"] },
  tubes: { win: "every flask is one full colour", losses: ["clock", "pours"] },
  fillomino: { win: "the board is filled legally", losses: ["clock"] },
  fences: { win: "one loop meets every clue", losses: ["clock"] },
  tower: { win: "every ring is on the gold post", losses: ["clock"] },
  flood: { win: "every tile is flooded and the territories are one", losses: ["clock", "moves"] },
  queens: { win: "every crown is placed legally", losses: ["clock"] },
  roundtrip: {
    win: "the tour is closed (the shortest route is a bonus, not the win)",
    losses: ["clock"],
  },
  codebreaker: { win: "the code is found", losses: ["clock", "tries"] },
  balltrack: { win: "every marble reaches its own cup in one run", losses: ["clock"] },
  whack: {
    win: "",
    losses: ["clock"],
    open: "The page scores hits and reactions and names no goal. Reading until Joe decides: the stored verdict (is_correct).",
  },
  numhunt: { win: "every number is tapped in order", losses: ["clock"] },
  chain: { win: "the whole chain is finished", losses: ["clock"] },
  clayshoot: {
    win: "",
    losses: ["clock"],
    open: "The page scores the share of clays hit and names no goal. Reading until Joe decides: the stored verdict (is_correct).",
  },
  tendrop: { win: "every target is made", losses: ["clock"] },
  snap: {
    win: "at least 19 of 21 catches with at most three false taps (Normal)",
    losses: ["clock", "answer"],
  },
  sprint: { win: "the finish line is crossed", losses: ["clock"] },
  truecolours: {
    win: "all 20 cards are played with at least 18 right",
    losses: ["clock", "answer"],
  },
  matchup: {
    win: "",
    losses: ["clock"],
    open: "The page lists colour targets and chests but never calls meeting them the finish. Reading: every target met (the sim's `full`), else the clock.",
  },
  bubble: { win: "the reef is cleared", losses: ["clock", "line"] },
  inkbridge: { win: "every coin is potted", losses: ["clock"] },
  tilt: { win: "every maze is cleared", losses: ["clock"] },
  outpost: {
    win: "the core still stands when the last enemy is dealt with or time ends",
    losses: ["core"],
  },
  storm: { win: "the full 90 seconds are survived", losses: ["struck"] },
  chargebank: {
    win: "",
    losses: ["wiped"],
    open: "The page has no lives and no finish; the target is only a scale. Reading (the renderer's chargebankWon): the buzzer with nothing lost unbanked.",
  },
  circuit: { win: "sparks are left at the buzzer", losses: ["burnout"] },
  divide: {
    win: "",
    losses: ["clock", "lives"],
    open: "The run can end at the buzzer with lives left and the land target unmet, or met without all beacons and chains. Reading: the land target reached (`targetTick`).",
  },
  reactor: { win: "the buzzer is reached without a meltdown", losses: ["meltdown"] },
  skyline: {
    win: "",
    losses: ["clock", "lives"],
    open: '"Build the tallest tower you can" names no goal short of 200. Reading: all 40 floors landed.',
  },
  flip: {
    win: "",
    losses: ["clock"],
    open: "No lives, no elimination and no finish line are named. Reading: open; the signed loss has no cause in its name.",
  },
  ricochet: {
    win: "the summit is reached",
    losses: ["clock", "blade"],
    open: "Win is decided. The signed blade loss is not: the page says a hit never ends the climb.",
  },
  orbit: { win: "the sun is reached", losses: ["clock"] },
  bastion: { win: "all five waves are survived", losses: ["breach"] },
  swing: {
    win: "the line is crossed",
    losses: ["clock", "grip"],
    open: "Win is decided. The signed grip loss is not: the page says a fall never ends the race.",
  },
  nightshift: {
    win: "the van is reached with all three bars",
    losses: ["clock", "beam"],
    open: "Win is decided. The signed beam loss is not: the page says being spotted never ends the run.",
  },
  vertigo: {
    win: "the finish gate is crossed",
    losses: ["clock", "edge"],
    open: "Win is decided. The signed edge loss is not: the page says a fall never ends the race.",
  },
  swerve: { win: "the buzzer is reached with a shield left", losses: ["shields"] },
  goldrush: {
    win: "",
    losses: ["clock"],
    open: "The page asks for the most valuable haul and names no goal. Reading (the sim's `ended` 1): 200 banked.",
  },
  touchdown: { win: "all five pads are landed", losses: ["clock", "fuel"] },
  blockfall: {
    win: "",
    losses: ["clock", "entry"],
    open: "The page names no finish. Blocked entry is a loss; the buzzer is not decided, though the signed set has a time loss. Reading: 200 reached.",
  },
  breaker: { win: "the wall is cleared", losses: ["clock", "drain"] },
  snake: {
    win: "",
    losses: ["clock", "rock", "tail"],
    open: "A crash is a loss. Whether the buzzer below 200 is one is not said; the signed set has a time loss. Reading: 200 reached.",
  },
  hover: { win: "the line is crossed", losses: ["clock"] },
  cross: { win: "all five deliveries are made", losses: ["clock", "gap", "traffic"] },
  wavefront: { win: "the mothership falls", losses: ["clock", "line", "ship"] },
  rally: {
    win: "",
    losses: ["clock", "drain"],
    open: "Last life is a loss. Whether the buzzer below 200 is one is not said; the signed set has a time loss. Reading: 200 reached.",
  },
  burst: { win: "every wave is cleared", losses: ["clock", "impact"] },
  beat: {
    win: "",
    losses: ["hold", "notes"],
    open: "Every run finishes the chart and nothing eliminates, so the page has no loss. The signed set has two (hold, notes). Reading: open.",
  },
  pinball: { win: "every table objective is lit (the maximum)", losses: ["clock", "drain"] },
  racing: {
    win: "the finish line is crossed",
    losses: ["clock", "overtaken"],
    open: 'The page says "first over the line" and also pays 150 for finishing. Reading: crossing the line is the win; the signed overtaken loss needs Joe\'s word.',
  },
  minigolf: { win: "every hole is holed", losses: ["clock", "strokes"] },
  curling: {
    win: "",
    losses: ["clock", "outdrawn"],
    open: '"Equal or empty live houses draw": a draw is neither a win nor a loss here. Reading: an own stone nearest the button is a win.',
  },
  pool: { win: "the black is potted legally", losses: ["clock", "jaw", "scratch"] },
  downhill: {
    win: "the finish line is crossed",
    losses: ["clock", "penalty", "slower"],
    open: "The signed penalty and slower losses happen after a finish, which the page pays 150 for. Reading: crossing the line is the win.",
  },
  slipstream: {
    win: "",
    losses: ["clock", "outsprinted"],
    open: '"First human over the line" and 150 for finishing at all disagree when a scripted rider wins. Reading (the stage\'s own hold): first place is the win, outsprinted otherwise.',
  },
  puckrush: {
    win: "the goal quota is reached",
    losses: ["clock", "conceded", "save"],
    open: "Win is decided. The signed conceded and save losses are not: the page ends a run only at the quota or the clock.",
  },
  alleyroll: {
    win: "",
    losses: ["clock", "last-ball"],
    open: "The page stops at the last ball, the cap or the clock and names no goal. Reading: 200 reached.",
  },
  bintoss: {
    win: "",
    losses: ["clock", "rim"],
    open: "The page ends on the throw limit or the clock and names no goal. Reading: 200 reached.",
  },
  bullseye: {
    win: "",
    losses: ["clock", "wide"],
    open: "The page ends when the quiver or the clock runs out and names no goal. Reading: open.",
  },
  homerun: {
    win: "",
    losses: ["clock", "catch", "strikeout"],
    open: "The page stops at the out limit or the clock and names no goal. Reading: open.",
  },
  freekick: {
    win: "",
    losses: ["clock", "save", "woodwork"],
    open: "The page counts goals until the kicks or the clock run out and names no goal. Reading: open.",
  },
  fivehands: {
    win: "",
    losses: ["clock"],
    open: "The page scores completed hands and names no finish. Reading: every hand completed.",
  },
  tripeaks: { win: "every peak is cleared, the parked card too", losses: ["clock", "stuck"] },
  mahjong: { win: "every pair is cleared", losses: ["clock"] },
  freecell: { win: "every card is home", losses: ["clock"] },
  rummy: { win: "the hand goes out", losses: ["clock"] },
} as const satisfies Record<string, OutcomeRule>;

/** The games whose page leaves something for Joe to settle. */
export const OPEN_OUTCOMES = Object.entries(OUTCOMES as Record<string, OutcomeRule>)
  .filter(([, rule]) => rule.open)
  .map(([type]) => type);
