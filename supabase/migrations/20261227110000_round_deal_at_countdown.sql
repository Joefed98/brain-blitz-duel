-- A match dealt with the fair-play rule shows its next board at the 3-2-1, not from the start of the intro (the outside
-- audit's finding 5; docs/rated/fair-play.md). The intro waits up to 30 s for both players' Ready, and a board that could
-- be read all that time could be solved before the clock started.
--
-- The round's row is still written when its intro begins, as before (release_round_puzzles). A row whose puzzle carries
-- `fairRev` can be read only once the countdown has begun: 30 s into the intro, which is where pullIntroStart moves the
-- intro's start when everyone is ready. Until then a player reads the round's brief: the game, its clock, its level and
-- its rule stamps, and nothing of the deal. Every other room reads as it did. Additive only.
--
-- Seven games stay readable from the intro, because a phone builds them then and a slow one needs the time (RoundIntro.tsx):
-- Tempo's music, and the courses and deals of Grappler, Roofbound, Moon Climb, Rainbow Bridge, Muggins and Pyramid.

CREATE OR REPLACE FUNCTION public.round_play_open(p_duel uuid, p_round integer)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((
    SELECT d.status <> 'in_progress' OR d.current_round > p_round
           OR (d.current_round = p_round AND (d.phase IS DISTINCT FROM 'intro' OR now() >= d.phase_started_at + interval '30 seconds'))
      FROM public.duels d WHERE d.id = p_duel), false)
$$;
REVOKE ALL ON FUNCTION public.round_play_open(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.round_play_open(uuid, integer) TO authenticated, service_role;

DROP POLICY IF EXISTS "Players read their room's released rounds" ON public.duel_round_puzzles;
CREATE POLICY "Players read their room's released rounds" ON public.duel_round_puzzles
  FOR SELECT TO authenticated
  USING (public.is_duel_participant(duel_id) AND game_index = public.room_game_index(duel_id)
         AND (puzzle -> 'fairRev' IS NULL
              OR puzzle ->> 'type' IN ('beat', 'swing', 'flip', 'ricochet', 'muggins', 'pyramid', 'inkbridge')
              OR public.round_play_open(duel_id, round_number)));

CREATE TABLE IF NOT EXISTS public.duel_round_briefs (
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  game_index integer NOT NULL,
  round_number integer NOT NULL,
  brief jsonb NOT NULL,
  PRIMARY KEY (duel_id, game_index, round_number)
);
ALTER TABLE public.duel_round_briefs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.duel_round_briefs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.duel_round_briefs TO authenticated;
GRANT ALL ON public.duel_round_briefs TO service_role;
DROP POLICY IF EXISTS "Players read their room's round briefs" ON public.duel_round_briefs;
CREATE POLICY "Players read their room's round briefs" ON public.duel_round_briefs
  FOR SELECT TO authenticated
  USING (public.is_duel_participant(duel_id) AND game_index = public.room_game_index(duel_id));

-- What an intro says about a round: its game, clock, level and stamps; how many posts (Hanoi) or towns (Round Trip) there
-- are, never where; and how many dials Safe Cracker's lock has, never its code or clues.
CREATE OR REPLACE FUNCTION public.round_brief(p jsonb)
RETURNS jsonb LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT
    (SELECT jsonb_object_agg(k, v) FROM jsonb_each(p) AS x(k, v)
      WHERE (k IN ('type', 'level', 'timeLimitMs', 'descending', 'speedPar', 'dialCount', 'dialMax') OR k LIKE '%Rev') AND jsonb_typeof(v) IN ('string', 'number', 'boolean'))
    || CASE p ->> 'type'
         WHEN 'tower' THEN jsonb_build_object('start', (SELECT jsonb_agg('[]'::jsonb) FROM jsonb_array_elements(p -> 'start')))
         WHEN 'roundtrip' THEN jsonb_build_object('towns', (SELECT jsonb_agg('{}'::jsonb) FROM jsonb_array_elements(p -> 'towns')))
         ELSE '{}'::jsonb END
$$;
REVOKE ALL ON FUNCTION public.round_brief(jsonb) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.note_round_brief()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.puzzle -> 'fairRev' IS NOT NULL THEN
    INSERT INTO public.duel_round_briefs (duel_id, game_index, round_number, brief)
    VALUES (NEW.duel_id, NEW.game_index, NEW.round_number, public.round_brief(NEW.puzzle))
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.note_round_brief() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS duel_round_puzzles_brief ON public.duel_round_puzzles;
CREATE TRIGGER duel_round_puzzles_brief AFTER INSERT ON public.duel_round_puzzles
  FOR EACH ROW EXECUTE FUNCTION public.note_round_brief();
