-- One final result for each tournament (ranked and economy fixes, 26 Dec 2026; docs/audit-dec26/ranked-economy-fixes.md
-- T12, T6). tournament_finish stored the places it was given before it looked at whether the event was still open, so
-- a second finisher with a different table (a tick that read the board a moment earlier) added its places to a finished
-- event: two first places, and a prize for each. It now takes the event's row first, answers false for an event that is
-- already finished or called off without writing anything, and stores one table in the transaction that finishes it.
--
-- tournament_events.pay_tracked: set by that same transaction, so the tick keeps paying the event until every prize,
-- trophy and badge is in, however long that takes (it used to give up after three days). Events finished before this
-- migration keep the three-day look back.
--
-- tournament_events.played: how many players had played a duel when an Arena finished, stored by that transaction too
-- (T4): its prizes need that many real players, not that many entries. entries_refunded_at: when a finished Score Attack
-- too small for any prize gave its entries back (T10; tournament_refund_small in 20261226100900).
--
-- No stored result, prize, trophy or ledger line is changed.

ALTER TABLE public.tournament_events ADD COLUMN IF NOT EXISTS pay_tracked boolean NOT NULL DEFAULT false;
ALTER TABLE public.tournament_events ADD COLUMN IF NOT EXISTS played integer CHECK (played >= 0);
ALTER TABLE public.tournament_events ADD COLUMN IF NOT EXISTS entries_refunded_at timestamptz;
CREATE INDEX IF NOT EXISTS tournament_events_to_pay_idx ON public.tournament_events (finished_at)
  WHERE pay_tracked AND paid_at IS NULL;

-- Stores the final places (p_rows: [{user_id, place, points, total, tie_ms}]) and finishes the event, both or neither.
-- Answers whether this call finished it. The Arena, the Score Attack and the Category Cup break every tie, so two
-- players on one place is a mistake there and is refused; the Championship's early losers do share places.
CREATE OR REPLACE FUNCTION public.tournament_finish(p_event text, p_rows jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kind text;
  v_status text;
BEGIN
  SELECT kind, status INTO v_kind, v_status FROM public.tournament_events WHERE id = p_event FOR UPDATE;
  IF NOT FOUND OR v_status NOT IN ('scheduled', 'live') THEN
    RETURN false;
  END IF;
  IF v_kind <> 'championship' AND EXISTS (
    SELECT 1 FROM jsonb_to_recordset(coalesce(p_rows, '[]'::jsonb)) AS r(place integer)
     GROUP BY r.place HAVING count(*) > 1) THEN
    RAISE EXCEPTION 'tournament_finish: % has two players on one place', p_event;
  END IF;
  INSERT INTO public.tournament_results (event_id, user_id, place, points, total, tie_ms)
  SELECT p_event, r.user_id, r.place, r.points, r.total, r.tie_ms
    FROM jsonb_to_recordset(coalesce(p_rows, '[]'::jsonb)) AS r(user_id uuid, place integer, points integer, total integer, tie_ms bigint)
   WHERE EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = r.user_id)
  ON CONFLICT (event_id, user_id) DO NOTHING;
  UPDATE public.tournament_events SET status = 'finished', finished_at = now(), pay_tracked = true,
         played = CASE WHEN v_kind = 'arena' THEN
           (SELECT count(*) FROM public.tournament_arena_players a WHERE a.event_id = p_event AND a.played > 0) END
   WHERE id = p_event;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.tournament_finish(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_finish(text, jsonb) TO service_role;
