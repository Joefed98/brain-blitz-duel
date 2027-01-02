/**
 * Each ranked game's own rating as stored (2 Jan 2027; supabase/migrations/20270102130000_rated_game_ratings.sql;
 * docs/rated/README.md "A rating for every game"). Server only: the tables have no right for anyone else, and only
 * rated_game_apply writes them.
 */
import type { Json } from "@/integrations/supabase/types";

import type { Db } from "./db.server";
import type { RatedMatchResult, RatedPlayerChange } from "./ratings";
import type { Result } from "./rooms.server";

// Not in the generated types yet: called through their names (as rated_week_change is).
type Rpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: Result<unknown>["error"] }>;
const call = (client: Db, fn: string, args: Record<string, unknown>) => (client.rpc as unknown as Rpc).call(client, fn, args);

export interface GameStateRows {
  result: RatedMatchResult;
  outcome: RatedPlayerChange[];
  finished_ms: number;
  /** Stored since counting began. */
  counts: boolean;
  /** Its games are counted already. */
  counted: boolean;
  ratings: {
    player_id: string;
    game: string;
    rating: number;
    rd: number;
    volatility: number;
    matches: number;
    wins: number;
    losses: number;
    draws: number;
    last_ms: number;
    version: number;
  }[];
  pools: { player_id: string; key: "puzzles" | "arcade"; rating: number }[];
}

/** One stored match and what its games need to be rated; null for no such match. */
export async function readGameState(client: Db, matchId: string): Promise<Result<GameStateRows | null>> {
  const { data, error } = await call(client, "rated_game_state", { p_match_id: matchId });
  return { data: error ? null : ((data as GameStateRows | null) ?? null), error };
}

export type GameApplyStatus = "recorded" | "duplicate" | "stale" | "refused";

/** Stores one match's game ratings, all or nothing (the payload's shape is rated_game_apply's comment). */
export async function applyGameRatings(client: Db, payload: Json): Promise<Result<GameApplyStatus | null>> {
  const { data, error } = await call(client, "rated_game_apply", { p: payload });
  return { data: error ? null : ((data as { status: GameApplyStatus } | null)?.status ?? null), error };
}

/** Matches whose games are still to be counted, oldest first. */
export async function readOwedGameMatches(client: Db, limit: number): Promise<Result<string[]>> {
  const { data, error } = await call(client, "rated_game_owed", { p_limit: limit });
  return { data: Array.isArray(data) ? (data as string[]) : [], error };
}

export interface StoredGameRating {
  game: string;
  rating: number;
  matches: number;
  wins: number;
  losses: number;
  draws: number;
}

/** One player's game ratings, and when games began to count. */
export async function readGameRatings(client: Db, userId: string): Promise<Result<{ sinceMs: number | null; games: StoredGameRating[] }>> {
  const { data, error } = await call(client, "rated_game_list", { p_user_id: userId });
  const d = (data ?? {}) as { since_ms?: number | null; games?: StoredGameRating[] };
  return { data: { sinceMs: d.since_ms ?? null, games: d.games ?? [] }, error };
}
