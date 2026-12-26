-- No entry after a tournament's field is set (ranked and economy fixes, 26 Dec 2026; docs/audit-dec26/
-- ranked-economy-fixes.md T2). An entry checked its closing time in the server and then waited its turn in the database,
-- where only a finished or cancelled event refused it. One that waited past the start of a Category Cup was charged 150
-- coins or a ticket and never given a seat.
--
--   * tournament_events.entries_closed_at: when a Category Cup took its field. tournament_enter refuses from then on.
--   * tournament_close_entries: takes the field once, under the event's own lock, and answers it (the same list if
--     asked again). An entry is either in that list or refused, never charged and left out.
--   * tournament_enter_before: tournament_enter with its closing time looked at again once the event's row is held.
--   * tournament_cancel_short: calls an event off for too few only if it is still short once its row is held.
--
-- New columns and functions; tournament_enter gains one line. No stored entry or payment is changed.

ALTER TABLE public.tournament_events ADD COLUMN IF NOT EXISTS entries_closed_at timestamptz;

-- 20261115200000_tournaments.sql's exactly, refusing an event whose field is taken.
CREATE OR REPLACE FUNCTION public.tournament_enter(p_event text, p_user_id uuid, p_entry text, p_coins integer)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, economy
AS $$
DECLARE
  v_event public.tournament_events%ROWTYPE;
  v_row public.tournament_entries%ROWTYPE;
  v jsonb;
  v_ledger bigint;
  v_line bigint;
BEGIN
  SELECT * INTO v_event FROM public.tournament_events WHERE id = p_event FOR UPDATE;
  IF NOT FOUND OR v_event.status IN ('finished', 'cancelled') OR v_event.entries_closed_at IS NOT NULL THEN
    RETURN jsonb_build_object('status', 'closed');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = p_user_id) THEN
    RETURN jsonb_build_object('status', 'no_account');
  END IF;
  SELECT * INTO v_row FROM public.tournament_entries WHERE event_id = p_event AND user_id = p_user_id;
  IF FOUND THEN
    RETURN jsonb_build_object('status', 'duplicate', 'entry', v_row.entry);
  END IF;
  IF p_entry = 'free' THEN
    NULL;
  ELSIF p_entry = 'coins' THEN
    IF p_coins IS NULL OR p_coins <= 0 THEN
      RETURN jsonb_build_object('status', 'bad_entry');
    END IF;
    v := public.economy_spend(p_user_id, p_coins, 'tournament_entry', 'tournament', p_event, 'tournament_entry:' || p_event);
    IF v ->> 'status' = 'insufficient' THEN
      RETURN jsonb_build_object('status', 'insufficient', 'balance', v -> 'balance');
    ELSIF v ->> 'status' NOT IN ('spent', 'duplicate') THEN
      RETURN jsonb_build_object('status', coalesce(v ->> 'status', 'bad_entry'));
    END IF;
    v_ledger := (v ->> 'line_id')::bigint;
  ELSIF p_entry IN ('ticket_score_attack', 'ticket_category_cup') THEN
    v := public.economy_use_consumable(p_user_id, p_entry, 1, 'tournament_entry', 'tournament', p_event, 'tournament_entry:' || p_event);
    IF v ->> 'status' = 'insufficient' THEN
      RETURN jsonb_build_object('status', 'no_ticket');
    ELSIF v ->> 'status' NOT IN ('used', 'duplicate') THEN
      RETURN jsonb_build_object('status', coalesce(v ->> 'status', 'bad_entry'));
    END IF;
    v_line := (v ->> 'line_id')::bigint;
  ELSE
    RETURN jsonb_build_object('status', 'bad_entry');
  END IF;
  INSERT INTO public.tournament_entries (event_id, user_id, entry, coins, ledger_id, consumable_line)
  VALUES (p_event, p_user_id, p_entry, CASE WHEN p_entry = 'coins' THEN p_coins ELSE 0 END, v_ledger, v_line);
  UPDATE public.tournament_events SET entrants = entrants + 1 WHERE id = p_event;
  -- An entry is always reminded.
  INSERT INTO public.tournament_reminders (event_id, user_id) VALUES (p_event, p_user_id) ON CONFLICT DO NOTHING;
  RETURN jsonb_build_object('status', 'entered', 'entry', p_entry, 'ledger_id', v_ledger, 'consumable_line', v_line);
END;
$$;
REVOKE ALL ON FUNCTION public.tournament_enter(text, uuid, text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_enter(text, uuid, text, integer) TO service_role;

-- p_closes: when entry closes, looked at once the event's row is held (so after any wait). An account already in is
-- answered as entered whatever the time: its earlier answer may have been lost on the way.
CREATE OR REPLACE FUNCTION public.tournament_enter_before(
  p_event text, p_user_id uuid, p_entry text, p_coins integer, p_closes timestamptz)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_entry text;
BEGIN
  PERFORM 1 FROM public.tournament_events WHERE id = p_event FOR UPDATE;
  SELECT entry INTO v_entry FROM public.tournament_entries
   WHERE event_id = p_event AND user_id = p_user_id AND refunded_at IS NULL;
  IF FOUND THEN
    RETURN jsonb_build_object('status', 'duplicate', 'entry', v_entry);
  END IF;
  IF clock_timestamp() >= p_closes THEN
    RETURN jsonb_build_object('status', 'closed');
  END IF;
  RETURN public.tournament_enter(p_event, p_user_id, p_entry, p_coins);
END;
$$;
REVOKE ALL ON FUNCTION public.tournament_enter_before(text, uuid, text, integer, timestamptz) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_enter_before(text, uuid, text, integer, timestamptz) TO service_role;

-- Closes entry and answers the field: the account ids of every entry not refunded, first in first.
CREATE OR REPLACE FUNCTION public.tournament_close_entries(p_event text)
RETURNS uuid[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM 1 FROM public.tournament_events WHERE id = p_event FOR UPDATE;
  UPDATE public.tournament_events SET entries_closed_at = clock_timestamp()
   WHERE id = p_event AND status = 'scheduled' AND entries_closed_at IS NULL;
  RETURN (SELECT coalesce(array_agg(user_id ORDER BY entered_at, user_id), ARRAY[]::uuid[])
            FROM public.tournament_entries WHERE event_id = p_event AND refunded_at IS NULL);
END;
$$;
REVOKE ALL ON FUNCTION public.tournament_close_entries(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_close_entries(text) TO service_role;

-- Calls an event that hasn't started off when it has fewer than p_min entries, counted with its row held. Answers
-- {status: enough} and changes nothing when the last entry it needed got in first; else tournament_cancel's answer.
CREATE OR REPLACE FUNCTION public.tournament_cancel_short(p_event text, p_min integer, p_reason text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_status text;
BEGIN
  SELECT status INTO v_status FROM public.tournament_events WHERE id = p_event FOR UPDATE;
  IF NOT FOUND OR v_status NOT IN ('scheduled', 'cancelled') THEN
    RETURN jsonb_build_object('status', 'not_cancellable');
  END IF;
  IF v_status = 'scheduled'
     AND (SELECT count(*) FROM public.tournament_entries WHERE event_id = p_event AND refunded_at IS NULL) >= p_min THEN
    RETURN jsonb_build_object('status', 'enough');
  END IF;
  RETURN public.tournament_cancel(p_event, p_reason);
END;
$$;
REVOKE ALL ON FUNCTION public.tournament_cancel_short(text, integer, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_cancel_short(text, integer, text) TO service_role;
