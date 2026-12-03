-- Stage 3, PR 1: the live channels (30 Nov 2026; docs/live/README.md). Additive and idempotent; no stored row is changed,
-- no table or policy is added. It replaces public.room_topic_allowed with the same function plus three topic shapes, so
-- the two existing policies on realtime.messages (read: room topics; send: broadcast on allowed topics) cover them.
--
--   room-live-<room id>:<round>           read and written by players still in the room, in every round but the
--                                         room's last (the final round is dark: nothing live about rivals, in every
--                                         room). Display only: the server never reads it.
--   room-watch-<room id>:<round>          read by players still in the room whose own result for that round is
--                                         stored; nobody writes it (the server broadcasts watchers' reactions).
--   room-follow-<room id>:<round>:<seat>  Follow: written only by that seat's own player while their result for the
--                                         round isn't stored; read only by the room's other players whose result is
--                                         stored. Not in the room's last round (Joe's question 4, recommendation).
--
-- "Result stored" is a round_results row for the player's seat and round: what the server writes when it has graded
-- the answer, so nobody watches before their own answer is in. Every existing topic keeps its exact rule.

CREATE OR REPLACE FUNCTION public.room_topic_allowed(p_topic text, p_write boolean)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  m text[];
  r integer;
  my_slot integer;
  last_round integer;
  done boolean;
BEGIN
  IF me IS NULL OR p_topic IS NULL THEN
    RETURN false;
  END IF;
  m := regexp_match(p_topic, '^room-chat-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$');
  IF m IS NOT NULL THEN
    RETURN NOT p_write AND public.can_read_room_chat(m[1]::uuid);
  END IF;
  m := regexp_match(p_topic, '^race-ghosts-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):([0-9]{1,3})$');
  IF m IS NOT NULL THEN
    RETURN EXISTS (
      SELECT 1 FROM public.duel_players p
      WHERE p.duel_id = m[1]::uuid AND p.user_id = me AND p.status <> 'left'
    );
  END IF;
  m := regexp_match(p_topic, '^duel-([A-Z0-9]{4,8})$');
  IF m IS NOT NULL THEN
    RETURN NOT p_write AND EXISTS (
      SELECT 1 FROM public.duels d JOIN public.duel_players p ON p.duel_id = d.id
      WHERE d.room_code = m[1] AND p.user_id = me
    );
  END IF;

  -- The three live topics share their room, round and the caller's seat.
  m := regexp_match(
    p_topic,
    '^room-(live|watch|follow)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):([0-9]{1,2})(?::([0-9]{1,2}))?$'
  );
  IF m IS NULL THEN
    RETURN false;
  END IF;
  r := m[3]::integer;
  SELECT p.player_slot, d.round_count INTO my_slot, last_round
    FROM public.duel_players p JOIN public.duels d ON d.id = p.duel_id
    WHERE p.duel_id = m[2]::uuid AND p.user_id = me AND p.status <> 'left'
    LIMIT 1;
  IF my_slot IS NULL OR r < 1 OR r > last_round THEN
    RETURN false;
  END IF;
  done := EXISTS (
    SELECT 1 FROM public.round_results rr
    WHERE rr.duel_id = m[2]::uuid AND rr.player_slot = my_slot AND rr.round_number = r
  );

  IF m[1] = 'live' THEN
    RETURN m[4] IS NULL AND r < last_round;
  ELSIF m[1] = 'watch' THEN
    RETURN m[4] IS NULL AND NOT p_write AND done;
  ELSE
    IF m[4] IS NULL OR r >= last_round THEN
      RETURN false;
    END IF;
    IF p_write THEN
      RETURN m[4]::integer = my_slot AND NOT done;
    END IF;
    RETURN m[4]::integer <> my_slot AND done;
  END IF;
END
$$;
REVOKE ALL ON FUNCTION public.room_topic_allowed(text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.room_topic_allowed(text, boolean) TO authenticated, service_role;
