-- Crowns, Common Ground and Three Cups join the live games (Dec 2026): three stars each, so the star total
-- (Diamond's threshold) rises by 9. Added to the stored total, so it combines with the other new games' migrations.
UPDATE public.game_retirement SET star_total = star_total + 9, updated_at = now() WHERE id;
