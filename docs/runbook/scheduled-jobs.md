# Runbook: scheduled jobs and the daily ops watch

**When to use it:** Sentry emails a notice from `ops:watch` ("Scheduled job … failed", "… open reports"), or a Worker
task's notice (`leaderboards:refresh`, `you:brain-profile`).

## The daily ops watch

At 04:37 UTC the Worker runs `ops:watch` (`src/lib/ops/tasks/opsWatchTask.server.ts`), beside the practice-deal purge.
It:

- deletes rate-limit counters older than two days (`public.purge_rate_limit_hits`; pg_cron's `rate-limit-purge` does the
  same at 03:29 where installed);
- sends one Sentry notice a UK day while any report is open: "N players with open reports, M reports (oldest …)". Counts
  only. To review them: Supabase → SQL editor → `SELECT * FROM moderation.report_queue WHERE status = 'open';` and the
  calls in `docs/moderation.md` (`moderation.warn`, `ban`, `unmute`, `resolve`…);
- sends one notice a day for each pg_cron job that is missing, paused or failed in the past 26 hours, with the error's
  first line.

Each notice's fingerprint holds the day, so Sentry opens a new issue (and its new-issue alert emails you) once a day
while the problem stands, never a flood. Without the Sentry DSN it only writes `[ops]` lines to the Worker's logs.

## A pg_cron job failing or missing

1. Supabase → **Database → Cron Jobs**. The jobs the migrations schedule: `analytics-retention` (03:17),
   `rate-limit-purge` (03:29), `account-cleanup` (03:41), `new-guest-purge` (hourly :07), `chat-retention` (04:17),
   `push-log-retention` and `mm-practice-deals` (04:29), `hills-purge` (04:23), `leaderboards-refresh` (every 5 min),
   `brain-profile-refresh` (hourly :23).
2. A failing job: open its runs; the message names the problem. Bring it to the captain: the fix is a migration.
3. A missing job: the migration that schedules it warned at deploy time (`WARNING from <file>` in the deploy log). The
   captain re-schedules it in a new migration; the analytics one was re-scheduled this way on 11 Dec 2026.
4. `account-cleanup` matters most: it carries the privacy promise (deleted accounts removed after 30 days, idle guests
   after 13 months). Its brake (more than 25 accounts or 500 guests due) writes `cleanup_braked` to
   `accounts.admin_log`; lift it once by hand with `SELECT accounts.run_daily_cleanup(true);` after a look.

## A Worker task failing

Cloudflare → joulz → Settings → Triggers → **Cron Events** lists each run with its outcome. The leaderboards and
brain-profile refreshes now fail the run (and send a notice) when the database refuses, where they used to log and
report success. The four schedules: `*/5 * * * *`, `41 * * * *`, `23 * * * *`, `37 4 * * *`. A failure on every run
after a deploy: roll back ([rollback.md](rollback.md)).
