-- Slipstream (Sports arcade, Dec 2026) joins the live games: the server's star-total mirror
-- rises by its three stars (222 -> 225). The retired list is unchanged and no player data is touched.
UPDATE public.game_retirement SET star_total = star_total + 3, updated_at = now() WHERE id;
