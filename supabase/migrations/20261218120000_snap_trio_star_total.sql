-- Snap and Trio join the live games (Dec 2026, docs/snap-trio-dec-2026.md): three stars each, so the star total
-- (Diamond's threshold) rises by 6. Added to the stored total, so it combines with other new games' migrations.
UPDATE public.game_retirement SET star_total = star_total + 6, updated_at = now() WHERE id;
