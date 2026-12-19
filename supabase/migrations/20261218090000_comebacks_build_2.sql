-- Comebacks build 2 (18 Dec 2026): Ball Tracker returns as a Logic puzzle (btRev 11) and Turntable as the gear train
-- (ringsRev 5), Top Bins on freekickRev 8 and Home Run on homerunRev 7, so they leave the retired list and their stars count again. Preserve all player data and earned unlocks; nothing stored is rewritten.
-- Ringer, Swish, Flightpath and Swerve (comebacks build 1, #765) also leave the list here: this migration is the one that
-- seeds the mirror for the batch, so #765's own absolute migration (the same version number) was left out.
-- Fail on an unexpected retirement instead of silently restoring a game.
DO $$
DECLARE
  prior_ids constant text[] := ARRAY['alleyroll', 'balltrack', 'bintoss', 'bullseye', 'codeword', 'countup', 'dig', 'dual', 'equation', 'freekick', 'golfsol', 'homerun', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'rings', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'swerve', 'symscan', 'tiles', 'wordfall'];
  target_ids constant text[] := ARRAY['codeword', 'countup', 'dig', 'dual', 'equation', 'golfsol', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'symscan', 'tiles', 'wordfall'];
BEGIN
  IF EXISTS (SELECT FROM public.game_retirement WHERE id AND NOT (retired <@ prior_ids)) THEN
    RAISE EXCEPTION 'Reconcile additional retired games before updating the catalogue';
  END IF;
  INSERT INTO public.game_retirement AS g (id, retired, star_total)
  VALUES (true, target_ids, 234)
  ON CONFLICT (id) DO UPDATE
    SET retired = EXCLUDED.retired, star_total = EXCLUDED.star_total, updated_at = now()
    WHERE (g.retired, g.star_total) IS DISTINCT FROM (EXCLUDED.retired, EXCLUDED.star_total);
END $$;
