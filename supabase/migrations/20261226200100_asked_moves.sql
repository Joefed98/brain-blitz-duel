-- Security fixes before strangers, 26 Dec 2026 (audit finding 7): what a live check has already been asked.
-- Codebreaker, Safe Cracker's slips and the instant bomb answer a phone's list of moves as it grows. Nothing remembered
-- the lists, so a modified phone could ask many different ones, learn the answer, then send a clean list. The server now
-- keeps the moves it has answered for a seat's round (or a practice deal); askedMoves.server.ts reads and grows them,
-- and the grade reads them too. Working rows, not results: kept two days, purged as new ones arrive.
-- Additive: no stored round, result or message changes.

CREATE TABLE IF NOT EXISTS public.asked_moves (
  key text PRIMARY KEY CHECK (char_length(key) <= 120),
  log text NOT NULL CHECK (char_length(log) <= 4000),
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS asked_moves_at_idx ON public.asked_moves (at);
ALTER TABLE public.asked_moves ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.asked_moves FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.asked_moves TO service_role;

-- Grows a list, only from the one the caller read ('' for none): two checks at once can't both spend the same row.
-- Answers the list now stored, which is p_new when this call wrote it.
CREATE OR REPLACE FUNCTION public.asked_moves_put(p_key text, p_old text, p_new text)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_log text;
BEGIN
  DELETE FROM public.asked_moves WHERE at < now() - interval '2 days';
  INSERT INTO public.asked_moves AS m (key, log) VALUES (p_key, p_new)
  ON CONFLICT (key) DO UPDATE SET log = excluded.log, at = now() WHERE m.log = p_old
  RETURNING log INTO v_log;
  IF v_log IS NULL THEN
    SELECT log INTO v_log FROM public.asked_moves WHERE key = p_key;
  END IF;
  RETURN v_log;
END;
$$;
REVOKE ALL ON FUNCTION public.asked_moves_put(text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.asked_moves_put(text, text, text) TO service_role;

-- Whether a practice deal has been graded (practice_graded_deals is closed to every role): Word Thief's best words are
-- shown on the board only after that, as in a room.
CREATE OR REPLACE FUNCTION public.practice_deal_graded(p_deal_key text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.practice_graded_deals WHERE deal_key = p_deal_key)
$$;
REVOKE ALL ON FUNCTION public.practice_deal_graded(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_deal_graded(text) TO service_role;
