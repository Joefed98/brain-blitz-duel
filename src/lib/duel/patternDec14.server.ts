/**
 * The Pattern redesign's server-only deal changes (patternDec14.ts has the stamps): after a puzzle is moved up to its
 * new stamp, its game's entry here re-deals what the stamp changes (a taller lot, new squares). One entry per game,
 * each between its own comment lines. A game with no entry keeps the stamped puzzle as it is.
 */
import type { PuzzleData, PuzzleType } from "./types";

export const PATTERN_DEC14_VARY: Partial<Record<PuzzleType, (puzzle: PuzzleData) => PuzzleData>> = {
  // ---- Gridlock (unblock)
  // ---- Chroma Lines (flow)
  // ---- Heave (push)
  // ---- end of table
};

export function varyPatternDec14(puzzle: PuzzleData): PuzzleData {
  const vary = PATTERN_DEC14_VARY[puzzle.type as PuzzleType];
  return vary ? vary(puzzle) : puzzle;
}
