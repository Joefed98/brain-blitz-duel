/**
 * The ranked sweep's Cron Trigger work (docs/rated/README.md "Settling with nobody there"): every 5 minutes, on the
 * tournaments' trigger, finished matches still unsettled are settled as a returning phone would settle them
 * (settleFinishedMatches). A plain function, so a check can run it without the Worker.
 */
import { adminDb } from "@/lib/data/db.server";
import { flushAnalytics } from "@/lib/data/events.server";

/** The schedule (UTC), as nitro writes it into wrangler.json (vite.config.ts; reliability-ranked-check compares them). */
export const RATED_SETTLE_CRON = "*/5 * * * *";

export async function runRatedSettleTask(): Promise<{ result: unknown }> {
  const { settleFinishedMatches } = await import("../rated.server");
  const result = await settleFinishedMatches(await adminDb(), Date.now());
  await flushAnalytics();
  if (result.found) console.log(`[rated] sweep: ${result.settled} of ${result.found} finished matches settled`);
  return { result };
}
