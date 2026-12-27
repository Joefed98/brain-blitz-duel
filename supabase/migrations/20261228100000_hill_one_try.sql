-- King of the Hill: opening the week's deal uses the try (Joe, 27 Dec 2026; docs/leaderboards.md "King of the Hill").
-- Until now only a finished run did, so a puzzle or card hill could be opened, left, thought about and played fresh.
-- For the hills that count one try (hills.ts hillRule 'first'); arcade hills keep their unlimited tries and use none of
-- this. Additive: no stored deal, run, best or play changes, and a deal opened before this counts as it did.
--
-- One row per player, game and week, written before the deal is handed out. The deals it was opened as (the SHA-256 of
-- each sealed token, never the token) are the only ones whose run can count, and once one has started, only that one.
-- A deal whose puzzle never showed (a connection dropped on the way) can be opened again as the same try for ten minutes.
-- Guests have rows too, so saving their progress is not a second go; the run they played is put on the hill then.

CREATE TABLE IF NOT EXISTS public.hill_tries (
  week date NOT NULL CHECK (extract(isodow FROM week) = 1),
  game_id text NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  opened_at timestamptz NOT NULL,
  deal_keys text[] NOT NULL DEFAULT '{}' CHECK (cardinality(deal_keys) <= 20),
  started_at timestamptz,
  started_key text,
  -- A guest's run on it, waiting for them to save their progress.
  guest_play bigint,
  PRIMARY KEY (week, game_id, user_id)
);
CREATE INDEX IF NOT EXISTS hill_tries_user ON public.hill_tries (user_id);
ALTER TABLE public.hill_tries ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hill_tries FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.hill_tries TO service_role;

-- Whether a try is used: its puzzle has shown, a run or a checked move of it is in, or ten minutes have gone.
CREATE OR REPLACE FUNCTION public.hill_try_spent(t public.hill_tries, p_now timestamptz)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT t.started_at IS NOT NULL OR p_now >= t.opened_at + interval '10 minutes' OR cardinality(t.deal_keys) >= 20
      OR EXISTS (SELECT 1 FROM public.practice_graded_deals g WHERE g.deal_key = ANY (t.deal_keys))
      OR EXISTS (SELECT 1 FROM public.asked_moves a WHERE a.key IN (SELECT 'p:' || k FROM unnest(t.deal_keys) k))
      OR EXISTS (SELECT 1 FROM public.hill_runs r WHERE r.week = t.week AND r.game_id = t.game_id AND r.user_id = t.user_id)
$$;

-- Opens the week's deal for a player: 'opened' (their try), 'again' (the same try: its puzzle never showed) or 'used' (it
-- can be played, and counts for nothing). p_shown: the phone says the puzzle of this try has shown.
CREATE OR REPLACE FUNCTION public.hill_open_try(p_game text, p_week date, p_user uuid, p_deal_key text, p_shown boolean, p_now timestamptz)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t public.hill_tries%ROWTYPE;
BEGIN
  -- Finished before this rule came in: that was the try.
  IF EXISTS (SELECT 1 FROM public.hill_runs WHERE week = p_week AND game_id = p_game AND user_id = p_user) THEN
    RETURN 'used';
  END IF;
  INSERT INTO public.hill_tries (week, game_id, user_id, opened_at, deal_keys) VALUES (p_week, p_game, p_user, p_now, ARRAY[p_deal_key])
  ON CONFLICT DO NOTHING;
  IF FOUND THEN
    RETURN 'opened';
  END IF;
  SELECT * INTO t FROM public.hill_tries WHERE week = p_week AND game_id = p_game AND user_id = p_user FOR UPDATE;
  IF p_shown AND t.started_at IS NULL THEN
    UPDATE public.hill_tries SET started_at = p_now WHERE week = p_week AND game_id = p_game AND user_id = p_user;
    RETURN 'used';
  END IF;
  IF public.hill_try_spent(t, p_now) THEN
    RETURN 'used';
  END IF;
  UPDATE public.hill_tries SET deal_keys = deal_keys || p_deal_key WHERE week = p_week AND game_id = p_game AND user_id = p_user;
  RETURN 'again';
END;
$$;

-- The puzzle has shown and its clock runs: from now on this is the only deal of the try.
CREATE OR REPLACE FUNCTION public.hill_start_try(p_game text, p_week date, p_user uuid, p_deal_key text, p_now timestamptz)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.hill_tries SET started_at = p_now, started_key = p_deal_key
   WHERE week = p_week AND game_id = p_game AND user_id = p_user AND started_at IS NULL AND p_deal_key = ANY (deal_keys)
