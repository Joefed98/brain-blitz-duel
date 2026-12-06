-- Stage 9 PR 2: the veto (docs/stage9-rooms-tournaments/README.md). Room formats are switched off
-- (src/config/roomFormatsConfig.ts), so no live room reaches any of this until Joe turns them on; every room today keeps
-- format_state null and starts exactly as before.
--
-- A veto room starts in the phase 'veto' with its 8 shown games dealt and built (duel_secrets holds every one); each
-- player vetoes one at once (room_choices, server-only, deleted once counted); then 'veto_reveal' shows the counts and
-- the tie wheel, and the room moves on to 'starting' with only the kept games, in their dealt order.

-- 1. The format's public state, read by the room's phones: the shown games, how many have locked in, then the counts,
--    the dropped games and the wheel. Never who vetoed what.
ALTER TABLE public.duels ADD COLUMN IF NOT EXISTS format_state jsonb;
GRANT SELECT (format_state) ON public.duels TO authenticated;

-- 2. The format's private state (the seed its ties draw on), server only like the rest of duel_secrets.
ALTER TABLE public.duel_secrets ADD COLUMN IF NOT EXISTS format_private jsonb;

-- 3. The vetoes: written and read only by the server (no grant to anon or authenticated), and deleted when the veto
--    closes, so who vetoed what is never kept.
CREATE TABLE IF NOT EXISTS public.room_choices (
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  game_index integer NOT NULL,
  kind text NOT NULL CHECK (kind IN ('veto')),
  user_id uuid NOT NULL,
  choice text NOT NULL CHECK (char_length(choice) BETWEEN 1 AND 40),
  locked boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (duel_id, game_index, kind, user_id)
);
ALTER TABLE public.room_choices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.room_choices FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.room_choices TO service_role;

-- 4. Rounds aren't released during the veto (its 8 games aren't the room's rounds yet).
CREATE OR REPLACE FUNCTION public.release_round_puzzles()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_held jsonb;
  v_game integer;
BEGIN
  IF NEW.status = 'waiting' THEN
    RETURN NEW;
  END IF;
  SELECT s.puzzles_public INTO v_held FROM public.duel_secrets s WHERE s.duel_id = NEW.id;
  IF v_held IS NULL OR jsonb_typeof(v_held) <> 'array' OR jsonb_array_length(v_held) = 0 THEN
    RETURN NEW;
  END IF;
  v_game := coalesce(jsonb_array_length(NEW.tournament_history), 0);
  IF NEW.status = 'finished' THEN
    IF OLD.status IS DISTINCT FROM 'finished' AND NEW.disbanded_at IS NULL
       AND coalesce(NEW.phase, '') NOT IN ('veto', 'veto_reveal') THEN
      NEW.puzzles_public := v_held;
      INSERT INTO public.duel_round_puzzles (duel_id, game_index, round_number, puzzle)
      SELECT NEW.id, v_game, x.n::integer, x.e
        FROM jsonb_array_elements(v_held) WITH ORDINALITY AS x(e, n)
      ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.status = 'in_progress'
     AND NEW.current_round BETWEEN 1 AND jsonb_array_length(v_held)
     AND NEW.phase IS NOT NULL
     AND NEW.phase NOT IN ('starting', 'round_title', 'veto', 'veto_reveal') THEN
    INSERT INTO public.duel_round_puzzles (duel_id, game_index, round_number, puzzle)
    VALUES (NEW.id, v_game, NEW.current_round, v_held -> (NEW.current_round - 1))
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.release_round_puzzles() FROM PUBLIC, anon, authenticated;

-- 5. Play again (back to waiting) clears the last game's format state; leaving the veto, however it ends, deletes its
--    choices.
CREATE OR REPLACE FUNCTION public.room_format_tidy()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'waiting' AND OLD.status IS DISTINCT FROM 'waiting' THEN
    NEW.format_state := NULL;
  END IF;
  IF OLD.phase = 'veto' AND (NEW.phase IS DISTINCT FROM 'veto' OR NEW.status IS DISTINCT FROM 'in_progress') THEN
    DELETE FROM public.room_choices WHERE duel_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.room_format_tidy() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS duels_room_format_tidy ON public.duels;
