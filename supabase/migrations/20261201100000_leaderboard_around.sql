-- Stage 7, PR 1 (1 Dec 2026; docs/leaderboards.md "Opening on you"): a rating board opens on the viewer, with the
-- players just above and below and the gap to the next place. Additive and idempotent: one new read function over the
-- stored snapshot (public.leaderboard_rating_rows, refreshed every few minutes as before). No table, column or row is
-- added or changed, and public.leaderboard_page (the top of the board, pages of 50) is unchanged.
--
-- public.leaderboard_around(viewer, board, period, scope, span) answers:
--   rows   the viewer's row with up to `span` rows above and below it (2 × span + 1 rows in all, shifted down at the
--          top of the board and up at its end, so the window is always full when the board has enough rows); when the
--          viewer has no row on this board (a guest, still in placement, not rated, or friends with no rating), the
--          first 2 × span + 1 rows, with me = null;
--   top    the first three rows of the same scope (the small top 3 above the neighbourhood);
--   me     the viewer's own row (null as above);
--   gap    { points, rank }: the rating points the viewer needs to pass the nearest place above (that place's value
--          less the viewer's, plus one) and that place's rank; null at 1st or with no row;
--   total, refreshedAt, country, ready, reason   as public.leaderboard_page.
-- Scopes as public.leaderboard_page: global (global ranks, every row: the neighbourhood isn't cut at 500), country
-- (country ranks within the viewer's country) and friends (the viewer and their friends ranked among themselves).
-- Every row goes through leaderboards.row_json, so privacy is exactly the board's: a hidden player stays "Hidden
-- player" with rank and value unchanged, and only visible rows carry the player's id (for the server's card read; the
-- server removes it). The gap names a place, never a player.
--
-- Cost: the global window is one range on the (generation, board, period, position) index; country and friends number
-- only their own subset (leaderboards.scope_rows). Nothing is worked out beyond the snapshot, and nothing is written.
-- Both functions are callable by the service role only.

-- A scope's rows in board order (n) with the rank shown in that scope. Global answers only its window (positions lo..hi)
-- and the first three, straight off the position index; country and friends number their own subset.
CREATE OR REPLACE FUNCTION leaderboards.scope_rows(p_gen bigint, p_board text, p_period text, p_scope text,
                                                   p_viewer uuid, p_country text, p_lo integer, p_hi integer)
RETURNS TABLE (n integer, player_id uuid, value integer, shown_rank integer, global_rank integer, tier text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT r.position, r.player_id, r.value, r.global_rank, r.global_rank, r.tier
    FROM public.leaderboard_rating_rows r
   WHERE p_scope = 'global' AND r.generation = p_gen AND r.board = p_board AND r.period = p_period
     AND (r.position BETWEEN p_lo AND p_hi OR r.position <= 3)
  UNION ALL
  SELECT (row_number() OVER (ORDER BY r.country_rank, r.position))::integer, r.player_id, r.value, r.country_rank,
         r.global_rank, r.tier
    FROM public.leaderboard_rating_rows r
   WHERE p_scope = 'country' AND r.generation = p_gen AND r.board = p_board AND r.period = p_period
     AND r.country = p_country
  UNION ALL
  SELECT (row_number() OVER (ORDER BY r.value DESC, r.position))::integer, r.player_id, r.value,
         (rank() OVER (ORDER BY r.value DESC))::integer, r.global_rank, r.tier
    FROM public.leaderboard_rating_rows r
   WHERE p_scope = 'friends' AND r.generation = p_gen AND r.board = p_board AND r.period = p_period
     AND (r.player_id = p_viewer OR leaderboards.friends(p_viewer, r.player_id))
$$;

CREATE OR REPLACE FUNCTION public.leaderboard_around(p_viewer uuid, p_board text, p_period text, p_scope text,
                                                     p_span integer DEFAULT 5)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  gen bigint;
  made timestamptz;
  v_country text;
  span integer := least(greatest(coalesce(p_span, 5), 1), 10);
  width integer;
  my_n integer;
  my_value integer;
  total integer;
  lo integer;
  rows_out jsonb;
  top_out jsonb;
  me jsonb;
  gap jsonb;
BEGIN
  IF p_board NOT IN ('joulz', 'puzzles', 'arcade', 'word', 'number', 'speed', 'attention', 'pattern', 'logic',
                     'retro', 'sports', 'cards', 'action', 'strategy')
     OR p_period NOT IN ('season', 'peak') OR p_scope NOT IN ('global', 'country', 'friends') THEN
    RETURN jsonb_build_object('ready', false, 'reason', 'bad_board');
  END IF;
  width := 2 * span + 1;
  SELECT id, made_at INTO gen, made FROM public.leaderboard_generations WHERE complete ORDER BY id DESC LIMIT 1;
  IF gen IS NULL THEN
    RETURN jsonb_build_object('ready', false, 'reason', 'not_ready', 'rows', '[]'::jsonb, 'top', '[]'::jsonb,
                              'me', NULL, 'gap', NULL, 'total', 0);
  END IF;
  SELECT country INTO v_country FROM public.profiles WHERE user_id = p_viewer;
  IF p_scope = 'country' AND v_country IS NULL THEN
    RETURN jsonb_build_object('ready', true, 'reason', 'no_country', 'rows', '[]'::jsonb, 'top', '[]'::jsonb,
                              'me', NULL, 'gap', NULL, 'total', 0, 'refreshedAt', made);
  END IF;

  -- Where the viewer stands in this scope (n is the row's place in board order) and how many rows it has.
  IF p_scope = 'global' THEN
    SELECT r.position, r.value INTO my_n, my_value FROM public.leaderboard_rating_rows r
     WHERE r.generation = gen AND r.board = p_board AND r.period = p_period AND r.player_id = p_viewer;
    SELECT count(*) INTO total FROM public.leaderboard_rating_rows r
     WHERE r.generation = gen AND r.board = p_board AND r.period = p_period;
  ELSE
    SELECT s.n, s.value INTO my_n, my_value
      FROM leaderboards.scope_rows(gen, p_board, p_period, p_scope, p_viewer, v_country, 0, 0) s
     WHERE s.player_id = p_viewer;
    SELECT count(*) INTO total FROM leaderboards.scope_rows(gen, p_board, p_period, p_scope, p_viewer, v_country, 0, 0);
  END IF;
  lo := CASE WHEN my_n IS NULL THEN 1 ELSE greatest(1, least(my_n - span, total - width + 1)) END;

  WITH s AS (
    SELECT * FROM leaderboards.scope_rows(gen, p_board, p_period, p_scope, p_viewer, v_country, lo, lo + width - 1)
  ), j AS (
    SELECT s.n, s.player_id,
           leaderboards.row_json(p_viewer, s.player_id, s.shown_rank, s.value, p_scope = 'friends',
             CASE WHEN s.tier = 'top500' THEN jsonb_build_object('top500', s.global_rank) END) AS row
      FROM s
     WHERE s.n BETWEEN lo AND lo + width - 1 OR s.n <= 3
  )
  SELECT coalesce((SELECT jsonb_agg(j.row ORDER BY j.n) FROM j WHERE j.n BETWEEN lo AND lo + width - 1), '[]'::jsonb),
         coalesce((SELECT jsonb_agg(j.row ORDER BY j.n) FROM j WHERE j.n <= 3), '[]'::jsonb),
         (SELECT j.row FROM j WHERE j.n = my_n)
    INTO rows_out, top_out, me;

  -- The nearest place above: the lowest value above the viewer's, in this scope. Global reads it from the board itself
  -- (the window may not reach it when the viewer shares a long run of level ratings).
  IF my_n IS NOT NULL THEN
    IF p_scope = 'global' THEN
      SELECT jsonb_build_object('points', r.value - my_value + 1, 'rank', r.global_rank) INTO gap
        FROM public.leaderboard_rating_rows r
       WHERE r.generation = gen AND r.board = p_board AND r.period = p_period AND r.value > my_value
       ORDER BY r.position DESC LIMIT 1;
    ELSE
      SELECT jsonb_build_object('points', s.value - my_value + 1, 'rank', s.shown_rank) INTO gap
        FROM leaderboards.scope_rows(gen, p_board, p_period, p_scope, p_viewer, v_country, 0, 0) s
       WHERE s.value > my_value ORDER BY s.n DESC LIMIT 1;
    END IF;
  END IF;

  RETURN jsonb_build_object('ready', true, 'rows', rows_out, 'top', top_out, 'me', me, 'gap', gap,
                            'total', coalesce(total, 0), 'refreshedAt', made, 'country', v_country);
END
$$;

REVOKE ALL ON FUNCTION leaderboards.scope_rows(bigint, text, text, text, uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION leaderboards.scope_rows(bigint, text, text, text, uuid, text, integer, integer) TO service_role;
REVOKE ALL ON FUNCTION public.leaderboard_around(uuid, text, text, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.leaderboard_around(uuid, text, text, text, integer) TO service_role;
