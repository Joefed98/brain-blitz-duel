/**
 * Island Link with reefs (`bridgesRev 2`, docs/gameplay/games/bridges.md). The sizes and reefs are the page's; every other
 * number is a trial value for Joe's tuning. Dealt puzzles store their own clock and speed line.
 */
import type { LogicDec22Level } from "./live";

export const BRIDGES_REV_REEFS = 2;

export interface ReefLevel {
  size: number;
  islands: readonly [number, number];
  /** Reefs over the whole board, and reefs over part of it. */
  full: number;
  partial: number;
  /** The full reefs run side by side, with a bridge that can cross both (Hard). */
  parallel: boolean;
  /** Bridges a player can place from the numbers alone, before any reef matters. */
  openings: number;
  /** One-step trials a person-style solver may need. */
  person: readonly [number, number];
  timeLimitMs: number;
  /** Speed is full by this many seconds. */
  fullByS: number;
}

export const REEF_LEVELS: Readonly<Record<LogicDec22Level, ReefLevel>> = {
  easy: { size: 6, islands: [7, 9], full: 0, partial: 0, parallel: false, openings: 2, person: [0, 0], timeLimitMs: 90_000, fullByS: 45 },
  normal: { size: 7, islands: [10, 14], full: 1, partial: 0, parallel: false, openings: 2, person: [0, 6], timeLimitMs: 90_000, fullByS: 45 },
  hard: { size: 8, islands: [13, 16], full: 2, partial: 0, parallel: true, openings: 2, person: [1, 12], timeLimitMs: 120_000, fullByS: 51 },
  expert: { size: 8, islands: [18, 22], full: 2, partial: 1, parallel: false, openings: 2, person: [3, 24], timeLimitMs: 120_000, fullByS: 83 },
};

/** The level pace's boards (paceRev 1, 2 Jan 2027): Hard and Expert have fewer islands. `fullByS` here is only the time the proof allows a person-style solver; the round's clock and par are levelPace.data.ts's. */
export const REEF_PACE_LEVELS: Readonly<Record<LogicDec22Level, ReefLevel>> = {
  ...REEF_LEVELS,
  hard: { size: 7, islands: [12, 14], full: 2, partial: 0, parallel: true, openings: 2, person: [1, 2], timeLimitMs: 120_000, fullByS: 51 },
  expert: { size: 8, islands: [13, 15], full: 2, partial: 1, parallel: false, openings: 2, person: [1, 4], timeLimitMs: 120_000, fullByS: 65 },
};

/** The second lap (paceRev 2, 2 Jan 2027): Easy has fewer islands again, so a newcomer finishes. */
export const REEF_PACE2_LEVELS: Readonly<Record<LogicDec22Level, ReefLevel>> = {
  ...REEF_PACE_LEVELS,
  easy: { ...REEF_LEVELS.easy, islands: [6, 7] },
};

/** A partial reef's length in squares. */
export const PARTIAL_REEF = [3, 5] as const;

export const REEF_SCORE = {
  speed: 30,
  clean: 20,
  /** Off the clean build for each distinct wrong plank ever built (a refused one was never built). */
  perWrong: 5,
  /** Unfinished: this × the share of the answer's bridges built, less the wrong ones… */
  share: 120,
  /** …plus up to this for how early they were built, capped at 130. */
  early: 10,
} as const;
