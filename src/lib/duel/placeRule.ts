/**
 * How a round is placed in a room dealt from 24 Dec 2026 (`placeRev: 1` on every puzzle; docs/gameplay/platform-rules.md,
 * "Competition and endings"; Joe, 24 Dec 2026). Places only: no score, total or points table changes.
 *
 * - The Storm keeps its own order (roundRank.ts survivalRank): the longer survival, then the score, then a draw.
 * - A race (Hover, Apex, Downhill, Moon Climb, Orbit, Grappler, Vertigo, Hundred Metres): finishers first, the earlier
 *   verified finish ahead even on a lower score, equal times sharing the place; then the unfinished by their score,
 *   which in every race is their progress.
 * - Every other round: the score. Level on 200, the earlier verified 200 is ahead. Level below 200, the earlier finish
 *   is ahead only when both players completed an objective that ended their play in a game that scores speed. Anything
 *   else level is a draw, equal times included.
 *
 * The time compared is the server's own fact, worked out when the answer is graded (placeFact.server.ts) and stored with
 * the grade as `extra.placeFact`. Only a stamped puzzle's grade carries one, and a round none of whose rows carry one is
 * placed by the code that always placed it: that is what keeps every older room reading exactly as it did.
 */
import type { PuzzleData } from "./types";

export const PLACE_REV = 1;

/** Stamps a new room's puzzle with the placing rule. */
export function stampPlaceRev<T extends PuzzleData>(puzzle: T): T {
  return { ...puzzle, placeRev: PLACE_REV };
}

export function puzzleUsesPlaceRev(puzzle: unknown): boolean {
  return (puzzle as { placeRev?: unknown } | null | undefined)?.placeRev === PLACE_REV;
}

/** A room dealt with the rule (all of its rounds are stamped; a phone holds only the rounds released so far). */
export function roomUsesPlaceRev(puzzles: unknown): boolean {
  return Array.isArray(puzzles) && puzzles.some(puzzleUsesPlaceRev);
}

export interface PlaceFact {
  by: "race" | "survival" | "score";
  /**
   * The verified time: ms into the round that splits level rows (a race: its finish), or null when there is none.
   * Survival: the ticks survived, so more is better.
   */
  at: number | null;
}

/** The fact stored with a grade (`extra.placeFact`), or undefined for every row graded without the stamp. */
export function placeFactOf(extra: unknown): PlaceFact | undefined {
  const fact = (extra as { placeFact?: { by?: unknown; at?: unknown } } | null | undefined)?.placeFact;
  if (!fact || typeof fact !== "object") return undefined;
  const by = fact.by;
  if (by !== "race" && by !== "survival" && by !== "score") return undefined;
  return { by, at: typeof fact.at === "number" && Number.isFinite(fact.at) ? fact.at : null };
}

export interface PlaceRow {
  score: number;
  place?: PlaceFact | undefined;
}

/** True when a round is placed by this rule: any of its rows carries the fact (a player with no answer has none). */
export function placeRound(rows: readonly { place?: PlaceFact | undefined }[]): boolean {
  return rows.some((row) => row.place !== undefined);
}

/** Above 0 when `a` places ahead of `b`, below 0 when behind, 0 for a draw. */
export function placeAhead(a: PlaceRow, b: PlaceRow): number {
  const at = a.place?.at ?? null;
  const bt = b.place?.at ?? null;
  const by = (a.place ?? b.place)?.by;
  if (by === "survival") return (at ?? 0) - (bt ?? 0) || a.score - b.score;
  if (by === "race" && (at !== null || bt !== null)) {
    if (at === null) return -1;
    if (bt === null) return 1;
    return bt - at;
  }
  if (a.score !== b.score) return a.score - b.score;
  return at !== null && bt !== null ? bt - at : 0;
}
