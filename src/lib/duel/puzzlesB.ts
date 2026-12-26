/**
 * Puzzles B (26 Dec 2026; the roster review's "Change" rows, docs/history/puzzles.md): Blueprint, Heave, Pipeline,
 * Turntable, Codebreaker and Trail each move one number up on their own stamp, with the changed rules, deal and scoring
 * beside the old ones. Older stamps deal, replay and grade exactly as before; `pinPrePuzzlesB(true)` deals them
 * (puzzles-b-legacy-check proves it).
 *
 * This file holds only the switch and the stamps. Each game's trial numbers live in its own file (puzzlesB/<game>.ts).
 */
import { dealPinned, setDealPin } from "./dealEra";

/** Each game's stamp: the number before, and the one dealt now. */
export const PUZZLES_B_STAMPS = {
  blueprint: { key: "blueprintRev", from: 2, rev: 3 },
  push: { key: "pushRev", from: 5, rev: 6 },
  pipes: { key: "pipesRev", from: 6, rev: 7 },
  rings: { key: "ringsRev", from: 6, rev: 7 },
  codebreaker: { key: "codebreakerRev", from: 2, rev: 3 },
  trail: { key: "trailRev", from: 1, rev: 2 },
} as const;

export type PuzzlesBType = keyof typeof PUZZLES_B_STAMPS;
export type PuzzlesBLevel = "easy" | "normal" | "hard" | "expert";
export const PUZZLES_B_TYPES = Object.keys(PUZZLES_B_STAMPS) as PuzzlesBType[];
export const isPuzzlesBType = (type: string): type is PuzzlesBType => Object.hasOwn(PUZZLES_B_STAMPS, type);

export function puzzlesBLevel(level: string | null | undefined): PuzzlesBLevel {
  return level === "easy" || level === "hard" || level === "expert" ? level : "normal";
}

/** Checks written for the stamps before this build deal them; returns the previous setting. */
export function pinPrePuzzlesB(on: boolean): boolean {
  return setDealPin("prePuzzlesB", on);
}

/** True while a check deals the stamps before this build (the help and intro texts follow it). */
export function prePuzzlesBPinned(): boolean {
  return dealPinned("prePuzzlesB");
}

/** True for a stored puzzle of `type` on its 26 Dec 2026 stamp (or later). */
export function usesPuzzlesB(puzzle: unknown, type: PuzzlesBType): boolean {
  const p = puzzle as Record<string, unknown> | null | undefined;
  const st = PUZZLES_B_STAMPS[type];
  const v = p?.[st.key];
  return !!p && p["type"] === type && typeof v === "number" && v >= st.rev;
}

/** False for a saved intro demo of one of the six games on its rules before: the intro shows its still instead. */
export function puzzlesBDemoPlays(type: string, puzzle: unknown): boolean {
  return !isPuzzlesBType(type) || !puzzle || prePuzzlesBPinned() || usesPuzzlesB(puzzle, type);
}
