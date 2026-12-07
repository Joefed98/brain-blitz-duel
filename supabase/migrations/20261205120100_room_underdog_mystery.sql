-- Stage 9 PR 3: the underdog's pick and the Mystery round (docs/stage9-rooms-tournaments/README.md). Room formats are
-- switched off (src/config/roomFormatsConfig.ts), so no live room reaches any of this: every room today keeps
-- format_state null, and every function below does exactly what it did for such a room.
--
-- The underdog's pick: the final round's three options are dealt and built with the room and kept in
-- duel_secrets.format_private ("final": their types, public and private halves); the room's round_order and held halves
-- lack the final round until the pick, while round_count counts it. After the second-last round's standings the room
-- moves to 'underdog' (last place has 10 s), then 'underdog_reveal' (the wheel) once close_room_underdog has added the
-- chosen game's halves, then the final round's title as usual.
--
-- The Mystery round: one middle round's game is masked in duels.round_order ("mystery") until its reveal
-- ('mystery_reveal', after the round before's standings), so the room's phones can't read it early. The held halves
-- keep it; the server reads them, never the masked entry.

-- 1. No round is released during the new phases (the underdog's and the Mystery wheel's).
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
     AND NEW.phase NOT IN ('starting', 'round_title', 'veto', 'veto_reveal', 'underdog', 'underdog_reveal', 'mystery_reveal') THEN
    INSERT INTO public.duel_round_puzzles (duel_id, game_index, round_number, puzzle)
    VALUES (NEW.id, v_game, NEW.current_round, v_held -> (NEW.current_round - 1))
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.release_round_puzzles() FROM PUBLIC, anon, authenticated;

-- 2. The Mystery round's mask: while a room's format state names a Mystery round not yet revealed (and the veto, if
--    any, has closed), its round_order entry reads "mystery"; from the reveal, or once the room finishes, it reads the
--    game from the held halves again. Runs on every room update, so no write can show the game early.
CREATE OR REPLACE FUNCTION public.room_mystery_mask()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_round integer;
  v_type text;
BEGIN
  IF NEW.format_state IS NULL OR NOT (NEW.format_state ? 'mystery') OR jsonb_typeof(NEW.round_order) <> 'array'
     OR coalesce(NEW.phase, '') = 'veto' THEN
    RETURN NEW;
  END IF;
  v_round := (NEW.format_state -> 'mystery' ->> 'round')::integer;
  IF v_round IS NULL OR v_round < 1 OR v_round > jsonb_array_length(NEW.round_order) THEN
    RETURN NEW;
  END IF;
  IF coalesce((NEW.format_state -> 'mystery' ->> 'revealed')::boolean, false) OR NEW.status = 'finished' THEN
    SELECT s.puzzles_public -> (v_round - 1) ->> 'type' INTO v_type FROM public.duel_secrets s WHERE s.duel_id = NEW.id;
    IF v_type IS NOT NULL THEN
      NEW.round_order := jsonb_set(NEW.round_order, ARRAY[(v_round - 1)::text], to_jsonb(v_type));
    END IF;
  ELSE
    NEW.round_order := jsonb_set(NEW.round_order, ARRAY[(v_round - 1)::text], '"mystery"'::jsonb);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.room_mystery_mask() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS duels_room_mystery_mask ON public.duels;
CREATE TRIGGER duels_room_mystery_mask
  BEFORE UPDATE ON public.duels
  FOR EACH ROW EXECUTE FUNCTION public.room_mystery_mask();

-- 3. The start and the veto's close count the underdog's final round, which their round order doesn't hold yet.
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
  -- The held halves first, so the Mystery mask (on the room's update) finds them.
  INSERT INTO public.duel_secrets (duel_id, puzzles_private, puzzles_public, format_private)
  VALUES (p_room_id, p_puzzles_private, p_puzzles_public, p_format_private)
  ON CONFLICT (duel_id) DO UPDATE
    SET puzzles_private = EXCLUDED.puzzles_private,
        puzzles_public = EXCLUDED.puzzles_public,
        format_private = EXCLUDED.format_private;
  UPDATE public.duels
     SET round_order = p_round_order,
         round_count = jsonb_array_length(p_round_order)
                       + CASE WHEN p_phase = 'starting' AND coalesce(p_format_state ? 'underdog', false) THEN 1 ELSE 0 END,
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
  RETURN 'started';
END;
$$;
REVOKE ALL ON FUNCTION public.start_dealt_room(uuid, timestamptz, jsonb, jsonb, jsonb, timestamptz, integer, text, uuid, jsonb, jsonb, jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.start_dealt_room(uuid, timestamptz, jsonb, jsonb, jsonb, timestamptz, integer, text, uuid, jsonb, jsonb, jsonb)
  TO service_role;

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
         round_count = jsonb_array_length(v_order) + CASE WHEN format_state ? 'underdog' THEN 1 ELSE 0 END,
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

-- 4. The step after a round's standings into the underdog's pick or the Mystery reveal (guarded on the round and the
--    standings, as the plain step to the next round's title is), with the format's new state.
CREATE OR REPLACE FUNCTION public.room_format_step(
  p_room_id uuid,
  p_round integer,
  p_phase text,
  p_format_state jsonb,
  p_at timestamptz
)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_moved integer;
BEGIN
  IF p_phase NOT IN ('underdog', 'mystery_reveal') THEN
    RAISE EXCEPTION 'a format step goes to the underdog''s pick or the Mystery reveal';
  END IF;
  UPDATE public.duels
     SET current_round = p_round + 1,
         phase = p_phase,
         phase_started_at = p_at,
         round_started_at = p_at,
         format_state = p_format_state
   WHERE id = p_room_id AND status = 'in_progress' AND current_round = p_round AND phase = 'standings';
  GET DIAGNOSTICS v_moved = ROW_COUNT;
  RETURN v_moved > 0;
END;
$$;
REVOKE ALL ON FUNCTION public.room_format_step(uuid, integer, text, jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_format_step(uuid, integer, text, jsonb, timestamptz) TO service_role;

-- 5. The underdog's pick, in one transaction: the chosen option's halves join the held halves and its type the round
--    order, the choice joins format_state, and the wheel's reveal begins. Guarded on the underdog phase, so the
--    player's pick and the wheel's fallback can't both land (false for the second).
CREATE OR REPLACE FUNCTION public.close_room_underdog(
  p_room_id uuid,
  p_index integer,
  p_result jsonb,
  p_at timestamptz
)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_room public.duels%ROWTYPE;
  v_final jsonb;
BEGIN
  SELECT * INTO v_room FROM public.duels WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND OR v_room.status <> 'in_progress' OR v_room.phase IS DISTINCT FROM 'underdog' THEN
    RETURN false;
  END IF;
  SELECT s.format_private -> 'final' INTO v_final FROM public.duel_secrets s WHERE s.duel_id = p_room_id FOR UPDATE;
  IF v_final IS NULL OR p_index < 0 OR p_index >= jsonb_array_length(v_final -> 'types') THEN
    RAISE EXCEPTION 'the underdog chooses one of the dealt options';
  END IF;
  UPDATE public.duel_secrets
     SET puzzles_public = puzzles_public || jsonb_build_array(v_final -> 'pub' -> p_index),
         puzzles_private = puzzles_private || jsonb_build_array(v_final -> 'priv' -> p_index)
   WHERE duel_id = p_room_id;
  UPDATE public.duels
     SET round_order = round_order || jsonb_build_array(v_final -> 'types' -> p_index),
         format_state = jsonb_set(format_state, '{underdog}', (format_state -> 'underdog') || p_result),
         phase = 'underdog_reveal',
         phase_started_at = p_at,
         round_started_at = p_at
   WHERE id = p_room_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.close_room_underdog(uuid, integer, jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.close_room_underdog(uuid, integer, jsonb, timestamptz) TO service_role;
