import { isPartyType } from "@/lib/party/catalogue";
import type { PuzzleData, PuzzleType } from "./types";

/**
 * Which fields of each puzzle type are answers. These never reach a client
 * until the round's reveal phase: they live in `duel_secrets`, which no
 * player device can read.
 */
const SECRET_KEYS: Record<PuzzleType, string[]> = {
  wordsmith: ["words", "totalPoints", "par", "source"],
  wordhunt: ["words", "totalPoints", "par", "forageVerdictRev"],
  unblock: ["minMoves", "solution"],
  blockparty: ["solution", "solutions"],
  // D2 (22 Nov 2026): a round of targets in a row keeps every target's route private too.
  target: ["solution", "solutions"],
  tilegrid: ["solution"],
  balance: ["solutions"],
  // Par is shown on the move counter; the intended words are not.
  wordslide: ["words"],
  equation: ["operators", "gapAnswers"],
  symscan: ["targets"],
  spotdiff: ["differences", "bonus"],
  // The server derives each answer directly from the stored scene.
  countup: ["counts"],
  // These types show the player everything they need on screen — there is
  // nothing extra to hide (the flashes and delays are the puzzle).
  reaction: [],
  // The seed draws the stream; submitted swipes are replayed on the server.
  stroop: [],
  numhunt: [],
  stopwatch: [],
  lightsout: ["minPresses", "solution"],
  pipes: ["solution"],
  sudoku: ["solution"],
  flow: ["solution"],
  iceslide: ["minMoves", "solution"],
  push: ["minPushes", "solution"],
  laser: ["solution"],
  tower: ["solution"],
  maze: ["solution"],
  tubes: ["minMoves", "solution"],
  safe: ["combination", "slipValues"],
  bomb: ["sequence", "required", "constraints"],
  // gravityRev 3: the boards, stars and holes are public; the minimums and shortest routes are not.
  gravity: ["minMoves", "solution", "boardMins", "boardStarMins", "boardSolutions"],
  // The rule strip and nodes are public; one searched path stays private.
  chain: [],
  // The clues are public; the picture they describe is not.
  nonogram: ["pattern", "picture"],
  // The dealt board is needed to render flips; nothing else is hidden.
  pairmatch: [],
  // Common Ground: the sequence holds no secret (the common symbol is the player's to find).
  commonground: [],
  // Landing Lights: the arrival schedule is the run itself (the phone flies it); the planner's proof is never stored.
  landing: [],
  // One Match: the bombs are all on the board; which one takes the lot is never stored.
  onematch: [],
  // Tight Fit: the crystals, holes and pars are what the player sees; the turns that fit are never stored.
  tightfit: [],
  // Par is shown to the player; the route that reaches it is not.
  flood: ["solution"],
  // The frame is public; the minimum and a shortest route are not.
  tiles: ["minMoves", "solution"],
  rings: ["minMoves", "solution"],
  // The seed is what draws the course, so the phone needs it to play; the run
  // itself is replayed on the server, so nothing is given away.
  hover: [],
  swerve: [],
  skyline: [],
  bintoss: [],
  bullseye: [],
  matchup: [],
  snake: [],
  cross: [],
  dual: [],
  ricochet: [],
  breaker: [],
  // A fixed table; the run is replayed on the server.
  pinball: [],
  // Cards & Board (30 Oct 2026): the seed deals the board in the sim; the run is replayed on the server.
  minesweeper: [],
  mahjong: [],
  homerun: [],
  freekick: [],
  racing: [],
  // Cards & Board: the deal is the seed (a bank index, or a seeded target grid); runs are replayed on the server.
  freecell: [],
  tripeaks: [],
  pokersquares: [],
  fivehands: [],
  pyramid: [],
  golfsol: [],
  rummy: [],
  muggins: [],
  // Sports: the seed (and Minigolf's pars) lay out the course; every run is replayed on the server.
  minigolf: [],
  pool: [],
  curling: [],
  blockfall: [],
  alleyroll: [],
  // Downhill: the seed lays out the course; every run is replayed on the server.
  downhill: [],
  // Slipstream: the seed scripts the rivals; every run is replayed on the server.
  slipstream: [],
  puckrush: [],
  vertigo: [],
  // Gold Rush: the seed lays out the caves; every run is replayed on the server.
  goldrush: [],
  stampede: [],
  // Touchdown: the seed deals the pads, wind and gusts; every run is replayed on the server.
  touchdown: [],
  // Fragile and Bring It Down: the seed deals the globes and the city; every run is replayed on the server.
  fragile: [],
  bringdown: [],
  // Past Lives: the seed lays out the deck and every life; Return to Sender: the waves and their shots. Every run is replayed on the server.
  pastlives: [],
  sender: [],
  // Swallow the Sun and Flail: the seed deals the system or the waves; every run is replayed on the server.
  swallow: [],
  flail: [],
  reactor: [],
  outpost: [],
  rally: [],
  steady: [],
  slice: [],
  bubble: [],
  beat: [],
  // The seed draws the pop schedule; the run is replayed on the server.
  whack: [],
  tendrop: [],
  // The seed draws the letter queue; the run is replayed on the server.
  wordfall: [],
  clayshoot: [],
  numpyramid: ["solutions"],
  trail: ["solution"],
  measure: ["minMoves", "solutions"],
  checkout: ["minDarts", "routes"],
  numline: ["values"],
  dig: ["route", "intended"],
  tents: ["solution"],
  shikaku: ["solution"],
  fences: ["solution"],
  // Crowns: the regions are public; the crowns' squares are not.
  queens: ["solution"],
  fillomino: ["solution"],
  bridges: ["solution"],
  kakuro: ["solution"],
  // Three Cups (Dec 2026): nothing private. The phone must animate the swaps, so the whole run is public (as Ball
  // Tracker's courses are); the server grades only the picks and their times against it.
  cups: [],
  // Snap: the whole run is public (the phone draws every card); the grade is the server's replay of the tap log.
  snap: [],
  // Every bomb is on the phone (the rack is drawn from it); the server walks the taps itself.
  blowfirst: [],
  // Trio: the whole deck is public (the phone draws every card as it lands); the grade is the server's replay of the claim log.
  trio: [],
  sprint: [],
  // The Storm (Joulz, Dec 2026): the seed is the whole deal; nothing private.
  storm: [],
  // Charge & Bank (Joulz, Dec 2026): the seed is the whole deal; nothing private.
  chargebank: [],
  // Circuit Duel (Joulz, Dec 2026): the board, replacements and sources all come from the seed; nothing private.
  circuit: [],
  // Round Trip: the map and the best loop's length are public; the best loop itself is not.
  roundtrip: ["solution"],
  // True Colours: the cards are public; each card's right grab is not until the reveal.
  truecolours: ["answers"],
  // Codebreaker (Dec 2026): the code; live checks return only the marks (moves.server.ts).
  codebreaker: ["code"],
  // Blueprint (Dec 2026): one par stack, for the reveal (the shadows are the clue and stay public).
  blueprint: ["stack"],
  // Untangle (Dec 2026): the par drags (the layout they make and their order), for the reveal.
  untangle: ["home", "order"],
  // The Divide (Joulz, Dec 2026): the seed is the whole deal; nothing private.
  divide: [],
  // One Bolt and Hit Me (27 Dec 2026): the seed is the whole deal; nothing private.
  onebolt: [],
  hitme: [],
  // All-Rounder (2 Jan 2027): the seed is the whole deal; nothing private.
  allrounder: [],
  lightup: ["solution"],
  // The arcade run's bank par and playbook; Ball Tracker the Logic puzzle (btRev 11) shows its par and hides its solving
  // start (secretKeysOf).
  balltrack: ["par", "playbook", "solution"],
  wordsearch: ["placements", "bonus", "line", "messages", "clueLetters", "clueGaps"],
  letterwheel: ["words", "bonus"],
  // The hidden words, the letter code and the solved board; live checks replay moves server-side.
  strikeout: ["words"],
  codeword: ["solution"],
  swapword: ["solution", "repair"],
  // Word Thief: the feed stays on the server; the live check drips each letter on the server's own round clock.
  wordthief: ["letters"],
  wavefront: [],
  bastion: [],
  rooftop: [],
  flip: [],
  junction: [],
  inkbridge: [],
  burst: [],
  orbit: [],
  // Night Shift: the seed builds the three floors; every run is replayed on the server.
  nightshift: [],
  swing: [],
  snip: [],
  tilt: [],
  hotfloor: [],
};

