-- Stars and notifications audit (24 Dec 2026, docs/audit-dec24/stars-notifications.md finding 1): a practice answer sent
-- again (a lost reply, the offline queue) was graded as before, rightly, but stored and counted as a second play, and its
-- reply said the run had earned nothing. Additive: one table and three service-role functions. practice_plays,
-- practice_record_play and practice_claim_deal are unchanged, and no stored row changes (rule 4).
--
-- The rule: one play per player and deal. practice_claim_deal already refuses a second, different answer to a deal, so a
-- run that arrives for a deal its player already has a stored play of is that same run.
-- Rows are kept 60 days, as practice_graded_deals.

CREATE TABLE IF NOT EXISTS public.practice_deal_plays (
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  -- The SHA-256 of the deal's sealed token, as practice_graded_deals keys it.
  deal_key text NOT NULL CHECK (char_length(deal_key) = 64),
  play_id bigint NOT NULL,
  -- The challenges the run completed, as the grade answered them (null: not checked yet).
  challenges jsonb,
  stored_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, deal_key)
);
CREATE UNIQUE INDEX IF NOT EXISTS practice_deal_plays_play_idx ON public.practice_deal_plays (play_id);
CREATE INDEX IF NOT EXISTS practice_deal_plays_at_idx ON public.practice_deal_plays (stored_at);
ALTER TABLE public.practice_deal_plays ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.practice_deal_plays FROM PUBLIC, anon, authenticated, service_role;

-- Stores a graded run once for its player and deal: { play_id, repeat, challenges, grade }. `repeat` is true when the
-- run was stored before (nothing is written; `grade` is the stored one). A caller with no player row is stored as before, with no deal kept.
CREATE OR REPLACE FUNCTION public.practice_store_play(p_deal_key text, p_play jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := (p_play->>'user_id')::uuid;
  v_known boolean;
  v_row public.practice_deal_plays%ROWTYPE;
  v_play jsonb;
  v_id bigint;
BEGIN
  v_known := v_user IS NOT NULL AND EXISTS (SELECT 1 FROM auth.users WHERE id = v_user);
  IF v_known THEN
    DELETE FROM public.practice_deal_plays WHERE stored_at < now() - interval '60 days';
    -- The same run arriving twice at once: one stores it, the other then finds it.
    PERFORM pg_advisory_xact_lock(hashtextextended('practice_deal:' || v_user::text || ':' || p_deal_key, 0));
    SELECT * INTO v_row FROM public.practice_deal_plays WHERE user_id = v_user AND deal_key = p_deal_key;
    IF FOUND THEN
      -- The grade as it was stored: a resend is answered with it, never with a second reading of the clock.
      SELECT jsonb_build_object('score', o.score, 'is_correct', o.is_correct, 'ms_remaining', o.ms_remaining,
                                'breakdown', o.breakdown)
        INTO v_play FROM public.practice_plays o WHERE o.id = v_row.play_id;
      RETURN jsonb_build_object('play_id', v_row.play_id, 'repeat', true, 'challenges', v_row.challenges, 'grade', v_play);
    END IF;
  END IF;
  INSERT INTO public.practice_plays (user_id, game_id, revision, score, is_correct, timed_out, duration_ms, time_limit_ms,
                                     ms_remaining, example, flagged, breakdown, level, input_type)
  VALUES (v_user, p_play->>'game_id', coalesce(p_play->'revision', '{}'::jsonb), (p_play->>'score')::integer,
          (p_play->>'is_correct')::boolean, (p_play->>'timed_out')::boolean, (p_play->>'duration_ms')::integer,
          (p_play->>'time_limit_ms')::integer, (p_play->>'ms_remaining')::integer, (p_play->>'example')::boolean,
          (p_play->>'flagged')::boolean, nullif(p_play->'breakdown', 'null'::jsonb), p_play->>'level', p_play->>'input_type')
  RETURNING id INTO v_id;
  IF v_known THEN
    INSERT INTO public.practice_deal_plays (user_id, deal_key, play_id) VALUES (v_user, p_deal_key, v_id);
  END IF;
  RETURN jsonb_build_object('play_id', v_id, 'repeat', false, 'challenges', NULL);
END
$$;
REVOKE ALL ON FUNCTION public.practice_store_play(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_store_play(text, jsonb) TO service_role;

-- Keeps the challenges a stored run completed (added to any kept already), so the run sent again can name them.
CREATE OR REPLACE FUNCTION public.practice_keep_challenges(p_play_id bigint, p_challenges jsonb)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.practice_deal_plays
     SET challenges = coalesce(challenges, '[]'::jsonb) || coalesce(p_challenges, '[]'::jsonb)
   WHERE play_id = p_play_id;
$$;
REVOKE ALL ON FUNCTION public.practice_keep_challenges(bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_keep_challenges(bigint, jsonb) TO service_role;

-- What a counted play did for its player, in practice_record_play's own words, worked out from the stored rows. That
-- function stamps the play, its star, its best and its gems with one time, so a match on that time is this play's work.
-- Read only: null for a play that is not counted, or that never counts.
CREATE OR REPLACE FUNCTION public.practice_play_outcome(p_play_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p public.practice_plays%ROWTYPE;
  cur public.practice_progress%ROWTYPE;
  v_level text;
  v_before integer;
BEGIN
  SELECT * INTO p FROM public.practice_plays WHERE id = p_play_id;
  IF NOT FOUND OR p.progress_counted_at IS NULL OR p.user_id IS NULL OR p.example OR p.flagged THEN
    RETURN NULL;
  END IF;
  v_level := coalesce(p.level, 'classic');
  SELECT * INTO cur FROM public.practice_progress WHERE user_id = p.user_id AND game_id = p.game_id AND level = v_level;
  IF NOT FOUND OR p.created_at < (SELECT fresh_start_at FROM public.practice_progress_start WHERE id) THEN
    RETURN NULL;
  END IF;
  -- The best before this play: the plays counted before it.
  SELECT max(greatest(o.score, 0)) INTO v_before FROM public.practice_plays o
   WHERE o.user_id = p.user_id AND o.game_id = p.game_id AND coalesce(o.level, 'classic') = v_level
     AND NOT o.example AND NOT o.flagged AND o.progress_counted_at < p.progress_counted_at
     AND o.created_at >= (SELECT fresh_start_at FROM public.practice_progress_start WHERE id);
  RETURN jsonb_build_object(
    'counted', true,
    'game', p.game_id,
    'level', v_level,
    'score', p.score,
    'previous_best', v_before,
    'best', cur.best_score,
    'best_set', v_before IS NULL OR p.score > v_before,
    'improved', v_before IS NOT NULL AND p.score > v_before,
    'star', cur.star_at IS NOT NULL,
    'star_earned', cur.star_at IS NOT NULL AND cur.star_at = p.progress_counted_at,
    'star_score', cur.star_score,
    'star_total', public.practice_star_total(p.user_id),
    'gems_unlocked', (SELECT coalesce(jsonb_agg(g.gem), '[]'::jsonb) FROM public.gem_unlocks g
                       WHERE g.user_id = p.user_id AND g.unlocked_at = p.progress_counted_at)
  );
END
$$;
REVOKE ALL ON FUNCTION public.practice_play_outcome(bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_play_outcome(bigint) TO service_role;
