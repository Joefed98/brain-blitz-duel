-- Stage 9 PR 4: knockout rooms (docs/stage9-rooms-tournaments/README.md). Room formats are switched off
-- (ROOM_FORMATS_ON in src/lib/duel/roomFormats/format.ts), so no live room reaches any of this.
--
-- A knockout room's drop after each round is written once, as its round results close (the move to the standings),
-- into duels.format_state.knockout.out: one { slot, round } per player knocked out, in drop order. Phones read it
-- (format_state is already granted to them); nothing else is stored, and nothing a player sends decides it (the
-- server works it out from the stored round results and the room's seed).

-- The drop for one round, appended once: guarded on the round's result screen and on no entry for that round yet,
-- so two phones asking at once can't drop twice. True when this call wrote it.
CREATE OR REPLACE FUNCTION public.room_knockout_drop(
  p_room_id uuid,
  p_round integer,
  p_out jsonb
)
RETURNS boolean LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
  v_moved integer;
BEGIN
  IF jsonb_typeof(p_out) <> 'array' THEN
    RAISE EXCEPTION 'a knockout drop is a list of { slot, round }';
  END IF;
  UPDATE public.duels
     SET format_state = jsonb_set(
           format_state,
           '{knockout,out}',
           coalesce(format_state -> 'knockout' -> 'out', '[]'::jsonb) || p_out,
           true
         )
   WHERE id = p_room_id
     AND status = 'in_progress'
     AND current_round = p_round
     AND phase = 'result'
     AND format_state ? 'knockout'
     AND NOT EXISTS (
       SELECT 1
         FROM jsonb_array_elements(coalesce(format_state -> 'knockout' -> 'out', '[]'::jsonb)) AS o
        WHERE (o ->> 'round')::integer = p_round
     );
  GET DIAGNOSTICS v_moved = ROW_COUNT;
  RETURN v_moved > 0;
END;
$$;
REVOKE ALL ON FUNCTION public.room_knockout_drop(uuid, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_knockout_drop(uuid, integer, jsonb) TO service_role;
