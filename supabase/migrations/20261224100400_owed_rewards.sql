-- Rewards still owed (server reliability, 24 Dec 2026; docs/history/economy-and-accounts.md). A rated match, an Arena
-- duel or a finished tournament credits pass Joules, and a rated match is noted in the player's season, after its
-- result is stored. When that second write failed it was logged and forgotten: the settled result is never asked for
-- again, so the player kept the rating change and lost the Joules. The server now writes the failed one here and pays
-- it later under the same key (src/lib/economy/owedRewards.server.ts), so it is paid once however often it is tried.
--   key    the credit's own idempotency key (pass_joules.source_key, or the season note's)
--   what   the exact arguments of the call that failed; nothing is worked out again
-- Server only: RLS on, no phone access. A row goes when it is paid, and with the account.
CREATE TABLE IF NOT EXISTS public.owed_rewards (
  user_id uuid NOT NULL REFERENCES public.profiles (user_id) ON DELETE CASCADE,
  key text NOT NULL CHECK (char_length(key) BETWEEN 1 AND 200),
  kind text NOT NULL CHECK (kind IN ('joules', 'season_match', 'season_tier')),
  what jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, kind, key)
);
CREATE INDEX IF NOT EXISTS owed_rewards_created_idx ON public.owed_rewards (created_at);
ALTER TABLE public.owed_rewards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.owed_rewards FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT ON public.owed_rewards TO service_role;

-- Writes one owed reward (once per key). False when the player has no account: a guest earns none of these.
CREATE OR REPLACE FUNCTION public.owe_reward(p_user_id uuid, p_key text, p_kind text, p_what jsonb)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = p_user_id) THEN
    RETURN false;
  END IF;
  INSERT INTO public.owed_rewards (user_id, key, kind, what) VALUES (p_user_id, p_key, p_kind, p_what)
  ON CONFLICT DO NOTHING;
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.owe_reward(uuid, text, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.owe_reward(uuid, text, text, jsonb) TO service_role;

-- Takes one owed reward off the list, once it has been paid.
CREATE OR REPLACE FUNCTION public.owed_reward_paid(p_user_id uuid, p_kind text, p_key text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.owed_rewards WHERE user_id = p_user_id AND kind = p_kind AND key = p_key;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.owed_reward_paid(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.owed_reward_paid(uuid, text, text) TO service_role;
