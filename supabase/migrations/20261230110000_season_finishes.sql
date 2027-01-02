-- Ranked story, part 2 (30 Dec 2026; docs/rated/story.md): a player's season as it goes, and its closing figures.
-- Additive: one new table and two new functions, and pass.season_close_run gains one step. Nothing stored is changed.
--
-- The closing figures are kept when a season closes, before its ratings are reset: the share of players below is
-- worked out over that season's own finishers at that moment, so it can't be had afterwards. A season that closed
-- before this migration has no row, and none is made up for it.

-- A player's season from its own matches (season_rated_matches says which): won and lost among those that counted, the
-- rating after each, the longest run of wins, and who they met most (three times or more).
CREATE OR REPLACE FUNCTION public.rated_season_figures(p_player uuid, p_season text, p_start timestamptz)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH mine AS (
    SELECT me.match_id, me.finished_at, me.result, me.counted, me.frozen, m.format ->> 'kind' = 'duel' AS duel,
           (SELECT (e -> 'joulz' ->> 'after')::float8 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(m.outcome) = 'array' THEN m.outcome ELSE '[]'::jsonb END) AS e
             WHERE e ->> 'playerId' = p_player::text LIMIT 1) AS after
      FROM season_rated_matches sm
      JOIN rated_match_players me ON me.match_id = sm.match_id AND me.player_id = sm.user_id AND me.side = 'live'
      JOIN rated_matches m ON m.match_id = me.match_id
     WHERE sm.user_id = p_player AND sm.season_id = p_season AND sm.kind = 'match'
       -- A phone's time is to the millisecond, a stored one to the microsecond.
       AND date_trunc('milliseconds', sm.season_start) = date_trunc('milliseconds', p_start)
  ),
  points AS (SELECT finished_at, match_id, after FROM mine WHERE after IS NOT NULL),
  marked AS (
    SELECT result, finished_at, row_number() OVER (ORDER BY finished_at, match_id)
             - row_number() OVER (PARTITION BY result ORDER BY finished_at, match_id) AS island
      FROM mine WHERE counted
  ),
  runs AS (SELECT count(*) AS n, max(finished_at) AS ended FROM marked WHERE result = 'win' GROUP BY island ORDER BY count(*) DESC, max(finished_at) LIMIT 1),
  met AS (
    SELECT o.player_id AS id, count(*) AS played, count(*) FILTER (WHERE mine.result = 'win') AS wins, count(*) FILTER (WHERE mine.result = 'loss') AS losses
      FROM mine JOIN rated_match_players o ON o.match_id = mine.match_id AND o.player_id <> p_player AND o.side = 'live'
     WHERE mine.duel AND mine.frozen IS DISTINCT FROM 'flagged_run'
     GROUP BY o.player_id HAVING count(*) >= 3 ORDER BY count(*) DESC, max(mine.finished_at) DESC, o.player_id LIMIT 1
  )
  SELECT jsonb_build_object(
    'played', (SELECT count(*) FROM mine WHERE counted),
    'won', (SELECT count(*) FROM mine WHERE counted AND result = 'win'),
    'lost', (SELECT count(*) FROM mine WHERE counted AND result = 'loss'),
    'points', coalesce((SELECT jsonb_agg(jsonb_build_object('at', rated_ms(finished_at), 'rating', after) ORDER BY finished_at, match_id) FROM points), '[]'::jsonb),
    'run', (SELECT jsonb_build_object('n', n, 'at', rated_ms(ended)) FROM runs),
    'rival', (SELECT jsonb_build_object('id', id, 'played', played, 'wins', wins, 'losses', losses) FROM met));
$$;
REVOKE ALL ON FUNCTION public.rated_season_figures(uuid, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_season_figures(uuid, text, timestamptz) TO service_role;

CREATE TABLE IF NOT EXISTS public.season_finishes (
  season_id text NOT NULL REFERENCES public.pass_seasons (id),
  season_start timestamptz NOT NULL,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  season_end timestamptz NOT NULL,
  -- The tier shown at the close and the Joulz Rating as stored.
  tier text NOT NULL CHECK (public.season_tier_rank(tier) IS NOT NULL),
  rating double precision NOT NULL,
  best double precision,
  placed_at_rating double precision,
  -- Finishers with fewer points, among everyone placed who played this season.
  below integer NOT NULL CHECK (below >= 0),
  finishers integer NOT NULL CHECK (finishers > below),
  place integer NOT NULL CHECK (place BETWEEN 1 AND finishers),
  played integer NOT NULL,
  won integer NOT NULL,
  lost integer NOT NULL,
  run integer,
  run_at timestamptz,
  -- Kept when the rival's account goes: the record stands with nobody named.
  rival_id uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  rival_wins integer,
  rival_losses integer,
  -- The one thing that changes: when its story was first shown (it plays once).
  story_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, season_id, season_start)
);
ALTER TABLE public.season_finishes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.season_finishes FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.season_finishes TO service_role;

