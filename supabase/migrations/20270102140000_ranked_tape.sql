-- The tale of the tape (2 Jan 2027; docs/rated/tape.md): what the two players of a ranked match have done, side by side.
-- Additive and read only: one function for the service role. Nothing stored changes.
--
--   public.rated_tape(player, other, now)   for each of the two:
--     season         the season they are in (its name); null with none, and then the record is every match
--     wins, losses, draws   their counted ranked matches in it (rated_win_count's rule: a match that didn't count isn't there)
--     best           their highest stored score in any game, every season (never from a match frozen for a flagged run)
--     last           their newest five counted results, newest first, every season
--   and `met`: how the first player's live 1v1s against the other went, newest first (rated_career's rule), at most 200.
CREATE OR REPLACE FUNCTION public.rated_tape(p_player uuid, p_other uuid, p_now timestamptz)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH who AS (
    SELECT u.id, s.season_start, ps.name AS season
      FROM (VALUES (p_player), (p_other)) AS u(id)
      LEFT JOIN LATERAL public.season_at(u.id, p_now) s ON true
      LEFT JOIN public.pass_seasons ps ON ps.id = s.season_id
  ),
  played AS (
    SELECT mp.player_id, mp.match_id, mp.result, mp.counted, mp.frozen, mp.finished_at
      FROM rated_match_players mp WHERE mp.player_id IN (p_player, p_other) AND mp.side = 'live'
  ),
  one AS (
    SELECT w.id, jsonb_build_object(
      'season', w.season,
      'wins', (SELECT count(*) FROM played p WHERE p.player_id = w.id AND p.counted AND p.result = 'win' AND p.finished_at >= coalesce(w.season_start, '-infinity'::timestamptz)),
      'losses', (SELECT count(*) FROM played p WHERE p.player_id = w.id AND p.counted AND p.result = 'loss' AND p.finished_at >= coalesce(w.season_start, '-infinity'::timestamptz)),
      'draws', (SELECT count(*) FROM played p WHERE p.player_id = w.id AND p.counted AND p.result = 'draw' AND p.finished_at >= coalesce(w.season_start, '-infinity'::timestamptz)),
      'best', (SELECT jsonb_build_object('type', g.type, 'score', (g.scores ->> w.id::text)::float8)
                 FROM played p JOIN rated_games g USING (match_id)
                WHERE p.player_id = w.id AND g.scores ->> w.id::text IS NOT NULL AND p.frozen IS DISTINCT FROM 'flagged_run'
                ORDER BY (g.scores ->> w.id::text)::float8 DESC, p.finished_at DESC, g.type LIMIT 1),
      'last', coalesce((SELECT jsonb_agg(l.result ORDER BY l.finished_at DESC, l.match_id DESC)
                          FROM (SELECT p.result, p.finished_at, p.match_id FROM played p WHERE p.player_id = w.id AND p.counted
                                 ORDER BY p.finished_at DESC, p.match_id DESC LIMIT 5) l), '[]'::jsonb)) AS figures
      FROM who w
  )
  SELECT jsonb_build_object(
    'me', (SELECT figures FROM one WHERE id = p_player),
    'them', (SELECT figures FROM one WHERE id = p_other),
    'met', coalesce((SELECT jsonb_agg(m.result ORDER BY m.finished_at DESC, m.match_id DESC)
                       FROM (SELECT p.result, p.finished_at, p.match_id
                               FROM played p
                               JOIN rated_match_players o ON o.match_id = p.match_id AND o.player_id = p_other AND o.side = 'live'
                               JOIN rated_matches r ON r.match_id = p.match_id
                              WHERE p.player_id = p_player AND p_other <> p_player AND r.format ->> 'kind' = 'duel' AND p.frozen IS DISTINCT FROM 'flagged_run'
                              ORDER BY p.finished_at DESC, p.match_id DESC LIMIT 200) m), '[]'::jsonb));
$$;
REVOKE ALL ON FUNCTION public.rated_tape(uuid, uuid, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_tape(uuid, uuid, timestamptz) TO service_role;
