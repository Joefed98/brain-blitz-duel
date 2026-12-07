-- Stage 3: the room TV (4 Dec 2026). Additive; no stored row changes.
--
-- A player seated in a room makes a TV code (6 characters, the challenge codes' alphabet); a TV or second screen in the
-- same place opens joulz.uk/tv, enters it, and polls a read-only view of the room built on the server
-- (src/lib/tv/tv.server.ts) under the room's own rules: never an answer, and a round's scores only once everyone may read
-- them (the final round held until the winner reveal). One code per room, kept through Play again (the same room), good
-- for 12 hours from its making and never once the room is disbanded. Only the service role reaches the table.
CREATE TABLE IF NOT EXISTS public.room_tv_codes (
  code text PRIMARY KEY CHECK (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'),
  duel_id uuid NOT NULL UNIQUE REFERENCES public.duels(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.room_tv_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.room_tv_codes FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.room_tv_codes TO service_role;
