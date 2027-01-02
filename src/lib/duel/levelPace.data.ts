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

/** [clock, full speed by] for Easy, Normal, Hard and Expert. */
export const LEVEL_PACE: Partial<Record<PuzzleType, Readonly<Record<Level, Pace>>>> = {
  // Word
  wordsmith: pace([120, 18], [80, 20], [70, 22], [55, 23]),
  tilegrid: pace([120, 20], [90, 30], [105, 41], [110, 53]),
  wordhunt: pace([120, 12], [85, 22], [85, 27], [85, 33]),
  wordsearch: pace([60, 14], [60, 18], [80, 33], [90, 48]),
  letterwheel: pace([100, 18], [100, 31], [90, 39], [105, 50]),
  strikeout: pace([115, 20], [80, 27], [105, 44], [105, 56]),
  swapword: pace([115, 19], [85, 28], [120, 58], [120, 80]),
  wordthief: pace([105, 31], [90, 44], [75, 43], [60, 45]),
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
  unblock: pace([80, 9], [50, 14], [55, 21], [60, 28]),
};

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
