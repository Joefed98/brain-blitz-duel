/**
 * Box Six Killer's levels (`sudokuRev 2`, the Logic redesign, 14 Dec 2026; the gallery's README, Round 1 row 14): the
 * givens are 8, 3, 1 and 0 (Easy, Normal, Hard, Expert); the cages grow and the person-style solver's band steps up
 * (killerSudoku.ts killerPersonSolve: "advanced" counts big cages' combinations, the 21 rule, pointing and pairs;
 * "trials" one-step trials). Every clock is at most 120 s, as every Logic level's. Normal is a level here too: the
 * Killer deal always stamps its own clock. Frozen with the stamp: a retune goes on a new stamp. Shared and pure.
 */
export type KillerLevelName = "easy" | "normal" | "hard" | "expert";

export interface KillerLevelSettings {
  givens: number;
  /** Cage sizes grown, smallest and largest (and how often each, smallest first). */
  sizes: readonly [number, number];
  weights?: readonly number[];
  /** The person-style solver's band: advanced steps and one-step trials, at least and at most. */
  advanced: readonly [number, number];
  trials: readonly [number, number];
  clashes: "live" | "check";
  hideUsed: boolean;
  timeMs: number;
  /** Speed is full when solved within this many seconds of play. */
  fullByS: number;
}

export const KILLER_LEVELS: Readonly<Record<KillerLevelName, KillerLevelSettings>> = {
  easy: { givens: 8, sizes: [2, 3], weights: [3, 2], advanced: [0, 0], trials: [0, 0], clashes: "live", hideUsed: true, timeMs: 120_000, fullByS: 60 },
  normal: { givens: 3, sizes: [2, 4], weights: [3, 3, 1], advanced: [0, 2], trials: [0, 0], clashes: "live", hideUsed: false, timeMs: 120_000, fullByS: 70 },
  hard: { givens: 1, sizes: [2, 4], weights: [2, 3, 2], advanced: [3, 9], trials: [0, 0], clashes: "live", hideUsed: false, timeMs: 120_000, fullByS: 80 },
  expert: { givens: 0, sizes: [2, 5], weights: [2, 3, 3, 1], advanced: [7, 99], trials: [0, 4], clashes: "check", hideUsed: false, timeMs: 120_000, fullByS: 90 },
};

export const KILLER_LEVEL_NAMES: readonly KillerLevelName[] = ["easy", "normal", "hard", "expert"];
