-- Accept and Decline on a ranked 1v1 (signed Dec 2026, built 2 Jan 2027; docs/rated/accept.md). A pair, or a player and a
-- recorded run, is offered first: nothing is dealt, no room is made and no run is used until everyone asked has accepted.
--
--   * mm_queue.accepts: the searcher's phone knows the accept step. False for a page opened before it (and the default), which
--     is never asked and counts as accepted, so nobody's open page breaks.
--   * mm_offers, mm_offer_players: one offer per match id, and each player's answer. A miss (declined, or ran out after their
--     phone had shown it) is what the wait before the next search counts (mm_recent_misses).
--   * mm_offer_make: seats and offer together, or neither. mm_offer_look: one player's view; it closes an offer whose time is
--     up, so whoever asks next is enough. mm_offer_answer: accept or decline; exactly one caller is told to make the match.
--
-- An offer that closes puts everyone who didn't miss it back in the search with the place and the wait they had, and takes
-- whoever missed it out of the queue. Add only: no stored match, rating, result or run changes. Every time here is the
-- database's own clock. The service role's alone.

ALTER TABLE public.mm_queue ADD COLUMN IF NOT EXISTS accepts boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.mm_offers (
  match_id uuid PRIMARY KEY,
  kind text NOT NULL CHECK (kind IN ('live', 'recorded')),
  format text NOT NULL,
  choice text NOT NULL,
  state text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'making', 'made', 'closed')),
  made_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  ends_at timestamptz NOT NULL,
  -- Who a recorded offer is against, as the phone may see it; and the chosen run, until the match is made or the offer closes.
  rival jsonb,
  run jsonb
);

