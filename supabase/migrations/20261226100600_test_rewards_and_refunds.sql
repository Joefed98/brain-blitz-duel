-- Taking test rewards back, and refunds (ranked and economy fixes, 26 Dec 2026, E8; docs/audit-dec26/
-- ranked-economy-fixes.md). Joe's clean-up functions took each test line back out of whatever the account held: a
-- tester who had spent the coins kept an open line, and running the clean-up again took coins they had earned since.
-- And economy_refund paid back any negative line, a clawback or Joe's own adjustment included.
--
-- Now coins (and tickets and freezes) are spent in the order they arrived, worked out from the ledger itself, so what
-- is left of each test line is known; that much is taken, never more, and each line is closed for good whatever was
-- left of it, nothing included. No ledger line, balance or inventory row already stored is changed.

/* ------------------------------------------------------------------ what is left of each credit */

-- Each credit of an account's coins (p_kind null) or of one consumable, with how much of it is still unspent: the
-- oldest is spent first, a refund gives back to what its spend used, and a test line's removal comes out of that line.
-- The amounts add up to the balance. Call it holding the balance's row.
CREATE OR REPLACE FUNCTION economy.lots_left(p_user_id uuid, p_kind text)
RETURNS TABLE (line_id bigint, amount_left integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, economy
AS $$
DECLARE
  r record;
  v_ids bigint[] := '{}';
  v_left integer[] := '{}';
  v_first integer := 1;
  v_need integer;
  v_take integer;
  v_part jsonb;
  v_parts jsonb;
  -- A spend line's id: the credits it used, as [place in v_ids, amount].
  v_used jsonb := '{}';
  v_spend text;
  i integer;
BEGIN
  FOR r IN SELECT l.id, l.amount, l.reason, l.ref_id, l.idempotency_key AS k FROM public.coin_ledger l
            WHERE p_kind IS NULL AND l.user_id = p_user_id
           UNION ALL
           SELECT l.id, l.amount, l.reason, l.ref_id, l.idempotency_key FROM public.consumable_ledger l
            WHERE l.kind = p_kind AND l.user_id = p_user_id
            ORDER BY 1 LOOP
    v_need := abs(r.amount);
    IF r.amount > 0 THEN
      v_spend := CASE WHEN r.reason = 'refund' THEN substring(r.k FROM '^refund:(?:consumable:)?([0-9]+)$') END;
      IF v_spend IS NOT NULL AND v_used ? v_spend THEN
        FOR v_part IN SELECT * FROM jsonb_array_elements(v_used -> v_spend) LOOP
          i := (v_part ->> 0)::integer;
          v_take := least(v_need, (v_part ->> 1)::integer);
          v_left[i] := v_left[i] + v_take;
          v_need := v_need - v_take;
          v_first := least(v_first, i);
        END LOOP;
        v_used := v_used - v_spend;
      END IF;
      IF v_need > 0 THEN
        v_ids := v_ids || r.id;
        v_left := v_left || v_need;
      END IF;
    ELSE
      v_parts := '[]';
      IF r.reason IN ('test_purchase_removed', 'test_pass_reward_removed', 'plus_test_removed') AND r.ref_id ~ '^[0-9]+$' THEN
        i := array_position(v_ids, r.ref_id::bigint);
        IF i IS NOT NULL THEN
          v_take := least(v_need, v_left[i]);
          v_left[i] := v_left[i] - v_take;
          v_need := v_need - v_take;
        END IF;
      END IF;
      i := v_first;
      WHILE v_need > 0 AND i <= coalesce(array_length(v_ids, 1), 0) LOOP
        v_take := least(v_need, v_left[i]);
        IF v_take > 0 THEN
          v_left[i] := v_left[i] - v_take;
          v_need := v_need - v_take;
          v_parts := v_parts || jsonb_build_array(jsonb_build_array(i, v_take));
        END IF;
        i := i + 1;
      END LOOP;
      WHILE v_first <= coalesce(array_length(v_ids, 1), 0) AND v_left[v_first] = 0 LOOP
        v_first := v_first + 1;
      END LOOP;
      v_used := v_used || jsonb_build_object(r.id::text, v_parts);
    END IF;
  END LOOP;
  RETURN QUERY SELECT * FROM unnest(v_ids, v_left);
END;
$$;
REVOKE ALL ON FUNCTION economy.lots_left(uuid, text) FROM PUBLIC, anon, authenticated, service_role;

/* ------------------------------------------------------------------ test lines, closed once */

-- A test line taken back, and how much of it was: one row for good, so nothing earned later is ever taken for it.
CREATE TABLE IF NOT EXISTS economy.test_lines_closed (
  ledger text NOT NULL CHECK (ledger IN ('coins', 'consumables')),
  line_id bigint NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  taken integer NOT NULL CHECK (taken >= 0),
  already_spent integer NOT NULL CHECK (already_spent >= 0),
  closed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (ledger, line_id)
);
CREATE INDEX IF NOT EXISTS test_lines_closed_user ON economy.test_lines_closed (user_id);
ALTER TABLE economy.test_lines_closed ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON economy.test_lines_closed FROM PUBLIC, anon, authenticated, service_role;

-- Takes back what is left of every open test line of one reason, for one account or (p_only null) all, and closes them.
-- p_key: the removal line's key before the test line's id. Answers the lines and amounts taken, and what was spent.
CREATE OR REPLACE FUNCTION economy.take_back_test(p_only uuid, p_reason text, p_removed text, p_key text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, economy
AS $$
DECLARE
  a record;
  r record;
  v jsonb;
  v_lines integer[] := '{0,0}';
  v_taken integer[] := '{0,0}';
  v_short integer[] := '{0,0}';
  n integer;
BEGIN
  FOR a IN SELECT DISTINCT l.user_id, NULL::text AS kind FROM public.coin_ledger l
            WHERE l.reason = p_reason AND l.amount > 0 AND (p_only IS NULL OR l.user_id = p_only)
           UNION ALL
           SELECT DISTINCT l.user_id, l.kind FROM public.consumable_ledger l
            WHERE l.reason = p_reason AND l.amount > 0 AND (p_only IS NULL OR l.user_id = p_only)
            ORDER BY 1, 2 NULLS FIRST LOOP
    -- The balance first, as every change to it does, so nothing is spent while what is left is worked out.
    IF a.kind IS NULL THEN
      n := 1;
      PERFORM 1 FROM public.coin_wallets WHERE user_id = a.user_id FOR UPDATE;
    ELSE
      n := 2;
      PERFORM 1 FROM public.consumable_balances WHERE user_id = a.user_id AND kind = a.kind FOR UPDATE;
    END IF;
    FOR r IN SELECT l.id, l.amount, least(l.amount, coalesce(t.amount_left, 0)) AS take
               FROM (SELECT c.id, c.amount, c.user_id, c.reason, c.idempotency_key FROM public.coin_ledger c
                      WHERE a.kind IS NULL AND c.user_id = a.user_id
                     UNION ALL
                     SELECT c.id, c.amount, c.user_id, c.reason, c.idempotency_key FROM public.consumable_ledger c
                      WHERE c.kind = a.kind AND c.user_id = a.user_id) l
               LEFT JOIN economy.lots_left(a.user_id, a.kind) t ON t.line_id = l.id
              WHERE l.reason = p_reason AND l.amount > 0
                AND NOT EXISTS (SELECT 1 FROM economy.test_lines_closed c
                                 WHERE c.line_id = l.id AND c.ledger = CASE WHEN a.kind IS NULL THEN 'coins' ELSE 'consumables' END)
                AND NOT EXISTS (SELECT 1 FROM public.coin_ledger x
                                 WHERE a.kind IS NULL AND x.user_id = a.user_id AND x.idempotency_key = p_key || l.id)
                AND NOT EXISTS (SELECT 1 FROM public.consumable_ledger x
                                 WHERE a.kind IS NOT NULL AND x.user_id = a.user_id AND x.idempotency_key = p_key || l.id)
              ORDER BY l.id LOOP
      IF r.take > 0 THEN
        IF a.kind IS NULL THEN
          v := economy.post_coins(a.user_id, -r.take, p_removed, 'ledger', r.id::text, p_key || r.id);
          PERFORM economy.note_event('coins_spent', a.user_id, jsonb_build_object('reason', p_removed, 'amount', r.take));
        ELSE
          v := economy.post_consumable(a.user_id, a.kind, -r.take, p_removed, 'ledger', r.id::text, p_key || r.id);
        END IF;
        IF v ->> 'status' <> 'ok' THEN
          RAISE EXCEPTION 'take_back_test: line %: %', r.id, v ->> 'status';
        END IF;
        v_lines[n] := v_lines[n] + 1;
        v_taken[n] := v_taken[n] + r.take;
      END IF;
      v_short[n] := v_short[n] + r.amount - r.take;
      INSERT INTO economy.test_lines_closed (ledger, line_id, user_id, taken, already_spent)
      VALUES (CASE WHEN a.kind IS NULL THEN 'coins' ELSE 'consumables' END, r.id, a.user_id, r.take, r.amount - r.take);
    END LOOP;
  END LOOP;
  RETURN jsonb_build_object('coin_lines', v_lines[1], 'coins', v_taken[1], 'coins_short', v_short[1],
                            'consumable_lines', v_lines[2], 'consumables', v_taken[2], 'consumables_short', v_short[2]);
END;
$$;
REVOKE ALL ON FUNCTION economy.take_back_test(uuid, text, text, text) FROM PUBLIC, anon, authenticated, service_role;

/* ------------------------------------------------------------------ Joe's functions, on it */

-- As before (20261113100200_pass_titles_test_rewards.sql), with the coins and consumables taken by take_back_test.
CREATE OR REPLACE FUNCTION pass.remove_test_season_rewards(p_note text, p_player text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pass, economy
AS $$
DECLARE
  v_user uuid := CASE WHEN p_player IS NULL THEN NULL ELSE economy.account(p_player) END;
  r record;
  v jsonb;
  v_items integer := 0;
  v_titles integer := 0;
  v_premium integer := 0;
  v_n integer;
BEGIN
  PERFORM pass.log('remove_test_season_rewards', 'test', v_user, NULL, p_note);

  v := economy.take_back_test(v_user, 'test_pass_reward', 'test_pass_reward_removed', 'test_pass_reward_removed:');

  FOR r IN SELECT DISTINCT c.user_id, c.reward ->> 'item' AS item
             FROM public.pass_claims c
            WHERE c.season_id = 'test' AND c.reward ->> 'kind' = 'item' AND (v_user IS NULL OR c.user_id = v_user)
              AND NOT EXISTS (SELECT 1 FROM public.pass_claims o WHERE o.user_id = c.user_id AND o.season_id <> 'test'
                                AND o.reward ->> 'item' = c.reward ->> 'item') LOOP
    DELETE FROM public.inventory_items WHERE user_id = r.user_id AND item_id = r.item AND how = 'pass';
    GET DIAGNOSTICS v_n = ROW_COUNT;
    v_items := v_items + v_n;
  END LOOP;

  FOR r IN SELECT t.user_id, t.title_id FROM public.pass_title_unlocks t
            WHERE t.season_id = 'test' AND (v_user IS NULL OR t.user_id = v_user)
              AND NOT EXISTS (SELECT 1 FROM public.pass_claims o WHERE o.user_id = t.user_id AND o.season_id <> 'test'
                                AND o.reward ->> 'title' = t.title_id) LOOP
    DELETE FROM public.card_titles WHERE user_id = r.user_id AND title = r.title_id;
    DELETE FROM public.pass_title_unlocks WHERE user_id = r.user_id AND title_id = r.title_id;
    v_titles := v_titles + 1;
  END LOOP;

  UPDATE public.pass_premium SET removed_at = now(), removed_note = p_note
   WHERE season_id = 'test' AND removed_at IS NULL AND (v_user IS NULL OR user_id = v_user);
  GET DIAGNOSTICS v_premium = ROW_COUNT;

  RETURN jsonb_build_object('coins', v -> 'coins', 'coins_already_spent', v -> 'coins_short',
                            'consumables', v -> 'consumables', 'consumables_already_used', v -> 'consumables_short', 'items', v_items, 'titles', v_titles,
                            'premium_tracks', v_premium);
END;
$$;
REVOKE ALL ON FUNCTION pass.remove_test_season_rewards(text, text) FROM PUBLIC, anon, authenticated, service_role;

-- As before (20261113200000_joulz_plus.sql), likewise; the answer also says how much had been spent.
CREATE OR REPLACE FUNCTION plus.remove_test_rewards(p_note text, p_player text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, plus, economy
AS $$
DECLARE
  v_only uuid := CASE WHEN p_player IS NULL THEN NULL ELSE economy.account(p_player) END;
  v_log bigint;
  v jsonb;
BEGIN
  v_log := plus.log('remove_test_rewards', v_only, NULL, p_note);
  v := economy.take_back_test(v_only, 'plus_test_monthly', 'plus_test_removed', 'plus_test_removed:');
  v := jsonb_build_object('coin_lines', v -> 'coin_lines', 'coins', v -> 'coins', 'coins_already_spent', v -> 'coins_short',
                          'freeze_lines', v -> 'consumable_lines', 'freezes', v -> 'consumables',
                          'freezes_already_used', v -> 'consumables_short');
  UPDATE plus.admin_log SET detail = v WHERE id = v_log;
  RETURN v;
END;
$$;
REVOKE ALL ON FUNCTION plus.remove_test_rewards(text, text) FROM PUBLIC, anon, authenticated, service_role;

-- As before (20261112120000_shop.sql), a line closed with nothing left counting as removed.
CREATE OR REPLACE FUNCTION shop.test_purchases(p_player text DEFAULT NULL)
RETURNS TABLE (line_id bigint, username text, pack text, coins integer, at timestamptz, removed boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, shop, economy
AS $$
  SELECT l.id, p.username, l.ref_id, l.amount, l.created_at,
         EXISTS (SELECT 1 FROM public.coin_ledger r WHERE r.user_id = l.user_id
                   AND r.idempotency_key = 'test_purchase_removed:' || l.id)
         OR EXISTS (SELECT 1 FROM economy.test_lines_closed c WHERE c.ledger = 'coins' AND c.line_id = l.id)
    FROM public.coin_ledger l JOIN public.profiles p ON p.user_id = l.user_id
   WHERE l.reason = 'test_purchase'
     AND (p_player IS NULL OR l.user_id = economy.account(p_player))
   ORDER BY l.id DESC;
$$;
REVOKE ALL ON FUNCTION shop.test_purchases(text) FROM PUBLIC, anon, authenticated, service_role;

-- As before: refuses when some of it is spent unless told to take what is left; that is now what is left of this
-- purchase, not of the balance, and a purchase with nothing left is closed too.
CREATE OR REPLACE FUNCTION shop.remove_test_purchase(p_line_id bigint, p_note text, p_take_what_is_left boolean DEFAULT false)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, shop, economy
AS $$
DECLARE
  v_line public.coin_ledger%ROWTYPE;
  v_balance integer;
  v_take integer;
  v_log bigint;
  v jsonb;
BEGIN
  SELECT * INTO v_line FROM public.coin_ledger WHERE id = p_line_id;
  IF NOT FOUND OR v_line.reason <> 'test_purchase' OR v_line.amount <= 0 THEN
    RAISE EXCEPTION 'shop.remove_test_purchase: line % is not a test purchase', p_line_id;
  END IF;
  SELECT balance INTO v_balance FROM public.coin_wallets WHERE user_id = v_line.user_id FOR UPDATE;
  IF EXISTS (SELECT 1 FROM public.coin_ledger WHERE user_id = v_line.user_id
               AND idempotency_key = 'test_purchase_removed:' || p_line_id)
     OR EXISTS (SELECT 1 FROM economy.test_lines_closed WHERE ledger = 'coins' AND line_id = p_line_id) THEN
    RETURN jsonb_build_object('status', 'already_removed');
  END IF;
  v_take := least(v_line.amount, coalesce((SELECT t.amount_left FROM economy.lots_left(v_line.user_id, NULL) t
                                            WHERE t.line_id = p_line_id), 0));
  IF v_take < v_line.amount AND NOT p_take_what_is_left THEN
    RAISE EXCEPTION 'shop.remove_test_purchase: % of the % coins are left (the balance is %); pass true as the third argument to take what is left', v_take, v_line.amount, v_balance;
  END IF;
  v_log := shop.log('remove_test_purchase', v_line.user_id,
    jsonb_build_object('line_id', p_line_id, 'amount', v_line.amount, 'taken', v_take), p_note);
  INSERT INTO economy.test_lines_closed (ledger, line_id, user_id, taken, already_spent)
  VALUES ('coins', p_line_id, v_line.user_id, v_take, v_line.amount - v_take);
  IF v_take = 0 THEN
    RETURN jsonb_build_object('status', 'nothing_left', 'balance', v_balance);
  END IF;
  v := economy.post_coins(v_line.user_id, -v_take, 'test_purchase_removed', 'ledger', p_line_id::text,
                          'test_purchase_removed:' || p_line_id);
  IF v ->> 'status' <> 'ok' THEN
    RAISE EXCEPTION 'shop.remove_test_purchase: %', v ->> 'status';
  END IF;
  UPDATE shop.admin_log SET detail = detail || jsonb_build_object('removal_line_id', v -> 'line_id') WHERE id = v_log;
  PERFORM economy.note_event('coins_spent', v_line.user_id,
    jsonb_build_object('reason', 'test_purchase_removed', 'amount', v_take));
  RETURN jsonb_set(v, '{status}', '"removed"') || jsonb_build_object('taken', v_take);
END;
$$;
REVOKE ALL ON FUNCTION shop.remove_test_purchase(bigint, text, boolean) FROM PUBLIC, anon, authenticated, service_role;

/* ------------------------------------------------------------------ refunds: spends only */

-- Gives back one spend, once, as before (20261110160000_economy.sql), and only a spend: a shop item, a bundle's item, or
-- the entry to an event that was called off (public.tournament_cancel marks the event first, then calls this for each
-- entry, with its seat). A clawback, an adjustment or any other negative line answers not_a_spend; the entry to an
-- event still on answers event_on.
CREATE OR REPLACE FUNCTION public.economy_refund(p_user_id uuid, p_line_id bigint)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, economy
AS $$
DECLARE
  v_line public.coin_ledger%ROWTYPE;
  v jsonb;
  v_item text;
BEGIN
  SELECT * INTO v_line FROM public.coin_ledger WHERE id = p_line_id AND user_id = p_user_id;
  IF NOT FOUND OR v_line.amount >= 0 OR v_line.reason NOT IN ('shop_purchase', 'bundle_purchase', 'tournament_entry') THEN
    RETURN jsonb_build_object('status', 'not_a_spend');
  END IF;
  IF v_line.reason = 'tournament_entry' AND NOT EXISTS (
       SELECT 1 FROM public.tournament_entries e JOIN public.tournament_events t ON t.id = e.event_id
        WHERE e.user_id = p_user_id AND e.ledger_id = p_line_id
          AND (t.status = 'cancelled' OR t.entries_refunded_at IS NOT NULL)) THEN
    RETURN jsonb_build_object('status', 'event_on');
  END IF;
  v := economy.post_coins(p_user_id, -v_line.amount, 'refund', 'ledger', p_line_id::text, 'refund:' || p_line_id);
  IF v ->> 'status' <> 'ok' THEN RETURN v; END IF;
  DELETE FROM public.inventory_items WHERE user_id = p_user_id AND ledger_id = p_line_id RETURNING item_id INTO v_item;
  RETURN jsonb_set(v, '{status}', '"refunded"') || jsonb_build_object('item_removed', v_item);
END;
$$;
REVOKE ALL ON FUNCTION public.economy_refund(uuid, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.economy_refund(uuid, bigint) TO service_role;
