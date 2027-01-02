-- Live rounds in Ranked (docs/rated/live-ranked.md; Joe, 2 Jan 2027): only for the accounts on a short list, and only while
-- its own door is open. `live_door.ranked` is that door: shut. Ranked also needs `live_door.open`, the one off switch for
-- every live round, so shutting that shuts both. A row of `live_ranked_players` is an account let in, with what its phone last
-- said it can play live and when: nothing is kept for anybody else. Additive: read and written by the server alone, and by
-- scripts/live-ranked.ts. No stored round, result, rating or match changes.

ALTER TABLE public.live_door ADD COLUMN IF NOT EXISTS ranked boolean NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS public.live_ranked_players (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  games text[] NOT NULL DEFAULT '{}' CHECK (cardinality(games) <= 32),
  -- Null: its phone has said nothing yet.
  seen_at timestamptz
);
ALTER TABLE public.live_ranked_players ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.live_ranked_players FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.live_ranked_players TO service_role;

-- When a player who missed the start of a live game said they are here after all: that game's no-show can't then mark them as
-- gone, however late or often it is told. 1970 for everybody else.
ALTER TABLE public.mm_match_players ADD COLUMN IF NOT EXISTS stayed_at timestamptz NOT NULL DEFAULT 'epoch';
