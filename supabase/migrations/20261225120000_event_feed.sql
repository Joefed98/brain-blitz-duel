-- The event feed (25 Dec 2026; docs/event-feed.md): Home's one live line, Compete's "Happening now" and the full page.
--
--   app_switches   a switch the server reads as it answers, so it takes effect at once with no deploy. One row so far:
--                  'event_feed', on. To turn the feed off, in the Supabase SQL editor:
--                    UPDATE public.app_switches SET is_on = false, updated_at = now() WHERE name = 'event_feed';
--                  A missing row reads as off.
--   event_feed     one read for one viewer: every stored thing the feed may show them. It writes nothing. The words, the
--                  order and what is dropped are src/lib/feed/ (event-feed-check proves both halves).
--
-- Who may be seen, all of it the app's own rules:
--   - a friend: public.friendships, never with a block either way, never an account waiting for deletion;
--   - a friend's dated activity (a win, a tier, a hill best, being in a game) only while friends.shows_online says they
--     show when they are about (off by default for an under-18, as on the Friends page);
--   - anyone else: only through leaderboards.row_json, exactly as the hill page, the Daily's result and the rating boards
--     show them, never with a time, and never someone blocked either way;
--   - ranked rows and tournaments only for a player each is open to (everyone, or a tester);
--   - a guest: the public rows only.
-- Account ids go to the server only; it swaps a friend's for their public id and drops the rest.

