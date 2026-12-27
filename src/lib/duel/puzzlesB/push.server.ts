/** Heave on pushRev 6 (26 Dec 2026, puzzlesB.ts): the shutters' proved boards on a tap-to-walk clock. Server only. */
import { PUSH_WALK_CLOCK_S } from "@/lib/levels/pattern/push.levels";
import { PUZZLES_B_STAMPS, type PuzzlesBLevel } from "../puzzlesB";
import type { PushPuzzleData } from "../types";

export function dealPushB(puzzle: PushPuzzleData, level: PuzzlesBLevel, _seed: number | undefined): PushPuzzleData {
  return { ...puzzle, pushRev: PUZZLES_B_STAMPS.push.rev, timeLimitMs: PUSH_WALK_CLOCK_S[level] * 1000 };
}
