-- Security fixes before strangers, 26 Dec 2026 (audit finding 1): who a chat message is for, decided by the server as it is
-- sent (src/lib/duel/chatAudience.server.ts), and delivery by the same rule. No stored message changes.
--   'phrase'  a quick phrase: everyone in the room.
--   'room'    typed in a private room (joined by its code or link): everyone who was in the room when it was sent.
--   'friends' typed in a match whose other players were all the sender's friends: the sender's friends only.
--   'adults'  typed in a rated or tournament match of adult accounts: that match's players.
--   NULL      stored before this rule: as 'room'.
ALTER TABLE public.room_messages ADD COLUMN IF NOT EXISTS audience text CHECK (audience IN ('phrase', 'room', 'friends', 'adults'));
GRANT SELECT (audience) ON public.room_messages TO authenticated;

CREATE OR REPLACE FUNCTION public.can_read_room_message(p_duel_id uuid, p_sender uuid, p_audience text, p_created_at timestamptz)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.can_read_room_chat(p_duel_id) AND (
    p_sender = auth.uid()
    OR p_audience IN ('phrase', 'adults')
    OR (p_audience = 'friends' AND public.friends_are_friends(auth.uid(), p_sender))
    OR ((p_audience IS NULL OR p_audience = 'room') AND EXISTS (
      SELECT 1 FROM public.duel_players p
      WHERE p.duel_id = p_duel_id AND p.user_id = auth.uid() AND p.joined_at <= p_created_at
    ))
  )
$$;
REVOKE ALL ON FUNCTION public.can_read_room_message(uuid, uuid, text, timestamptz) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_room_message(uuid, uuid, text, timestamptz) TO authenticated, service_role;

DROP POLICY IF EXISTS "Players still in the room read its messages" ON public.room_messages;
CREATE POLICY "Players still in the room read its messages"
  ON public.room_messages FOR SELECT TO authenticated
  USING (public.can_read_room_message(duel_id, sender_user_id, audience, created_at));

-- Every other seated player's account, and whether each is this player's friend with no block between them, in one read.
CREATE OR REPLACE FUNCTION public.room_company(p_duel_id uuid, p_user_id uuid)
RETURNS TABLE (user_id uuid, friend boolean) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  RETURN QUERY
    SELECT p.user_id, public.friends_are_friends(p_user_id, p.user_id)
    FROM public.duel_players p
    WHERE p.duel_id = p_duel_id AND p.status <> 'left' AND p.user_id <> p_user_id;
END
$$;
REVOKE ALL ON FUNCTION public.room_company(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.room_company(uuid, uuid) TO service_role;
