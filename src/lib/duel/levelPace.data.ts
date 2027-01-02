/**
 * Every live puzzle's pace (levelPace.ts): the clock and the second by which speed is full, at each level. Trial, for Joe's
 * tuning: read from the measured people (docs/design/difficulty/puzzle-levels-jan-2027.md).
 */
import type { Level } from "@/lib/levels/levels";
import type { PuzzleType } from "./types";

export interface Pace {
  /** The clock, in seconds (never over 120). */
  timeS: number;
  /** Speed points are full for a finish by this second, falling evenly to 0 at the buzzer. */
  fullByS: number;
}
const pace = (easy: readonly [number, number], normal: readonly [number, number], hard: readonly [number, number], expert: readonly [number, number]): Readonly<Record<Level, Pace>> => {
  const at = ([timeS, fullByS]: readonly [number, number]): Pace => ({ timeS, fullByS });
  return { easy: at(easy), normal: at(normal), hard: at(hard), expert: at(expert) };
};

/** [clock, full speed by] for Easy, Normal, Hard and Expert, as the first lap dealt them (paceRev 1). Never changed again. */
export const LEVEL_PACE_1: Partial<Record<PuzzleType, Readonly<Record<Level, Pace>>>> = {
  // Word
  wordsmith: pace([120, 18], [80, 20], [70, 22], [55, 23]),
  tilegrid: pace([120, 20], [90, 30], [105, 41], [110, 53]),
  wordhunt: pace([120, 12], [85, 22], [85, 27], [85, 33]),
  wordsearch: pace([60, 14], [60, 18], [80, 33], [90, 48]),
  letterwheel: pace([100, 18], [100, 31], [90, 39], [105, 50]),
  strikeout: pace([115, 20], [80, 27], [105, 44], [105, 56]),
  swapword: pace([115, 19], [85, 28], [120, 58], [120, 80]),
  wordthief: pace([105, 31], [90, 44], [60, 43], [60, 45]),
  // Number
  balance: pace([60, 10], [80, 31], [95, 43], [120, 58]),
  target: pace([50, 6], [55, 17], [100, 30], [120, 57]),
  numpyramid: pace([80, 16], [65, 26], [70, 33], [70, 35]),
  checkout: pace([95, 14], [90, 27], [120, 47], [120, 62]),
  numline: pace([100, 23], [65, 31], [80, 40], [75, 43]),
  kakuro: pace([115, 22], [110, 45], [115, 55], [120, 71]),
  // Speed
  numhunt: pace([30, 11], [33, 21], [45, 33], [62, 50]),
  chain: pace([60, 29], [80, 45], [90, 52], [95, 58]),
  // Attention
  spotdiff: pace([35, 6], [55, 21], [95, 46], [100, 53]),
  maze: pace([85, 27], [78, 57], [120, 62], [120, 98]),
  bomb: pace([120, 14], [70, 20], [65, 22], [45, 23]),
  pairmatch: pace([80, 20], [70, 32], [95, 45], [120, 61]),
  // Logic
  flood: pace([60, 12], [60, 20], [80, 32], [95, 45]),
  nonogram: pace([120, 17], [120, 43], [120, 53], [120, 75]),
  queens: pace([55, 9], [70, 25], [100, 47], [110, 85]),
  // Pattern
  sudoku: pace([120, 22], [85, 32], [95, 40], [115, 50]),
  tower: pace([105, 17], [90, 34], [100, 43], [120, 56]),
  tubes: pace([110, 15], [80, 29], [95, 39], [70, 35]),
  safe: pace([60, 13], [45, 16], [50, 26], [60, 33]),
  tents: pace([115, 15], [95, 34], [100, 38], [120, 50]),
  shikaku: pace([115, 19], [80, 32], [105, 43], [120, 53]),
  lightup: pace([120, 20], [100, 45], [115, 47], [120, 52]),
  balltrack: pace([45, 5], [45, 8], [65, 19], [105, 33]),
  trail: pace([120, 20], [85, 30], [105, 40], [120, 55]),
  fences: pace([120, 21], [75, 27], [115, 38], [120, 53]),
  fillomino: pace([100, 17], [75, 27], [115, 49], [120, 53]),
  bridges: pace([110, 13], [90, 26], [105, 37], [120, 49]),
  roundtrip: pace([40, 8], [35, 11], [30, 13], [40, 20]),
  codebreaker: pace([85, 14], [50, 23], [105, 42], [120, 66]),
  untangle: pace([30, 5], [30, 8], [40, 13], [45, 18]),
  unblock: pace([80, 9], [50, 14], [55, 21], [60, 28]),
  blockparty: pace([70, 12], [70, 27], [65, 29], [70, 34]),
  pipes: pace([90, 24], [90, 32], [110, 44], [120, 57]),
  flow: pace([90, 11], [75, 25], [85, 31], [95, 43]),
  iceslide: pace([55, 7], [70, 23], [80, 30], [85, 38]),
  push: pace([115, 19], [85, 33], [90, 45], [115, 62]),
  laser: pace([90, 11], [50, 16], [80, 34], [80, 35]),
  gravity: pace([50, 12], [90, 31], [105, 37], [120, 43]),
  rings: pace([70, 6], [45, 12], [55, 17], [65, 26]),
  trio: pace([120, 22], [80, 38], [90, 46], [70, 38]),
  blueprint: pace([40, 7], [45, 11], [50, 22], [55, 27]),
};

