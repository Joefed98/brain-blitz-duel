/**
 * Heave's answer read by its stamp (the Pattern redesign, 14 Dec 2026; patternDec14.ts). pushRev 4 answers are logs
 * with Undos (`Z`), each costing a move; every older stamp's answer is a plain move list and replays exactly as before
 * (replayPush, with no Undos and `counted` = its pushes). Shared by phone and server, pure.
 */
import { decodePushLog, decodePushMoves, pushShutters, replayPush, replayPushLog, type PushLogReplay } from "./push";
import { usesPatternDec14 } from "./patternDec14";
import { usesPuzzlesB } from "./puzzlesB";
import type { PushPuzzleData } from "./types";

/** True on pushRev 4 and later: Undo is kept in the log and costs a move. */
export function pushUndoCosts(puzzle: unknown): boolean {
  return usesPatternDec14(puzzle, "push");
}

/** True on pushRev 6 and later: a tap walks, and Undo takes back a whole push with the walking after it. */
export function pushTapWalks(puzzle: unknown): boolean {
  return usesPuzzlesB(puzzle, "push");
}

type Layout = Pick<PushPuzzleData, "walls" | "targets" | "pusher" | "crates"> & Partial<Pick<PushPuzzleData, "gates" | "goldCrate">>;

/** The stored answer replayed on the stored layout, by the puzzle's stamp. */
export function replayPushAnswer(puzzle: Layout & { type?: string; patternTimingRev?: number }, answer: string): PushLogReplay {
  if (pushUndoCosts(puzzle)) return replayPushLog(puzzle.walls, puzzle.targets, puzzle.pusher, puzzle.crates, decodePushLog(answer, puzzle.patternTimingRev), pushShutters(puzzle), pushTapWalks(puzzle));
  const moves = decodePushMoves(answer);
  const replay = replayPush(puzzle.walls, puzzle.targets, puzzle.pusher, puzzle.crates, moves);
  const kept = replayPushLog(puzzle.walls, puzzle.targets, puzzle.pusher, puzzle.crates, moves).kept;
  return { ...replay, undos: 0, resets: 0, banked: 0, counted: replay.pushes, kept };
}
