/**
 * Box Six's wider set of Killer grids (`sudokuRev 3`, docs/gameplay/games/sudoku.md). The rules are unchanged. The givens, cage
 * sizes and 120 s clock are the page's; the full-speed times are the live game's, which Joe has not approved changing; every
 * other number is a trial value for Joe's tuning. Dealt puzzles store their own clock and speed line.
 */
import { KILLER_LEVELS } from "../killerSudokuLevels";
import type { LogicDec22Level } from "./live";

export const SUDOKU_REV_VARIED = 3;

export interface BoxLevel {
  givens: number;
  /** Squares in a cage. */
  sizes: readonly [number, number];
  /** How often each size is grown, smallest first. */
  weights: readonly number[];
  /** Cages of two whose total can be made only one way (3 is 1 and 2, 11 is 5 and 6): the openings. */
  openings: number;
  /** Different cage shapes on the grid, at least. */
  shapes: number;
  /** Steps a person-style solver needs past single squares and small cages: cage totals against rows, columns and boxes. */
  advanced: readonly [number, number];
  /** One-step trials it needs. */
  trials: readonly [number, number];
  clashes: "live" | "check";
  hideUsed: boolean;
  timeLimitMs: number;
  /** Speed is full by this many seconds. */
  fullByS: number;
}

export const BOX_LEVELS: Readonly<Record<LogicDec22Level, BoxLevel>> = {
  easy: { givens: 8, sizes: [2, 3], weights: [3, 2], openings: 3, shapes: 5, advanced: [0, 0], trials: [0, 0], clashes: "live", hideUsed: true, timeLimitMs: 120_000, fullByS: KILLER_LEVELS.easy.fullByS },
  normal: { givens: 3, sizes: [2, 4], weights: [3, 3, 1], openings: 2, shapes: 6, advanced: [1, 3], trials: [0, 0], clashes: "live", hideUsed: false, timeLimitMs: 120_000, fullByS: KILLER_LEVELS.normal.fullByS },
  hard: { givens: 1, sizes: [2, 4], weights: [2, 3, 2], openings: 1, shapes: 7, advanced: [4, 8], trials: [0, 0], clashes: "live", hideUsed: false, timeLimitMs: 120_000, fullByS: KILLER_LEVELS.hard.fullByS },
  expert: { givens: 0, sizes: [2, 5], weights: [2, 3, 3, 1], openings: 1, shapes: 7, advanced: [9, 40], trials: [0, 4], clashes: "check", hideUsed: false, timeLimitMs: 120_000, fullByS: KILLER_LEVELS.expert.fullByS },
};

/** The level pace's boards (paceRev 1, 2 Jan 2027): more digits given at every level. `fullByS` here is only the time the proof allows a person-style solver; the round's clock and par are levelPace.data.ts's. */
export const BOX_PACE_LEVELS: Readonly<Record<LogicDec22Level, BoxLevel>> = {
  ...BOX_LEVELS,
  easy: { ...BOX_LEVELS.easy, givens: 24 },
  normal: { ...BOX_LEVELS.normal, givens: 19, advanced: [0, 3] },
  hard: { ...BOX_LEVELS.hard, givens: 14, advanced: [1, 8] },
  expert: { ...BOX_LEVELS.expert, givens: 9, advanced: [3, 40] },
};

/** The second lap (paceRev 2): this many more digits given than the board's own, so a newcomer finishes Easy. */
export const BOX_PACE2_SHOWN: Partial<Record<LogicDec22Level, number>> = { easy: 2 };

export const BOX_SCORE = {
  speed: 30,
  clean: 20,
  /** Off the clean grid for each different wrong digit entered in a square; clearing it wins nothing back. */
  perWrong: 5,
  /** Unfinished: this × the share of blank squares filled correctly… */
  share: 120,
  /** …plus up to this for how early… */
  early: 10,
  /** …less this for each wrong digit still on the grid (as today). Capped at 130. */
  wrongOff: 5,
} as const;
