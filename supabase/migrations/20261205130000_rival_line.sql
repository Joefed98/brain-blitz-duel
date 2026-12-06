-- Stage 10 PR 10.7 (5 Dec 2026): Home's rival line. Read-only and additive: two functions for the server alone; no table,
-- column or row is added or changed. Joe's rule (5 Dec 2026): the line names only someone the leaderboards already show
-- the viewer, through the boards' own reads (public.daily_board_page, public.leaderboard_around and their privacy in
-- leaderboards.row_json), and never a blocked player, a guest, an account waiting for deletion, an adult who opted out or
-- an under-18 who isn't the viewer's friend. These two fill the gaps the boards leave:
--
--   public.rival_blocked(viewer, players)   the players (of those given) with a block either way with the viewer: the
--                                           boards don't apply blocks, so the line skips them;
--   public.daily_friend_nudge(viewer, kind, day)
--                                           before the viewer has played a Daily, the friend placed highest on that
--                                           day's board (counted runs only, an account not waiting for deletion, no
--                                           block either way): one row, the player's id, username and finished total,
--                                           or none. Joe's one exception to the Daily's rule (5 Dec 2026): a friend's
--                                           own total, and only once they have finished today (a board entry is a
--                                           finished, counted run). Never a place, answers, extras or the board:
--                                           strangers' scores and the board stay closed until you've played.
--
-- Both are callable by the service role only.

CREATE OR REPLACE FUNCTION public.rival_blocked(p_viewer uuid, p_players uuid[])
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(array_agg(DISTINCT x), '{}'::uuid[])
    FROM unnest(coalesce(p_players, '{}'::uuid[])) AS x
   WHERE p_viewer IS NOT NULL AND x IS NOT NULL AND friends.blocked_either(p_viewer, x);
$$;

CREATE OR REPLACE FUNCTION public.daily_friend_nudge(p_viewer uuid, p_kind text, p_day date)
RETURNS TABLE (player_id uuid, username text, total integer)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT e.player_id, p.username, e.total
    FROM public.daily_boards b
    JOIN public.daily_board_entries e ON e.room_id = b.room_id
    JOIN public.profiles p ON p.user_id = e.player_id
   WHERE p_kind IN ('daily_puzzle', 'daily_arcade') AND b.kind = p_kind AND b.day = p_day
     AND e.player_id IS DISTINCT FROM p_viewer
     AND p.deletion_requested_at IS NULL
     AND leaderboards.friends(p_viewer, e.player_id)
     AND NOT friends.blocked_either(p_viewer, e.player_id)
   ORDER BY e.position
   LIMIT 1;
$$;

DO $grants$
DECLARE
  f text;
BEGIN
  FOREACH f IN ARRAY ARRAY['public.rival_blocked(uuid, uuid[])', 'public.daily_friend_nudge(uuid, text, date)'] LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f);
  END LOOP;
END
$grants$;
