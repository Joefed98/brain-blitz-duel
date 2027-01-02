/**
 * What a win and a loss are, game by game (docs/build-dec-2026/README.md "Win or loss"). Written from each game's page
 * (docs/gameplay/games/<id>.md) and Joe's decisions of 24 Dec 2026; it adds no rule. `win` completes "a win is when ...".
 * `losses` are the causes a finish may be asked for: "clock" is time running out, the rest are the signed pictures' names.
 *
 * Joe, 24 Dec 2026:
 *  1. a page that names no win (the game only scores): 150 or more is the win, crash or no crash. `readFrom` says where the
 *     150 is read: "phone score" is the run's own score on the phone at its end (`scoreOutcome`, `runScoreOutcome`), "stored
 *     score" is the server's, which the finish waits for (`storedScoreOutcome`);
 *  2. a signed loss that does not end the run: the round is lost on the clock, and the finish shown is the one for whatever
 *     last set the player back. `setback` says how that is read (setbacks.ts, downhillSetback.ts); none of it: "clock";
 *  3. a stated objective: completed is a win.
 *
 * `open` would mark something a page still leaves undecided. Words for people and checks: nothing in the app branches here.
 */
export interface OutcomeRule {
  win: string;
  losses: readonly string[];
  readFrom?: "phone score" | "stored score";
  setback?: string;
  /** A signed loss picture the game can never reach, and why. Its session draws no finish for it. */
  unreachable?: string;
  open?: string;
}

