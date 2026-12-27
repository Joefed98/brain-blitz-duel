-- Who Blows First and Stampede join the live games (27 Dec 2026, docs/new-games-e-dec27.md): three stars each, so the star
-- total (Diamond's threshold) rises by 6. Added to the stored total, so it combines with other new games' migrations.
UPDATE public.game_retirement SET star_total = star_total + 6, updated_at = now() WHERE id;
