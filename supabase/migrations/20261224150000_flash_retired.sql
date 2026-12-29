-- Flash (reaction) leaves all new play (Joe, 22 Dec 2026, docs/gameplay/games/reaction.md; made on 24 Dec 2026): it joins
-- the retired list and the star total is every live game × 3 = 324 (108 live games). Every stored round, star, best and
-- completed challenge stays as it is, and an unlocked gem stays unlocked. The server syncs the same values through
-- public.game_retirement_sync on start; this seeds them so the database agrees before then.
-- Fail on an unexpected retirement instead of silently restoring a game.
DO $$
DECLARE
  target_ids constant text[] := ARRAY['codeword', 'countup', 'dig', 'dual', 'equation', 'golfsol', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'reaction', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'symscan', 'tiles', 'wordfall'];
BEGIN
  IF EXISTS (SELECT FROM public.game_retirement WHERE id AND NOT (retired <@ target_ids)) THEN
    RAISE EXCEPTION 'Reconcile additional retired games before updating the catalogue';
  END IF;
  INSERT INTO public.game_retirement AS g (id, retired, star_total)
  VALUES (true, target_ids, 324)
  ON CONFLICT (id) DO UPDATE
    SET retired = EXCLUDED.retired, star_total = EXCLUDED.star_total, updated_at = now()
    WHERE (g.retired, g.star_total) IS DISTINCT FROM (EXCLUDED.retired, EXCLUDED.star_total);
END $$;
