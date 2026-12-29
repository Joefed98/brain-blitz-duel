-- Server reliability, 24 Dec 2026 (docs/history/rooms-and-rated.md): a Daily, Score Attack or archive room whose private
-- half was never stored can be finished, and an attempt whose board line fell behind its stored rounds can be found.
--
-- async_room_repair: finishes a room that has no private half, from a fresh deal of the same room.
--   'complete'  the room already has its private half: nothing is written;
--   'repaired'  the private half is now stored. The stored rounds are kept when the deal gives exactly those rounds;
--               otherwise (most games draw fresh content for the same seed) both halves are replaced, only while
--               nobody has started a round in the room: a puzzle reaches a phone only when its round starts;
--   'broken'    the deal differs from the stored rounds and somebody has started one: nothing is written, since a
--               private half from another deal would grade that board wrongly;
--   'missing'   no such room.
-- The room row is locked first, so two callers, or the writer that made the room, never both store one.
CREATE OR REPLACE FUNCTION public.async_room_repair(p_room_id uuid, p_public jsonb, p_round_order jsonb, p_private jsonb)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_public jsonb;
  v_count integer;
BEGIN
  SELECT puzzles_public, round_count INTO v_public, v_count FROM public.async_rooms WHERE id = p_room_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN 'missing';
  END IF;
  IF EXISTS (SELECT 1 FROM public.async_room_secrets s WHERE s.room_id = p_room_id) THEN
    RETURN 'complete';
  END IF;
  IF jsonb_typeof(p_private) IS DISTINCT FROM 'array' OR jsonb_typeof(p_public) IS DISTINCT FROM 'array'
     OR jsonb_array_length(p_private) <> v_count OR jsonb_array_length(p_public) <> v_count THEN
    RETURN 'broken';
  END IF;
  IF v_public IS DISTINCT FROM p_public THEN
    IF EXISTS (SELECT 1 FROM public.async_results r WHERE r.room_id = p_room_id) THEN
      RETURN 'broken';
    END IF;
    UPDATE public.async_rooms SET puzzles_public = p_public, round_order = p_round_order WHERE id = p_room_id;
  END IF;
  INSERT INTO public.async_room_secrets (room_id, puzzles_private) VALUES (p_room_id, p_private);
  RETURN 'repaired';
END;
$$;
REVOKE ALL ON FUNCTION public.async_room_repair(uuid, jsonb, jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.async_room_repair(uuid, jsonb, jsonb, jsonb) TO service_role;

-- The attempts in a room with more rounds stored than their board line counts (the line's own write failed). At most
-- 50 at a time; a room with none answers nothing.
CREATE OR REPLACE FUNCTION public.async_attempts_behind(p_room_id uuid)
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(array_agg(b.id), '{}')
    FROM (
      SELECT a.id
        FROM public.async_attempts a
       WHERE a.room_id = p_room_id
         AND a.finished_at IS NULL
         AND a.rounds_done < (SELECT count(*) FROM public.async_results r WHERE r.attempt_id = a.id AND (r.answered OR r.missed))
       ORDER BY a.started_at
       LIMIT 50
    ) AS b;
$$;
REVOKE ALL ON FUNCTION public.async_attempts_behind(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.async_attempts_behind(uuid) TO service_role;
