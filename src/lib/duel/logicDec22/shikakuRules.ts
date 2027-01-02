/**
 * Shikaku's harder boards (`shikakuRev 1`, docs/gameplay/games/shikaku.md). The classic rules are unchanged. The grids are the
 * page's; every other number is a trial value for Joe's tuning. Dealt puzzles store their own clock and speed line.
 */
import type { LogicDec22Level } from "./live";

export const SHIKAKU_REV_DEEPER = 1;
export const SHIKAKU_WIDE = 10;

export interface ShikakuDeeperLevel {
  height: number;
  rects: readonly [number, number];
  maxArea: number;
  /** Numbers with only one rectangle that fits at the start: the clear starting moves. */
  openings: readonly [number, number];
  /** Rectangles that fit a number at the start, averaged over the board. */
  options: readonly [number, number];
  /** Waves of deduction: how many times the board must be read again after what the last reading ruled out. */
  waves: readonly [number, number];
  /** One-step trials ("if this one goes here, that one has no room") a person-style solver needs. */
  person: readonly [number, number];
  timeLimitMs: number;
  /** Speed is full by this many seconds. */
  fullByS: number;
}

export const SHIKAKU_LEVELS: Readonly<Record<LogicDec22Level, ShikakuDeeperLevel>> = {
  easy: { height: 7, rects: [9, 12], maxArea: 10, openings: [3, 12], options: [1, 4.5], waves: [1, 5], person: [0, 0], timeLimitMs: 90_000, fullByS: 45 },
  normal: { height: 11, rects: [16, 21], maxArea: 12, openings: [2, 9], options: [3.5, 7], waves: [5, 9], person: [0, 0], timeLimitMs: 90_000, fullByS: 45 },
  hard: { height: 13, rects: [18, 23], maxArea: 16, openings: [1, 4], options: [4.5, 9], waves: [7, 40], person: [1, 8], timeLimitMs: 120_000, fullByS: 67 },
  expert: { height: 15, rects: [21, 27], maxArea: 20, openings: [0, 4], options: [5, 12], waves: [8, 60], person: [3, 30], timeLimitMs: 120_000, fullByS: 88 },
};

/** The level pace's boards (paceRev 1, 2 Jan 2027): smaller grids from Normal up. `fullByS` here is only the time the proof allows a person-style solver; the round's clock and par are levelPace.data.ts's. */
export const SHIKAKU_PACE_LEVELS: Readonly<Record<LogicDec22Level, ShikakuDeeperLevel>> = {
  ...SHIKAKU_LEVELS,
  normal: { height: 9, rects: [13, 17], maxArea: 12, openings: [2, 8], options: [2.5, 6], waves: [4, 9], person: [0, 0], timeLimitMs: 90_000, fullByS: 45 },
  hard: { height: 10, rects: [14, 18], maxArea: 14, openings: [1, 5], options: [3.5, 8], waves: [5, 40], person: [1, 4], timeLimitMs: 120_000, fullByS: 55 },
  expert: { height: 11, rects: [15, 20], maxArea: 16, openings: [0, 4], options: [4, 10], waves: [6, 60], person: [2, 8], timeLimitMs: 120_000, fullByS: 65 },
};

/**
 * The page agrees the 30/20 split and leaves the rest open. Until Joe settles it these keep the live game's rules: four
 * different wrong rectangles empty the bonus, taking one off or resetting wins nothing back, and an unfinished grid is
 * credited as it is today (standard/logic.server.ts).
 */
export const SHIKAKU_SCORE = { speed: 30, clean: 20, perWrong: 5 } as const;
