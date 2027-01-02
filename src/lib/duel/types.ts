import type { BtCourse } from "@/lib/arcade/ballTrack";
import type { OrbitExtrasRow, OrbitHoleRow, OrbitRev3CompactPlanet } from "@/lib/arcade/orbitRev3";
import type { RemovedPuzzleType } from "./removedGames";
import type { QueensPuzzleData } from "./queens";
import type { CommonGroundPuzzleData } from "./commonGround";

export type { QueensPuzzleData, CommonGroundPuzzleData };
import type { CupsPuzzleData } from "./cups";

export type { CupsPuzzleData };
import type { BlowFirstPuzzleData } from "./blowFirst";
import type { SnapPuzzleData } from "./snap";
import type { TrioPuzzleData } from "./trio";
import type { WordThiefPuzzleData } from "./wordThief";
import type { SprintPuzzleData } from "./sprint";
export type { SprintPuzzleData } from "./sprint";
import type { Level } from "@/lib/levels/levels";
import type { RoundTripPuzzleData } from "./roundTrip";

export type { RoundTripPuzzleData };
import type { TrueColoursPuzzleData } from "./trueColours";

export type { TrueColoursPuzzleData };
import type { LandingPuzzleData } from "./landing";
import type { OneMatchPuzzleData } from "./onematch";
import type { TightFitPuzzleData } from "./tightfit";

export type { LandingPuzzleData, OneMatchPuzzleData, TightFitPuzzleData };
import type { CodebreakerPuzzleData } from "./codebreaker";
import type { BlueprintPuzzleData } from "./blueprint";
import type { UntanglePuzzleData } from "./untangle";

export type { CodebreakerPuzzleData, BlueprintPuzzleData, UntanglePuzzleData };
export type PuzzleType =
  | "wordsmith"
  | "target"
  | "reaction"
  | "equation"
  | "stroop"
  | "symscan"
  | "numhunt"
  | "spotdiff"
  | "stopwatch"
  | "countup"
  | "wordhunt"
  | "balance"
  | "tilegrid"
  | "wordslide"
  | "unblock"
  | "blockparty"
  | "lightsout"
  | "pipes"
  | "sudoku"
  | "flow"
  | "iceslide"
  | "push"
  | "laser"
  | "tower"
  | "maze"
  | "tubes"
  | "safe"
  | "bomb"
  | "gravity"
  | "chain"
  | "nonogram"
  | "pairmatch"
  | "flood"
  | "tiles"
  | "rings"
  | "hover"
  | "swerve"
  | "skyline"
  | "bintoss"
  | "bullseye"
  | "matchup"
  | "snake"
  | "cross"
  | "dual"
  | "ricochet"
  | "breaker"
  | "rally"
  | "steady"
  | "slice"
  | "bubble"
  | "beat"
  | "whack"
  | "tents"
  | "shikaku"
  | "lightup"
  | "wavefront"
  | "bastion"
  | "rooftop"
  | "flip"
  | "junction"
  | "inkbridge"
  | "burst"
  | "orbit"
  | "swing"
  | "tilt"
  | "hotfloor"
  | "balltrack"
  | "wordsearch"
  | "tendrop"
  | "wordfall"
  | "clayshoot"
  | "numpyramid"
  | "trail"
  | "dig"
  | "letterwheel"
  | "strikeout"
  | "snap"
  | "blowfirst"
  | "trio"
  | "codeword"
  | "swapword"
  | "wordthief"
  | "snip"
  | "measure"
  | "checkout"
  | "numline"
  | "pinball"
  | "minesweeper"
  | "mahjong"
  | "homerun"
  | "freekick"
  | "racing"
  | "freecell"
  | "tripeaks"
  | "pokersquares"
  | "fivehands"
  | "pyramid"
  | "golfsol"
  | "muggins"
  | "minigolf"
  | "pool"
  | "curling"
  | "blockfall"
  | "alleyroll"
  | "puckrush"
  | "vertigo"
  | "reactor"
  | "outpost"
  | "fences"
  | "fillomino"
  | "bridges"
  | "kakuro"
  | "queens"
  | "commonground"
  | "cups"
  | "rummy"
  | "nightshift"
  | "sprint"
  | "downhill"
  | "slipstream"
  | "storm"
  | "chargebank"
  | "circuit"
  | "roundtrip"
  | "truecolours"
  | "landing"
  | "onematch"
  | "tightfit"
  | "codebreaker"
  | "codebreaker"
  | "blueprint"
  | "untangle"
  | "goldrush"
  | "stampede"
  | "touchdown"
  | "fragile"
  | "bringdown"
  | "divide"
  | "onebolt"
  | "hitme"
  | "allrounder"
  | "pastlives"
  | "sender"
  | "swallow"
  | "flail";

/** A type id as stored rooms hold it: a live type, or a game deleted since (removedGames.ts). */
export type StoredPuzzleType = PuzzleType | RemovedPuzzleType;

export type PuzzleCategory =
  "word" | "number" | "speed" | "attention" | "pattern" | "logic" | "arcade";

/** Wordsmith: variable ring with the required centre retained at its legacy index. */
export const WORDSMITH_TIME_MS = 100_000;
export const WORDSMITH_MIN_LENGTH = 4;
export const WORDSMITH_LETTERS = 9;
export const WORDSMITH_SIZES = [8, 9, 10, 11] as const;
/** Stable index preserves old rounds and the fixed nine-letter example. */
export const WORDSMITH_CENTRE_INDEX = 4;
/** Inclusive possible-word bounds for each generated puzzle size. */
export const WORDSMITH_WORD_RANGES = {
  8: { min: 25, max: 60 },
  9: { min: 30, max: 80 },
  10: { min: 40, max: 100 },
  11: { min: 50, max: 120 },
} as const;
/** Par is this share of every point available on the board. */
export const WORDSMITH_PAR_SHARE = 0.35;
const WORDSMITH_POINTS: Record<number, number> = { 4: 1, 5: 2, 6: 4, 7: 7, 8: 11, 9: 15 };

export function wordsmithPoints(word: string): number {
  return WORDSMITH_POINTS[Math.min(9, word.trim().length)] ?? 0;
}

/** A Nucleus level deal's own points line (D1, 21 Nov 2026): word points at which the words part is full, if any. */
export function wordsmithFullAt(puzzle: { wordsFullAt?: number } | null | undefined): number | undefined {
  const v = puzzle?.wordsFullAt;
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined;
}

/** The shortest word a Nucleus board counts: a level deal's own (D1, 21 Nov 2026), else WORDSMITH_MIN_LENGTH. */
export function wordsmithMinLength(puzzle: { minLength?: number } | null | undefined): number {
  const v = puzzle?.minLength;
  return typeof v === "number" && Number.isFinite(v) && v >= 3 ? Math.floor(v) : WORDSMITH_MIN_LENGTH;
}

/**
 * A word's points on a board counting words from `minLength` letters: Normal's table, or on Easy (3+ letters) the
 * step-up table, each word scoring as two letters longer (3 letters 2, 4 letters 4, 5 letters 7, 6 letters 11, 7+ 15).
 */
export function wordsmithPointsAt(word: string, minLength: number = WORDSMITH_MIN_LENGTH): number {
  const n = word.trim().length;
  if (n < minLength) return 0;
  return WORDSMITH_POINTS[Math.min(9, minLength <= 3 ? n + 2 : n)] ?? 0;
}

export interface WordsmithWord {
  word: string;
  points: number;
}

export interface WordsmithPuzzleData {
  type: "wordsmith";
  /** Nine letters, row-major 3×3; letters[4] is the centre. */
  letters: string[];
  /** Public: how many valid words the board allows. */
  wordCount?: number;
  /** Server-side only until the reveal: every word the board allows. */
  words?: WordsmithWord[];
  totalPoints?: number;
  par?: number;
  /** The nine-letter word (hidden until the reveal). */
  source?: string;
  /** Scoring targets (18 Oct 2026): 1 = word points on WORDSMITH_V1_CURVE; absent = 2.5 × points. */
  wordsmithRev?: number;
  /** Levels (the Word overhaul, stage 3): the level's own clock; absent = WORDSMITH_TIME_MS (Normal and every older round). */
  timeLimitMs?: number;
  /** Levels (D1, 21 Nov 2026): the shortest word that counts (Easy 3, Hard 5, Expert 6); absent = 4 (Normal, every older round). */
  minLength?: number;
  /** Levels (D1, 21 Nov 2026): word points at which the words part is full (Hard 80, Expert 70); absent = the stamp's curve. */
  wordsFullAt?: number;
  /** The Word gameplay build (wordsmithRev 8, wordPlay/nucleus.ts): the word value that ends the run, and par for outer letters used. */
  target?: number;
  usesPar?: number;
  /** wordsmithRev 8: the speed points are full by this time on the round clock. */
  fullByMs?: number;
}

/** One combining step: two values and an operator, giving a new value. */
export interface TargetStep {
  a: number;
  b: number;
  operator: Operator;
  result: number;
}

export interface TargetNumberPuzzleData {
  /** Shared buzzer owns expiry (no stage auto-submit 400 ms early). */
  numberClockRev?: number;
  type: "target";
  /** Number depth to 200 (numberDepth.ts, 25 Oct 2026): 1 = scored to 200; absent on rounds dealt before. */
  depthRev?: number;
  /** The six starting tiles, in the order both players see them. */
  tiles: number[];
  /** The three-digit number to reach exactly. */
  target: number;
  /** One valid solution, kept server-side until the reveal. */
  solution: TargetStep[];
  /**
   * D2 (22 Nov 2026, targetRounds.ts): 1 = targets in a row (Hard 2, Expert 3), each on its own rack in `targets`, the
   * first also in `tiles` / `target` / `solution`. Absent = one target, as every round dealt before.
   */
  targetRev?: number;
  /** targetRev 1: every target's rack and number, in play order (public). */
  targets?: { tiles: number[]; target: number }[];
  /** targetRev 1: one stored route per target, kept server-side until the reveal. */
  solutions?: TargetStep[][];
  /** targetRev 1: the round's own clock (Hard 100 s, Expert 120 s); absent = the type's 75 s. */
  timeLimitMs?: number;
  /** A level deal's own "full by" time for its speed points (D2, 22 Nov 2026, standard/levelSpeed.ts); absent = the game's own. */
  speedFullByS?: number;
  /** The Number redesign (numberRedesign.ts, 14 Dec 2026): 1 = the fewest-steps par bonus in place of elegance; 2 = better deals, one par for the round (exactParRounds.ts). */
  exactParRev?: number;
  /** exactParRev 1, one target: its par, the fewest steps any exact answer needs (public). */
  par?: number;
  /** exactParRev 1, a round of targets in a row: each target's par, in play order (public). */
  pars?: number[];
}

export type SpotShapeKind = "circle" | "square" | "triangle" | "star" | "hexagon" | "arrow";

/** One shape in a Spot the Difference scene, placed on an 8x5 grid. */
export interface SpotShape {
  /** Cell index, 0 .. SPOT_CELLS - 1. */
  cell: number;
  kind: SpotShapeKind;
  colour: StroopColour;
  /** Quarter turn, 0 or 90 (arrows and triangles only). */
  rot?: number;
  /** Mirrored horizontally (arrows and triangles only). */
  flip?: boolean;
  /** spotRev 2: drawn a little smaller (the hidden seventh difference; depth/doubleTake.ts). */
  small?: boolean;
}

export type SpotDifferenceKind = "colour" | "turn" | "kind" | "size";

export interface SpotDifference {
  kind: SpotDifferenceKind;
  /** The cells that count as this difference — two when a shape moved. */
  cells: number[];
  label: string;
  /** spotRev 1: which picture (0 sweet shop, 1 rock pool); absent = picture 0. */
  scene?: number;
}

export interface SpotPuzzleData {
  type: "spotdiff";
  /** Picture 1 (the sweet shop). */
  top: SpotShape[];
  bottom: SpotShape[];
  /**
   * Server-side only until the reveal: the six differences (stored rounds), or on
   * `spotRev: 1` the twelve, each tagged with its picture (`scene` 0 or 1).
   */
  differences?: SpotDifference[];
  /** Two-picture revision (14 Oct 2026): 1 = the sweet shop, then the rock pool, 60 s. */
  spotRev?: number;
  /** spotRev 1: picture 2 (the rock pool), drawn from the same shape kinds. */
  reef?: { top: SpotShape[]; bottom: SpotShape[] };
  /** spotRev 1 carries its own 60 s clock; stored rounds use SPOT_TIME_MS. */
  timeLimitMs?: number;
  /**
   * spotRev 2: the hidden seventh difference (a shape drawn smaller in one panel), in one of the two pictures
   * (`scene`). Server-side only until the reveal, like `differences`; never counted in the twelve.
   */
  bonus?: SpotDifference;
  /** D3 (levelRev 2's Expert): 1 = each picture's lower panel is drawn as the upper one's mirror image; absent: not. */
  mirror?: 1;
  /** spotRev 5 (doubleTakePainted.ts): the two painted scenes and the changes drawn in each lower panel. */
  painted?: import("./doubleTakePainted").PaintedPicture[];
  /** spotRev 6 (attentionPlay/doubleTake.ts): the numbers this round is played and graded on. */
  play?: import("./attentionPlay/doubleTake").SpotPlayRules;
}

export interface ReactionPuzzleData {
  type: "reaction";
  /** When each gold flash starts, in ms from the round start (generated once). */
  flashes: number[];
  /**
   * Seeded decoy pulses before the gold flashes: start time and colour. `tapRev: 3`
   * (14 Oct 2026) adds gold-like decoys: near-gold amber, a gold border only, the
   * word GOLD on a dark screen and a half-screen gold (REACTION_GOLD_LIKE_DECOYS).
   */
  decoys: { at: number; color: ReactionDecoyColour }[];
  /** Tap-log answers (tapLog.ts TAP_REV); unstamped rounds keep per-flash summaries. */
  tapRev?: number;
  /** Expert (the Speed overhaul's levels, 15 Nov 2026): how long each gold flash stays up, in ms; absent = REACTION_FLASH_MS. */
  flashMs?: number;
  /**
   * D3's levels (22 Nov 2026, tapRev 8 level deals only): the per-flash curve the level scores on, as [ms, points]
   * knots (depth/flash.ts flashCurveOf); absent = FLASH_REV8_CURVE (Normal) on tapRev 8.
   */
  flashCurve?: [number, number][];
  /** D3's levels (tapRev 8 level deals only): how long each trap stays up, in ms; absent = REACTION_DECOY_MS. */
  trapMs?: number;
  /** D3's levels (tapRev 8 level deals only): false starts the level forgives (depth/flash.ts flashFreeOf). */
  flashFree?: number;
}

/** How long a puzzle's traps stay up: a D3 level deal's own `trapMs`, else the 0.6 s every older round used. */
export function flashTrapMs(puzzle: unknown): number {
  const own = puzzle && typeof puzzle === "object" ? (puzzle as { trapMs?: unknown }).trapMs : undefined;
  return typeof own === "number" && own > 0 ? own : REACTION_DECOY_MS;
}

/** How long a puzzle's gold flashes stay up: its own `flashMs` (Expert), else the 1.5 s every older round used. */
export function flashWindowMs(puzzle: unknown): number {
  const own = puzzle && typeof puzzle === "object" ? (puzzle as { flashMs?: unknown }).flashMs : undefined;
  return typeof own === "number" && own > 0 ? own : REACTION_FLASH_MS;
}

export type Operator = "+" | "-" | "×" | "÷";

export interface EquationStage {
  /** The numbers left to right; on gapsRev 1 (operatorGaps.ts) a number gap is 0. */
  numbers: number[];
  target: number;
  /** gapsRev 1: the signs left to right, null at a sign gap (absent before: every sign a gap). */
  signs?: (Operator | null)[];
  /** gapsRev 1: the numbers a number gap is filled from, each used at most once (absent: no number gaps). */
  tray?: number[];
}

export interface EquationPuzzleData {
  type: "equation";
  /** Number depth to 200 (numberDepth.ts, 25 Oct 2026): 1 = scored to 200; absent on rounds dealt before. */
  depthRev?: number;
  /** Four equations of three, four, five and five numbers. */
  stages: EquationStage[];
  /** Server-side only until reveal: the one operator set per stage. */
  operators?: Operator[][];
  /** Try limit revision (moveLimits.ts, 13 Oct 2026): 1 = `tryLimit` full wrong tries per equation, recorded in the answer. Absent = no limit. */
  equationRev?: number;
  /** Full operator sets a player may try on each equation (equationRev 1). */
  tryLimit?: number;
  /** Operator's gaps (puzzle polish, 3 Nov 2026, operatorGaps.ts): 1 = sign gaps, number gaps and mixed equations. */
  gapsRev?: number;
  /** gapsRev 1, server-side only until reveal: one fill per stage that makes it true (any true fill counts). */
  gapAnswers?: string[];
  /** Operator level clocks (16 Nov 2026): a Hard or Expert deal's own clock; absent = the type's 90 s. */
  timeLimitMs?: number;
  /** With timeLimitMs: full speed points when finished within this many seconds; absent = 60. */
  speedFullByS?: number;
}

export const EQUATION_TIME_MS = 90_000;
export const EQUATION_STAGE_POINTS = [25, 30, 35, 40] as const;
export const EQUATION_STAGE_COUNT = 4;
export const EQUATION_SPEED_POINTS = 20;

export type StroopColour =
  "RED" | "BLUE" | "GREEN" | "PURPLE" | "PINK" | "ORANGE" | "BROWN" | "YELLOW";

/** Which colour the player must tap for an item. */
export type StroopInstruction = "ink" | "word";

export interface StroopItem {
  word: StroopColour;
  /** Always different from `word`. */
  ink: StroopColour;
  /** Read this to know which swatch counts as correct. */
  instruction: StroopInstruction;
}

export interface StroopPuzzleData {
  type: "stroop";
  /** Draws the full sorting stream — identical for everyone. */
  seed: number;
  /** Fixed queue length (current rounds); absent = legacy open-ended 60 s stream. */
  queue?: number;
  /** Rules revision (3 = 75 s, five phases; 4 = the puzzle score shape; 5 = the taller 390 × 650 board and the gentler finish; 6–7 score maps; 8 = depth to 200: streak, "don't sort" and gold words); absent = older rules by queue. */
  clashRev?: number;
}

export type GlyphShape = "circle" | "square" | "triangle" | "star" | "hexagon";
/** Tally's shapes use the Colour Clash palette, plus gold. */
export type GlyphColour = StroopColour | "GOLD";

/** The eight compass directions used by Symbol Scan. */
export type ArrowDir = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

export interface SymbolScanStage {
  target: ArrowDir;
  /** scanRev 1, grid 3 only: a second target direction (tap eagles facing either). */
  alsoTarget?: ArrowDir;
  cols: number;
  /** cols × cols cells, row-major. */
  cells: ArrowDir[];
}

export interface SymbolScanPuzzleData {
  type: "symscan";
  /** Three grids: 5×5, 6×6 and 7×7. */
  stages: SymbolScanStage[];
  /** Server-side only until reveal: indices matching each stage's target. */
  targets?: number[][];
  /** Two-direction revision (14 Oct 2026): 1 = grid 3 has two target directions, rebalanced stage scores. */
  scanRev?: number;
  /** scanRev 5 (the Attention overhaul's levels): the 60 s clock; absent before (30 s). */
  timeLimitMs?: number;
}

export interface HuntSpot {
  /** Percentages of the puzzle area's width and height. */
  x: number;
  y: number;
  /** The two-digit number shown in the circle. */
  n: number;
}

export interface NumberHuntPuzzleData {
  type: "numhunt";
  /** Initial positions plus the seeded positions used at 15, 30 and 45 seconds. */
  spots: HuntSpot[];
  layouts: HuntSpot[][];
  /** Tap-log answers (tapLog.ts TAP_REV); unstamped rounds keep "reached,errors" summaries. */
  tapRev?: number;
  /**
   * The Speed overhaul's levels (15 Nov 2026): the board reshuffles every `moveMs` (0 = never; absent = every 15 s
   * over four layouts, every older round), on the level's own clock (`timeLimitMs`). On Expert the spots are stored
   * highest first (`descending`), so "next" is still the next spot in the list.
   */
  moveMs?: number;
  timeLimitMs?: number;
  descending?: boolean;
  /** A level's full-speed time in seconds (absent: the standard's 40 s). */
  fullByS?: number;
  /** The Speed redesign (14 Dec 2026, speedRedesign.ts): 1 = no two discs ever overlap, proved in the deal. */
  layoutRev?: number;
  /** Ascend 1 hides the next number during play. Absent on assisted deals. 2: the agreed gameplay (standard/attention.ts). 3: lit rows slide (ascendRows.ts). */
  ascendRev?: number;
  /** ascendRev 3: the rows, the place each number starts in and the slides to come (absent on a board that never moves). */
  rows?: { sizes: number[]; cells: number[]; shifts: { rows: number[]; dir: 1 | -1 }[] };
}

// Rummy Rush (Dec 2026; rummyRev 2 since 22 Dec 2026): its stored puzzle lives beside its replay.
import type { RummyPuzzleData } from "./rummy";
export type { RummyPuzzleData };
// Night Shift (Dec 2026, shiftRev 1; the bank heist, shiftRev 2): its stored puzzle lives beside its replay.
import type { NightshiftPuzzleData } from "./nightshift";
export type { NightshiftPuzzleData };

export type PuzzleData =
  | WordsmithPuzzleData
  | TargetNumberPuzzleData
  | SpotPuzzleData
  | ReactionPuzzleData
  | EquationPuzzleData
  | StroopPuzzleData
  | SymbolScanPuzzleData
  | NumberHuntPuzzleData
  | StopWatchPuzzleData
  | CountUpPuzzleData
  | WordHuntPuzzleData
  | BalancePuzzleData
  | TileGridPuzzleData
  | WordSlidePuzzleData
  | UnblockPuzzleData
  | BlockPartyPuzzleData
  | LightsOutPuzzleData
  | PipesPuzzleData
  | SudokuPuzzleData
  | FlowPuzzleData
  | SlidePuzzleData
  | PushPuzzleData
  | LaserPuzzleData
  | TowerPuzzleData
  | MazePuzzleData
  | TubesPuzzleData
  | SafePuzzleData
  | BombPuzzleData
  | GravityPuzzleData
  | ChainPuzzleData
  | NonoPuzzleData
  | PairPuzzleData
  | FloodPuzzleData
  | TilesPuzzleData
  | RingsPuzzleData
  | HoverPuzzleData
  | SwervePuzzleData
  | SkylinePuzzleData
  | BinTossPuzzleData
  | BullseyePuzzleData
  | MatchupPuzzleData
  | SnakePuzzleData
  | CrossPuzzleData
  | DualPuzzleData
  | RicoPuzzleData
  | BreakerPuzzleData
  | RallyPuzzleData
  | SteadyPuzzleData
  | SlicePuzzleData
  | BubblePuzzleData
  | BeatPuzzleData
  | WhackPuzzleData
  | TenDropPuzzleData
  | SnapPuzzleData
  | BlowFirstPuzzleData
  | TrioPuzzleData
  | ClayShootPuzzleData
  | WordfallPuzzleData
  | TentsPuzzleData
  | ShikakuPuzzleData
  | LightUpPuzzleData
  | BallTrackPuzzleData
  | NumberPyramidPuzzleData
  | TrailPuzzleData
  | MeasurePuzzleData
  | CheckoutPuzzleData
  | NumlinePuzzleData
  | FencesPuzzleData
  | FillominoPuzzleData
  | BridgesPuzzleData
  | KakuroPuzzleData
  | QueensPuzzleData
  | CommonGroundPuzzleData
  | CupsPuzzleData
  | SprintPuzzleData
  | RoundTripPuzzleData
  | TrueColoursPuzzleData
  | LandingPuzzleData
  | OneMatchPuzzleData
  | TightFitPuzzleData
  | CodebreakerPuzzleData
  | BlueprintPuzzleData
  | UntanglePuzzleData
  | DigPuzzleData
  | WordSearchPuzzleData
  | LetterWheelPuzzleData
  | StrikeoutPuzzleData
  | CodewordPuzzleData
  | SwapwordPuzzleData
  | WordThiefPuzzleData
  | WavefrontPuzzleData
  | BastionPuzzleData
  | RooftopPuzzleData
  | FlipPuzzleData
  | JunctionPuzzleData
  | InkBridgePuzzleData
  | BurstPuzzleData
  | OrbitPuzzleData
  | SwingPuzzleData
  | SnipPuzzleData
  | TiltPuzzleData
  | HotFloorPuzzleData
  | PinballPuzzleData
  | MinesweeperPuzzleData
  | MahjongPuzzleData
  | HomerunPuzzleData
  | FreekickPuzzleData
  | RacingPuzzleData
  | FreecellPuzzleData
  | TripeaksPuzzleData
  | PokerSquaresPuzzleData
  | FiveHandsPuzzleData
  | PyramidPuzzleData
  | GolfSolPuzzleData
  | MugginsPuzzleData
  | MinigolfPuzzleData
  | PoolPuzzleData
  | CurlingPuzzleData
  | BlockfallPuzzleData
  | AlleyRollPuzzleData
  | RummyPuzzleData
  | NightshiftPuzzleData
  | DownhillPuzzleData
  | SlipstreamPuzzleData
  | StormPuzzleData
  | PastLivesPuzzleData
  | SenderPuzzleData
  | ChargebankPuzzleData
  | CircuitPuzzleData
  | PuckRushPuzzleData
  | VertigoPuzzleData
  | GoldrushPuzzleData
  | StampedePuzzleData
  | TouchdownPuzzleData
  | FragilePuzzleData
  | BringdownPuzzleData
  | DividePuzzleData
  | OneboltPuzzleData
  | HitmePuzzleData
  | AllrounderPuzzleData
  | ReactorPuzzleData
  | OutpostPuzzleData
  | SwallowPuzzleData
  | FlailPuzzleData;

