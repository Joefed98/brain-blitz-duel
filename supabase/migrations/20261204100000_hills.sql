-- King of the Hill (Stage 7, PR 6, 4 Dec 2026; docs/leaderboards.md "King of the Hill"). Additive and idempotent: new
-- tables and functions, one pg_cron job where pg_cron exists. Nothing existing is changed or deleted.
--
-- One hill per live game with an Expert level, each week (UK Monday 00:00 to the next Monday). Every player plays the
-- same hill deal that week: the server deals it once at Expert from the seed `hill:<game>:<week>` and stores both halves
-- here (public.hill_deals); the phone gets the public half and the private half sealed, with a hill mark inside the
-- seal, as for any Practice deal. Only a run on that sealed deal counts, recorded by the server's grading through
-- public.hill_record_run(play id, …), which reads the play's stored row (public.practice_plays: score, time used,
-- level, flagged), never anything the phone says.
--
-- What counts (src/lib/leaderboards/hills.ts hillRule): arcade games ('best'), every try on the deal, the best one;
-- puzzles and the card games ('first'), the first try on the deal only. Joe's order: the highest score, then the
-- fastest finish (practice_plays.duration_ms), then whoever got there first. Accounts only (a profile not waiting for
-- deletion): a guest's run is answered with whether it would have taken the hill, and stored nowhere. Never counted:
-- the intro example, a flagged run, another level or game, a run graded after its week ended.
--
-- Reads: public.hill_board(viewer, game, week) (the top 5 and the viewer's own place) and public.hill_kings(viewer,
-- week) (each game's king, one read for the Games tab). Every row goes through leaderboards.row_json, so privacy is the
-- leaderboards' own: a player hidden on global boards (under-18s by default, adults who switched it off, an account
-- waiting for deletion) is "Hidden player" with rank and score unchanged, never their name; friends see each other.
--
-- Who can reach what: anon and authenticated nothing at all; the service role reads the tables and writes only through
-- these functions. A removed
-- account takes its hill rows with it (ON DELETE CASCADE on profiles). public.hill_purge() (pg_cron `hills-purge`,
-- daily) removes deals, runs and bests older than 8 weeks.

CREATE TABLE IF NOT EXISTS public.hill_deals (
  game_id text NOT NULL,
  week date NOT NULL CHECK (extract(isodow FROM week) = 1),
  pub jsonb NOT NULL,
  priv jsonb NOT NULL,
  dealt_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (game_id, week)
);

CREATE TABLE IF NOT EXISTS public.hill_runs (
  play_id bigint PRIMARY KEY,
  week date NOT NULL,
  game_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  score integer NOT NULL,
  duration_ms integer NOT NULL,
  counted boolean NOT NULL,
  ran_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hill_runs_player ON public.hill_runs (week, game_id, user_id);

CREATE TABLE IF NOT EXISTS public.hill_bests (
  week date NOT NULL,
  game_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score >= 0),
  duration_ms integer NOT NULL CHECK (duration_ms >= 0),
  reached_at timestamptz NOT NULL,
  play_id bigint NOT NULL,
  PRIMARY KEY (week, game_id, user_id)
);
CREATE INDEX IF NOT EXISTS hill_bests_rank ON public.hill_bests (week, game_id, score DESC, duration_ms, reached_at, play_id);

ALTER TABLE public.hill_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hill_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hill_bests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hill_deals, public.hill_runs, public.hill_bests FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.hill_deals, public.hill_runs, public.hill_bests TO service_role;

/* ------------------------------------------------------------------ the week */

-- The hill week a moment falls in: its UK Monday.
CREATE OR REPLACE FUNCTION public.hill_week_of(p_at timestamptz)
RETURNS date
LANGUAGE sql
IMMUTABLE
AS $$ SELECT date_trunc('week', (p_at AT TIME ZONE 'Europe/London'))::date $$;

/* ------------------------------------------------------------------ the deal */

