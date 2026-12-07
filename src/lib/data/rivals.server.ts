/**
 * Home's rival line's data (stage 10 PR 10.7; supabase/migrations/20261205130000_rival_line.sql): the two reads the
 * boards don't already give, through the service role, one call each. Server only. The boards themselves are read
 * through src/lib/data/leaderboards.server.ts.
 */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

/** The players (of those given) with a block either way with the viewer. */
export async function readRivalBlocked(client: Db, viewer: string, players: readonly string[]): Promise<Result<Set<string>>> {
  if (!players.length) return { data: new Set(), error: null };
  const { data, error } = await client.rpc("rival_blocked", { p_viewer: viewer, p_players: [...new Set(players)] });
  return { data: new Set(data ?? []), error };
}

/** Before the viewer has played: the friend placed highest on that day's Daily board (id, username and their finished total), or null. */
export async function readDailyFriendNudge(
  client: Db,
  input: { viewer: string; kind: "daily_puzzle" | "daily_arcade"; day: string },
): Promise<Result<{ pid: string; name: string; total: number } | null>> {
  const { data, error } = await client.rpc("daily_friend_nudge", { p_viewer: input.viewer, p_kind: input.kind, p_day: input.day });
  const row = Array.isArray(data) ? data[0] : null;
  return {
    data: row && row.player_id && row.username && Number.isInteger(row.total) ? { pid: row.player_id, name: row.username, total: row.total } : null,
    error,
  };
}
