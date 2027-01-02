-- A rating for every ranked game (Joe's signed Ranked roster; 2 Jan 2027; docs/rated/README.md "A rating for every
-- game"). Add-only: new tables and functions. No existing table, column, row, function or rating is changed, and no
-- match already played is counted.
--
-- What it adds:
--   * public.rated_game_ratings: one row per player and game they have played ranked: the Glicko-2 rating, RD and
--     volatility, and the games won, lost and drawn, each with a version for optimistic concurrency;
--   * public.rated_game_matches: one row per match whose games have been counted, so a settlement asked for twice, or a
--     retry, counts once;
--   * public.rated_game_start: when counting began (one row: the moment this migration ran). Only matches stored from
--     then on count; an older one never does;
--   * the service-role functions rated_game_state, rated_game_apply, rated_game_owed and rated_game_list.
--
-- Who can write: nobody through the API. anon and authenticated have no right on any of it; the service role reads the
-- tables and writes only through rated_game_apply. The phone reads its own games through the server's function
-- (src/lib/rated/gameRatings.functions.ts). A removed user takes their rows with them (ON DELETE CASCADE).

/* ------------------------------------------------------------------ tables */

CREATE TABLE IF NOT EXISTS public.rated_game_ratings (
  player_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game text NOT NULL CHECK (char_length(game) BETWEEN 1 AND 64),
  rating double precision NOT NULL CHECK (rating >= 100),
  rd double precision NOT NULL CHECK (rd > 0 AND rd <= 350),
  volatility double precision NOT NULL CHECK (volatility > 0 AND volatility < 1),
  -- Matches that moved it (the Glicko schedule's count), and the games themselves.
  matches integer NOT NULL CHECK (matches >= 1),
  wins integer NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses integer NOT NULL DEFAULT 0 CHECK (losses >= 0),
  draws integer NOT NULL DEFAULT 0 CHECK (draws >= 0),
  last_at timestamptz NOT NULL,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  PRIMARY KEY (player_id, game)
);

CREATE TABLE IF NOT EXISTS public.rated_game_matches (
  match_id uuid PRIMARY KEY REFERENCES public.rated_matches(match_id) ON DELETE CASCADE,
  counted_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.rated_game_start (
  id smallint PRIMARY KEY CHECK (id = 1),
  started_at timestamptz NOT NULL DEFAULT now()
);
INSERT INTO public.rated_game_start (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

DO $own$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['rated_game_ratings', 'rated_game_matches', 'rated_game_start'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated, service_role', t);
    EXECUTE format('GRANT SELECT ON public.%I TO service_role', t);
  END LOOP;
END
$own$;

/* ------------------------------------------------------------------ reads */

-- Everything one stored match's games need to be rated, in one call: its stored result and outcome, whether it counts
-- (stored since counting began) and has been counted, and its players' ratings in its games and in the two pools. Null
-- when there is no such match.
CREATE OR REPLACE FUNCTION public.rated_game_state(p_match_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'result', m.result,
    'outcome', m.outcome,
    'finished_ms', rated_ms(m.finished_at),
    'counts', m.created_at >= (SELECT s.started_at FROM rated_game_start s WHERE s.id = 1),
    'counted', EXISTS (SELECT 1 FROM rated_game_matches g WHERE g.match_id = m.match_id),
    'ratings', coalesce((SELECT jsonb_agg(jsonb_build_object(
                             'player_id', r.player_id, 'game', r.game, 'rating', r.rating, 'rd', r.rd,
                             'volatility', r.volatility, 'matches', r.matches, 'wins', r.wins, 'losses', r.losses,
                             'draws', r.draws, 'last_ms', rated_ms(r.last_at), 'version', r.version))
                           FROM rated_game_ratings r
                          WHERE r.player_id IN (SELECT mp.player_id FROM rated_match_players mp WHERE mp.match_id = m.match_id)
                            AND r.game IN (SELECT g.type FROM rated_games g WHERE g.match_id = m.match_id)), '[]'::jsonb),
    'pools', coalesce((SELECT jsonb_agg(jsonb_build_object('player_id', r.player_id, 'key', r.key, 'rating', r.rating))
                         FROM rated_ratings r
                        WHERE r.key IN ('puzzles', 'arcade')
                          AND r.player_id IN (SELECT mp.player_id FROM rated_match_players mp WHERE mp.match_id = m.match_id)), '[]'::jsonb)
  )
  FROM rated_matches m WHERE m.match_id = p_match_id;
$$;
REVOKE ALL ON FUNCTION public.rated_game_state(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_game_state(uuid) TO service_role;

-- Matches stored since counting began whose games have not been counted yet (a settlement whose count failed), oldest
-- first. Only 1v1 matches: 4 and 8 players are decided on placings and rate no single game.
CREATE OR REPLACE FUNCTION public.rated_game_owed(p_limit integer)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(x.match_id ORDER BY x.finished_at, x.match_id), '[]'::jsonb) FROM (
  SELECT m.match_id, m.finished_at
    FROM rated_matches m
   WHERE m.created_at >= (SELECT s.started_at FROM rated_game_start s WHERE s.id = 1)
     AND m.format ->> 'kind' = 'duel'
     AND NOT EXISTS (SELECT 1 FROM rated_game_matches g WHERE g.match_id = m.match_id)
   ORDER BY m.finished_at, m.match_id
   LIMIT least(greatest(coalesce(p_limit, 0), 0), 500)) x;
$$;
REVOKE ALL ON FUNCTION public.rated_game_owed(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_game_owed(integer) TO service_role;

-- One player's games, and when counting began.
CREATE OR REPLACE FUNCTION public.rated_game_list(p_user_id uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'since_ms', (SELECT rated_ms(s.started_at) FROM rated_game_start s WHERE s.id = 1),
    'games', coalesce((SELECT jsonb_agg(jsonb_build_object('game', r.game, 'rating', r.rating, 'matches', r.matches,
                                                           'wins', r.wins, 'losses', r.losses, 'draws', r.draws)
                                        ORDER BY r.rating DESC, r.game)
                         FROM rated_game_ratings r WHERE r.player_id = p_user_id), '[]'::jsonb));
$$;
REVOKE ALL ON FUNCTION public.rated_game_list(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_game_list(uuid) TO service_role;

/* ------------------------------------------------------------------ counting a match's games */

-- Stores one match's game ratings worked out by the server (src/lib/rated/gameRatings.server.ts), all or nothing:
--   {match_id, at, rows: [{player_id, game, expect (0 = new), rating, rd, volatility, matches, wins, losses, draws}]}
-- Answers {status: recorded} | {status: duplicate} (already counted: nothing changes) | {status: stale} (a row changed
-- since it was read: nothing stored; the server reads again and retries) | {status: refused} (no such match, or stored
-- before counting began). A player removed since has no row kept.
CREATE OR REPLACE FUNCTION public.rated_game_apply(p jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_match uuid := (p ->> 'match_id')::uuid;
  v_at timestamptz := (p ->> 'at')::timestamptz;
  x jsonb;
  n integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM rated_matches m, rated_game_start s
                  WHERE m.match_id = v_match AND s.id = 1 AND m.created_at >= s.started_at) THEN
    RETURN jsonb_build_object('status', 'refused');
  END IF;
  BEGIN
    INSERT INTO rated_game_matches (match_id) VALUES (v_match) ON CONFLICT (match_id) DO NOTHING;
    GET DIAGNOSTICS n = ROW_COUNT;
    IF n = 0 THEN
      RETURN jsonb_build_object('status', 'duplicate');
    END IF;
    -- One order for every caller, so two matches sharing players never wait on each other.
    FOR x IN SELECT e FROM jsonb_array_elements(coalesce(p -> 'rows', '[]'::jsonb)) e ORDER BY e ->> 'player_id', e ->> 'game' LOOP
      CONTINUE WHEN NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = (x ->> 'player_id')::uuid);
      IF (x ->> 'expect')::int = 0 THEN
        INSERT INTO rated_game_ratings (player_id, game, rating, rd, volatility, matches, wins, losses, draws, last_at)
        VALUES ((x ->> 'player_id')::uuid, x ->> 'game', (x ->> 'rating')::double precision, (x ->> 'rd')::double precision,
                (x ->> 'volatility')::double precision, (x ->> 'matches')::int, (x ->> 'wins')::int, (x ->> 'losses')::int,
                (x ->> 'draws')::int, v_at)
        ON CONFLICT (player_id, game) DO NOTHING;
      ELSE
        UPDATE rated_game_ratings r
           SET rating = (x ->> 'rating')::double precision, rd = (x ->> 'rd')::double precision,
               volatility = (x ->> 'volatility')::double precision, matches = (x ->> 'matches')::int,
               wins = (x ->> 'wins')::int, losses = (x ->> 'losses')::int, draws = (x ->> 'draws')::int,
               last_at = greatest(r.last_at, v_at), version = r.version + 1
         WHERE r.player_id = (x ->> 'player_id')::uuid AND r.game = x ->> 'game' AND r.version = (x ->> 'expect')::int;
      END IF;
      GET DIAGNOSTICS n = ROW_COUNT;
      IF n <> 1 THEN
        RAISE EXCEPTION 'stale' USING ERRCODE = 'RS001';
      END IF;
    END LOOP;
  EXCEPTION WHEN SQLSTATE 'RS001' THEN
    RETURN jsonb_build_object('status', 'stale');
  END;
  RETURN jsonb_build_object('status', 'recorded');
END;
$$;
REVOKE ALL ON FUNCTION public.rated_game_apply(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_game_apply(jsonb) TO service_role;
