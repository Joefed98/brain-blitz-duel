-- The TV as the show, live scores (5 Dec 2026). Additive and idempotent; no stored row is changed, no policy is added.
--
-- During a round the room's TV shows each player still playing their live score, exactly where the room's own race strip
-- shows it (an arcade round, never the final round, never a rated or tournament room: the server sends the TV the topic
-- only then). The TV reads the room's live topic like a player still in the room, and nothing else:
--   - room_tv_codes.watcher_user_id: the signed-in device that last polled the room's TV code (the server writes it with
--     the TV's last_seen_at, at most every 5 seconds a TV; only the service role reaches the table, unchanged);
--   - public.room_topic_allowed: the 30 Nov 2026 function exactly, plus one branch for a caller with no seat: read-only
--     room-live-<room>:<round> for the room's watcher while it asked within 10 seconds, its code under 12 hours old, the
--     room not disbanded, the round not the room's last, and the room no rated match (mm_matches) and no tournament
--     match (tournament_arena_duels, tournament_matches): those rooms keep their rivals' live scores off the TV in the
--     rule itself, not only in the server's view. Watch and Follow topics stay players-only.
ALTER TABLE public.room_tv_codes ADD COLUMN IF NOT EXISTS watcher_user_id uuid;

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
  IF my_slot IS NULL THEN
    -- The room's TV (5 Dec 2026): reads the live topic only, in every round but the last, while it is the room's watcher
    -- and asked within the last 10 seconds (its code still good: 12 hours from its making), never in a rated or
    -- tournament room. Never a write, watch or Follow.
    RETURN m[1] = 'live' AND m[4] IS NULL AND NOT p_write AND r >= 1 AND EXISTS (
      SELECT 1 FROM public.room_tv_codes t JOIN public.duels d ON d.id = t.duel_id
      WHERE t.duel_id = m[2]::uuid AND t.watcher_user_id = me
        AND t.last_seen_at > now() - interval '10 seconds'
        AND t.created_at > now() - interval '12 hours'
        AND d.disbanded_at IS NULL AND r < d.round_count
        AND NOT EXISTS (SELECT 1 FROM public.mm_matches mm WHERE mm.duel_id = d.id)
        AND NOT EXISTS (SELECT 1 FROM public.tournament_arena_duels ta WHERE ta.duel_id = d.id)
        AND NOT EXISTS (SELECT 1 FROM public.tournament_matches tm WHERE tm.duel_id = d.id)
    );
  END IF;
  IF r < 1 OR r > last_round THEN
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