CREATE TABLE IF NOT EXISTS public.mm_offer_players (
  match_id uuid NOT NULL REFERENCES public.mm_offers (match_id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  slot smallint NOT NULL CHECK (slot BETWEEN 1 AND 2),
  -- Not asked: their page doesn't know the step.
  auto boolean NOT NULL DEFAULT false,
  seen_at timestamptz,
  accepted_at timestamptz,
  missed text CHECK (missed IN ('declined', 'ran_out')),
  missed_at timestamptz,
  PRIMARY KEY (match_id, user_id),
  CONSTRAINT mm_offer_players_missed CHECK ((missed IS NULL) = (missed_at IS NULL))
);
CREATE INDEX IF NOT EXISTS mm_offer_players_misses ON public.mm_offer_players (user_id, missed_at) WHERE missed IS NOT NULL;

ALTER TABLE public.mm_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mm_offer_players ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mm_offers, public.mm_offer_players FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.mm_offers, public.mm_offer_players TO service_role;

-- How long past the ring's end an accept still counts: it was pressed in time and the phone's answer was on its way.
CREATE OR REPLACE FUNCTION public.mm_offer_grace()
RETURNS interval LANGUAGE sql IMMUTABLE SET search_path = public
AS $$ SELECT interval '1 second' $$;

-- Takes the seats and makes the offer, or neither (false: someone was taken, left or stopped asking meanwhile).
CREATE OR REPLACE FUNCTION public.mm_offer_make(p_match uuid, p_users uuid[], p_kind text, p_format text, p_choice text, p_seconds numeric, p_rival jsonb DEFAULT NULL, p_run jsonb DEFAULT NULL)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  IF NOT public.mm_queue_claim(p_users, p_match, p_format, p_choice) THEN
    RETURN false;
  END IF;
  INSERT INTO public.mm_offers (match_id, kind, format, choice, ends_at, rival, run)
  VALUES (p_match, p_kind, p_format, p_choice, clock_timestamp() + make_interval(secs => p_seconds::double precision), p_rival, p_run);
  INSERT INTO public.mm_offer_players (match_id, user_id, slot, auto)
  SELECT p_match, u.id, u.slot, NOT q.accepts
    FROM unnest(p_users) WITH ORDINALITY AS u(id, slot) JOIN public.mm_queue q ON q.user_id = u.id AND q.match_id = p_match;
  RETURN true;
END;
$$;

-- Closes an offer already locked by the caller: whoever missed it leaves the queue, everyone else searches on from where they were.
CREATE OR REPLACE FUNCTION public.mm_offer_close(p_match uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  DELETE FROM public.mm_queue q USING public.mm_offer_players p
   WHERE p.match_id = p_match AND p.user_id = q.user_id AND q.match_id = p_match AND p.missed IS NOT NULL;
  UPDATE public.mm_queue SET match_id = NULL, claimed_at = NULL, seen_at = clock_timestamp() WHERE match_id = p_match;
  UPDATE public.mm_offers SET state = 'closed', run = NULL WHERE match_id = p_match;
END;
$$;

-- One player's view of their offer (null: none, or not theirs). It notes that their phone has been shown it, and closes an
-- offer whose time is up: a player who had been shown it and hadn't answered missed it; one whose phone never asked didn't
-- turn anyone down, so their search ends with nothing counted.
CREATE OR REPLACE FUNCTION public.mm_offer_look(p_user uuid, p_match uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE o public.mm_offers;
BEGIN
  SELECT * INTO o FROM public.mm_offers WHERE match_id = p_match FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS (SELECT 1 FROM public.mm_offer_players WHERE match_id = p_match AND user_id = p_user) THEN
    RETURN NULL;
  END IF;
  IF o.state = 'open' AND clock_timestamp() > o.ends_at + public.mm_offer_grace() THEN
    DELETE FROM public.mm_queue q USING public.mm_offer_players p
     WHERE p.match_id = p_match AND q.user_id = p.user_id AND q.match_id = p_match
       AND p.user_id <> p_user AND p.seen_at IS NULL AND p.accepted_at IS NULL AND NOT p.auto;
    UPDATE public.mm_offer_players SET missed = 'ran_out', missed_at = o.ends_at
     WHERE match_id = p_match AND accepted_at IS NULL AND NOT auto AND seen_at IS NOT NULL;
    PERFORM public.mm_offer_close(p_match);
    o.state := 'closed';
  ELSIF o.state = 'open' THEN
    UPDATE public.mm_offer_players SET seen_at = clock_timestamp() WHERE match_id = p_match AND user_id = p_user AND seen_at IS NULL;
  END IF;
  RETURN jsonb_build_object(
    'state', o.state, 'kind', o.kind, 'format', o.format, 'choice', o.choice, 'rival', o.rival,
    'left_ms', greatest(0, extract(epoch FROM o.ends_at - clock_timestamp()) * 1000)::integer,
    'players', (SELECT jsonb_agg(jsonb_build_object('user_id', p.user_id, 'slot', p.slot, 'auto', p.auto, 'accepted', p.accepted_at IS NOT NULL OR p.auto, 'missed', p.missed,
                                                    'rating', q.rating, 'placement', q.placement) ORDER BY p.slot)
                  FROM public.mm_offer_players p LEFT JOIN public.mm_queue q ON q.user_id = p.user_id AND q.match_id = p_match
                 WHERE p.match_id = p_match));
END;
$$;

-- One player's answer. Says what the offer is now:
--   make     everyone has accepted, and this caller makes the match (told to exactly one caller)
--   waiting  accepted; the other player hasn't answered yet
--   closed   declined, or already over
-- A decline by a player whose phone was never shown the offer (they left the search as it was made) is no miss.
CREATE OR REPLACE FUNCTION public.mm_offer_answer(p_user uuid, p_match uuid, p_accept boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  o public.mm_offers;
  me public.mm_offer_players;
BEGIN
  SELECT * INTO o FROM public.mm_offers WHERE match_id = p_match FOR UPDATE;
  SELECT * INTO me FROM public.mm_offer_players WHERE match_id = p_match AND user_id = p_user;
  IF o.match_id IS NULL OR me.user_id IS NULL OR o.state = 'closed' THEN
    RETURN 'closed';
  END IF;
  -- Accepted by everyone already: nothing left to answer, and a late Decline takes nobody out of a match being made.
  IF o.state <> 'open' THEN
    RETURN 'waiting';
  END IF;
  IF clock_timestamp() > o.ends_at + public.mm_offer_grace() THEN
    PERFORM public.mm_offer_look(p_user, p_match);
    RETURN 'closed';
  END IF;
  IF NOT p_accept THEN
    -- Turning it down counts even after accepting it: the other player may be waiting on that accept.
    IF me.seen_at IS NULL THEN
      DELETE FROM public.mm_queue WHERE user_id = p_user AND match_id = p_match;
    ELSE
      UPDATE public.mm_offer_players SET missed = 'declined', missed_at = clock_timestamp() WHERE match_id = p_match AND user_id = p_user;
    END IF;
    PERFORM public.mm_offer_close(p_match);
    RETURN 'closed';
  END IF;
  UPDATE public.mm_offer_players SET accepted_at = coalesce(accepted_at, clock_timestamp()), seen_at = coalesce(seen_at, clock_timestamp())
   WHERE match_id = p_match AND user_id = p_user;
  IF EXISTS (SELECT 1 FROM public.mm_offer_players WHERE match_id = p_match AND accepted_at IS NULL AND NOT auto) THEN
    RETURN 'waiting';
  END IF;
  UPDATE public.mm_offers SET state = 'making' WHERE match_id = p_match;
  -- The claim starts again from here: it is let go only if the match isn't made from now (orphanedClaim, rated.server.ts).
  UPDATE public.mm_queue SET claimed_at = clock_timestamp() WHERE match_id = p_match;
  RETURN 'make';
END;
$$;

-- The match was made (the offer is done with), or couldn't be (everyone searches on; nobody missed anything).
CREATE OR REPLACE FUNCTION public.mm_offer_done(p_match uuid, p_made boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  PERFORM 1 FROM public.mm_offers WHERE match_id = p_match FOR UPDATE;
  IF p_made THEN
    UPDATE public.mm_offers SET state = 'made', run = NULL WHERE match_id = p_match AND state = 'making';
  ELSE
    PERFORM public.mm_offer_close(p_match);
  END IF;
END;
$$;

-- When this player turned a match down or let one run out, since p_since.
CREATE OR REPLACE FUNCTION public.mm_recent_misses(p_user uuid, p_since timestamptz)
RETURNS SETOF timestamptz LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT missed_at FROM public.mm_offer_players WHERE user_id = p_user AND missed IS NOT NULL AND missed_at >= p_since ORDER BY 1 DESC $$;

DO $grants$
DECLARE f text;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'mm_offer_grace()', 'mm_offer_make(uuid, uuid[], text, text, text, numeric, jsonb, jsonb)', 'mm_offer_close(uuid)',
    'mm_offer_look(uuid, uuid)', 'mm_offer_answer(uuid, uuid, boolean)', 'mm_offer_done(uuid, boolean)',
    'mm_recent_misses(uuid, timestamptz)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', f);
  END LOOP;
END
$grants$;
