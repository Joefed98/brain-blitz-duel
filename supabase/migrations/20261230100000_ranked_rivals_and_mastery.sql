-- Ranked story, part 1 (30 Dec 2026; docs/rated/story.md): the reads behind Rivals and Mastery, and the daily places
-- behind a "Top N%". Additive: the matches are read as they are stored and nothing stored is changed.
--
--   rated_story_games(player)            every live ranked game a player has stored, one row a game: the view the rest read
--   rated_rival_record(player, rival)    their matches in Ranked, 1v1, both playing live: overall, by season, by game, the last five
--   rated_mastery(players, versions)     each player's games: stars earned in Ranked, and the average of the last ten scores
--   rated_game_standings                 one row a player and game, worked out again once a UK day: average, place, players counted
--
-- A score counts for an average only in the version of the game dealt today (`p_versions`: game → signature, from
-- src/lib/duel/dealSignature.ts), so averages and the count of players start again when a game's scoring changes; stars don't.
-- Flagged runs never count. Everything answers with account ids: src/lib/rated/story.server.ts turns them into public ones.

CREATE OR REPLACE FUNCTION public.rated_story_games(p_player uuid)
RETURNS TABLE (match_id uuid, at timestamptz, duel boolean, rival uuid, rival_side text, result text, counted boolean, idx smallint,
               type text, category text, signature text, mine double precision, theirs double precision, won boolean, lost boolean, time_ms integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT me.match_id, me.finished_at, m.format ->> 'kind' = 'duel', o.player_id, o.side, me.result, me.counted, g.idx,
         g.type, g.category, g.signature, s.mine, s.best_other,
         -- The match engine's own winner (it breaks a level game); the stored scores once the match isn't held.
         CASE WHEN w.winner IS NOT NULL AND m.format ->> 'kind' = 'duel' THEN w.winner = (CASE WHEN mp.slot = 1 THEN 'a' ELSE 'b' END)
              ELSE s.mine > s.best_other END,
         CASE WHEN w.winner IS NOT NULL AND m.format ->> 'kind' = 'duel' THEN w.winner = (CASE WHEN mp.slot = 1 THEN 'b' ELSE 'a' END)
              ELSE s.mine < s.best_other END,
         w.time_ms
    FROM rated_match_players me
    JOIN rated_matches m ON m.match_id = me.match_id
    JOIN rated_games g ON g.match_id = me.match_id
    LEFT JOIN LATERAL (
      SELECT x.player_id, x.side FROM rated_match_players x
       WHERE x.match_id = me.match_id AND x.player_id <> p_player AND m.format ->> 'kind' = 'duel' LIMIT 1
    ) o ON true
    CROSS JOIN LATERAL (
      SELECT (g.scores ->> p_player::text)::float8 AS mine,
             (SELECT max(v::float8) FROM jsonb_each_text(g.scores) AS e(k, v) WHERE k <> p_player::text) AS best_other
    ) s
    LEFT JOIN mm_match_players mp ON mp.match_id = me.match_id AND mp.user_id = p_player
    LEFT JOIN LATERAL (
      SELECT mm.result -> 'games' -> g.idx::integer ->> 'winner' AS winner,
             (SELECT (p -> 'timesMs' ->> g.idx::integer)::float8::integer
                FROM jsonb_array_elements(CASE WHEN jsonb_typeof(mm.result -> 'players') = 'array' THEN mm.result -> 'players' ELSE '[]'::jsonb END) AS p
               WHERE p ->> 'userId' = p_player::text LIMIT 1) AS time_ms
        FROM mm_matches mm WHERE mm.id = me.match_id AND mp.slot IS NOT NULL
    ) w ON true
   WHERE me.player_id = p_player AND me.side = 'live' AND me.frozen IS DISTINCT FROM 'flagged_run' AND s.mine IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.rated_story_games(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_story_games(uuid) TO service_role;

-- One player's record against one other. A match is a win or a loss as it was rated; a game is won as it was settled.
CREATE OR REPLACE FUNCTION public.rated_rival_record(p_player uuid, p_rival uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH met AS (
    SELECT me.match_id, me.result, me.finished_at, ps.name AS season, sm.season_start
      FROM rated_match_players me
      JOIN rated_match_players them ON them.match_id = me.match_id AND them.player_id = p_rival AND them.side = 'live'
      JOIN rated_matches m ON m.match_id = me.match_id
      LEFT JOIN season_rated_matches sm ON sm.match_id = me.match_id AND sm.user_id = p_player AND sm.kind = 'match'
      LEFT JOIN pass_seasons ps ON ps.id = sm.season_id
     WHERE me.player_id = p_player AND me.side = 'live' AND p_rival <> p_player
       AND m.format ->> 'kind' = 'duel' AND me.frozen IS DISTINCT FROM 'flagged_run'
  )
  SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM met) THEN NULL ELSE jsonb_build_object(
    'played', (SELECT count(*) FROM met),
    'wins', (SELECT count(*) FROM met WHERE result = 'win'),
    'losses', (SELECT count(*) FROM met WHERE result = 'loss'),
    'latest', (SELECT to_jsonb((array_agg(result ORDER BY finished_at DESC, match_id DESC))[1:5]) FROM met),
    'seasons', coalesce((SELECT jsonb_agg(jsonb_build_object('name', s.season, 'wins', s.wins, 'losses', s.losses) ORDER BY s.season_start DESC)
       FROM (SELECT season, season_start, count(*) FILTER (WHERE result = 'win') AS wins, count(*) FILTER (WHERE result = 'loss') AS losses
               FROM met WHERE season IS NOT NULL GROUP BY season, season_start ORDER BY season_start DESC LIMIT 3) s), '[]'::jsonb),
    'games', coalesce((SELECT jsonb_agg(jsonb_build_object('type', g.type, 'wins', g.wins, 'losses', g.losses) ORDER BY g.type)
       FROM (SELECT x.type, count(*) FILTER (WHERE x.won) AS wins, count(*) FILTER (WHERE x.lost) AS losses
               FROM rated_story_games(p_player) x JOIN met USING (match_id) GROUP BY x.type) g), '[]'::jsonb)) END;
$$;
REVOKE ALL ON FUNCTION public.rated_rival_record(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_rival_record(uuid, uuid) TO service_role;

/* ------------------------------------------------------------------ the daily places */

-- Everyone's place in a game: players with five or more ranked scores in the version dealt today, by the average of
-- their last ten. A derived table: a day's refresh replaces it.
CREATE TABLE IF NOT EXISTS public.rated_game_standings (
  player_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  type text NOT NULL,
  signature text NOT NULL,
  average double precision NOT NULL,
  scores integer NOT NULL CHECK (scores >= 5),
  place integer NOT NULL CHECK (place >= 1),
  players integer NOT NULL CHECK (players >= place),
  uk_day date NOT NULL,
  PRIMARY KEY (player_id, type)
);
CREATE INDEX IF NOT EXISTS rated_game_standings_type ON public.rated_game_standings (type, signature);

CREATE TABLE IF NOT EXISTS public.rated_game_standings_days (
  uk_day date PRIMARY KEY,
  refreshed_at timestamptz NOT NULL DEFAULT now(),
  rows integer NOT NULL
);

DO $own$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['rated_game_standings', 'rated_game_standings_days'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated, service_role', t);
    EXECUTE format('GRANT SELECT ON public.%I TO service_role', t);
  END LOOP;
END
$own$;

/* ------------------------------------------------------------------ mastery */

-- Each given player's games. `scores` (the last ten, oldest first) and `before` (the average a week ago) only for the
-- first player given: single scores are never read for anybody else.
CREATE OR REPLACE FUNCTION public.rated_mastery(p_players uuid[], p_versions jsonb, p_now timestamptz)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH who AS (SELECT id, min(n) AS n FROM unnest(p_players) WITH ORDINALITY AS u(id, n) GROUP BY id),
  played AS (
    SELECT who.id, who.n = 1 AS self, x.type, x.at, x.match_id, x.idx, x.mine, x.won, x.signature = p_versions ->> x.type AS current
      FROM who CROSS JOIN LATERAL rated_story_games(who.id) x
  ),
  stars AS (
    SELECT id, type, bool_or(mine >= 175) AS proven, count(*) FILTER (WHERE mine >= 175 AND won) AS master_wins FROM played GROUP BY id, type
  ),
  ranked AS (
    SELECT *, row_number() OVER (PARTITION BY id, type ORDER BY at DESC, match_id DESC, idx DESC) AS r,
           CASE WHEN at < p_now - interval '7 days'
                THEN row_number() OVER (PARTITION BY id, type, at < p_now - interval '7 days' ORDER BY at DESC, match_id DESC, idx DESC) END AS r_before
      FROM played WHERE current
  ),
  averages AS (
    SELECT id, type, count(*) AS n, avg(mine) FILTER (WHERE r <= 10) AS average,
           CASE WHEN bool_or(self) THEN jsonb_agg(mine ORDER BY r DESC) FILTER (WHERE r <= 10) END AS scores,
           CASE WHEN bool_or(self) AND count(*) FILTER (WHERE r_before IS NOT NULL) >= 5 THEN avg(mine) FILTER (WHERE r_before <= 10) END AS before
      FROM ranked GROUP BY id, type
  ),
  practice AS (
    SELECT p.user_id AS id, p.game_id AS type, jsonb_agg(p.level) FILTER (WHERE p.star_at IS NOT NULL) AS levels
      FROM practice_progress p JOIN who ON who.id = p.user_id GROUP BY p.user_id, p.game_id
  ),
  games AS (SELECT id, type FROM stars UNION SELECT id, type FROM practice)
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'player', g.id, 'type', g.type, 'levels', coalesce(pr.levels, '[]'::jsonb), 'proven', coalesce(s.proven, false),
      'master_wins', coalesce(s.master_wins, 0), 'n', coalesce(a.n, 0), 'average', a.average, 'scores', a.scores, 'before', a.before,
      'place', st.place, 'players', st.players)), '[]'::jsonb)
    FROM games g
    LEFT JOIN stars s ON s.id = g.id AND s.type = g.type
    LEFT JOIN averages a ON a.id = g.id AND a.type = g.type
    LEFT JOIN practice pr ON pr.id = g.id AND pr.type = g.type
    LEFT JOIN who w ON w.id = g.id
    LEFT JOIN rated_game_standings st ON w.n = 1 AND st.player_id = g.id AND st.type = g.type AND st.signature = p_versions ->> g.type;
$$;
REVOKE ALL ON FUNCTION public.rated_mastery(uuid[], jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_mastery(uuid[], jsonb, timestamptz) TO service_role;

-- The stars a player's match brought them: 'proven' for a first 175 in a game, 'master' for its third win with one.
CREATE OR REPLACE FUNCTION public.rated_match_stars(p_player uuid, p_match uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH played AS (SELECT * FROM rated_story_games(p_player) WHERE mine >= 175),
  this AS (SELECT type, max(at) AS at, count(*) FILTER (WHERE won) AS wins FROM played WHERE match_id = p_match GROUP BY type),
  counted AS (
    SELECT t.type, t.wins, count(p.*) AS before, count(p.*) FILTER (WHERE p.won) AS wins_before
      FROM this t LEFT JOIN played p ON p.type = t.type AND p.match_id <> p_match AND p.at < t.at
     GROUP BY t.type, t.wins
  )
  SELECT coalesce(jsonb_object_agg(type, CASE WHEN wins_before + wins >= 3 THEN 'master' ELSE 'proven' END)
                    FILTER (WHERE (wins_before < 3 AND wins_before + wins >= 3) OR before = 0), '{}'::jsonb)
    FROM counted;
$$;
REVOKE ALL ON FUNCTION public.rated_match_stars(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_match_stars(uuid, uuid) TO service_role;

-- Once a UK day (the hourly standings task asks each time; every ask after the day's first answers null).
CREATE OR REPLACE FUNCTION public.rated_game_standings_refresh(p_versions jsonb, p_now timestamptz)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_day date := (p_now AT TIME ZONE 'Europe/London')::date;
  v_rows integer;
BEGIN
  INSERT INTO rated_game_standings_days (uk_day, rows) VALUES (v_day, 0) ON CONFLICT DO NOTHING;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  DELETE FROM rated_game_standings WHERE uk_day <> v_day;
  INSERT INTO rated_game_standings (player_id, type, signature, average, scores, place, players, uk_day)
  WITH scored AS (
    SELECT me.player_id, g.type, g.signature, (g.scores ->> me.player_id::text)::float8 AS score,
           row_number() OVER (PARTITION BY me.player_id, g.type ORDER BY me.finished_at DESC, me.match_id DESC, g.idx DESC) AS r
      FROM rated_games g JOIN rated_match_players me ON me.match_id = g.match_id
     WHERE me.side = 'live' AND me.frozen IS DISTINCT FROM 'flagged_run'
       AND g.signature = p_versions ->> g.type AND g.scores ->> me.player_id::text IS NOT NULL
  ), averages AS (
    SELECT player_id, type, signature, avg(score) FILTER (WHERE r <= 10) AS average, count(*)::integer AS n
      FROM scored GROUP BY player_id, type, signature HAVING count(*) >= 5
  )
  SELECT player_id, type, signature, average, n, rank() OVER (PARTITION BY type ORDER BY average DESC)::integer,
         count(*) OVER (PARTITION BY type)::integer, v_day
    FROM averages
  ON CONFLICT (player_id, type) DO UPDATE SET signature = excluded.signature, average = excluded.average, scores = excluded.scores,
    place = excluded.place, players = excluded.players, uk_day = excluded.uk_day;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  UPDATE rated_game_standings_days SET rows = v_rows WHERE uk_day = v_day;
  RETURN v_rows;
END;
$$;
REVOKE ALL ON FUNCTION public.rated_game_standings_refresh(jsonb, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_game_standings_refresh(jsonb, timestamptz) TO service_role;
