/**
 * Which party games are built (2 Jan 2027, docs/rooms-tv-jan2.md): played live together on the TV, with the phones as the controllers. The
 * three pictures read it: while it is empty a room can only be Classic. Empty here. The games, and the dealing of a Party or Mixed
 * room's rounds, are claude/party-games-build-jan2's (its src/lib/party/catalogue.ts and deal.server.ts, docs/live/party-games.md),
 * and the two meet in this one line: `partyGamesOn()` in place of the empty list.
 */
import { checkOverride } from "@/lib/checkOverride";

const BUILT: readonly string[] = [];

/** The built party games' ids (a check's stand-in, never in production). */
export function partyGames(): readonly string[] {
  const stand = checkOverride<readonly string[]>("__DUELZ_PARTY_GAMES__");
  return Array.isArray(stand) ? stand : BUILT;
}

/** Whether a Party or Mixed room has anything to play. */
export const partyGamesBuilt = (): boolean => partyGames().length > 0;
