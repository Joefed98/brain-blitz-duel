-- The friendly best of 3 (stage 8 PR 10; src/lib/duel/series.ts): a two-player room's series, stored on the room.
-- Written only by the server (service role); both phones read it with the room, so its realtime update delivers the
-- offer. It names seats by player slot, never an account. A new column only: no existing value changes, and Play again
-- (restart_duel_room) leaves it as it is, so a series carries over from game to game.
ALTER TABLE public.duels ADD COLUMN IF NOT EXISTS series jsonb;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'duels_series_object') THEN
    ALTER TABLE public.duels
      ADD CONSTRAINT duels_series_object CHECK (series IS NULL OR jsonb_typeof(series) = 'object');
  END IF;
END
$$;

-- Phones read every column of duels but the host's account id (Security C1b): this one too.
GRANT SELECT (series) ON public.duels TO authenticated;