$$;

-- hill_record_run for a deal opened under this rule: only the player's own try counts. Anything else is 'not_first'.
CREATE OR REPLACE FUNCTION public.hill_record_try(p_play_id bigint, p_game text, p_week date, p_deal_key text, p_now timestamptz DEFAULT now())
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_user uuid;
  t public.hill_tries%ROWTYPE;
  v_out jsonb;
BEGIN
  SELECT user_id INTO v_user FROM public.practice_plays WHERE id = p_play_id;
  SELECT * INTO t FROM public.hill_tries WHERE week = p_week AND game_id = p_game AND user_id = v_user FOR UPDATE;
  IF NOT FOUND THEN
    -- Opened with no sign-in, or by someone else. No account's run; a guest is answered as ever.
    IF EXISTS (SELECT 1 FROM public.profiles WHERE user_id = v_user AND deletion_requested_at IS NULL) THEN
      RETURN jsonb_build_object('counted', false, 'reason', 'not_first');
    END IF;
    RETURN public.hill_record_run(p_play_id, p_game, p_week, 'first', p_now);
  END IF;
  IF NOT (p_deal_key = ANY (t.deal_keys)) OR (t.started_key IS NOT NULL AND t.started_key <> p_deal_key) THEN
    RETURN jsonb_build_object('counted', false, 'reason', 'not_first');
  END IF;
  -- A run is a start: no other deal of this try can count after it.
  UPDATE public.hill_tries SET started_at = coalesce(started_at, p_now), started_key = p_deal_key
   WHERE week = p_week AND game_id = p_game AND user_id = v_user;
  v_out := public.hill_record_run(p_play_id, p_game, p_week, 'first', p_now);
  IF v_out ->> 'reason' = 'guest' THEN
    UPDATE public.hill_tries SET guest_play = coalesce(guest_play, p_play_id)
     WHERE week = p_week AND game_id = p_game AND user_id = v_user;
  END IF;
  RETURN v_out;
END;
$$;

-- For the hill's page: whether the player's try is used. A run they played as a guest goes on the hill first, once they
-- have saved their progress (the same player, now with a profile).
CREATE OR REPLACE FUNCTION public.hill_try_used(p_game text, p_week date, p_user uuid, p_now timestamptz DEFAULT now())
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  t public.hill_tries%ROWTYPE;
BEGIN
  SELECT * INTO t FROM public.hill_tries WHERE week = p_week AND game_id = p_game AND user_id = p_user;
  IF NOT FOUND THEN
    RETURN EXISTS (SELECT 1 FROM public.hill_runs WHERE week = p_week AND game_id = p_game AND user_id = p_user);
  END IF;
  IF t.guest_play IS NOT NULL AND EXISTS (SELECT 1 FROM public.profiles WHERE user_id = p_user AND deletion_requested_at IS NULL) THEN
    PERFORM public.hill_record_run(t.guest_play, p_game, p_week, 'first', p_now);
    UPDATE public.hill_tries SET guest_play = NULL WHERE week = p_week AND game_id = p_game AND user_id = p_user;
  END IF;
  RETURN public.hill_try_spent(t, p_now);
END;
$$;

-- The daily clear (hills-purge) takes old weeks' tries too; otherwise as in 20261204100000_hills.sql.
CREATE OR REPLACE FUNCTION public.hill_purge(p_now timestamptz DEFAULT now())
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_before date := public.hill_week_of(p_now) - 56;
  a integer; b integer; c integer; d integer;
BEGIN
  DELETE FROM public.hill_deals WHERE week < v_before; GET DIAGNOSTICS a = ROW_COUNT;
  DELETE FROM public.hill_runs WHERE week < v_before; GET DIAGNOSTICS b = ROW_COUNT;
  DELETE FROM public.hill_bests WHERE week < v_before; GET DIAGNOSTICS c = ROW_COUNT;
  DELETE FROM public.hill_tries WHERE week < v_before; GET DIAGNOSTICS d = ROW_COUNT;
  RETURN a + b + c + d;
END;
$$;

DO $grants$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'public.hill_try_spent(public.hill_tries, timestamptz)',
    'public.hill_open_try(text, date, uuid, text, boolean, timestamptz)',
    'public.hill_start_try(text, date, uuid, text, timestamptz)',
    'public.hill_record_try(bigint, text, date, text, timestamptz)',
    'public.hill_try_used(text, date, uuid, timestamptz)',
    'public.hill_purge(timestamptz)'
  ] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END
$grants$;
