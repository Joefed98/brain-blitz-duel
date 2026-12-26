/**
 * Puzzles B (26 Dec 2026, puzzlesB.ts), server only: the last deal step. A game is dealt again on its new stamp only from
 * the stamp just before it, so every older pinned era keeps its own deal.
 */
import type { GenerateContext } from "./generate.server";
import { isPuzzlesBType, prePuzzlesBPinned, PUZZLES_B_STAMPS, puzzlesBLevel, type PuzzlesBLevel, type PuzzlesBType } from "./puzzlesB";
import { dealBlueprintB } from "./puzzlesB/blueprint.server";
import { dealCodebreakerB } from "./puzzlesB/codebreaker.server";
import { dealPipesB } from "./puzzlesB/pipes.server";
import { dealPushB } from "./puzzlesB/push.server";
import { dealRingsB } from "./puzzlesB/rings.server";
import { dealTrailB } from "./puzzlesB/trail.server";
import type { PuzzleData } from "./types";

/** A game's new deal from its old one: the level, and the room's seed (undefined: a fresh draw from random.ts). */
export type PuzzlesBDeal = (puzzle: never, level: PuzzlesBLevel, seed: number | undefined) => PuzzleData;

const GAMES: Record<PuzzlesBType, PuzzlesBDeal> = {
  blueprint: dealBlueprintB,
  push: dealPushB,
  pipes: dealPipesB,
  rings: dealRingsB,
  codebreaker: dealCodebreakerB,
  trail: dealTrailB,
};

export function dealPuzzlesB(puzzle: PuzzleData, context: GenerateContext): PuzzleData {
  if (prePuzzlesBPinned() || !isPuzzlesBType(puzzle.type)) return puzzle;
  const st = PUZZLES_B_STAMPS[puzzle.type];
  if ((puzzle as unknown as Record<string, unknown>)[st.key] !== st.from) return puzzle;
  return GAMES[puzzle.type](puzzle as never, puzzlesBLevel(context?.level), context?.bankSeed);
}
