-- Server reliability, 24 Dec 2026 (docs/history/rooms-and-rated.md): a rated match can no longer be left in settlement,
-- nor a searcher in a match that was never made.
--
--   * mm_matches.settling_at: when the caller settling a match claimed it. mm_claim_settle takes a match that is
--     playing, or one still settling whose claim is older than the lease (the worker that held it stopped). The
--     ratings engine records a match once however often it is asked (rated_apply_match answers duplicate with the
--     stored outcome), so settling again after a stopped worker moves no rating twice.
--   * mm_queue.claimed_at: when a searcher was put in a match, so a claim whose match never came can be let go.
--
-- Nothing stored changes: both columns start null, and a match already in 'settling' with no claim time is free to be
-- settled by the next caller.

ALTER TABLE public.mm_matches ADD COLUMN IF NOT EXISTS settling_at timestamptz;
ALTER TABLE public.mm_queue ADD COLUMN IF NOT EXISTS claimed_at timestamptz;

-- Claims a match for settling. Answers the claim's time (its token: releasing needs it) or null when someone else
-- holds it or it is already settled or abandoned.
CREATE OR REPLACE FUNCTION public.mm_claim_settle(p_match uuid, p_finished_at timestamptz, p_lease_seconds integer)
RETURNS timestamptz
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE claimed timestamptz;
BEGIN
  UPDATE public.mm_matches
     SET status = 'settling', finished_at = p_finished_at, settling_at = date_trunc('milliseconds', clock_timestamp())
   WHERE id = p_match
     AND (status = 'playing'
       OR (status = 'settling' AND (settling_at IS NULL OR settling_at < clock_timestamp() - make_interval(secs => p_lease_seconds))))
  RETURNING settling_at INTO claimed;
  RETURN claimed;
END;
$$;
REVOKE ALL ON FUNCTION public.mm_claim_settle(uuid, timestamptz, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mm_claim_settle(uuid, timestamptz, integer) TO service_role;

-- As 20261114200000_matchmaking.sql made it, with the claim's time kept.
CREATE OR REPLACE FUNCTION public.mm_queue_claim(p_users uuid[], p_match uuid, p_format text, p_choice text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n integer;
BEGIN
  IF p_users IS NULL OR array_length(p_users, 1) IS NULL THEN
    RETURN false;
  END IF;
  BEGIN
    UPDATE public.mm_queue
       SET match_id = p_match, claimed_at = clock_timestamp()
     WHERE user_id = ANY (p_users) AND match_id IS NULL AND format = p_format AND choice = p_choice;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n <> (SELECT count(DISTINCT u) FROM unnest(p_users) AS u) THEN
      RAISE EXCEPTION 'mm_queue_claim: not every searcher was free';
    END IF;
  EXCEPTION WHEN raise_exception THEN
    RETURN false;
  END;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.mm_queue_claim(uuid[], uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mm_queue_claim(uuid[], uuid, text, text) TO service_role;