/** Every timed screen of a round, driven by a shared timestamp. */
/**
 * "veto" and "veto_reveal" come before "starting" in a veto room (stage 9 PR 2, roomFormats/veto.ts); "underdog" and
 * "underdog_reveal" before the final round's title, "mystery_reveal" before the Mystery round's (PR 3, extras.ts);
 * "draft" and "draft_reveal" before "starting" in a room of two with the 1v1 draft (PR 5, roomFormats/draft.ts).
 */
export type DuelPhase =
  | "veto"
  | "veto_reveal"
  | "underdog"
  | "underdog_reveal"
  | "mystery_reveal"
  | "draft"
  | "draft_reveal"
  | "starting"
  | "round_title"
  | "intro"
  | "puzzle"
  | "reveal"
  | "result"
  | "standings"
  | "winner_reveal";

/** One finished game in a room's "previous games", appended on Play again. */
export interface TournamentEntry {
  winner: string;
  date: string;
  /** The winner's total; stored round scores are never changed. */
  score: number;
  round_order: StoredPuzzleType[];
  /** Word Match prompts, stored by restart_duel_room; no longer read (Word Match was deleted on 14 Oct 2026). */
  word_match_words?: string[];
  /** The players who shared first place, two or more: a drawn game (since 25 Dec 2026; older entries name `winner` only). */
  drawn?: string[];
  /** The game ended through "Finish now": the winner was the last player still in it. */
  forfeit?: boolean;
  /** Who had left or dropped out when it was finished. */
  forfeited_by?: string[];
}

export interface DuelRow {
  id: string;
  room_code: string;
  status: "waiting" | "countdown" | "in_progress" | "finished";
  selected_categories: PuzzleCategory[];
  tournament_history: TournamentEntry[];
  /** The friendly best of 3 (stage 8 PR 10, series.ts `readSeries`); null when none was offered. */
  series?: unknown;
  disbanded_at: string | null;
  /**
   * The player who created the room; only they can start it or remove players. Server reads only: phones can't read
   * it (Security C1b) and use `host_public_id` (seatKey.ts hostKey).
   */
  host_user_id: string | null;
  /** The host's public id (Security C1b, 20261117500300_public_player_ids.sql): what phones read in its place. */
  host_public_id?: string | null;
  max_players: number;
  round_count: number;
  round_order: StoredPuzzleType[];
  /** Host setting: kept for older rooms; no longer used in the draw. */
  no_maths: boolean;

  /**
   * Only what each player needs to render the round. Answers live in the
   * server-only `duel_secrets` table and arrive at reveal time.
   */
  puzzles_public: PuzzleData[];
  current_round: number;
  phase: DuelPhase;
  phase_started_at: string | null;
  round_started_at: string | null;
  next_duel_id: string | null;
  created_at: string;
  /**
   * Room scoring (scoringMode.ts): 'total' or 'placings'. Missing until migration
   * 20261108120000_room_scoring_mode.sql is applied; read through roomScoringMode (missing = 'total').
   */
  scoring_mode?: string | null;
  /** A format room's public state (stage 9; roomFormats/veto.ts), null for every room without a format. */
  format_state?: unknown;
  /**
   * The host's deal claim (Security C1a, 20261117500000_room_start_claim.sql): set while the rounds are being dealt;
   * fresh for DEAL_CLAIM_MS (dealClaim.ts). Missing on a database without the migration.
   */
  start_claimed_at?: string | null;
  /**
   * The room's lock (26 Dec 2026, 20261226200200_room_door.sql): 'removed' after the host removed someone (until Play
   * again), 'host' when the host locked it. Null or missing: open. Only new players are held out (roomDoor.ts).
   */
  join_lock?: string | null;
  /** The room whose deal this room plays (itself, or a recorded match's source room); server reads only. */
  deal_origin_id?: string | null;
}

export type PlayerStatus = "active" | "inactive" | "left";

export interface DuelPlayerRow {
  id: string;
  duel_id: string;
  player_slot: number;
  display_name: string;
  /**
   * The device's anonymous auth identity. Server reads only: phones can't read it (Security C1b) and tell players apart
   * by `public_id` (seatKey.ts).
   */
  user_id: string;
  /** The player's public id, one per player for life (Security C1b, 20261117500300_public_player_ids.sql). */
  public_id?: string | null;
  ready_round: number;
  /** The round this player has tapped READY on the intro screen for. */
  intro_ready_round: number;
  /** Host setting: this player cannot send chat or reactions in this room. */
  muted_by_host: boolean;
  last_reaction_at: string | null;
  last_seen_at: string;
  /** inactive = missed two rounds in a row; left = tapped Leave. */
  status: PlayerStatus;
  joined_at: string;
  /**
   * Index into PLAYER_COLOURS (playerLook.ts); null for rows seated before colours were stored.
   * Absent until the colour/icon migration is applied: phones then resolve slot colours.
   */
  colour?: number | null;
  /** The character this seat plays as (a catalogue item id; null: Captain Joulz), fixed as the game starts. Display only. */
  character_id?: string | null;
  /** A PLAYER_ICON_IDS id, or null for the player's initial; absent before the migration. */
  icon?: string | null;
  /**
   * The last round this player's answer was stored for (0: none this game), for the live
   * "finished" pings (finishedPings.ts); never a score or result. Absent until the
   * 20261017140000 migration is applied: phones then show no pings.
   */
  submitted_round?: number;
}

export interface RoundResultRow {
  id: string;
  duel_id: string;
  player_slot: number;
  round_number: number;
  answer: string | null;
  is_correct: boolean;
  ms_remaining: number;
  /** Reaction Time rounds only: average of the three attempts. */
  reaction_avg_ms: number | null;
  /** Colour Clash rounds only: how many of the fifteen items were tapped correctly. */
  correct_count: number | null;
  /** Number Hunt rounds only: how many wrong taps the player made. */
  errors: number | null;
  /** Per-type detail — Target Number stores the value reached and the steps. */
  extra: Record<string, unknown> | null;
  score: number;
  submitted_at: string;
  /** The skin its player had equipped (wave 2, E1; display only, filled by the database; docs/skins.md). */
  look?: unknown;
}

/** Server-built display data, released only after its round has ended. */
export interface PlayerRoundDetail {
  playerSlot: number;
  summary: string;
  /** Longer answer detail shown when a standings row is expanded. */
  detail: string[];
}

export interface RoundRevealData {
  puzzle: PuzzleData;
  /** Compact correct-answer text for the result header, when the type has one. */
  correctAnswer: string | null;
  players: PlayerRoundDetail[];
  /**
   * True while the round still takes late answers (the reveal phase): `players`
   * holds only the caller's own detail. Fetch again once the round closes.
   */
  partial?: boolean;
  /**
   * Reveal phase: each other player's stored score, used only to place their marker on the reveal's chart or race lanes
   * (never drawn); never their answer. Arcade rounds also carry where each run ended on the reveal track (the reveal's
   * progress axis); puzzle rounds (stage 4 PR 4.8) carry the score alone. None in a room's final round.
   */
  progress?: { playerSlot: number; axis?: { value: number; max: number | null; label: string }; score?: number }[];
  /**
   * Reveal phase, caller has no answer in yet: no answer detail at all (only
   * the public puzzle), so it can't be sent as a late answer. Fetch again once
   * the caller's answer is stored or the round closes.
   */
  awaitingAnswer?: boolean;
}

export const ROUND_MS = 30_000;
/** Target Number gets a full minute. */
export const TARGET_TIME_MS = 75_000;
/** Target Number: how close a miss still earns something. */
export const TARGET_NEAR_POINTS = 50;
export const TARGET_FAR_POINTS = 25;
/** Default round count for older rooms; new rooms set round_count from roomRoundCount (6, or 7 with all categories). */
export const TOTAL_ROUNDS = 6;
/**
 * A room holds two to sixteen players (31 Oct 2026, was ten); two plays as the classic duel. The
 * 17th join is refused as full. Bigger events (40+) are for the tournament system, not rooms.
 */
export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 16;
/** A room's seats: every lobby seats MAX_PLAYERS, rooms made before 16 (stored max_players 10) included. */
export function roomCapacity(room: { max_players?: number | null } | null | undefined): number {
  return Math.max(MAX_PLAYERS, Number(room?.max_players) || 0);
}
/** What a join past the room's seats is told. */
export function roomFullMessage(seats: number): string {
  return `That room’s full. It’s ${seats} max.`;
}
export const COUNTDOWN_MS = 3_000;
/** Round intro: up to 30s waiting on READY taps, then a 3-2-1 countdown. */
export const INTRO_WAIT_MS = 30_000;
export const INTRO_MS = 33_000;
export const INTRO_COUNTDOWN_MS = 3_000;
/** Answer reveal after each round. */
export const REVEAL_MS = 5_000;
export const NEXT_ROUND_AUTO_MS = 8_000;
/** How long the overall standings screen stays up. */
export const STANDINGS_MS = 10_000;
/** Missing this many rounds in a row marks a player inactive. */
export const INACTIVE_AFTER_MISSED = 2;
export const DISCONNECT_MS = 15_000;
/**
 * Finish now (ordinary rooms, 13 Nov 2026): offered once every other player has left or been unseen this long. The
 * dropout banner shows from DISCONNECT_MS and counts down to it. Rated and tournament rooms never offer it.
 */
export const FINISH_NOW_AWAY_MS = 45_000;

/** Reaction Time: 5–8 stored gold flashes on one shared 60-second timeline. */
export const REACTION_ROUND_MS = 60_000;
export const REACTION_MIN_FLASHES = 5;
export const REACTION_MAX_FLASHES = 8;
/** A gold flash lasts until tapped or this long; a miss records this value. */
export const REACTION_FLASH_MS = 1_500;
export const REACTION_MISS_MS = 1_200;
/** How long a decoy pulse stays on screen. */
export const REACTION_DECOY_MS = 600;
/** Flash decoys: the original colours, plus the gold-like ones `tapRev: 3` deals. */
export const REACTION_PLAIN_DECOYS = ["teal", "red", "blue"] as const;
export const REACTION_GOLD_LIKE_DECOYS = ["amber", "border", "word", "half"] as const;
export type ReactionDecoyColour = (typeof REACTION_PLAIN_DECOYS)[number] | (typeof REACTION_GOLD_LIKE_DECOYS)[number];

/** Every run holds at least this many of each instruction. */
export const STROOP_MIN_PER_INSTRUCTION = 4;
/** Never more than this many of the same instruction in a row. */
export const STROOP_MAX_STREAK = 3;

/** Symbol Scan: a 7x7 grid of arrows with 6-10 matching the target. */
export const SYMSCAN_COLS = 7;
export const SYMSCAN_CELLS = SYMSCAN_COLS * SYMSCAN_COLS;
export const SYMSCAN_MIN_TARGETS = 5;
export const SYMSCAN_MAX_TARGETS = 9;
export const SYMSCAN_STAGE_COLS = [5, 6, 7] as const;
export const SYMSCAN_TIME_MS = 30_000;

/** Spot the Difference: two full 8x6 grids — every cell holds a shape. */
export const SPOT_COLS = 8;
export const SPOT_ROWS = 6;
export const SPOT_CELLS = SPOT_COLS * SPOT_ROWS;
export const SPOT_DIFFERENCES = 6;
/** Unfinished Spot the Difference: points per difference found. */
export const SPOT_DIFF_POINTS = 20;
export const SPOT_TIME_MS = 30_000;
/** Flat scores for partial finds. */
export const SPOT_FOUR_POINTS = 70;
export const SPOT_THREE_POINTS = 50;
export const SPOT_TWO_POINTS = 30;
export const SPOT_ONE_POINTS = 15;

/** Ascend (Number Hunt): 24 numbers over one minute. */
export const NUMHUNT_COUNT = 24;
export const NUMHUNT_TIME_MS = 60_000;
export const NUMHUNT_CIRCLE_PX = 42;
export const NUMHUNT_ERROR_PENALTY = 5;
export const NUMHUNT_FLASH_MS = 200;
export const NUMHUNT_MOVE_MS = 15_000;

/* -------------------------------------------------------------------------- */
/*  Stop Watch                                                                 */
/* -------------------------------------------------------------------------- */

export interface StopWatchSpec {
  /** Zone centre as a fraction of the bar (0–1). */
  centre: number;
  /** Zone half-width as a fraction of the bar. */
  half: number;
  /** One traversal of the bar, in ms. */
  sweepMs: number;
  /** The marker vanishes over the final third of the bar. */
  hidden: boolean;
  /** Wraps from the right boundary to the left instead of bouncing. */
  wrap: boolean;
  /** Optional seeded target oscillation around `centre`. */
  moving?: { amplitude: number; cycleMs: number; phase: number };
  /** Draw and move this watch vertically instead of horizontally. */
  vertical?: boolean;
  /** `tapRev: 3`: draw the bar corner to corner (bottom left to top right); the marker rules are unchanged. */
  diagonal?: boolean;
  /** `tapRev: 3`: black blind spots, [from, to] as fractions of the bar, where the marker vanishes (drawing only). */
  blind?: [number, number][];
  /** Optional traversal times, one per pass. */
  passSweepMs?: number[];
  /** Right-boundary arrivals allowed before this watch is missed. */
  passes: number;
}

export interface StopWatchPuzzleData {
  type: "stopwatch";
  watches: StopWatchSpec[];
  /** Tap-log answers on the fixed watch schedule (tapLog.ts TAP_REV); unstamped rounds keep distance summaries. */
  tapRev?: number;
}

export const STOPWATCH_ATTEMPTS = 10;
export const STOPWATCH_ROUND_MS = 60_000;
/** The first watch starts this long after the round opens. */
export const STOPWATCH_LEAD_IN_MS = 800;
/** Pause between one watch's result and the next watch starting. */
export const STOPWATCH_GAP_MS = 600;
/** Recorded when a watch is never stopped. */
export const STOPWATCH_MISS_MS = 500;
/** Distance at which the accuracy bonus reaches zero. */
export const STOPWATCH_MAX_DIST_MS = 400;

/* -------------------------------------------------------------------------- */
/*  Count Up                                                                   */
/* -------------------------------------------------------------------------- */

export interface CountUpShape {
  shape: GlyphShape | "hexagon";
  colour: GlyphColour;
  /** Percentages of the field's width and height. */
  x: number;
  y: number;
  size: number;
  rotation: number;
  layer: number;
}

export interface CountUpStage {
  cols: number;
  rows: number;
  shapes: CountUpShape[];
  targetShape: GlyphShape | "hexagon";
  targetColour: GlyphColour;
  /**
   * countRev 2, tray 4: a comparison question, "How many more <more> than <less>?",
   * counting every shape of each colour. The answer is count(more) − count(less);
   * targetColour is `more` there and targetShape is unused.
   */
  compare?: { more: GlyphColour; less: GlyphColour };
  /**
   * countRev 6 (Joe's phone notes, 28 Oct 2026; puzzleNotes.ts), tray 2 only: "shape" counts every shape of
   * targetShape whatever its colour ("How many triangles?"), "colour" every shape of targetColour ("How many pink
   * shapes?"). Absent: the colour and the shape together, as every tray before.
   */
  ask?: "shape" | "colour";
  /** Expert (the Attention overhaul's levels): the shape in either targetColour or this colour counts. */
  alsoColour?: GlyphColour;
}

export interface CountUpPuzzleData {
  type: "countup";
  /** Three fields: 5×4, 7×6, then the full packed grid. */
  stages: CountUpStage[];
  /** Server-side only: how many shapes match each stage's question. */
  counts?: number[];
  /**
   * Count revision. 1 (13 Oct 2026) = the wider per-tray ranges (`COUNTUP_STAGE_COUNTS_REV1`),
   * generation only. 2 (14 Oct 2026) = the same three trays plus a fourth comparison tray,
   * 60 s, scored on the four-tray weights (attentionRev.ts).
   */
  countRev?: number;
  /** countRev 2 carries its own 60 s clock; stored rounds use COUNTUP_TIME_MS. */
  timeLimitMs?: number;
}

export const COUNTUP_STAGE_SIZES = [50, 80, 110] as const;
export const STAGE_WEIGHTS_3 = [30, 45, 55] as const;

/** The field fills a short phone's measured play area without cropping its edges. */
export const COUNTUP_COLS = 8;
export const COUNTUP_ROWS = 6;
export const COUNTUP_TIME_MS = 45_000;
export const COUNTUP_MIN_SHAPES = 50;
export const COUNTUP_MAX_SHAPES = 110;
export const COUNTUP_MIN_COUNT = 6;
export const COUNTUP_MAX_COUNT = 12;

/* -------------------------------------------------------------------------- */
/*  Word Hunt                                                                  */
/* -------------------------------------------------------------------------- */

export const WORDHUNT_COLS = 5;
export const WORDHUNT_CELLS = WORDHUNT_COLS * WORDHUNT_COLS;
/** wordHuntRev 3 (word depth, 25 Oct 2026): a 6×6 board (wordHunt.ts). */
export const WORDHUNT_COLS_DEPTH = 6;
/**
 * A stored board's side: 6 for wordHuntRev 3's 36 tiles, else WORDHUNT_COLS (every older board, whatever its
 * length, keeps the 5-column rules it was graded under).
 */
export function wordHuntCols(grid: readonly unknown[] | null | undefined): number {
  // The Word redesign (wordHuntRev 6): Hard and Expert deal a 6-wide board one row taller (6×7, 42 tiles).
  return grid?.length === WORDHUNT_COLS_DEPTH * WORDHUNT_COLS_DEPTH || grid?.length === WORDHUNT_COLS_DEPTH * WORDHUNT_ROWS_TALL ? WORDHUNT_COLS_DEPTH : WORDHUNT_COLS;
}
/** wordHuntRev 6's taller board (Hard and Expert): 6 columns by this many rows. */
export const WORDHUNT_ROWS_TALL = 7;
/** A board's rows: its tiles over its columns (5×5, 6×6, or 6×7 on wordHuntRev 6's Hard and Expert). */
export function wordHuntRows(grid: readonly unknown[] | null | undefined): number {
  const cols = wordHuntCols(grid);
  return grid?.length ? Math.max(1, Math.floor(grid.length / cols)) : cols;
}
export const WORDHUNT_TIME_MS = 100_000;
export const WORDHUNT_MIN_LENGTH = 4;
/** A board is only used when the dictionary finds at least this many words. */
export const WORDHUNT_MIN_WORDS = 40;
export const WORDHUNT_PAR_SHARE = 0.35;

/** 4 letters = 1 point, rising to 11 for eight letters or more. */
export function wordHuntPoints(word: string): number {
  const length = word.trim().length;
  if (length >= 8) return 11;
  return { 4: 1, 5: 2, 6: 4, 7: 7 }[length] ?? 0;
}

/** The shortest word a Forage board counts: a level deal's own (D1, 21 Nov 2026), else WORDHUNT_MIN_LENGTH. */
export function wordHuntMinLength(puzzle: { minLength?: number } | null | undefined): number {
  const v = puzzle?.minLength;
  return typeof v === "number" && Number.isFinite(v) && v >= 3 ? Math.floor(v) : WORDHUNT_MIN_LENGTH;
}

/**
 * A word's points on a board counting words from `minLength` letters: Normal's table, or on Easy (3+ letters) the
 * step-up table, each word scoring as two letters longer (3 letters 2, 4 letters 4, 5 letters 7, 6+ letters 11).
 */
export function wordHuntPointsAt(word: string, minLength: number = WORDHUNT_MIN_LENGTH): number {
  const length = word.trim().length;
  if (length < minLength) return 0;
  const n = minLength <= 3 ? length + 2 : length;
  if (n >= 8) return 11;
  return { 4: 1, 5: 2, 6: 4, 7: 7 }[n] ?? 0;
}

export interface WordHuntWord {
  word: string;
  points: number;
  /** Cell indices of one path that spells it. */
  path: number[];
}

export interface WordHuntPuzzleData {
  type: "wordhunt";
  /** 25 tiles (5×5; 36 on wordHuntRev 3), row-major; a Q tile always reads "QU". */
  grid: string[];
  /** Server-side only until the reveal: every word the board allows. */
  words?: WordHuntWord[];
  totalPoints?: number;
  par?: number;
  /**
   * Scoring targets (18 Oct 2026): 1 = word points on WORDHUNT_V1_CURVE; absent = 2 × points; 2 = misses cost
   * (20 Oct 2026); 3 = the 6×6 board, long-word multiplier and golden tile (wordHunt.ts, 25 Oct 2026).
   */
  wordHuntRev?: number;
  /** Private grading stamp. Absent on historical deals, including the first lit boards. */
  forageVerdictRev?: number;
  /** wordHuntRev 3: the golden tile's index (public; a word traced through it scores double). */
  golden?: number;
  /** Levels (the Word overhaul, stage 3): the level's own clock; absent = WORDHUNT_TIME_MS (Normal and every older round). */
  timeLimitMs?: number;
  /** Levels (D1, 21 Nov 2026): the shortest word that counts (Easy 3, Hard 5, Expert 7); absent = 4 (Normal, every older round). */
  minLength?: number;
  /** Levels (D1, 21 Nov 2026): free misses before any cost, and more for each word found; absent = 10 and 2. */
  freeMisses?: number;
  freeMissesPerWord?: number;
  /** Levels (D1, 21 Nov 2026): base points and feature extras at which each part is full; absent = the stamp's curves. */
  baseFullAt?: number;
  extraFullAt?: number;
  /** The Word redesign (wordHuntRev 6): letter-value points at which the words part is full (from the deal's witness). */
  valueFullAt?: number;
  /** The Word gameplay build (wordHuntRev 7, wordPlay/forage.ts): the word value that finishes, and the tiles lit that earn all the coverage points. */
  target?: number;
  lightFor?: number;
  /** wordHuntRev 7: the speed points are full by this time on the round clock. */
  fullByMs?: number;
}

/* -------------------------------------------------------------------------- */
/*  Unblock                                                                    */
/* -------------------------------------------------------------------------- */

export const UNBLOCK_COLS = 7;
export const UNBLOCK_TIME_MS = 60_000;
/** The gold car and the exit gap both sit on this row (0-based). */
export const UNBLOCK_EXIT_ROW = 2;
/** Flat bonus for solving in the fewest possible moves. */
export const UNBLOCK_MIN_MOVE_BONUS = 20;

export type UnblockAxis = "h" | "v";

export interface UnblockVehicle {
  /** Stable id; 0 is always the gold car. */
  id: number;
  row: number;
  col: number;
  /** 2 for a car, 3 for a lorry. */
  len: number;
  axis: UnblockAxis;
}

