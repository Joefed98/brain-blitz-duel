-- New rooms use position points (Placings) by default; Total score stays the host's option (Joe, 22 Dec 2026,
-- docs/gameplay/platform-rules.md; src/lib/duel/scoringMode.ts). Only the column's default changes: a default applies
-- to rows inserted later, so every stored room keeps the mode it has and no row is written.

ALTER TABLE public.duels
  ALTER COLUMN scoring_mode SET DEFAULT 'placings';