CREATE TABLE IF NOT EXISTS public.app_switches (
  name text PRIMARY KEY CHECK (name ~ '^[a-z][a-z0-9_]{1,40}$'),
  is_on boolean NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_switches ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.app_switches FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.app_switches TO service_role;
INSERT INTO public.app_switches (name, is_on) VALUES ('event_feed', true) ON CONFLICT (name) DO NOTHING;

-- p_day: the UK day; p_since: how far back a dated row may be; p_week: the hill's UK Monday; p_events: the scheduled
-- events open for entries now (the schedule is in code), whose stored state is answered.
CREATE OR REPLACE FUNCTION public.event_feed(p_viewer uuid, p_now timestamptz, p_since timestamptz, p_day date, p_week date,
                                             p_events text[], p_rated_all boolean, p_tournaments_all boolean)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, friends
AS $$
DECLARE
  me public.profiles%ROWTYPE;
  mine public.rated_profiles%ROWTYPE;
  tester boolean;
  rated boolean;
  tourneys boolean;
  pals uuid[] := '{}';
  about uuid[] := '{}';
  blocked uuid[] := '{}';
  my_last double precision;
  reset_at timestamptz;
  gen bigint;
  my_row public.leaderboard_rating_rows%ROWTYPE;
  in_country boolean;
  out jsonb := '{}'::jsonb;
BEGIN
  IF NOT coalesce((SELECT is_on FROM public.app_switches WHERE name = 'event_feed'), false) THEN
    RETURN jsonb_build_object('on', false);
  END IF;
  SELECT * INTO me FROM public.profiles WHERE user_id = p_viewer AND deletion_requested_at IS NULL;
  tester := public.mm_is_tester(p_viewer);
  rated := p_rated_all OR tester;
  tourneys := p_tournaments_all OR tester;
  SELECT coalesce(array_agg(CASE WHEN blocker_id = p_viewer THEN blocked_id ELSE blocker_id END), '{}') INTO blocked
    FROM public.player_blocks WHERE blocker_id = p_viewer OR blocked_id = p_viewer;

  out := jsonb_build_object('on', true, 'account', me.user_id IS NOT NULL);

  /* ---------------------------------------------------------------- public rows (a guest too) */

  -- This week's kings, one a game: every king the viewer may name, friends and themselves marked by row_json.
  out := out || jsonb_build_object('kings', coalesce((
    SELECT jsonb_agg(jsonb_build_object('game', k.game_id, 'score', k.score, 'row', k.row,
                       'day', (k.reached_at AT TIME ZONE 'Europe/London')::date,
                       'at', CASE WHEN k.user_id = p_viewer OR ((k.row ->> 'isFriend')::boolean AND friends.shows_online(k.user_id))
                                  THEN k.reached_at END,
                       'mine', (SELECT b.score FROM public.hill_bests b
                                 WHERE b.week = p_week AND b.game_id = k.game_id AND b.user_id = p_viewer)))
      FROM (SELECT t.*, leaderboards.row_json(p_viewer, t.user_id, 1, t.score, false, NULL) AS row
              FROM public.hill_deals d
              CROSS JOIN LATERAL (SELECT b.* FROM public.hill_bests b WHERE b.week = d.week AND b.game_id = d.game_id
                                   ORDER BY b.score DESC, b.duration_ms, b.reached_at, b.play_id LIMIT 1) t
             WHERE d.week = p_week AND t.user_id <> ALL (blocked)) k
     WHERE NOT (k.row ->> 'hidden')::boolean), '[]'::jsonb));

  -- Yesterday's Daily winners, once the board is final (the same read the Daily's result makes), never someone blocked.
  out := out || jsonb_build_object('daily', coalesce((
    SELECT jsonb_agg(jsonb_build_object('kind', y.kind, 'at', y.page ->> 'frozenAt', 'winners', y.winners))
      FROM (SELECT v.kind, v.page, (SELECT jsonb_agg(w) FROM jsonb_array_elements(v.page -> 'winners') w
                                     WHERE NOT (w ->> 'hidden')::boolean AND (w ->> 'pid')::uuid <> ALL (blocked)) AS winners
              FROM (SELECT kind, public.daily_board_yesterday(p_viewer, kind, p_day, p_now) AS page
                      FROM unnest(ARRAY['daily_puzzle', 'daily_arcade']) kind) v
             WHERE v.page IS NOT NULL) y
     WHERE y.winners IS NOT NULL), '[]'::jsonb));

  IF me.user_id IS NULL THEN
    RETURN out;
  END IF;

  /* ---------------------------------------------------------------- tournaments (which are open to this player) */

  out := out || jsonb_build_object('tournaments', tourneys);
  IF tourneys THEN
    out := out || jsonb_build_object('closed', coalesce((
      SELECT jsonb_agg(e.id) FROM public.tournament_events e
       WHERE e.id = ANY (p_events) AND e.status IN ('finished', 'cancelled')), '[]'::jsonb),
      'entered', coalesce((
      SELECT jsonb_agg(t.event_id) FROM public.tournament_entries t
       WHERE t.event_id = ANY (p_events) AND t.user_id = p_viewer AND t.refunded_at IS NULL), '[]'::jsonb));
  END IF;

  /* ---------------------------------------------------------------- the player's own */

  out := out || jsonb_build_object(
    'badges', coalesce((
      SELECT jsonb_agg(jsonb_build_object('slug', b.badge, 'at', b.earned_at) ORDER BY b.earned_at DESC)
        FROM (SELECT badge, earned_at FROM public.player_badges
               WHERE user_id = p_viewer AND earned_at > p_since AND earned_at <= p_now
               ORDER BY earned_at DESC LIMIT 5) b), '[]'::jsonb),
    'bests', coalesce((
      SELECT jsonb_agg(jsonb_build_object('game', b.game_id, 'level', b.level, 'score', b.best_score, 'at', b.best_at)
                       ORDER BY b.best_at DESC)
        FROM (SELECT * FROM public.practice_progress
               WHERE user_id = p_viewer AND best_at > p_since AND best_at <= p_now AND best_score > 0
               ORDER BY best_at DESC LIMIT 6) b), '[]'::jsonb));

  /* ---------------------------------------------------------------- friends */

  SELECT coalesce(array_agg(f.other), '{}'), coalesce(array_agg(f.other) FILTER (WHERE friends.shows_online(f.other)), '{}')
    INTO pals, about
    FROM (SELECT CASE WHEN user_low = p_viewer THEN user_high ELSE user_low END AS other
            FROM public.friendships WHERE user_low = p_viewer OR user_high = p_viewer) f
    JOIN public.profiles p ON p.user_id = f.other AND p.deletion_requested_at IS NULL
   WHERE f.other <> ALL (blocked);
  out := out || jsonb_build_object('friends', cardinality(pals));

  IF cardinality(pals) > 0 THEN
    -- Open challenges not yet played (the same rows as public.friends_overview), with the score to beat on a one-game one.
    out := out || jsonb_build_object('challenges', coalesce((
      SELECT jsonb_agg(jsonb_build_object('from', e.actor_id, 'name', p.username, 'colour', p.colour, 'code', c.code, 'at', e.created_at,
                         'one', c.source = 'result', 'score', c.challenger_score, 'rounds', c.round_count,
                         'game', CASE WHEN c.round_count = 1 THEN r.puzzles_public -> 0 ->> 'type' END)
                       ORDER BY e.created_at DESC)
        FROM (SELECT * FROM public.friend_events
               WHERE recipient_id = p_viewer AND kind = 'friend_challenge_received' AND created_at <= p_now
               ORDER BY created_at DESC LIMIT 30) e
        JOIN public.challenges c ON c.code = e.payload ->> 'code'
        JOIN public.async_rooms r ON r.id = c.room_id
        JOIN public.profiles p ON p.user_id = e.actor_id
       WHERE c.expires_at > p_now AND e.actor_id = ANY (pals)
         AND NOT EXISTS (SELECT 1 FROM public.async_attempts a WHERE a.room_id = c.room_id AND a.user_id = p_viewer)), '[]'::jsonb));
  END IF;

  IF cardinality(about) > 0 THEN
    -- Friends in a game now: only those whose room heard from them in the last 150 s, then the Friends page's own answer.
    out := out || jsonb_build_object('playing', coalesce((
      SELECT jsonb_agg(jsonb_build_object('who', p.user_id, 'name', p.username, 'colour', p.colour, 'at', l.seen) ORDER BY l.seen DESC)
        FROM (SELECT user_id, max(last_seen_at) AS seen FROM public.duel_presence
               WHERE user_id = ANY (about) AND last_seen_at > now() - interval '150 seconds'
               GROUP BY user_id ORDER BY 2 DESC LIMIT 10) l
        JOIN public.profiles p ON p.user_id = l.user_id
       WHERE friends.status_of(l.user_id) ->> 'kind' = 'playing'), '[]'::jsonb));

    -- Friends in this week's top 5 of a hill, below its king (the hill page lists exactly these).
    out := out || jsonb_build_object('hillBests', coalesce((
      SELECT jsonb_agg(jsonb_build_object('who', b.user_id, 'name', p.username, 'colour', p.colour, 'game', b.game_id,
                         'score', b.score, 'at', b.reached_at,
                         'again', EXISTS (SELECT 1 FROM public.hill_runs r WHERE r.week = b.week AND r.game_id = b.game_id
                                            AND r.user_id = b.user_id AND r.counted AND r.play_id < b.play_id AND r.score < b.score),
                         'mine', (SELECT m.score FROM public.hill_bests m
                                   WHERE m.week = b.week AND m.game_id = b.game_id AND m.user_id = p_viewer))
                       ORDER BY b.reached_at DESC)
        FROM (SELECT t.* FROM public.hill_deals d
               CROSS JOIN LATERAL (SELECT x.*, row_number() OVER () AS n
                                     FROM (SELECT * FROM public.hill_bests h WHERE h.week = d.week AND h.game_id = d.game_id
                                            ORDER BY h.score DESC, h.duration_ms, h.reached_at, h.play_id LIMIT 5) x) t
               WHERE d.week = p_week AND t.n > 1 AND t.user_id = ANY (about)
               ORDER BY t.reached_at DESC LIMIT 6) b
        JOIN public.profiles p ON p.user_id = b.user_id), '[]'::jsonb));
  END IF;

  IF NOT rated THEN
    RETURN out || jsonb_build_object('rated', false);
  END IF;

  /* ---------------------------------------------------------------- ranked play (only for a player it is open to) */

  SELECT * INTO mine FROM public.rated_profiles WHERE player_id = p_viewer;
  -- The rating this player's last match left them on: "passed you" needs it to be their rating still.
  SELECT (o -> 'joulz' ->> 'after')::float8 INTO my_last
    FROM public.rated_match_players rp JOIN public.rated_matches m USING (match_id)
    CROSS JOIN LATERAL jsonb_array_elements(m.outcome) o
   WHERE rp.player_id = p_viewer AND o ->> 'playerId' = p_viewer::text
     AND rp.finished_at = (SELECT max(x.finished_at) FROM public.rated_match_players x WHERE x.player_id = p_viewer)
   LIMIT 1;
  SELECT max(s.reset_at) INTO reset_at FROM public.season_closes s;
  out := out || jsonb_build_object('rated', true, 'me', jsonb_build_object('joulz', mine.joulz, 'tier', mine.shown_tier,
           'lastAt', mine.last_match_at, 'lastJoulz', my_last), 'resetAt', reset_at);

  -- The newest live matches that counted, of the friends who show when they are about and the player's own.
  out := out || jsonb_build_object('matches', coalesce((
    SELECT jsonb_agg(jsonb_build_object('id', q.match_id, 'who', q.player_id, 'name', p.username, 'colour', p.colour,
                       'result', q.result, 'at', q.finished_at, 'format', m.format,
                       'joulz', o.v -> 'joulz', 'tierBefore', o.v #> '{tier,before}', 'tierAfter', o.v #> '{tier,after}',
                       'now', jsonb_build_object('joulz', rp.joulz, 'tier', rp.shown_tier),
                       'forfeit', coalesce(jsonb_array_length(m.result #> '{forfeit,leavers}'), 0) > 0,
                       'other', other.v) ORDER BY q.finished_at DESC, q.match_id)
      FROM (SELECT x.* FROM unnest(about || p_viewer) w(id)
              CROSS JOIN LATERAL (SELECT * FROM public.rated_match_players r
                                   WHERE r.player_id = w.id AND r.finished_at > p_since AND r.finished_at <= p_now
                                     AND r.counted AND r.side = 'live'
                                   ORDER BY r.finished_at DESC LIMIT 6) x
             ORDER BY x.finished_at DESC LIMIT 40) q
      JOIN public.rated_matches m ON m.match_id = q.match_id
      JOIN public.profiles p ON p.user_id = q.player_id
      LEFT JOIN public.rated_profiles rp ON rp.player_id = q.player_id
      LEFT JOIN LATERAL (SELECT v FROM jsonb_array_elements(m.outcome) v WHERE v ->> 'playerId' = q.player_id::text LIMIT 1) o ON true
      -- A 1v1's other player: named only when it is the viewer, a friend, or a player the boards show who also shows when
      -- they are about; and each game's two scores, for "2–1".
      LEFT JOIN LATERAL (
        SELECT jsonb_build_object(
                 'me', r2.player_id = p_viewer,
                 'live', r2.side = 'live',
                 'name', CASE WHEN r2.player_id = p_viewer OR r2.player_id = ANY (about)
                                OR (r2.player_id <> ALL (blocked) AND leaderboards.shown(r2.player_id) AND friends.shows_online(r2.player_id))
                              THEN p2.username END,
                 'games', (SELECT jsonb_agg(jsonb_build_object(
                             'a', g -> 'scores' -> (q.player_id::text), 'b', g -> 'scores' -> (r2.player_id::text),
                             'ap', g #> ARRAY['gradeExtras', q.player_id::text, 'placeFact'],
                             'bp', g #> ARRAY['gradeExtras', r2.player_id::text, 'placeFact']) ORDER BY n)
                             FROM jsonb_array_elements(m.result -> 'games') WITH ORDINALITY t(g, n))) AS v
          FROM public.rated_match_players r2
          LEFT JOIN public.profiles p2 ON p2.user_id = r2.player_id
         WHERE m.format ->> 'kind' = 'duel' AND r2.match_id = q.match_id AND r2.player_id <> q.player_id LIMIT 1) other ON true),
    '[]'::jsonb));

  -- The nearest place above on the Joulz Rating board that the viewer may name, in the player's country where the board has
  -- one, else everyone's. `next` says nobody stands between the two (a hidden or blocked player may).
  SELECT id INTO gen FROM public.leaderboard_generations WHERE complete ORDER BY id DESC LIMIT 1;
  SELECT * INTO my_row FROM public.leaderboard_rating_rows r
   WHERE r.generation = gen AND r.board = 'joulz' AND r.period = 'season' AND r.player_id = p_viewer;
  IF FOUND THEN
    in_country := my_row.country IS NOT NULL AND my_row.country_rank IS NOT NULL;
    out := out || jsonb_build_object('above', (
      SELECT jsonb_build_object('ahead', a.value - my_row.value, 'next', a.n = 1,
                                'country', CASE WHEN in_country THEN my_row.country END, 'row', a.row)
        FROM (SELECT x.value, x.n, x.player_id,
                     leaderboards.row_json(p_viewer, x.player_id, CASE WHEN in_country THEN x.country_rank ELSE x.global_rank END, x.value, false, NULL) AS row
                FROM (SELECT u.*, row_number() OVER (ORDER BY u.value, u.position DESC) AS n
                        FROM ((SELECT r.* FROM public.leaderboard_rating_rows r
                                WHERE in_country AND r.generation = gen AND r.board = 'joulz' AND r.period = 'season'
                                  AND r.country = my_row.country AND r.country_rank < my_row.country_rank
                                ORDER BY r.country_rank DESC LIMIT 10)
                              UNION ALL
                              (SELECT r.* FROM public.leaderboard_rating_rows r
                                WHERE NOT in_country AND r.generation = gen AND r.board = 'joulz' AND r.period = 'season'
                                  AND r.position < my_row.position
                                ORDER BY r.position DESC LIMIT 10)) u
                       WHERE u.value > my_row.value) x) a
       WHERE a.player_id <> ALL (blocked) AND NOT (a.row ->> 'hidden')::boolean
       ORDER BY a.n LIMIT 1));
  END IF;
  RETURN out;
END
$$;

REVOKE ALL ON FUNCTION public.event_feed(uuid, timestamptz, timestamptz, date, date, text[], boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.event_feed(uuid, timestamptz, timestamptz, date, date, text[], boolean, boolean) TO service_role;
