import { roomFor, withLongRound } from "./longRound";
import type { MovesView } from "./moves";
import { MOVES_MAX_CHARS } from "./moves";
import type { PuzzleData } from "./types";

/**
 * Replays one player's moves against the full stored puzzle; null for other types. `elapsedMs` is the round's own clock
 * on the server (Word Thief drips its letters by it; null when the caller has no clock, which shows no letter). `opts.practice`:
 * Codebreaker goes back with its code once the tries run out only in practice.
 */
export async function checkPuzzleMoves(
  puzzle: PuzzleData,
  rawMoves: unknown,
  clockOrOpts: number | null | { practice?: boolean } = null,
  /** `noClock`: a no-clock deal's moves, read with that round's longer lists (longRound.ts). */
  optsArg: { practice?: boolean; noClock?: boolean } = {},
): Promise<MovesView | null> {
  // The third argument is the round's clock (Word Thief) or, as Codebreaker's callers pass it, the options.
  const elapsedMs = typeof clockOrOpts === "number" ? clockOrOpts : null;
  const opts = clockOrOpts !== null && typeof clockOrOpts === "object" ? clockOrOpts : optsArg;
  // Each replay below is one synchronous read: a no-clock deal's has that round's room, every other's none.
  const read = <T,>(run: () => T): T => withLongRound(optsArg.noClock === true, run);
  const moves = typeof rawMoves === "string" ? read(() => rawMoves.slice(0, roomFor(MOVES_MAX_CHARS))) : "";
  if (puzzle.type === "wordthief") {
    const { checkThiefMoves } = await import("./wordThief.server");
    return checkThiefMoves(puzzle, moves, elapsedMs);
  }
  if (puzzle.type === "strikeout") {
    const { checkStrikeoutMoves } = await import("./strikeout.server");
    return { type: "strikeout", ...read(() => checkStrikeoutMoves(puzzle, moves)) };
  }
  if (puzzle.type === "codeword") {
    const { checkCodewordMoves } = await import("./codeword.server");
    return { type: "codeword", ...checkCodewordMoves(puzzle, moves) };
  }
  if (puzzle.type === "codebreaker") {
    // Codebreaker (Dec 2026): the marks only. The code goes back once it is cracked; out of tries, only in practice (a
    // room's other players may still be playing the same code, so a room learns it at the reveal).
    const { checkCodebreakerMoves } = await import("./codebreaker");
    return { type: "codebreaker", ...read(() => checkCodebreakerMoves(puzzle, moves, { revealOnLoss: !!opts.practice })) };
  }
  if (puzzle.type === "swapword") {
    const { checkSwapwordMoves } = await import("./swapword.server");
    return { type: "swapword", ...read(() => checkSwapwordMoves(puzzle, moves)) };
  }
  if (puzzle.type === "safe" && puzzle.safeRev) {
    const { slipsOpened } = await import("./logicDec22/safeRules");
    const opened = read(() => slipsOpened(puzzle, moves));
    return { type: "safe", values: (puzzle.slips ?? []).map((_, i) => (opened.includes(i) ? (puzzle.slipValues?.[i] ?? null) : null)) };
  }
  if (puzzle.type === "bomb" && puzzle.bombInstant) {
    const { checkBombPlan, decodeBombActions, decodeBombConstraints } = await import("./bomb");
    const required = decodeBombActions(puzzle.required ?? puzzle.sequence ?? "");
    const actions = read(() => decodeBombActions(moves));
    const replay = checkBombPlan(required, decodeBombConstraints(puzzle.constraints ?? ""), actions);
    return { type: "bomb", live: replay.correctPrefix === actions.length, steps: replay.correctPrefix };
  }
  return null;
}
