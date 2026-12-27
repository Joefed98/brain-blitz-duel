-- Fragile (Speed) and Bring It Down (Strategy) join practice (27 Dec 2026; practice only, never dealt in a room): the star total
-- is every playable game × 3, practice only games too: 321 → 327 (109 games). The retired list doesn't change. Every stored round, star, best and completed
-- challenge stays as it is, and an unlocked gem stays unlocked. The server syncs the same values through
-- public.game_retirement_sync on start; this seeds them so the database agrees before then.
-- Fail on an unexpected retirement instead of silently restoring a game.
DO $$
DECLARE
  target_ids constant text[] := ARRAY['codeword', 'countup', 'dig', 'dual', 'equation', 'golfsol', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'reaction', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'symscan', 'tiles', 'wordfall', 'wordslide'];
BEGIN
  IF EXISTS (SELECT FROM public.game_retirement WHERE id AND NOT (retired <@ target_ids)) THEN
    RAISE EXCEPTION 'Reconcile additional retired games before updating the catalogue';
  END IF;
  INSERT INTO public.game_retirement AS g (id, retired, star_total)
  VALUES (true, target_ids, 327)
  ON CONFLICT (id) DO UPDATE
    SET retired = EXCLUDED.retired, star_total = EXCLUDED.star_total, updated_at = now()
    WHERE (g.retired, g.star_total) IS DISTINCT FROM (EXCLUDED.retired, EXCLUDED.star_total);
END $$;
