-- One-game challenges (stage 8 PR 8, the challenge link; Joe's plan v5): any graded result becomes a challenge to
-- play the same deal. Built on friend challenges (20261022120000_friend_challenges.sql): the challenge is still an
-- async room of kind 'challenge' with one row in public.challenges, here with one round, and the challenger's own
-- stored result copied in as their finished attempt (never regraded). The link is /c/<CODE>.
--
--   source 'result'   a one-game challenge made from a stored result:
--     result_kind       where the result is stored: 'room' (a room or rated match round, round_results),
--                       'practice' (a counted Practice play, mm_practice_deals), 'daily' (a Daily round once its day
--                       has closed, async_results) or 'challenge' (the player's own one-game challenge result, for
--                       "Challenge them back")
--     result_ref        that result's own key (a room's id, game and round; a play's id; a Daily room and round; a
--                       challenge room), so one result always gives the same challenge
--     challenger_score  the challenger's score, fixed when the link is made
--
-- Nothing stored changes: existing rows keep source 'play' or 'room' and leave the new columns empty. RLS and grants
-- are the table's own (service role only).

ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS result_kind text;
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS result_ref text;
ALTER TABLE public.challenges ADD COLUMN IF NOT EXISTS challenger_score integer;

-- The source's check (written inline in 20261022120000, so its name is Postgres' own): replaced by one that also
-- takes 'result'. Found by its definition, so the name doesn't matter.
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.challenges'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%source%' AND pg_get_constraintdef(oid) ILIKE '%''play''%'
  LOOP
    EXECUTE format('ALTER TABLE public.challenges DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE public.challenges DROP CONSTRAINT IF EXISTS challenges_source_kind;
ALTER TABLE public.challenges ADD CONSTRAINT challenges_source_kind CHECK (source IN ('play', 'room', 'result'));

ALTER TABLE public.challenges DROP CONSTRAINT IF EXISTS challenges_one_game;
ALTER TABLE public.challenges ADD CONSTRAINT challenges_one_game CHECK (
  (source = 'result') = (result_kind IS NOT NULL)
  AND (result_kind IS NULL OR (
    result_kind IN ('room', 'practice', 'daily', 'challenge')
    AND result_ref IS NOT NULL AND length(result_ref) BETWEEN 1 AND 120
    AND challenger_score IS NOT NULL AND challenger_score BETWEEN 0 AND 200
    AND round_count = 1
  ))
);

-- One challenge per result and player (a second ask gives the same code).
CREATE UNIQUE INDEX IF NOT EXISTS challenges_from_result
  ON public.challenges (created_by, result_kind, result_ref) WHERE result_kind IS NOT NULL;

-- The beta events' source takes 'result' too (a one-game challenge made).
DO $$
DECLARE c record;
BEGIN
  FOR c IN
    SELECT conname FROM pg_constraint
    WHERE conrelid = 'public.challenge_events'::regclass AND contype = 'c'
      AND pg_get_constraintdef(oid) ILIKE '%source%' AND pg_get_constraintdef(oid) ILIKE '%''play''%'
  LOOP
    EXECUTE format('ALTER TABLE public.challenge_events DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE public.challenge_events DROP CONSTRAINT IF EXISTS challenge_events_source_kind;
ALTER TABLE public.challenge_events ADD CONSTRAINT challenge_events_source_kind
  CHECK (source IS NULL OR source IN ('play', 'room', 'result'));
