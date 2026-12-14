-- Eagle Eye (symscan) and Tally (countup) retired (Joe's decision, 14 Dec 2026, the Attention redesign).
--
-- The one switch is RETIRED_TYPES in src/lib/duel/catalogue.ts; this keeps the database's mirror of it
-- (public.game_retirement, 20261117300000_retired_games.sql) in step from the moment this applies: 23 retired games and
-- 243 live stars (81 live games × 3). The server's own sync (public.game_retirement_sync, src/lib/data/retirement.server.ts)
-- writes the same values whenever they differ, so this only saves the first request doing it. Nothing is deleted: stars,
-- bests, completions and stored rounds of both games stay; they no longer count.

INSERT INTO public.game_retirement AS g (id, retired, star_total)
VALUES (true, ARRAY['alleyroll', 'bintoss', 'bullseye', 'countup', 'dig', 'dual', 'golfsol', 'hotfloor', 'junction', 'lightsout', 'muggins', 'pokersquares', 'rings', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch', 'stroop', 'swerve', 'symscan', 'tiles', 'wordfall']::text[], 243)
ON CONFLICT (id) DO UPDATE
   SET retired = EXCLUDED.retired, star_total = EXCLUDED.star_total, updated_at = now()
 WHERE g.retired IS DISTINCT FROM EXCLUDED.retired OR g.star_total IS DISTINCT FROM EXCLUDED.star_total;
