-- Codebreaker joins the live games (18 Dec 2026): the live star total is now 75 games × 3 = 225.
-- The retired list is unchanged. The server's own sync (game_retirement_sync, src/lib/data/retirement.server.ts)
-- would write the same on its first call; this seeds it for a fresh database. No player data changes: stars and
-- unlocked gems stay as they are (a gem once unlocked stays unlocked).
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
