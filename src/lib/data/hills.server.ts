/**
 * King of the Hill's data (Stage 7, PR 6; docs/leaderboards.md "King of the Hill"): the service-role functions of
 * supabase/migrations/20261204100000_hills.sql, one call each. Server only. Runs are recorded from the play's stored
 * row (public.practice_plays), never from anything the phone sends; privacy is applied in the SQL for the viewer.
 */

import type { Db, Json } from "./db.server";
import type { Result } from "./rooms.server";

function jsonAs<T>(value: Json | null | undefined): T | null {
  return value === null || value === undefined ? null : (value as unknown as T);
}

/** A stored hill deal's two halves. */
export interface StoredHillDeal {
  pub: Record<string, unknown>;
  priv: Record<string, unknown>;
}

/** A week's stored hill deal, or null when none is stored yet. */
export async function readHillDeal(client: Db, game: string, week: string): Promise<Result<StoredHillDeal | null>> {
  const { data, error } = await client.rpc("hill_read_deal", { p_game: game, p_week: week });
  return { data: jsonAs<StoredHillDeal>(data), error };
}

/** Stores a week's hill deal unless one is stored already; answers the stored one (the first server to deal wins). */
export async function storeHillDeal(client: Db, game: string, week: string, deal: StoredHillDeal): Promise<Result<StoredHillDeal | null>> {
  const { data, error } = await client.rpc("hill_store_deal", {
    p_game: game,
    p_week: week,
    p_pub: deal.pub as unknown as Json,
    p_priv: deal.priv as unknown as Json,
  });
  return { data: jsonAs<StoredHillDeal>(data), error };
}

/** The SQL's answer for a recorded run (snake_case, as built there). */
export interface StoredHillRun {
  counted: boolean;
  reason?: string;
  would_take?: boolean;
  best_set?: boolean;
  king?: boolean;
  crowned?: boolean;
  rank?: number;
}

/** Records one graded play on a sealed hill deal. */
export async function recordHillRun(
  client: Db,
  input: { playId: number; game: string; week: string; rule: "best" | "first"; now?: string },
): Promise<Result<StoredHillRun | null>> {
  const { data, error } = await client.rpc("hill_record_run", {
    p_play_id: input.playId,
    p_game: input.game,
    p_week: input.week,
    p_rule: input.rule,
    ...(input.now ? { p_now: input.now } : {}),
  });
  return { data: jsonAs<StoredHillRun>(data), error };
}

/** The SQL's hill page: the top rows and the viewer's own (rows still carry `pid` for the server's card read). */
export interface StoredHillBoard {
  top: Record<string, unknown>[];
  me: Record<string, unknown> | null;
  total: number;
}

export async function readHillBoard(client: Db, input: { viewer: string; game: string; week: string; top: number }): Promise<Result<StoredHillBoard | null>> {
  const { data, error } = await client.rpc("hill_board", { p_viewer: input.viewer, p_game: input.game, p_week: input.week, p_top: input.top });
  return { data: jsonAs<StoredHillBoard>(data), error };
}

export async function readHillKings(client: Db, input: { viewer: string; week: string }): Promise<Result<{ game: string; row: Record<string, unknown> }[] | null>> {
  const { data, error } = await client.rpc("hill_kings", { p_viewer: input.viewer, p_week: input.week });
  return { data: jsonAs<{ game: string; row: Record<string, unknown> }[]>(data), error };
}
