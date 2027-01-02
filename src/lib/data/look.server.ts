/** Who may look at whom, and telling a player's phone somebody is (supabase/migrations/20270102152000_watching.sql). Service role only. */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

export interface LookAccess {
  ok: boolean;
  outsider?: boolean;
  slot?: number | null;
  reason?: string;
}

/** Whether this account may look on in this room at all: one of its players, or a friend of one. Never a rated or tournament room. */
export async function readLookAccess(client: Db, userId: string, roomId: string): Promise<Result<LookAccess | null>> {
  const { data, error } = await client.rpc("room_look_access", { p_user: userId, p_duel_id: roomId });
  return { data: data && typeof data === "object" && !Array.isArray(data) ? (data as unknown as LookAccess) : null, error };
}

/** Looks at these seats for the next `ms`. The database checks everything again and tells the players' phones itself. */
export async function lookOn(client: Db, userId: string, roomId: string, seats: number[], fresh: boolean, ms: number): Promise<Result<string | null>> {
  const { data, error } = await client.rpc("room_look_on", { p_user: userId, p_duel_id: roomId, p_seats: seats, p_fresh: fresh, p_ms: ms });
  return { data: typeof data === "string" ? data : null, error };
}
