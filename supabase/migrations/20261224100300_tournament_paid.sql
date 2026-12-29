-- A finished event whose paying was cut short is paid on a later tick (server reliability, 24 Dec 2026;
-- docs/history/rooms-and-rated.md). An event is marked finished first and paid after it, and nothing looked at a
-- finished event again, so one refused read or write left its prizes unpaid for good. paid_at is set only once every
-- place has been paid; the tick pays the last three days' finished events that have none. Paying is idempotent (the
-- prize row and its ledger key, the trophy row, the badge), so an event paid before this migration is paid nothing more.
-- A new column and a new function only: no stored row changes here.
ALTER TABLE public.tournament_events ADD COLUMN IF NOT EXISTS paid_at timestamptz;

CREATE OR REPLACE FUNCTION public.tournament_mark_paid(p_event text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_n integer;
BEGIN
  UPDATE public.tournament_events SET paid_at = now() WHERE id = p_event AND status = 'finished' AND paid_at IS NULL;
  GET DIAGNOSTICS v_n = ROW_COUNT;
  RETURN v_n = 1;
END;
$$;
REVOKE ALL ON FUNCTION public.tournament_mark_paid(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.tournament_mark_paid(text) TO service_role;
