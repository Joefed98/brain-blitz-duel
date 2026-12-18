-- Word Thief joins the live games (Dec 2026, docs/word-thief-dec-2026.md): three stars, so the star total
-- (Diamond's threshold) rises by 3. Added to the stored total, so it combines with other new games' migrations.
UPDATE public.game_retirement SET star_total = star_total + 3, updated_at = now() WHERE id;
