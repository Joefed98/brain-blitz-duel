/**
 * The door of the three room features (docs/rooms-tv-jan2.md): each open or shut by its own row of the database, and open only to
 * rooms hosted by the accounts on the live door's list (Joe, 2 Jan 2027: only rooms he hosts), while that door is open itself: it is
 * the one off switch for everything live (docs/live/go-live.md). Shut, missing or unreadable: nobody.
 */
import { PARTY_ROOMS_ON } from "@/config/partyRoomsConfig";
import { checkOverride } from "@/lib/checkOverride";
import type { Db } from "@/lib/data/db.server";
import { readFeatureHosts, readOpenRoomFeatures, readRoomHost } from "@/lib/data/roomFeatures.server";
import { anyFeatureBuilt, featureBuilt, NO_FEATURES, type RoomFeature, type RoomFeatures } from "./features";

/** What rooms hosted by this account have. Always asked afresh, so shutting one needs no deploy. */
export async function featuresForHost(client: Db, host: string | null | undefined): Promise<RoomFeatures> {
  if (!host || !anyFeatureBuilt()) return NO_FEATURES;
  const [{ data: open, error }, { data: door, error: doorError }] = await Promise.all([readOpenRoomFeatures(client), readFeatureHosts(client)]);
  if (error || doorError || !open || !door?.open || !door.hosts.includes(host)) return NO_FEATURES;
  const has = (feature: RoomFeature): boolean => featureBuilt(feature) && open.some((row) => row.feature === feature);
  return { kinds: has("kinds"), tv: has("tv"), watch: has("watch") };
}

export async function featuresForRoom(client: Db, roomId: string): Promise<RoomFeatures> {
  if (!anyFeatureBuilt()) return NO_FEATURES;
  const { data } = await readRoomHost(client, roomId);
  return featuresForHost(client, data?.host_user_id);
}

/**
 * Whether rooms hosted by this account may be of a kind, and be dealt as one. A check that stands in party rooms alone
 * (`__DUELZ_PARTY_ROOMS__`, older than this door) stands in the door too; a real build always asks the database.
 */
export async function kindsOpen(client: Db, host: string | null | undefined): Promise<boolean> {
  if (!PARTY_ROOMS_ON && checkOverride("__DUELZ_ROOM_FEATURES__") === undefined) return featureBuilt("kinds");
  return (await featuresForHost(client, host)).kinds;
}