-- Stores a week's hill deal once (the first server to deal it wins) and answers the stored one: { pub, priv }.
CREATE OR REPLACE FUNCTION public.hill_store_deal(p_game text, p_week date, p_pub jsonb, p_priv jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  d public.hill_deals%ROWTYPE;
BEGIN
  INSERT INTO public.hill_deals (game_id, week, pub, priv) VALUES (p_game, p_week, p_pub, p_priv)
  ON CONFLICT (game_id, week) DO NOTHING;
  SELECT * INTO d FROM public.hill_deals WHERE game_id = p_game AND week = p_week;
  RETURN jsonb_build_object('pub', d.pub, 'priv', d.priv);
END
$$;

-- A week's stored hill deal, or null.
CREATE OR REPLACE FUNCTION public.hill_read_deal(p_game text, p_week date)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object('pub', pub, 'priv', priv) FROM public.hill_deals WHERE game_id = p_game AND week = p_week;
$$;

/* ------------------------------------------------------------------ a run */

-- Records one graded play on a sealed hill deal (the server's grading calls it once the play is stored). Answers
-- (jsonb): counted, reason (when not counted: not_found, not_hill, example, flagged, week_over, guest, not_first,
-- already), and for a counted run best_set, king (the player holds the hill after this run), crowned (they took it
-- with this run), rank (their place on the hill); for a guest, would_take (the run beats this week's king, or the hill
-- has none).
CREATE OR REPLACE FUNCTION public.hill_record_run(p_play_id bigint, p_game text, p_week date, p_rule text,
                                                  p_now timestamptz DEFAULT now())
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.practice_plays%ROWTYPE;
  prev public.hill_bests%ROWTYPE;
  king_before public.hill_bests%ROWTYPE;
  king_after public.hill_bests%ROWTYPE;
  v_dur integer;
  v_better boolean;
  v_rank integer;
BEGIN
  IF p_rule NOT IN ('best', 'first') THEN
    RAISE EXCEPTION 'hill rule must be best or first';
  END IF;
  SELECT * INTO p FROM public.practice_plays WHERE id = p_play_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('counted', false, 'reason', 'not_found');
  ELSIF p.game_id <> p_game OR coalesce(p.level, 'classic') <> 'expert' THEN
    RETURN jsonb_build_object('counted', false, 'reason', 'not_hill');
  ELSIF p.example THEN
    RETURN jsonb_build_object('counted', false, 'reason', 'example');
  ELSIF p.flagged THEN
    RETURN jsonb_build_object('counted', false, 'reason', 'flagged');
  ELSIF p_week <> public.hill_week_of(p_now) THEN
    RETURN jsonb_build_object('counted', false, 'reason', 'week_over');
  END IF;
  v_dur := greatest(coalesce(p.duration_ms, 0), 0);

  -- One hill's runs are recorded one at a time.
  PERFORM pg_advisory_xact_lock(hashtextextended('hill:' || p_game || ':' || p_week::text, 0));
  SELECT * INTO king_before FROM public.hill_bests WHERE week = p_week AND game_id = p_game
   ORDER BY score DESC, duration_ms, reached_at, play_id LIMIT 1;

  IF p.user_id IS NULL OR NOT EXISTS (
       SELECT 1 FROM public.profiles WHERE user_id = p.user_id AND deletion_requested_at IS NULL) THEN
    RETURN jsonb_build_object('counted', false, 'reason', 'guest', 'would_take',
      king_before.user_id IS NULL OR p.score > king_before.score
        OR (p.score = king_before.score AND v_dur < king_before.duration_ms));
  END IF;

  IF EXISTS (SELECT 1 FROM public.hill_runs WHERE play_id = p.id) THEN
    RETURN jsonb_build_object('counted', false, 'reason', 'already');
  END IF;
  IF p_rule = 'first' AND EXISTS (
       SELECT 1 FROM public.hill_runs WHERE week = p_week AND game_id = p_game AND user_id = p.user_id) THEN
    INSERT INTO public.hill_runs (play_id, week, game_id, user_id, score, duration_ms, counted, ran_at)
    VALUES (p.id, p_week, p_game, p.user_id, p.score, v_dur, false, p_now);
    RETURN jsonb_build_object('counted', false, 'reason', 'not_first');
  END IF;
  INSERT INTO public.hill_runs (play_id, week, game_id, user_id, score, duration_ms, counted, ran_at)
  VALUES (p.id, p_week, p_game, p.user_id, p.score, v_dur, true, p_now);

  SELECT * INTO prev FROM public.hill_bests WHERE week = p_week AND game_id = p_game AND user_id = p.user_id;
  v_better := NOT FOUND OR p.score > prev.score OR (p.score = prev.score AND v_dur < prev.duration_ms);
  IF v_better THEN
    INSERT INTO public.hill_bests (week, game_id, user_id, score, duration_ms, reached_at, play_id)
    VALUES (p_week, p_game, p.user_id, greatest(p.score, 0), v_dur, p_now, p.id)
    ON CONFLICT (week, game_id, user_id) DO UPDATE
      SET score = EXCLUDED.score, duration_ms = EXCLUDED.duration_ms, reached_at = EXCLUDED.reached_at,
          play_id = EXCLUDED.play_id;
  END IF;

  SELECT * INTO king_after FROM public.hill_bests WHERE week = p_week AND game_id = p_game
   ORDER BY score DESC, duration_ms, reached_at, play_id LIMIT 1;
  SELECT r.n INTO v_rank FROM (
    SELECT user_id, row_number() OVER (ORDER BY score DESC, duration_ms, reached_at, play_id)::integer AS n
      FROM public.hill_bests WHERE week = p_week AND game_id = p_game) r
   WHERE r.user_id = p.user_id;

  RETURN jsonb_build_object(
    'counted', true,
    'best_set', v_better,
    'king', king_after.user_id = p.user_id,
    'crowned', king_after.user_id = p.user_id AND king_before.user_id IS DISTINCT FROM p.user_id,
    'rank', v_rank
  );
END
$$;

/* ------------------------------------------------------------------ reads */

-- A hill's page for a viewer: the top 5 and the viewer's own row (null without a counted run). Rows carry timeMs
-- (the finish) and go through leaderboards.row_json (privacy as the global board; pid only on a visible row).
CREATE OR REPLACE FUNCTION public.hill_board(p_viewer uuid, p_game text, p_week date, p_top integer DEFAULT 5)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_top jsonb;
  v_me jsonb;
  v_total integer;
BEGIN
  WITH ranked AS (
    SELECT b.*, row_number() OVER (ORDER BY score DESC, duration_ms, reached_at, play_id)::integer AS n
      FROM public.hill_bests b WHERE b.week = p_week AND b.game_id = p_game
  )
  SELECT
    (SELECT coalesce(jsonb_agg(leaderboards.row_json(p_viewer, r.user_id, r.n, r.score, false,
                               jsonb_build_object('timeMs', r.duration_ms)) ORDER BY r.n), '[]'::jsonb)
       FROM ranked r WHERE r.n <= greatest(1, least(p_top, 20))),
    (SELECT leaderboards.row_json(p_viewer, r.user_id, r.n, r.score, false, jsonb_build_object('timeMs', r.duration_ms))
       FROM ranked r WHERE r.user_id = p_viewer),
    (SELECT count(*)::integer FROM ranked)
  INTO v_top, v_me, v_total;
  RETURN jsonb_build_object('top', v_top, 'me', v_me, 'total', v_total);
END
$$;

-- Each game's king this week (games nobody has climbed are left out): { game, row } in game order.
CREATE OR REPLACE FUNCTION public.hill_kings(p_viewer uuid, p_week date)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('game', k.game_id,
           'row', leaderboards.row_json(p_viewer, k.user_id, 1, k.score, false, jsonb_build_object('timeMs', k.duration_ms)))
           ORDER BY k.game_id), '[]'::jsonb)
    FROM (SELECT DISTINCT ON (game_id) game_id, user_id, score, duration_ms
            FROM public.hill_bests WHERE week = p_week
           ORDER BY game_id, score DESC, duration_ms, reached_at, play_id) k;
