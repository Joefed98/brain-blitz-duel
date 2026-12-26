/**
 * The daily ops watch's data (load and safety audit L19, L21 and L23, Dec 2026;
 * supabase/migrations/20261211130200_ops_watch.sql): one read of what needs Joe's eye (open reports, pg_cron jobs) and
 * the rate-limit counter purge, both through the service role. Server only.
 */
import type { Db, Json } from "./db.server";
import type { Result } from "./rooms.server";

/** Open reports (players, reports, the oldest) and each expected pg_cron job's state. */
export async function readOpsWatch(client: Db, expectedJobs: readonly string[]): Promise<Result<Json | null>> {
  const { data, error } = await client.rpc("ops_watch", { p_expected: [...expectedJobs] });
  return { data: data ?? null, error };
}

/** Deletes rate-limit counters whose window began over two days ago; answers how many went. */
export async function purgeRateLimitHits(client: Db): Promise<Result<number>> {
  const { data, error } = await client.rpc("purge_rate_limit_hits");
  return { data: typeof data === "number" ? data : 0, error };
}

/** Earned rewards and finished tournaments still unpaid after `older` (a Postgres interval): how many, since when. */
export async function readRewardsWaiting(client: Db, older: string): Promise<Result<Json | null>> {
  const { data, error } = await client.rpc("rewards_waiting", { p_older: older });
  return { data: data ?? null, error };
}
