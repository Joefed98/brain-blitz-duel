-- Stage 7, PR 2 (3 Dec 2026; docs/leaderboards.md "The Daily board, opened on you"): a Daily board opens on the
-- viewer once they're placed, with the players just above and below and the gap to the next place, and yesterday's
-- winner stays on the board for 24 hours after their board froze. Additive and idempotent: two new read functions over
-- the stored boards (public.daily_boards, public.daily_board_entries, refreshed every few minutes as before). No table,
-- column or row is added or changed, and public.daily_board_page (the top 100 and friends) is unchanged.
--
-- public.daily_board_around(viewer, kind, day, span, now) answers, with the board's own rules (the rows show only once
-- the viewer has finished that day's attempt or the day has closed; `me` and `meReason` exactly as daily_board_page):
--   rows     the viewer's row with up to `span` rows above and below it on the whole board (2 × span + 1 in all,
--            shifted at the top and the end so the window stays full); empty while the viewer has no counted row;
--   top      the board's first three rows (the small top 3 above the neighbourhood);
--   gap      { points, rank }: the points the viewer needs to pass the nearest place above (that place's score less
--            the viewer's, plus one: a level score with a faster time is passed by one point) and that place's rank;
--            null at 1st or with no row;
--   exists, day, kind, players, final, open, closesAt, refreshedAt, prevDay, nextDay   as daily_board_page.
--
-- public.daily_board_yesterday(viewer, kind, day, now): the winner of the same Daily's previous day, kept for 24 hours
-- after that board froze (final 30 minutes after its day closed, as leaderboards.refresh_daily_boards does), so from
-- about 00:30 to 00:30 UK time on the day after. Answers { day, frozenAt, winners: [row, …] } with every row ranked 1st
-- (a tie on score and time shares 1st; up to 3, in board order), or null outside the 24 hours, before the board is
-- final, or with no board or nobody on it. Rows go through leaderboards.row_json, so a hidden player is "Hidden player"
-- with no name or colour, never their name.
--
-- Cost: one range on daily_board_entries_order (room_id, position) for the window and the top three, one row read for
-- the viewer and one for the place above. Nothing is written. Both functions are callable by the service role only.

CREATE OR REPLACE FUNCTION public.daily_board_around(p_viewer uuid, p_kind text, p_day date, p_span integer DEFAULT 5,
                                                     p_now timestamptz DEFAULT now())
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b public.daily_boards%ROWTYPE;
  room public.async_rooms%ROWTYPE;
  mine public.async_attempts%ROWTYPE;
  mine_entry public.daily_board_entries%ROWTYPE;
  span integer := least(greatest(coalesce(p_span, 5), 1), 10);
  width integer;
  total integer;
  lo integer;
  is_account boolean;
  v_open boolean;
  rows_out jsonb := '[]'::jsonb;
  top_out jsonb := '[]'::jsonb;
  me jsonb;
  me_reason text;
  gap jsonb;
  prev_day date;
  next_day date;
BEGIN
  IF p_kind NOT IN ('daily_puzzle', 'daily_arcade') OR p_day IS NULL THEN
    RETURN jsonb_build_object('exists', false, 'reason', 'bad_board');
  END IF;
  width := 2 * span + 1;
  SELECT max(day) INTO prev_day FROM public.daily_boards WHERE kind = p_kind AND day < p_day;
  SELECT min(day) INTO next_day FROM public.daily_boards WHERE kind = p_kind AND day > p_day;
  SELECT * INTO b FROM public.daily_boards WHERE kind = p_kind AND day = p_day;
  IF b.room_id IS NULL THEN
    RETURN jsonb_build_object('exists', false, 'day', p_day, 'prevDay', prev_day, 'nextDay', next_day,
                              'rows', '[]'::jsonb, 'top', '[]'::jsonb, 'me', NULL, 'gap', NULL);
  END IF;
  SELECT * INTO room FROM public.async_rooms WHERE id = b.room_id;
  SELECT * INTO mine FROM public.async_attempts WHERE room_id = b.room_id AND user_id = p_viewer;
  SELECT * INTO mine_entry FROM public.daily_board_entries WHERE room_id = b.room_id AND player_id = p_viewer;
  is_account := EXISTS (SELECT 1 FROM public.profiles WHERE user_id = p_viewer);
  v_open := b.final OR p_now >= room.closes_at OR mine.finished_at IS NOT NULL;

  -- Your own row and, without one, why: daily_board_page's rule exactly.
  IF mine_entry.attempt_id IS NOT NULL THEN
    me := leaderboards.row_json(p_viewer, p_viewer, mine_entry.rank, mine_entry.total, true,
                                jsonb_build_object('timeMs', mine_entry.tie_ms));
  ELSE
    me_reason := CASE
      WHEN NOT is_account THEN 'guest'
      WHEN mine.id IS NULL THEN 'not_played'
      WHEN mine.finished_at IS NULL THEN 'not_finished'
      WHEN EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = p_viewer
                    AND p.created_at > mine.started_at - interval '24 hours') THEN 'new_account'
      WHEN NOT b.final AND b.refreshed_at < mine.finished_at THEN 'pending'
      ELSE 'not_counted' END;
  END IF;

  IF v_open THEN
    SELECT coalesce(jsonb_agg(leaderboards.row_json(p_viewer, e.player_id, e.rank, e.total, false,
                                jsonb_build_object('timeMs', e.tie_ms)) ORDER BY e.position), '[]'::jsonb)
      INTO top_out
      FROM (SELECT * FROM public.daily_board_entries WHERE room_id = b.room_id ORDER BY position LIMIT 3) e;

    IF mine_entry.attempt_id IS NOT NULL THEN
      SELECT count(*) INTO total FROM public.daily_board_entries WHERE room_id = b.room_id;
      lo := greatest(1, least(mine_entry.position - span, total - width + 1));
      SELECT coalesce(jsonb_agg(leaderboards.row_json(p_viewer, e.player_id, e.rank, e.total, false,
                                  jsonb_build_object('timeMs', e.tie_ms)) ORDER BY e.position), '[]'::jsonb)
        INTO rows_out
        FROM public.daily_board_entries e
       WHERE e.room_id = b.room_id AND e.position BETWEEN lo AND lo + width - 1;

      -- The nearest place above yours: the last row ranked ahead of you (a shared place isn't one to pass).
      SELECT jsonb_build_object('points', e.total - mine_entry.total + 1, 'rank', e.rank) INTO gap
        FROM public.daily_board_entries e
       WHERE e.room_id = b.room_id AND e.rank < mine_entry.rank
       ORDER BY e.position DESC LIMIT 1;
    END IF;
  END IF;

  RETURN jsonb_build_object('exists', true, 'day', b.day, 'kind', b.kind, 'players', b.players, 'final', b.final,
                            'open', v_open, 'closesAt', room.closes_at, 'refreshedAt', b.refreshed_at,
                            'rows', rows_out, 'top', top_out, 'me', me, 'meReason', me_reason, 'gap', gap,
                            'prevDay', prev_day, 'nextDay', next_day);
END
$$;

CREATE OR REPLACE FUNCTION public.daily_board_yesterday(p_viewer uuid, p_kind text, p_day date,
                                                        p_now timestamptz DEFAULT now())
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b public.daily_boards%ROWTYPE;
  closes timestamptz;
  frozen timestamptz;
  winners jsonb;
BEGIN
  IF p_kind NOT IN ('daily_puzzle', 'daily_arcade') OR p_day IS NULL THEN
    RETURN NULL;
  END IF;
  SELECT * INTO b FROM public.daily_boards WHERE kind = p_kind AND day = p_day - 1;
  IF b.room_id IS NULL OR NOT b.final THEN
    RETURN NULL;
  END IF;
  SELECT closes_at INTO closes FROM public.async_rooms WHERE id = b.room_id;
  frozen := closes + interval '30 minutes';
  IF p_now < frozen OR p_now >= frozen + interval '24 hours' THEN
    RETURN NULL;
  END IF;
  SELECT jsonb_agg(leaderboards.row_json(p_viewer, e.player_id, e.rank, e.total, false,
                     jsonb_build_object('timeMs', e.tie_ms)) ORDER BY e.position)
    INTO winners
    FROM (SELECT * FROM public.daily_board_entries
           WHERE room_id = b.room_id AND rank = 1 ORDER BY position LIMIT 3) e;
  IF winners IS NULL THEN
    RETURN NULL;
  END IF;
  RETURN jsonb_build_object('day', b.day, 'frozenAt', frozen, 'winners', winners);
END
$$;

REVOKE ALL ON FUNCTION public.daily_board_around(uuid, text, date, integer, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.daily_board_around(uuid, text, date, integer, timestamptz) TO service_role;
REVOKE ALL ON FUNCTION public.daily_board_yesterday(uuid, text, date, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.daily_board_yesterday(uuid, text, date, timestamptz) TO service_role;