CREATE OR REPLACE FUNCTION pass.season_finishes_keep(p_season text)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pass
AS $$
DECLARE
  v_row public.pass_seasons%ROWTYPE;
  v_n integer;
BEGIN
  SELECT * INTO v_row FROM public.pass_seasons WHERE id = p_season;
  INSERT INTO public.season_finishes (season_id, season_start, user_id, season_end, tier, rating, best, placed_at_rating, below,
                                      finishers, place, played, won, lost, run, run_at, rival_id, rival_wins, rival_losses)
  WITH field AS (
    SELECT p.player_id, p.joulz, coalesce(p.shown_tier, 'spark') AS tier,
           rank() OVER (ORDER BY round(p.joulz) DESC)::integer AS place, count(*) OVER ()::integer AS finishers,
           (rank() OVER (ORDER BY round(p.joulz)) - 1)::integer AS below
      FROM public.rated_profiles p
     WHERE p.joulz IS NOT NULL AND p.shown_tier IS NOT NULL
       AND EXISTS (SELECT 1 FROM public.season_rated_matches m WHERE m.user_id = p.player_id AND m.season_id = p_season
                      AND m.season_start = v_row.starts_at AND m.kind = 'match')
  )
  SELECT p_season, v_row.starts_at, f.player_id, v_row.ends_at, f.tier, f.joulz,
         (SELECT max((x ->> 'rating')::float8) FROM jsonb_array_elements(s.v -> 'points') AS x),
         (s.v -> 'points' -> 0 ->> 'rating')::float8, f.below, f.finishers, f.place,
         (s.v ->> 'played')::integer, (s.v ->> 'won')::integer, (s.v ->> 'lost')::integer,
         (s.v -> 'run' ->> 'n')::integer, to_timestamp((s.v -> 'run' ->> 'at')::float8 / 1000),
         (s.v -> 'rival' ->> 'id')::uuid, (s.v -> 'rival' ->> 'wins')::integer, (s.v -> 'rival' ->> 'losses')::integer
    FROM field f CROSS JOIN LATERAL (SELECT public.rated_season_figures(f.player_id, p_season, v_row.starts_at) AS v) s
  ON CONFLICT DO NOTHING;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n;
END;
$$;
REVOKE ALL ON FUNCTION pass.season_finishes_keep(text) FROM PUBLIC, anon, authenticated, service_role;

-- A finish's story was shown: its first time only.
CREATE OR REPLACE FUNCTION public.season_story_seen(p_player uuid, p_season text, p_start timestamptz)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH seen AS (
    UPDATE season_finishes SET story_seen_at = now()
     WHERE user_id = p_player AND season_id = p_season AND story_seen_at IS NULL
       AND date_trunc('milliseconds', season_start) = date_trunc('milliseconds', p_start) RETURNING 1)
  SELECT EXISTS (SELECT 1 FROM seen);
