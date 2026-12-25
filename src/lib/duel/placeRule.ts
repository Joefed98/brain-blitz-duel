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
 *
 * `placeRev: 2` (rooms started from 25 Dec 2026; Joe, 25 Dec 2026; a rated match stays on 1) orders a round the same way
 * and changes only what Placings pays for it:
 *
 * - Points once given never change. The points table is the one for the players the game was dealt to (`placeSeats`,
 *   stored with the stamp), and a round is placed among everyone who answered it, whoever has left since. So a player
 *   leaving moves nobody's points: they simply earn nothing more.
 * - No answer, no place and no points. That is a player with no stored answer, or one whose phone sent an empty one at
 *   the buzzer (`PlaceFact.none`). A round nobody answered pays nobody.
 *
 * A `placeRev: 1` room keeps the old way exactly (place-seats-check).
 */
import type { PuzzleData } from "./types";

export const PLACE_REV = 1;
/** Points once given stay given, and no answer earns none. */
export const PLACE_REV_SEATS = 2;

/** Stamps a new room's puzzle with the placing rule. */
export function stampPlaceRev<T extends PuzzleData>(puzzle: T): T {
  return { ...puzzle, placeRev: PLACE_REV };
}

/** Stamps a new room's puzzle with the placing rule and the number of players the game is dealt to. */
export function stampPlaceSeats<T extends PuzzleData>(puzzle: T, seats: number): T {
  return { ...puzzle, placeRev: PLACE_REV_SEATS, placeSeats: seats };
}

export function puzzleUsesPlaceRev(puzzle: unknown): boolean {
  const rev = (puzzle as { placeRev?: unknown } | null | undefined)?.placeRev;
  return rev === PLACE_REV || rev === PLACE_REV_SEATS;
}

/** The players a `placeRev: 2` game was dealt to, or undefined for every older puzzle. */
export function placeSeatsOf(puzzle: unknown): number | undefined {
  const row = puzzle as { placeRev?: unknown; placeSeats?: unknown } | null | undefined;
  return row?.placeRev === PLACE_REV_SEATS && typeof row.placeSeats === "number" && row.placeSeats > 0 ? row.placeSeats : undefined;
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
  /** `placeRev: 2` only: the phone sent an empty answer, which counts as none. */
  none?: true;
}

/** The fact stored with a grade (`extra.placeFact`), or undefined for every row graded without the stamp. */
export function placeFactOf(extra: unknown): PlaceFact | undefined {
  const fact = (extra as { placeFact?: { by?: unknown; at?: unknown } } | null | undefined)?.placeFact;
  if (!fact || typeof fact !== "object") return undefined;
  const by = fact.by;
  if (by !== "race" && by !== "survival" && by !== "score") return undefined;
  return { by, at: typeof fact.at === "number" && Number.isFinite(fact.at) ? fact.at : null, ...((fact as { none?: unknown }).none === true ? { none: true as const } : {}) };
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
