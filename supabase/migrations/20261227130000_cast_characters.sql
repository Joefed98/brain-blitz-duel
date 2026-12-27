-- The Joulz cast (27 Dec 2026, Joe; docs/cast/README.md): a player can play as another character in Captain Joulz's
-- place. Display only: a character is the Captain's own figure in another suit's colours, and nothing reads it to
-- grade, score, rank, deal, match or time anything.
--
-- What it adds:
--   * the catalogue kind and loadout slot 'character' (an empty slot is Captain Joulz, free and the default) and the
--     source 'earned-placement'; the first character, Switch, earned by finishing the 5 placement matches (the Placed
--     badge, never sold). Ownership and equipping are the economy's own: public.grant_item gives it, and a loadout slot
--     can only hold an item its account owns (economy_equip, and the foreign key to inventory_items);
--   * duel_players.character_id, the character each seat plays as. The database alone fills it, from the owner's
--     loadout: as a seat is taken, and again as a game starts. Every phone in the room reads that one value, so the
--     room looks the same on all of them, and a change made on the Squad page mid-game waits for the next game;
--   * the character on a stored result's look, so a replay draws who played it.
-- No existing row changes and no coin moves, so no new economy reason is needed. Idempotent.

ALTER TABLE public.catalogue_items DROP CONSTRAINT IF EXISTS catalogue_items_kind_check;
ALTER TABLE public.catalogue_items ADD CONSTRAINT catalogue_items_kind_check CHECK (kind IN (
  'card-art', 'frame', 'name-colour', 'avatar-special-edition', 'avatar-finish', 'avatar-accessory', 'reaction',
  'celebration', 'tile-style', 'game-skin', 'world-theme', 'card-back', 'character'));
ALTER TABLE public.catalogue_items DROP CONSTRAINT IF EXISTS catalogue_items_source_check;
ALTER TABLE public.catalogue_items ADD CONSTRAINT catalogue_items_source_check CHECK (source IN (
  'shop', 'pass-free', 'pass-premium', 'free-starter', 'earned-season-peak-tier', 'earned-founding-player',
  'earned-top-500', 'tournament', 'earned-placement'));

INSERT INTO public.catalogue_items (id, name, kind, slot, rarity, source, pass_level, price_coins, bundle, animated,
                                   exclusive, exclusive_forever, note, png_path, html_path, sort_order)
VALUES ('character.switch', 'Switch', 'character', 'character', NULL, 'earned-placement', NULL, NULL, NULL, false,
        true, false, 'Ruby carbon', 'items/character/switch.png', 'items/character/switch.html', 119)
ON CONFLICT (id) DO NOTHING;

-- The character an account plays as (its item id), or NULL for the Captain: a guest, an empty slot.
CREATE OR REPLACE FUNCTION public.character_of(p_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT item_id FROM public.loadout_slots WHERE user_id = p_user_id AND slot = 'character';
$$;
REVOKE ALL ON FUNCTION public.character_of(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.character_of(uuid) TO service_role;

-- Each seat's character. Phones may read it, as every seat column but the account id.
ALTER TABLE public.duel_players ADD COLUMN IF NOT EXISTS character_id text;
GRANT SELECT (character_id) ON public.duel_players TO authenticated;

-- As the seat is taken: whatever the insert carries, the database's own read replaces it. It can never stop a join.
CREATE OR REPLACE FUNCTION public.fill_seat_character()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  BEGIN
    NEW.character_id := public.character_of(NEW.user_id);
  EXCEPTION WHEN OTHERS THEN
    NEW.character_id := NULL;
  END;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.fill_seat_character() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS duel_players_character ON public.duel_players;
CREATE TRIGGER duel_players_character BEFORE INSERT ON public.duel_players
  FOR EACH ROW EXECUTE FUNCTION public.fill_seat_character();

-- As a game leaves its lobby (the first one, and each Play again): the seats as they are equipped now, then fixed
-- until the next. Only seats that change are written. It can never stop a start.
CREATE OR REPLACE FUNCTION public.refresh_seat_characters()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  BEGIN
    UPDATE public.duel_players p
       SET character_id = public.character_of(p.user_id)
     WHERE p.duel_id = NEW.id
       AND p.character_id IS DISTINCT FROM public.character_of(p.user_id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'refresh_seat_characters: skipped for room % (%)', NEW.id, SQLERRM;
  END;
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.refresh_seat_characters() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS duels_seat_characters ON public.duels;
CREATE TRIGGER duels_seat_characters AFTER UPDATE OF status ON public.duels
  FOR EACH ROW WHEN (OLD.status = 'waiting' AND NEW.status IN ('countdown', 'in_progress'))
  EXECUTE FUNCTION public.refresh_seat_characters();

-- The games that draw Captain Joulz as the player's figure: Grappler, Moon Climb, Rainbow Bridge, Night Shift, Roofbound,
-- Downhill, Slipstream, Crazy Golf and Hundred Metres. A result in any of them keeps who played it.
CREATE OR REPLACE FUNCTION public.look_with_character(p_look jsonb, p_character text, p_game text)
RETURNS jsonb
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE WHEN p_character IS NULL OR p_game IS NULL OR p_game NOT IN
                ('swing', 'ricochet', 'inkbridge', 'nightshift', 'flip', 'downhill', 'slipstream', 'minigolf', 'sprint')
              THEN p_look
              ELSE coalesce(p_look, '{}'::jsonb) || jsonb_build_object('character', p_character) END;
$$;
REVOKE ALL ON FUNCTION public.look_with_character(jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.look_with_character(jsonb, text, text) TO service_role;

-- The two result triggers' functions as they were (20261112090100_result_looks.sql), with the character added: in a room
-- the seat's own (what every phone drew), in the Daily and challenges the player's.
CREATE OR REPLACE FUNCTION public.round_result_look()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid;
  v_character text;
  v_game text;
BEGIN
  BEGIN
    SELECT p.user_id, p.character_id INTO v_user, v_character
      FROM public.duel_players p WHERE p.duel_id = NEW.duel_id AND p.player_slot = NEW.player_slot LIMIT 1;
    SELECT d.puzzles_public -> (NEW.round_number - 1) ->> 'type' INTO v_game FROM public.duels d WHERE d.id = NEW.duel_id;
    NEW.look := public.look_with_character(public.result_look_for(v_user, v_game), v_character, v_game);
  EXCEPTION WHEN OTHERS THEN
    NEW.look := NULL;
  END;
  RETURN NEW;
END;
$$;
CREATE OR REPLACE FUNCTION public.async_result_look()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_game text;
BEGIN
  BEGIN
    SELECT r.puzzles_public -> (NEW.round_number - 1) ->> 'type' INTO v_game FROM public.async_rooms r WHERE r.id = NEW.room_id;
    NEW.look := public.look_with_character(public.result_look_for(NEW.user_id, v_game), public.character_of(NEW.user_id), v_game);
  EXCEPTION WHEN OTHERS THEN
    NEW.look := NULL;
  END;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.round_result_look() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.async_result_look() FROM PUBLIC, anon, authenticated;
