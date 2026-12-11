-- L9 (load and safety audit, Dec 2026; C2): the same sealed practice deal could be graded again and again, and each
-- grade hands back the full puzzle, solution included, so a player could send rubbish, read the solution, then send a
-- perfect answer on the same deal for its stars, best and hill. Additive and idempotent: one table and one
-- service-role function; no stored row changes (rule 4).
--
-- The rule: a deal is graded with one answer only. The first answer is recorded against the deal (the SHA-256 of its
-- sealed token, as challenge_first_run keys it, and the SHA-256 of the answer: never the answer). The same answer again
-- (a retry after a lost reply, or an offline run sent twice) is graded as before; a different answer is refused.
-- Rows are kept 60 days (older pack deals are replaced long before), purged as new ones arrive.

CREATE TABLE IF NOT EXISTS public.practice_graded_deals (
  deal_key text PRIMARY KEY CHECK (char_length(deal_key) = 64),
  answer_key text NOT NULL CHECK (char_length(answer_key) = 64),
  graded_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS practice_graded_deals_at_idx ON public.practice_graded_deals (graded_at);
ALTER TABLE public.practice_graded_deals ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.practice_graded_deals FROM PUBLIC, anon, authenticated, service_role;

-- 'first' (recorded now), 'same' (graded before with this answer) or 'other' (graded before with another answer).
CREATE OR REPLACE FUNCTION public.practice_claim_deal(p_deal_key text, p_answer_key text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_answer text;
BEGIN
  DELETE FROM public.practice_graded_deals WHERE graded_at < now() - interval '60 days';
  INSERT INTO public.practice_graded_deals (deal_key, answer_key) VALUES (p_deal_key, p_answer_key)
  ON CONFLICT (deal_key) DO NOTHING;
  IF FOUND THEN
    RETURN 'first';
  END IF;
  SELECT answer_key INTO v_answer FROM public.practice_graded_deals WHERE deal_key = p_deal_key;
  RETURN CASE WHEN v_answer = p_answer_key THEN 'same' ELSE 'other' END;
END;
$$;
REVOKE ALL ON FUNCTION public.practice_claim_deal(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.practice_claim_deal(text, text) TO service_role;
