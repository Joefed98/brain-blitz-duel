/**
 * The daily ops watch (load and safety audit L19, L21 and L23, Dec 2026): a Cron Trigger task on the 04:37 UTC trigger
 * the practice-deal purge already uses (vite.config.ts OPS_TASKS; Cloudflare's free plan allows 5 Cron Triggers). It
 *  - purges rate-limit counters older than two days (L19; pg_cron's `rate-limit-purge` does the same where installed);
 *  - tells Joe when reports are waiting (L23): one Sentry notice a UK day while any report is open, so Sentry's "new
 *    issue" alert emails him;
 *  - tells Joe when a reward or a finished tournament has waited hours to be paid (the ticks retry them; ranked and
 *    economy fixes T6, 26 Dec 2026), one notice a UK day;
 *  - tells Joe when a pg_cron job is missing, paused or failing (L21), one notice a job a day.
 * Counts and job names only, never a player, name or message. Without the Sentry DSN it only logs. If the watch itself
 * can't run it throws, so Cloudflare's Cron Events list shows the run as failed.
 */
import { adminDb } from "@/lib/data/db.server";
import { purgeRateLimitHits, readOpsWatch, readRewardsWaiting } from "@/lib/data/ops.server";
import { isMissingRelation } from "@/lib/duel/dbError";
import { reportServerError, sendServerNotice } from "@/lib/serverCrash.server";

/** Daily at 04:37 UTC (shared with rated:practice-deals-purge). */
export const OPS_CRONS = { "ops:watch": "37 4 * * *" } as const;

/** The pg_cron jobs the migrations schedule (audit "Joe checks" 7, plus this batch's purge). */
export const EXPECTED_CRON_JOBS = [
  "analytics-retention",
  "account-cleanup",
  "new-guest-purge",
  "chat-retention",
  "push-log-retention",
  "mm-practice-deals",
  "hills-purge",
  "leaderboards-refresh",
  "brain-profile-refresh",
  "rate-limit-purge",
] as const;

type Watch = {
  reports?: { players?: number; reports?: number; oldest?: string | null };
  cron?: { available?: boolean; jobs?: { name: string; state: string; failed?: number; last_message?: string | null }[] };
};

/** The ticks pay what is owed every hour or sooner: past this, something is wrong. */
export const REWARDS_WAITING_AFTER = "6 hours";

/** The UK day, for one Sentry issue a day. */
function ukDay(nowMs: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London" }).format(new Date(nowMs));
}

export type OpsWatchResult = { ok: true; purged: number; openReports: number; jobProblems: string[]; notices: number };

export async function runOpsWatchTask(nowMs = Date.now(), given: { fetcher?: typeof fetch | undefined } = {}): Promise<{ result: OpsWatchResult }> {
  const client = await adminDb();
  const day = ukDay(nowMs);
  let notices = 0;

  const purged = await purgeRateLimitHits(client);
  if (purged.error) {
    console.warn(`[ops] rate-limit purge: ${purged.error.message}`);
    reportServerError(new Error(`rate-limit purge: ${purged.error.message}`), "ops:watch", { now: nowMs, fetcher: given.fetcher });
  }

  const { data, error } = await readOpsWatch(client, EXPECTED_CRON_JOBS);
  if (error || !data) {
    const failure = new Error(`ops watch read failed: ${error?.message ?? "no answer"}`);
    await sendServerNotice(failure.message, "ops:watch", `ops-watch-failed-${day}`, { now: nowMs, fetcher: given.fetcher, level: "error" });
    throw failure;
  }
  const watch = data as Watch;

  const open = Number(watch.reports?.players ?? 0);
  if (open > 0) {
    const reports = Number(watch.reports?.reports ?? 0);
    const oldest = watch.reports?.oldest ? ` (oldest ${String(watch.reports.oldest).slice(0, 10)})` : "";
    const line = `${open} player${open === 1 ? "" : "s"} with open reports, ${reports} report${reports === 1 ? "" : "s"}${oldest}. See moderation.report_queue.`;
    console.warn(`[ops] ${line}`);
    if (await sendServerNotice(line, "ops:reports", `open-reports-${day}`, { now: nowMs, fetcher: given.fetcher })) notices++;
  }

  const waiting = await readRewardsWaiting(client, REWARDS_WAITING_AFTER);
  if (waiting.error && !isMissingRelation(waiting.error)) {
    reportServerError(new Error(`rewards waiting: ${waiting.error.message}`), "ops:watch", { now: nowMs, fetcher: given.fetcher });
  }
  const owed = (waiting.data ?? {}) as { rewards?: number; rewards_oldest?: string | null; events?: number; events_oldest?: string | null };
  if (Number(owed.rewards ?? 0) + Number(owed.events ?? 0) > 0) {
    const since = [owed.rewards_oldest, owed.events_oldest].filter((s): s is string => !!s).sort()[0]?.slice(0, 10) ?? "?";
    const line = `Unpaid for over ${REWARDS_WAITING_AFTER}: ${Number(owed.rewards ?? 0)} rewards, ${Number(owed.events ?? 0)} finished tournaments (oldest ${since}). See public.owed_rewards and public.tournament_events.`;
    console.warn(`[ops] ${line}`);
    if (await sendServerNotice(line, "ops:rewards", `rewards-waiting-${day}`, { now: nowMs, fetcher: given.fetcher, level: "error" })) notices++;
  }

  const jobProblems: string[] = [];
  if (watch.cron?.available === false) {
    jobProblems.push("pg_cron isn't installed");
  } else {
    for (const job of watch.cron?.jobs ?? []) {
      if (job.state === "ok") continue;
      const why =
        job.state === "missing"
          ? "isn't scheduled"
          : job.state === "paused"
            ? "is paused"
            : `failed ${job.failed ?? 1} time${job.failed === 1 ? "" : "s"} in the past day${job.last_message ? `: ${job.last_message}` : ""}`;
      jobProblems.push(`${job.name} ${why}`);
    }
  }
  for (const problem of jobProblems) {
    console.warn(`[ops] scheduled job: ${problem}`);
    const name = problem.split(" ")[0];
    if (await sendServerNotice(`Scheduled job ${problem}.`, "ops:cron", `cron-${name}-${day}`, { now: nowMs, fetcher: given.fetcher, level: "error" })) notices++;
  }

  console.log(`[ops] watch: purged ${purged.data}, open reports ${open}, job problems ${jobProblems.length}`);
  return { result: { ok: true, purged: purged.data, openReports: open, jobProblems, notices } };
}
