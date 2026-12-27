-- The rest of the Joulz cast (27 Dec 2026, Joe; docs/cast/README.md): the five characters after Switch, each owned by one
-- route. Luna and Surge are Shop items at Elite's 1,600 coins and Bank at Legendary's 2,800; Relay is the Season 1 pass's
-- free reward at level 30 and Veil its last, at level 60. Buying and claiming are the economy's own functions
-- (public.economy_purchase_item, public.pass_claim_reward), and a loadout slot can only hold an item its account owns.
-- No coin moves here and no new reason is needed. Idempotent.
INSERT INTO public.catalogue_items (id, name, kind, slot, rarity, source, pass_level, price_coins, bundle, animated,
                                   exclusive, exclusive_forever, note, png_path, html_path, sort_order)
VALUES
  ('character.relay', 'Relay', 'character', 'character', 'elite', 'pass-free', 30, NULL, NULL, false, true, true,
   'Jade titanium', 'items/character/relay.png', 'items/character/relay.html', 120),
  ('character.luna', 'Luna', 'character', 'character', 'elite', 'shop', NULL, 1600, NULL, false, false, false,
   'Pearl ceramic', 'items/character/luna.png', 'items/character/luna.html', 121),
  ('character.surge', 'Surge', 'character', 'character', 'elite', 'shop', NULL, 1600, NULL, false, false, false,
   'Sapphire steel', 'items/character/surge.png', 'items/character/surge.html', 122),
  ('character.bank', 'Bank', 'character', 'character', 'legendary', 'shop', NULL, 2800, NULL, true, false, false,
   'Struck gold', 'items/character/bank.png', 'items/character/bank.html', 123),
  ('character.veil', 'Veil', 'character', 'character', 'legendary', 'pass-free', 60, NULL, NULL, true, true, true,
   'Dark matter', 'items/character/veil.png', 'items/character/veil.html', 124)
ON CONFLICT (id) DO NOTHING;

-- The two free rewards that stood on those levels (100 coins on 30, the Neon Skyline card art on 60) are one level lower
-- now. An account that already claimed one (the testers' season) keeps it, its claim standing where the reward now is: the
-- reward isn't offered to it twice, and the character's level is still its to claim.
UPDATE public.catalogue_items SET pass_level = 59 WHERE id = 'card-art.neon-skyline' AND pass_level = 60;
UPDATE public.pass_claims c
   SET level = c.level - 1
 WHERE c.track = 'free'
   AND ((c.level = 30 AND c.reward ->> 'kind' = 'coins') OR (c.level = 60 AND c.reward ->> 'item' = 'card-art.neon-skyline'))
   AND NOT EXISTS (SELECT 1 FROM public.pass_claims o
                    WHERE o.season_id = c.season_id AND o.epoch = c.epoch AND o.user_id = c.user_id AND o.track = 'free' AND o.level = c.level - 1);
