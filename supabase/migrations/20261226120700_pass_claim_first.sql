-- A pass claim is taken before it is paid, and Plus's premium track is per season (ranked and economy fixes, 26 Dec
-- 2026, E7 and E9; docs/audit-dec26/ranked-economy-fixes.md).
--
-- 1. pass_claim_reward paid first and recorded the claim after, so a late second tap on a reward Joe had since taken back
--    gave the item or title again. The claim is now recorded first, in the same transaction: a claim already there is
--    answered "duplicate" and pays nothing. A reward an old half-made claim had already paid still answers "claimed"
--    (its helper says "owned", "already" or "duplicate"). The premium track is asked for again under its row's lock:
--    "needs_premium" when it has been taken away.
-- 2. pass_grant_premium answers "removed" when Joe has taken this membership's track away during the season, so asking
--    for it again (which Plus now does whenever a season has none) doesn't undo that.
-- Answers {status: claimed | duplicate | no_account | needs_premium, paid: what the helper said}.
CREATE OR REPLACE FUNCTION public.pass_claim_reward(
  p_user_id uuid, p_season text, p_epoch bigint, p_track text, p_level integer, p_reward jsonb, p_reason text, p_key text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, economy
AS $$
DECLARE
  v_ref text := p_season || ':' || p_track || ':' || p_level;
  v_paid text;
  v_claim text;
BEGIN
  IF NOT economy.active_account(p_user_id) THEN
    RETURN jsonb_build_object('status', 'no_account', 'paid', NULL);
  END IF;
  -- Held to the end, so a premium track being taken away either stops this claim or waits for it.
  IF p_track = 'premium' THEN
    PERFORM 1 FROM public.pass_premium WHERE season_id = p_season AND user_id = p_user_id AND removed_at IS NULL FOR UPDATE;
    IF NOT FOUND THEN
      RETURN jsonb_build_object('status', 'needs_premium', 'paid', NULL);
    END IF;
  END IF;
  v_claim := public.pass_record_claim(p_user_id, p_season, p_epoch, p_track, p_level, p_reward);
  IF v_claim NOT IN ('claimed', 'duplicate') THEN
    RAISE EXCEPTION 'pass_claim_reward: claim: %', v_claim;
  END IF;
  IF v_claim = 'duplicate' THEN
    RETURN jsonb_build_object('status', 'duplicate', 'paid', NULL);
  END IF;
  CASE p_reward ->> 'kind'
    WHEN 'item' THEN
      v_paid := public.economy_grant_item(p_user_id, p_reward ->> 'item', 'pass');
    WHEN 'coins' THEN
      v_paid := public.economy_credit(p_user_id, (p_reward ->> 'coins')::integer, p_reason, 'pass', v_ref, p_key) ->> 'status';
    WHEN 'ticket' THEN
      v_paid := public.economy_grant_consumable(p_user_id, p_reward ->> 'ticket', 1, p_reason, 'pass', v_ref, p_key) ->> 'status';
    WHEN 'freeze' THEN
      v_paid := public.economy_grant_consumable(p_user_id, 'streak_freeze', 1, p_reason, 'pass', v_ref, p_key) ->> 'status';
    WHEN 'title' THEN
      v_paid := public.pass_unlock_title(p_user_id, p_reward ->> 'title', p_season);
    ELSE
      RAISE EXCEPTION 'pass_claim_reward: no such reward';
  END CASE;
  IF v_paid IS NULL OR v_paid NOT IN ('granted', 'owned', 'credited', 'duplicate', 'unlocked', 'already') THEN
    RAISE EXCEPTION 'pass_claim_reward: % level %: %', p_track, p_level, coalesce(v_paid, 'no answer');
  END IF;
  RETURN jsonb_build_object('status', v_claim, 'paid', v_paid);
END;
$$;
REVOKE ALL ON FUNCTION public.pass_claim_reward(uuid, text, bigint, text, integer, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pass_claim_reward(uuid, text, bigint, text, integer, jsonb, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.pass_grant_premium(p_user_id uuid, p_season text, p_source text, p_key text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, economy
AS $$
DECLARE
  v_row public.pass_premium%ROWTYPE;
BEGIN
  IF p_source NOT IN ('test', 'purchase', 'plus') OR coalesce(p_key, '') = '' THEN
    RETURN 'bad_source';
  END IF;
  IF NOT economy.active_account(p_user_id) THEN
    RETURN 'no_account';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.pass_seasons WHERE id = p_season) THEN
    RETURN 'unknown_season';
  END IF;
  IF p_source = 'test' AND NOT public.shop_is_tester(p_user_id) THEN
    RETURN 'not_tester';
  END IF;
  SELECT * INTO v_row FROM public.pass_premium WHERE season_id = p_season AND user_id = p_user_id FOR UPDATE;
  IF FOUND AND v_row.removed_at IS NULL THEN
    RETURN 'already';
  END IF;
  -- Taken away by Joe since the season (or the testers' round of it) began: the same membership can't put it back.
  IF FOUND AND p_source = 'plus' AND v_row.source = 'plus' AND v_row.grant_key = p_key
     AND v_row.removed_at >= (SELECT greatest(starts_at, reset_at) FROM public.pass_seasons WHERE id = p_season) THEN
    RETURN 'removed';
  END IF;
  IF v_row.season_id IS NOT NULL THEN
    UPDATE public.pass_premium
       SET source = p_source, grant_key = p_key, granted_at = now(), removed_at = NULL, removed_note = NULL
     WHERE season_id = p_season AND user_id = p_user_id;
  ELSE
    INSERT INTO public.pass_premium (season_id, user_id, source, grant_key) VALUES (p_season, p_user_id, p_source, p_key);
  END IF;
  RETURN 'granted';
END;
$$;
REVOKE ALL ON FUNCTION public.pass_grant_premium(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pass_grant_premium(uuid, text, text, text) TO service_role;
