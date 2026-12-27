-- The new games of 27 Dec 2026 join the live games, all Practice only: one migration for all of them, in place of each game
-- PR's own (Joe, 27 Dec 2026). The star total is every playable game x 3 = 357 (119 games: Who Blows First, Stampede, Fragile, Bring It Down, One Match, Tight Fit, One Bolt, Hit Me, Past Lives, Return to Sender, Swallow the Sun and Flail).
-- The retired list is unchanged. Every stored round, star, best and completed challenge stays as it is, and an unlocked gem
-- stays unlocked. The server syncs the same values through public.game_retirement_sync on start; this seeds them so the
-- database agrees before then. retirement-check compares both with the catalogue.
-- Fail on an unexpected retirement instead of silently restoring a game.
DO $$
DECLARE
  target_ids constant text[] := ARRAY['codeword', 'countup', 'dig', 'dual', 'equation', 'golfsol', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'pokersquares', 'pyramid', 'reaction', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'symscan', 'tiles', 'wordfall', 'wordslide'];
BEGIN
  IF EXISTS (SELECT FROM public.game_retirement WHERE id AND NOT (retired <@ target_ids)) THEN
    RAISE EXCEPTION 'Reconcile additional retired games before updating the catalogue';
  END IF;
  INSERT INTO public.game_retirement AS g (id, retired, star_total)
  VALUES (true, target_ids, 357)
  ON CONFLICT (id) DO UPDATE
    SET retired = EXCLUDED.retired, star_total = EXCLUDED.star_total, updated_at = now()
    WHERE (g.retired, g.star_total) IS DISTINCT FROM (EXCLUDED.retired, EXCLUDED.star_total);
END $$;