export const OUTCOMES = {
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
  blowfirst: { win: "every bomb is made safe or has blown with a lamp still lit", losses: ["answer"] },
  kakuro: { win: "every square is filled with every sum met", losses: ["clock"] },
  numline: {
    win: "the run scores 150 or more",
    losses: ["clock"],
    readFrom: "stored score",
  },
  balance: { win: "every scale balances", losses: ["clock"] },
  numpyramid: { win: "every stone in both pyramids is right", losses: ["clock"] },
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
    win: "all 8 heats are played with at least 7 right",
    losses: ["clock", "answer"],
  },
  onematch: { win: "the run scores 150 or more", losses: ["short"], readFrom: "phone score" },
  tightfit: { win: "the end of the tunnel is reached with a shield left", losses: ["crash"] },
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
    win: "the run scores 150 or more",
    losses: ["clock"],
    readFrom: "phone score",
  },
  numhunt: { win: "every number is tapped in order", losses: ["clock"] },
  chain: { win: "the whole chain is finished", losses: ["clock"] },
  clayshoot: {
    win: "the run scores 150 or more",
    losses: ["clock"],
    readFrom: "phone score",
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
    win: "the run scores 150 or more",
    losses: ["clock"],
    readFrom: "phone score",
  },
  bubble: { win: "the reef is cleared", losses: ["clock", "line"] },
  inkbridge: { win: "every coin is potted", losses: ["clock"] },
  tilt: { win: "every maze is cleared", losses: ["clock"] },
  outpost: {
    win: "the base still stands when the last enemy is dealt with or time ends",
    losses: ["core"],
  },
  storm: { win: "the full 90 seconds are survived", losses: ["struck"] },
  chargebank: {
    win: "the run scores 150 or more",
    losses: ["wiped"],
    readFrom: "phone score",
  },
  circuit: {
    win: "sparks are left at the buzzer",
    losses: ["burnout"],
    unreachable: "time: a round that reaches the buzzer still has a spark, so it is the win",
  },
  onebolt: { win: "every hall is blown", losses: ["clock", "bolts"] },
  // The last ship is down or landed well before the buzzer, so a round never ends on the clock.
  hitme: { win: "every ship is dealt with and a life is left", losses: ["lives"] },
  divide: { win: "three quarters of the board is claimed", losses: ["clock", "lives"] },
  // retired 31 Dec 2026, kept for its return: reactor: {
  //   win: "the buzzer is reached without a meltdown",
  //   losses: ["meltdown"],
  //   unreachable:
  //     "time: reaching the buzzer is the win; a meltdown on the last tick is still a meltdown",
  // },
  skyline: {
    win: "the run scores 150 or more",
    losses: ["clock", "lives"],
    readFrom: "phone score",
  },
  flip: {
    win: "the Captain is out of the cave before the clock (the sprint); before that, the run scores 150 or more",
    losses: ["clock"],
    readFrom: "phone score",
  },
  ricochet: {
    win: "the summit is reached",
    losses: ["clock", "blade"],
    setback: "blade: `hits` above 0 (a blade or a shuriken knocked the climber down)",
  },
  orbit: { win: "the sun is reached", losses: ["clock"] },
  bastion: { win: "all five waves are survived", losses: ["breach"] },
  swing: {
    win: "the line is crossed",
    losses: ["clock", "grip"],
    setback:
      "grip: in the forest race (swingRev 24) `falls` above 0 (a fall in the river); before it `restarts` above 0 (a river fall, a failed ledge or the chase; each puts the hero back)",
  },
  nightshift: {
    win: "the van is reached with all three bars",
    losses: ["clock", "beam"],
    setback: "beam: `seen` above 0 (each sighting sends the thief to the floor's entrance)",
  },
  vertigo: {
    win: "the finish gate is crossed",
    losses: ["clock", "edge"],
    setback: "edge: `falls` above 0 (each fall sets the ball down a little back, held for a moment)",
  },
  swerve: { win: "the finish ring is flown through before the clock (the race); before that, the buzzer is reached with a shield left", losses: ["clock", "shields"] },
  goldrush: {
    win: "the run scores 150 or more",
    losses: ["clock"],
    readFrom: "phone score",
  },
  // retired 31 Dec 2026, kept for its return: touchdown: { win: "all five pads are landed", losses: ["clock", "fuel"] },
  fragile: { win: "every globe is through the ring or gone, with fewer than four broken", losses: ["clock", "broken"] },
  // retired 31 Dec 2026, kept for its return: bringdown: { win: "every tower of all five blocks is down", losses: ["clock", "charges"] },
  pastlives: { win: "every life's cells are picked up", losses: ["clock", "touched"] },
  sender: { win: "all six waves are cleared", losses: ["clock", "city"] },
  // retired 31 Dec 2026, kept for its return: swallow: { win: "the sun is eaten", losses: ["clock", "burned", "torn", "faded"] },
  flail: { win: "all six waves are wrecked, the boss with them", losses: ["clock", "shields"] },
  blockfall: {
    win: "the run scores 150 or more",
    losses: ["clock", "entry"],
    readFrom: "phone score",
  },
  breaker: { win: "the wall is cleared", losses: ["clock", "drain"] },
  snake: {
    win: "the run scores 150 or more",
    losses: ["clock", "rock", "tail"],
    readFrom: "phone score",
  },
  hover: { win: "the line is crossed", losses: ["clock"] },
  cross: { win: "all five deliveries are made", losses: ["clock", "gap", "traffic"] },
  wavefront: { win: "the mothership falls", losses: ["clock", "line", "ship"] },
  rally: {
    win: "the run scores 150 or more",
    losses: ["clock", "drain"],
    readFrom: "phone score",
  },
  burst: { win: "every wave is cleared", losses: ["clock", "impact"] },
  beat: {
    win: "the run scores 150 or more",
    losses: ["hold", "notes"],
    readFrom: "phone score",
  },
  pinball: { win: "every table objective is lit (the maximum)", losses: ["clock", "drain"] },
  racing: {
    win: "the finish line is crossed",
    losses: ["clock", "overtaken"],
    setback:
      "overtaken: `contacts` above 0 (grass or tyre wall, the only thing in the run that gives a rival the place; the sim holds no rivals)",
  },
  minigolf: { win: "every hole is holed", losses: ["clock", "strokes"] },
  curling: {
    win: "the run scores 150 or more",
    losses: ["clock", "outdrawn"],
    readFrom: "phone score",
  },
  pool: { win: "the black is potted legally", losses: ["clock", "jaw", "scratch"] },
  downhill: {
    win: "the finish line is crossed",
    losses: ["clock", "penalty", "slower"],
    setback:
      "penalty: the last gate missed. slower: the last split behind par. Whichever is further down the hill, the penalty on a tie",
  },
  // retired 31 Dec 2026, kept for its return: stampede: { win: "the squad gets over all three walls", losses: ["clock", "crash"] },
  slipstream: {
    win: "the run scores 150 or more",
    losses: ["clock", "outsprinted"],
    readFrom: "phone score",
  },
  // All-Rounder (2 Jan 2027): a meeting won is 120 points, an average of 24 an event (ROUNDER_WIN, allrounder.renderer.ts).
  allrounder: { win: "the five events are worth 120 or more", losses: ["short"], readFrom: "phone score" },
  puckrush: {
    win: "the goal quota is reached",
    losses: ["clock", "conceded", "save"],
    setback:
      "save: `saves` above 0 (the keeper stopped a shot). conceded: never in the parallel game, where nothing can be scored against you; keep its picture for the live match",
  },
  // retired 31 Dec 2026, kept for its return: alleyroll: {
  //   win: "the run scores 150 or more",
  //   losses: ["clock", "last-ball"],
  //   readFrom: "phone score",
  // },
  // retired 31 Dec 2026, kept for its return: bintoss: {
  //   win: "the run scores 150 or more",
  //   losses: ["clock", "rim"],
  //   readFrom: "phone score",
  // },
  bullseye: {
    win: "the run scores 150 or more",
    losses: ["clock", "wide"],
    readFrom: "phone score",
  },
  // retired 31 Dec 2026, kept for its return: homerun: {
  //   win: "the run scores 150 or more",
  //   losses: ["clock", "catch", "strikeout"],
  //   readFrom: "phone score",
  // },
  // retired 31 Dec 2026, kept for its return: freekick: {
  //   win: "the run scores 150 or more",
  //   losses: ["clock", "save", "woodwork"],
  //   readFrom: "phone score",
  // },
  fivehands: {
    win: "the run scores 150 or more",
    losses: ["clock"],
    readFrom: "phone score",
  },
  tripeaks: { win: "every peak is cleared, the parked card too", losses: ["clock", "stuck"] },
  mahjong: { win: "every pair is cleared", losses: ["clock"] },
  freecell: { win: "every card is home", losses: ["clock"] },
  // retired 31 Dec 2026, kept for its return: rummy: { win: "the hand goes out", losses: ["clock"] },
} as const satisfies Record<string, OutcomeRule>;

/** The games whose page leaves something for Joe to settle: none since 24 Dec 2026. */
export const OPEN_OUTCOMES = Object.entries(OUTCOMES as Record<string, OutcomeRule>)
  .filter(([, rule]) => rule.open)
  .map(([type]) => type);
