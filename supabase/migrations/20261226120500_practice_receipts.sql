-- What a practice run is owed is kept with the run (ranked and economy fixes, 26 Dec 2026; docs/audit-dec26/
-- ranked-economy-fixes.md E1, E4, E5). Additive: two columns and one function; three functions keep their signatures.
--
--   * practice_plays.timing: who timed the run. 'server' is held to the server's own receipt; 'phone' was sent from the
--     offline queue, so its time left is the phone's word. Null is a play from before this.
--   * practice_deal_plays.run: the graded facts a challenge reads that the play's row doesn't hold ({reactionAvgMs,
--     classicClock}), kept only for a run whose challenges are checked. With `challenges` still null, that check is owed.
--   * practice_challenges_owed: one player's plays whose challenges are still owed.
--   * practice_keep_challenges keeps the first finished answer (it used to add to it, so two at once kept it twice).
--   * a deal's answer and its play are remembered for 400 days, not 60: an offline round waits on the phone with no
--     limit, and one sent again after its receipt had gone was stored and counted a second time.
--
-- No stored play, receipt or challenge is changed.

ALTER TABLE public.practice_plays ADD COLUMN IF NOT EXISTS timing text CHECK (timing IS NULL OR timing IN ('server', 'phone'));
ALTER TABLE public.practice_deal_plays ADD COLUMN IF NOT EXISTS run jsonb;
CREATE INDEX IF NOT EXISTS practice_deal_plays_owed_idx ON public.practice_deal_plays (user_id, stored_at)
  WHERE challenges IS NULL AND run IS NOT NULL;

-- practice_store_play exactly (20261225100000), with the two columns above and the longer memory.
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
    DELETE FROM public.practice_deal_plays WHERE stored_at < now() - interval '400 days';
    -- The same run arriving twice at once: one stores it, the other then finds it.
    PERFORM pg_advisory_xact_lock(hashtextextended('practice_deal:' || v_user::text || ':' || p_deal_key, 0));
    SELECT * INTO v_row FROM public.practice_deal_plays WHERE user_id = v_user AND deal_key = p_deal_key;
    IF FOUND THEN
      -- The grade as it was stored: a resend is answered with it, never with a second reading of the clock.
      SELECT jsonb_build_object('score', o.score, 'is_correct', o.is_correct, 'ms_remaining', o.ms_remaining,
                                'breakdown', o.breakdown, 'timing', o.timing)
        INTO v_play FROM public.practice_plays o WHERE o.id = v_row.play_id;
      RETURN jsonb_build_object('play_id', v_row.play_id, 'repeat', true, 'challenges', v_row.challenges, 'grade', v_play);
    END IF;
  END IF;
  INSERT INTO public.practice_plays (user_id, game_id, revision, score, is_correct, timed_out, duration_ms, time_limit_ms,
                                     ms_remaining, example, flagged, breakdown, level, input_type, timing)
  VALUES (v_user, p_play->>'game_id', coalesce(p_play->'revision', '{}'::jsonb), (p_play->>'score')::integer,
          (p_play->>'is_correct')::boolean, (p_play->>'timed_out')::boolean, (p_play->>'duration_ms')::integer,
          (p_play->>'time_limit_ms')::integer, (p_play->>'ms_remaining')::integer, (p_play->>'example')::boolean,
          (p_play->>'flagged')::boolean, nullif(p_play->'breakdown', 'null'::jsonb), p_play->>'level', p_play->>'input_type',
          p_play->>'timing')
  RETURNING id INTO v_id;
  IF v_known THEN
    INSERT INTO public.practice_deal_plays (user_id, deal_key, play_id, run)
    VALUES (v_user, p_deal_key, v_id, nullif(p_play->'run', 'null'::jsonb));
  END IF;
  RETURN jsonb_build_object('play_id', v_id, 'repeat', false, 'challenges', NULL);
END
$$;
REVOKE ALL ON FUNCTION public.practice_store_play(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_store_play(text, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.practice_keep_challenges(p_play_id bigint, p_challenges jsonb)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.practice_deal_plays SET challenges = coalesce(p_challenges, '[]'::jsonb)
   WHERE play_id = p_play_id AND challenges IS NULL;
$$;
REVOKE ALL ON FUNCTION public.practice_keep_challenges(bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_keep_challenges(bigint, jsonb) TO service_role;

-- One player's plays whose challenges were never finished being checked, oldest first. Only a play that counts.
CREATE OR REPLACE FUNCTION public.practice_challenges_owed(p_user_id uuid, p_from timestamptz, p_to timestamptz, p_limit integer)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY o.play_id), '[]'::jsonb) FROM (
    SELECT d.play_id, d.deal_key, d.run, p.game_id, p.level, p.score, p.is_correct, p.breakdown, p.created_at
      FROM public.practice_deal_plays d
      JOIN public.practice_plays p ON p.id = d.play_id
     WHERE d.user_id = p_user_id AND d.challenges IS NULL AND d.run IS NOT NULL
       AND d.stored_at >= p_from AND d.stored_at < p_to
       AND NOT p.example AND NOT p.flagged
       AND p.created_at >= (SELECT fresh_start_at FROM public.practice_progress_start WHERE id)
     ORDER BY d.play_id LIMIT greatest(0, least(p_limit, 200))) o;
$$;
REVOKE ALL ON FUNCTION public.practice_challenges_owed(uuid, timestamptz, timestamptz, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_challenges_owed(uuid, timestamptz, timestamptz, integer) TO service_role;

-- practice_claim_deal exactly (20261211130000), with the longer memory.
CREATE OR REPLACE FUNCTION public.practice_claim_deal(p_deal_key text, p_answer_key text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_answer text;
BEGIN
  DELETE FROM public.practice_graded_deals WHERE graded_at < now() - interval '400 days';
  INSERT INTO public.practice_graded_deals (deal_key, answer_key) VALUES (p_deal_key, p_answer_key)
  ON CONFLICT (deal_key) DO NOTHING;
  IF FOUND THEN
    RETURN 'first';
  END IF;
  SELECT answer_key INTO v_answer FROM public.practice_graded_deals WHERE deal_key = p_deal_key;
  RETURN CASE WHEN v_answer = p_answer_key THEN 'same' ELSE 'other' END;
END;
$$;
REVOKE ALL ON FUNCTION public.practice_claim_deal(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_claim_deal(text, text) TO service_role;
