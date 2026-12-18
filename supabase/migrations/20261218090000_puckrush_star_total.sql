-- Puck Rush (18 Dec 2026) is a new live game: the catalogue mirror's star total
-- rises from 222 to 225 (75 live games × 3). The retired list is unchanged. The
-- server syncs the same values through public.game_retirement_sync on start
-- (src/lib/data/retirement.server.ts); this seeds them so the database agrees
-- before the first sync. Preserves all player data and earned unlocks.
DO $$
DECLARE
  target_ids constant text[] := ARRAY['alleyroll', 'balltrack', 'bintoss', 'bullseye', 'codeword', 'countup', 'dig', 'dual', 'equation', 'freekick', 'golfsol', 'homerun', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'rings', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'swerve', 'symscan', 'tiles', 'wordfall'];
BEGIN
  IF EXISTS (SELECT FROM public.game_retirement WHERE id AND NOT (retired <@ target_ids)) THEN
    RAISE EXCEPTION 'Reconcile additional retired games before updating the catalogue';
  END IF;
  INSERT INTO public.game_retirement AS g (id, retired, star_total)
  VALUES (true, target_ids, 225)
  ON CONFLICT (id) DO UPDATE
    SET retired = EXCLUDED.retired, star_total = EXCLUDED.star_total, updated_at = now()
    WHERE (g.retired, g.star_total) IS DISTINCT FROM (EXCLUDED.retired, EXCLUDED.star_total);
END $$;
