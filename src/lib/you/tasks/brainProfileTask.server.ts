/**
 * The brain profile's Cron Trigger (stage 10 PR 10.6): every hour the Worker sends the live games' family map and
 * refreshes the median snapshot, the same refresh pg_cron's `brain-profile-refresh` job runs with the map already
 * stored, so it happens with or without pg_cron. Running both does no harm: the database function takes an advisory
 * lock and each run writes the same medians from the same stored data. The schedule is UTC, on rated play's hourly
 * trigger (vite.config.ts, BRAIN_PROFILE_TASKS; Cloudflare's free plan allows 5 Cron Triggers); brain-profile-check
 * compares the two.
 */
import { adminDb } from "@/lib/data/db.server";
import { refreshBrainProfile } from "@/lib/data/brainProfile.server";
import { brainFamilyMap } from "@/lib/you/brainProfile";

/** Hourly, at 23 minutes past (shared with rated:standings). */
export const BRAIN_PROFILE_CRONS = { "you:brain-profile": "23 * * * *" } as const;

export async function runBrainProfileTask(): Promise<{ result: unknown }> {
  const { data, error } = await refreshBrainProfile(await adminDb(), brainFamilyMap());
  if (error) {
    console.warn(`[brain-profile] refresh: ${error.message}`);
    return { result: { ok: false } };
  }
  console.log(`[brain-profile] refresh: ${JSON.stringify(data)}`);
  return { result: { ok: true, refresh: data } };
}