export interface UnblockPuzzleData {
  type: "unblock";
  vehicles: UnblockVehicle[];
  /** Depth batch 4 (docs/depth/d4-pattern.md): 1 = par moves, scored to 200; absent = the old rules. */
  unblockRev?: number;
  /** unblockRev 1: the par (the solver's minimum), public so the phone can show "Moves n · Par p". */
  par?: number;
  /** Server-side only: the fewest moves the layout can be solved in. */
  minMoves?: number;
  /** Server-side only: one minimum-length solution, as encoded moves. */
  solution?: string;
  /**
   * The lot's size, columns and rows (the difficulty levels, 15 Nov 2026: Easy's 6×6 lot). Absent = UNBLOCK_COLS (7),
   * every deal before levels and every Normal, Hard and Expert deal. Public.
   */
  cols?: number;
  /** The level's own clock (Expert's 75 s); absent = UNBLOCK_TIME_MS. */
  timeLimitMs?: number;
  /**
   * The lot's rows when they aren't its columns (the Pattern redesign, unblockRev 5: Hard's 7×8 and Expert's 7×9
   * lots). Absent = `cols` (every square lot). Public.
   */
  rows?: number;
  /** The exit's row, the gold car's (unblockRev 5's tall lots: the middle row). Absent = UNBLOCK_EXIT_ROW (2). Public. */
  exitRow?: number;
  /**
   * unblockRev 6 (22 Dec 2026), Normal and above: every marked vehicle's gate, the gold car's (id 0) first. The round is
   * won only when every one stands at its gate at the same time. Absent = the gold car alone. Public.
   */
  gates?: UnblockGate[];
}

/** A marked vehicle's gate: the far end of its own lane (1 = right or bottom, -1 = left or top). */
export interface UnblockGate {
  id: number;
  side: 1 | -1;
}

/** A Gridlock puzzle's lot size: its own `cols`, else 7 (every deal before levels). */
export function unblockCols(puzzle: { cols?: number } | null | undefined): number {
  const n = puzzle?.cols;
  return typeof n === "number" && Number.isInteger(n) && n >= 5 && n <= 8 ? n : UNBLOCK_COLS;
}

/** A Gridlock lot: its columns, rows and the exit's row. */
export interface UnblockLot {
  cols: number;
  rows: number;
  exit: number;
  /** unblockRev 6's gates (the puzzle's own); absent = the gold car's exit alone. */
  gates?: readonly UnblockGate[];
}

/**
 * What the Gridlock rules take for the lot: a number for a square lot with the exit on row 2 (every deal before the
 * Pattern redesign), or the whole lot.
 */
export type UnblockLotArg = number | UnblockLot;

/** The lot of a rules argument (a number n: n×n, the exit on row 2). */
export function lotOf(lot: UnblockLotArg = UNBLOCK_COLS): UnblockLot {
  return typeof lot === "number" ? { cols: lot, rows: lot, exit: UNBLOCK_EXIT_ROW } : lot;
}

/** A Gridlock puzzle's lot: `cols`, `rows` (else the columns) and `exitRow` (else row 2). */
export function unblockLot(puzzle: { cols?: number; rows?: number; exitRow?: number; gates?: UnblockGate[] } | null | undefined): UnblockLot {
  const cols = unblockCols(puzzle);
  const r = puzzle?.rows;
  const rows = typeof r === "number" && Number.isInteger(r) && r >= 5 && r <= 9 ? r : cols;
  const e = puzzle?.exitRow;
  const exit = typeof e === "number" && Number.isInteger(e) && e >= 0 && e < rows ? e : UNBLOCK_EXIT_ROW;
  return { cols, rows, exit, ...(puzzle?.gates?.length ? { gates: puzzle.gates } : {}) };
}

/* -------------------------------------------------------------------------- */
/*  Block Party                                                                */
/* -------------------------------------------------------------------------- */

export const BLOCK_COLS = 6;
export const BLOCK_CELLS = BLOCK_COLS * BLOCK_COLS;
export const BLOCK_BLOCKERS = 7;
export const BLOCK_FREE_CELLS = BLOCK_CELLS - BLOCK_BLOCKERS;
export const BLOCK_TIME_MS = 60_000;
/** Partial credit when the board is not filled by the timer. */
export const BLOCK_PARTIAL_POINTS = 60;
/** Unfinished Block Party: points per legally placed piece. */
export const BLOCK_PIECE_POINTS = 12;

/** One piece sitting on the board, by the absolute cells it covers. */
export interface BlockPlacement {
  /** Index into the tray piece list. */
  piece: number;
  cells: number[];
  /** blockRev 5: the piece's pose, quarter turns 0-3, +4 flipped over (its connectors turn with it). */
  pose?: number;
}

/** blockRev 5: a stud or socket on one side of a piece's own square (its shape as named, unturned). blockJoins.ts. */
export interface BlockConnector {
  piece: number;
  r: number;
  c: number;
  dr: number;
  dc: number;
  /** Which shape and colour (BLOCK_JOIN_KINDS). */
  kind: number;
  stud: boolean;
}

export interface BlockPartyPuzzleData {
  /** blockRev 5: the studs and sockets, a stud and its socket next to each other in the list. */
  connectors?: BlockConnector[];
  /** Puzzle score shape stamp (puzzleScoreRev.ts; set by generatePuzzle, kept on the banked intro example). */
  puzzleScoreRev?: number;
  type: "blockparty";
  /** Seven peg cells the pieces must fit around (blockRev 1: sixteen, on a 7×7 board). */
  blockers: number[];
  /** Depth batch 4: 1 = the 7×7 board (nine pieces, a Plus for the Dot), scored to 200; absent = the 6×6 board. */
  blockRev?: number;
  /** Server-side only: one full solution. */
  solution?: BlockPlacement[];
  /** Server-side only: how many solutions the layout has (capped). */
  solutions?: number;
  /** Levels (the Pattern overhaul, stage 3): the level dealt at (none = Normal); its board is the level's (blockParty.ts blockLevelGeometry). */
  level?: "easy" | "hard" | "expert";
  /** Levels: the level's own clock where it isn't 60 s (Expert's 90 s). */
  timeLimitMs?: number;
  /** Levels from D4 (22 Nov 2026): the board's size and its pieces by name (absent: the level's board before D4). */
  blockCols?: number;
  blockPieces?: string[];
}

/* -------------------------------------------------------------------------- */
/*  Lights Out                                                               */
/* -------------------------------------------------------------------------- */

export const LIGHTS_COLS = 6;
export const LIGHTS_CELLS = LIGHTS_COLS * LIGHTS_COLS;
export const LIGHTS_TIME_MS = 75_000;
/** Presses used to build a pattern. */
export const LIGHTS_MIN_BUILD = 8;
export const LIGHTS_MAX_BUILD = 12;
/** Patterns with fewer lights than this are thrown away. */
export const LIGHTS_MIN_ON = 6;
/** Bonus for solving in the fewest possible presses. */
export const LIGHTS_MIN_BONUS = 20;
/** Most a partly-cleared board can earn. */
export const LIGHTS_PARTIAL_POINTS = 60;

export interface LightsOutPuzzleData {
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  /** The depth revision's public par: the stored minimum, shown on the board (logicDepthStamp.server.ts). */
  par?: number;
  type: "lightsout";
  /** Twenty-five lights, true for lit, in the order every player sees them. */
  lights: boolean[];
  /** Server-side only: the fewest presses this pattern can be cleared in. */
  minPresses?: number;
  /** Server-side only: one shortest press set. */
  solution?: number[];
}

/* -------------------------------------------------------------------------- */
/*  Pipes                                                                     */
/* -------------------------------------------------------------------------- */

export const PIPES_COLS = 7;
export const PIPES_CELLS = PIPES_COLS * PIPES_COLS;
export const PIPES_TIME_MS = 120_000;
export const PIPES_PARTIAL_POINTS = 60;

export type PipeShape = "end" | "straight" | "corner" | "tee" | "cross";

/**
 * A tile is nothing but its set of open sides — north 1, east 2, south 4,
 * west 8. The drawn shape is derived from that set, so there is no shape name
 * plus rotation to keep in step.
 */
export interface PipeTile {
  sides: number;
}

export interface PipesPuzzleData {
  type: "pipes";
  /** Thirty-six tiles with their scrambled open sides. */
  tiles: PipeTile[];
  /** The cell water flows from — the root of the spanning tree. */
  source: number;
  /** Depth batch 4: 1 = par turns (the answer carries its tap log), scored to 200; absent = the old rules. */
  pipesRev?: number;
  /** pipesRev 1: the fewest taps that turn the board into the stored solution. */
  par?: number;
  /** Server-side only: the solved open sides of every tile. */
  solution?: number[];
  /** Difficulty levels (15 Nov 2026): a level board's width and height; absent = today's 7 × 7 (Normal, older rounds). */
  cols?: number;
  rows?: number;
  /** Expert: no live spill marks at the network's open ends during play (the reveal still shows them). */
  hideLeaks?: boolean;
  /** pipesRev 6: how long the water takes over each layer of pipes, and how long a spill drains (pipesValve.ts). */
  layerMs?: number;
  drainMs?: number;
  /** pipesRev 6: the fill time, in seconds, that earns full speed. */
  fillByS?: number;
  /** pipesRev 7 (26 Dec 2026): when the water opens by itself, and how long after a drain it comes back from then on. */
  autoOpenMs?: number;
  restMs?: number;
  /** pipesRev 7: what a spill adds to the turns counted against par. */
  spillTurns?: number;
  /** pipesRev 7: the round's own clock. */
  timeLimitMs?: number;
}

/* -------------------------------------------------------------------------- */
/*  Mini Sudoku                                                               */
/* -------------------------------------------------------------------------- */

export const SUDOKU_COLS = 6;
export const SUDOKU_CELLS = SUDOKU_COLS * SUDOKU_COLS;
/** Boxes are two rows tall and three columns wide. */
export const SUDOKU_BOX_ROWS = 2;
export const SUDOKU_BOX_COLS = 3;
export const SUDOKU_TIME_MS = 90_000;
export const SUDOKU_MIN_GIVENS = 14;
export const SUDOKU_MAX_GIVENS = 16;
/** sudokuRev 1 (14 Oct 2026): one fewer given, 13–15, still one solution. */
export const SUDOKU_REV_FEWER = 1;
export const SUDOKU_REV1_MIN_GIVENS = 13;
export const SUDOKU_REV1_MAX_GIVENS = 15;
export const SUDOKU_PARTIAL_POINTS = 110;

export interface SudokuPuzzleData {
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  type: "sudoku";
  /** Thirty-six cells: the fixed digits, 0 where the player must fill in. */
  givens: number[];
  /**
   * Generation revision: 1 = 13–15 givens (14 Oct 2026); absent = 14–16. Grading reads only the givens, so it is the same
   * either way. 2 = Killer Sudoku (the Logic redesign, 14 Dec 2026, killerSudoku.ts): `cages` with their sums. 3 = a wider
   * set of Killer grids and the 30 + 20 score (logicDec22/boxRules.ts, 22 Dec 2026).
   */
  sudokuRev?: 1 | 2 | 3;
  /** Killer Sudoku (sudokuRev 2): the cages covering the grid, each with its squares and sum (public). */
  cages?: { cells: number[]; sum: number }[];
  /** Killer Sudoku (sudokuRev 2): speed is full when solved within this many seconds (the level's own). */
  killerFullByS?: number;
  /** A level's own clock (the Logic overhaul's levels; Expert 120 s). Absent = the definition's 90 s. */
  timeLimitMs?: number;
  /** Expert: clashes show only when Check is pressed (display only; the grade is the same). Absent = shown live. */
  clashes?: "check";
  /** Easy: digits already placed six times are hidden from the keypad (display only). */
  hideUsed?: boolean;
  /** Server-side only: the one grid the givens allow. */
  solution?: number[];
}

/* -------------------------------------------------------------------------- */
/*  Colour Connect                                                            */
/* -------------------------------------------------------------------------- */

export const FLOW_COLS = 9;
export const FLOW_CELLS = FLOW_COLS * FLOW_COLS;
/** Each board has between ten and twelve pairs. */
export const FLOW_MIN_PAIRS = 10;
export const FLOW_MAX_PAIRS = 12;
/** Upper bound used when decoding answers. */
export const FLOW_PAIRS = FLOW_MAX_PAIRS;
/** Dark wall cells no path may enter. */
export const FLOW_MIN_WALLS = 2;
export const FLOW_MAX_WALLS = 4;
export const FLOW_TIME_MS = 75_000;
/** Every path in a layout covers at least this many cells. */
export const FLOW_MIN_PATH = 3;
/** Most a partly-joined board can earn. */
export const FLOW_PARTIAL_POINTS = 60;
/** Unfinished Colour Connect: points per pair joined. */
export const FLOW_PAIR_POINTS = 10;
/** Unfinished Ice Slide: share of distance closed × this. */
export const SLIDE_PARTIAL_POINTS = 90;

export type FlowColour =
  | StroopColour
  | "TEAL"
  | "WHITE"
  | "LIME"
  | "SILVER"
  // Levels (15 Nov 2026): Expert deals up to 14 pairs, so two more colours (only Expert deals them).
  | "CYAN"
  | "TAN";

export interface FlowPair {
  colour: FlowColour;
  /** The two dot cells; either end may be drawn from (flowRev 4: `a` is the line's start, `b` its end). */
  a: number;
  b: number;
}

export interface FlowPuzzleData {
  /** Puzzle score shape stamp (puzzleScoreRev.ts; set by generatePuzzle, kept on the banked intro example). */
  puzzleScoreRev?: number;
  type: "flow";
  /** Ten to twelve pairs in the order every player sees them. */
  pairs: FlowPair[];
  /** Dark wall cells: no path may enter, and they need no filling. */
  walls?: number[];
  /** Depth batch 4: 1 = scored to 200 (the stretch); absent = scored to 150. The board is unchanged. */
  flowRev?: number;
  /**
   * Levels (15 Nov 2026, flow.levels.ts): the grid's columns and rows when it isn't 9 × 9 (Easy 6 × 6, Expert 9 × 12).
   * Absent = 9 × 9, every Normal and Hard deal and every round before levels (`flowGrid`).
   */
  cols?: number;
  rows?: number;
  /** The level's own clock (Expert 90 s); absent = the game's 75 s. */
  timeLimitMs?: number;
  /**
   * The Pattern redesign (flowRev 4, 14 Dec 2026, flow.ts `flowSquares`): bridge squares, the only squares two lines
   * may share (one across, one up and down, both straight through). Absent on every older stamp and on Easy.
   */
  bridges?: number[];
  /**
   * flowRev 4: one-way squares; a line runs straight through one the way its arrows point (lines run from the pair's
   * `a`, its start dot, to its `b`, its end dot). Absent on every older stamp and on Easy.
   */
  oneways?: FlowOneWay[];
  /** Server-side only: the cell path of each pair, in pair order. */
  solution?: number[][];
}

/** flowRev 4: a one-way square and the way its arrows point. */
export interface FlowOneWay {
  cell: number;
  dir: "N" | "E" | "S" | "W";
}

/* -------------------------------------------------------------------------- */
/*  Ice Slide                                                                 */
/* -------------------------------------------------------------------------- */

export const SLIDE_COLS = 12;
export const SLIDE_CELLS = SLIDE_COLS * SLIDE_COLS;
export const SLIDE_TIME_MS = 90_000;
export const SLIDE_MIN_WALLS = 30;
export const SLIDE_MAX_WALLS = 44;
export const SLIDE_MIN_MOVES = 18;
export const SLIDE_MAX_MOVES = 26;
/** The exit may not be within this many slides of the start. */
export const SLIDE_EASY_MOVES = 8;
/** Holes the ball must slide around: falling in sends it back to the start. */
export const SLIDE_MIN_HOLES = 2;
export const SLIDE_MAX_HOLES = 4;
/** One-way arrow cells: a ball entering one is deflected and keeps sliding. */
export const SLIDE_MIN_ARROWS = 1;
export const SLIDE_MAX_ARROWS = 3;
/** At least this many walls must be stoppers the shortest route depends on. */
export const SLIDE_MIN_STOPPERS = 5;
/** Bonus for reaching the exit in the fewest possible slides. */
export const SLIDE_MIN_MOVE_BONUS = 20;
/** Consolation for stopping within two slides of the exit. */
export const SLIDE_NEAR_POINTS = 30;
export const SLIDE_NEAR_MOVES = 2;
/** Portal pairs: a ball entering one leaves its twin, same heading. */
export const SLIDE_MIN_PORTALS = 1;
export const SLIDE_MAX_PORTALS = 2;
/** Thin ice: crossing one turns it into a hole for every later slide. */
export const SLIDE_MIN_THIN = 3;
export const SLIDE_MAX_THIN = 5;

/** Up, down, left, right — the only four directions a slide can take. */
export type SlideDir = "U" | "D" | "L" | "R" | "X" | "Y";

/** A one-way cell: whatever enters it leaves in this direction. */
export interface SlideArrow {
  cell: number;
  dir: SlideDir;
}

/** Generator figures, shown only in the dev readout. */
export interface SlideStats {
  walls: number;
  holes: number;
  arrows: number;
  minMoves: number;
  /** True when the exit is reachable in six slides or fewer — must be false. */
  easyExit: boolean;
  stoppers: number;
  attempts: number;
}

export interface SlidePuzzleData {
  /** Puzzle polish (3 Nov 2026, parMoves.ts): the stricter-par stamp's par, public and shown during play; absent before. */
  par?: number;
  /** Puzzle score shape stamp (puzzleScoreRev.ts; set by generatePuzzle, kept on the banked intro example). */
  puzzleScoreRev?: number;
  type: "iceslide";
  /** Fixed motion-independent timing and extended action history. */
  patternTimingRev?: 1;
  /**
   * Difficulty levels (16 Nov 2026, src/lib/levels/pattern/iceslide.levels.ts): a level board's own width and height in
   * squares (Easy 8 × 8, Expert 11 × 13). Absent on every 12 × 12 board (Normal and Hard).
   */
  cols?: number;
  rows?: number;
  /** A level's own clock (Expert 120 s); absent: the game's 90 s. */
  timeLimitMs?: number;
  /** Wall cells the ball stops against. */
  walls: number[];
  /** Holes: sliding over one drops the ball back on the start. */
  holes: number[];
  /** One-way arrow cells. */
  arrows?: SlideArrow[];
  start: number;
  /** The gold gap in the border. */
  exit: number;
  /** Portal pairs, each entered from either end. */
  portals?: [number, number][];
  /** Thin-ice cells, in bit order for the broken-ice mask. */
  thin?: number[];
  /** Depth batch 4: 1 = ice gems off the direct route, scored to 200; absent = the old rules. */
  slideRev?: number;
  /** slideRev 1: the gem cells; the ball collects one by sliding over or stopping on it. */
  gems?: number[];
  /** Generator figures for the dev readout. */
  stats?: SlideStats;
  /** Server-side only: the fewest slides the layout needs. */
  minMoves?: number;
  /** Server-side only: one shortest sequence, as UDLR letters. */
  solution?: string;
}

/* -------------------------------------------------------------------------- */
/*  Push                                                                      */
/* -------------------------------------------------------------------------- */

export const PUSH_COLS = 9;
export const PUSH_CELLS = PUSH_COLS * PUSH_COLS;
export const PUSH_TIME_MS = 120_000;
/** Every bank layout needs between this many and this many pushes. */
export const PUSH_MIN_PUSHES = 16;
export const PUSH_MAX_PUSHES = 30;
/** Four or five crates, and every one of them has to move at least three times. */
export const PUSH_MIN_CRATES = 4;
export const PUSH_MAX_CRATES = 5;
export const PUSH_MIN_MOVES_PER_CRATE = 3;
/** How many solver-verified layouts the bank holds. */
export const PUSH_BANK_SIZE = 120;
/** Bonus for finishing in the fewest possible pushes. */
export const PUSH_MIN_PUSH_BONUS = 20;
/** Most a partly-finished warehouse can earn. */
export const PUSH_PARTIAL_POINTS = 110;

/** Generator figures, shown only in the dev readout. */
export interface PushStats {
  crates: number;
  minPushes: number;
  minMoves: number;
  /** True when the optimal solution takes a crate away from its own target. */
  detour: boolean;
}

export interface PushPuzzleData {
  type: "push";
  /** Fixed motion-independent timing and extended action history. */
  patternTimingRev?: 1;
  walls: number[];
  /** Starting crate cells. */
  crates: number[];
  /** The same number of target cells. */
  targets: number[];
  /** Where the pusher starts. */
  pusher: number;
  /** Depth batch 4: 1 = the bigger warehouse with a gold crate, scored to 200; absent = the old rules. */
  pushRev?: number;
  /** pushRev 1: the gold crate (an index into `crates`) and its gold mark (a cell in `targets`). */
  gold?: { crate: number; target: number };
  /** pushRev 5 (22 Dec 2026): the gold crate (an index into `crates`), the shutters with their plates, and par. */
  goldCrate?: number;
  gates?: { cell: number; plate: number; gold?: true }[];
  par?: number;
  /** pushRev 6 (26 Dec 2026): the level's own clock. */
  timeLimitMs?: number;
  /** Generator figures for the dev readout. */
  stats?: PushStats;
  /** Server-side only: the fewest pushes the layout can be finished in. */
  minPushes?: number;
  /** Server-side only: one minimum solution, as "cell:dir" pushes. */
  solution?: string;
  /** Levels (the Pattern overhaul, stage 3): the level dealt at (none = Normal); its board comes from the level bank. */
  level?: "easy" | "hard" | "expert";
}

/* -------------------------------------------------------------------------- */
/*  Laser and Mirrors                                                         */
/* -------------------------------------------------------------------------- */

export const LASER_COLS = 10;
export const LASER_CELLS = LASER_COLS * LASER_COLS;
export const LASER_TIME_MS = 60_000;
/** Seven or eight mirrors, plus one movable splitter. */
export const LASER_MIN_MIRRORS = 7;
export const LASER_MAX_MIRRORS = 8;
export const LASER_MIN_BLOCKS = 18;
export const LASER_MAX_BLOCKS = 26;
/** Six gems the beam must pass through, and three or four bombs it must miss. */
export const LASER_GEMS = 6;
export const LASER_MIN_BOMBS = 3;
export const LASER_MAX_BOMBS = 4;
/** Blocks closing off the straight and single-bend shortcuts. */
export const LASER_MIN_SHORTCUT_BLOCKS = 3;
/** Blocks touching the beam route without sitting on it, hiding the corridor. */
export const LASER_MIN_ADJACENT_BLOCKS = 3;
/** Blocks that must sit in the middle 6x6, so the centre is genuinely obstructed. */
export const LASER_MIN_CENTRAL_BLOCKS = 7;
/** The middle 6x6 area, as inclusive row/column indices on the 10x10 grid. */
export const LASER_CENTRAL_FROM = 2;
export const LASER_CENTRAL_TO = 7;
/** A bomb must lie on this many different near-miss beams. */
export const LASER_MIN_BOMB_CROSSINGS = 2;
/** The beam route always turns at least this many times. */
export const LASER_MIN_BENDS = 7;
/** And never more: the route bends exactly once per mirror. */
export const LASER_MAX_BENDS = 8;
/** Three shots per round. */
export const LASER_MAX_FIRES = 3;
/** Base points by the shot that lit every gem: first, second, third. */
export const LASER_FIRE_BASE = [130, 115, 100];
/** Fired but not every gem lit: points per gem lit. */
export const LASER_GEM_POINTS = 15;
/** A shot that missed scores in proportion to the gems it did light. */
export const LASER_PARTIAL_POINTS = 70;
/** How many near-miss placements the necessity search may carry forward. */
export const LASER_PROMISING_CAP = 20_000;
/** How long the beam takes to draw itself, and how long it lingers after a miss. */
export const LASER_BEAM_MS = 600;
export const LASER_FADE_MS = 1_500;

/** Diagonal mirrors and splitters with a vertical/horizontal input axis. */
/** GL and GR (laserRev 5): the glass splitter, whose beam goes straight on and sends a copy to its own left or right. */
export type MirrorKind = "/" | "\\" | "S|" | "S-" | "GL" | "GR";

/** Up, down, left, right — the direction a beam travels. */
export type BeamDir = "U" | "D" | "L" | "R";

export interface MirrorPlacement {
  cell: number;
  kind: MirrorKind;
}

/** Generator figures, shown only in the dev readout. */
export interface LaserStats {
  blocks: number;
  mirrors: number;
  bends: number;
  gems: number;
  bombs: number;
  /** Every proper subset of the stored exact-piece solution fails. */
  necessityPass: boolean;
  /** How many proper subsets of the stored solution were traced. */
  subsetsTested: number;
  attempts: number;
  splitters?: number;
  directionalGems?: number;
  splitRequired?: boolean;
  generationMs?: number;
}