$$;
REVOKE ALL ON FUNCTION public.season_story_seen(uuid, text, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.season_story_seen(uuid, text, timestamptz) TO service_role;

/* ------------------------------------------------------------------ the close, with the figures kept before the reset */

-- 20261115400000_seasons.sql's function word for word, but for the one marked line.
CREATE OR REPLACE FUNCTION pass.season_close_run(p_season text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pass, economy
AS $$
DECLARE
  v_row public.pass_seasons%ROWTYPE;
  v_set public.season_reward_sets%ROWTYPE;
  v_first boolean;
  r record;
  v_suffix text;
  v_frame text;
  v_card text;
  v_item text;
  v_added text[];
  v_title text;
  v_granted integer := 0;
  v_rewarded integer;
  v_reset jsonb;
BEGIN
  SELECT * INTO v_row FROM public.pass_seasons WHERE id = p_season FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'pass.close_season: no season %', p_season;
  END IF;
  IF v_row.starts_at IS NULL OR v_row.ends_at IS NULL OR v_row.ends_at > now() THEN
    RAISE EXCEPTION 'pass.close_season: % has not ended', p_season;
  END IF;
  SELECT * INTO v_set FROM public.season_reward_sets WHERE season_id = p_season;
  v_first := NOT EXISTS (SELECT 1 FROM public.season_closes WHERE season_id = p_season AND season_start = v_row.starts_at);

  IF v_first THEN
    -- Ranked story (30 Dec 2026): each finisher's closing figures, while the ratings are still this season's.
    PERFORM pass.season_finishes_keep(p_season);
    FOR r IN
      SELECT m.user_id, s.rated_matches, s.peak_tier, s.peak_label
        FROM (SELECT DISTINCT user_id FROM public.season_rated_matches
               WHERE season_id = p_season AND season_start = v_row.starts_at) m
        CROSS JOIN LATERAL public.season_standing(m.user_id, p_season, v_row.starts_at) s
        JOIN public.profiles p ON p.user_id = m.user_id
       WHERE s.placement_done AND s.rated_matches >= 10 AND s.peak_tier IS NOT NULL
       ORDER BY m.user_id
    LOOP
      v_suffix := replace(r.peak_tier, 'top500', 'top-500');
      v_frame := CASE WHEN v_set.frame_prefix IS NULL THEN NULL ELSE v_set.frame_prefix || v_suffix END;
      v_title := CASE WHEN v_set.title_prefix IS NULL THEN NULL ELSE v_set.title_prefix || v_suffix END;
      v_card := CASE WHEN v_set.card_art_prefix IS NULL THEN NULL ELSE v_set.card_art_prefix || v_suffix END;
      INSERT INTO public.season_rewards (season_id, season_start, user_id, tier, peak_label, rated_matches, mark,
                                         frame_item, card_art, title_id, test)
      VALUES (p_season, v_row.starts_at, r.user_id, r.peak_tier, r.peak_label, r.rated_matches,
              coalesce(v_set.mark, upper(left(regexp_replace(p_season, '[^a-z0-9]', '', 'g'), 4))), v_frame, v_card,
              v_title, v_row.kind = 'test')
      ON CONFLICT DO NOTHING;
      IF FOUND THEN
        v_granted := v_granted + 1;
        -- The frame and the card art, each once: an item already owned stays as it is (nothing more).
        v_added := ARRAY[]::text[];
        FOREACH v_item IN ARRAY array_remove(ARRAY[v_frame, v_card], NULL) LOOP
          IF economy.add_item(r.user_id, v_item, 'earned') = 'granted' THEN
            v_added := v_added || v_item;
            PERFORM economy.note_event('item_granted', r.user_id,
              jsonb_build_object('kind', split_part(v_item, '.', 1), 'rarity', NULL, 'source', 'earned-season-peak-tier'));
          END IF;
        END LOOP;
        UPDATE public.season_rewards SET granted_items = v_added
         WHERE season_id = p_season AND season_start = v_row.starts_at AND user_id = r.user_id;
        PERFORM economy.note_event('season_reward_granted', r.user_id, jsonb_build_object('tier', r.peak_tier, 'season', p_season));
      END IF;
    END LOOP;
    SELECT count(*) INTO v_rewarded FROM public.season_rewards WHERE season_id = p_season AND season_start = v_row.starts_at;
    INSERT INTO public.season_closes (season_id, season_start, players_rewarded, reset_status)
    VALUES (p_season, v_row.starts_at, v_rewarded, 'waiting_for_ratings')
    ON CONFLICT DO NOTHING;
    PERFORM economy.note_event('season_ended', NULL, jsonb_build_object('season', p_season, 'players_rewarded', v_rewarded));
  END IF;

  v_reset := public.season_reset_ratings(p_season, v_row.starts_at, v_row.kind = 'test');
  RETURN jsonb_build_object(
    'season', p_season,
    'season_start', v_row.starts_at,
    'first_close', v_first,
    'rewarded_now', v_granted,
    'players_rewarded', (SELECT players_rewarded FROM public.season_closes WHERE season_id = p_season AND season_start = v_row.starts_at),
    'reset', v_reset);
END;
$$;
REVOKE ALL ON FUNCTION pass.season_close_run(text) FROM PUBLIC, anon, authenticated, service_role;
