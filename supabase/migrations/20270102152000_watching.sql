-- Watching a match (docs/rooms-tv-jan2.md; Joe, 2 Jan 2027): a player who has finished, or a friend of someone in the room, sees a
-- player's own screen as it happens. Additive: one new table, one new function for the server, and public.room_topic_allowed as of
-- 26 Dec 2026 (20261226130200_race_ghosts_last_round.sql) exactly, but for the two additions marked 2 Jan 2027. No stored room, round
-- or result changes.
--
-- The rules are all here, in one place, asked every few seconds while somebody watches:
--   a round being played; never a rated or tournament room; never the room's last round, unless a party room shows it;
--   a player of the room only once their own result for the round is stored;
--   anyone else only as a friend of somebody playing who lets friends see them, and with nobody in the room blocked either way.
-- The player being watched is told on a topic of their own, where their phone sits saying nothing until somebody looks.

CREATE TABLE IF NOT EXISTS public.room_lookers (
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  round_number integer NOT NULL,
  seats smallint[] NOT NULL DEFAULT '{}',
  outsider boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (duel_id, user_id)
);
CREATE INDEX IF NOT EXISTS room_lookers_user_idx ON public.room_lookers (user_id);
ALTER TABLE public.room_lookers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.room_lookers FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.room_lookers TO service_role;

-- Whether this account may look on at all (not which round): {"ok": true, "outsider": bool, "slot": int or null} or {"ok": false, "reason"}.
CREATE OR REPLACE FUNCTION public.room_look_access(p_user uuid, p_duel_id uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, friends AS $$
DECLARE
  mine integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.duels d WHERE d.id = p_duel_id AND d.disbanded_at IS NULL)
    OR EXISTS (SELECT 1 FROM public.mm_matches mm WHERE mm.duel_id = p_duel_id)
    OR EXISTS (SELECT 1 FROM public.tournament_arena_duels ta WHERE ta.duel_id = p_duel_id)
    OR EXISTS (SELECT 1 FROM public.tournament_matches tm WHERE tm.duel_id = p_duel_id) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'closed');
  END IF;
  SELECT p.player_slot INTO mine FROM public.duel_players p WHERE p.duel_id = p_duel_id AND p.user_id = p_user AND p.status <> 'left' LIMIT 1;
  IF mine IS NOT NULL THEN
    RETURN jsonb_build_object('ok', true, 'outsider', false, 'slot', mine);
  END IF;
  IF EXISTS (SELECT 1 FROM public.duel_players p WHERE p.duel_id = p_duel_id AND p.status <> 'left' AND p.user_id IS NOT NULL AND friends.blocked_either(p_user, p.user_id))
    OR NOT EXISTS (
      SELECT 1 FROM public.duel_players p
      WHERE p.duel_id = p_duel_id AND p.status <> 'left' AND p.user_id IS NOT NULL AND friends.are_friends(p_user, p.user_id) AND friends.shows_online(p.user_id)
    ) THEN
    RETURN jsonb_build_object('ok', false, 'reason', 'friends');
  END IF;
  RETURN jsonb_build_object('ok', true, 'outsider', true, 'slot', NULL);
