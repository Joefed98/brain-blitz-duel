-- Connect a TV (docs/rooms-tv-jan2.md; Joe, 2 Jan 2027). Additive; no stored row changes.
--
-- A TV with no room shows a code of its own and keeps a secret only it knows (stored hashed). A phone seated in a room names the code; the
-- server gives that TV the room's ordinary TV code (room_tv_codes), to the holder of the secret and nobody else. The code on the screen
-- opens nothing by itself. Good for ten minutes while nobody has claimed it, then for as long as a room's TV code is; a row past its time
-- is deleted as the next one is made. No account is kept in it. Only the service role reaches the table.
CREATE TABLE IF NOT EXISTS public.tv_pairings (
  code text PRIMARY KEY CHECK (code ~ '^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$'),
  secret_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  seen_at timestamptz NOT NULL DEFAULT now(),
  duel_id uuid REFERENCES public.duels(id) ON DELETE CASCADE,
  tv_code text
);
CREATE INDEX IF NOT EXISTS tv_pairings_duel_idx ON public.tv_pairings (duel_id) WHERE duel_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS tv_pairings_expires_idx ON public.tv_pairings (expires_at);
ALTER TABLE public.tv_pairings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.tv_pairings FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.tv_pairings TO service_role;
