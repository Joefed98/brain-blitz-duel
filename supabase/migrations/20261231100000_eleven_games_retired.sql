-- Rummy Rush, Touchdown, Swallow the Sun, Swish (bintoss), Top Bins (freekick), Home Run, Ringer (alleyroll), Stampede, One
-- Bolt, Bring It Down and The Reactor leave all new play in one retirement (Joe, 31 Dec 2026, docs/roster-moves-dec26.md
-- section 8): they join the retired list and the star total is every playable game x 3 = 324 (108 games; the practice only games
-- keep their stars). Every stored round, star, best and completed challenge stays as it is, and an unlocked gem stays
-- unlocked. The server syncs the same values through public.game_retirement_sync on start; this seeds them so the database
-- agrees before then. Fail on an unexpected retirement instead of silently restoring a game.
DO $$
DECLARE
  target_ids constant text[] := ARRAY['alleyroll', 'bintoss', 'bringdown', 'codeword', 'countup', 'dig', 'dual', 'equation', 'freekick', 'golfsol', 'homerun', 'hotfloor', 'junction', 'lightsout', 'measure', 'muggins', 'onebolt', 'pokersquares', 'pyramid', 'reaction', 'reactor', 'rooftop', 'rummy', 'slice', 'snip', 'stampede', 'steady', 'stopwatch', 'stroop', 'swallow', 'symscan', 'tiles', 'touchdown', 'wordfall', 'wordslide'];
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
