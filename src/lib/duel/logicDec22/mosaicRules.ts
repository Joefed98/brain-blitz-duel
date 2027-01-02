/**
 * Mosaic's drawn pictures (`mosaicRev 1`, docs/gameplay/games/nonogram.md). The rules are the classic ones. The grids, clocks
 * and the 2 points a wrong square are the page's; every other number is a trial value for Joe's tuning. Dealt puzzles store
 * their own clock and speed line.
 */
import type { LogicDec22Level } from "./live";

export const MOSAIC_REV_DRAWN = 1;

export interface MosaicLevel {
  cols: number;
  rows: number;
  /** A row or column that matches its numbers crosses its other squares. */
  lockLines: boolean;
  timeLimitMs: number;
  /** Speed is full by this many seconds. */
  fullByS: number;
}

export const MOSAIC_LEVELS: Readonly<Record<LogicDec22Level, MosaicLevel>> = {
  easy: { cols: 5, rows: 5, lockLines: true, timeLimitMs: 90_000, fullByS: 60 },
  normal: { cols: 8, rows: 8, lockLines: false, timeLimitMs: 120_000, fullByS: 60 },
  hard: { cols: 9, rows: 11, lockLines: false, timeLimitMs: 120_000, fullByS: 60 },
  expert: { cols: 9, rows: 14, lockLines: false, timeLimitMs: 100_000, fullByS: 65 },
};

/**
 * The grids rooms deal now (2 Jan 2027, with the level pace, `paceRev`): Hard's 9 × 11 took a good player longer than the two
 * minutes a round may last, so it is a row less, and never mostly ink. The clocks and speed lines are levelPace.data.ts's.
 */
export const MOSAIC_PACE_LEVELS: Readonly<Record<LogicDec22Level, MosaicLevel>> = { ...MOSAIC_LEVELS, hard: { ...MOSAIC_LEVELS.hard, rows: 10 } };

/** One-square trials ("if this were filled, that line couldn't work") a picture may need, at most. */
export const MOSAIC_TRIALS_MAX = 1;

export const MOSAIC_SCORE = {
  speed: 30,
  clean: 20,
  /** Off the clean picture for each different square filled wrongly. */
  perWrong: 2,
  /** Unfinished: this × the share of the picture filled… */
  share: 120,
  /** …plus up to this for how early… */
  early: 10,
  /** …less this for each wrong square still filled (as today). Capped at 130. */
  wrongOff: 5,
} as const;