export interface LaserPuzzleData {
  type: "laser";
  /** The edge cell the laser fires from. */
  source: number;
  /** The direction it fires, inward from that edge. */
  dir: BeamDir;
  /** The six gems the split beam must light. */
  gems: number[];
  /** Two gems only light when entered with this heading. */
  directionalGems?: { cell: number; from: BeamDir }[];
  /** Legacy fixed splitters, retained only for previously stored rounds. */
  splitters?: number[];
  /** Movable splitter pieces supplied in addition to the mirrors. */
  splitterPieces?: number;
  /** Bombs: touching one ends the shot at once. */
  bombs: number[];
  /** Cells the beam cannot pass. */
  blocks: number[];
  /** Exactly as many mirrors as the solution needs. */
  mirrors: number;
  /** Generator figures for the dev readout. */
  stats?: LaserStats;
  /** Server-side only: where each mirror belongs, and which way it faces. */
  solution?: MirrorPlacement[];
  /** 1: answered with the timestamped action log (laserLog.ts); absent: the old "shot|layout" answer. */
  alogRev?: number;
  /** Depth batch 4: 1 = spare mirrors and the elegant beam, scored to 200; absent = the old rules. */
  laserRev?: number;
  /** laserRev 1: the mirrors the stored solution uses (an elegant beam lights every gem with no more). */
  par?: number;
  /**
   * The shots the round gives (the Pattern overhaul's levels, 16 Nov 2026: Easy 5, Expert 2; laser.levels.ts).
   * Absent = LASER_MAX_FIRES (3), every Normal and every older round. Read through `laserShotsOf`.
   */
  shots?: number;
  /** The round's clock when it isn't LASER_TIME_MS (Hard 75 s, Expert 90 s). */
  timeLimitMs?: number;
}

/* -------------------------------------------------------------------------- */
/*  Tower                                                                     */
/* -------------------------------------------------------------------------- */

export const TOWER_TIME_MS = 90_000;
/** Eight discs across four pegs. */
export const TOWER_DISCS = 9;
/** Hanoi's level stamp (the Logic overhaul's levels, 15 Nov 2026): a fixed post count per level, and the timed-out
 *  reveal's "N moves from done". Absent = 3 or 4 posts at random. */
export const TOWER_REV_LEVELS = 1;
export const TOWER_PEGS = 4;
/** A starting spread is only used when it needs at least this many moves. */
export const TOWER_MIN_MINIMUM = 20;
export const TOWER_MAX_MINIMUM = 40;
/** Bonus for finishing in the fewest possible moves. */
export const TOWER_MIN_MOVE_BONUS = 20;
/** Most a partly-built tower can earn. */
export const TOWER_PARTIAL_POINTS = 110;

/** Generator figures, shown only in the dev readout. */
export interface TowerStats {
  discs: number;
  pegs: number;
  minMoves: number;
  attempts: number;
}

export interface TowerPuzzleData {
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  type: "tower";
  /** How many discs are in play: eight. */
  discs: number;
  /** The starting spread, one stack per peg, bottom disc first. */
  start: number[][];
  /** Which of the four pegs the tower must end on. */
  targetPeg: number;
  /** The fewest moves this spread can be finished in, found by search. */
  minMoves: number;
  /** This puzzle's own clock. */
  timeLimitMs: number;
  /** Level stamp (TOWER_REV_LEVELS): 1 = dealt on the levels' settings. Absent = today's deal. */
  towerRev?: number;
  /** Full speed by this many seconds (towerRev 3 on every level). */
  levelFullByS?: number;
  /** Generator figures for the dev readout. */
  stats?: TowerStats;
  /** Server-side only: one shortest sequence of moves. */
  solution?: string;
}

/* -------------------------------------------------------------------------- */
/*  Maze Dash                                                                 */
/* -------------------------------------------------------------------------- */

export const MAZE_COLS = 19;
export const MAZE_CELLS = MAZE_COLS * MAZE_COLS;
export const MAZE_TIME_MS = 60_000;
/** The route from start to exit is never shorter than this. */
export const MAZE_MIN_PATH = 70;
/** And never straighter than this: 1.5× the median turns of the old 15×15 route (48). */
export const MAZE_MIN_TURNS = 72;
/** False trails: dead-end branches leaving the route, and how long each runs. */
export const MAZE_MIN_DEAD_ENDS = 8;
export const MAZE_DEAD_END_LENGTH = 5;
/** And some of those trails have to be long enough to really cost time. */
export const MAZE_MIN_LONG_DEAD_ENDS = 3;
export const MAZE_LONG_DEAD_END_LENGTH = 11;
/** Forks on or beside the route, so the player has to choose. */
export const MAZE_MIN_JUNCTIONS = 14;
/** The exit may not be visible down a straight corridor from this last stretch. */
export const MAZE_BLIND_TAIL = 10;
/** Unfinished Maze Dash: share of the path walked × this. */
export const MAZE_PARTIAL_POINTS = 110;

export interface MazePuzzleData {
  /** Puzzle polish (3 Nov 2026, parMoves.ts): the stricter-par stamp's par, public and shown during play; absent before. */
  par?: number;
  type: "maze";
  /**
   * One open-side mask per cell: north 1, east 2, south 4, west 8. A perfect
   * maze, so exactly one route joins any two cells.
   */
  cells: number[];
  start: number;
  exit: number;
  /** Server-side only: the one route from the start to the exit. */
  solution?: number[];
  /**
   * `mazeRev: 1` (depth to 200, 25 Oct 2026; src/lib/duel/depth/labyrinth.ts): a 19 × 23 board (`cols`, `rows`),
   * detour stars (`stars`, cells off the route) and a trail answer. Absent: the 19 × 19 board and path answer.
   */
  mazeRev?: number;
  cols?: number;
  rows?: number;
  stars?: number[];
  /** A level's own clock (attentionLevels.data.ts); absent at Normal (60 s). */
  timeLimitMs?: number;
  /** D3 (levelRev 2's Hard and Expert, mazeKeys.ts): gold keys to walk over before the exit opens; absent: none. */
  keys?: number[];
  /** mazeRev 7 (the Attention redesign, mazeGates.ts): rhythm gates on the best route, each with a bypass; absent: none. */
  gates?: { cell: number; offsetMs: number }[];
  /** mazeRev 8 (attentionPlay/labyrinth.ts): the walking pace and the numbers the round is graded on. */
  play?: { stepMs: number; fullByS: number; parZeroAt: number };
}

/* ============================ Sort the Tubes ============================ */

export const TUBES_TIME_MS = 90_000;
export const TUBES_COUNT = 10;
export const TUBE_CAPACITY = 5;
export const TUBES_COLOURS = 8;
/** How many reverse pours scramble the solved board. */
export const TUBES_MIN_SCRAMBLE = 60;
export const TUBES_MAX_SCRAMBLE = 90;
/** The searched minimum has to land in this band for the board to be used. */
export const TUBES_MIN_MIN_MOVES = 16;
export const TUBES_MAX_MIN_MOVES = 26;
/** The breadth-first search gives up past this many states, and we re-roll. */
export const TUBES_BFS_CAP = 1_000_000;
/** Bonus for solving in the fewest possible pours. */
export const TUBES_MIN_MOVE_BONUS = 20;
/** Unfinished Sort the Tubes: points per single-colour tube. */
export const TUBES_TUBE_POINTS = 22;
/** Most an unsolved board can earn, shared out per finished tube. */
export const TUBES_PARTIAL_POINTS = 60;

export interface TubesPuzzleData {
  /** A level's own clock (the Logic overhaul's levels). Absent = the definition's 90 s. */
  timeLimitMs?: number;
  /** Expert: only each flask's top colour shows until the layers under it are uncovered (display only). */
  hidden?: boolean;
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  /** The depth revision's public par: the stored minimum, shown on the board (logicDepthStamp.server.ts). */
  par?: number;
  /** Puzzle score shape stamp (puzzleScoreRev.ts; set by generatePuzzle, kept on the banked intro example). */
  puzzleScoreRev?: number;
  type: "tubes";
  /** One tube per entry, bottom ball first, holding colour indices 0–7. */
  tubes: number[][];
  /** Server-side only: the searched minimum number of pours. */
  minMoves?: number;
  /** Server-side only: one shortest pour list, as `0>3,1>2`. */
  solution?: string;
  /** Pour limit revision (moveLimits.ts, 13 Oct 2026): 1 = Undo and Reset are sent as `u` / `r` and every pour counts toward `pourLimit`; 2 (19 Oct 2026) = the same, an unfinished board scored on the solver distance closed (solverProgress.server.ts). Absent = no limit. */
  tubesRev?: number;
  /** Pours allowed (tubesRev 1); public, rounded so it never shows the minimum. */
  pourLimit?: number;
  /** tubesRev 4 (agreed/potions.ts): the marked spare and the incoming pours it takes all game. */
  vial?: { flask: number; uses: number };
  /** tubesRev 4, Expert: the second spare takes only this colour. */
  only?: { flask: number; colour: number };
  /** tubesRev 4: full speed by this many seconds. */
  levelFullByS?: number;
}

/* ============================= Safe Cracker ============================= */

export const SAFE_TIME_MS = 75_000;
export const SAFE_DIALS = 4;
export const SAFE_CLUE_COUNT = 5;
export const SAFE_TRIES = 3;
/** Base points by the try that opened the safe: first, second, third. */
export const SAFE_TRY_POINTS = [130, 115, 100];
/** Points per correct dial when the safe stays shut. */
export const SAFE_DIAL_POINTS = 15;

export interface SafePuzzleData {
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  type: "safe";
  /** The four clues printed on the card — public from the start. */
  clues: import("./safe").SafeClue[];
  /** A level's card (the Logic overhaul's levels): dials, the highest number a dial shows, tries, the clock. Absent =
   *  today's four dials of 0–9, three tries, 75 s (safe.ts safeShapeOf). */
  dialCount?: number;
  dialMax?: number;
  tries?: number;
  timeLimitMs?: number;
  /** Server-side only: the digits that open the safe. */
  combination?: number[];
  /** 1: sealed clue slips opened with keys (logicDec22/safeRules.ts, 22 Dec 2026). `clues` are the ones shown from the start. */
  safeRev?: number;
  /** safeRev 1: what each sealed slip is about (public; its value is not). */
  slips?: import("./logicDec22/safeRules").SafeSlip[];
  /** safeRev 1: the free keys. */
  keys?: number;
  /** safeRev 1: speed is full by this many seconds. */
  fullByS?: number;
  /** safeRev 1, server-side only: what each slip says, sent one at a time as it is opened (moves.server.ts). */
  slipValues?: number[];
}

/* ============================ Bomb Defusal ============================= */

export const BOMB_TIME_MS = 75_000;
export const BOMB_WIRES = 7;
/** Six rules, and between them exactly one four-action plan. */
export const BOMB_RULE_COUNT = 6;
/** At least this many of the six must be individually necessary. */
export const BOMB_NECESSARY_RULES = 4;
/** Every panel requires exactly four actions. */
export const BOMB_MIN_SEQUENCE = 4;
export const BOMB_MAX_SEQUENCE = 4;
/** Points per correct leading action when the bomb is not defused. */
export const BOMB_PREFIX_POINTS = 25;
export const BOMB_PARTIAL_POINTS = 75;

/** Generator/scoring version 2: six steps; stored rounds without `bombVersion` are version 1. */
export const BOMB_V2 = 2 as const;
export const BOMB_V2_STEPS = 6;
/** Card size: six to nine rules, every one individually necessary. */
export const BOMB_V2_RULES = 9;
/** At most three rules from any one of the four template families. */
export const BOMB_V2_FAMILY_CAP = 3;
/** Minimum card size; the pruned card makes every rule necessary. */
export const BOMB_V2_NECESSARY = 6;
export const BOMB_V2_TIME_MS = 90_000;

/**
 * Version 3 (14 Oct 2026): the same six-step panel and 90 s clock, with a card
 * of plain-language clues only (bomb.server.ts V3 templates): which step an
 * action is, what comes before what, what comes straight after what, and what
 * not to do. No conditions on the light or serial, no sums, no "if". Each card
 * has exactly one valid sequence, proved over all 60,480 (scripts/bomb-v3-check.ts).
 */
export const BOMB_V3 = 3 as const;
/** Card size for version 3: six to nine clues, every one individually necessary. */
export const BOMB_V3_MIN_RULES = 6;
export const BOMB_V3_MAX_RULES = 9;

export interface BombSpec {
  steps: number;
  rules: number;
  familyCap: number;
  necessary: number;
}

export function bombSpecOf(version: 1 | 2): BombSpec {
  return version === BOMB_V2
    ? { steps: BOMB_V2_STEPS, rules: BOMB_V2_RULES, familyCap: BOMB_V2_FAMILY_CAP, necessary: BOMB_V2_NECESSARY }
    : { steps: BOMB_MAX_SEQUENCE, rules: BOMB_RULE_COUNT, familyCap: 2, necessary: BOMB_NECESSARY_RULES };
}

export interface BombPuzzleData {
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  type: "bomb";
  wires: import("./bomb").WireColour[];
  buttons: import("./bomb").BombButton[];
  light: boolean;
  switchPosition: import("./bomb").BombSwitch;
  /** Three digits on the plate. */
  serial: string;
  /** The rule card, in the order it must be read. */
  rules: { id: string; text: string }[];
  /** How many actions the plan needs — the "actions 2 / 6" counter. */
  stepCount: number;
  /** 2 for six-step rounds, 3 for six-step rounds with the plain-language card (14 Oct 2026); absent on stored four-step rounds. */
  bombVersion?: 2 | 3 | 4;
  /** bombVersion 4 (attentionPlay/bombDefusal.ts): what the round is played and graded on. */
  play?: import("./attentionPlay/bombDefusal").BombPlayRules;
  /** Version 2 carries its own clock; version 1 uses BOMB_TIME_MS. */
  timeLimitMs?: number;
  /**
   * Expert (the Attention overhaul's levels): 1 = the first wrong step sets the bomb off at once, checked live on the
   * server (checkMoves), with no Reset; the answer is every step made. Absent: judged only at DEFUSE.
   */
  bombInstant?: 1;
  /** Server-side only: the required actions, as `bA,w2`. */
  required?: string;
  /** Server-side only: the ordering the rules impose, as `bA<w2;last:w6`. */
  constraints?: string;
  /** Server-side only: one order that satisfies every constraint. */
  sequence?: string;
}

/* ============================= Gravity Maze ============================= */

export const GRAV_TIME_MS = 90_000;
export const GRAV_COLS = 9;
export const GRAV_CELLS = GRAV_COLS * GRAV_COLS;
export const GRAV_BALLS = 4;
export const GRAV_MIN_WALLS = 14;
export const GRAV_MAX_WALLS = 22;
/** The searched joint-state minimum has to land in this band. */
export const GRAV_MIN_TILTS = 8;
export const GRAV_MAX_TILTS = 14;
/** The joint search gives up (and the board is re-rolled) past this many states. */
export const GRAV_NODE_CAP = 400_000;
/** Points per locked ball when the board is not finished. */
export const GRAV_LOCK_POINTS = 30;

export type GravityDir = "U" | "D" | "L" | "R" | "X" | "Y";

export interface GravityPuzzleData {
  /** Puzzle polish (3 Nov 2026, parMoves.ts): the stricter-par stamp's par, public and shown during play; absent before. */
  par?: number;
  /** Puzzle score shape stamp (puzzleScoreRev.ts; set by generatePuzzle, kept on the banked intro example). */
  puzzleScoreRev?: number;
  type: "gravity";
  /** Fixed motion-independent timing and extended action history. */
  patternTimingRev?: 1;
  /** Dark blocks the balls cannot enter. */
  walls: number[];
  /** Start square per ball: gold, teal, purple, pink. */
  starts: number[];
  /** Target square per ball, same order. */
  targets: number[];
  /** Server-side only: the searched minimum number of tilts. */
  minMoves?: number;
  /** Server-side only: one shortest tilt list, as `URDL`. */
  solution?: string;
  /** Tilt limit revision (moveLimits.ts, 13 Oct 2026): 1 = at most `tiltLimit` tilts count; 2 (19 Oct 2026) = the same, an unfinished board scored on the solver distance closed (solverProgress.server.ts). Absent = no limit. */
  gravityRev?: number;
  /** Tilts allowed (gravityRev 1); public, rounded so it never shows the minimum. */
  tiltLimit?: number;
  /**
   * gravityRev 3 (25 Oct 2026, the remodel, topsy.ts): the round's boards (10×10, six balls with their own
   * holes, stars), played in order. `walls` / `starts` / `targets` then repeat board 1's blocks, starts and holes.
   */
  boards?: import("./topsy").TopsyBoard[];
  /** gravityRev 3: the round's own clock (120 s). */
  timeLimitMs?: number;
  /** gravityRev 3: each board's tilt limit (public; topsyTiltLimit of its minimum). */
  tiltLimits?: number[];
  /** gravityRev 10 (22 Dec 2026): each board's par, shown in play (there are no tilt limits). */
  boardPars?: number[];
  /** Server-side only (gravityRev 3): each board's fewest tilts to get every ball home. */
  boardMins?: number[];
  /** Server-side only (gravityRev 3): each board's fewest tilts home with every star. */
  boardStarMins?: number[];
  /** Server-side only (gravityRev 3): one shortest all-stars tilt list per board. */
  boardSolutions?: string[];
}

/* ======================= Don't Break the Chain ========================== */

export const CHAIN_TIME_MS = 45_000;
/** The chain is a fixed 40 links; the board shows 20 nodes at a time. */
export const CHAIN_LENGTH = 40;
export const CHAIN_NODES = 20;
/** After every this many correct taps the board reshuffles (seeded). */
export const CHAIN_BLOCK = 5;
export const CHAIN_BOARDS = CHAIN_LENGTH / CHAIN_BLOCK;
/** The rule is a repeating three-step cycle. */
export const CHAIN_CYCLE = 3;
/** Points per completed link (40 links = 140 before the finish bonus). */
export const CHAIN_LINK_POINTS = 3.5;
export const CHAIN_FINISH_BONUS = 10;
export const CHAIN_RULES_VERSION = 2;
/**
 * Finish-bonus time (13 Oct 2026): stamped rounds take time left as no more than
 * the replayed last tap allows (45 s less its time), never the claimed time alone.
 */
export const CHAIN_TIME_REV = 1;
/**
 * Five-symbol cycles (14 Oct 2026, Speed tuning): each board's cycle is five
 * different charms, all shown in the preview (no symbol repeats within a board),
 * and the board starting at link CHAIN_REVERSE_AT is played in reverse order for
 * CHAIN_REVERSE_LINKS links, after a banner warning. Absent = three-symbol cycles.
 */
export const CHAIN_CYCLE_REV = 1;
export const CHAIN_CYCLE_LONG = 5;
/** chainCycleRev 1: links already made when the reversed board starts (0-based link 20 = the 21st tap). */
export const CHAIN_REVERSE_AT = 20;
export const CHAIN_REVERSE_LINKS = 5;
/** chainCycleRev 1: the reverse warning banner shows from this many links made. */
export const CHAIN_REVERSE_WARN_AT = 17;
/** Momentum windows, in ms, to make the given link after the previous one. */
export const CHAIN_MOMENTUM_MS = [
  { upTo: 13, ms: 3_000 },
  { upTo: 26, ms: 2_500 },
  { upTo: CHAIN_LENGTH, ms: 2_000 },
] as const;
/** The soft warning tick plays in this final part of the window. */
export const CHAIN_WARN_MS = 500;
/** Links at which the background shifts and "FASTER" is announced. */
export const CHAIN_FASTER_AT = [10, 20, 30] as const;
/** A node glyph, and the clear space kept between two glyph edges, in pixels. */
export const CHAIN_NODE_PX = 34;
export const CHAIN_NODE_GAP_PX = 12;
/**
 * Conservative size of the chain board on the smallest supported phone, used to
 * turn the pixel spacing rule into the percentage space node positions live in.
 */
export const CHAIN_BOARD_W_PX = 343;
export const CHAIN_BOARD_H_PX = 380;
export const CHAIN_MIN_CENTRAL = 5;

export const CHAIN_SHAPES = ["circle", "square", "triangle"] as const;
export const CHAIN_COLOURS = ["RED", "BLUE", "GREEN", "YELLOW"] as const;

export type ChainShape = (typeof CHAIN_SHAPES)[number];
export type ChainColour = (typeof CHAIN_COLOURS)[number];

export interface ChainNode {
  /** Position in percent of the play area. */
  x: number;
  y: number;
  shape: ChainShape;
  colour: ChainColour;
}

export interface ChainRuleItem {
  shape: ChainShape;
  colour: ChainColour;
}

export type ChainBreak = "wrong" | "momentum" | "timer" | "complete";

export interface ChainPuzzleData {
  type: "chain";
  /** Versioned rules; unversioned stored boards retain their original rules. */
  rulesVersion?: number;
  /** CHAIN_TIME_REV: the finish bonus is capped by the replayed last tap; absent = the claimed time. */
  chainTimeRev?: number;
  /** 1 uses the phase clock for input and the server's inclusive momentum deadline. */
  chainClockRev?: number;
  /**
   * The Speed overhaul's levels (15 Nov 2026): the level's chain length, windows (`upTo` 1-based links) and reversed
   * runs (1-based, inclusive), on its own clock (`timeLimitMs`); the cycles stored on the boards carry its cycle length.
   * Absent: today's 40 links, windows and the one reversed board (every round dealt before the levels, and Normal).
   */
  chainLevel?: {
    links: number;
    bands: { upTo: number; ms: number }[];
    reverse: [number, number][];
    /** D3's levels (22 Nov 2026): links per board, a new board every cycle (chain.ts chainBlockOf); absent = 5. */
    block?: number;
    /** D3's levels: the finish's full-speed time, s (standard/attention.ts chainFullByS); absent = the stamp's. */
    fullByS?: number;
    /** D3's levels: wrong taps forgiven (chain.ts chainSpareOf; Easy's spare link); absent = none. */
    spare?: number;
  };
  timeLimitMs?: number;
  /** CHAIN_CYCLE_REV: five-symbol cycles and the reversed board from link 20; absent = three-symbol cycles. */
  chainCycleRev?: number;
  /** Depth to 200 (25 Oct 2026, depth/chain.ts CHAIN_DEPTH_REV): milestones at 10 / 20 / 30 links and the stretched finish, up to 200; absent = 150. */
  chainDepthRev?: number;
  /** The repeating three-item rule: shape and colour must both match. */
  cycle: ChainRuleItem[];
  /** Seeded rule per five-link board; absent on legacy single-cycle puzzles. */
  cycles?: ChainRuleItem[][];
  /** Seed used to generate every rule, face and position in this round. */
  seed?: number;
  /** One board of 20 nodes per block of five links, shown in order. */
  boards: ChainNode[][];
}

/* ============================== Nonogram ================================ */

export const NONO_TIME_MS = 120_000;
export const NONO_SIZE = 7;
/** Filled-cell count band for a generated picture. */
export const NONO_MIN_FILLED = 18;
export const NONO_MAX_FILLED = 30;
/** Partial credit share and the cost of a wrongly filled cell. */
export const NONO_PARTIAL_POINTS = 110;
export const NONO_WRONG_PENALTY = 5;

/** A cell the player has filled (1), pencilled as empty (2), or left blank (0). */
export type NonoMark = 0 | 1 | 2;

export interface NonoPuzzleData {
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  type: "nonogram";
  /** Accept input until the displayed deadline. Absent on historical rounds. */
  nonogramDeadlineRev?: 1;
  /** Run lengths, in order, for each row then each column. */
  rows: number[][];
  cols: number[][];
  /** Server-side only: the one picture these clues describe. */
  pattern?: boolean[];
  /** A level's own clock (the Logic overhaul's levels). Absent = the definition's 120 s. */
  timeLimitMs?: number;
  /** Easy: a row or column whose filled squares match its numbers locks (display and input only). */
  lockLines?: boolean;
  /** 1: drawn pictures and the 30 + 20 score (logicDec22/mosaicRules.ts, 22 Dec 2026). */
  mosaicRev?: number;
  /** mosaicRev 1: speed is full by this many seconds. */
  fullByS?: number;
  /** mosaicRev 1, server-side only until the reveal: what the picture shows. */
  picture?: string;
}

/* ============================== Pair Match ============================== */

export const PAIR_TIME_MS = 90_000;
export const PAIR_PAIRS = 15;
export const PAIR_CARDS = PAIR_PAIRS * 2;
export const PAIR_FLIP_BACK_MS = 600;
export const PAIR_FLIP_MS = 150;
/** Clearing the board in this many pair-flips or fewer earns the bonus. */
export const PAIR_CLEAN_FLIPS = 18;
export const PAIR_CLEAN_BONUS = 20;
export const PAIR_PARTIAL_POINTS = 60;
/** Unfinished Pair Match: points per pair found. */
export const PAIR_PAIR_POINTS = 8;

