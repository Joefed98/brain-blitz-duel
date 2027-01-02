/** Which of the three room features are open, and to whom (supabase/migrations/20270102150000_room_features.sql). Service role only. */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

export async function readOpenRoomFeatures(client: Db): Promise<Result<{ feature: string }[] | null>> {
  const { data, error } = await client.from("room_features").select("feature").eq("open", true);
  return { data, error };
}

/** The accounts whose rooms they are for: the live door's own list, so there is one list of hosts and not two. */
export async function readFeatureHosts(client: Db): Promise<Result<{ open: boolean; hosts: string[] } | null>> {
  const { data, error } = await client.from("live_door").select("open, hosts").maybeSingle();
  return { data, error };
}

export async function readRoomHost(client: Db, roomId: string): Promise<Result<{ host_user_id: string | null } | null>> {
  const { data, error } = await client.from("duels").select("host_user_id").eq("id", roomId).maybeSingle();
  return { data, error };
}
