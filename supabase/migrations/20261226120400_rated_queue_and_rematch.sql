-- Ranked and economy audit, 26 Dec 2026 (docs/audit-dec26/ranked-economy-fixes.md: R1, R2, R3, R4, R7, R8). Ranked
-- searches only pair players who are still there, a rematch seats both players at once, and a finished match can be
-- settled with nobody's phone asking.
--
--   * mm_queue.seen_at: when the searcher's phone last asked. mm_queue_claim pairs only searchers seen within the lease,
--     inside the pairing transaction, and mm_queue_near lists the nearest fresh searchers.
--   * mm_matches.rematch_claimed_at: when a rematch was reserved, so one that was never made can be let go.
--   * mm_rematch_reserve: both seats of a rematch, or neither. The seats are claimed queue rows, so a player holding one
--     can't be paired elsewhere.
--   * mm_matches_to_settle: finished matches still unsettled, for the Cron Trigger.
--   * mm_open_matches, mm_last_recorded_owner, mm_matches_between: one player's matches found by joining, not by sending
--     their whole history back and forth.
--   * rated_match_record: what a match already rated was rated on.
--
-- Add only. No stored match, rating or result changes. Every time here is the database's own clock.

ALTER TABLE public.mm_queue ADD COLUMN IF NOT EXISTS seen_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.mm_matches ADD COLUMN IF NOT EXISTS rematch_claimed_at timestamptz;
CREATE INDEX IF NOT EXISTS mm_matches_open ON public.mm_matches (status, created_at) WHERE status IN ('playing', 'settling');

-- How long a searcher counts as there after their phone last asked (it asks about once a second).
CREATE OR REPLACE FUNCTION public.mm_queue_lease()
RETURNS interval
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$ SELECT interval '10 seconds' $$;

