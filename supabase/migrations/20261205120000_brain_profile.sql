-- Stage 10 PR 10.6 (5 Dec 2026, docs/stage10-tab-pages/README.md): You's brain profile. Additive and idempotent: two
-- new tables, one new function and one pg_cron job where pg_cron exists. No stored row is changed or deleted.
--
-- A player's score in a family (a puzzle category or an arcade group, the Games page's home shelves) is the mean of
-- their best Normal (classic) scores over the family's games they have played, two games at least
-- (src/lib/you/brainProfile.ts; the phone works it out from the practice progress it already reads). This file keeps,
-- for each family, the UK median of that score over the players who played the family in the last 30 days, as an
-- hourly snapshot: public.brain_profile_medians, written only by public.brain_profile_refresh(). The phone shows a
-- family's median only when 20 or more players stand behind it (BRAIN_MEDIAN_MIN_PLAYERS).
--
-- Which family a game is in is the app's to say (catalogue.ts, arcadeGroups.ts), so this database keeps a mirror,
-- public.brain_family_games, of the live games only. The server sends the whole map with every refresh (the Worker's
-- Cron Trigger `you:brain-profile`, src/lib/you/tasks/), and the refresh brings the mirror into step first. pg_cron's
-- job (`brain-profile-refresh`, the same hour's minute) calls it with no map and uses the mirror as it stands. One run at
-- a time: a run that finds the advisory lock taken does nothing. Retired games count for nothing (the mirror holds live
-- games only, and public.retired_game_ids() is left out as well).
--
-- Counted runs only: a practice play counts towards "played in the last 30 days" only once practice_record_play has
-- counted it (progress_counted_at), so the intro example, a flagged run and a run before the fresh start never do.
--
-- Who can reach what: anon and authenticated nothing. The service role reads both tables and runs the refresh.

CREATE TABLE IF NOT EXISTS public.brain_family_games (
  game_id text PRIMARY KEY CHECK (game_id ~ '^[a-z0-9]{1,40}$'),
  family text NOT NULL CHECK (family ~ '^[a-z]{1,24}$'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.brain_profile_medians (
  family text PRIMARY KEY CHECK (family ~ '^[a-z]{1,24}$'),
  median numeric(6, 1) CHECK (median IS NULL OR (median >= 0 AND median <= 200)),
  players integer NOT NULL CHECK (players >= 0),
  refreshed_at timestamptz NOT NULL,
  CONSTRAINT brain_profile_medians_some CHECK ((players = 0) = (median IS NULL))
);

DO $grants$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['brain_family_games', 'brain_profile_medians'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC, anon, authenticated, service_role', t);
    EXECUTE format('GRANT SELECT ON TABLE public.%I TO service_role', t);
  END LOOP;
END
$grants$;

-- The refresh. p_families: the server's map of every live game to its family ({"sudoku": "pattern", ...}), or NULL
-- to use the mirror as it stands (pg_cron). Answers { ran, families, players, refreshed_at }; ran is false when another
-- run holds the lock.
CREATE OR REPLACE FUNCTION public.brain_profile_refresh(p_families jsonb DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();
  v_families integer;
  v_players integer;
BEGIN
  IF NOT pg_try_advisory_xact_lock(hashtext('joulz-brain-profile-refresh')) THEN
    RETURN jsonb_build_object('ran', false);
  END IF;

  IF p_families IS NOT NULL THEN
    IF jsonb_typeof(p_families) <> 'object' THEN
      RAISE EXCEPTION 'brain_profile_refresh: the family map must be an object';
    END IF;
    INSERT INTO public.brain_family_games (game_id, family, updated_at)
    SELECT key, value, v_now FROM jsonb_each_text(p_families)
    ON CONFLICT (game_id) DO UPDATE
      SET family = excluded.family, updated_at = excluded.updated_at
      WHERE brain_family_games.family IS DISTINCT FROM excluded.family;
    DELETE FROM public.brain_family_games
     WHERE NOT (p_families ? game_id);
  END IF;

  WITH active AS (
    SELECT DISTINCT pp.user_id, f.family
      FROM public.practice_plays pp
      JOIN public.brain_family_games f ON f.game_id = pp.game_id
     WHERE pp.user_id IS NOT NULL
       AND pp.progress_counted_at IS NOT NULL
       AND pp.created_at >= v_now - interval '30 days'
  ),
  scores AS (
    SELECT p.user_id, f.family, avg(p.best_score) AS score
      FROM public.practice_progress p
      JOIN public.brain_family_games f ON f.game_id = p.game_id
     WHERE p.level = 'classic'
       AND NOT (p.game_id = ANY (public.retired_game_ids()))
     GROUP BY p.user_id, f.family
    HAVING count(*) >= 2
  ),
  medians AS (
    SELECT s.family,
           round(percentile_cont(0.5) WITHIN GROUP (ORDER BY s.score)::numeric, 1) AS median,
           count(*)::integer AS players
      FROM scores s
      JOIN active a ON a.user_id = s.user_id AND a.family = s.family
     GROUP BY s.family
  ),
  families AS (
    SELECT DISTINCT family FROM public.brain_family_games
  )
  INSERT INTO public.brain_profile_medians (family, median, players, refreshed_at)
  SELECT fa.family, m.median, coalesce(m.players, 0), v_now
    FROM families fa
    LEFT JOIN medians m ON m.family = fa.family
  ON CONFLICT (family) DO UPDATE
    SET median = excluded.median, players = excluded.players, refreshed_at = excluded.refreshed_at;

  DELETE FROM public.brain_profile_medians
   WHERE family NOT IN (SELECT DISTINCT family FROM public.brain_family_games);

  SELECT count(*), coalesce(sum(players), 0) INTO v_families, v_players
    FROM public.brain_profile_medians;
  RETURN jsonb_build_object('ran', true, 'families', v_families, 'players', v_players, 'refreshed_at', v_now);
END
$$;
REVOKE ALL ON FUNCTION public.brain_profile_refresh(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.brain_profile_refresh(jsonb) TO service_role;

/* ------------------------------------------------------------------ the schedule */

DO $schedule$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    BEGIN
      CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
      PERFORM cron.schedule('brain-profile-refresh', '23 * * * *', 'SELECT public.brain_profile_refresh()');
    EXCEPTION WHEN OTHERS THEN
      PERFORM migration_log.note('warning', format('brain profile refresh not scheduled (pg_cron: %s); the Worker''s Cron Trigger still runs it', SQLERRM));
    END;
  ELSE
    PERFORM migration_log.note('notice', 'brain profile refresh: pg_cron is not available here; the Worker''s Cron Trigger runs it');
  END IF;
END
$schedule$;
