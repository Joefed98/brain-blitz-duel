-- Comebacks build 1 (18 Dec 2026): Ringer (alleyroll, alleyRollRev 3), Swish (bintoss, binRev 10), Flightpath (bullseye,
-- bullRev 10) and Swerve (swerve, swerveRev 2) are back in rooms on new stamps. The catalogue
-- mirror (public.game_retirement, 20261117300000_retired_games.sql) follows RETIRED_TYPES and STAR_TOTAL_MAX: the server
-- would sync it on its next call anyway (src/lib/data/retirement.server.ts); this seeds a fresh database with the same.
-- Only the mirror changes: every player's stars, gems and stored rounds stay exactly as they are, and a returning game's
-- stars count again through public.practice_star_total.
-- Fail on an unexpected retirement instead of silently restoring a game.
DO $$
DECLARE
  target_ids constant text[] := ARRAY['balltrack', 'codeword', 'countup', 'dig', 'dual', 'equation', 'freekick', 'golfsol', 'homerun', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'rings', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'symscan', 'tiles', 'wordfall'];
  back_ids constant text[] := ARRAY['alleyroll', 'bintoss', 'bullseye', 'swerve'];
BEGIN
  IF EXISTS (SELECT FROM public.game_retirement WHERE id AND NOT (retired <@ (target_ids || back_ids))) THEN
    RAISE EXCEPTION 'Reconcile additional retired games before updating the catalogue';
  END IF;
  INSERT INTO public.game_retirement AS g (id, retired, star_total)
  VALUES (true, target_ids, 234)
  ON CONFLICT (id) DO UPDATE
    SET retired = EXCLUDED.retired, star_total = EXCLUDED.star_total, updated_at = now()
    WHERE (g.retired, g.star_total) IS DISTINCT FROM (EXCLUDED.retired, EXCLUDED.star_total);
END $$;
