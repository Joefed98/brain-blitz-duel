-- Bans and picks in rooms (docs/stage9-rooms-tournaments/draft.md). Its switch is off (src/config/roomDraftConfig.ts), so no
-- live room reaches any of this, and a room without a draft never does. Additive: no stored row is changed or deleted.
--
-- A room of two keeps the draft it has (room_draft_step): its state carries `rev` 2, a pool of seven and the decider drawn
-- as it ends. A room of three or more goes through four steps inside the phase 'draft' (format_state.draft.step): 'ban',
-- 'out', 'pick', then the line-up in 'draft_reveal'. Everyone chooses at once into room_choices, as the veto does; who banned
-- what never leaves the server and is deleted when the draft ends. The server decides each outcome once, from the stored
-- choices and the room's seed.

-- 1. Bans and picks beside the vetoes.
ALTER TABLE public.room_choices DROP CONSTRAINT IF EXISTS room_choices_kind_check;
ALTER TABLE public.room_choices ADD CONSTRAINT room_choices_kind_check CHECK (kind IN ('veto', 'ban', 'pick'));

-- 2. Leaving the draft deletes its choices, as leaving the veto does (the rest of the function is as it was).
CREATE OR REPLACE FUNCTION public.room_format_tidy()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status = 'waiting' AND OLD.status IS DISTINCT FROM 'waiting' THEN
    NEW.format_state := NULL;
  END IF;
  IF OLD.phase IN ('veto', 'draft') AND (NEW.phase IS DISTINCT FROM OLD.phase OR NEW.status IS DISTINCT FROM 'in_progress') THEN
    DELETE FROM public.room_choices WHERE duel_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.room_format_tidy() FROM PUBLIC, anon, authenticated;

-- 3. A ban or a pick: only on its own step and inside its window, only a game still in the draft, only a player still in the
--    room, never changed once locked. Keeps the seats locked in on format_state.
--    'ok', 'closed', 'not_shown', 'not_player' or 'locked'.
CREATE OR REPLACE FUNCTION public.cast_room_draft(
  p_room_id uuid,
  p_user_id uuid,
  p_choice text,
  p_lock boolean,
  p_window_ms integer
)
RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_room public.duels%ROWTYPE;
  v_draft jsonb;
  v_kind text;
  v_game integer;
  v_in jsonb;
BEGIN
  SELECT * INTO v_room FROM public.duels WHERE id = p_room_id FOR UPDATE;
  v_draft := v_room.format_state -> 'draft';
  v_kind := v_draft ->> 'step';
  IF v_room.id IS NULL OR v_room.status <> 'in_progress' OR v_room.phase IS DISTINCT FROM 'draft'
     OR v_kind IS NULL OR v_kind NOT IN ('ban', 'pick')
     OR now() > v_room.phase_started_at + make_interval(secs => p_window_ms / 1000.0) THEN
    RETURN 'closed';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.duel_players WHERE duel_id = p_room_id AND user_id = p_user_id AND status <> 'left') THEN
    RETURN 'not_player';
  END IF;
  IF NOT coalesce(v_draft -> 'shown', '[]'::jsonb) ? p_choice OR coalesce(v_draft -> 'out', '[]'::jsonb) ? p_choice THEN
    RETURN 'not_shown';
  END IF;
  v_game := coalesce(jsonb_array_length(v_room.tournament_history), 0);
  IF EXISTS (SELECT 1 FROM public.room_choices
              WHERE duel_id = p_room_id AND game_index = v_game AND kind = v_kind AND user_id = p_user_id AND locked) THEN
    RETURN 'locked';
  END IF;
  INSERT INTO public.room_choices (duel_id, game_index, kind, user_id, choice, locked, updated_at)
  VALUES (p_room_id, v_game, v_kind, p_user_id, p_choice, p_lock, now())
  ON CONFLICT (duel_id, game_index, kind, user_id) DO UPDATE
    SET choice = EXCLUDED.choice, locked = EXCLUDED.locked, updated_at = EXCLUDED.updated_at;
  IF p_lock THEN
    SELECT coalesce(jsonb_agg(p.player_slot ORDER BY p.player_slot), '[]'::jsonb) INTO v_in
      FROM public.room_choices c
      JOIN public.duel_players p ON p.duel_id = c.duel_id AND p.user_id = c.user_id AND p.status <> 'left'
     WHERE c.duel_id = p_room_id AND c.game_index = v_game AND c.kind = v_kind AND c.locked;
    UPDATE public.duels SET format_state = jsonb_set(format_state, '{draft,in}', v_in) WHERE id = p_room_id;
  END IF;
  RETURN 'ok';
