/**
 * Untangle's four levels (Pattern, Dec 2026, untangleRev 1): plain data, one row a level, listed in GAME_LEVELS
 * (src/lib/levels/gameLevels.ts); the deal stamps `level` off Normal and copies the row's numbers into the stored puzzle,
 * so a later retune never changes a stored round.
 *
 * Dots, moved beads, pins and clocks are the signed design page's (docs/mockups/new-games-dec-2026/games/untangle.md): Easy 6
 * dots, 3 moved, no pins, 60 s; Normal 9, 5 moved, 1 pin, 75 s; Hard 12, 7, 2 pins, 90 s; Expert 16, 10, 3 pins, 120 s. The
 * spacing (`sp`, `gp`) is the page's deal's. Speed is full by `fullByMs` (the page's 30 s at Normal).
 */

export type UntangleLevelName = "easy" | "normal" | "hard" | "expert";
export const UNTANGLE_LEVEL_NAMES: readonly UntangleLevelName[] = ["easy", "normal", "hard", "expert"];

export interface UntangleLevel {
  name: UntangleLevelName;
  /** Dots on the board. */
  n: number;
  /** Beads the deal moves out of place (the design page's par): putting them back untangles it. The stored par is the
   *  proved fewest drags, at most this (untangle.server.ts). */
  moved: number;
  /** Steel beads that cannot be dragged (never a par dot). */
  pins: number;
  timeLimitMs: number;
  fullByMs: number;
  /** The crossings the scramble aims the start at (the page's deal's start: 10, 13, 23, 43); at least 1.4 a bead. */
  tangle: number;
  /** The deal's spacing: dots at least sp / √n of the board apart; no line within gp of that past a dot. */
  sp: number;
  gp: number;
}

export const UNTANGLE_LEVELS: Readonly<Record<UntangleLevelName, UntangleLevel>> = {
  easy: { name: "easy", tangle: 10, n: 6, moved: 3, pins: 0, timeLimitMs: 60_000, fullByMs: 20_000, sp: 0.58, gp: 0.36 },
  normal: { name: "normal", tangle: 13, n: 9, moved: 5, pins: 1, timeLimitMs: 75_000, fullByMs: 30_000, sp: 0.58, gp: 0.36 },
  hard: { name: "hard", tangle: 23, n: 12, moved: 7, pins: 2, timeLimitMs: 90_000, fullByMs: 40_000, sp: 0.58, gp: 0.36 },
  expert: { name: "expert", tangle: 43, n: 16, moved: 10, pins: 3, timeLimitMs: 120_000, fullByMs: 55_000, sp: 0.52, gp: 0.3 },
};

/** The level pace (paceRev 1, 2 Jan 2027): more beads, and more of them out of place, on Easy, Normal and Hard. Expert keeps its boards: sixteen beads are the most that fit a thumb. */
export const UNTANGLE_PACE_LEVELS: Readonly<Record<UntangleLevelName, UntangleLevel>> = {
  easy: { ...UNTANGLE_LEVELS.easy, n: 8, moved: 5, tangle: 12 },
  normal: { ...UNTANGLE_LEVELS.normal, n: 12, moved: 8, tangle: 24 },
  hard: { ...UNTANGLE_LEVELS.hard, n: 14, moved: 10, tangle: 34, sp: 0.54, gp: 0.32 },
  expert: UNTANGLE_LEVELS.expert,
};

export function untangleLevelOf(level: string | null | undefined): UntangleLevel {
  return level === "easy" || level === "hard" || level === "expert" ? UNTANGLE_LEVELS[level] : UNTANGLE_LEVELS.normal;
}

/** One plain line a level, for the intro and the "?" help (levelAbout.ts). */
export const UNTANGLE_LEVEL_ABOUT: Readonly<Record<Exclude<UntangleLevelName, "normal">, string>> = {
  easy: `${UNTANGLE_PACE_LEVELS.easy.n} beads, ${UNTANGLE_PACE_LEVELS.easy.moved} out of place, none fixed.`,
  hard: `${UNTANGLE_PACE_LEVELS.hard.n} beads, ${UNTANGLE_PACE_LEVELS.hard.moved} out of place, 2 fixed.`,
  expert: "16 beads, 3 fixed.",
};

/** The fewest drags a deal may need (the generator skips easier ones): 2, and two in five of the beads moved. */
export function untangleMinPar(level: Pick<UntangleLevel, "moved">): number {
  return Math.max(2, Math.ceil(level.moved * 0.4));
}
