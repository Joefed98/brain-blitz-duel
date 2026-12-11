-- Scheduled jobs that fail are seen, reports waiting are seen, and network-key counters are kept two days (load and
-- safety audit L21, L23 and L19, Dec 2026). Non-destructive: two functions and two pg_cron schedules; the purge deletes
-- only rate-limit counters, never a result, round, log or report.
--
-- public.ops_watch(expected jobs): what the Worker's daily ops:watch task (src/lib/ops/tasks/opsWatchTask.server.ts)
-- reports to Sentry: the reports still open (players, reports, the oldest) and, where pg_cron is installed, each
-- expected job's state: missing, paused, or failed runs in the past 26 hours with the last error's first line. Counts
-- and job names only: never a player, a name or a message.
--
-- public.purge_rate_limit_hits(): deletes counters whose window began over two days ago. The longest window any limit
-- uses is a day (src/lib/duel/rateLimit.server.ts), so no live count is touched. Until now every bucket but the new
-- guests' kept its rows (a hash of a network address, or a user id) for ever.

CREATE OR REPLACE FUNCTION public.purge_rate_limit_hits()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  n integer;
BEGIN
  DELETE FROM public.rate_limit_hits WHERE window_start < now() - interval '2 days';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;
REVOKE ALL ON FUNCTION public.purge_rate_limit_hits() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.purge_rate_limit_hits() TO service_role;

CREATE OR REPLACE FUNCTION public.ops_watch(p_expected text[])
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, moderation
AS $$
DECLARE
  v_reports jsonb;
  v_jobs jsonb := '[]'::jsonb;
  v_name text;
  v_job record;
  v_failed integer;
  v_last record;
BEGIN
  SELECT jsonb_build_object(
           'players', count(*),
           'reports', coalesce(sum(q.open_reports), 0),
           'oldest', min(q.oldest))
    INTO v_reports
    FROM (SELECT r.reported_user_id, count(*) AS open_reports, min(r.created_at) AS oldest
            FROM public.room_reports r
           WHERE r.resolved_at IS NULL
           GROUP BY r.reported_user_id) q;

  IF to_regclass('cron.job') IS NULL THEN
    RETURN jsonb_build_object('reports', v_reports, 'cron', jsonb_build_object('available', false));
  END IF;

  FOREACH v_name IN ARRAY coalesce(p_expected, '{}') LOOP
    EXECUTE 'SELECT jobid, active FROM cron.job WHERE jobname = $1 LIMIT 1' INTO v_job USING v_name;
    IF v_job.jobid IS NULL THEN
      v_jobs := v_jobs || jsonb_build_object('name', v_name, 'state', 'missing');
      CONTINUE;
    END IF;
    EXECUTE 'SELECT count(*) FROM cron.job_run_details WHERE jobid = $1 AND status = ''failed''
               AND start_time > now() - interval ''26 hours'''
      INTO v_failed USING v_job.jobid;
    EXECUTE 'SELECT status, end_time, split_part(coalesce(return_message, ''''), E''\n'', 1) AS message
               FROM cron.job_run_details WHERE jobid = $1 ORDER BY start_time DESC LIMIT 1'
      INTO v_last USING v_job.jobid;
    v_jobs := v_jobs || jsonb_build_object(
      'name', v_name,
      'state', CASE WHEN NOT v_job.active THEN 'paused' WHEN v_failed > 0 THEN 'failing' ELSE 'ok' END,
      'failed', v_failed,
      'last_status', v_last.status,
      'last_end', v_last.end_time,
      'last_message', CASE WHEN v_last.status = 'failed' THEN left(v_last.message, 200) END);
  END LOOP;
  RETURN jsonb_build_object('reports', v_reports, 'cron', jsonb_build_object('available', true, 'jobs', v_jobs));
END;
$$;
REVOKE ALL ON FUNCTION public.ops_watch(text[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ops_watch(text[]) TO service_role;

-- pg_cron where the database offers it: the counter purge daily, and analytics-retention scheduled again (its first
-- migration only RAISEd a warning on failure, which never reached the live deploy log, so it may never have been set;
-- cron.schedule with a job's name replaces that job, so this keeps exactly one of each).
DO $schedules$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    BEGIN
      CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
      PERFORM cron.schedule('rate-limit-purge', '29 3 * * *', 'SELECT public.purge_rate_limit_hits()');
      PERFORM cron.schedule('analytics-retention', '17 3 * * *', 'SELECT analytics.purge_old_events()');
    EXCEPTION WHEN OTHERS THEN
      PERFORM migration_log.note('warning', format('rate-limit purge or analytics retention not scheduled (pg_cron: %s); the Worker''s ops:watch task still purges daily; see docs/runbook/scheduled-jobs.md', SQLERRM));
    END;
  ELSE
    PERFORM migration_log.note('warning', 'rate-limit purge and analytics retention not scheduled: pg_cron is not available on this database; the Worker''s ops:watch task still purges daily; see docs/runbook/scheduled-jobs.md');
  END IF;
END
$schedules$;
