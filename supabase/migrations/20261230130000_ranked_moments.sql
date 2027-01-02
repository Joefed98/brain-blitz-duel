-- Ranked story, part 3 (30 Dec 2026; docs/rated/story.md): best moments and the links to them. Additive.
--
-- One moment a ranked match at most: the game that mattered and why, the first of these that is true: a first 200 in
-- that game; a losing run of three or more ended; the match won from behind; a higher tier beaten; a new best; the
-- fastest solve yet; else, in a match won, the game that swung it. It is worked out from the matches as they stood then,
-- so it never changes. No picture or video is kept: a clip is drawn again from the stored round.

CREATE TABLE IF NOT EXISTS public.rated_moments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  match_id uuid NOT NULL REFERENCES public.rated_matches (match_id) ON DELETE CASCADE,
  -- The game's place in the match, from 0.
  idx smallint NOT NULL CHECK (idx >= 0),
  type text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('first200', 'ended_run', 'comeback', 'higher_tier', 'best', 'fastest', 'swing')),
  -- What the words need: the run's length, the score behind, the tier beaten, the times.
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  score double precision NOT NULL,
  time_ms integer,
  won boolean NOT NULL,
  games_won smallint NOT NULL,
  games_lost smallint NOT NULL,
  games smallint NOT NULL,
  at timestamptz NOT NULL,
  pinned_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, match_id)
);
CREATE INDEX IF NOT EXISTS rated_moments_newest ON public.rated_moments (user_id, at DESC);

