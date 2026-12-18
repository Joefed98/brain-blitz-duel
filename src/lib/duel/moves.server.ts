import type { MovesView } from "./moves";
import { MOVES_MAX_CHARS } from "./moves";
import type { PuzzleData } from "./types";

/**
 * Replays one player's moves against the full stored puzzle; null for other types. `elapsedMs` is the round's own clock
 * on the server (Word Thief drips its letters by it; null when the caller has no clock, which shows no letter).
 */
export async function checkPuzzleMoves(puzzle: PuzzleData, rawMoves: unknown, elapsedMs: number | null = null): Promise<MovesView | null> {
  const moves = typeof rawMoves === "string" ? rawMoves.slice(0, MOVES_MAX_CHARS) : "";
  if (puzzle.type === "wordthief") {
    const { checkThiefMoves } = await import("./wordThief.server");
    return checkThiefMoves(puzzle, moves, elapsedMs);
  }
  if (puzzle.type === "strikeout") {
    const { checkStrikeoutMoves } = await import("./strikeout.server");
    return { type: "strikeout", ...checkStrikeoutMoves(puzzle, moves) };
  }
  if (puzzle.type === "codeword") {
    const { checkCodewordMoves } = await import("./codeword.server");
    return { type: "codeword", ...checkCodewordMoves(puzzle, moves) };
  }
  if (puzzle.type === "swapword") {
    const { checkSwapwordMoves } = await import("./swapword.server");
    return { type: "swapword", ...checkSwapwordMoves(puzzle, moves) };
  }
  if (puzzle.type === "bomb" && puzzle.bombInstant) {
    const { checkBombPlan, decodeBombActions, decodeBombConstraints } = await import("./bomb");
    const required = decodeBombActions(puzzle.required ?? puzzle.sequence ?? "");
    const actions = decodeBombActions(moves);
    const replay = checkBombPlan(required, decodeBombConstraints(puzzle.constraints ?? ""), actions);
    return { type: "bomb", live: replay.correctPrefix === actions.length, steps: replay.correctPrefix };
  }
  return null;
}
