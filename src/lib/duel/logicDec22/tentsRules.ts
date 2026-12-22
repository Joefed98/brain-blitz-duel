/**
 * Tents and Trees with a way to the gate (`tentsRev 1`, docs/gameplay/games/tents.md). Every number here is a trial value
 * for Joe's tuning. Dealt puzzles store their own clock and speed line, so a retune never moves a stored round.
 */
import type { LogicDec22Level } from "./live";

export const TENTS_REV_CAMP = 1;

export interface TentsCampLevel {
  height: number;
  pairs: readonly [number, number];
  /** Share of the line counts shown as "?". */
  hidden: number;
  gates: number;
  /** Hedges on edges between squares (Expert). */
  hedges: readonly [number, number];
  /** Deductions that need the way to the gate, at least. */
  access: number;
  /** One-step trials a person-style solver may need. */
  person: readonly [number, number];
  timeLimitMs: number;
  /** Speed is full by this many seconds. */
  fullByS: number;
}

export const TENTS_CAMP_LEVELS: Readonly<Record<LogicDec22Level, TentsCampLevel>> = {
  easy: { height: 6, pairs: [7, 8], hidden: 0, gates: 1, hedges: [0, 0], access: 1, person: [0, 4], timeLimitMs: 90_000, fullByS: 45 },
  normal: { height: 9, pairs: [12, 13], hidden: 1 / 3, gates: 1, hedges: [0, 0], access: 2, person: [0, 12], timeLimitMs: 90_000, fullByS: 45 },
  hard: { height: 11, pairs: [16, 17], hidden: 0.5, gates: 2, hedges: [0, 0], access: 2, person: [2, 18], timeLimitMs: 120_000, fullByS: 69 },
  expert: { height: 12, pairs: [17, 18], hidden: 0.5, gates: 1, hedges: [6, 9], access: 2, person: [4, 40], timeLimitMs: 115_000, fullByS: 85 },
};

export const TENTS_CAMP_SCORE = {
  speed: 30,
  clean: 20,
  /** Off the clean camp for each distinct wrong tent square. */
  perWrong: 5,
  /** Unfinished: this × the share of right tents… */
  share: 120,
  /** …plus up to this for how early they were pitched… */
  early: 10,
  /** …less this per wrong tent standing, capped at 130. */
  wrongOff: 10,
} as const;
