-- Security fixes before strangers, 26 Dec 2026 (audit finding 2): every table's access said out loud.
-- Nothing stored changes. security-table-access-check holds the full list, operation by operation.

-- 1. The two tables that still had the platform's default grants (every operation, TRUNCATE included, which row
--    security doesn't cover). unblock_bank holds solutions and is the server's alone; intro_demos is a public read.
REVOKE ALL ON public.unblock_bank FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.intro_demos FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.intro_demos TO anon, authenticated;

-- 2. Room chat: signed-in players only, by the named columns; nothing at all signed out.
REVOKE ALL ON public.room_messages FROM PUBLIC, anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON public.room_messages FROM authenticated;
REVOKE SELECT (id, duel_id, sender_name, text, created_at, sender_public_id) ON public.room_messages FROM anon;

-- 3. No phone draws from or moves a sequence (only the server inserts).
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM PUBLIC, anon, authenticated;

-- 4. A table, sequence or function made after this starts closed to phones: a later migration that wants one read by
--    phones grants it by name. The server's role keeps what it had.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
ALTER DEFAULT PRIVILEGES GRANT EXECUTE ON FUNCTIONS TO service_role;

-- 5. A player who left. Until now a seat counted for every read whatever its status, so someone who left kept reading
--    the rounds, answers and players of the game that went on without them.
--    has_duel_seat: the caller has a seat of any status (the room itself: "You left this game", the forfeit screens).
--    is_duel_participant: the caller is still in the room, or its game is over (a player the room timed out is stored
--    as left and still opens the final results).
CREATE OR REPLACE FUNCTION public.has_duel_seat(_duel_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.duel_players p WHERE p.duel_id = _duel_id AND p.user_id = auth.uid())
$$;
REVOKE ALL ON FUNCTION public.has_duel_seat(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_duel_seat(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_duel_participant(_duel_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.duel_players p JOIN public.duels d ON d.id = p.duel_id
    WHERE p.duel_id = _duel_id AND p.user_id = auth.uid() AND (p.status <> 'left' OR d.status = 'finished')
  )
$$;

DROP POLICY IF EXISTS "Participants can read their duel" ON public.duels;
CREATE POLICY "Participants can read their duel" ON public.duels
  FOR SELECT TO authenticated USING (public.has_duel_seat(id));

DROP POLICY IF EXISTS "Participants can read players of their duel" ON public.duel_players;
CREATE POLICY "Participants can read players of their duel" ON public.duel_players
  FOR SELECT TO authenticated
  USING (public.is_duel_participant(duel_id) OR player_slot = public.my_duel_slot(duel_id));
