-- Six badge rules say what the app now calls things (Joe, 25 Dec 2026, the words sweep: docs/audit-dec24/words.md):
-- "ranked" where they said "rated", and the Category Cup and the Joulz Championship by their own names. Words only:
-- the badges, who has them, their status, coins and order are unchanged. The same words as src/lib/badges/catalogue.ts
-- (badges-check compares the two). Idempotent: a second run changes nothing.
UPDATE public.badges AS b
   SET rule = w.rule
  FROM (VALUES
    ('first-win', 'Win your first ranked match.'),
    ('hot-streak', 'Win 5 ranked matches in a row.'),
    ('unstoppable', 'Win 10 ranked matches in a row.'),
    ('photo-finish', 'Win a ranked match by 1 point or less.'),
    ('swiss-champion', 'Win a Category Cup.'),
    ('knockout-champion', 'Win a Joulz Championship.')
  ) AS w (slug, rule)
 WHERE b.slug = w.slug AND b.rule <> w.rule;