/** The four card shapes. */
export const PAIR_SHAPES = ["circle", "square", "triangle", "star"] as const;
/** Matchmaker pairRev 4 (attentionOverhaul.ts) adds the hexagon and the diamond; older boards never hold them. */
export const PAIR_SHAPES_CLEAR = ["circle", "square", "triangle", "star", "hexagon", "diamond"] as const;

/** Matchmaker pairRev 6 (attentionPlay/matchmaker.ts) adds four more card pictures; older boards never hold them. */
export const PAIR_SHAPES_PLAY = [...PAIR_SHAPES_CLEAR, "heart", "moon", "drop", "cross"] as const;

export type PairShape = (typeof PAIR_SHAPES_PLAY)[number];

export interface PairCard {
  shape: PairShape;
  colour: StroopColour;
}

export interface PairPuzzleData {
  type: "pairmatch";
  /** The shuffled board — identical on every phone in the room. */
  cards: PairCard[];
  /** Depth to 200 (25 Oct 2026, depth/matchmaker.ts PAIR_DEPTH_REV): the match streak and the gold pair, up to 200; absent = 150. */
  pairRev?: number;
  /** pairRev 1: the gold pair's face (one of the fifteen), dealt on the server. */
  gold?: PairCard;
  /** pairRev 6 (attentionPlay/matchmaker.ts): the numbers this round is played and graded on. */
  play?: import("./attentionPlay/matchmaker").PairPlayRules;
  /** A level's own clock (attentionLevels.data.ts); absent at Normal (the game's 90 s). */
  timeLimitMs?: number;
}

/* ============================= Colour Flood ============================= */

export const FLOOD_TIME_MS = 60_000;
export const FLOOD_SIZE = 14;
export const FLOOD_CELLS = FLOOD_SIZE * FLOOD_SIZE;
export const FLOOD_COLOURS = 5;
export const FLOOD_MIN_PAR = 10;
export const FLOOD_MAX_PAR = 15;
export const FLOOD_SEARCH_CAP = 2_000_000;
export const FLOOD_PAR_BONUS = 20;
export const FLOOD_PARTIAL_POINTS = 110;

export interface FloodPuzzleData {
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  type: "flood";
  /** Accept input until the displayed deadline. Absent on historical rounds. */
  floodDeadlineRev?: 1;
  /** Row-major colour indices, 0 … FLOOD_COLOURS - 1. */
  grid: number[];
  /** The exact minimum number of taps — shown to the player. */
  par: number;
  /** Server-side only: one route that floods the board in par moves. */
  solution?: number[];
  /** Move limit revision (moveLimits.ts, 13 Oct 2026): 1 = at most `moveLimit` taps count. Absent = no limit. */
  floodRev?: number;
  /** Taps allowed (floodRev 1). */
  moveLimit?: number;
  /** A level's board (the Logic overhaul's levels): its width (rows = grid ÷ cols), its colours and its clock. Absent =
   *  today's 14 × 14 in five colours, 60 s. Expert's blocked squares are FLOOD_BLOCKED in the grid. */
  cols?: number;
  /** A level's move allowance over par (floodSpareMoves; absent = par + 6, or par + 10 on depthRev 3). */
  moveSpare?: number;
  colours?: number;
  timeLimitMs?: number;
  /** floodRev 4 (agreed/flood.ts): two fronts, whether the other front's colour is locked, and Expert's matching join. */
  fronts?: { lock: boolean; match: boolean };
  /** floodRev 4: full speed by this many seconds. */
  levelFullByS?: number;
  /** The redesign's 10-wide boards (floodWide.ts, 14 Dec 2026): 1 = a 10-wide board from the wide bank. Absent = today's. */
  floodWideRev?: number;
}

/* ============================= Sliding Tiles ============================= */

export const TILES_TIME_MS = 60_000;
export const TILES_SIZE = 3;
export const TILES_COUNT = TILES_SIZE * TILES_SIZE - 1;
export const TILES_MIN_MOVES = 10;
export const TILES_MAX_MOVES = 16;
export const TILES_MIN_BONUS = 20;
export const TILES_PARTIAL_POINTS = 60;
export const TILES_SLIDE_MS = 120;
export const TILES_ATTEMPTS = 600;

/**
 * tilesRev 1 (14 Oct 2026): the 3×3 grid plus one extra cell beside it, on a
 * random side, so one row or column has four cells. Ten cells, tiles 1–9.
 */
export const TILES_EXTRA_MIN_MOVES = 18;
export const TILES_EXTRA_MAX_MOVES = 24;

export interface TilesExtra {
  side: "top" | "bottom" | "left" | "right";
  /** Which column (top / bottom) or row (left / right) of the grid it sits beside, 0–2. */
  index: number;
}

export interface TilesPuzzleData {
  type: "tiles";
  /**
   * One value per cell: 1 … 8 (stored rounds) or 1 … 9 (tilesRev 1) for the
   * tiles and 0 for the gap. Cells 0–8 are the 3×3 grid row-major; cell 9 is
   * the extra cell on tilesRev 1.
   */
  frame: number[];
  /**
   * 1 = the extra-cell board (tiles.ts); absent on stored 3×3 rounds. 3 (25 Oct 2026, the remodel,
   * jumbled.ts) = the 5×5 colour gradient with row and column slides; `frame` is then 25 tiles. 4 (27 Oct 2026,
   * Gradient, Joe's phone notes) = the 5×5 board with swaps, locked tiles and the round's own `palette`.
   */
  tilesRev?: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /** tilesRev 7 (partial-credit fixes, 7 Nov 2026): the most swaps that count (shown during play; jumbled.ts gradientSwapLimit). */
  swapLimit?: number;
  /** tilesRev 4: the solved board's colours, cell by cell (the round's colour scheme, gradientPalette.ts). */
  palette?: string[];
  /** tilesRev 3: par moves, shown on the phone (the proved minimum + JUMBLED_PAR_SLACK). */
  par?: number;
  /** tilesRev 2: the round's own clock (90 s); absent = TILES_TIME_MS. */
  timeLimitMs?: number;
  /** tilesRev 1: where the extra cell sits. */
  extra?: TilesExtra;
  /** Server-side only: the exact minimum number of slides. */
  minMoves?: number;
  /** Server-side only: one minimum-length slide order (tile values); tilesRev 4, swaps as a × 100 + b. */
  solution?: number[];
}

/* ============================ Rotating Rings ============================ */

export const RINGS_TIME_MS = 60_000;
export const RINGS_COUNT = 5;
export const RINGS_SEGMENTS = 8;
export const RINGS_COLOURS = 4;
export const RINGS_MIN_SCRAMBLE = 8;
export const RINGS_MAX_SCRAMBLE = 14;
export const RINGS_MIN_TURNS = 7;
export const RINGS_MAX_TURNS = 12;
export const RINGS_MIN_BONUS = 20;
export const RINGS_PARTIAL_POINTS = 60;
/** Unfinished Rotating Rings: points per aligned spoke. */
export const RINGS_SPOKE_POINTS = 12;
export const RINGS_TURN_MS = 150;
export const RINGS_ATTEMPTS = 600;

export interface RingsPuzzleData {
  type: "rings";
  /** Index into the shared link-pattern bank (shown as the legend). */
  pattern: number;
  /** Colour index per segment, per ring, as the round starts. */
  segments: number[][];
  /** Depth batch 4: 1 = par turns and two-rule link patterns only, scored to 200; absent = the old rules. */
  ringsRev?: number;
  /** ringsRev 1: the par (the exact minimum), public so the phone can show "Turns n · Par p". */
  par?: number;
  /** Server-side only: the exact minimum number of taps. */
  minMoves?: number;
  /** Server-side only: one minimum-length turn order. */
  solution?: number[];
  /**
   * ringsRev 5 (the gear train, comebacks build 2, 18 Dec 2026; ringsGear.ts): each ring's dealt position (0 = its jewel
   * on its mark). The train is the deal's `level`'s; `pattern` and `segments` are unused (0 and []).
   */
  start?: number[];
  /** ringsRev 7 (26 Dec 2026): which of the level's trains the round has (ringsGear.ts GEAR_TRAINS_ALL). */
  train?: number;
}

/* ================================= Hover ================================ */

/** The run is a fixed 60 seconds; the round clock adds three seconds of slack (hoverRev 1 to 14). */
export const HOVER_TIME_MS = 63_000;
/** hoverRev 16's to 18's race: three lights, 90 s, and the three seconds of slack; stored on each round (`timeLimitMs`). */
export const HOVER_RACE_TIME_MS = 96_000;
/** How long the crash sits on screen before the run is submitted. */
export const HOVER_CRASH_FREEZE_MS = 800;

export interface HoverPuzzleData {
  type: "hover";
  /** Drives every pillar of the run — identical for everyone in the room. */
  seed: number;
  /** Course revision (2 = gold stars, two-gap and moving barriers; 3 = score bands; 4 = about 10% lower, Tuning C; 5 = taller world; 6 = scoring targets; 7 = score bands; 9 = the 200 expansion: tight gates, centre lines, star chains, shields; 16 = the flight race, src/lib/arcade/hoverRace.ts; 17 = the skimming race, src/lib/arcade/hoverSkim.ts); absent = original course. */
  hoverRev?: number;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
  /** hoverRev 16 to 18: the race's own clock (HOVER_RACE_TIME_MS). */
  timeLimitMs?: number;
  /** hoverRev 17 and 18: this course's proved best run (whole seconds), which the time is scored against. */
  raceBest?: number;
}

/* ============================ Swerve / Skyline =========================== */

/** Both arcade runs are a fixed 60 seconds; the round clock adds three seconds. */
export const SWERVE_TIME_MS = 63_000;
/** Swerve's race (swerveRev 6, 31 Dec 2026): the 90 second clock and three of slack. */
export const SWERVE_RACE_TIME_MS = 93_000;
export const SKYLINE_TIME_MS = 63_000;
/** How long a crash or a miss sits on screen before the run is submitted. */
export const ARCADE_CRASH_FREEZE_MS = 800;

export interface SwervePuzzleData {
  type: "swerve";
  /** Drives every row of the course — identical for everyone in the room. */
  seed: number;
  /** 2 = the comeback (18 Dec 2026): the deep-space rock field (src/lib/arcade/swerve2.ts); 3 = its busy field (19 Dec 2026); 4 = the Lance's own input, orange rocks and the final storm (22 Dec 2026); 5 = the gun fires by itself, the Lance pays by the cut (26 Dec 2026); 6 = the space race (31 Dec 2026, src/lib/arcade/swerveRace.ts); 7 = the race made readable and tuned again (2 Jan 2027); absent = the five-lane runner. */
  swerveRev?: number;
  /** swerveRev 6 and on: the course's proved best run (ticks), which the time points are measured against. */
  best?: number;
  /** swerveRev 6 and on: the race's own clock (SWERVE_RACE_TIME_MS). */
  timeLimitMs?: number;
  /** The level the comeback's field was dealt at (absent = Normal). */
  level?: "easy" | "hard" | "expert";
}

export interface SkylinePuzzleData {
  type: "skyline";
  /** Decides which side the first block slides in from. */
  seed: number;
  /** Rules revision (2 = wind gusts from block 20 and the perfect-streak bonus; 15 = the planned pairs of floors, 22 Dec 2026; 16 = the thrown floor, 1 Jan 2027); absent = original rules. */
  skylineRev?: number;
}

/* =========================== Bin Toss / Bullseye ========================= */

/** Both runs are capped at 60 seconds; the round clock adds three of slack. */
export const BINTOSS_TIME_MS = 63_000;
export const BULLSEYE_TIME_MS = 48_000;

export interface BinTossPuzzleData {
  type: "bintoss";
  /** Drives the wind on all ten throws — identical for everyone in the room. */
  seed: number;
  /**
   * 2 = smaller bucket (85 % opening); 3 = that bucket plus bonus hoops, spinners and wind scaled to it. Absent on rounds
   * stored before rev 2. 10 = Swish's comeback (18 Dec 2026): trick shots off items, called shots and levels.
   */
  binRev?: number;
  /** binRev 10 off Normal: the deal's level (the deal stamps it; the sim's set-ups read it). */
  level?: "easy" | "hard" | "expert";
  /** binRev 11 and 12: the calls each throw offers (sw11Candidates' bits), every one proved possible when the seed was dealt. */
  swCalls?: number[];
}

export interface BullseyePuzzleData {
  type: "bullseye";
  /** Drives the wind on all ten arrows — identical for everyone in the room. */
  seed: number;
  /** Persisted with the round so every player and the server use the same winds. */
  winds: number[];
  /** 2 = inner bull and drifting balloons; 3 = rev 2 on the score bands; 4 = value balloons across the board (Tuning B). Absent on rounds stored before rev 2. 10 = the comeback (archery, 18 Dec 2026): `winds` is empty and the sim deals its own from the seed and level. */
  bullRev?: number;
  /** bullRev 10: the level the round was dealt at (absent on Normal and on every older round). */
  level?: "easy" | "hard" | "expert";
  /** bullRev 10: the round's own clock (60 s of arrows and the slack; older rounds keep the definition's 45 s). */
  timeLimitMs?: number;
}

/* ================================ Matchup ================================ */

/** A fixed 60-second run (matchupRev 10: 90 s, on its definition's clock); the round clock adds three seconds of slack. */
export const MATCHUP_TIME_MS = 63_000;

export interface MatchupPuzzleData {
  type: "matchup";
  /** Draws the board and each column's refill queue — identical for everyone. */
  seed: number;
  /** Rule revision (2 = Jackpot gem, constant play, own par; 3 = original fall speed; 4 = score bands; 5 = wait for gems to fall, par 2,500, Tuning C; 9 = the taller board with goals, ice and treasure; 10 = 9 over 90 s, swaps into and out of ice that make a line, ice laid once; 16 = planned refills; 17 = 16 with levels that step up); absent = original rules. */
  matchupRev?: number;
}

/* ================= Snake / Cross / Dual / Ricochet ======================= */

/** Each run is a fixed 60 seconds; the round clock adds three of slack. */
export const SNAKE_TIME_MS = 63_000;
export const CROSS_TIME_MS = 63_000;
export const DUAL_TIME_MS = 63_000;
export const RICO_TIME_MS = 63_000;

export interface SnakePuzzleData {
  type: "snake";
  /** Draws the whole star queue (and rock schedule) — identical for everyone in the room. */
  seed: number;
  /** Rule revision (2 = asteroids; 3 = shower; 4 = score bands; 5 = taller grid, Tuning E; 6 = more rocks, Tuning F; 18 = the bright tail and its loops, 22 Dec 2026; 19 = the rush, 31 Dec 2026); absent = original rules. */
  snakeRev?: number;
}

export interface CrossPuzzleData {
  type: "cross";
  /** Draws every crossing's traffic — identical for everyone in the room. */
  seed: number;
  /** Course revision (2 = fair early gaps, cyclists, roadworks); absent = original traffic. */
  crossRev?: number;
  /** crossRev 18: the cargo run's own 90 s clock, crossRev 19 and 20: its 75 s (3 s of grace added); absent = the type's 63 s. */
  timeLimitMs?: number;
}

export interface DualPuzzleData {
  type: "dual";
  /** Draws both obstacle schedules — identical for everyone in the room. */
  seed: number;
}

export interface RicoPuzzleData {
  type: "ricochet";
  /** Lays out the whole shaft of spikes (or, on ricoRev 2, the whole tower) — identical for everyone. */
  seed: number;
  /** Rules revision (2 = the ninja wall-climb on the arcade standard, 1 Nov 2026; ricochetNinja.ts; 9 = the race to the summit, 22 Dec 2026; moonRace.ts; 11 = the double jump that flips, 30 Dec 2026; 12 = the 90 second climb at the signed sizes, 2 Jan 2027); absent = the original ball-and-spikes shaft. */
  ricoRev?: number;
  /** ricoRev 12: the round's own clock; absent, 63 s. */
  timeLimitMs?: number;
}
/** ricoRev 12's: the 90 s climb + 3 s. */
export const MOON_TALL_TIME_MS = 93_000;

/* =================== Breaker / Rally / Steady ============================ */

/** Each run is a fixed 60 seconds; the round clock adds three of slack. */
export const BREAKER_TIME_MS = 93_000;
export const RALLY_TIME_MS = 63_000;
export const STEADY_TIME_MS = 63_000;

export interface BreakerPuzzleData {
  type: "breaker";
  /** Draws the wall and which bricks are solid — identical for everyone. */
  seed: number;
  /** Rules revision (2 = sliding rows, one ×2, weaker laser and ×3, Fireball; 3 = rev 2 on the score bands; 4 = 3.5 s Fireball, Tuning B; 5 = 2.5 s Fireball, Tuning F; 6 = the taller 390 × 730 court; 16 = charged returns, 22 Dec 2026; 17 = the charge paid and the last launch, 26 Dec 2026); absent = original rules. */
  brkRev?: number;
}

/* ================================ Pinball ================================ */

/** pinRev 1–4's fixed 60-second, three-ball run; the round clock adds three of slack (63 s). pinRev 5 runs 90 s on a 93 s clock (src/puzzles/pinball.tsx). */
export const PINBALL_TIME_MS = 63_000;

/** pinRev 14 (2 Jan 2027): a 115 s run and the same slack. */
export const PINBALL14_TIME_MS = 118_000;

export interface PinballPuzzleData {
  type: "pinball";
  /** Stored like every arcade seed; the table itself is fixed, so it plays the same for everyone whatever the seed. */
  seed: number;
  /** Rules revision (1 = the first table, scored on the Oct 2026 band shape; 4 the taller table; 5 it for 90 s; 14 its own levels and points for 115 s). */
  pinRev?: number;
  /** pinRev 14 on: the round clock (PINBALL14_TIME_MS). Older rounds: the game's own 93 s. */
  timeLimitMs?: number;
}

/* ====================== Cards & Board (30 Oct 2026) ====================== */

/** Minesweeper: a 90 s run on a 93 s clock (the round clock adds three seconds of slack). */
export const MINESWEEPER_TIME_MS = 93_000;

export interface MinesweeperPuzzleData {
  type: "minesweeper";
  /** Deals the board (mines and the opening) in the sim, identical for everyone; solvable by logic alone. */
  seed: number;
  /** Rules revision (1 = the first board, on the arcade scoring standard; 2 = 20 mines, today's Hard; 3 = Normal's 16
   *  mines; 4 = Easy's 8 × 12; 5 = Expert's 12 × 18 on 120 s). */
  minesRev?: number;
  /** 1 holds the final answer equally for both motion preferences. */
  minesHoldRev?: 1;
  /** Expert's own clock (the run plus 3 s); every other revision runs on the definition's. */
  timeLimitMs?: number;
}

/** Mahjong Solitaire: a 120 s run on a 123 s clock. */
export const MAHJONG_TIME_MS = 123_000;
/** mahjongRev 7's 75 s run on every level's deal (26 Dec 2026), plus three of slack; older rounds keep their own. */
export const MAHJONG_TWO_TIME_MS = 78_000;
/** mahjongRev 8's 90 s run on Normal (2 Jan 2027), plus three of slack; every deal carries its own. */
export const MAHJONG_CLOCKS_TIME_MS = 93_000;

export interface MahjongPuzzleData {
  type: "mahjong";
  /** Deals the faces (built backwards, so the board clears) in the sim, identical for everyone. */
  seed: number;
  /** Rules revision (1 = the first stack, on the arcade scoring standard; 2 = the same with Undo and Reset; 7 = 24 pairs round two bridges; 8 = the same on a clock for each level). */
  mahjongRev?: number;
  /** The deal's own clock (mahjongRev 6 to 8, and older Expert deals); every other revision runs on the definition's. */
  timeLimitMs?: number;
}

/* =========================== Sports (Oct 2026) =========================== */

/** homerunRev 5's 117-second innings plus three of slack (15 Nov 2026); older 60-second runs still end at their own 60 s. */
export const HOMERUN_TIME_MS = 120_000;
/** homerunRev 10's three 25-second innings (an 80-second run), plus three of slack: stamped on the deal (26 Dec 2026). */
export const HOMERUN10_TIME_MS = 83_000;
/** Top Bins' 90-second, ten-kick run (freekickRev 3 and 4; rev 1 and 2 runs end at 75 s), plus three of slack. */
export const FREEKICK_TIME_MS = 93_000;
/**
 * Apex's 90-second, two-lap race, plus three of slack; since 31 Oct 2026 (racingRev 2) also its 5.5-second start
 * lights before the race clock starts (99 s; racingRev 1 runs still end at their own 90 s, as Tempo's and Gemstone's).
 */
export const RACING_TIME_MS = 99_000;

export interface HomerunPuzzleData {
  type: "homerun";
  /** A proved seed (homerunDeal.server.ts): the whole pitch sequence and the signs come from it, identical for everyone. */
  seed: number;
  /** Rules revision (1 = the first run, on the arcade scoring standard). */
  homerunRev?: number;
  /**
   * The difficulty level it was dealt at (15 Nov 2026, homerunRev 5): absent for Normal (the rated level and every round
   * before levels), else "easy" | "hard" | "expert" (the difficulty framework's stored form).
   */
  level?: string;
  /** The dealt clock (homerunRev 10, 26 Dec 2026); absent before it, when the game's own applies. */
  timeLimitMs?: number;
}

export interface FreekickPuzzleData {
  type: "freekick";
  /** A proved seed (freekickDeal.server.ts): every kick's spot, wall, keeper, wind and the targets. */
  seed: number;
  /** Rules revision (1 = the first run, on the arcade scoring standard; 9 since 22 Dec 2026, the agreed gameplay). */
  freekickRev?: number;
  /**
   * The difficulty level it was dealt at (15 Nov 2026, freekickRev 5): absent for Normal (the rated level and every round
   * before levels), else "easy" | "hard" | "expert" (the difficulty framework's stored form).
   */
  level?: string;
}

export interface RacingPuzzleData {
  type: "racing";
  /**
   * A difficulty level's play settings (racingRev 4 at Easy, Hard or Expert; absent at Normal): the gravel's keep, the
   * kerb and wall, tighter hairpins, the display aids and the level's par pace (src/lib/arcade/racing.ts
   * RacingLevelSettings). The sim and the server replay read this stored copy, never the registry.
   */
  racingLevel?: { keep: number; road: number; kerb: number; wall: number; tight: number; tightBy?: number[]; aids: number; pace?: number[]; spread?: number; cleanFull?: number; time?: number[]; mouth?: number };
  /** A proved seed (racingDealV3.server.ts; racingDealV2.server.ts on rev 2, racingDeal.server.ts on rev 1): the track, identical for everyone. */
  seed: number;
  /**
   * Rules revision (1 = the first race, on the arcade scoring standard; 2 = the F1 lights start and the softer joystick;
   * 3 = the softer gravel, corner speed signs and the pace score; 4 and 5 = the three circuits; 6 = push-to-pass, the
   * lanes and the finish-time score).
   */
  racingRev?: number;
}

/* ============================ Cards & Board ============================= */

/** FreeCell: a 120-second run; the round clock adds three of slack. */
export const FREECELL_TIME_MS = 123_000;
/** Summit (tripeaks): a 60-second run. */
export const TRIPEAKS_TIME_MS = 63_000;
/** Full House (pokersquares): a 60-second run. */
export const POKERSQUARES_TIME_MS = 63_000;
/** Five Hands: a 60-second run. */
export const FIVEHANDS_TIME_MS = 63_000;
/** Five Hands' draft (fiveHandsRev 5, 22 Dec 2026): Normal's 90 s run with its slack. */
export const FIVEHANDS_DRAFT_TIME_MS = 93_000;
/** Pyramid: a 90-second run. */
export const PYRAMID_TIME_MS = 93_000;
/** Golf Solitaire: a 75-second run. */
export const GOLFSOL_TIME_MS = 78_000;
/** Muggins: a 90-second run. */
export const MUGGINS_TIME_MS = 93_000;
/**
 * Blockzone (blockfall): a 90-second run on blockfallRev 2 (it ends early on a top-out), plus three of slack; older
 * blockfallRev 1 rounds end at 60 s (Gemstone's precedent: the definition's clock is the live stamp's).
 */