END
$$;
REVOKE ALL ON FUNCTION public.room_look_access(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_look_access(uuid, uuid) TO service_role;

-- Looks at these seats for the next p_ms: their phones are told (`n` lookers; `fresh`: one of them has nothing yet).
-- Answers 'ok', or why not: 'closed', 'friends', 'playing' (the asker's own round isn't in), 'wait' (no round being played), 'dark'.
CREATE OR REPLACE FUNCTION public.room_look_on(p_user uuid, p_duel_id uuid, p_seats integer[], p_fresh boolean, p_ms integer)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  access jsonb := public.room_look_access(p_user, p_duel_id);
  room public.duels%ROWTYPE;
  seat integer;
  n integer;
BEGIN
  IF NOT (access ->> 'ok')::boolean THEN
    RETURN access ->> 'reason';
  END IF;
  SELECT * INTO room FROM public.duels d WHERE d.id = p_duel_id;
  IF room.status <> 'in_progress' OR room.phase IS DISTINCT FROM 'puzzle' THEN
    RETURN 'wait';
  END IF;
  IF room.current_round >= room.round_count AND NOT (room.selected_categories @> '["party:room"]'::jsonb AND NOT room.selected_categories @> '["party:dark"]'::jsonb) THEN
    RETURN 'dark';
  END IF;
  IF NOT (access ->> 'outsider')::boolean AND NOT EXISTS (
    SELECT 1 FROM public.round_results rr WHERE rr.duel_id = p_duel_id AND rr.player_slot = (access ->> 'slot')::integer AND rr.round_number = room.current_round
  ) THEN
    RETURN 'playing';
  END IF;
  INSERT INTO public.room_lookers AS l (duel_id, user_id, round_number, seats, outsider, expires_at)
    VALUES (p_duel_id, p_user, room.current_round, p_seats::smallint[], (access ->> 'outsider')::boolean, now() + make_interval(secs => p_ms / 1000.0))
    ON CONFLICT (duel_id, user_id) DO UPDATE SET round_number = EXCLUDED.round_number, seats = EXCLUDED.seats, outsider = EXCLUDED.outsider, expires_at = EXCLUDED.expires_at;
  FOR seat IN
    SELECT p.player_slot FROM public.duel_players p
    WHERE p.duel_id = p_duel_id AND p.status <> 'left' AND p.player_slot = ANY (p_seats) AND p.player_slot IS DISTINCT FROM (access ->> 'slot')::integer
      AND NOT EXISTS (SELECT 1 FROM public.round_results rr WHERE rr.duel_id = p_duel_id AND rr.player_slot = p.player_slot AND rr.round_number = room.current_round)
  LOOP
    SELECT count(*) INTO n FROM public.room_lookers l WHERE l.duel_id = p_duel_id AND l.round_number = room.current_round AND l.expires_at > now() AND seat = ANY (l.seats);
    PERFORM realtime.send(jsonb_build_object('look', 1, 'n', n, 'fresh', p_fresh, 'ms', p_ms), 'look', 'room-look-' || p_duel_id::text || ':' || room.current_round::text || ':' || seat::text, true);
  END LOOP;
  RETURN 'ok';
END
$$;
REVOKE ALL ON FUNCTION public.room_look_on(uuid, uuid, integer[], boolean, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_look_on(uuid, uuid, integer[], boolean, integer) TO service_role;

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
      SELECT 1 FROM public.duel_players p JOIN public.duels d ON d.id = p.duel_id
      WHERE p.duel_id = m[1]::uuid AND p.user_id = me AND p.status <> 'left' AND m[2]::integer >= 1 AND m[2]::integer < d.round_count
    );
  END IF;
  m := regexp_match(p_topic, '^duel-([A-Z0-9]{4,8})$');
  IF m IS NOT NULL THEN
    RETURN NOT p_write AND EXISTS (
      SELECT 1 FROM public.duels d JOIN public.duel_players p ON p.duel_id = d.id
      WHERE d.room_code = m[1] AND p.user_id = me
    );
  END IF;

  -- One player's own screen (2 Jan 2027). Their phone reads and writes it until their result is in: it hears there, from the server
  -- alone, that somebody is looking. Anyone else only reads, and only while the server has let them in to that round
  -- (public.room_look_on, which keeps every rule about who and when).
  m := regexp_match(p_topic, '^room-look-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):([0-9]{1,2}):([0-9]{1,2})$');
  IF m IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.duel_players p JOIN public.duels d ON d.id = p.duel_id
      WHERE p.duel_id = m[1]::uuid AND p.user_id = me AND p.status <> 'left' AND p.player_slot = m[3]::integer
    ) THEN
      RETURN EXISTS (SELECT 1 FROM public.duels d WHERE d.id = m[1]::uuid AND d.current_round = m[2]::integer)
        AND NOT EXISTS (
          SELECT 1 FROM public.round_results rr
          WHERE rr.duel_id = m[1]::uuid AND rr.player_slot = m[3]::integer AND rr.round_number = m[2]::integer
        );
    END IF;
    RETURN NOT p_write AND EXISTS (
      SELECT 1 FROM public.room_lookers l
      WHERE l.duel_id = m[1]::uuid AND l.user_id = me AND l.round_number = m[2]::integer AND m[3]::integer = ANY (l.seats) AND l.expires_at > now()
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
    -- A friend looking on (2 Jan 2027): reads the live topic of the one round the server let them into, while it has.
    IF NOT p_write AND m[1] = 'live' AND m[4] IS NULL AND EXISTS (
      SELECT 1 FROM public.room_lookers l
      WHERE l.duel_id = m[2]::uuid AND l.user_id = me AND l.outsider AND l.round_number = r AND l.expires_at > now()
    ) THEN
      RETURN true;
    END IF;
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
