/**
 * Which games a deal may draw from (roster moves, 26 Dec 2026; docs/roster-moves-dec26.md). Every deal (rooms, Ranked, the
 * Daily, tournaments, friend challenges) reads its games here; lists a player browses (Practice, the Games page) read
 * catalogue.ts `typesInCategory`, which keeps the practice only games.
 *
 * The `preRosterMoves` era (dealEra.ts, checks only) gives the pools as they stood before the moves: the practice only
 * games and Slider dealt, and nothing left out of Ranked.
 */
import { RANKED_OUT_TYPES, allTypesInCategory, isDealt, isPlayable } from "./catalogue";
import { dealPinned } from "./dealEra";
import type { PuzzleCategory, PuzzleType } from "./types";

/** Retired by these moves, so the era before them still deals it. */
const RETIRED_BY_MOVES: PuzzleType = "wordslide";

/** True for a game new rounds may be dealt from. */
export function inDealPool(type: PuzzleType): boolean {
  return dealPinned("preRosterMoves") ? isPlayable(type) || type === RETIRED_BY_MOVES : isDealt(type);
}

/** True for a game Ranked may deal: in the deal, and not left out of Ranked alone. */
export function inRankedPool(type: PuzzleType): boolean {
  return inDealPool(type) && (dealPinned("preRosterMoves") || !RANKED_OUT_TYPES.has(type));
}

/** A category's games a deal may draw, in the catalogue's order. */
export function dealtTypesInCategory(category: PuzzleCategory): PuzzleType[] {
  return allTypesInCategory(category).filter(inDealPool);
}
