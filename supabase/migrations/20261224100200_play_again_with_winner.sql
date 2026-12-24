-- Play again keeps the right winner (server reliability, 24 Dec 2026; docs/history/rooms-and-rated.md).
-- restart_duel_room appends the points leader to the room's history and clears the results in one transaction; the
-- server then corrected that entry (a forfeit's stayer, a level game's tie-break winner) with a second write. When that
-- write failed the wrong winner stayed for good: the results it could be worked out from had just been deleted.
-- This runs the same reset and the correction together: both happen or neither does. restart_duel_room itself is
-- unchanged, and only the entry this call appended is touched. p_entry holds the server's own winner, score and
-- (a forfeit) forfeit and forfeited_by; every other key of the entry stays as restart_duel_room wrote it.
CREATE OR REPLACE FUNCTION public.play_again_with_winner(p_room_id uuid, p_host_id uuid, p_entry jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_before integer;
  v_history jsonb;
BEGIN
  IF jsonb_typeof(p_entry) IS DISTINCT FROM 'object' THEN
    RAISE EXCEPTION 'play_again_with_winner: no entry';
  END IF;
  SELECT coalesce(jsonb_array_length(d.tournament_history), 0) INTO v_before
    FROM public.duels d WHERE d.id = p_room_id FOR UPDATE;
  IF NOT public.restart_duel_room(p_room_id, p_host_id) THEN
    RETURN false;
  END IF;
  SELECT d.tournament_history INTO v_history FROM public.duels d WHERE d.id = p_room_id;
  IF jsonb_array_length(v_history) = v_before + 1 AND jsonb_typeof(v_history -> v_before) = 'object' THEN
    UPDATE public.duels
       SET tournament_history = jsonb_set(v_history, ARRAY[v_before::text], (v_history -> v_before) || p_entry)
     WHERE id = p_room_id;
  END IF;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.play_again_with_winner(uuid, uuid, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.play_again_with_winner(uuid, uuid, jsonb) TO service_role;
