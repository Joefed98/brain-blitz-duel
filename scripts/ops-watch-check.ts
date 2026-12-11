/**
 * ops-watch-check (load and safety audit L19, L21 and L23, Dec 2026): the daily ops:watch task
 * (src/lib/ops/tasks/opsWatchTask.server.ts, 20261211130200_ops_watch.sql) and the two Worker tasks that used to swallow
 * their errors.
 *
 * What it proves, on a local PostgreSQL 16 with every migration applied and the PostgREST stand-in
 * (scripts/server-fn-harness.ts), with a stand-in Sentry on 127.0.0.1:
 * - the schedule: ops:watch on the 04:37 trigger in vite.config.ts, as OPS_CRONS says, with five Cron Triggers at most;
 * - L19: rate-limit counters whose window began over two days ago are deleted, live ones kept;
 * - L23: with a report open, one notice a UK day (fingerprint open-reports-<day>) with counts only, never the reported
 *   player, a name or the message; with none open, no notice;
 * - L21: pg_cron not installed is reported; with a stand-in cron schema, a missing, a paused and a failing job are each
 *   reported (the error's first line), a healthy one isn't;
 * - a watch that can't read throws (so Cloudflare's Cron Events show a failed run) after an error notice;
 * - the leaderboards and brain-profile refresh tasks throw on a database error (they returned success before);
 * - phones can't call ops_watch or purge_rate_limit_hits; without the DSN nothing is sent.
 *
 * Needs the PostgreSQL 16 binaries. Without them it fails on CI and prints a NOTE locally. No browser.
 */
import { readFileSync } from "node:fs";

import { setCheckOverride } from "../src/lib/checkOverride";
import { SERVICE_KEY, postgresBin, startLocalDb, startRestServer, type LocalDb, type RestServer } from "./server-fn-harness";

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): void {
  if (ok) passes++;
  else failures.push(label);
  if (!ok) console.log(`FAIL ${label}`);
}

if (!postgresBin()) {
  if (process.env.CI) {
    console.log("FAIL ops-watch-check: no PostgreSQL binaries on CI");
    process.exit(1);
  }
  console.log("NOTE ops-watch-check: no PostgreSQL binaries here; skipped");
  process.exit(0);
}

type Event = Record<string, unknown> & { exception?: { values?: { value?: string }[] }; fingerprint?: string[]; level?: string };
const received: Event[] = [];
const sentry = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(req) {
    const [, , event] = (await req.text()).split("\n");
    try {
      received.push(JSON.parse(event!) as Event);
    } catch {
      /* nothing */
    }
    return new Response("{}");
  },
});
const DSN = `http://checkpublickey@127.0.0.1:${sentry.port}/42`;
const text = (e: Event) => e.exception?.values?.[0]?.value ?? "";