type Loose = Record<string, unknown>;

/** Blank positions become "_" so the client never receives the full word. */
export interface SplitPuzzle {
  /** Everything the player needs to render and play the round. */
  pub: PuzzleData;
  /** The answer half, stored server-side only. */
  priv: Loose;
}

/**
 * A puzzle's secret keys. Ball Tracker btRev 11 (the Logic puzzle, comebacks build 2, 18 Dec 2026) shows its par on the
 * figure, so only its solving start is secret; every other puzzle (and every arcade Ball Tracker round) as listed.
 */
function secretKeysOf(puzzle: PuzzleData): string[] {
  // A TV party game's round is only a seed (party/rounds.ts): there is no answer in it to hide.
  if (isPartyType(puzzle.type)) return [];
  const keys = SECRET_KEYS[puzzle.type];
  if (puzzle.type === "balltrack" && typeof puzzle.btRev === "number" && puzzle.btRev >= 11) return keys.filter((k) => k !== "par");
  return keys;
}

/** The names (never the values) of a puzzle's sealed fields: the phone's own marking stops if one is asked for (offline/phoneGrade.ts). */
export function sealedKeysOf(puzzle: PuzzleData): readonly string[] {
  return secretKeysOf(puzzle);
}

export function splitPuzzle(puzzle: PuzzleData): SplitPuzzle {
  const full = puzzle as unknown as Loose;
  const secrets = secretKeysOf(puzzle);
  const pub: Loose = {};
  const priv: Loose = { type: puzzle.type };
  // The level (src/lib/levels/; only on a deal that isn't Normal) is public and also kept with the private half, as
  // the type is, so a sealed practice deal names its level for the server alone (analytics, the grade's checks).
  if (typeof full["level"] === "string") priv["level"] = full["level"];

  for (const [key, value] of Object.entries(full)) {
    // Two of the grader's own stamps, no part of the game's version, so a deal looks the same to a phone: the broken-log rule's
    // (brokenLog.ts) and how a round sent with no run is graded (noRun.ts).
    if (secrets.includes(key) || key === "logRev" || key === "noRunZero") priv[key] = value;
    else pub[key] = value;
  }

  return { pub: pub as unknown as PuzzleData, priv };
}

/** Server-side only: recombine a puzzle with its answers. */
export function mergePuzzle(pub: PuzzleData, priv: Loose | undefined): PuzzleData {
  return { ...(pub as unknown as Loose), ...(priv ?? {}) } as unknown as PuzzleData;
}
