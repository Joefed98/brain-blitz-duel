/**
 * Comebacks build 1 (18 Dec 2026): the games back from retirement on their signed galleries (draft PR 754). Their
 * signed reveal shows the score "of 200" under the number (reveal B's stacked strip); the rest of the app keeps
 * "points" until reveal B is built for every game.
 */
import type { PuzzleType } from "./types";

export const REVEAL_OF_200_TYPES: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["alleyroll", "bintoss", "bullseye", "swerve"]);

/** The words under the reveal's number: "of 200" for a comeback game, else "point" / "points". */
export function revealScoreLabel(type: PuzzleType | null | undefined, score: number): string {
  if (type && REVEAL_OF_200_TYPES.has(type)) return "of 200";
  return score === 1 ? "point" : "points";
}
