/**
 * The read-only stand-in for a deleted game's id, split from registerDefinition.ts (speed fix F1, Dec 2026) so the
 * phone's game loader can draw it at once without the help copy (instructions.ts and the arcade sims it imports),
 * which registerDefinition.ts brings in only with a live game's own code.
 */
import type { PuzzleDefinition } from "@/puzzles/types";
import { partyGameDefinition } from "@/puzzles/partyGame";
import { removedGameDefinition } from "@/puzzles/removedGame";
import { isPartyType } from "@/lib/party/catalogue";

import { puzzleInfo } from "./catalogue";
import type { LoadedPuzzleDefinition } from "./registerDefinition";
import type { PuzzleType } from "./types";

const REMOVED_DEFINITIONS = new Map<string, LoadedPuzzleDefinition & Required<Pick<PuzzleDefinition, "roundSummary" | "correctAnswer">>>();

/** The read-only stand-in for a deleted game's id (removedGames.ts): its name and a notice, never a board. A TV party game's (party/): its name and its rules. */
export function removedDefinition(
  type: string,
): LoadedPuzzleDefinition & Required<Pick<PuzzleDefinition, "roundSummary" | "correctAnswer">> {
  let definition = REMOVED_DEFINITIONS.get(type);
  if (!definition) {
    const base = isPartyType(type) ? partyGameDefinition(type) : removedGameDefinition(type);
    const info = puzzleInfo(type as PuzzleType);
    definition = {
      ...base,
      theme: info.theme,
      desktop: info.desktop,
      instructions: base.instructions!,
      retired: true,
      revealMs: info.revealMs,
      roundSummary: base.roundSummary!,
      correctAnswer: base.correctAnswer!,
    };
    REMOVED_DEFINITIONS.set(type, definition);
  }
  return definition;
}