-- The searcher's phone asked: their search is live for another lease.
CREATE OR REPLACE FUNCTION public.mm_queue_seen(p_user uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$ UPDATE public.mm_queue SET seen_at = clock_timestamp() WHERE user_id = p_user AND match_id IS NULL $$;

-- The searchers one player could meet: still there, the same format, choice and side of placement, within p_band of
-- their rating; the nearest first, then the longest waiting. The exact pairing rule stays canPair's (matchmaking.ts).
CREATE OR REPLACE FUNCTION public.mm_queue_near(p_format text, p_choice text, p_placement boolean, p_rating integer, p_band integer, p_limit integer)
RETURNS SETOF public.mm_queue
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT * FROM public.mm_queue
   WHERE match_id IS NULL AND format = p_format AND choice = p_choice AND placement = p_placement
     AND abs(rating - p_rating) <= p_band AND seen_at > clock_timestamp() - public.mm_queue_lease()
   ORDER BY abs(rating - p_rating), joined_at, user_id
   LIMIT p_limit
$$;

-- As 20261224100000_rated_settle_lease.sql made it; every searcher must also still be there.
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
     WHERE user_id = ANY (p_users) AND match_id IS NULL AND format = p_format AND choice = p_choice
       AND seen_at > clock_timestamp() - public.mm_queue_lease();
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

-- Reserves a rematch's seats: both players (or all of them), or nobody. Answers
--   reserved   the seats are held under p_rematch, which this caller now makes
--   taken      a rematch is already reserved or made
--   unready    the match isn't settled, or someone's accept is missing or was withdrawn
--   busy       someone is searching, seated elsewhere or still in a match
CREATE OR REPLACE FUNCTION public.mm_rematch_reserve(p_match uuid, p_rematch uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v record;
BEGIN
  SELECT * INTO v FROM public.mm_matches WHERE id = p_match FOR UPDATE;
  IF NOT FOUND OR v.status <> 'settled' OR v.kind <> 'live' OR v.ended IS NOT NULL THEN
    RETURN 'unready';
  END IF;
  IF v.rematch_match_id IS NOT NULL THEN
    RETURN 'taken';
  END IF;
  -- The accepts are locked, so one can't be withdrawn (a new search) while the seats are being taken.
  PERFORM 1 FROM public.mm_match_players WHERE match_id = p_match ORDER BY user_id FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.mm_match_players WHERE match_id = p_match AND rematch_at IS NULL) THEN
    RETURN 'unready';
  END IF;
  IF EXISTS (SELECT 1 FROM public.mm_match_players me
               JOIN public.mm_match_players p ON p.user_id = me.user_id
               JOIN public.mm_matches m ON m.id = p.match_id AND m.status IN ('playing', 'settling')
              WHERE me.match_id = p_match) THEN
    RETURN 'busy';
  END IF;
  BEGIN
    INSERT INTO public.mm_queue (user_id, format, choice, rating, placement, match_id, claimed_at)
    SELECT user_id, v.format, v.choice, rating_before, placement, p_rematch, clock_timestamp()
      FROM public.mm_match_players WHERE match_id = p_match ORDER BY user_id;
  EXCEPTION WHEN unique_violation THEN
    RETURN 'busy';
  END;
  UPDATE public.mm_matches SET rematch_match_id = p_rematch, rematch_claimed_at = clock_timestamp() WHERE id = p_match;
  RETURN 'reserved';
END;
$$;

-- Lets a reserved rematch go: its seats, and its id on the match it follows. With p_stale_seconds, only one reserved
-- longer ago than that whose match was never made (the caller making it stopped).
CREATE OR REPLACE FUNCTION public.mm_rematch_release(p_match uuid, p_rematch uuid, p_stale_seconds integer DEFAULT NULL)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.mm_matches SET rematch_match_id = NULL, rematch_claimed_at = NULL
   WHERE id = p_match AND rematch_match_id = p_rematch
     AND (p_stale_seconds IS NULL
       OR (coalesce(rematch_claimed_at, settled_at, created_at) < clock_timestamp() - make_interval(secs => p_stale_seconds)
           AND NOT EXISTS (SELECT 1 FROM public.mm_match_players WHERE match_id = p_rematch)));
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  DELETE FROM public.mm_queue WHERE match_id = p_rematch;
  RETURN true;
END;
$$;

-- Finished matches nobody has settled: the room has ended (or the match has, a forfeit whose room didn't close), and no
-- live claim holds it. In no fixed order, so one that can't be settled never keeps the others waiting.
CREATE OR REPLACE FUNCTION public.mm_matches_to_settle(p_quiet_seconds integer, p_lease_seconds integer, p_limit integer)
RETURNS SETOF uuid
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.id
    FROM public.mm_matches m JOIN public.duels d ON d.id = m.duel_id
   WHERE m.status IN ('playing', 'settling')
     AND (m.status = 'playing' OR m.settling_at IS NULL OR m.settling_at < clock_timestamp() - make_interval(secs => p_lease_seconds))
     AND ((coalesce(d.disbanded_at, CASE WHEN d.status = 'finished' THEN d.phase_started_at END) < clock_timestamp() - make_interval(secs => p_quiet_seconds))
       OR (m.ended = 'forfeit' AND m.ended_at < clock_timestamp() - make_interval(secs => p_quiet_seconds)))
   ORDER BY random()
   LIMIT p_limit
$$;

-- A player's matches still open.
CREATE OR REPLACE FUNCTION public.mm_open_matches(p_user uuid)
RETURNS SETOF uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.id FROM public.mm_match_players p JOIN public.mm_matches m ON m.id = p.match_id
   WHERE p.user_id = p_user AND m.status IN ('playing', 'settling')
   ORDER BY m.created_at DESC
$$;

-- Whose run the player met in their latest recorded match.
CREATE OR REPLACE FUNCTION public.mm_last_recorded_owner(p_user uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.recorded_owner FROM public.mm_match_players p JOIN public.mm_matches m ON m.id = p.match_id
   WHERE p.user_id = p_user AND m.kind = 'recorded'
   ORDER BY m.created_at DESC LIMIT 1
$$;

-- The settled live matches two players both played: the first player's slot, and what each result says about who won
-- (never the grades). One value, however many matches.
CREATE OR REPLACE FUNCTION public.mm_matches_between(p_user uuid, p_other uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('slot', a.slot, 'result', jsonb_build_object(
           'winner', m.result -> 'winner',
           'players', (SELECT jsonb_agg(jsonb_build_object('userId', e -> 'userId', 'slot', e -> 'slot') ORDER BY i)
                         FROM jsonb_array_elements(CASE WHEN jsonb_typeof(m.result -> 'players') = 'array' THEN m.result -> 'players' ELSE '[]'::jsonb END) WITH ORDINALITY AS t(e, i)),
           'ratings', CASE WHEN jsonb_typeof(m.result -> 'ratings') = 'object' THEN jsonb_build_object('ok', m.result -> 'ratings' -> 'ok', 'players',
             (SELECT jsonb_agg(jsonb_build_object('playerId', e -> 'playerId', 'result', e -> 'result', 'frozen', e -> 'frozen') ORDER BY i)
                FROM jsonb_array_elements(CASE WHEN jsonb_typeof(m.result -> 'ratings' -> 'players') = 'array' THEN m.result -> 'ratings' -> 'players' ELSE '[]'::jsonb END) WITH ORDINALITY AS t(e, i))) END))
         ORDER BY m.created_at), '[]'::jsonb)
    FROM public.mm_match_players a
    JOIN public.mm_match_players b ON b.match_id = a.match_id AND b.user_id = p_other
    JOIN public.mm_matches m ON m.id = a.match_id AND m.kind = 'live' AND m.status = 'settled'
   WHERE a.user_id = p_user
$$;

-- A match the ratings engine has recorded: what it was rated on and what it answered; null when it hasn't been.
CREATE OR REPLACE FUNCTION public.rated_match_record(p_match uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$ SELECT jsonb_build_object('result', result, 'outcome', outcome) FROM public.rated_matches WHERE match_id = p_match $$;

DO $grants$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'mm_queue_lease()', 'mm_queue_seen(uuid)', 'mm_queue_near(text, text, boolean, integer, integer, integer)',
    'mm_queue_claim(uuid[], uuid, text, text)', 'mm_rematch_reserve(uuid, uuid)', 'mm_rematch_release(uuid, uuid, integer)',
    'mm_matches_to_settle(integer, integer, integer)', 'mm_open_matches(uuid)', 'mm_last_recorded_owner(uuid)',
    'mm_matches_between(uuid, uuid)', 'rated_match_record(uuid)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', f);
  END LOOP;
END
$grants$;
