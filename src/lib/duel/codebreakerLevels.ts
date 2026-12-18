/**
 * Codebreaker's four levels (Logic, Dec 2026, codebreakerRev 1): plain data, one row a level, listed in GAME_LEVELS
 * (src/lib/levels/gameLevels.ts); the deal stamps `level` off Normal and copies the row's numbers into the stored puzzle,
 * so a later retune never changes a stored round.
 *
 * Pegs, colours, repeats and tries are the signed design page's (docs/mockups/new-games-dec-2026/games/codebreaker.md).
 *
 * `par` is the oracle's WORST case over every possible code from the standard opening (codebreakerOracle.ts; proved for
 * every code by scripts/codebreaker-check.ts): Easy 4, Normal 5, Hard 7, Expert 8. It is one fixed number a level, never
 * one a deal, because a deal's own par would tell a player which codes are still possible before the first try (the
 * code stays server-only, CLAUDE.md rule 5). So 200 is reachable on every deal: the oracle cracks any code within par.
 * The mockup drew one sample deal's count (3, 5, 6, 7); see the PR for the difference.
 *
 * The clock is 120 s or under at every level (Joe, 18 Dec 2026, held by difficulty-check). Speed is full by `fullByMs`.
 */

export type CodebreakerLevelName = "easy" | "normal" | "hard" | "expert";
export const CODEBREAKER_LEVEL_NAMES: readonly CodebreakerLevelName[] = ["easy", "normal", "hard", "expert"];

export interface CodebreakerLevel {
  name: CodebreakerLevelName;
  /** Pegs in the code. */
  pegs: number;
  /** Colours in the tray (the code's colours are drawn from these). */
  colours: number;
  /** Whether the code may repeat a colour. */
  repeats: boolean;
  /** Tries on the board. */
  tries: number;
  /** The tries part is full at par or under (the oracle's worst case, proved for every code). */
  par: number;
  /** The round's clock, ms. */
  timeLimitMs: number;
  /** Speed is full when cracked by this round-clock time, ms. */
  fullByMs: number;
}

export const CODEBREAKER_LEVELS: Readonly<Record<CodebreakerLevelName, CodebreakerLevel>> = {
  easy: { name: "easy", pegs: 3, colours: 4, repeats: false, tries: 7, par: 4, timeLimitMs: 90_000, fullByMs: 30_000 },
  normal: { name: "normal", pegs: 4, colours: 6, repeats: true, tries: 8, par: 5, timeLimitMs: 120_000, fullByMs: 40_000 },
  hard: { name: "hard", pegs: 5, colours: 7, repeats: true, tries: 9, par: 7, timeLimitMs: 120_000, fullByMs: 50_000 },
  expert: { name: "expert", pegs: 6, colours: 8, repeats: true, tries: 9, par: 8, timeLimitMs: 120_000, fullByMs: 60_000 },
};

/** A stored level name (absent = Normal) as the level's row. */
export function codebreakerLevelOf(level: string | null | undefined): CodebreakerLevel {
  return level === "easy" || level === "hard" || level === "expert" ? CODEBREAKER_LEVELS[level] : CODEBREAKER_LEVELS.normal;
}

/** One plain line a level, for the intro and the "?" help (levelAbout.ts). */
export const CODEBREAKER_LEVEL_ABOUT: Readonly<Record<Exclude<CodebreakerLevelName, "normal">, string>> = {
  easy: "3 pegs, 4 colours, no repeats, 7 tries.",
  hard: "5 pegs, 7 colours, repeats allowed, 9 tries.",
  expert: "6 pegs, 8 colours, repeats allowed, 9 tries.",
};