export const BLOCKFALL_TIME_MS = 93_000;
/** Past Lives' and Return to Sender's round clocks: the 75 s run + 3 s (pastRev 1 and senderRev 1). */
export const PASTLIVES_TIME_MS = 78_000;
export const SENDER_TIME_MS = 78_000;
/** The Storm's round clock: the 90 s run + 3 s (stormRev 1). */
export const STORM_TIME_MS = 93_000;
/** Charge & Bank's round clock: the 60 s run + 3 s (bankRev 1). */
export const CHARGEBANK_TIME_MS = 63_000;
/** Circuit Duel's round clock: the 75 s run + 3 s (circuitRev 1). */
export const CIRCUIT_TIME_MS = 78_000;
/** The Divide's round clock: divideRev 3's 75 s run + 3 s (1 Jan 2027). divideRev 1 and 2 rounds end themselves at 60 s
 * (Blockfall's precedent: the definition's clock is the live stamp's). */
export const DIVIDE_TIME_MS = 78_000;
/** Ringer (Alley Roll): nine balls or 60 seconds, plus three of slack. */
export const ALLEYROLL_TIME_MS = 63_000;

/** The Reactor: a 60-second run, plus three of slack. */
export const REACTOR_TIME_MS = 63_000;

export interface ReactorPuzzleData {
  type: "reactor";
  /** The run's seed: the deal (drift, alarms, the grid's demand, the backup's trips) comes from it with the level. */
  seed: number;
  /** Rules revision (1 = the first rules, born on the arcade scoring standard; 2 = Peak Demand, 22 Dec 2026). */
  reactorRev?: number;
  /** The level it was dealt at (none: Normal). */
  level?: "easy" | "hard" | "expert";
}

export interface BlockfallPuzzleData {
  type: "blockfall";
  /** A proved seed (blockfallDeal.server.ts): the piece order (shuffled bags of seven) comes from it, identical for everyone. */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard). */
  blockfallRev?: number;
}

export interface AlleyRollPuzzleData {
  type: "alleyroll";
  /** The run's seed (the lane is the same for every seed; from alleyRollRev 2 it sets the gold cup's path). */
  seed: number;
  /**
   * Rules revision (1 = the first rules, on the arcade scoring standard; 2 = Ringer: the cup stack and the gold cup;
   * 3 = Ringer's comeback, 18 Dec 2026: spin, speed lanes, the turning ring of cups with a called cup, banks and levels;
   * 4 = 22 Dec 2026: the values a fifth of the size, summed to 200 with nothing on top; no dead panels).
   */
  alleyRollRev?: number;
  /** alleyRollRev 3 and on, off Normal: the deal's level (the deal stamps it; the sim's layout reads it). */
  level?: "easy" | "hard" | "expert";
}

/** Past Lives (27 Dec 2026; docs/arcade-standard/pastlives.md): a seed from the level's proved deal (pastlivesDeal.server.ts). */
export interface PastLivesPuzzleData {
  type: "pastlives";
  seed: number;
  /** The rules it was dealt on (2 since 30 Dec 2026: rounded corners, a brush is a near miss). */
  pastRev: 1 | 2 | 3;
  /** Absent on Normal. */
  level?: Level;
}

/** Return to Sender (27 Dec 2026; docs/arcade-standard/sender.md): a seed from the level's proved deal (senderDeal.server.ts). */
export interface SenderPuzzleData {
  type: "sender";
  seed: number;
  /** The rules it was dealt on (2 from 30 Dec 2026: the send-off, the second hold, the double return; 3 since 1 Jan 2027: one at a time). */
  senderRev: 1 | 2 | 3;
  /** Absent on Normal. */
  level?: Level;
}

/** The Storm (Joulz, Dec 2026; docs/arcade-standard/storm.md): a seed from the level's proved deal (stormDeal.server.ts). */
export interface StormPuzzleData {
  type: "storm";
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard; 2, 22 Dec 2026 = survival 140, no close-call points;
   * 3, 26 Dec 2026 = three storms of 30 s with a shared return, gold in the strikes' way). */
  stormRev: 1 | 2 | 3 | 4;
  /** Absent = Normal. */
  level?: Level;
}
/** Charge & Bank (Joulz, Dec 2026; docs/arcade-standard/chargebank.md): a seed from the level's proved deal. */
export interface ChargebankPuzzleData {
  type: "chargebank";
  seed: number;
  /** Rules revision (1 = the first rules; 2, 22 Dec 2026 = timed pulses, true and false warnings, one scoring measure;
   * 3, 30 Dec 2026 = a steady beat, a late-friendly window, Charge open straight after a bank; 4, 1 Jan 2027 = a beat that
   * follows your thumb and quickens with the multiplier, and the catch). */
  bankRev: 1 | 2 | 3 | 4;
  /** Absent at Normal (every Normal deal carries no level). */
  level?: Level;
}
/** Circuit Duel (Joulz, Dec 2026; docs/arcade-standard/circuit.md): a seed from the level's proved deal. */
export interface CircuitPuzzleData {
  type: "circuit";
  seed: number;
  /** 1: the first rounds; 2 (22 Dec 2026): no points for Overdrive, Fresh wire 150; 3 (1 Jan 2027): gold terminals, dead squares and the split. */
  circuitRev: 1 | 2 | 3;
  /** Absent: Normal. */
  level?: Level;
}
/** Puck Rush: a 60-second run (it ends early on the level's goal target), plus three of slack. */
export const PUCKRUSH_TIME_MS = 63_000;

export interface PuckRushPuzzleData {
  type: "puckrush";
  /** The run's seed: every serve's spot, the keeper's pace and lag, the bar's period (each serve proved winnable). */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard: Goals 120, Read beaten 40, Speed 25, Accuracy 15; 2 = the agreed trial; 3 = the stick; 4 = the signed sizes, a gliding keeper and a run in quarters). */
  puckRev?: number;
  /** The level it was dealt at (none: Normal); the sim plays this level's table (src/lib/arcade/puckrush.ts PR_LEVELS). */
  level?: "easy" | "hard" | "expert";
}
/** Vertigo: a race of about 30 s (at most 45; it ends at the gate, on vertigoRev 1 also over the edge), plus three of slack. */
export const VERTIGO_TIME_MS = 48_000;
/** The rolling race (vertigoRev 4, 31 Dec 2026): 90 s, plus three of slack; carried by each of its puzzles. */
export const VERTIGO4_TIME_MS = 93_000;

export interface VertigoPuzzleData {
  type: "vertigo";
  /** The run's seed: the course's pieces, turns, weak tiles, platform timing, strips and gems (each course proved). */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard: Course 120, Gems 40, Pace 40; 2 = the race, 22 Dec 2026: split routes, a fall costs two seconds, Course 150, Speed 50; 3 = the race steered by dragging anywhere on the play area, 23 Dec 2026;
   * 4 = the rolling race, 31 Dec 2026: push, hop and spin, three heights, the underside; the seed also carries the course's target time). */
  vertigoRev?: number;
  /** vertigoRev 4 on: its own clock. Absent: VERTIGO_TIME_MS. */
  timeLimitMs?: number;
  /** The level it was dealt at (none: Normal); the sim plays this level's course (src/lib/arcade/vertigo.ts VG_LEVELS). */
  level?: "easy" | "hard" | "expert";
}

/** One Bolt's round clock: the 75 s run + 3 s (every boltRev). */
export const ONEBOLT_TIME_MS = 78_000;
/** One Bolt (27 Dec 2026; docs/arcade-standard/onebolt.md): a seed from the level's proved deal (oneboltDeal.server.ts). */
export interface OneboltPuzzleData {
  type: "onebolt";
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard). */
  /** 1; 2 (30 Dec 2026) is the drawn line; 3 (2 Jan 2027) has more halls a round. */
  boltRev: 1 | 2 | 3;
  /** Absent = Normal. */
  level?: Level;
}

/** All-Rounder's round clock: the meeting's 90 s at the slowest + 3 s (rounderRev 1). */
export const ALLROUNDER_TIME_MS = 93_000;
/** All-Rounder (2 Jan 2027; docs/arcade-standard/allrounder.md): a seed from the level's proved deal (allrounderDeal.server.ts). */
export interface AllrounderPuzzleData {
  type: "allrounder";
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard). */
  rounderRev: 1;
  /** Absent = Normal. */
  level?: Level;
}

/** Hit Me's round clock: the 75 s run + 3 s (hitRev 1). */
export const HITME_TIME_MS = 78_000;
/** Hit Me (27 Dec 2026; docs/arcade-standard/hitme.md): a seed from the level's proved deal (hitmeDeal.server.ts). */
export interface HitmePuzzleData {
  type: "hitme";
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard; 2, 30 Dec 2026: flicks and taps wait their turn; 3, 2 Jan 2027: levels further
   * apart, more of the score on twenty-ones). */
  hitRev: 1 | 2 | 3;
  /** Absent = Normal. */
  level?: Level;
}

/** The Divide (Joulz, Dec 2026; docs/arcade-standard/divide.md): a seed from the level's proved deal (divideDeal.server.ts). */
export interface DividePuzzleData {
  type: "divide";
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard). */
  /** 1: any loop of 5 % or more joined the chain (stored rounds); 2 (22 Dec 2026): only a deep one does; 3 (1 Jan 2027): more
   * sparks, fire, cages and lightning (divide3.ts). */
  divideRev: 1 | 2 | 3;
  /** Absent = Normal. */
  level?: Level;
}

/** Outpost: a defence of up to 120 s (it ends when the last wave is done or the last heart goes), plus three of slack. */
export const OUTPOST_TIME_MS = 123_000;

export interface OutpostPuzzleData {
  type: "outpost";
  /** The run's seed: the waves' orbs, their order, spacing and paths (each deal proved at 200 by the oracle). */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard: Waves held 110, Outpost intact 40, Coins 25, Sent early 25; 2 = The Crossing: Enemies destroyed 120, Hearts kept 40, Early waves defended 40; 3 = the forked valleys: Base health 100, Enemies stopped 60, Coins left 20, Sent early 20). */
  outpostRev?: number;
  /** The level it was dealt at (none: Normal); the sim plays this level's map and waves (src/lib/arcade/outpost.ts OP_LEVEL_RULES; outpostRev 2: outpostCrossing.ts OP_X_LEVELS; outpostRev 3: outpostValleys.ts). */
  level?: "easy" | "hard" | "expert";
}

export interface FreecellPuzzleData {
  type: "freecell";
  /** The bank deal's index (src/lib/arcade/cards/freecellDeals.data.ts): the same deal and par for everyone. */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard; 2 = Undo and Reset, 31 Oct 2026). */
  freecellRev?: number;
}

export interface TripeaksPuzzleData {
  type: "tripeaks";
  /** The bank deal's index (src/lib/arcade/cards/tripeaksDeals.data.ts), every one proved clearable. */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard). */
  tripeaksRev?: number;
}

export interface PokerSquaresPuzzleData {
  type: "pokersquares";
  /** Builds the target grid and its dealing order in the sim: the same 25 cards in the same order for everyone. */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard; 2 = the core full at the elite median, 31 Oct 2026). */
  pokerSquaresRev?: number;
}

export interface FiveHandsPuzzleData {
  type: "fivehands";
  /** Shuffles the deck and proves its witness in the sim: the same 45 cards in the same order for everyone. */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard; 5 = the draft, 22 Dec 2026). */
  fiveHandsRev?: number;
  /** The round's clock (level deals, and every fiveHandsRev 5 deal). */
  timeLimitMs?: number;
}

export interface PyramidPuzzleData {
  type: "pyramid";
  /** Builds the deal and proves its witness line in the sim: the same 52 cards for everyone. */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard, 1 Nov 2026). */
  pyramidRev?: number;
}

export interface GolfSolPuzzleData {
  type: "golfsol";
  /** The bank deal's index (src/lib/arcade/cards/golfSolDeals.data.ts), every one proved clearable with five runs of five. */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard, 1 Nov 2026). */
  golfSolRev?: number;
}

export interface MugginsPuzzleData {
  type: "muggins";
  /** Shuffles the tiles and proves a witness line in the sim: the same start, hand and pile for everyone. */
  seed: number;
  /** Rules revision (1 = the first rules, on the arcade scoring standard, 1 Nov 2026). */
  mugginsRev?: number;
}

export interface RallyPuzzleData {
  type: "rally";
  /** Draws the opening angle and every bounce nudge — identical for everyone. */
  seed: number;
  /** 2 = far-wall targets and a bumper from 30 s; 3 = rev 2 on the score bands; 4 = pads keep to their own half (Tuning B); 5 = a second bumper from 45 s (Tuning F); 6 = the taller 390 × 730 court. Absent on rounds stored before rev 2. */
  rallyRev?: number;
}

export interface SteadyPuzzleData {
  type: "steady";
  /** Draws the whole winding track — identical for everyone. */
  seed: number;
}

/* =================== Slice / Bubble Pop / Beat ============================ */

/** Each run is a fixed 60 seconds; the round clock adds three of slack. */
export const SLICE_TIME_MS = 63_000;
export const BUBBLE_TIME_MS = 93_000;
export const BEAT_TIME_MS = 63_000;

/* ======================= Whack-a-Target / Tents ========================= */

/** A fixed 60-second run on the arcade engine; the clock adds three of slack. */
export const WHACK_TIME_MS = 63_000;
export const TENTS_TIME_MS = 90_000;

/** Ten Drop: a fixed 90-second run on the arcade engine, plus clock slack. */
export const TENDROP_TIME_MS = 93_000;
/** Clay Shoot: a fixed 60-second run on the arcade engine, plus clock slack. */
export const CLAYSHOOT_TIME_MS = 63_000;

export interface TenDropPuzzleData {
  type: "tendrop";
  /** Draws every target and tile queue — identical for everyone. */
  seed: number;
  /**
   * Score revision (1 = the Oct 2026 puzzle shape: 120 + speed, 110 for nine; 2 = mapped bands; 3 = raw; 4 = gold
   * tiles and a finish to 200, docs/depth/d2-number-tenfall.md). Absent = 13 per target.
   */
  tenRev?: number;
  /**
   * The Speed overhaul's levels (15 Nov 2026): the level's stages as dealt (tenDrop.ts `tdLevelStages`; stored whole, so
   * a later change to the level never changes a stored round). Absent: today's ten targets.
   */
  tenLevel?: { stages: TenDropLevelStage[] };
  /** tenRev 9 at Normal: the ten stages with the deal's proved par (a level's stand in `tenLevel`). Read by tenStagesOf. */
  tenStages?: TenDropLevelStage[];
}

/** One Tenfall stage as a level stores it (tenDrop.ts TenDropStage). */
export interface TenDropLevelStage {
  lo: number;
  hi: number;
  speed: number;
  gap: number;
  len: number;
  digitLo: number;
  digitHi: number;
  mul2: number;
  div2: number;
  div3: number;
  minus: number;
  minusLo: number;
  minusHi: number;
  needOp: boolean;
}

/** Letterfall: a fixed 90-second run on the arcade engine, plus clock slack. */
export const WORDFALL_TIME_MS = 93_000;

export interface WordfallPuzzleData {
  type: "wordfall";
  /** Draws the letter queue and drop columns — identical for everyone. */
  seed: number;
  /** Gameplay revision (1 = the original rules). */
  wordfallRev?: number;
  /** Speed-par stamp (set on every new puzzle by generatePuzzle). */
  speedPar?: number;
}

export interface ClayShootPuzzleData {
  /** The Speed overhaul's levels (15 Nov 2026): the level's clays (clayShoot.ts ClayLevel); absent = today's 25. */
  pullLevel?: { clays: number; singles: number; groups: number[]; golds: number; birds: number; speedPct: number; overlap: boolean; spare?: number; fly?: { offset: number; offsetSpan: number; cross: boolean; heightGap: number } };
  type: "clayshoot";
  /** Draws the whole launch schedule — identical for everyone. */
  seed: number;
  /** 2 = seeded white birds and bird-hit penalties; 3 = 10–12 birds; 4 = empty shots cost beyond 30; 5 = 14–16 birds; 6 = the taller 360 × 680 sky; 7 score bands; 8 quick shots; 9 depth to 200 (doubles and the hit streak); 14 the agreed gameplay (CLAY_AGREED: mixed launches, fixed windows). Absent = original clay-only run. */
  clayRev?: number;
}

export interface WhackPuzzleData {
  type: "whack";
  /** Draws the whole pop schedule — identical for everyone. */
  seed: number;
  /** Scoring targets (18 Oct 2026): 1 = the score lifted through WHACK_TARGET_LIFT; 2 score bands; 3 depth to 200 (the gold combo and diamonds); 8 the agreed gameplay (22 Dec 2026, WHACK_AGREED: hits 180 and quickness 20); absent = the original score. */
  whackRev?: number;
  /** The Speed overhaul's levels (15 Nov 2026): the level's schedule (whack.ts WhackLevel); absent = today's schedule. */
  bonkLevel?: { lifeStart: number; lifeEnd: number; maxUp: number; flips: [number, number]; hedgehogPct: number; gapPct?: number };
}

export interface TentsPuzzleData {
  /** A level's own clock (src/lib/duel/logicLevels.ts); absent = the game's clock (Normal). */
  timeLimitMs?: number;
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  /** Rows when taller than wide (the depth revision's bigger board, 25 Oct 2026); absent = `size` rows. */
  height?: number;
  type: "tents";
  size: number;
  trees: number[];
  rowCounts: number[];
  colCounts: number[];
  /** Rules revision (logicDec22/tentsRules.ts, 22 Dec 2026): 1 = every tent needs a way to a gate. Absent = the older rules. */
  tentsRev?: number;
  /** tentsRev 1: the gates, each on an edge square. */
  gates?: { cell: number; side: "n" | "e" | "s" | "w" }[];
  /** tentsRev 1, Expert: the edges between two squares a hedge closes to walking. */
  hedges?: [number, number][];
  /** tentsRev 1: speed is full by this many seconds. */
  fullByS?: number;
  /** The unique tent layout — private until the reveal. */
  solution?: number[];
}

export interface SlicePuzzleData {
  type: "slice";
  /** Draws the whole launch schedule, bombs included — identical for everyone. */
  seed: number;
  /** Rules revision (2 = mayonnaise bottle, chilli ends the combo; 3 = score bands; 4 = wider, longer blade, Tuning C; 5 = the 620 px slice, Tuning F; 6 = the taller 390 × 730 board); absent = original. */
  sliceRev?: number;
}

export interface BubblePuzzleData {
  type: "bubble";
  /** Draws the starting field and the whole bubble queue — identical for everyone. */
  seed: number;
  /** Rule revision (2 = Joker, Bomb and Torpedo bubbles in the queue; 3 = score bands; 4 = the directional Torpedo, Tuning F; 5 = the deeper 390 × 730 tank); absent = original rules. */
  bubbleRev?: number;
}

export interface BeatPuzzleData {
  type: "beat";
  /** Draws the whole chart — identical for everyone. */
  seed: number;
  /** 2 = swipe notes in the second half; 3 = score bands; 4 = about 10% higher (Tuning C); 5 = a tenth fewer notes (Tuning F); 6 = the taller 390 × 730 lanes. Absent on rounds stored before rev 2. */
  beatRev?: number;
}

/* ============================== Tile Grid =============================== */

export interface TileGridPuzzleData {
  type: "tilegrid";
  /** The twelve shuffled letter tiles — identical for everyone. */
  tray: string[];
  /** Server-side only until reveal: one reference grid, 49 cells, "" for empty. */
  solution?: string[];
  /** Word depth (25 Oct 2026): 1 = scored to 200 by the stretch curve (depth/tilegrid.server.ts). Absent on older rounds. */
  tileGridRev?: number;
  /** The level's own clock (the Word overhaul's levels, 15 Nov 2026); absent: the game's 100 s. */
  timeLimitMs?: number;
  /** Levels (D1, 21 Nov 2026, tileGridRev 5): the board's side (6, 8 or 9) and its tile count (10, 19 or 23); absent = 7 and 15. */
  size?: number;
  tiles?: number;
  /** Levels (D1, tileGridRev 5, Expert): words light and bad runs show only on Done; absent = live, as today. */
  lightsOnDone?: boolean;
  /** The Word gameplay build (tileGridRev 6): the required crossings, each with its letter on Hard (wordPlay/interlock.ts). */
  crossings?: { cell: number; letter?: string }[];
  /** tileGridRev 6: the speed points are full by this time on the round clock. */
  fullByMs?: number;
}

/* ============================== Word Slide ============================== */

export interface WordSlidePuzzleData {
  type: "wordslide";
  /** The scrambled 5×5 grid, row-major. */
  grid: string[];
  /** The number of scramble shifts — shown to the player as par. */
  par: number;
  /** Server-side only until reveal: the five intended words. */
  words?: string[];
  /** Par moves (25 Oct 2026, word depth d1): 1 = a finish within par adds the par bonus, up to 200. Absent on older rounds. */
  wordSlideRev?: number;
  /** The level's own clock (the Word overhaul's levels, 15 Nov 2026); absent: the game's 100 s. */
  timeLimitMs?: number;
  /** wordSlideRev 7 (D1, 21 Nov 2026, level deals only): the grid's side, 4–7; absent = 5 (Normal, every older round). */
  size?: number;
  /**
   * wordSlideRev 7 (D1, 21 Nov 2026, Expert deals only, Joe's looser Expert par): the slides that still earn the whole par
   * bonus and the slides at which it reaches 0 (sliderParLine); absent = the par and twice the par (Normal's rule).
   */
  parFullAt?: number;
  parZeroAt?: number;
  /** wordSlideRev 8 (wordPlay/slider.ts): locks for the round (absent: no limit), Expert's linked column pairs, and the finish time that still earns all the speed points. */
  padlocks?: number;
  links?: [number, number][];
  fullByMs?: number;
}

/* ================================ Balance =============================== */

export interface BalanceScale {
  /** Fixed grey weights: peg 0–3 are left 4…1, peg 4–7 are right 1…4 (10 notches: 0–4 left 5…1, 5–9 right 1…5). */
  fixed: { peg: number; w: number }[];
  /** Loose gold weights the player must place. */
  tray: number[];
  /** Notches, when not 8: balanceRev 2's fourth scale has 10 (5 a side). */
  pegs?: number;
}

/** balanceRev 6 (balanceShared.ts): the next `scales` of the puzzle's scales share this tray. */
export interface BalanceGroup {
  scales: number;
  tray: number[];
  /** Hangs the group allows. */
  limit: number;
  /** One weight has to stay on the tray (which one is the player's to find). */
  spare?: boolean;
}

export interface BalancePuzzleData {
  /** Shared buzzer owns expiry (no stage auto-submit 400 ms early). */
  numberClockRev?: number;
  type: "balance";
  /** Number depth to 200 (numberDepth.ts, 25 Oct 2026): 1 = scored to 200; absent on rounds dealt before. */
  depthRev?: number;
  scales: BalanceScale[];
  /** balanceRev 6: the shared trays, each over the next few of `scales` (whose own trays are empty). */
  groups?: BalanceGroup[];
  /** Server-side only until reveal: one balanced peg per tray weight, per scale (balanceRev 6: a spot code per weight, per group). */
  solutions?: number[][];
  /** Placement limit revision (moveLimits.ts, 13 Oct 2026): 1 = harder small scales, `placeLimits` hangs per scale, the hang counts recorded in the answer. 2 (14 Oct 2026) = as 1, plus a fourth 10-notch scale, 120 s and the rev-2 scale points (balance.ts). Absent = no limit. */
  balanceRev?: number;
  /** Hangs allowed per scale (balanceRev 1: 6 / 8 / 10; 2: 6 / 8 / 10 / 12; 3: 9 / 12 / 15 / 18). */
  placeLimits?: number[];
  /** balanceRev 2: the round clock (120,000 ms). Absent on stored rounds, which keep the registry's 90 s. */
  timeLimitMs?: number;
  /** balanceRev 5 at Expert (balanceLevels.ts): the balance readout under the beam is not shown. */
  hideBalance?: boolean;
  /** A level deal's own "full by" time for its speed points (D2, 22 Nov 2026, standard/levelSpeed.ts); absent = the game's own. */
  speedFullByS?: number;
}

/* ========================== Wavefront / Bastion ========================== */

/** Wavefront (wavRev 2) runs 90 seconds and Bastion 60; the round clock adds three of slack. */
export const WAVEFRONT_TIME_MS = 93_000;
export const BASTION_TIME_MS = 63_000;

export interface WavefrontPuzzleData {
  type: "wavefront";
  /** Draws every wave and enemy shot — identical for everyone. */
  seed: number;
  /** Rules revision (2 = 90 s, continuous waves, divers, boss; 3 = score bands; 4 = shaped formations; 5 = slower waves 3–4 and a timed boss kill, Tuning C; 6 = the taller 390 × 730 world); absent = original 60 s rules. */
  wavRev?: number;
}

