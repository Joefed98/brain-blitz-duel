-- What an Arena duel earns is stored with its result (ranked and economy fixes, 26 Dec 2026; docs/audit-dec26/
-- ranked-economy-fixes.md T6, T5). The duel was settled first, and its Joules and the Arena Ace badge were given only by
-- the one call that settled it: a server that stopped in between lost them for good, with nothing to say so.
--
--   * owed_rewards takes a third kind, 'badge' (what: {slug, detail}), paid like the others under its own key.
--   * tournament_arena_settle_owed: tournament_arena_settle exactly, with p_owed, the rewards this duel earns, written
--     to owed_rewards in the same transaction ([{side: a|b, kind, key, what, min_game_streak?}]; one with
--     min_game_streak only when that player's best run of games now reaches it). The server pays them straight after;
--     whatever it doesn't reach is paid by the hourly job or the player's next look at their pass.
--   * each game's winner is the server's own when p_games carries one ('winner': a | b | draw), so the run of games
--     behind Arena Ace follows the same rule as the duel (a race's or a survival game's placing). Without it, the
--     higher score and then the faster time, as before.
--   * p_pair_limit (T4; Joe, 26 Dec 2026): only the first so many duels between the same two players in an Arena count.
--     A later one is settled with its scores and winner and counted = false: no points, win, streak or reward for either.
--   * rewards_waiting: counts only, for the daily ops watch, so a reward stuck for a day is seen.
--
-- tournament_arena_settle itself is kept as it was. No stored duel, streak, badge or ledger line is changed.

ALTER TABLE public.tournament_arena_duels ADD COLUMN IF NOT EXISTS counted boolean NOT NULL DEFAULT true;

DO $kinds$
DECLARE
  v_name text;
BEGIN
  SELECT c.conname INTO v_name FROM pg_constraint c
   WHERE c.conrelid = 'public.owed_rewards'::regclass AND c.contype = 'c' AND pg_get_constraintdef(c.oid) LIKE '%season_match%';
  IF v_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.owed_rewards DROP CONSTRAINT %I', v_name);
  END IF;
  ALTER TABLE public.owed_rewards ADD CONSTRAINT owed_rewards_kind_check
    CHECK (kind IN ('joules', 'season_match', 'season_tier', 'badge'));
END
$kinds$;

CREATE OR REPLACE FUNCTION public.tournament_arena_settle_owed(
  p_duel uuid, p_winner text, p_a_score integer, p_b_score integer, p_games jsonb, p_owed jsonb, p_pair_limit integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_duel public.tournament_arena_duels%ROWTYPE;
  v_a public.tournament_arena_players%ROWTYPE;
  v_b public.tournament_arena_players%ROWTYPE;
  v_ap integer := 0;
  v_bp integer := 0;
  v_g jsonb;
  v_side text;
  v_ags integer;
  v_abest integer;
  v_bgs integer;
  v_bbest integer;
  v_o jsonb;
BEGIN
  IF p_winner NOT IN ('a', 'b', 'draw') THEN
    RAISE EXCEPTION 'tournament_arena_settle_owed: bad winner %', p_winner;
  END IF;
  SELECT * INTO v_duel FROM public.tournament_arena_duels WHERE id = p_duel FOR UPDATE;
  IF NOT FOUND OR v_duel.status <> 'playing' THEN
    RETURN jsonb_build_object('status', 'already', 'a_points', coalesce(v_duel.a_points, 0), 'b_points', coalesce(v_duel.b_points, 0));
  END IF;
  INSERT INTO public.tournament_arena_players (event_id, user_id) VALUES (v_duel.event_id, v_duel.a_user), (v_duel.event_id, v_duel.b_user)
  ON CONFLICT DO NOTHING;
  -- Both rows locked in a fixed order (by user id), so two settles of different duels never deadlock.
  PERFORM 1 FROM public.tournament_arena_players
   WHERE event_id = v_duel.event_id AND user_id IN (v_duel.a_user, v_duel.b_user) ORDER BY user_id FOR UPDATE;
  -- Looked at with both players' rows held, so two duels settled at once can't both be the last that counts.
  IF p_pair_limit <= (SELECT count(*) FROM public.tournament_arena_duels d
                       WHERE d.event_id = v_duel.event_id AND d.status = 'settled'
                         AND ((d.a_user = v_duel.a_user AND d.b_user = v_duel.b_user)
                           OR (d.a_user = v_duel.b_user AND d.b_user = v_duel.a_user))) THEN
    UPDATE public.tournament_arena_duels SET
      status = 'settled', winner = p_winner, a_points = 0, b_points = 0, counted = false,
      a_score = greatest(p_a_score, 0), b_score = greatest(p_b_score, 0), games = p_games, settled_at = now()
    WHERE id = p_duel;
    RETURN jsonb_build_object('status', 'settled', 'a_points', 0, 'b_points', 0, 'counted', false);
  END IF;
  SELECT * INTO v_a FROM public.tournament_arena_players WHERE event_id = v_duel.event_id AND user_id = v_duel.a_user;
  SELECT * INTO v_b FROM public.tournament_arena_players WHERE event_id = v_duel.event_id AND user_id = v_duel.b_user;
  v_ags := v_a.game_streak;
  v_abest := v_a.best_game_streak;
  v_bgs := v_b.game_streak;
  v_bbest := v_b.best_game_streak;
  FOR v_g IN SELECT value FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_games) = 'array' THEN p_games ELSE '[]'::jsonb END) LOOP
    v_side := CASE
      WHEN v_g ->> 'winner' IN ('a', 'b', 'draw') THEN v_g ->> 'winner'
      WHEN (v_g ->> 'a')::numeric > (v_g ->> 'b')::numeric THEN 'a'
      WHEN (v_g ->> 'a')::numeric < (v_g ->> 'b')::numeric THEN 'b'
      WHEN (v_g ->> 'aTimeMs')::numeric < (v_g ->> 'bTimeMs')::numeric THEN 'a'
      WHEN (v_g ->> 'aTimeMs')::numeric > (v_g ->> 'bTimeMs')::numeric THEN 'b'
      ELSE 'draw' END;
    IF v_side = 'a' THEN v_ags := v_ags + 1; v_abest := greatest(v_abest, v_ags); ELSE v_ags := 0; END IF;
    IF v_side = 'b' THEN v_bgs := v_bgs + 1; v_bbest := greatest(v_bbest, v_bgs); ELSE v_bgs := 0; END IF;
  END LOOP;
  IF p_winner = 'a' THEN
    v_ap := CASE WHEN v_a.streak >= 2 THEN 4 ELSE 2 END;
  ELSIF p_winner = 'b' THEN
    v_bp := CASE WHEN v_b.streak >= 2 THEN 4 ELSE 2 END;
  END IF;
  UPDATE public.tournament_arena_players SET
    points = points + v_ap,
    wins = wins + CASE WHEN p_winner = 'a' THEN 1 ELSE 0 END,
    losses = losses + CASE WHEN p_winner = 'b' THEN 1 ELSE 0 END,
    draws = draws + CASE WHEN p_winner = 'draw' THEN 1 ELSE 0 END,
    streak = CASE WHEN p_winner = 'a' THEN streak + 1 ELSE 0 END,
    best_streak = greatest(best_streak, CASE WHEN p_winner = 'a' THEN streak + 1 ELSE 0 END),
    played = played + 1,
    score_total = score_total + greatest(p_a_score, 0),
    last_win_at = CASE WHEN p_winner = 'a' THEN now() ELSE last_win_at END,
    game_streak = v_ags,
    best_game_streak = v_abest
  WHERE event_id = v_duel.event_id AND user_id = v_duel.a_user;
  UPDATE public.tournament_arena_players SET
    points = points + v_bp,
    wins = wins + CASE WHEN p_winner = 'b' THEN 1 ELSE 0 END,
    losses = losses + CASE WHEN p_winner = 'a' THEN 1 ELSE 0 END,
    draws = draws + CASE WHEN p_winner = 'draw' THEN 1 ELSE 0 END,
    streak = CASE WHEN p_winner = 'b' THEN streak + 1 ELSE 0 END,
    best_streak = greatest(best_streak, CASE WHEN p_winner = 'b' THEN streak + 1 ELSE 0 END),
    played = played + 1,
    score_total = score_total + greatest(p_b_score, 0),
    last_win_at = CASE WHEN p_winner = 'b' THEN now() ELSE last_win_at END,
    game_streak = v_bgs,
    best_game_streak = v_bbest
  WHERE event_id = v_duel.event_id AND user_id = v_duel.b_user;
  UPDATE public.tournament_arena_duels SET
    status = 'settled', winner = p_winner, a_points = v_ap, b_points = v_bp,
    a_score = greatest(p_a_score, 0), b_score = greatest(p_b_score, 0), games = p_games, settled_at = now()
  WHERE id = p_duel;
  FOR v_o IN SELECT value FROM jsonb_array_elements(CASE WHEN jsonb_typeof(p_owed) = 'array' THEN p_owed ELSE '[]'::jsonb END) LOOP
    IF coalesce((v_o ->> 'min_game_streak')::integer, 0) <= (CASE v_o ->> 'side' WHEN 'a' THEN v_abest WHEN 'b' THEN v_bbest END) THEN
      INSERT INTO public.owed_rewards (user_id, key, kind, what)
      SELECT p.user_id, v_o ->> 'key', v_o ->> 'kind', v_o -> 'what'
        FROM public.profiles p WHERE p.user_id = CASE v_o ->> 'side' WHEN 'a' THEN v_duel.a_user ELSE v_duel.b_user END
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
  RETURN jsonb_build_object(
    'status', 'settled', 'a_points', v_ap, 'b_points', v_bp,
    'a_streak', CASE WHEN p_winner = 'a' THEN v_a.streak + 1 ELSE 0 END,
    'b_streak', CASE WHEN p_winner = 'b' THEN v_b.streak + 1 ELSE 0 END,
    'a_best_game_streak', v_abest, 'b_best_game_streak', v_bbest);
END;
$$;
REVOKE ALL ON FUNCTION public.tournament_arena_settle_owed(uuid, text, integer, integer, jsonb, jsonb, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_arena_settle_owed(uuid, text, integer, integer, jsonb, jsonb, integer) TO service_role;

-- Rewards and finished tournaments still unpaid after p_older: how many, and since when. Never a player or an event id.
CREATE OR REPLACE FUNCTION public.rewards_waiting(p_older interval)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'rewards', (SELECT count(*) FROM public.owed_rewards WHERE created_at < now() - p_older),
    'rewards_oldest', (SELECT min(created_at) FROM public.owed_rewards WHERE created_at < now() - p_older),
    'events', (SELECT count(*) FROM public.tournament_events
                WHERE pay_tracked AND paid_at IS NULL AND finished_at < now() - p_older),
    'events_oldest', (SELECT min(finished_at) FROM public.tournament_events
                WHERE pay_tracked AND paid_at IS NULL AND finished_at < now() - p_older));
$$;
REVOKE ALL ON FUNCTION public.rewards_waiting(interval) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rewards_waiting(interval) TO service_role;
