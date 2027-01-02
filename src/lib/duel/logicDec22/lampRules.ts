/**
 * Lamplighter with corner lamps (`lampRev 1`, docs/gameplay/games/lightup.md). Every number here is a trial value for Joe's
 * tuning. Dealt puzzles store their own clock and speed line, so a retune never moves a stored round.
 */
import type { LogicDec22Level } from "./live";

export const LAMP_REV_CORNER = 1;

export interface LampLevel {
  height: number;
  walls: readonly [number, number];
  /** Share of the walls that keep a number. */
  numbered: number;
  brackets: number;
  /** Brackets the answer leaves without a lamp. */
  emptyBrackets: number;
  /** The most lamps its answer may need (any number without it). */
  mostLamps?: number;
  /** One-step trials a person-style solver may need. */
  person: readonly [number, number];
  timeLimitMs: number;
  /** Speed is full by this many seconds. */
  fullByS: number;
}

export const LAMP_LEVELS: Readonly<Record<LogicDec22Level, LampLevel>> = {
  easy: { height: 6, walls: [13, 16], numbered: 0.8, brackets: 1, emptyBrackets: 0, person: [0, 4], timeLimitMs: 120_000, fullByS: 45 },
  normal: { height: 10, walls: [20, 25], numbered: 0.6, brackets: 2, emptyBrackets: 0, person: [0, 14], timeLimitMs: 90_000, fullByS: 45 },
  hard: { height: 11, walls: [23, 27], numbered: 0.55, brackets: 3, emptyBrackets: 1, person: [2, 25], timeLimitMs: 120_000, fullByS: 63 },
  expert: { height: 12, walls: [26, 30], numbered: 0.5, brackets: 3, emptyBrackets: 0, person: [3, 40], timeLimitMs: 120_000, fullByS: 78 },
};

/** The level pace's boards (paceRev 1, 2 Jan 2027): fewer squares to light at every level. `fullByS` here is only the time the proof allows a person-style solver; the round's clock and par are levelPace.data.ts's. */
export const LAMP_PACE_LEVELS: Readonly<Record<LogicDec22Level, LampLevel>> = {
  ...LAMP_LEVELS,
  easy: { height: 5, walls: [9, 13], numbered: 0.9, brackets: 1, mostLamps: 8, emptyBrackets: 0, person: [0, 1], timeLimitMs: 120_000, fullByS: 45 },
  normal: { height: 8, walls: [18, 22], numbered: 0.7, brackets: 2, emptyBrackets: 0, person: [0, 8], timeLimitMs: 90_000, fullByS: 45 },
  hard: { height: 10, walls: [22, 26], numbered: 0.6, brackets: 3, emptyBrackets: 1, person: [1, 14], timeLimitMs: 120_000, fullByS: 63 },
  expert: { height: 11, walls: [24, 28], numbered: 0.55, brackets: 3, emptyBrackets: 0, person: [2, 24], timeLimitMs: 120_000, fullByS: 90 },
};

export const LAMP_SCORE = {
  speed: 30,
  clean: 20,
  /** Off the clean bonus for each distinct square that wrongly held a lamp. */
  perWrong: 5,
  /** Unfinished: this × the share of the answer's lamps standing, facing included… */
  share: 120,
  early: 10,
  /** …less this for each other lamp, capped at 130. */
  wrongOff: 5,
} as const;
