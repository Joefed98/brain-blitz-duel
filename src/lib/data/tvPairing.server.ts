/** TVs waiting for a room, and the rooms they were given (supabase/migrations/20270102110000_tv_pairings.sql). Service role only. */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

export interface TvPairingRow {
  code: string;
  secret_hash: string;
  created_at: string;
  expires_at: string;
  seen_at: string;
  duel_id: string | null;
  tv_code: string | null;
}

export async function readTvPairing(client: Db, code: string): Promise<Result<TvPairingRow | null>> {
  const { data, error } = await client.from("tv_pairings").select("*").eq("code", code).maybeSingle();
  return { data, error };
}

/** The room's newest pairing, if a TV came to it that way. */
export async function readTvPairingForRoom(client: Db, roomId: string): Promise<Result<TvPairingRow | null>> {
  const { data, error } = await client.from("tv_pairings").select("*").eq("duel_id", roomId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  return { data, error };
}

export async function insertTvPairing(client: Db, row: { code: string; secret_hash: string; expires_at: string }): Promise<Result<null>> {
  const { error } = await client.from("tv_pairings").insert(row);
  return { data: null, error };
}

/** Gives a TV its room, only if it still is as it was read (waiting, or already this room's): two phones at once can't both win. */
export async function claimTvPairing(client: Db, code: string, roomId: string, was: "waiting" | "this", nowIso: string, expiresAt: string): Promise<Result<{ code: string }[] | null>> {
  const row = client.from("tv_pairings").update({ duel_id: roomId, tv_code: null, expires_at: expiresAt }).eq("code", code).gt("expires_at", nowIso);
  const { data, error } = await (was === "waiting" ? row.is("duel_id", null) : row.eq("duel_id", roomId)).select("code");
  return { data, error };
}

export async function setTvPairingCode(client: Db, code: string, roomId: string, tvCode: string): Promise<Result<null>> {
  const { error } = await client.from("tv_pairings").update({ tv_code: tvCode }).eq("code", code).eq("duel_id", roomId);
  return { data: null, error };
}

export async function noteTvPairingSeen(client: Db, code: string, nowIso: string): Promise<void> {
  await client.from("tv_pairings").update({ seen_at: nowIso }).eq("code", code);
}

/** A room's TVs let go: every pairing it holds but `keep`. */
export async function deleteTvPairingsForRoom(client: Db, roomId: string, keep?: string): Promise<Result<null>> {
  const query = client.from("tv_pairings").delete().eq("duel_id", roomId);
  const { error } = await (keep ? query.neq("code", keep) : query);
  return { data: null, error };
}

export async function deleteOldTvPairings(client: Db, nowIso: string): Promise<void> {
  await client.from("tv_pairings").delete().lt("expires_at", nowIso);
}