/**
 * The second lap (paceRev 2, 2 Jan 2027), only the levels it moves: Experts whose master finished in under half the clock, and
 * Easies where a good player and a master scored within a few points.
 */
export const LEVEL_PACE_2: Partial<Record<PuzzleType, Partial<Record<Level, readonly [number, number]>>>> = {
  wordsmith: { easy: [115, 18], expert: [45, 23] },
  tilegrid: { expert: [105, 53] },
  balance: { expert: [106, 54] },
  unblock: { expert: [55, 28] },
  blockparty: { expert: [66, 34] },
  pipes: { expert: [113, 57] },
  flow: { expert: [82, 41] },
  iceslide: { expert: [71, 36] },
  laser: { easy: [80, 10], expert: [69, 35] },
  tower: { easy: [110, 16], expert: [111, 56] },
  gravity: { expert: [87, 43] },
  flood: { easy: [55, 10], expert: [85, 43] },
  rings: { easy: [65, 6], expert: [50, 25] },
  tents: { expert: [93, 47] },
  shikaku: { expert: [111, 53] },
  lightup: { expert: [95, 48] },
  numhunt: { easy: [30, 12], expert: [58, 49] },
  balltrack: { easy: [35, 4], expert: [85, 31] },
  letterwheel: { expert: [97, 49] },
  numpyramid: { expert: [69, 35] },
  trail: { expert: [109, 55] },
  fences: { easy: [120, 21], expert: [103, 52] },
  fillomino: { expert: [109, 53] },
  bridges: { easy: [100, 11], expert: [101, 49] },
  roundtrip: { expert: [38, 19] },
  blueprint: { easy: [36, 5], normal: [41, 10], expert: [53, 27] },
  untangle: { expert: [36, 18] },
  target: { easy: [45, 5], normal: [68, 14], hard: [84, 30] },
  trio: { easy: [112, 17] },
  bomb: { easy: [120, 14] },
  sudoku: { easy: [110, 20], expert: [103, 50] },
  swapword: { hard: [120, 52] },
  push: { easy: [95, 17] },
  chain: { easy: [52, 29] },
};

/** What new rounds are dealt: the first lap with the second's levels in place. */
export const LEVEL_PACE: typeof LEVEL_PACE_1 = Object.fromEntries(
  Object.entries(LEVEL_PACE_1).map(([type, was]) => {
    const now = Object.entries(LEVEL_PACE_2[type as PuzzleType] ?? {}).map(([level, [timeS, fullByS]]) => [level, { timeS, fullByS }]);
    return [type, now.length ? { ...was, ...(Object.fromEntries(now) as Partial<Record<Level, Pace>>) } : was];
  }),
);

/**
 * The games whose run is a fixed length: no clock to set, so the level pace changes their level's own settings instead
 * (each in its level table, by the name given) and the deal carries `paceRev` alone.
 */
export const LEVEL_PACE_SETTINGS: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "whack", // BONK_PACE_LEVELS
  "tendrop", // TENFALL_PACE_LEVELS
  "clayshoot", // PULL_PACE_LEVELS
  "snap", // SNAP_PACE_LEVELS
  "truecolours", // TRUE_COLOURS_PACE_RULES
  "commonground", // COMMON_GROUND_PACE_LEVELS
  "cups", // CUPS_PACE_LEVELS
  "sprint", // SPRINT_PACE_EASY
]);

/** Those whose own settings the second lap moves (each level table's `…PACE2…`): the deal carries `paceRev` 2. */
export const LEVEL_PACE_SETTINGS_2: ReadonlySet<PuzzleType> = new Set<PuzzleType>([
  "snap", // SNAP_PACE2_LEVELS
  "whack", // BONK_PACE2_LEVELS
  "clayshoot", // PULL_PACE2_LEVELS
  "commonground", // COMMON_GROUND_PACE2_LEVELS
  "sprint", // SPRINT_PACE2_EASY
]);
