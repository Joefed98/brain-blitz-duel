/**
 * The door of the three room features (docs/rooms-tv-jan2.md): each open or shut by its own row of the database, and open only to
 * rooms hosted by the accounts on the live door's list (Joe, 2 Jan 2027: only rooms he hosts). Shut, missing or unreadable: nobody.
 */
import type { Db } from "@/lib/data/db.server";
import { readFeatureHosts, readOpenRoomFeatures, readRoomHost } from "@/lib/data/roomFeatures.server";
import { anyFeatureBuilt, featureBuilt, NO_FEATURES, type RoomFeature, type RoomFeatures } from "./features";

/** What rooms hosted by this account have. Always asked afresh, so shutting one needs no deploy. */
export async function featuresForHost(client: Db, host: string | null | undefined): Promise<RoomFeatures> {
  if (!host || !anyFeatureBuilt()) return NO_FEATURES;
  const [{ data: open, error }, { data: door, error: doorError }] = await Promise.all([readOpenRoomFeatures(client), readFeatureHosts(client)]);
  if (error || doorError || !open || !door?.hosts.includes(host)) return NO_FEATURES;
  const has = (feature: RoomFeature): boolean => featureBuilt(feature) && open.some((row) => row.feature === feature);
  return { kinds: has("kinds"), tv: has("tv"), watch: has("watch") };
}

export async function featuresForRoom(client: Db, roomId: string): Promise<RoomFeatures> {
  if (!anyFeatureBuilt()) return NO_FEATURES;
  const { data } = await readRoomHost(client, roomId);
  return featuresForHost(client, data?.host_user_id);
}
