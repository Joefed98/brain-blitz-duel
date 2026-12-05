/**
 * The brain profile's data (stage 10 PR 10.6; supabase/migrations/20261205120000_brain_profile.sql): the hourly median
 * snapshot, read and refreshed through the service role, one call each. Server only.
 */
import type { BrainMedian } from "@/lib/you/brainProfile";

import type { Db, Json } from "./db.server";
import type { Result } from "./rooms.server";

/** Every family's row in the snapshot (median null and players 0 where nobody qualifies), and the snapshot's time. */
export async function readBrainMedians(client: Db): Promise<Result<{ rows: BrainMedian[]; refreshedAt: string | null }>> {
  const { data, error } = await client.from("brain_profile_medians").select("family, median, players, refreshed_at");
  if (error) return { data: { rows: [], refreshedAt: null }, error };
  const rows = (data ?? []).map((r) => ({
    family: r.family,
    median: r.median === null ? null : Number(r.median),
    players: r.players,
  }));
  const refreshedAt = (data ?? []).reduce<string | null>((at, r) => (at === null || r.refreshed_at > at ? r.refreshed_at : at), null);
  return { data: { rows, refreshedAt }, error: null };
}

/** The refresh (the Worker's Cron Trigger; pg_cron runs the same with no map). */
export async function refreshBrainProfile(client: Db, families: Record<string, string>): Promise<Result<Json | null>> {
  const { data, error } = await client.rpc("brain_profile_refresh", { p_families: families });
  return { data: data ?? null, error };
}
