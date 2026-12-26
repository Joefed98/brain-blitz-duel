-- Party rooms show their last round unless the host turns that off (24 and 25 Dec 2026; docs/live/server-plan.md section 15). Additive and idempotent; no stored row
-- is changed, no policy is added.
--
-- public.room_topic_allowed is the 5 Dec 2026 function (20261205110000_room_tv_live.sql) exactly, plus `shown`: in a room whose
-- stored settings carry `party:room` and not `party:dark`, and which is no rated or tournament match, the last round's live
-- and Follow topics open as any other round's do. No room has those settings while party rooms are off
-- (src/config/partyRoomsConfig.ts), so until then it answers every question as before.
CREATE OR REPLACE FUNCTION public.room_topic_allowed(p_topic text, p_write boolean)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  me uuid := auth.uid();
  m text[];
  r integer;
  my_slot integer;
  last_round integer;
  done boolean;
  shown boolean;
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
  -- A party room whose host didn't turn its last round off, and never a rated or tournament room.
  shown := EXISTS (
    SELECT 1 FROM public.duels d
    WHERE d.id = m[2]::uuid AND d.selected_categories @> '["party:room"]'::jsonb AND NOT d.selected_categories @> '["party:dark"]'::jsonb
      AND NOT EXISTS (SELECT 1 FROM public.mm_matches mm WHERE mm.duel_id = d.id)
      AND NOT EXISTS (SELECT 1 FROM public.tournament_arena_duels ta WHERE ta.duel_id = d.id)
      AND NOT EXISTS (SELECT 1 FROM public.tournament_matches tm WHERE tm.duel_id = d.id)
  );
  SELECT p.player_slot, d.round_count INTO my_slot, last_round
    FROM public.duel_players p JOIN public.duels d ON d.id = p.duel_id
    WHERE p.duel_id = m[2]::uuid AND p.user_id = me AND p.status <> 'left'
    LIMIT 1;
  IF my_slot IS NULL THEN
    -- The room's TV (5 Dec 2026): reads the live topic only, in every round but the last (or that too when `shown`), while it is the room's watcher
    -- and asked within the last 10 seconds (its code still good: 12 hours from its making), never in a rated or
    -- tournament room. Never a write, watch or Follow.
    RETURN m[1] = 'live' AND m[4] IS NULL AND NOT p_write AND r >= 1 AND EXISTS (
      SELECT 1 FROM public.room_tv_codes t JOIN public.duels d ON d.id = t.duel_id
      WHERE t.duel_id = m[2]::uuid AND t.watcher_user_id = me
        AND t.last_seen_at > now() - interval '10 seconds'
        AND t.created_at > now() - interval '12 hours'
        AND d.disbanded_at IS NULL AND (r < d.round_count OR (shown AND r = d.round_count))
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
    RETURN m[4] IS NULL AND (r < last_round OR shown);
  ELSIF m[1] = 'watch' THEN
    RETURN m[4] IS NULL AND NOT p_write AND done;
  ELSE
    IF m[4] IS NULL OR (r >= last_round AND NOT shown) THEN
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
