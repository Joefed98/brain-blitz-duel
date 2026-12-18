import type { MovesView } from "./moves";
import { MOVES_MAX_CHARS } from "./moves";
import type { PuzzleData } from "./types";

/** Replays one player's moves against the full stored puzzle; null for other types. */
export async function checkPuzzleMoves(puzzle: PuzzleData, rawMoves: unknown, opts: { practice?: boolean } = {}): Promise<MovesView | null> {
  const moves = typeof rawMoves === "string" ? rawMoves.slice(0, MOVES_MAX_CHARS) : "";
  if (puzzle.type === "strikeout") {
    const { checkStrikeoutMoves } = await import("./strikeout.server");
    return { type: "strikeout", ...checkStrikeoutMoves(puzzle, moves) };
  }
  if (puzzle.type === "codeword") {
    const { checkCodewordMoves } = await import("./codeword.server");
    return { type: "codeword", ...checkCodewordMoves(puzzle, moves) };
  }
  if (puzzle.type === "codebreaker") {
    // Codebreaker (Dec 2026): the marks only. The code goes back once it is cracked; out of tries, only in practice (a
    // room's other players may still be playing the same code, so a room learns it at the reveal).
    const { checkCodebreakerMoves } = await import("./codebreaker");
    return { type: "codebreaker", ...checkCodebreakerMoves(puzzle, moves, { revealOnLoss: !!opts.practice }) };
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