export interface BastionPuzzleData {
  type: "bastion";
  /** Draws the whole spawn schedule — identical for everyone. */
  seed: number;
  /**
   * Rules revision: absent = the original shapes turret (60 s, practice only since Oct 2026); 2 = the first-person
   * tank-defence shooter on the arcade scoring standard (1 Nov 2026, src/lib/arcade/bastionTank.ts); 8 = River Valley
   * (22 Dec 2026, src/lib/arcade/bastionValley.ts): winding roads, tracks, turret and hull; 9 = the same with weak spots
   * you can read (30 Dec 2026), dealt in rooms.
   */
  bastionRev?: number;
}

/** Rooftop Run: a fixed 60-second run; the round clock adds three of slack. */
export const ROOFTOP_TIME_MS = 63_000;

export interface RooftopPuzzleData {
  type: "rooftop";
  /** Draws the whole course — identical for everyone. */
  seed: number;
}

/** Flip (Roofbound): a fixed 60-second run; the round clock adds three of slack. */
export const FLIP_TIME_MS = 63_000;
/** Roofbound's lava sprint (flipRev 19, 1 Jan 2027): the 90 second clock and three of slack. */
export const FLIP_RACE_TIME_MS = 93_000;

export interface FlipPuzzleData {
  type: "flip";
  /** Draws the whole corridor — identical for everyone. */
  seed: number;
  /** Rules revision (2 = bend at 15 s, crumbling tiles, stars, larger runner; 3 = score bands; 4 = bend at 10 s, about 10% higher, Tuning C; 16 = the cave of forty gates, 22 Dec 2026; 17 = its paired gates, 26 Dec 2026; 18 = the cave that stands still, 30 Dec 2026; flipCave.ts; 19 = the lava sprint, 1 Jan 2027, flipRace.ts); absent = original. */
  flipRev?: number;
  /** flipRev 19: the cave's proved best run (ticks), which the time points are measured against. */
  best?: number;
  /** flipRev 19: the sprint's own clock (FLIP_RACE_TIME_MS). */
  timeLimitMs?: number;
  /** The level the cave was dealt at (absent = Normal). */
  level?: "easy" | "hard" | "expert";
}

/** Junction: a fixed 60-second run; Ink Bridge: 120 seconds, 75 from inkRev 20. The round clock adds three of slack. */
export const JUNCTION_TIME_MS = 63_000;
export const INKBRIDGE_TIME_MS = 123_000;
export const INKBRIDGE_ANCHORS_TIME_MS = 78_000;

export interface JunctionPuzzleData {
  type: "junction";
  /** Draws every car arrival — identical for everyone. */
  seed: number;
  /** Rules revision (2 = diagonal roads every 12 s, lights at their lanes, buses); absent = original rules. */
  junctionRev?: number;
}

export interface InkBridgePuzzleData {
  type: "inkbridge";
  /** 2 = white birds, fewer on levels 6–10; 3 = Rainbow Bridge (moving pot, live levels); 4 = that plus optional gold stars; 5 = score bands; 6 = about 6.5% lower (Tuning C); 19 = flexible ink; 21 = 20 with the coin's way shown, 30 Dec 2026; 20 = six anchor puzzles in 75 s. 22 = firm ink and the pluck, 1 Jan 2027. Absent = original blocks. */
  inkRev?: number;
  /** Draws the drops and bucket moves — identical for everyone. */
  seed: number;
  /** inkRev 20 on: the round's own clock (absent = INKBRIDGE_TIME_MS). */
  timeLimitMs?: number;
}

/** Burst: a fixed 90-second run; the round clock adds three of slack. */
export const BURST_TIME_MS = 93_000;

export interface BurstPuzzleData {
  type: "burst";
  /** Draws every wave — identical for everyone. */
  seed: number;
  /** Rules revision (2 = halved BURST/SHIELD drops and the FREEZE drop; 3 = rev 2 on the score bands; 4 = the taller 390 × 650 arena); absent = original rules. */
  burstRev?: number;
}

/** Orbit and Swing: fixed 60-second runs; the round clock adds three of slack. */
export const ORBIT_TIME_MS = 93_000;
/**
 * Grappler: since 1 Nov 2026 (swingRev 16, the dark ledge runs) a 90-second run plus three of slack; older swingRev
 * rounds still end at their own 60 s (the sim ends them; their clock shows the extra 30 s unused, as Gemstone's and Tempo's).
 */
export const SWING_TIME_MS = 93_000;

/** Snip: a fixed 60-second run on the arcade engine. */
export const SNIP_TIME_MS = 63_000;

export interface SnipPuzzleData {
  type: "snip";
  /** Draws the level order and pin wobble — identical for everyone. */
  seed: number;
  /** 2 = ten levels drawn by band from the 30 templates; 3 = from the 60 (orchard elements); 4 = 3 on the score bands; 5 = the tall bank (Tuning E); 6 = the bigger tall bank. Absent = fixed legacy order. */
  snipRev?: number;
}

export interface OrbitPuzzleData {
  type: "orbit";
  /** Draws the planet course — identical for everyone. */
  seed: number;
  /** 3 = wider zig-zag world with a scrolling camera; 4 = black holes; 5 = score bands; 6 = fly-in (Tuning A); 7 = swept black holes (Tuning F); 8 = rev 7 in a taller 390 × 650 view; 12 = the expansion to 200 (450 × 782 view, extras); 13 = rev 12 scored on the arcade standard; 14 = the fuel meter on the fuel bank's zigzag courses; 20 = the race to the sun (orbitRace.ts) on its own courses (orbitRaceBank.server.ts); 21 = rev 20 with a bigger craft (orbitCraftBank.server.ts); absent = legacy fixed-camera course. */
  orbitRev?: number;
  /** Rev3 only: the proved 0..ORBIT_TOTAL planet layout, shipped so client play, reveal and grading never re-prove the course. */
  planets?: OrbitRev3CompactPlanet[];
  /**
   * Levels (orbitRev 16 and later; stamped by the deal, never present at Normal): the level the course was dealt at, from
   * that level's proved bank; the sim reads its rules (orbitLevelFields). Absent = Normal.
   */
  level?: "easy" | "hard" | "expert";
  /** Rev 4 and 5: proved black holes (rev 5 may carry none), [from, to, x, y] each (orbitHoleBank.server.ts). */
  holes?: OrbitHoleRow[];
  /** orbitRev 12, 13 and 14 (the expansion to 200): the course's proved stardust, slingshot moons and asteroid fields (orbitXpBank.server.ts; orbitRev 14: orbitFuelBank.server.ts). */
  extras?: OrbitExtrasRow;
}

export interface SwingPuzzleData {
  type: "swing";
  /** 24 = the race through the forest, 2 Jan 2027 (grapplerRace.ts); 23 = the swing that flows, 30 Dec 2026; 4 = dragon chase; 5 = score bands; 6 = touch stars (Tuning A); 7 = about 10% lower (Tuning C); 8 = stars spread evenly (Tuning F); 9 = the taller 390 × 730 cavern; 13 = the 200 expansion; 14 = the assault course (sections of ledges, hooks and squeezes); 15 = the swinging course (mostly hook-to-hook swinging, short ledge runs); 16 = its dark ledge runs over 90 s (a longer course); 17 = sliding hooks and the clean-swing streak (no gems or stars); 21 = the race through the jungle, 22 Dec 2026 (swingRace.ts). */
  swingRev?: number;
  /** Draws the cavern — identical for everyone. */
  seed: number;
  /** swingRev 24: the course's proved best run (ticks), which the time points are measured against. */
  best?: number;
  /** The level the course was dealt at (stamped by the deal; absent = Normal). */
  level?: "easy" | "hard" | "expert";
}

/** Tilt and Hot Floor: fixed 90-second runs. The round clock adds three seconds of slack. */
export const TILT_TIME_MS = 93_000;
export const HOTFLOOR_TIME_MS = 123_000;

export interface TiltPuzzleData {
  type: "tilt";
  /** Draws every maze — identical for everyone. */
  seed: number;
  /** Rules revision (2 = bonus stars, two marbles from maze 3, rimmed cups; 3 = score bands; 4 = amber start away from its cup, stars at the holes, Tuning C); absent = original rules. */
  tiltRev?: number;
  /** Levels (stage 3; tiltRev 12 only): the level the round was dealt at, stamped by the deal; absent = Normal. */
  level?: "easy" | "hard" | "expert";
}

export interface HotFloorPuzzleData {
  type: "hotfloor";
  /** Draws every staged floor route and countdown — identical for everyone. */
  seed: number;
}

/* ============================ Shikaku / Light Up ======================== */

export const SHIKAKU_TIME_MS = 90_000;
export const LIGHTUP_TIME_MS = 90_000;
/** Ball Track: a 60 s arcade run plus the shared 3 s arcade slack. */
export const BALLTRACK_TIME_MS = 63_000;
export const WORDSEARCH_TIME_MS = 120_000;

/** Number Pyramid: four rising-difficulty pyramids in one 120-second round. */
export const NUMPYRAMID_TIME_MS = 120_000;

export interface NumberPyramidBoardData {
  rows: 3 | 4 | 5 | 6;
  givens: (number | null)[];
  tray: number[];
}

export interface NumberPyramidPuzzleData {
  type: "numpyramid";
  /** Number depth to 200 (numberDepth.ts, 25 Oct 2026): 1 = scored to 200; absent on rounds dealt before. */
  depthRev?: number;
  pyramids: NumberPyramidBoardData[];
  /** Every board's values — private until the reveal. */
  solutions?: number[][];
  /** A level deal's own "full by" time for its speed points (D2, 22 Nov 2026, standard/levelSpeed.ts); absent = the game's own. */
  speedFullByS?: number;
  /**
   * depthRev 4 (pyramidPairs.ts, 22 Dec 2026): the four pyramids are two pairs. A link is one stone standing in both of
   * a pair's pyramids (its cell in each, and whose tray it comes from); `common` = one tray for the pair, on the first.
   */
  pairs?: { links: { a: number; b: number; from: 0 | 1 }[]; common?: true }[];
  /** The deal's own clock (depthRev 4). */
  timeLimitMs?: number;
}

/** Trail: a 6×6 king-move path from 1 to 36. */
export const TRAIL_TIME_MS = 120_000;

export interface TrailPuzzleData {
  /** A level's own clock (src/lib/duel/logicLevels.ts); absent = the game's clock (Normal). */
  timeLimitMs?: number;
  type: "trail";
  /** Number depth to 200 (numberDepth.ts, 25 Oct 2026): 1 = scored to 200; absent on rounds dealt before. */
  depthRev?: number;
  /** 36 cells row by row; the step number for given cells, else null. */
  givens: (number | null)[];
  /** Cell index for each step 1–36 — private until the reveal. */
  solution?: number[];
  /**
   * Rules revision: 1 = regions with crossing counts (logicDec22/trailRules.ts, 22 Dec 2026), 2 = a smaller grid and the
   * clean path charged once a turn back (puzzlesB/trail.ts, 26 Dec 2026). Absent = the older rules.
   */
  trailRev?: number;
  /** trailRev 1: the region of each square, and the crossings each region needs (-1 = shown as "?"). */
  regions?: number[];
  crossings?: number[];
  /** trailRev 1: speed is full by this many seconds. */
  fullByS?: number;
}

/** Brimful: four pouring puzzles in one round (120 s is a first guess, to tune after testing). */
export const MEASURE_TIME_MS = 120_000;

export interface MeasureBoardData {
  /** Jug capacities in litres, left to right. */
  caps: number[];
  /** Litres in each jug at the start (and after Reset). */
  start: number[];
  /** True when Fill (from the tap) and Empty (down the drain) are available. */
  tap: boolean;
  /** "amount": `target` litres in any one jug. "split": every jug holds its `split` amount. */
  goal: "amount" | "split";
  target?: number;
  split?: number[];
}

export interface MeasurePuzzleData {
  type: "measure";
  /** Number depth to 200 (numberDepth.ts, 25 Oct 2026): 1 = scored to 200; absent on rounds dealt before. */
  depthRev?: number;
  /** Rules revision; 1 = the first rules; 2 = a per-board move limit (`moveLimits`, moveLimits.ts, 13 Oct 2026). */
  measureRev: number;
  /** Moves allowed per board (measureRev 2); public, rounded so it never shows the minimum. */
  moveLimits?: number[];
  boards: MeasureBoardData[];
  /** Breadth-first minimum moves per board — private until the reveal. */
  minMoves?: number[];
  /** depthRev 1: each board's par pours (its fewest actions, public: the par-pours bonus aims at it). */
  par?: number[];
  /** One shortest action list per board — private until the reveal. */
  solutions?: string[];
  /** A level deal's own "full by" time for its speed points (D2, 22 Nov 2026, standard/levelSpeed.ts); absent = the game's own. */
  speedFullByS?: number;
}

/** Checkout: five darts boards in 90 s. */
export const CHECKOUT_TIME_MS = 90_000;

export interface CheckoutStageData {
  /** The 20 wedge values clockwise from the top. */
  wedges: number[];
  /** Score to bring to exactly zero. */
  target: number;
  /** Most darts allowed. */
  maxDarts: number;
  /** When true the stage needs exactly `maxDarts` darts. */
  exactDarts?: boolean;
  /** Ring the last dart must land in: 2 = double, 3 = treble. */
  finish: 2 | 3;
  /**
   * checkoutRev 4 (levels, numberLevels.ts): Easy's boards check out on any dart (any ring, the Bull too); `finish` stays
   * 2 for the big finish's rule. Absent on every board dealt before.
   */
  anyRing?: boolean;
  /** True when the board has a thin x4 ring. */
  quad?: boolean;
  /**
   * checkoutRev 2 (depthRev 1): the stage may also check out on a big finish, the Bull or (on a double-finish
   * board) a treble, for the big-finish bonus (numberDepth.ts isBigFinishDart).
   */
  bigFinish?: boolean;
}

export interface CheckoutPuzzleData {
  type: "checkout";
  /** Number depth to 200 (numberDepth.ts, 25 Oct 2026): 1 = scored to 200; absent on rounds dealt before. */
  depthRev?: number;
  /** Rules revision; 1 = the first rules. 5: every target in order on one board whose wedges close (checkoutWedges.ts). */
  checkoutRev: number;
  /** checkoutRev 5: what a dart closes (checkoutWedges.ts CheckoutClosing). */
  closing?: "finish" | "treble" | "every";
  stages: CheckoutStageData[];
  /** Fewest darts per stage (exhaustive search) — private until the reveal. */
  minDarts?: number[];
  /** One shortest route per stage ("wedge:ring,…", wedge 20 = bull) — private until the reveal. */
  routes?: string[];
  /** A level deal's own clock (D2, 22 Nov 2026: Checkout's Easy 120 s); absent = the type's 90 s. */
  timeLimitMs?: number;
  /** A level deal's own "full by" time for its speed points (D2, 22 Nov 2026, standard/levelSpeed.ts); absent = the game's own. */
  speedFullByS?: number;
}

/** Ballpark: three lines of five numbers in 75 s (the registry limit: stored rounds; numlineRev 2 puzzles carry 90 s as `timeLimitMs`). */
export const NUMLINE_TIME_MS = 75_000;

/** An exact value: (num ÷ den) + rootCoef × √root (rootCoef 0 when rational). */
export interface NumlineValue {
  num: number;
  den: number;
  rootCoef: number;
  root: number;
}

/** ballparkRev 3 (ballparkNames.ts): a marked spot to name, 0 to 10,000 along the line, and the four values offered. */
export interface NumlineName {
  at: number;
  choices: number[];
}

export interface NumlineStageData {
  /** Line end values; ticks are labelled only at the ends (and 0 when it lies inside). */
  lo: number;
  hi: number;
  /** What each item shows, in play order. */
  items: string[];
  /**
   * Expert (numlineLevels.ts, 15 Nov 2026): the line's top end label is hidden ("?") until half its numbers are
   * placed. Display only; absent on every other line.
   */
  hideEnd?: "hi";
  /**
   * D2 (22 Nov 2026, Ballpark's levels): the marks drawn across the ruler, dividing it into this many equal parts (Easy:
   * 10), and whether each mark carries its number (`markLabels`). Display only; absent = no marks between the end labels,
   * as every line dealt before.
   */
  marks?: number;
  markLabels?: boolean;
  /** ballparkRev 3: by step, the mark to name (its `items` text is empty), or null where a number is placed. */
  names?: (NumlineName | null)[];
}

export interface NumlinePuzzleData {
  type: "numline";
  /** Number depth to 200 (numberDepth.ts, 25 Oct 2026): 1 = scored to 200; absent on rounds dealt before. */
  depthRev?: number;
  /** Rules revision; 1 = the first rules, 2 = 90 s and the rev-2 item curve (numline.ts). */
  numlineRev: number;
  /** numlineRev 2: the round clock (90,000 ms). Absent on stored rounds, which keep the registry's 75 s. */
  timeLimitMs?: number;
  stages: NumlineStageData[];
  /** Exact value of every item, stage by stage — private until the reveal. */
  values?: NumlineValue[][];
  /** The Number redesign (numberRedesign.ts, 14 Dec 2026): 1 = full credit within 3 %, nothing at 20 %, bullseye 1.5 %.
   * 2 (ballparkLines.ts, 22 Dec 2026) = the same dashes on every line, no bullseyes, 20 for the share inside the band.
   * 3 (ballparkNames.ts, 26 Dec 2026) = placing a number and naming a marked one take turns; 70 s. */
  ballparkRev?: number;
  /** Fixed inter-line clock and decimal threshold comparisons. Absent on the original ruler. */
  numberClockRev?: number;
  /** A level deal's own "full by" time for its speed points (D2, 22 Nov 2026, standard/levelSpeed.ts); absent = the game's own. */
  speedFullByS?: number;
}

/** Dig: 60 s of water flowing at 10 steps per second. */
export const DIG_TIME_MS = 60_000;

export interface DigPuzzleData {
  type: "dig";
  cols: number;
  rows: number;
  /** One character per cell: # rock, s sand, . empty, D drain, G side gap, L lava, a buried acid. */
  tiles: string;
  /** Starting water units per cell (0–4), one digit per cell. */
  water: string;
  /** Most sand cells the player may dig (minimum + 3). */
  budget: number;
  minDigs: number;
  /** Clean units each drain needs, in drain-cell order. */
  targets: number[];
  pool: number;
  /** Acid and lava cells. */
  hazards: number[];
  /** "standard" (one drain) or "hard" (two drains). */
  tier: "standard" | "hard";
  /** The intended dig route — private until the reveal. */
  route?: number[];
  /** The intended dig log ("step:cell,…") — private. */
  intended?: string;
}

/**
 * Ball Tracker: the arcade marble run (btRev 1 to 10, `course`) or, from btRev 11 (comebacks build 2, 18 Dec 2026), the
 * Logic puzzle (ballTrackLogic.ts: `colours`, `start`, `par`). Tell them apart with `btlDealOf` or `"course" in p`.
 */
export type BallTrackPuzzleData = BallTrackArcadePuzzleData | BallTrackLogicPuzzleData;

/** Ball Tracker as a Logic puzzle (btRev 11). */
export interface BallTrackLogicPuzzleData {
  type: "balltrack";
  btRev: number;
  /** Always 1 (the deal is the stored puzzle). */
  seed: number;
  /** Each marble's cup, in drop order. */
  colours: number[];
  /** The dealt start: each paddle's side (0 left, 1 right). */
  start: number[];
  /** The exact fewest changes to a solving start (public: the figure shows it). */
  par: number;
  /** A solving start — private until the reveal. */
  solution?: number[];
  /** The round's clock (60 s; the type's default stays the arcade run's 63 s for older rounds). */
  timeLimitMs: number;
  course?: undefined;
}

/** The arcade marble run's stored puzzle (btRev ≤ 10, a `course`); false for the Logic puzzle (btRev 11). */
export function isBallTrackArcade(p: PuzzleData | undefined | null): p is BallTrackArcadePuzzleData {
  return Boolean(p && p.type === "balltrack" && (p as { course?: unknown }).course);
}

export interface BallTrackArcadePuzzleData {
  type: "balltrack";
  /** Bank index + 1; checked against the submitted run. */
  seed: number;
  course: BtCourse;
  tier?: number;
  /** Playbook piece actions and the proving event log — private until the reveal. */
  par?: number;
  playbook?: string;
  /** Rules revision (2 = turn occupied tubes, bottom-row switch points; 3 = rev 2 on the score bands; 4 = the taller 12-row board, its course from the tall bank); absent = original. */
  btRev?: number;
}

/** Letter Wheel: 120 s to fill a small crossword from a wheel of letters. */
export const LETTERWHEEL_TIME_MS = 100_000;

export interface LetterWheelSlot {
  row: number;
  col: number;
  across: boolean;
  len: number;
}

export interface LetterWheelPuzzleData {
  type: "letterwheel";
  cols: number;
  rows: number;
  /** Wheel letters, in starting order. */
  letters: string;
  slots: LetterWheelSlot[];
  /** Word for each slot — private until the reveal. */
  words?: string[];
  /**
   * 1 (14 Oct 2026): 11–14 word bank and the attempt-log answer (letterWheel.ts); absent = original rules.
   * 2 (25 Oct 2026, word depth): rev 1 plus the bonus jar (real non-crossword words fill it; up to 50 more).
   */
  wheelRev?: number;
  /** wheelRev 2: the jar's size in drops (public; LW_JAR_DROPS unless the board's bonus words hold fewer). */
  jarSize?: number;
  /** Levels (the Word overhaul, stage 3): the level's own clock; absent = LETTERWHEEL_TIME_MS (Normal and every older round). */
  timeLimitMs?: number;
  /** Levels (D1, 21 Nov 2026): misses that cost nothing on this deal (Hard 3, Expert 2); absent = LW_FREE_MISSES (5). */
  freeMisses?: number;
  /**
   * Levels (D1, 22 Nov 2026, Joe's decision 21): the speed points are full when the crossword is finished within this many
   * seconds; absent = the stamp's own line (wheelRev 6: 55 s; before: 40 s).
   */
  speedFullByS?: number;
  /** wheelRev 7 (wordPlay/roundabout.ts): the round-clock time by which a finish earns every speed point. */
  fullByMs?: number;
}

/** Strikeout: reveal five hidden five-letter words a letter at a time; five strikes end it. */
export const STRIKEOUT_TIME_MS = 100_000;

export interface StrikeoutPuzzleData {
  type: "strikeout";
  /**
   * Rules revision (1 = five five-letter words at once; 2 = five 7–8 letter words one at a time, 14 Oct 2026;
   * 3 = rev 2 with ten strikes, three vowel guesses per word, one more starting letter on words 1–3 and
   * 1.5 per strike left, 15 Oct 2026; 4 = rev 3 with twelve strikes and 1.25 per strike left, 19 Oct 2026;
   * 5 = rev 4's rules scored to 200 with the early-solve bonus, 25 Oct 2026).
   */
  strikeoutRev: number;
  rows: number;
  /** Rev 1: every word's length; rev 2: the longest word's length (each word's own length is its givens pattern's). */
  length: number;
  /** Rev 2–4: each word's starting letters as a public pattern ("__N_____"; every copy of a starting letter shows). */
  givens?: string[];
  /** The five hidden words, upper case — private until the reveal. */
  words?: string[];
  /**
   * Levels (the Word overhaul, stage 3, 15 Nov 2026): a puzzle dealt at a level beyond Normal carries its own strikes and
   * vowel guesses per word (so2RulesFor); without them a puzzle plays its revision's rules, as every Normal deal does.
   */
  maxStrikes?: number;
  maxVowels?: number;
  /**
   * Levels (D1, 21 Nov 2026): strikes that don't count against the strikes-left bonus (Expert's 8; the round still ends
   * at maxStrikes). Absent = 0: Normal and every round dealt before.
   */
  strikeFree?: number;
  /** A level's own clock (puzzleTimeLimitMs reads it); absent: the game's 100 s. */
  timeLimitMs?: number;
  /** The Word gameplay build (strikeoutRev 10): the speed points are full by this time on the round clock. */
  fullByMs?: number;
}

/** Cryptogrid: a filled 7 × 7 crossword with a number in every white cell. */
export const CODEWORD_TIME_MS = 120_000;