CREATE TABLE IF NOT EXISTS public.rated_moment_links (
  code text PRIMARY KEY CHECK (code ~ '^[a-z0-9]{12}$'),
  moment_id uuid NOT NULL REFERENCES public.rated_moments (id) ON DELETE CASCADE,
  -- The opponent's name shows only when this was turned on by a player who was their friend then.
  show_name boolean NOT NULL DEFAULT false,
  -- Which of the run's highlights the clip opens on.
  pick smallint NOT NULL DEFAULT 0 CHECK (pick BETWEEN 0 AND 9),
  -- The same deal to play (public.challenges' code), when one could be made.
  challenge text,
  created_at timestamptz NOT NULL DEFAULT now(),
  off_at timestamptz,
  UNIQUE NULLS NOT DISTINCT (moment_id, show_name, pick)
);

DO $own$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['rated_moments', 'rated_moment_links'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated, service_role', t);
    EXECUTE format('GRANT SELECT ON public.%I TO service_role', t);
  END LOOP;
END
$own$;

-- Keeps the moments of a player's matches that have none yet (idempotent; a match with no moment is looked at again, cheaply).
CREATE OR REPLACE FUNCTION public.rated_moments_keep(p_player uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_n integer;
BEGIN
  IF coalesce((SELECT max(finished_at) FROM rated_match_players WHERE player_id = p_player AND side = 'live'), '-infinity')
     <= coalesce((SELECT max(at) FROM rated_moments WHERE user_id = p_player), '-infinity') THEN
    RETURN 0;
  END IF;
  INSERT INTO rated_moments (user_id, match_id, idx, type, kind, detail, score, time_ms, won, games_won, games_lost, games, at)
  WITH g AS (
    SELECT x.*, max(x.mine) OVER before AS best_before, min(x.time_ms) FILTER (WHERE x.mine >= 150) OVER before AS fast_before,
           count(*) FILTER (WHERE x.won) OVER sofar AS w, count(*) FILTER (WHERE x.lost) OVER sofar AS l,
           count(*) OVER (PARTITION BY x.match_id) AS n
      FROM rated_story_games(p_player) x WHERE x.duel
    WINDOW before AS (PARTITION BY x.type ORDER BY x.at, x.match_id, x.idx ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING),
           sofar AS (PARTITION BY x.match_id ORDER BY x.idx)
  ),
  matches AS (
    SELECT match_id, at, result, max(w) AS w, max(l) AS l, max(l - w) AS most_behind, max(n) AS n,
           (array_agg(l ORDER BY l - w DESC, idx))[1] AS behind_l, (array_agg(w ORDER BY l - w DESC, idx))[1] AS behind_w,
           -- The game that swung it: the last one when the match went to it, else the one won by most.
           CASE WHEN result <> 'win' THEN NULL
                WHEN max(w) = max(l) + 1 AND max(n) >= 3 AND bool_or(won AND idx = n - 1) THEN max(idx)
                ELSE (array_agg(idx ORDER BY mine - theirs DESC, idx DESC) FILTER (WHERE won))[1] END AS swing,
           max(idx) FILTER (WHERE won) AS last_won
      FROM g GROUP BY match_id, at, result
  ),
  runs AS (
    SELECT *,
           row_number() OVER (ORDER BY at, match_id) AS no
      FROM matches
  ),
  lost AS (
    SELECT a.match_id, (SELECT count(*) FROM runs b WHERE b.no < a.no AND b.no > coalesce((SELECT max(c.no) FROM runs c WHERE c.no < a.no AND c.result <> 'loss'), 0)) AS run
      FROM runs a WHERE a.result = 'win'
  ),
  tiers AS (
    SELECT m.match_id, max(e -> 'tier' -> 'before' ->> 'tier') FILTER (WHERE e ->> 'playerId' = p_player::text) AS mine,
           max(e -> 'tier' -> 'before' ->> 'tier') FILTER (WHERE e ->> 'playerId' <> p_player::text) AS theirs
      FROM matches JOIN rated_matches m USING (match_id)
      CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(m.outcome) = 'array' THEN m.outcome ELSE '[]'::jsonb END) AS e
     GROUP BY m.match_id
  ),
  why AS (
    SELECT m.match_id, g.idx, 1 AS n, 'first200' AS kind, '{}'::jsonb AS detail FROM matches m JOIN g USING (match_id)
     WHERE g.won AND g.mine = 200 AND coalesce(g.best_before, 0) < 200
    UNION ALL
    SELECT m.match_id, m.last_won, 2, 'ended_run', jsonb_build_object('run', lost.run) FROM matches m JOIN lost USING (match_id)
     WHERE m.last_won IS NOT NULL AND lost.run >= 3
    UNION ALL
    SELECT match_id, last_won, 3, 'comeback', jsonb_build_object('mine', behind_w, 'theirs', behind_l) FROM matches
     WHERE result = 'win' AND last_won IS NOT NULL AND most_behind >= 1
    UNION ALL
    SELECT m.match_id, m.swing, 4, 'higher_tier', jsonb_build_object('tier', t.theirs) FROM matches m JOIN tiers t USING (match_id)
     WHERE m.swing IS NOT NULL AND season_tier_rank(t.theirs) > season_tier_rank(t.mine)
    UNION ALL
    SELECT m.match_id, g.idx, 5, 'best', jsonb_build_object('before', g.best_before) FROM matches m JOIN g USING (match_id)
     WHERE g.won AND g.mine > g.best_before
    UNION ALL
    SELECT m.match_id, g.idx, 6, 'fastest', jsonb_build_object('before', g.fast_before) FROM matches m JOIN g USING (match_id)
     WHERE g.won AND g.category IN ('word', 'number', 'pattern', 'logic') AND g.mine >= 150 AND g.time_ms < g.fast_before
    UNION ALL
    SELECT match_id, swing, 7, 'swing', '{}'::jsonb FROM matches WHERE swing IS NOT NULL
  ),
  first AS (SELECT DISTINCT ON (match_id) * FROM why ORDER BY match_id, n, idx DESC)
  SELECT p_player, m.match_id, f.idx, g.type, f.kind, f.detail, g.mine, g.time_ms, m.result = 'win', m.w, m.l, m.n, m.at
    FROM first f JOIN matches m USING (match_id) JOIN g ON g.match_id = f.match_id AND g.idx = f.idx
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;
REVOKE ALL ON FUNCTION public.rated_moments_keep(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_moments_keep(uuid) TO service_role;

-- Pins or unpins one of the player's own moments.
CREATE OR REPLACE FUNCTION public.rated_moment_pin(p_player uuid, p_moment uuid, p_pinned boolean)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH done AS (
    UPDATE rated_moments SET pinned_at = CASE WHEN p_pinned THEN coalesce(pinned_at, now()) END
     WHERE id = p_moment AND user_id = p_player RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM done);
$$;
REVOKE ALL ON FUNCTION public.rated_moment_pin(uuid, uuid, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_moment_pin(uuid, uuid, boolean) TO service_role;

-- The link to one of the player's own moments: made once for each choice, and on again if it had been turned off.
CREATE OR REPLACE FUNCTION public.rated_moment_link(p_player uuid, p_moment uuid, p_code text, p_show_name boolean, p_pick integer, p_challenge text)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO rated_moment_links (code, moment_id, show_name, pick, challenge)
  SELECT p_code, m.id, p_show_name, p_pick, p_challenge FROM rated_moments m WHERE m.id = p_moment AND m.user_id = p_player
  ON CONFLICT (moment_id, show_name, pick) DO UPDATE SET off_at = NULL, challenge = coalesce(rated_moment_links.challenge, excluded.challenge)
  RETURNING code;
$$;
REVOKE ALL ON FUNCTION public.rated_moment_link(uuid, uuid, text, boolean, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_moment_link(uuid, uuid, text, boolean, integer, text) TO service_role;

-- Every link to a moment turned off.
CREATE OR REPLACE FUNCTION public.rated_moment_links_off(p_player uuid, p_moment uuid)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH off AS (
    UPDATE rated_moment_links l SET off_at = now() FROM rated_moments m
     WHERE m.id = l.moment_id AND m.id = p_moment AND m.user_id = p_player AND l.off_at IS NULL RETURNING 1)
  SELECT count(*)::integer FROM off;
$$;
REVOKE ALL ON FUNCTION public.rated_moment_links_off(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_moment_links_off(uuid, uuid) TO service_role;
