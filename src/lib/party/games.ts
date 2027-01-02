/**
 * Which party games are built (2 Jan 2027, docs/rooms-tv-jan2.md): played live together on the TV, with the phones as the controllers. The
 * three pictures read it: while it is empty, as in the repo, a room can only be Classic. The games are catalogue.ts's, and the
 * dealing of a Party or Mixed room's rounds deal.server.ts's (docs/live/party-games.md).
 */
import { checkOverride } from "@/lib/checkOverride";
import { partyGamesOn } from "./catalogue";

/** The built party games' ids (a check's stand-in, never in production). */
export function partyGames(): readonly string[] {
  const stand = checkOverride<readonly string[]>("__DUELZ_PARTY_GAMES__");
  return Array.isArray(stand) ? stand : partyGamesOn();
}

/** Whether a Party or Mixed room has anything to play. */
export const partyGamesBuilt = (): boolean => partyGames().length > 0;
