/**
 * The three things that wait behind a switch each (2 Jan 2027, docs/rooms-tv-jan2.md): the kind of room, Connect a TV, and watching
 * a match. Two locks on each: this build has it (src/config), and the database's door lets the room's host in (door.server.ts).
 * With the switch off nothing is asked and nothing is drawn.
 */
import { TV_PAIRING_ENABLED } from "@/config/tvPairingConfig";
import { WATCHING_ENABLED } from "@/config/watchingConfig";
import { checkOverride } from "@/lib/checkOverride";
import { partyRoomsOn } from "@/lib/live/lastRound";

export const ROOM_FEATURES = ["kinds", "tv", "watch"] as const;
export type RoomFeature = (typeof ROOM_FEATURES)[number];
export type RoomFeatures = Readonly<Record<RoomFeature, boolean>>;

export const NO_FEATURES: RoomFeatures = { kinds: false, tv: false, watch: false };

/** Whether this build, on the phone or the server, has it at all (a check's stand-in, never in production). */
export function featureBuilt(feature: RoomFeature): boolean {
  const stand = checkOverride<readonly string[]>("__DUELZ_ROOM_FEATURES__");
  if (Array.isArray(stand)) return stand.includes(feature);
  return feature === "kinds" ? partyRoomsOn() : feature === "tv" ? TV_PAIRING_ENABLED : WATCHING_ENABLED;
}

export const anyFeatureBuilt = (): boolean => ROOM_FEATURES.some(featureBuilt);
