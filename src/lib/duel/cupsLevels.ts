/**
 * Three Cups' four levels (Dec 2026, cupsRev 1): plain data, one row a level, listed in GAME_LEVELS
 * (src/lib/levels/gameLevels.ts) since the second half; the deal stamps `level` off Normal. Every figure
 * is a starting point; nothing here was tuned toward a target (the kit players' figures are in
 * docs/three-cups-dec-2026.md).
 *
 * Every level's finish (all rounds, at most `allowedErrors` wrong or missed) is out of a guesser's reach: guessing every
 * round finishes less than once in 1,000 runs (`cupsGuessFinishChance`, proved by cups-check). Easy keeps Normal's
 * twelve rounds and two errors for that reason (nine rounds with three errors let a guesser finish 2 % of the time).
 *
 * Each level's round clock is a fixed figure, 120 s or under (Joe, 18 Dec 2026), and its rounds are fitted inside it:
 * the slowest legal run (every pick at the last moment of its 5 s window, the fakes in the slowest rounds they may take)
 * plus a second spare fits the clock (cups-check works the worst case out from this table). Expert was 14 rounds of
 * 5 → 12 swaps (143 s at its slowest); it is 12 rounds of 5 → 11 to fit 120 s.
 *
 * The deal copies its level's numbers into the stored puzzle (cups.server.ts: each round's cups, swaps and swap time,
 * and the errors a finish allows), so the replay reads the stored copy and a later retune never changes a stored run.
 */

export type CupsLevelName = "easy" | "normal" | "hard" | "expert";
export const CUPS_LEVEL_NAMES: readonly CupsLevelName[] = ["easy", "normal", "hard", "expert"];

export interface CupsLevel {
  name: CupsLevelName;
  /** Rounds in a run. */
  rounds: number;
  /** The round (0-based) that adds the 4th cup, and the 5th (null: never). */
  fourthFrom: number | null;
  fifthFrom: number | null;
  /** Real swaps in the first round and the last (a straight line between, rounded). */
  swaps0: number;
  swaps1: number;
  /** One swap's time in the first round and the last, ms (a straight line between: faster each round). */
  swapMs0: number;
  swapMs1: number;
  /** Fake swaps in the run (two cups start to swap and go back), dealt into rounds from `fakesFrom` on. */
  fakes: number;
  fakesFrom: number;
  /** A run finishes with at most this many wrong or missed picks; the next one ends the run (out of misses). */
  allowedErrors: number;
  /** The round's clock, ms: fixed for the level, 120 s or under, the slowest legal run fitted inside it. */
  timeLimitMs: number;
}

export const CUPS_LEVELS: Readonly<Record<CupsLevelName, CupsLevel>> = {
  easy: { name: "easy", rounds: 12, fourthFrom: 6, fifthFrom: null, swaps0: 2, swaps1: 6, swapMs0: 650, swapMs1: 380, fakes: 1, fakesFrom: 4, allowedErrors: 2, timeLimitMs: 115_000 },
  normal: { name: "normal", rounds: 12, fourthFrom: 4, fifthFrom: 8, swaps0: 3, swaps1: 9, swapMs0: 560, swapMs1: 260, fakes: 3, fakesFrom: 3, allowedErrors: 2, timeLimitMs: 120_000 },
  hard: { name: "hard", rounds: 12, fourthFrom: 3, fifthFrom: 7, swaps0: 4, swaps1: 10, swapMs0: 480, swapMs1: 220, fakes: 4, fakesFrom: 2, allowedErrors: 2, timeLimitMs: 120_000 },
  expert: { name: "expert", rounds: 12, fourthFrom: 2, fifthFrom: 6, swaps0: 5, swaps1: 11, swapMs0: 420, swapMs1: 180, fakes: 6, fakesFrom: 2, allowedErrors: 1, timeLimitMs: 120_000 },
};

/** A stored level name (absent = Normal) as the level's row. */
export function cupsLevelOf(level: string | null | undefined): CupsLevel {
  return level === "easy" || level === "hard" || level === "expert" ? CUPS_LEVELS[level] : CUPS_LEVELS.normal;
}

/** One plain line a level, for the intro and the "?" help (levelAbout.ts). */
export const CUPS_LEVEL_ABOUT: Readonly<Record<CupsLevelName, string>> = {
  easy: "Twelve rounds, slower and fewer swaps, a 4th cup from round 7 and one fake.",
  normal: "Twelve rounds, a 4th cup from round 5 and a 5th from round 9.",
  hard: "Twelve rounds, more and faster swaps, the extra cups sooner.",
  expert: "Twelve rounds, five cups from round 7, the fastest swaps and the most fakes.",
};