CREATE TRIGGER duels_room_format_tidy
  BEFORE UPDATE ON public.duels
  FOR EACH ROW EXECUTE FUNCTION public.room_format_tidy();

-- 6. The start may open on the veto, with the format's state (the old signature is replaced by one with two more
--    defaults; every existing call passes neither and starts in 'starting' exactly as before).
DROP FUNCTION IF EXISTS public.start_dealt_room(uuid, timestamptz, jsonb, jsonb, jsonb, timestamptz, integer, text, uuid, jsonb);
CREATE OR REPLACE FUNCTION public.start_dealt_room(
  p_room_id uuid,
  p_claim timestamptz,
  p_round_order jsonb,
  p_puzzles_public jsonb,
  p_puzzles_private jsonb,
  p_started_at timestamptz,
  p_min_players integer,
  p_phase text,
  p_deal_origin uuid DEFAULT NULL,
  p_selected_categories jsonb DEFAULT NULL,
  p_format_state jsonb DEFAULT NULL,
  p_format_private jsonb DEFAULT NULL
)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_room public.duels%ROWTYPE;
  v_present integer;
BEGIN
  IF p_phase IS DISTINCT FROM 'starting' AND p_phase IS DISTINCT FROM 'veto' THEN
    RAISE EXCEPTION 'a room starts in its starting phase, or its veto';
  END IF;
  IF p_phase = 'veto' AND p_format_state IS NULL THEN
    RAISE EXCEPTION 'a veto starts with its format state';
  END IF;
  SELECT * INTO v_room FROM public.duels WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.status <> 'waiting' OR v_room.disbanded_at IS NOT NULL
     OR v_room.start_claimed_at IS DISTINCT FROM p_claim THEN
    RETURN 'lost';
  END IF;
  IF p_selected_categories IS NOT NULL AND v_room.selected_categories IS DISTINCT FROM p_selected_categories THEN
    UPDATE public.duels SET start_claimed_at = NULL WHERE id = p_room_id;
    RETURN 'lost';
  END IF;
  SELECT count(*) INTO v_present FROM public.duel_players WHERE duel_id = p_room_id AND status <> 'left';
  IF v_present < p_min_players THEN
    UPDATE public.duels SET start_claimed_at = NULL WHERE id = p_room_id;
    RETURN 'too_few';
  END IF;
  UPDATE public.duels
     SET round_order = p_round_order,
         round_count = jsonb_array_length(p_round_order),
         puzzles_public = '[]'::jsonb,
         status = 'in_progress',
         current_round = 1,
         phase = p_phase,
         phase_started_at = p_started_at,
         round_started_at = p_started_at,
         start_claimed_at = NULL,
         deal_origin_id = coalesce(p_deal_origin, p_room_id),
         format_state = p_format_state
   WHERE id = p_room_id;
  INSERT INTO public.duel_secrets (duel_id, puzzles_private, puzzles_public, format_private)
  VALUES (p_room_id, p_puzzles_private, p_puzzles_public, p_format_private)
  ON CONFLICT (duel_id) DO UPDATE
    SET puzzles_private = EXCLUDED.puzzles_private,
        puzzles_public = EXCLUDED.puzzles_public,
        format_private = EXCLUDED.format_private;
  RETURN 'started';
END;
$$;
REVOKE ALL ON FUNCTION public.start_dealt_room(uuid, timestamptz, jsonb, jsonb, jsonb, timestamptz, integer, text, uuid, jsonb, jsonb, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_dealt_room(uuid, timestamptz, jsonb, jsonb, jsonb, timestamptz, integer, text, uuid, jsonb, jsonb, jsonb)
  TO service_role;

-- 7. A veto cast: only during the veto's window (p_window_ms from the phase's start), only a shown game, only a player
--    still in the room, and never changed once locked. Keeps format_state's locked count. 'ok', 'closed', 'not_shown',
--    'not_player' or 'locked'.
CREATE OR REPLACE FUNCTION public.cast_room_veto(
  p_room_id uuid,
  p_user_id uuid,
  p_choice text,
  p_lock boolean,
  p_window_ms integer
)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_room public.duels%ROWTYPE;
  v_game integer;
  v_locked integer;
