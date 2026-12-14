-- Operator and Brimful leave the app (Joe's decision, 14 Dec 2026, the Number redesign). The one switch is RETIRED_TYPES
-- in src/lib/duel/catalogue.ts; the server keeps public.game_retirement in step on its next call (retirement.server.ts).
-- This file moves the mirror now, so the star total and the badge facts are right from the deploy. It adds the two ids
-- to whatever the mirror holds (so it composes with any other retirement merged beside it, such as the Word redesign's
-- Cryptogrid) and takes 3 stars off the total for each id not already retired. Nothing stored changes: stars, bests,
-- challenge completions and stored rounds stay.
UPDATE public.game_retirement
   SET star_total = star_total - 3 * (SELECT count(*) FROM unnest(ARRAY['equation', 'measure']::text[]) AS g(id) WHERE NOT (g.id = ANY (retired))),
       retired = (SELECT array_agg(DISTINCT x ORDER BY x) FROM unnest(retired || ARRAY['equation', 'measure']::text[]) AS u(x)),
       updated_at = now()
 WHERE id;
