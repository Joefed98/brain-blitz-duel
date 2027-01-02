/**
 * Exact's agreed gameplay (docs/gameplay/games/target.md, 22 Dec 2026), `exactParRev` 2: the same game with better deals
 * and one par for the whole round. Every target takes several different sums, its shortest one rewards making a useful
 * factor first (Normal's and every last target), and a person-like solver reaches it. The fewest-steps points compare
 * the round's steps in total with its pars in total. Shared by phone and server, pure; the deals are exactRounds.server.ts.
 */
import type { Level } from "../levels/levels";
import { levelPaceLive } from "./levelPace";

export const EXACT_REV_ROUNDS = 2;

/* ---- Trial numbers (Joe's tuning) ---- */
/** Speed points, full when the last target is made within the level's `fullByS`. */
export const EXACT_ROUNDS_SPEED = 30;
/** Fewest-steps points: all at the summed par, evenly to 0 at twice it. */
export const EXACT_ROUNDS_PAR = 20;

/** A bank board of six small numbers needs at least this many different last steps. */
export const EXACT_BANK_WAYS = 2;

export interface ExactTargetRule {
  /** Large numbers (25, 50, 75, 100) on the rack, lowest and highest. */
  large: readonly [number, number];
  target: readonly [number, number];
  /** The fewest numbers a sum needs, lowest and highest. */
  tiles: readonly [number, number];
  /** At least this many different last steps reach the target ("several possible expressions"). */
  ways: number;
  /** A shortest sum multiplies by a number made on the way (a manufactured factor). */
  factor?: boolean;
}

export interface ExactRoundsLevel {
  clockS: number;
  fullByS: number;
  /** The targets in play order; `bank` is a board from the proved bank of six small numbers (targetExpertBank.server.ts). */
  targets: readonly (ExactTargetRule | "bank")[];
}

export const EXACT_ROUNDS_LEVELS: Record<Level, ExactRoundsLevel> = {
  easy: { clockS: 75, fullByS: 30, targets: [{ large: [2, 2], target: [20, 99], tiles: [2, 3], ways: 2 }] },
  normal: { clockS: 75, fullByS: 30, targets: [{ large: [1, 2], target: [101, 999], tiles: [5, 5], ways: 4, factor: true }] },
  hard: {
    clockS: 100,
    fullByS: 55,
    targets: [
      { large: [1, 2], target: [101, 300], tiles: [3, 4], ways: 6 },
      { large: [1, 1], target: [300, 999], tiles: [6, 6], ways: 3, factor: true },
    ],
  },
  expert: {
    clockS: 120,
    fullByS: 88,
    targets: [
      { large: [1, 2], target: [101, 999], tiles: [5, 5], ways: 4 },
      { large: [1, 2], target: [101, 999], tiles: [5, 5], ways: 4, factor: true },
      "bank",
    ],
  },
};

/**
 * The level pace's rounds (levelPace.ts, `paceRev` 1, 2 Jan 2027): Hard's second target takes five numbers and Expert is one
 * target that takes all six, so a good player can finish inside the clock. Easy and Normal are the 22 Dec rounds.
 */
export const EXACT_PACE_LEVELS: Record<Level, ExactRoundsLevel> = {
  ...EXACT_ROUNDS_LEVELS,
  hard: {
    clockS: 100,
    fullByS: 55,
    targets: [
      { large: [2, 2], target: [20, 99], tiles: [2, 3], ways: 2 },
      { large: [1, 2], target: [300, 999], tiles: [5, 5], ways: 4, factor: true },
    ],
  },
  expert: { clockS: 120, fullByS: 88, targets: [{ large: [1, 1], target: [300, 999], tiles: [6, 6], ways: 3, factor: true }] },
};

/** The rounds dealt now. */
export const exactRoundsLevels = (): Record<Level, ExactRoundsLevel> => (levelPaceLive() ? EXACT_PACE_LEVELS : EXACT_ROUNDS_LEVELS);

/** An Exact round on this stamp. */
export function exactRoundsDealt(puzzle: unknown): boolean {
  const p = puzzle as { type?: string; exactParRev?: number } | null;
  return !!p && p.type === "target" && (p.exactParRev ?? 0) >= EXACT_REV_ROUNDS;
}