BEGIN
  SELECT * INTO v_room FROM public.duels WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.status <> 'in_progress' OR v_room.phase IS DISTINCT FROM 'veto'
     OR v_room.format_state IS NULL
     OR now() > v_room.phase_started_at + make_interval(secs => p_window_ms / 1000.0) THEN
    RETURN 'closed';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.duel_players WHERE duel_id = p_room_id AND user_id = p_user_id AND status <> 'left') THEN
    RETURN 'not_player';
  END IF;
  IF NOT coalesce(v_room.format_state -> 'veto' -> 'shown', '[]'::jsonb) ? p_choice THEN
    RETURN 'not_shown';
  END IF;
  v_game := coalesce(jsonb_array_length(v_room.tournament_history), 0);
  IF EXISTS (SELECT 1 FROM public.room_choices
              WHERE duel_id = p_room_id AND game_index = v_game AND kind = 'veto' AND user_id = p_user_id AND locked) THEN
    RETURN 'locked';
  END IF;
  INSERT INTO public.room_choices (duel_id, game_index, kind, user_id, choice, locked, updated_at)
  VALUES (p_room_id, v_game, 'veto', p_user_id, p_choice, p_lock, now())
  ON CONFLICT (duel_id, game_index, kind, user_id) DO UPDATE
    SET choice = EXCLUDED.choice, locked = EXCLUDED.locked, updated_at = EXCLUDED.updated_at;
  SELECT count(*) INTO v_locked FROM public.room_choices c
    JOIN public.duel_players p ON p.duel_id = c.duel_id AND p.user_id = c.user_id AND p.status <> 'left'
   WHERE c.duel_id = p_room_id AND c.game_index = v_game AND c.kind = 'veto' AND c.locked;
  UPDATE public.duels
     SET format_state = jsonb_set(format_state, '{veto,locked}', to_jsonb(v_locked))
   WHERE id = p_room_id;
  RETURN 'ok';
END;
$$;
REVOKE ALL ON FUNCTION public.cast_room_veto(uuid, uuid, text, boolean, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cast_room_veto(uuid, uuid, text, boolean, integer) TO service_role;

-- 8. The veto's close, in one transaction: the kept games become the rounds (p_keep: their places in the shown order,
--    in the order they are played), the held halves follow, the result joins format_state, and the reveal begins.
--    Guarded on the veto phase, so a second close does nothing (false).
CREATE OR REPLACE FUNCTION public.close_room_veto(
  p_room_id uuid,
  p_keep integer[],
  p_result jsonb,
  p_at timestamptz
)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_room public.duels%ROWTYPE;
  v_secrets public.duel_secrets%ROWTYPE;
  v_order jsonb;
  v_pub jsonb;
  v_priv jsonb;
BEGIN
  SELECT * INTO v_room FROM public.duels WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.status <> 'in_progress' OR v_room.phase IS DISTINCT FROM 'veto' THEN
    RETURN false;
  END IF;
  SELECT * INTO v_secrets FROM public.duel_secrets WHERE duel_id = p_room_id FOR UPDATE;
  IF NOT FOUND OR coalesce(array_length(p_keep, 1), 0) = 0
     OR EXISTS (SELECT 1 FROM unnest(p_keep) k WHERE k < 0 OR k >= jsonb_array_length(v_room.round_order)) THEN
    RAISE EXCEPTION 'a veto keeps some of its shown games';
  END IF;
  SELECT jsonb_agg(v_room.round_order -> k ORDER BY n),
         jsonb_agg(v_secrets.puzzles_public -> k ORDER BY n),
         jsonb_agg(v_secrets.puzzles_private -> k ORDER BY n)
    INTO v_order, v_pub, v_priv
    FROM unnest(p_keep) WITH ORDINALITY AS x(k, n);
  UPDATE public.duel_secrets SET puzzles_public = v_pub, puzzles_private = v_priv WHERE duel_id = p_room_id;
  UPDATE public.duels
     SET round_order = v_order,
         round_count = jsonb_array_length(v_order),
         format_state = jsonb_set(format_state, '{veto}', (format_state -> 'veto') || p_result),
         phase = 'veto_reveal',
         phase_started_at = p_at,
         round_started_at = p_at
   WHERE id = p_room_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.close_room_veto(uuid, integer[], jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.close_room_veto(uuid, integer[], jsonb, timestamptz) TO service_role;