END;
$$;
REVOKE ALL ON FUNCTION public.cast_room_draft(uuid, uuid, text, boolean, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.cast_room_draft(uuid, uuid, text, boolean, integer) TO service_role;

-- 4. The bans' close and the picks' start: writes the next step once, guarded on the step it leaves. True when this call
--    wrote it.
CREATE OR REPLACE FUNCTION public.room_draft_next(
  p_room_id uuid,
  p_from text,
  p_next jsonb,
  p_at timestamptz
)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_moved integer;
BEGIN
  IF p_from NOT IN ('ban', 'out') OR p_next ->> 'step' IS DISTINCT FROM (CASE p_from WHEN 'ban' THEN 'out' ELSE 'pick' END) THEN
    RAISE EXCEPTION 'a draft goes from its bans to their reveal, then to its picks';
  END IF;
  UPDATE public.duels
     SET format_state = jsonb_set(format_state, '{draft}', (format_state -> 'draft') || p_next || '{"in": []}'::jsonb),
         phase_started_at = p_at
   WHERE id = p_room_id
     AND status = 'in_progress'
     AND phase = 'draft'
     AND format_state -> 'draft' ->> 'step' = p_from;
  GET DIAGNOSTICS v_moved = ROW_COUNT;
  RETURN v_moved > 0;
END;
$$;
REVOKE ALL ON FUNCTION public.room_draft_next(uuid, text, jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_draft_next(uuid, text, jsonb, timestamptz) TO service_role;

-- 5. The draft's close, for a room of any size, in one transaction: the round order and the held halves keep the built games
--    at p_keep, in playing order; the result joins format_state.draft; the line-up begins. Guarded on the draft's last step:
--    a room of two's p_from steps taken, or a bigger room's 'pick' (p_from null). False for a second close.
CREATE OR REPLACE FUNCTION public.close_room_lineup(
  p_room_id uuid,
  p_from integer,
  p_keep integer[],
  p_result jsonb,
  p_at timestamptz
)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_room public.duels%ROWTYPE;
  v_secrets public.duel_secrets%ROWTYPE;
  v_draft jsonb;
  v_order jsonb;
  v_pub jsonb;
  v_priv jsonb;
BEGIN
  SELECT * INTO v_room FROM public.duels WHERE id = p_room_id FOR UPDATE;
  v_draft := v_room.format_state -> 'draft';
  IF v_room.id IS NULL OR v_room.status <> 'in_progress' OR v_room.phase IS DISTINCT FROM 'draft' OR v_draft IS NULL THEN
    RETURN false;
  END IF;
  IF p_from IS NULL THEN
    IF v_draft ->> 'step' IS DISTINCT FROM 'pick' THEN RETURN false; END IF;
  ELSIF coalesce(jsonb_array_length(v_draft -> 'banned'), 0) + coalesce(jsonb_array_length(v_draft -> 'picked'), 0) <> p_from THEN
    RETURN false;
  END IF;
  SELECT * INTO v_secrets FROM public.duel_secrets WHERE duel_id = p_room_id FOR UPDATE;
  IF NOT FOUND OR coalesce(array_length(p_keep, 1), 0) = 0
     OR EXISTS (SELECT 1 FROM unnest(p_keep) k WHERE k IS NULL OR k < 0 OR k >= jsonb_array_length(v_room.round_order))
     OR (SELECT count(DISTINCT k) FROM unnest(p_keep) k) <> array_length(p_keep, 1) THEN
    RAISE EXCEPTION 'a draft keeps different games from the ones it was dealt';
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
         format_state = jsonb_set(format_state, '{draft}', v_draft || p_result),
         phase = 'draft_reveal',
         phase_started_at = p_at,
         round_started_at = p_at
   WHERE id = p_room_id;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.close_room_lineup(uuid, integer, integer[], jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.close_room_lineup(uuid, integer, integer[], jsonb, timestamptz) TO service_role;

-- 6. The scouting: what each of these players averages at each of these games, at the level given for it (`p_games`: game →
--    level, 'normal' for a round with none), over their last ten scores in rooms of the last 90 days, from p_least scores up.
--    Averages only: no single score comes back. Read from finished games alone, so nothing of a game still going is in it.
CREATE INDEX IF NOT EXISTS round_results_archive_user_idx ON public.round_results_archive (user_id, submitted_at);

CREATE OR REPLACE FUNCTION public.room_draft_scout(p_users uuid[], p_games jsonb, p_least integer, p_now timestamptz)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH played AS (
    SELECT p.user_id, r.duel_id, public.room_game_index(r.duel_id) AS game_index, r.round_number, r.score, r.submitted_at
      FROM duel_players p
      JOIN duels d ON d.id = p.duel_id AND d.status = 'finished'
      JOIN round_results r ON r.duel_id = p.duel_id AND r.player_slot = p.player_slot
     WHERE p.user_id = ANY (p_users) AND r.submitted_at >= p_now - interval '90 days'
    UNION ALL
    SELECT a.user_id, a.duel_id, a.game_index, a.round_number, a.score, a.submitted_at
      FROM round_results_archive a
     WHERE a.user_id = ANY (p_users) AND a.submitted_at >= p_now - interval '90 days'
  ), named AS (
    SELECT x.user_id, x.score, q.puzzle ->> 'type' AS type,
           row_number() OVER (PARTITION BY x.user_id, q.puzzle ->> 'type' ORDER BY x.submitted_at DESC, x.duel_id, x.game_index DESC, x.round_number DESC) AS r
      FROM played x
      JOIN duel_round_puzzles q ON q.duel_id = x.duel_id AND q.game_index = x.game_index AND q.round_number = x.round_number
     WHERE p_games ->> (q.puzzle ->> 'type') = coalesce(q.puzzle ->> 'level', 'normal')
  ), averages AS (
    SELECT user_id, type, round(avg(score))::integer AS average FROM named WHERE r <= 10 GROUP BY user_id, type HAVING count(*) >= greatest(p_least, 2)
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('user', user_id, 'type', type, 'average', average)), '[]'::jsonb) FROM averages;
$$;
REVOKE ALL ON FUNCTION public.room_draft_scout(uuid[], jsonb, integer, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_draft_scout(uuid[], jsonb, integer, timestamptz) TO service_role;
