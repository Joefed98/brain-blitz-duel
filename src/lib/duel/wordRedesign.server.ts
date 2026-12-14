/**
 * The Word redesign's deal (wordRedesign.ts), server only: each game's new stamp and what that stamp changes in the deal.
 * Runs as the last DEAL_LAYERS layer (generate.server.ts); with the era pinned (`preWordRedesign`) or on any other stamp,
 * the puzzle passes through untouched.
 */
import { redesignStamp, withFirstLetter } from "./wordRedesign";
import type { PuzzleData, StrikeoutPuzzleData } from "./types";

/** Strikeout rev 8: every word's first letter given (every copy), on top of its level's starting letters. */
export function firstLetterStrikeout(puzzle: StrikeoutPuzzleData): StrikeoutPuzzleData {
  const words = puzzle.words ?? [];
  const givens = (puzzle.givens ?? []).map((pattern, i) => withFirstLetter((words[i] ?? "").toUpperCase(), pattern));
  return { ...puzzle, givens };
}

/** The layer: the stamp, then the content its rules change. */
export function dealWordRedesign<T extends PuzzleData>(puzzle: T): T {
  const stamped = redesignStamp(puzzle);
  if (stamped === puzzle) return puzzle;
  switch (stamped.type) {
    case "strikeout":
      return firstLetterStrikeout(stamped) as T;
    default:
      return stamped;
  }
}
