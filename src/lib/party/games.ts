/**
 * The party games: played live together on the TV, with the phones as the controllers (2 Jan 2027, docs/rooms-tv-jan2.md). The one list
 * Party and Mixed rooms deal from and the three pictures read. Empty until the first is built, and while it is, a room can only be
 * Classic.
 *
 * Adding one: its PuzzleType at the end, once the server can deal and score it.
 */
import { checkOverride } from "@/lib/checkOverride";
import type { PuzzleType } from "@/lib/duel/types";

export const PARTY_GAMES: readonly PuzzleType[] = [];

/** The built party games (a check's stand-in, never in production). */
export function partyGames(): readonly PuzzleType[] {
  const stand = checkOverride<readonly PuzzleType[]>("__DUELZ_PARTY_GAMES__");
  return Array.isArray(stand) ? stand : PARTY_GAMES;
}

/** Whether a Party or Mixed room has anything to play. */
export const partyGamesBuilt = (): boolean => partyGames().length > 0;
