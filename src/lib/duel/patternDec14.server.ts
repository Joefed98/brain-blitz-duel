/**
 * The Pattern redesign's server-only deal changes (patternDec14.ts has the stamps): after a puzzle is moved up to its
 * new stamp, its game's entry here re-deals what the stamp changes (a taller lot, new squares). One entry per game,
 * each between its own comment lines. A game with no entry keeps the stamped puzzle as it is.
 */
import { addFlowSquares } from "./flowSquares.server";
import type { PuzzleData, PuzzleType } from "./types";
import { withTallLot } from "./unblock.server";

export const PATTERN_DEC14_VARY: Partial<Record<PuzzleType, (puzzle: PuzzleData) => PuzzleData>> = {
  // ---- Gridlock (unblock): a Hard or Expert board moves to its tall lot (unblock.server.ts withTallLot).
  unblock: withTallLot,
  // ---- Chroma Lines (flow)
  flow: (p) => (p.type === "flow" ? addFlowSquares(p) : p),
  // ---- Heave (push)
  // ---- end of table
};

export function varyPatternDec14(puzzle: PuzzleData): PuzzleData {
  const vary = PATTERN_DEC14_VARY[puzzle.type as PuzzleType];
  return vary ? vary(puzzle) : puzzle;
}
