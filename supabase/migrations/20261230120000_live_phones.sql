-- The live games each player's phone says it can play (docs/live/server-plan.md section 18). A live round can't be played as
-- an ordinary one, so a room deals one only where every phone in it has said, moments ago, that it can play it and that the
-- live server answers it. Additive: one table, read and written by the server alone. No stored round, result or room
-- changes, and nothing here is touched while live games are off.

CREATE TABLE IF NOT EXISTS public.live_phones (
  duel_id uuid NOT NULL REFERENCES public.duels (id) ON DELETE CASCADE,
  -- The seat, never the account.
  player_slot integer NOT NULL CHECK (player_slot BETWEEN 1 AND 16),
  -- "<game>@<version>", as src/lib/live/match/gate.ts names them.
  games text[] NOT NULL,
  seen_at timestamptz NOT NULL,
  PRIMARY KEY (duel_id, player_slot)
);
ALTER TABLE public.live_phones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.live_phones FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.live_phones TO service_role;
