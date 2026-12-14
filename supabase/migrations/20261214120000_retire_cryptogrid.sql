-- Cryptogrid leaves the app (Joe's decision, 14 Dec 2026, the Word redesign). The one switch is RETIRED_TYPES in
-- src/lib/duel/catalogue.ts; the server keeps public.game_retirement in step on its next call (retirement.server.ts).
-- This file moves the mirror now, so the star total and the badge facts are right from the deploy: 22 retired games,
-- 82 live games, 246 stars. Nothing stored changes: stars, bests, challenge completions and stored rounds stay.
UPDATE public.game_retirement
   SET retired = ARRAY['alleyroll', 'bintoss', 'bullseye', 'codeword', 'dig', 'dual', 'golfsol', 'hotfloor', 'junction',
                       'lightsout', 'muggins', 'pokersquares', 'rings', 'rooftop', 'slice', 'snip', 'steady', 'stopwatch',
                       'stroop', 'swerve', 'tiles', 'wordfall']::text[],
       star_total = 246,
       updated_at = now()
 WHERE id;
