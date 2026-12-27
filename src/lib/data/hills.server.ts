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

/** Records one graded play on a sealed hill deal; `tryKey` (its sealed token's SHA-256) for one opened as the week's try. */
export async function recordHillRun(
  client: Db,
  input: { playId: number; game: string; week: string; rule: "best" | "first"; tryKey?: string; now?: string },
): Promise<Result<StoredHillRun | null>> {
  if (input.tryKey !== undefined) {
    const { data, error } = await client.rpc("hill_record_try", {
      p_play_id: input.playId,
      p_game: input.game,
      p_week: input.week,
      p_deal_key: input.tryKey,
      ...(input.now ? { p_now: input.now } : {}),
    });
    return { data: jsonAs<StoredHillRun>(data), error };
  }
  const { data, error } = await client.rpc("hill_record_run", {
    p_play_id: input.playId,
    p_game: input.game,
    p_week: input.week,
    p_rule: input.rule,
    ...(input.now ? { p_now: input.now } : {}),
  });
  return { data: jsonAs<StoredHillRun>(data), error };
}

/** A player's one try on a hill (20261228100000_hill_one_try.sql). */
export interface HillTry {
  game: string;
  week: string;
  user: string;
  /** The SHA-256 of the sealed deal. */
  dealKey: string;
  now: string;
}

/** Opens the week's deal as the player's try: "opened", "again" (its puzzle never showed) or "used". */
export async function openHillTry(client: Db, t: HillTry & { shown: boolean }): Promise<Result<string | null>> {
  return client.rpc("hill_open_try", { p_game: t.game, p_week: t.week, p_user: t.user, p_deal_key: t.dealKey, p_shown: t.shown, p_now: t.now });
}

/** The puzzle of a try has shown and its clock runs. */
export async function startHillTry(client: Db, t: HillTry): Promise<Result<unknown>> {
  return client.rpc("hill_start_try", { p_game: t.game, p_week: t.week, p_user: t.user, p_deal_key: t.dealKey, p_now: t.now });
}

/** Whether the player's try on a hill is used (a run played as a guest is put on the hill first, once they have an account). */
export async function readHillTryUsed(client: Db, t: { game: string; week: string; user: string; now: string }): Promise<Result<boolean | null>> {
  return client.rpc("hill_try_used", { p_game: t.game, p_week: t.week, p_user: t.user, p_now: t.now });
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
