/**
 * Rewards a failed write left owed (server reliability, 24 Dec 2026;
 * supabase/migrations/20261224100400_owed_rewards.sql): written, listed and taken off once paid. What each kind means
 * and how it is paid is src/lib/economy/owedRewards.server.ts. Server only.
 */
import { asJson, type Db, type Tables } from "./db.server";
import type { Result } from "./rooms.server";

export type OwedRewardRow = Tables<"owed_rewards">;

/** Writes one owed reward, once per key (false: the player has no account). */
export async function insertOwedReward(
  client: Db,
  input: { userId: string; key: string; kind: string; what: unknown },
): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("owe_reward", {
    p_user_id: input.userId,
    p_key: input.key,
    p_kind: input.kind,
    p_what: asJson(input.what),
  });
  return { data: typeof data === "boolean" ? data : null, error };
}

/** What is owed, oldest first: one player's, or (no player) everyone's. */
export async function readOwedRewards(
  client: Db,
  input: { userId?: string; kinds: readonly string[]; limit: number },
): Promise<Result<OwedRewardRow[]>> {
  let query = client.from("owed_rewards").select("*").in("kind", [...input.kinds]);
  if (input.userId) query = query.eq("user_id", input.userId);
  const { data, error } = await query.order("created_at", { ascending: true }).limit(input.limit);
  return { data: data ?? [], error };
}

/** Whether one reward is still owed. */
export async function readOwes(client: Db, input: { userId: string; kind: string; key: string }): Promise<Result<boolean>> {
  const { data, error } = await client.from("owed_rewards").select("key").eq("user_id", input.userId).eq("kind", input.kind).eq("key", input.key).limit(1);
  return { data: (data ?? []).length > 0, error };
}

export async function deleteOwedReward(client: Db, row: Pick<OwedRewardRow, "user_id" | "kind" | "key">): Promise<Result<boolean | null>> {
  const { data, error } = await client.rpc("owed_reward_paid", { p_user_id: row.user_id, p_kind: row.kind, p_key: row.key });
  return { data: typeof data === "boolean" ? data : null, error };
}