let db: LocalDb | null = null;
let rest: RestServer | null = null;
const saved = { url: process.env["SUPABASE_URL"], role: process.env["SUPABASE_SERVICE_ROLE_KEY"] };
try {
  // The schedule.
  const vite = readFileSync("vite.config.ts", "utf8");
  const { OPS_CRONS, EXPECTED_CRON_JOBS, runOpsWatchTask } = await import("../src/lib/ops/tasks/opsWatchTask.server");
  const crash = await import("../src/lib/serverCrash.server");
  const cron = OPS_CRONS["ops:watch"];
  check(
    vite.includes(`"${cron}": ["ops:watch"]`) && vite.includes('"ops:watch": { handler: fileURLToPath(new URL("./src/lib/ops/tasks/opsWatch.task.ts"') && /BRAIN_PROFILE_TASKS\), OPS_TASKS\)/.test(vite),
    `schedule: ops:watch runs at "${cron}" (vite.config.ts and OPS_CRONS agree)`,
  );
  const crons = new Set([...vite.matchAll(/^\s+"([0-9*/, -]+)": \[/gm)].map((m) => m[1]));
  check(crons.size <= 5, `schedule: ${crons.size} Cron Triggers in all, within the free plan's 5 (${[...crons].join(" | ")})`);
  check(EXPECTED_CRON_JOBS.includes("rate-limit-purge") && EXPECTED_CRON_JOBS.includes("analytics-retention"), "schedule: the watch expects this batch's purge and analytics-retention");

  db = startLocalDb("ops-watch-");
  check(db.failed === null, `every migration applies (${JSON.stringify(db.failed)})`);
  const q = (sql: string): string => {
    const out = db!.psql(sql);
    if (!out.ok) throw new Error(`psql: ${out.err}`);
    return out.out;
  };
  rest = await startRestServer(db.socketDir);
  process.env["SUPABASE_URL"] = rest.url;
  process.env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY;

  check(
    q(`SELECT bool_or(has_function_privilege(r, 'public.ops_watch(text[])', 'EXECUTE') OR has_function_privilege(r, 'public.purge_rate_limit_hits()', 'EXECUTE')) FROM unnest(ARRAY['anon', 'authenticated']) r`) === "f",
    "phones can't call ops_watch or purge_rate_limit_hits",
  );

  // L19: the purge.
  q(`INSERT INTO public.rate_limit_hits (user_id, bucket, window_start, hits) VALUES
       ('00000000-0000-4000-8000-000000000901', 'ip-report', now() - interval '3 days', 4),
       ('00000000-0000-4000-8000-000000000902', 'report', now() - interval '49 hours', 2),
       ('00000000-0000-4000-8000-000000000903', 'ip-public-read', now() - interval '23 hours', 9),
       ('00000000-0000-4000-8000-000000000904', 'daily-share', now() - interval '20 minutes', 1)`);
  setCheckOverride("__DUELZ_BETA_CONFIG__", { SENTRY_DSN: "" });
  crash.resetServerCrash();
  const quiet = await runOpsWatchTask(Date.parse("2026-12-11T04:37:00Z"));
  check(quiet.result.purged === 2, `L19: counters from over two days ago are purged (${quiet.result.purged})`);
  check(
    q(`SELECT string_agg(bucket, ',' ORDER BY bucket) FROM public.rate_limit_hits WHERE user_id::text LIKE '%00090_'`) === "daily-share,ip-public-read",
    "L19: counters in a live window (up to a day long) are kept",
  );
  check(quiet.result.openReports === 0 && crash.serverCrashLog().length === 0, "without the DSN and with no report open, nothing is sent");
  check(quiet.result.jobProblems.join() === "pg_cron isn't installed", `L21: no pg_cron here is a problem to report (${quiet.result.jobProblems.join("; ")})`);

  // L23: an open report.
  setCheckOverride("__DUELZ_BETA_CONFIG__", { SENTRY_DSN: DSN });
  crash.resetServerCrash();
  received.length = 0;
  q(`INSERT INTO public.room_reports (reporter_user_id, reported_user_id, reason, message_text, reported_name, uk_day, created_at)
       VALUES ('00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000912', 'abusive_chat', 'SECRETWORDS', 'SecretName', current_date, '2026-12-09T20:00:00Z'),
              ('00000000-0000-4000-8000-000000000913', '00000000-0000-4000-8000-000000000912', 'offensive_name', 'SECRETWORDS', 'SecretName', current_date, '2026-12-10T20:00:00Z'),
              ('00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000914', 'cheating', NULL, 'Other', current_date, now())`);
  q(`INSERT INTO public.room_reports (reporter_user_id, reported_user_id, reason, uk_day, resolved_at)
       VALUES ('00000000-0000-4000-8000-000000000911', '00000000-0000-4000-8000-000000000915', 'abusive_chat', current_date, now())`);
  const day1 = Date.parse("2026-12-11T04:37:00Z");
  const run1 = await runOpsWatchTask(day1);
  const reportNotice = received.find((e) => (e.fingerprint ?? [])[0] === "open-reports-2026-12-11");
  check(run1.result.openReports === 2 && !!reportNotice, `L23: open reports send one notice for the day (${JSON.stringify(received.map((e) => e.fingerprint))})`);
  check(
    !!reportNotice && text(reportNotice) === "2 players with open reports, 3 reports (oldest 2026-12-09). See moderation.report_queue." && reportNotice.level === "warning",
    `L23: the notice is counts only (${reportNotice ? text(reportNotice) : "none"})`,
  );
  const whole = JSON.stringify(received);
  check(!/SECRET|Other|000000000912|000000000911/.test(whole), "L23: no reported player, name, reporter or message in anything sent");
  await runOpsWatchTask(day1 + 60 * 60_000);
  const sameDay = received.filter((e) => String((e.fingerprint ?? [])[0]).startsWith("open-reports"));
  check(
    sameDay.length >= 1 && sameDay.every((e) => (e.fingerprint ?? [])[0] === "open-reports-2026-12-11"),
    "L23: a second run the same day joins the same Sentry issue (so no second email)",
  );
  crash.resetServerCrash();
  await runOpsWatchTask(Date.parse("2026-12-12T04:37:00Z"));
  check(received.some((e) => (e.fingerprint ?? [])[0] === "open-reports-2026-12-12"), "L23: the next day while reports stay open, a new notice (a new Sentry issue, so a new email)");
  q(`UPDATE public.room_reports SET resolved_at = now()`);
  crash.resetServerCrash();
  received.length = 0;
  const cleared = await runOpsWatchTask(Date.parse("2026-12-13T04:37:00Z"));
  check(cleared.result.openReports === 0 && !received.some((e) => String((e.fingerprint ?? [])[0]).startsWith("open-reports")), "L23: no notice once every report is resolved");

  // L21: pg_cron's jobs, on a stand-in cron schema with the columns pg_cron has.
  q(`CREATE SCHEMA cron;
     CREATE TABLE cron.job (jobid bigint PRIMARY KEY, jobname text, schedule text, command text, active boolean NOT NULL DEFAULT true);
     CREATE TABLE cron.job_run_details (runid bigserial PRIMARY KEY, jobid bigint, status text, return_message text, start_time timestamptz, end_time timestamptz)`);
  const jobs = EXPECTED_CRON_JOBS.filter((j) => j !== "hills-purge");
  q(`INSERT INTO cron.job (jobid, jobname, active) SELECT i, j, j <> 'chat-retention' FROM unnest(ARRAY[${jobs.map((j) => `'${j}'`).join(",")}]) WITH ORDINALITY AS t(j, i)`);
  const accountJob = jobs.indexOf("account-cleanup") + 1;
  const leaderJob = jobs.indexOf("leaderboards-refresh") + 1;
  q(`INSERT INTO cron.job_run_details (jobid, status, return_message, start_time, end_time) VALUES
       (${accountJob}, 'failed', E'ERROR:  relation "x" does not exist\\nCONTEXT: more', now() - interval '2 hours', now() - interval '2 hours'),
       (${accountJob}, 'failed', 'ERROR:  again', now() - interval '1 hour', now() - interval '1 hour'),
       (${leaderJob}, 'failed', 'ERROR:  old', now() - interval '3 days', now() - interval '3 days'),
       (${leaderJob}, 'succeeded', '1 row', now() - interval '5 minutes', now() - interval '5 minutes')`);
  crash.resetServerCrash();
  received.length = 0;
  const jobsRun = await runOpsWatchTask(Date.parse("2026-12-14T04:37:00Z"));
  const problems = jobsRun.result.jobProblems.sort();
  check(
    problems.join(" | ") === ["account-cleanup failed 2 times in the past day: ERROR:  again", "chat-retention is paused", "hills-purge isn't scheduled"].join(" | "),
    `L21: a failing, a paused and a missing job are reported, healthy and long-ago-failed ones aren't (${problems.join(" | ")})`,
  );
  check(
    ["cron-account-cleanup-2026-12-14", "cron-chat-retention-2026-12-14", "cron-hills-purge-2026-12-14"].every((f) => received.some((e) => (e.fingerprint ?? [])[0] === f && e.level === "error")),
    "L21: each problem is its own notice a day, at error level",
  );

  // A watch that can't read: an error notice, then the run fails.
  q(`REVOKE EXECUTE ON FUNCTION public.ops_watch(text[]) FROM service_role`);
  crash.resetServerCrash();
  received.length = 0;
  const failed = await runOpsWatchTask(Date.parse("2026-12-15T04:37:00Z")).then(() => "ran", (e: Error) => e.message);
  q(`GRANT EXECUTE ON FUNCTION public.ops_watch(text[]) TO service_role`);
  check(/ops watch read failed/.test(failed), `a watch that can't read fails the run (${failed})`);
  check(received.some((e) => (e.fingerprint ?? [])[0] === "ops-watch-failed-2026-12-15"), "…after sending an error notice");

  // L21: the two tasks that returned success on a failure.
  const { runLeaderboardRefreshTask } = await import("../src/lib/leaderboards/tasks/refreshTask.server");
  const { runBrainProfileTask } = await import("../src/lib/you/tasks/brainProfileTask.server");
  check((await runLeaderboardRefreshTask().then((r) => (r.result as { ok?: boolean }).ok, () => "threw")) === true, "L21: the leaderboards refresh still runs");
  check((await runBrainProfileTask().then((r) => (r.result as { ok?: boolean }).ok, () => "threw")) === true, "L21: the brain-profile refresh still runs");
  q(`REVOKE EXECUTE ON FUNCTION public.leaderboard_refresh() FROM service_role;
     REVOKE EXECUTE ON FUNCTION public.brain_profile_refresh(jsonb) FROM service_role`);
  crash.resetServerCrash();
  received.length = 0;
  const lb = await runLeaderboardRefreshTask().then(() => "ran", (e: Error) => e.message);
  const bp = await runBrainProfileTask().then(() => "ran", (e: Error) => e.message);
  q(`GRANT EXECUTE ON FUNCTION public.leaderboard_refresh() TO service_role;
     GRANT EXECUTE ON FUNCTION public.brain_profile_refresh(jsonb) TO service_role`);
  check(/leaderboards refresh failed/.test(lb) && /brain profile refresh failed/.test(bp), `L21: a failed refresh fails the run (${lb}; ${bp})`);
  check(
    received.some((e) => (e.fingerprint ?? [])[0] === "task-leaderboards-refresh") && received.some((e) => (e.fingerprint ?? [])[0] === "task-brain-profile"),
    "L21: …and is reported",
  );
} catch (err) {
  check(false, `ops-watch-check ran (${err instanceof Error ? (err.stack ?? err.message) : String(err)})`);
} finally {
  setCheckOverride("__DUELZ_BETA_CONFIG__", undefined);
  if (saved.url) process.env["SUPABASE_URL"] = saved.url;
  else delete process.env["SUPABASE_URL"];
  if (saved.role) process.env["SUPABASE_SERVICE_ROLE_KEY"] = saved.role;
  else delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
  await rest?.stop();
  db?.stop();
  sentry.stop(true);
}

console.log(`ops-watch-check: ${passes} passed, ${failures.length} failed`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
