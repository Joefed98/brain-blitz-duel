-- The early-arrival trial's event (load and safety audit L8, Joe's decision of 11 Dec 2026, log only;
-- src/lib/round/wallClock.ts arcadeEarlyArrival). Non-destructive and idempotent: it widens analytics.events' list of
-- events (src/lib/analytics/events.ts ANALYTICS_EVENTS holds the same list) by replacing the CHECK under its own name;
-- no row is touched, and every event allowed before is still allowed.
--
-- New: arcade_run_early, written by the server for a room, practice, Daily, challenge or Score Attack arcade run whose
-- answer arrived before its own play could have finished (start + the replay's played length - 2 s): game, mode,
-- props.run_ms, props.played_ms, props.early_ms. Numbers only. Nothing reads it for grading; nothing is flagged.

DO $events$
DECLARE
  existing text[];
  wanted text[];
BEGIN
  IF to_regclass('analytics.events') IS NULL THEN
    RETURN;
  END IF;
  SELECT coalesce(array_agg(DISTINCT m[1]), ARRAY[]::text[])
    INTO existing
    FROM pg_constraint c,
         LATERAL regexp_matches(pg_get_constraintdef(c.oid), '''([a-z_]+)''', 'g') AS m
   WHERE c.conrelid = 'analytics.events'::regclass AND c.conname = 'events_event_check';
  SELECT array_agg(e ORDER BY e) INTO wanted
    FROM (SELECT unnest(existing) AS e UNION SELECT unnest(ARRAY['arcade_run_early'])) AS u;
  ALTER TABLE analytics.events DROP CONSTRAINT IF EXISTS events_event_check;
  EXECUTE format(
    'ALTER TABLE analytics.events ADD CONSTRAINT events_event_check CHECK (event IN (%s)) NOT VALID',
    (SELECT string_agg(quote_literal(e), ', ') FROM unnest(wanted) AS e)
  );
  ALTER TABLE analytics.events VALIDATE CONSTRAINT events_event_check;
END
$events$;
