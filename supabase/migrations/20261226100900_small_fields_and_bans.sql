-- Two of Joe's answers of 26 Dec 2026 (docs/audit-dec26/ranked-economy-fixes.md T10 and T3).
--
--   * tournament_refund_small(event, minimum): a finished Score Attack that fewer than the minimum entered, so that no
--     place could win a prize, gives every entry back: the coins paid, or the ticket. Places, badges and Joules stay.
--     The same refund under the same key as a called-off event's, so it is given once however often it is asked.
--   * banned_among(players): which of these accounts a ban is in force for now. Read when a tournament finishes: a
--     banned player takes no place and no prize, as a flagged run already doesn't.
CREATE OR REPLACE FUNCTION public.tournament_refund_small(p_event text, p_min integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, economy
AS $$
DECLARE
  v_event public.tournament_events%ROWTYPE;
  v_entry public.tournament_entries%ROWTYPE;
  v jsonb;
  v_n integer := 0;
BEGIN
  SELECT * INTO v_event FROM public.tournament_events WHERE id = p_event FOR UPDATE;
  IF NOT FOUND OR v_event.kind <> 'score_attack' OR v_event.status <> 'finished' OR v_event.entrants >= p_min THEN
    RETURN 0;
  END IF;
  UPDATE public.tournament_events SET entries_refunded_at = coalesce(entries_refunded_at, now()) WHERE id = p_event;
  FOR v_entry IN SELECT * FROM public.tournament_entries WHERE event_id = p_event AND refunded_at IS NULL ORDER BY user_id FOR UPDATE LOOP
    IF v_entry.ledger_id IS NOT NULL THEN
      v := public.economy_refund(v_entry.user_id, v_entry.ledger_id);
      IF v ->> 'status' NOT IN ('refunded', 'duplicate') THEN
        RAISE EXCEPTION 'tournament_refund_small: refund of line % answered %', v_entry.ledger_id, v ->> 'status';
      END IF;
    ELSIF v_entry.consumable_line IS NOT NULL THEN
      v := public.economy_grant_consumable(v_entry.user_id, v_entry.entry, 1, 'refund', 'tournament', p_event,
        'refund:consumable:' || v_entry.consumable_line);
      IF v ->> 'status' NOT IN ('granted', 'duplicate') THEN
        RAISE EXCEPTION 'tournament_refund_small: ticket back for line % answered %', v_entry.consumable_line, v ->> 'status';
      END IF;
    END IF;
    UPDATE public.tournament_entries SET refunded_at = now() WHERE event_id = p_event AND user_id = v_entry.user_id;
    v_n := v_n + 1;
  END LOOP;
  RETURN v_n;
END;
$$;
REVOKE ALL ON FUNCTION public.tournament_refund_small(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_refund_small(text, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.banned_among(p_user_ids uuid[])
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, moderation
AS $$
  SELECT coalesce(array_agg(s.user_id), '{}') FROM moderation.player_state s
   WHERE s.user_id = ANY (coalesce(p_user_ids, '{}')) AND s.banned_until > now();
$$;
REVOKE ALL ON FUNCTION public.banned_among(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.banned_among(uuid[]) TO service_role;
