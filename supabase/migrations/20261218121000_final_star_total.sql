-- The new-games batch (Dec 2026): the catalogue mirror's star total is every live game × 3 = 300 (100 live games).
-- Each new game's own star-total migration adds its three stars, and the absolute ones (Puck Rush, Vertigo and
-- Codebreaker) were left out (they would reset the retired list), so this one sets the total once, after all of them, to the number
-- src/lib/practice/progressRules.ts counts (STAR_TOTAL_MAX). The retired list is unchanged. The server syncs the
-- same values through public.game_retirement_sync on start; this seeds them so the database agrees before then.
UPDATE public.game_retirement SET star_total = 300, updated_at = now() WHERE id AND star_total IS DISTINCT FROM 300;
