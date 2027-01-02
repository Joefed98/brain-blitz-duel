/**
 * How a round can be watched (src/lib/live/look): an arcade game is played again from its input log; a puzzle is the player's own board,
 * where all they see of it is in its inputs (stageState.ts). scripts/watching-board-check.ts plays every puzzle on one phone and holds
 * the watcher's copy to it. One that doesn't come out the same is listed here, and its round says so instead of showing something wrong.
 */
import { LIVE_SCORE_GAMES } from "@/lib/gameFrame/scoreBug";
import { puzzleDef } from "@/lib/duel/catalogue";
import type { PuzzleData, PuzzleType } from "@/lib/duel/types";
import { isLiveRound } from "../attempt/round";

export const UNWATCHED_BOARDS: ReadonlySet<PuzzleType> = new Set<PuzzleType>([]);

export function watchedAs(puzzle: PuzzleData | null | undefined): "arcade" | "board" | null {
  if (!puzzle || isLiveRound(puzzle)) return null;
  const { arcadeRun, category } = puzzleDef(puzzle.type);
  if (arcadeRun || category === "arcade") return LIVE_SCORE_GAMES.has(puzzle.type) ? "arcade" : null;
  return UNWATCHED_BOARDS.has(puzzle.type) ? null : "board";
}
