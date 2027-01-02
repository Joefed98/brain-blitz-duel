/**
 * The one exception to the dark last round (finalRound.ts): a party room, one its host marks as such. It shows its last
 * round, because the TV needs its finale, unless the host turns that off (Joe, 25 Dec 2026). Never in a rated or tournament
 * room, whatever its settings say. The database keeps the same rule for the live topics (public.room_topic_allowed). Pure.
 *
 * Stored with the room's other settings (roomSettings.ts): `party:room`, and `party:dark` when the host turned it off,
 * then `party:mixed` for a Mixed room.
 */
import { PARTY_ROOMS_ON } from "@/config/partyRoomsConfig";
import { checkOverride } from "@/lib/checkOverride";
import { liveDark } from "./finalRound";

export interface PartySettings {
  /** The room's last round may be watched: on the TV, on the race strip, and by players who have finished. */
  showLastRound: boolean;
  /** A Mixed room (2 Jan 2027, src/lib/party/kind.ts): some rounds on the phones, some on the TV. Left out for a Party room. */
  mixed?: true;
}

const ROOM = "party:room";
const DARK = "party:dark";
const MIXED = "party:mixed";

export function encodeParty(party: PartySettings | undefined): string[] {
  return party ? [ROOM, ...(party.showLastRound ? [] : [DARK]), ...(party.mixed ? [MIXED] : [])] : [];
}

/** Null for a room that isn't a party room, `party:dark` alone included. */
export function readParty(stored: unknown): PartySettings | null {
  return Array.isArray(stored) && stored.includes(ROOM) ? { showLastRound: !stored.includes(DARK), ...(stored.includes(MIXED) ? { mixed: true as const } : {}) } : null;
}

/** Party rooms on for this server or device: the config, or a check's stand-in (never in production). */
export function partyRoomsOn(): boolean {
  const stand = checkOverride<boolean>("__DUELZ_PARTY_ROOMS__");
  return typeof stand === "boolean" ? stand : PARTY_ROOMS_ON;
}

/** Whether this room shows its last round: a party room whose host hasn't turned it off. `match`: as below. */
export function lastRoundShown(room: { selected_categories: unknown }, match: boolean): boolean {
  return !match && readParty(room.selected_categories)?.showLastRound === true;
}

/** Whether nobody may look on during this round. `match`: a rated or tournament room. */
export function lookingOnDark(room: { selected_categories: unknown }, round: number, roundCount: number, match: boolean): boolean {
  return liveDark(round, roundCount) && !lastRoundShown(room, match);
}
