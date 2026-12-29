-- A pass reward and its claim together (server reliability, 24 Dec 2026; docs/history/economy-and-accounts.md). The
-- server paid the reward with one call and recorded the claim with the next, so a failure between them left a reward
-- the player had and the pass still offered. This does both in one transaction, through the same helpers and under the
-- same key: any refusal raises, so nothing is paid without its claim and nothing is claimed without being paid. A
-- reward an earlier half-made claim already paid answers "duplicate" / "owned" / "already" and is only recorded.
-- Answers {status: claimed | duplicate | no_account, paid: what the helper said}.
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
  v_claim := public.pass_record_claim(p_user_id, p_season, p_epoch, p_track, p_level, p_reward);
  IF v_claim NOT IN ('claimed', 'duplicate') THEN
    RAISE EXCEPTION 'pass_claim_reward: claim: %', v_claim;
  END IF;
  RETURN jsonb_build_object('status', v_claim, 'paid', v_paid);
END;
$$;
REVOKE ALL ON FUNCTION public.pass_claim_reward(uuid, text, bigint, text, integer, jsonb, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pass_claim_reward(uuid, text, bigint, text, integer, jsonb, text, text) TO service_role;
