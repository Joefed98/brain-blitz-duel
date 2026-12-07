-- Stage 9 PR 5: the 1v1 draft (docs/stage9-rooms-tournaments/README.md). Room formats are switched off
-- (src/config/roomFormatsConfig.ts), so no live room reaches any of this: every room today keeps format_state null,
-- and every function below does exactly what it did for such a room.
--
-- A room of two with the draft deals and builds a pool of six games at its start (held in duel_secrets, as any room's
-- rounds are) and opens on 'draft': the two players ban one each, then pick one each, in turn
-- (duels.format_state.draft: the pool, who goes first, the bans and picks so far and when the current turn began; all
-- public, both players see every step). Each step is written once by room_draft_step (guarded on the step count, so a
-- tap and the turn's seeded fill can't both land). After the fourth, close_room_draft keeps the two picks and the
-- decider (one of the two left, chosen by the server) in that order and starts 'draft_reveal'; then Prepare to Duel and
-- a best of three that stops once one player has won two. The decider is the match's Mystery round
-- (format_state.mystery, round 3): masked in round_order by room_mystery_mask until its wheel, which spins only if the
-- match is still open after game 2, so neither phone knows it before then.

-- 1. No round is released during the draft or its reveal; a room ending during them releases nothing.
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
       AND coalesce(NEW.phase, '') NOT IN ('veto', 'veto_reveal', 'draft', 'draft_reveal') THEN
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
     AND NEW.phase NOT IN ('starting', 'round_title', 'veto', 'veto_reveal', 'underdog', 'underdog_reveal', 'mystery_reveal',
                           'draft', 'draft_reveal') THEN
    INSERT INTO public.duel_round_puzzles (duel_id, game_index, round_number, puzzle)
    VALUES (NEW.id, v_game, NEW.current_round, v_held -> (NEW.current_round - 1))
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.release_round_puzzles() FROM PUBLIC, anon, authenticated;

-- 2. A room may start on its draft (with its format state).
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
  IF p_phase IS NULL OR p_phase NOT IN ('starting', 'veto', 'draft') THEN
    RAISE EXCEPTION 'a room starts in its starting phase, its veto or its draft';
  END IF;
  IF p_phase IN ('veto', 'draft') AND p_format_state IS NULL THEN
    RAISE EXCEPTION 'a veto or a draft starts with its format state';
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

-- 3. One step of the draft, appended once: guarded on the draft phase and on the number of steps taken so far, so two
--    writers for the same turn (the player's tap and the server's fill for a missed turn) can't both land. True when
--    this call wrote it.
CREATE OR REPLACE FUNCTION public.room_draft_step(
  p_room_id uuid,
  p_steps integer,
  p_draft jsonb,
  p_at timestamptz
)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_moved integer;
BEGIN
  IF jsonb_typeof(p_draft) <> 'object' THEN
    RAISE EXCEPTION 'a draft step writes the draft''s state';
  END IF;
  UPDATE public.duels
     SET format_state = jsonb_set(format_state, '{draft}', p_draft),
         phase_started_at = p_at
   WHERE id = p_room_id
     AND status = 'in_progress'
     AND phase = 'draft'
     AND format_state ? 'draft'
     AND coalesce(jsonb_array_length(format_state -> 'draft' -> 'banned'), 0)
         + coalesce(jsonb_array_length(format_state -> 'draft' -> 'picked'), 0) = p_steps;
  GET DIAGNOSTICS v_moved = ROW_COUNT;
  RETURN v_moved > 0;
END;
$$;
REVOKE ALL ON FUNCTION public.room_draft_step(uuid, integer, jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_draft_step(uuid, integer, jsonb, timestamptz) TO service_role;

-- 4. The draft's close, in one transaction: the round order and the held halves keep the pool's games at p_keep (the
--    two picks, then the decider) in that order, the match is three rounds, the draft's result (the two games left)
--    joins format_state and the decider becomes its masked Mystery round (p_mystery), and the reveal begins. Guarded on
--    the draft phase (false for a second close).
CREATE OR REPLACE FUNCTION public.close_room_draft(
  p_room_id uuid,
  p_keep integer[],
  p_result jsonb,
  p_mystery jsonb,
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
  IF NOT FOUND OR v_room.status <> 'in_progress' OR v_room.phase IS DISTINCT FROM 'draft' THEN
    RETURN false;
  END IF;
  SELECT * INTO v_secrets FROM public.duel_secrets WHERE duel_id = p_room_id FOR UPDATE;
  IF NOT FOUND OR coalesce(array_length(p_keep, 1), 0) <> 3
     OR EXISTS (SELECT 1 FROM unnest(p_keep) k WHERE k < 0 OR k >= jsonb_array_length(v_room.round_order))
     OR (SELECT count(DISTINCT k) FROM unnest(p_keep) k) <> 3 THEN
    RAISE EXCEPTION 'a draft keeps three different games from its pool';
  END IF;
  SELECT jsonb_agg(v_room.round_order -> k ORDER BY n),
         jsonb_agg(v_secrets.puzzles_public -> k ORDER BY n),
         jsonb_agg(v_secrets.puzzles_private -> k ORDER BY n)
    INTO v_order, v_pub, v_priv
    FROM unnest(p_keep) WITH ORDINALITY AS x(k, n);
  UPDATE public.duel_secrets SET puzzles_public = v_pub, puzzles_private = v_priv WHERE duel_id = p_room_id;
  UPDATE public.duels
     SET round_order = v_order,
         round_count = 3,
         format_state = jsonb_set(format_state, '{draft}', (format_state -> 'draft') || p_result)
                        || jsonb_build_object('mystery', p_mystery),
         phase = 'draft_reveal',
         phase_started_at = p_at,
         round_started_at = p_at
   WHERE id = p_room_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.close_room_draft(uuid, integer[], jsonb, jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.close_room_draft(uuid, integer[], jsonb, jsonb, timestamptz) TO service_role;
