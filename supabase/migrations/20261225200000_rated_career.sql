-- The career page (25 Dec 2026; docs/rated/career.md): the reading side of what every rated match already stores.
-- Additive and read only: one function for the service role, nothing stored changes, nothing is worked out again.
--
--   public.rated_career(player, now, list)   one player's own career, from their live rated matches:
--     season   the season they are in (its name), or null: with one, the totals, peak, line and list are its matches only
--     played, wins   the matches that counted, and the wins among them (rated_win_count's rule)
--     listed   every match in the list's span, whether or not it counted
--     peak     the highest Joulz Rating stored after a match
--     points   the Joulz Rating stored after each match, oldest first (the newest 500). A placement match stores none,
--              so the line starts at the first rating there is: nothing is filled in
--     matches  the newest `list` matches: when, the result, the rating before and after, the others in it and the games
--     best     their highest stored score in each game, over every season (never a match frozen for a flagged run)
--     rivals   their record against each player they met live, 1v1, over every season (the 20 met most)
--
-- It answers with account ids: src/lib/rated/career.server.ts turns them into public ids and names before a phone
-- sees anything.
CREATE OR REPLACE FUNCTION public.rated_career(p_user_id uuid, p_now timestamptz, p_list integer)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH season AS (
    SELECT s.season_start, ps.name FROM public.season_at(p_user_id, p_now) s JOIN public.pass_seasons ps ON ps.id = s.season_id
  ),
  mine AS (
    SELECT mp.match_id, mp.result, mp.place, mp.counted, mp.frozen, mp.placement_no, mp.finished_at, m.format, m.choice,
           j.joulz ->> 'before' AS before, j.joulz ->> 'after' AS after
      FROM rated_match_players mp
      JOIN rated_matches m USING (match_id)
      LEFT JOIN LATERAL (
        SELECT e -> 'joulz' AS joulz
          FROM jsonb_array_elements(CASE WHEN jsonb_typeof(m.outcome) = 'array' THEN m.outcome ELSE '[]'::jsonb END) AS e
         WHERE e ->> 'playerId' = p_user_id::text
         LIMIT 1
      ) AS j ON true
     WHERE mp.player_id = p_user_id AND mp.side = 'live'
  ),
  span AS (
    SELECT * FROM mine WHERE finished_at >= coalesce((SELECT season_start FROM season), '-infinity'::timestamptz)
  ),
  points AS (
    SELECT finished_at, match_id, after::float8 AS after FROM span WHERE after IS NOT NULL
     ORDER BY finished_at DESC, match_id DESC LIMIT 500
  ),
  newest AS (
    SELECT * FROM span ORDER BY finished_at DESC, match_id DESC LIMIT least(greatest(coalesce(p_list, 0), 0), 100)
  ),
  best AS (
    SELECT g.type, max((g.scores ->> p_user_id::text)::float8) AS score
      FROM mine JOIN rated_games g USING (match_id)
     WHERE g.scores ->> p_user_id::text IS NOT NULL AND mine.frozen IS DISTINCT FROM 'flagged_run'
     GROUP BY g.type
  ),
  met AS (
    SELECT o.player_id AS rival, mine.result, mine.finished_at, mine.match_id
      FROM mine JOIN rated_match_players o ON o.match_id = mine.match_id AND o.player_id <> p_user_id AND o.side = 'live'
     WHERE mine.format ->> 'kind' = 'duel' AND mine.frozen IS DISTINCT FROM 'flagged_run'
  ),
  rivals AS (
    SELECT rival, count(*) AS played, count(*) FILTER (WHERE result = 'win') AS wins,
           count(*) FILTER (WHERE result = 'loss') AS losses, max(finished_at) AS last_at,
           (array_agg(result ORDER BY finished_at DESC, match_id DESC))[1:20] AS latest
      FROM met GROUP BY rival ORDER BY count(*) DESC, max(finished_at) DESC, rival LIMIT 20
  )
  SELECT jsonb_build_object(
    'season', (SELECT name FROM season),
    'played', (SELECT count(*) FROM span WHERE counted),
    'wins', (SELECT count(*) FROM span WHERE counted AND result = 'win'),
    'listed', (SELECT count(*) FROM span),
    'peak', (SELECT max(after::float8) FROM span),
    'points', coalesce((SELECT jsonb_agg(after ORDER BY finished_at, match_id) FROM points), '[]'::jsonb),
    'matches', coalesce((SELECT jsonb_agg(jsonb_build_object(
        'id', n.match_id, 'at', rated_ms(n.finished_at), 'result', n.result, 'place', n.place, 'format', n.format,
        'before', n.before::float8, 'after', n.after::float8,
        'others', coalesce((SELECT jsonb_agg(jsonb_build_object('id', o.player_id, 'side', o.side) ORDER BY o.player_id)
                              FROM rated_match_players o WHERE o.match_id = n.match_id AND o.player_id <> p_user_id), '[]'::jsonb),
        'games', coalesce((SELECT jsonb_agg(g.scores ORDER BY g.idx) FROM rated_games g WHERE g.match_id = n.match_id), '[]'::jsonb),
        -- The match engine's own settled winners (a level game is broken there), when the match is still held.
        'slot', (SELECT p.slot FROM mm_match_players p WHERE p.match_id = n.match_id AND p.user_id = p_user_id),
        'winners', (SELECT jsonb_agg(w ->> 'winner' ORDER BY i) FROM mm_matches mm,
                      jsonb_array_elements(CASE WHEN jsonb_typeof(mm.result -> 'games') = 'array' THEN mm.result -> 'games' ELSE '[]'::jsonb END)
                        WITH ORDINALITY AS x(w, i) WHERE mm.id = n.match_id))
        ORDER BY n.finished_at DESC, n.match_id DESC) FROM newest n), '[]'::jsonb),
    'best', coalesce((SELECT jsonb_agg(jsonb_build_object('type', type, 'score', score) ORDER BY score DESC, type) FROM best), '[]'::jsonb),
    'rivals', coalesce((SELECT jsonb_agg(jsonb_build_object('id', rival, 'played', played, 'wins', wins, 'losses', losses,
                                                            'latest', to_jsonb(latest)) ORDER BY played DESC, last_at DESC, rival)
                          FROM rivals), '[]'::jsonb));
$$;
REVOKE ALL ON FUNCTION public.rated_career(uuid, timestamptz, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_career(uuid, timestamptz, integer) TO service_role;