export interface CodewordPuzzleData {
  type: "codeword";
  /** Rules revision (1 = first release, four givens; 2 = five givens, 14 Oct 2026; 3 = six givens, the sixth leaving the most words one number from done, 19 Oct 2026; 4 = rev 3's board scored to 200, 25 Oct 2026). */
  codewordRev: number;
  /** The grid's width (columns); its height too unless `rows` says. */
  size: number;
  /** Levels (D1, 21 Nov 2026): the grid's height on a level's wider board (Hard 8 × 7, Expert 9 × 7); absent = `size` (square). */
  rows?: number;
  /** size × rows cells, row by row: 0 = black square, otherwise the cell's number (1…numbers). */
  cells: number[];
  /** How many different numbers (= different letters) the grid uses. */
  numbers: number;
  /** Numbers shown at the start, each with its letter. */
  givens: { n: number; letter: string }[];
  /** Letter of each number (index n − 1), upper case — private until the reveal. */
  solution?: string;
  /** The round's clock when a level deals one (the Word overhaul's levels; absent: the game's own 120 s). */
  timeLimitMs?: number;
  /** Levels (D1, 21 Nov 2026): speed points are full for a crack inside this many seconds; absent = STD_CRYPTOGRID.fullByS (60). */
  speedFullByS?: number;
}

/** Swapword: swap tiles until six crossing words read correctly. */
export const SWAPWORD_TIME_MS = 120_000;

export interface SwapwordPuzzleData {
  type: "swapword";
  /** Rules revision (1 = first release, also fixes the board shape; 2 = budget at least 16, 14 Oct 2026; 3 = budget minimum + 8, 19 Oct 2026). */
  swapwordRev: number;
  /** Starting letters, one per tile in the layout's tile order, upper case. */
  start: string;
  /** Proven fewest swaps that solve the board. */
  minSwaps: number;
  /** Swap budget: rev 1 minSwaps + 5; rev 2 max(16, minSwaps + 5); rev 3 minSwaps + 8. Running out ends the round. */
  maxSwaps: number;
  /** Solved letters in tile order — private until the reveal. */
  solution?: string;
  /** The Word gameplay build (swapwordRev 9): one shortest repair, a swap list of minSwaps swaps; private until the reveal. */
  repair?: string;
  /** swapwordRev 9: the speed points are full by this time on the round clock. */
  fullByMs?: number;
  /** The level's own clock (the Word overhaul's levels, 15 Nov 2026); absent: the game's 120 s. */
  timeLimitMs?: number;
  /**
   * swapwordRev 8 (D1, 21 Nov 2026; Hard and Expert deals only): the board's lattice, its tile squares (grid cells in
   * reading order) and word slots; `start`, `solution` and the swap list index its tiles. Absent: today's 21-tile
   * figure eight (swapword.ts SW_NORMAL_LATTICE).
   */
  lattice?: { cols: number; rows: number; cells: readonly number[]; slots: readonly { row: number; col: number; across: boolean; len: number }[] };
}

export interface WordSearchPlacement {
  word: string;
  cells: number[];
}

export interface WordSearchPuzzleData {
  type: "wordsearch";
  size: number;
  /** size × size letters, row by row. */
  grid: string;
  category: string;
  wordCount: number;
  /** Lookout rev (14 Oct 2026): 1 = wider bank (76 themes) and public word lengths; 2 = no theme-name words; 3 = a hidden bonus word (25 Oct 2026). Absent on stored rounds. */
  wordSearchRev?: number;
  /** Rev 1: each hidden word's letter count, in placement order (public: the chips show it before a word is found). */
  wordLengths?: number[];
  /** Where each hidden word lies — private until the reveal. */
  placements?: WordSearchPlacement[];
  /** Rev 3 (25 Oct 2026, word depth): the unlisted on-theme bonus word and where it lies — private until the reveal. */
  bonus?: WordSearchPlacement;
  /**
   * Levels (the Word overhaul, stage 3, 15 Nov 2026): a taller board's rows (`size` is then its width; absent = `size`
   * rows, every board before levels) and a level's own clock (puzzleTimeLimitMs reads it; absent = the game's 120 s).
   */
  rows?: number;
  timeLimitMs?: number;
  /**
   * A level's own speed line (D1, 22 Nov 2026, Joe's decision 21: Expert's top reachable in real play): the speed points
   * are full when every listed word is found within this many seconds; absent = a third of the clock (40 s of 120).
   */
  speedFullByS?: number;
  /**
   * The Word redesign (wordSearchRev 7): the line the unused squares spell, as its word lengths in reading order and
   * the index of the bonus word among them (private until every listed path is verified).
   */
  line?: { lengths: number[]; bonusAt: number };
  /**
   * The Word gameplay build (wordSearchRev 8, wordPlay/lookout.ts): the message the unused letters spell, every spacing a
   * Check accepts, its own first (private until the reveal); the guide Easy (its word lengths) and Normal (how many words)
   * show; and the time the speed points are full by.
   */
  messages?: string[];
  messageLengths?: number[];
  messageWords?: number;
  fullByMs?: number;
  /**
   * wordSearchRev 9 (wordPlay/lookoutClues.ts): how many letters the message has and how many found words set one space
   * (both shown), and, private, the order its letters light in and the spaces the words set, first to last.
   */
  messageLetters?: number;
  clueEvery?: number;
  clueLetters?: number[];
  clueGaps?: number[];
}

export interface ShikakuPuzzleData {
  /** A level's own clock (src/lib/duel/logicLevels.ts); absent = the game's clock (Normal). */
  timeLimitMs?: number;
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  /** Rows when taller than wide (the depth revision's bigger board, 25 Oct 2026); absent = `size` rows. */
  height?: number;
  type: "shikaku";
  /** 1: boards graded by depth of deduction, and the 30 + 20 score (logicDec22/shikakuRules.ts, 22 Dec 2026). */
  shikakuRev?: number;
  /** shikakuRev 1: speed is full by this many seconds. */
  fullByS?: number;
  size: number;
  clues: { cell: number; n: number }[];
  /** The unique partition — private until the reveal. */
  solution?: { r0: number; c0: number; r1: number; c1: number }[];
}

export interface LightUpPuzzleData {
  /** A level's own clock (src/lib/duel/logicLevels.ts); absent = the game's clock (Normal). */
  timeLimitMs?: number;
  /** Depth revision (logicDepth.ts, 25 Oct 2026): 1 = scored to 200. Absent = the old scoring. */
  depthRev?: number;
  /** Rows when taller than wide (the depth revision's bigger board, 25 Oct 2026); absent = `size` rows. */
  height?: number;
  /** Puzzle score shape stamp (puzzleScoreRev.ts; set by generatePuzzle, kept on the banked intro example). */
  puzzleScoreRev?: number;
  type: "lightup";
  size: number;
  walls: number[];
  /** Parallel to walls: the number, or -1 for a plain wall. */
  wallNumbers: number[];
  /** Rules revision (logicDec22/lampRules.ts, 22 Dec 2026): 1 = brackets hold corner lamps. Absent = the older rules. */
  lampRev?: number;
  /** lampRev 1: the bracket squares. */
  brackets?: number[];
  /** lampRev 1: speed is full by this many seconds. */
  fullByS?: number;
  /** The unique bulb layout — private until the reveal. */
  solution?: number[];
}

/* ============================ Sports (30 Oct 2026) ============================ */

/** The three Sports games run 120 s; the round clock adds three seconds of slack. */
export const MINIGOLF_TIME_MS = 123_000;
export const POOL_TIME_MS = 123_000;
export const CURLING_TIME_MS = 123_000;
/** curlRev 8 (26 Dec 2026): four stones on the player's own 70 s, and the same slack. */
export const CURLING8_TIME_MS = 73_000;
/** curlRev 10 (2 Jan 2027): the same four stones on 100 s of aiming, and the same slack. */
export const CURLING10_TIME_MS = 103_000;

export interface MinigolfPuzzleData {
  type: "minigolf";
  /** Lays out the five holes (a course from the proven bank, minigolfBank.server.ts): identical for everyone in the room. */
  seed: number;
  /**
   * golfRev 1: the arcade scoring standard (docs/arcade-standard/minigolf.md). golfRev 5 (Dec 2026, the signed Sports
   * redesign, dealt from minigolfHolesBankV5.server.ts): par from a strong human-limit player's score, the landing pads
   * and shortcuts, the redundant obstacles cut (docs/arcade-standard/minigolf.md "golfRev 5").
   */
  golfRev?: number;
  /** Each hole's par (its best proven route + 1; golfRev 5: the realistic elite's median), stored with the round. */
  pars: number[];
  /**
   * golfRev 3 (the Crazy Golf overhaul, 15 Nov 2026): the five holes' catalogue ids, one per slot, drawn from the proven
   * hole bank (minigolfHolesBank.server.ts); the seed then lays out nothing (it salts the art only).
   */
  holes?: number[];
  /** golfRev 3: the level the round was dealt at (absent: Normal; the difficulty framework's stored form). */
  level?: "easy" | "hard" | "expert";
}

export interface PoolPuzzleData {
  type: "pool";
  /** Deals the layout (a table from the proven bank: poolBankV2.server.ts on poolRev 2, poolBank.server.ts on 1): identical for everyone in the room. */
  seed: number;
  /** poolRev 1: the arcade scoring standard; poolRev 2 (31 Oct 2026): the cue round the ball, the meter, the spin dot anywhere on the face (docs/arcade-standard/pool.md). */
  poolRev?: number;
}

export interface CurlingPuzzleData {
  type: "curling";
  /** Places the opponent's stones (a sheet from the proven bank, curlingBank.server.ts): identical for everyone in the room. */
  seed: number;
  /**
   * curlRev 1: the arcade scoring standard (docs/arcade-standard/curling.md). curlRev 2 (31 Oct 2026, dealt from
   * curlingBankV2.server.ts): the start along the hog line and side brushing, the same parts. curlRev 3 (1 Nov 2026,
   * dealt from curlingBankV3.server.ts): the weight meter's draw zone, the aim line, a gentler weight line and the
   * re-fitted closeness core, the same parts. curlRev 4 (3 Nov 2026, dealt from curlingBankV4.server.ts): the power
   * bar and Throw button, three red stones a sheet and curling's count (only stones nearer the button than every red
   * in the house score their closeness), the same parts. curlRev 5 (Dec 2026, the signed Sports redesign, dealt from
   * curlingBankV5.server.ts): sweep taps ahead of the stone and the red team's throws between yours; two parts,
   * Stones 150 and Takeouts 50 (docs/arcade-standard/curling.md "curlRev 5"). curlRev 6 (22 Dec 2026, the agreed
   * gameplay, dealt from curlingDealV6.server.ts): two reds and three scheduled red throws at every level, the player's
   * own 120 s, Stones 120 (the best six deliveries) and Final house 80. curlRev 7 (23 Dec 2026, natural controls): the same
   * sheets and scoring, each stone pushed up the ice in one delivery (the slide out is off the player's clock).
   * curlRev 8 (26 Dec 2026, dealt from curlingDealV8.server.ts): four stones on the player's own 70 s, two reds and one
   * scheduled red throw; Stones 120 (30 each, all four) and Final house 80. curlRev 9 (30 Dec 2026, dealt from
   * curlingDealV9.server.ts): the same sheets and scoring; frost to sweep on each stone's way, and the 70 s run only while you aim.
   * curlRev 10 (2 Jan 2027, the same proved seeds): 100 s of aiming and three to read before each stone, more frost stone by stone, Stones 140
   * (35 each, a miss worth how near it came) and Final house 60.
   */
  curlRev?: number;
  /** curlRev 6: how long the player's clock can stand still while the red team throws (ms; the round lasts that much longer, puzzleDurationMs). */
  pauseMs?: number;
  /** curlRev 8: the round's own time limit (ms; its clock is shorter than the game's 120 s). */
  timeLimitMs?: number;
  /**
   * The level it was dealt at (the Sports overhaul's levels, 15 Nov 2026; stamped by the deal, only when it isn't
   * Normal): Easy 2 reds 60–130 cm, Hard 4 reds 30–90 cm, Expert 5 reds 20–70 cm, each from its own proved bank
   * (curlingLevelBanks.server.ts). Absent: Normal, curlRev 4's three reds exactly. On curlRev 5 each level has its own
   * red team (CURL_REDS_V5) and bank (curlingLevelBanksV5.server.ts).
   */
  level?: "easy" | "hard" | "expert";
}

/* ============================ New grid puzzles (1 Nov 2026) ============================ */
/*
 * Fences, Fillomino and Bridges (Logic) and Kakuro (Number): born on the puzzle scoring standard (each game's own
 * stamp at 1, standard/stamps.ts). Every board comes from a seeded generator whose solver proves exactly one
 * solution (the `*.server.ts` modules); the solution stays server-side until the reveal (secrets.ts).
 */

/** Fences: a 6 × 6 grid, 90 s. */
export const FENCES_TIME_MS = 90_000;
export const FENCES_SIZE = 6;

export interface FencesPuzzleData {
  /** A level's own clock (src/lib/duel/logicLevels.ts); absent = the game's clock (Normal). */
  timeLimitMs?: number;
  type: "fences";
  /** 1: the first rules, on the scoring standard. */
  fencesRev?: number;
  size: number;
  /** One per cell, row by row: how many of its four sides the loop uses, or -1 for no number. */
  clues: number[];
  /** The solver's difficulty grade (search nodes beyond pure deduction), public. */
  grade?: number;
  /** fencesRev 2 (agreed/loopline.ts): pairs of tagged edges, both used or both left out (`opposite`: exactly one). */
  ties?: { a: number; b: number; opposite?: true }[];
  /** fencesRev 2: full speed by this many seconds. */
  levelFullByS?: number;
  /** The loop's edges (fences.ts edge ids), sorted — private until the reveal. */
  solution?: number[];
}

/** Fillomino: a 7 × 7 grid, 90 s. */
export const FILLOMINO_TIME_MS = 90_000;
export const FILLOMINO_SIZE = 7;

export interface FillominoPuzzleData {
  /** A level's own clock (src/lib/duel/logicLevels.ts); absent = the game's clock (Normal). */
  timeLimitMs?: number;
  type: "fillomino";
  /** 1: the first rules, on the scoring standard. */
  fillominoRev?: number;
  size: number;
  /** One per cell, row by row: the given number, or 0 for a blank. */
  givens: number[];
  /** fillominoRev 4 (agreed/regions.ts): each link's cells hold the same number in different regions. */
  links?: number[][];
  /** fillominoRev 4: full speed by this many seconds. */
  levelFullByS?: number;
  grade?: number;
  /** Every cell's number — private until the reveal. */
  solution?: number[];
}

/** Bridges: a 7 × 7 grid with 10–14 islands, 90 s. */
export const BRIDGES_TIME_MS = 90_000;
export const BRIDGES_SIZE = 7;

export interface BridgesIsland {
  cell: number;
  n: number;
}

/** A line of buoys between rows `line` and `line + 1` (across) or columns (down), over lanes `from` to `to`. */
export interface BridgesReef {
  across: boolean;
  line: number;
  from: number;
  to: number;
  need: number;
}

export interface BridgesPuzzleData {
  /** A level's own clock (src/lib/duel/logicLevels.ts); absent = the game's clock (Normal). */
  timeLimitMs?: number;
  type: "bridges";
  /** 1: the first rules, on the scoring standard. 2: reefs (logicDec22/bridgesRules.ts, 22 Dec 2026). */
  bridgesRev?: number;
  /** bridgesRev 2: the reefs, each with the exact planks that cross it (none on Easy). */
  reefs?: BridgesReef[];
  /** bridgesRev 2: speed is full by this many seconds. */
  fullByS?: number;
  size: number;
  /** In cell order. */
  islands: BridgesIsland[];
  grade?: number;
  /** Bridges on each candidate pair (bridges.ts `bridgePairs` order), 0–2 — private until the reveal. */
  solution?: number[];
}

/** Kakuro: a 6 × 6 board (the top row and left column are clue cells), about 20 white cells, 120 s. */
export const KAKURO_TIME_MS = 120_000;
export const KAKURO_SIZE = 6;

export interface KakuroClue {
  /** A black cell, row by row. */
  cell: number;
  /** The run below it adds to this (0: no run). */
  down: number;
  /** The run to its right adds to this (0: no run). */
  right: number;
}

/** kakuroRev 4: a digit with an exact number of copies in the finished grid (0 = it can't appear). */
export interface KakuroSupply {
  digit: number;
  copies: number;
}

export interface KakuroPuzzleData {
  type: "kakuro";
  /** 1: the first rules, on the scoring standard. 4: some digits have an exact supply (kakuroSupply.ts). */
  kakuroRev?: number;
  size: number;
  /** The white cells, ascending. */
  white: number[];
  /** Every black cell that starts a run. */
  clues: KakuroClue[];
  /** kakuroRev 4: the digits with an exact supply, public. */
  supply?: KakuroSupply[];
  /** kakuroRev 4, Expert: the clue helper lists every set of digits, whatever the supply. */
  plainSets?: boolean;
  grade?: number;
  /** One per cell, row by row: the digit, 0 on black cells — private until the reveal. */
  solution?: number[];
  /**
   * D2 (22 Nov 2026, Kakuro's Hard): the rows drawn, the clue row included, when fewer than `size` (the rows past it are
   * black and empty). Absent = `size` rows, as every board dealt before.
   */
  rows?: number;
  /** A level deal's own "full by" time for its speed points (D2, 22 Nov 2026, standard/levelSpeed.ts); absent = the game's own. */
  speedFullByS?: number;
}

/**
 * Downhill (Sports, Dec 2026; docs/arcade-standard/downhill.md): a seeded slalom on the arcade standard. The seed is
 * one of the level's proved deal seeds (downhillDeal.server.ts); the server replays the lean / push / tuck log on it.
 */
/** Downhill's round clock: the 60 s run + 3 s, as the other arcade games. */
export const DOWNHILL_TIME_MS = 63_000;
/** downhillRev 3's (23 Dec 2026, the long mountain): the 120 s run + 3 s, carried by the dealt puzzle. */
export const DOWNHILL3_TIME_MS = 123_000;
/** downhillRev 4's (26 Dec 2026, the clean run): the 75 s run + 3 s, carried by the dealt puzzle. */
export const DOWNHILL4_TIME_MS = 78_000;
/** downhillRev 5's (31 Dec 2026, the race): the 90 s run + 3 s, carried by the dealt puzzle. */
export const DOWNHILL5_TIME_MS = 93_000;

export interface DownhillPuzzleData {
  type: "downhill";
  seed: number;
  /** 2 since 22 Dec 2026 (the race), 3 since 23 Dec 2026 (the long mountain), 4 since 26 Dec 2026 (the clean run), 5 since 31 Dec 2026 (the race; downhillDealV5.server.ts), 6 since 2 Jan 2027 (its levels made steps; downhillDealV6.server.ts). */
  downhillRev: 1 | 2 | 3 | 4 | 5 | 6;
  /** downhillRev 5 on: par, the proved best run's clock at the end of each part of the mountain (ticks; the last is the finish). */
  parAt?: readonly number[];
  /** The round's own clock (downhillRev 3 on); absent, DOWNHILL_TIME_MS. */
  timeLimitMs?: number;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}

/**
 * Slipstream (Sports, Dec 2026; docs/arcade-standard/slipstream.md): short-track cycling against five scripted rivals on
 * the arcade standard. The seed is one of the level's proved deal seeds (slipstreamDeal.server.ts); the server replays
 * the ride log on it.
 */
/** Slipstream's round clock: the 75 s run + 3 s, as the other arcade games. */
export const SLIPSTREAM_TIME_MS = 78_000;
/** slipstreamRev 4's: the 90 s run + 3 s. */
export const SLIPSTREAM4_TIME_MS = 93_000;

export interface SlipstreamPuzzleData {
  type: "slipstream";
  seed: number;
  /** 2 since 22 Dec 2026 (ranked by finish time; Normal's energy on Hard and Expert), 3 since 2 Jan 2027 (the dive from the top), 4 since 2 Jan 2027 (the race rule: five laps, 90 s). */
  slipstreamRev: 1 | 2 | 3 | 4;
  /** slipstreamRev 4: the round's own clock; absent, SLIPSTREAM_TIME_MS. */
  timeLimitMs?: number;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}
/**
 * Gold Rush (Retro, Dec 2026; docs/arcade-standard/goldrush.md): a seeded three-depth dig on the arcade standard. The
 * seed is one of the level's proved deal seeds (goldrushDeal.server.ts); the server replays the move log on it.
 * goldrushRev 2 (22 Dec 2026, the gameplay record): one cave under a surface depot, only banked value scores
 * (src/lib/arcade/goldrush2.ts; seeds from goldrushDealV2.server.ts). Rev 1 rounds replay on their own sim.
 * goldrushRev 3 (23 Dec 2026, the deep dig): the same sim on its own rules (GOLDRUSH3_RULES; goldrushDealV3.server.ts).
 * goldrushRev 4 (2 Jan 2027, the signed size and the difficulty pass): GOLDRUSH4_RULES; goldrushDealV4.server.ts.
 */
/** Gold Rush's round clock: the 90 s run + 3 s. */
export const GOLDRUSH_TIME_MS = 93_000;

export interface GoldrushPuzzleData {
  type: "goldrush";
  seed: number;
  goldrushRev: 1 | 2 | 3 | 4;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}
/** Stampede's round clock: the 75 s run + 3 s. */
export const STAMPEDE_TIME_MS = 78_000;

/**
 * Stampede (Action, 27 Dec 2026, stampedeRev 2 since 30 Dec 2026; docs/arcade-standard/stampede.md): a squad steered through gates, traps and
 * three walls, born on the arcade standard. The seed is one of the level's proved deals (stampedeDeal.server.ts); the server
 * replays the steering log on it.
 */
export interface StampedePuzzleData {
  type: "stampede";
  seed: number;
  stampedeRev: number;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}
/** Fragile's round clock: the 60 s run + 3 s. */
export const FRAGILE_TIME_MS = 63_000;

/**
 * Fragile (Speed, 27 Dec 2026; docs/arcade-standard/fragile.md): glass globes kept up with one thumb, on the arcade
 * standard. The seed is one of the level's proved deal seeds (fragileDeal.server.ts); the server replays the drag log on it.
 */
export interface FragilePuzzleData {
  type: "fragile";
  seed: number;
  /** 2 since 30 Dec 2026 (the kinder touch); a stored 1 replays as it was. */
  fragileRev: 1 | 2 | 3 | 4;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}

/** Bring It Down's round clock: the 75 s run + 3 s. */
export const BRINGDOWN_TIME_MS = 78_000;

/**
 * Bring It Down (Strategy, 27 Dec 2026; docs/arcade-standard/bringdown.md): five city blocks felled tower by tower, on the
 * arcade standard. The seed is one of the level's proved deal seeds (bringdownDeal.server.ts); the server replays the drag log.
 */
export interface BringdownPuzzleData {
  type: "bringdown";
  seed: number;
  /** 2 since 30 Dec 2026 (the kinder touch); a stored 1 replays as it was. */
  bringdownRev: 1 | 2;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}

/** Touchdown's round clock: the 75 s run + 3 s. */
export const TOUCHDOWN_TIME_MS = 78_000;

/**
 * Touchdown (Retro, Dec 2026; docs/arcade-standard/touchdown.md): a seeded run of landing pads on the arcade standard.
 * The seed is one of the level's proved deal seeds (touchdownDeal.server.ts); the server replays the control log on it.
 */
export interface TouchdownPuzzleData {
  type: "touchdown";
  seed: number;
  touchdownRev: 1 | 2;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}

/** Swallow the Sun's and Flail's round clocks: the 75 s run + 3 s. */
export const SWALLOW_TIME_MS = 78_000;
export const FLAIL_TIME_MS = 78_000;

/**
 * Swallow the Sun (Retro, Dec 2026; docs/arcade-standard/swallow.md): a seeded spiral of worlds round a sun, on the arcade
 * standard. The seed is one of the level's proved deal seeds (swallowDeal.server.ts); the server replays the stick on it.
 */
export interface SwallowPuzzleData {
  type: "swallow";
  seed: number;
  /** 1; 2 (30 Dec 2026) is the direct stick and the camera that trails the hole. */
  swallowRev: 1 | 2;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}

/**
 * Flail (Retro, Dec 2026; docs/arcade-standard/flail.md): six seeded waves on the arcade standard. The seed is one of the
 * level's proved deal seeds (flailDeal.server.ts); the server replays the drag on it.
 */
export interface FlailPuzzleData {
  type: "flail";
  seed: number;
  /** Rules revision (1 = the first rules; 2, 30 Dec 2026: a fairer hurt, and the fire holds a moment; 3, 1 Jan 2027: the ball is thrown and called home). */
  flailRev: 1 | 2 | 3;
  /** Absent = Normal. */
  level?: "easy" | "hard" | "expert";
}
