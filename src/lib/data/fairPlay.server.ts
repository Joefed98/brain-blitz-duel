/**
 * The record of a round's play (`round_play`, `round_commits`; supabase/migrations/20261227100000_round_play_record.sql).
 * Server only: the service-role client.
 */
import type { Db } from "./db.server";
import type { Result } from "./rooms.server";

export interface CommitInput {
  duelId: string;
  userId: string;
  round: number;
  seq: number;
  /** Server time it arrived. */
  at: string;
  answer: string;
  kind: "draft" | "moves";
  latestOnly: boolean;
}

/** Stores one commit; false when the round takes none (over, not theirs, or dealt without the rule). */
export async function commitPlay(client: Db, c: CommitInput): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("commit_play", {
    p_duel: c.duelId,
    p_user: c.userId,
    p_round: c.round,
    p_seq: c.seq,
    p_at: c.at,
    p_answer: c.answer,
    p_kind: c.kind,
    p_latest: c.latestOnly,
  });
  return { data, error };
}

/** Stores the attempts a verdict is asked on (each ended by a comma); false when they go back on ones already kept. `any`: never refused for that. */
export async function commitMoves(client: Db, c: { duelId: string; userId: string; round: number; at: string; moves: string; any: boolean }): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("commit_moves", { p_duel: c.duelId, p_user: c.userId, p_round: c.round, p_at: c.at, p_moves: c.moves, p_any: c.any });
  return { data, error };
}

export interface RoundKey {
  duelId: string;
  gameIndex: number;
  round: number;
}

/** When the round's play began on the server; null when it was never noted. */
export async function readRoundStart(client: Db, k: RoundKey): Promise<Result<string | null>> {
  const { data, error } = await client
    .from("round_play")
    .select("started_at")
    .eq("duel_id", k.duelId)
    .eq("game_index", k.gameIndex)
    .eq("round_number", k.round)
    .maybeSingle();
  return { data: data?.started_at ?? null, error };
}

export interface CommitRow {
  seq: number;
  at_ms: number;
  answer: string;
  kind: string;
}

/** What one player's phone had sent of a round, in its own order. */
export async function readCommits(client: Db, k: RoundKey & { slot: number }): Promise<Result<CommitRow[] | null>> {
  const { data, error } = await client
    .from("round_commits")
    .select("seq, at_ms, answer, kind")
    .eq("duel_id", k.duelId)
    .eq("game_index", k.gameIndex)
    .eq("round_number", k.round)
    .eq("player_slot", k.slot)
    .order("seq", { ascending: true })
    .limit(700);
  return { data, error };
}
