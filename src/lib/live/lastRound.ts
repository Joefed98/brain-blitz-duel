/**
 * The one exception to the dark last round (finalRound.ts): a party room whose host chose to show it (Joe, 24 Dec 2026). Off
 * unless chosen, and never in a rated or tournament room, whatever its settings say. The database keeps the same rule for
 * the live topics (public.room_topic_allowed). Pure.
 *
 * Stored with the room's other settings (roomSettings.ts): `party:room`, and `party:final` for a last round that is shown.
 */
import { PARTY_ROOMS_ON } from "@/config/partyRoomsConfig";
import { checkOverride } from "@/lib/checkOverride";
import { liveDark } from "./finalRound";

export interface PartySettings {
  /** The room's last round may be watched: on the TV, on the race strip, and by players who have finished. */
  showLastRound: boolean;
}

const ROOM = "party:room";
const FINAL = "party:final";

export function encodeParty(party: PartySettings | undefined): string[] {
  return party ? [ROOM, ...(party.showLastRound ? [FINAL] : [])] : [];
}

/** Null for a room that isn't a party room, `party:final` alone included. */
export function readParty(stored: unknown): PartySettings | null {
  return Array.isArray(stored) && stored.includes(ROOM) ? { showLastRound: stored.includes(FINAL) } : null;
}

/** Party rooms on for this server or device: the config, or a check's stand-in (never in production). */
export function partyRoomsOn(): boolean {
  const stand = checkOverride<boolean>("__DUELZ_PARTY_ROOMS__");
  return typeof stand === "boolean" ? stand : PARTY_ROOMS_ON;
}

/** Whether nobody may look on during this round. `match`: a rated or tournament room. */
export function lookingOnDark(room: { selected_categories: unknown }, round: number, roundCount: number, match: boolean): boolean {
  return liveDark(round, roundCount) && (match || !readParty(room.selected_categories)?.showLastRound);
}
