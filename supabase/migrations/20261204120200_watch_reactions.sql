-- Stage 3, PR 6: reactions while others play (4 Dec 2026). Additive and idempotent; no stored row is changed.
--
-- During a round's puzzle phase a reaction from a player whose own result for the round is stored goes on the room's
-- watch topic, room-watch-<room id>:<round> (PR 1: read only by players whose result for that round is stored; nobody
-- writes it), so players still playing never receive it. A reaction from a player still playing is refused. Outside
-- the puzzle phase the caller sends on the chat topic as before (public.room_send_reaction, unchanged).
--
-- Each watch reaction is counted per room, game (Play again's count, public.room_game_index) and round, so a player
-- who finishes is told how many were sent while they played. Only the service role reaches any of it.

CREATE TABLE IF NOT EXISTS public.room_watch_reaction_counts (
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  game_index integer NOT NULL CHECK (game_index >= 0),
  round_number integer NOT NULL CHECK (round_number >= 1),
  sent integer NOT NULL DEFAULT 0 CHECK (sent >= 0),
  PRIMARY KEY (duel_id, game_index, round_number)
);
ALTER TABLE public.room_watch_reaction_counts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.room_watch_reaction_counts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.room_watch_reaction_counts TO service_role;

-- Answers 'watch' (sent on the watch topic and counted), 'playing' (the sender's result isn't stored: refused) or
-- 'chat' (not the puzzle phase: the caller sends on the chat topic as before).
CREATE OR REPLACE FUNCTION public.room_watch_reaction(p_duel_id uuid, p_slot integer, p_payload jsonb)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  ph text;
  r integer;
BEGIN
  SELECT d.phase, d.current_round INTO ph, r FROM public.duels d WHERE d.id = p_duel_id;
  IF ph IS DISTINCT FROM 'puzzle' OR r IS NULL THEN
    RETURN 'chat';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.round_results rr
    WHERE rr.duel_id = p_duel_id AND rr.player_slot = p_slot AND rr.round_number = r
  ) THEN
    RETURN 'playing';
  END IF;
  INSERT INTO public.room_watch_reaction_counts AS c (duel_id, game_index, round_number, sent)
    VALUES (p_duel_id, public.room_game_index(p_duel_id), r, 1)
    ON CONFLICT (duel_id, game_index, round_number) DO UPDATE SET sent = c.sent + 1;
  PERFORM realtime.send(p_payload, 'reaction', 'room-watch-' || p_duel_id::text || ':' || r::text, true);
  RETURN 'watch';
END
$$;
REVOKE ALL ON FUNCTION public.room_watch_reaction(uuid, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_watch_reaction(uuid, integer, jsonb) TO service_role;

-- How many watch reactions this room's current game has had in a round.
CREATE OR REPLACE FUNCTION public.room_watch_reactions_sent(p_duel_id uuid, p_round integer)
RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce((
    SELECT c.sent FROM public.room_watch_reaction_counts c
    WHERE c.duel_id = p_duel_id AND c.game_index = public.room_game_index(p_duel_id) AND c.round_number = p_round
  ), 0)
$$;
REVOKE ALL ON FUNCTION public.room_watch_reactions_sent(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_watch_reactions_sent(uuid, integer) TO service_role;
