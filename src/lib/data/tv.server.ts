/**
 * The room TV's codes (stage 3, 4 Dec 2026; supabase/migrations/20261204140000_room_tv_codes.sql). Service role only.
 */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

export interface TvCodeRow {
  code: string;
  duel_id: string;
  created_by: string;
  created_at: string;
  /** The TV's last poll and whether its sound was on (20261205100000_room_tv_presence.sql); absent before it. */
  last_seen_at?: string | null;
  sound_on?: boolean | null;
}

/** The room's TV code, if one was made. */
export async function readTvCodeForRoom(client: Db, roomId: string): Promise<Result<TvCodeRow | null>> {
  const { data, error } = await client.from("room_tv_codes").select("*").eq("duel_id", roomId).maybeSingle();
  return { data: (data as TvCodeRow | null) ?? null, error };
}

/** A TV code's row, if it exists. */
export async function readTvCode(client: Db, code: string): Promise<Result<TvCodeRow | null>> {
  const { data, error } = await client.from("room_tv_codes").select("*").eq("code", code).maybeSingle();
  return { data: (data as TvCodeRow | null) ?? null, error };
}

/** Stores a new code for the room. Fails on a code or room already holding one (the unique indexes). */
export async function insertTvCode(client: Db, row: { code: string; duel_id: string; created_by: string }): Promise<Result<TvCodeRow | null>> {
  const { data, error } = await client.from("room_tv_codes").insert(row).select("*").maybeSingle();
  return { data: (data as TvCodeRow | null) ?? null, error };
}

/** Removes the room's code (an old one, before a new one is made). */
export async function deleteTvCodeForRoom(client: Db, roomId: string): Promise<void> {
  await client.from("room_tv_codes").delete().eq("duel_id", roomId);
}

/** Notes the TV's poll and its sound (the TV as the show, 5 Dec 2026). A database without the columns fails quietly. */
export async function noteTvSeen(client: Db, code: string, soundOn: boolean, nowIso: string): Promise<void> {
  await client.from("room_tv_codes").update({ last_seen_at: nowIso, sound_on: soundOn }).eq("code", code);
}
