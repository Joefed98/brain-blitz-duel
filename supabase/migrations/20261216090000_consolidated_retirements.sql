-- One catalogue mirror for the consolidated release. This replaces the three
-- unpublished puzzle migrations. Preserve all player data and earned unlocks.
-- Fail on unexpected retirements instead of silently restoring a game.
DO $$
DECLARE
  target_ids constant text[] := ARRAY['alleyroll', 'balltrack', 'bintoss', 'bullseye', 'codeword', 'countup', 'dig', 'dual', 'equation', 'freekick', 'golfsol', 'homerun', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'rings', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'swerve', 'symscan', 'tiles', 'wordfall'];
BEGIN
  IF EXISTS (SELECT FROM public.game_retirement WHERE id AND NOT (retired <@ target_ids)) THEN
    RAISE EXCEPTION 'Reconcile additional retired games before updating the catalogue';
  END IF;
  INSERT INTO public.game_retirement AS g (id, retired, star_total)
  VALUES (true, target_ids, 222)
  ON CONFLICT (id) DO UPDATE
    SET retired = EXCLUDED.retired, star_total = EXCLUDED.star_total, updated_at = now()
    WHERE (g.retired, g.star_total) IS DISTINCT FROM (EXCLUDED.retired, EXCLUDED.star_total);
END $$;
