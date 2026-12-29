/**
 * Trail with crossing counts (`trailRev 1`, docs/gameplay/games/trail.md). Every number here is a trial value for Joe's
 * tuning, except the sizes and clue counts the page agrees. Dealt puzzles store their own clock and speed line.
 */
import type { LogicDec22Level } from "./live";

export const TRAIL_REV_CROSSINGS = 1;

export interface TrailCrossingLevel {
  size: number;
  regions: number;
  /** Fixed numbers, 1 and the last included. */
  givens: number;
  /** Regions grown to irregular shapes, at least one an L (Expert); otherwise the board is split by straight lines. */
  irregular: boolean;
  /** Counts shown as "?". */
  hidden: number;
  /** Regions that must need exactly one crossing. */
  single: number;
  /** One-step trials a person-style solver may need. */
  person: readonly [number, number];
  timeLimitMs: number;
  /** Speed is full by this many seconds. */
  fullByS: number;
}

export const TRAIL_LEVELS: Readonly<Record<LogicDec22Level, TrailCrossingLevel>> = {
  easy: { size: 5, regions: 2, givens: 9, irregular: false, hidden: 0, single: 0, person: [0, 20], timeLimitMs: 120_000, fullByS: 60 },
  normal: { size: 6, regions: 3, givens: 7, irregular: false, hidden: 0, single: 1, person: [0, 32], timeLimitMs: 120_000, fullByS: 60 },
  hard: { size: 7, regions: 4, givens: 12, irregular: false, hidden: 0, single: 0, person: [0, 42], timeLimitMs: 120_000, fullByS: 79 },
  expert: { size: 7, regions: 4, givens: 10, irregular: true, hidden: 1, single: 0, person: [0, 57], timeLimitMs: 120_000, fullByS: 103 },
};

export const TRAIL_SCORE = {
  speed: 30,
  clean: 20,
  /** Off the clean path for each of the player's squares taken back (Undo, dragging back, Reset). */
  perSquare: 2,
  /** Unfinished: this × the share of squares right… */
  share: 120,
  /** …plus up to this for how early they were placed, capped at 130. */
  early: 10,
} as const;