$$;

/* ------------------------------------------------------------------ keeping it small */

-- Deals, runs and bests older than 8 weeks. Answers the rows removed.
CREATE OR REPLACE FUNCTION public.hill_purge(p_now timestamptz DEFAULT now())
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_before date := public.hill_week_of(p_now) - 56;
  a integer; b integer; c integer;
BEGIN
  DELETE FROM public.hill_deals WHERE week < v_before; GET DIAGNOSTICS a = ROW_COUNT;
  DELETE FROM public.hill_runs WHERE week < v_before; GET DIAGNOSTICS b = ROW_COUNT;
  DELETE FROM public.hill_bests WHERE week < v_before; GET DIAGNOSTICS c = ROW_COUNT;
  RETURN a + b + c;
END
$$;

DO $grants$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.hill_week_of(timestamptz)',
    'public.hill_store_deal(text, date, jsonb, jsonb)',
    'public.hill_read_deal(text, date)',
    'public.hill_record_run(bigint, text, date, text, timestamptz)',
    'public.hill_board(uuid, text, date, integer)',
    'public.hill_kings(uuid, date)',
    'public.hill_purge(timestamptz)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END
$grants$;

/* ------------------------------------------------------------------ the schedule */

DO $schedule$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_available_extensions WHERE name = 'pg_cron') THEN
    BEGIN
      CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;
      PERFORM cron.schedule('hills-purge', '23 4 * * *', 'SELECT public.hill_purge()');
    EXCEPTION WHEN OTHERS THEN
      PERFORM migration_log.note('warning', format('hills purge not scheduled (pg_cron: %s); see docs/leaderboards.md', SQLERRM));
    END;
  ELSE
    PERFORM migration_log.note('warning', 'hills purge not scheduled: pg_cron is not available on this database; see docs/leaderboards.md');
  END IF;
END
$schedule$;
