-- Security fixes before strangers, 26 Dec 2026 (audit finding 3): a removal, a leave and a closed room end the screens and
-- codes that came with them. Additive: every room as it stands is open (join_lock NULL) and keeps its TV code.

-- 1. The room's lock: 'removed' (the host removed someone: nobody new joins until the host opens it or plays again) or
--    'host' (the host locked it). NULL: open. Phones read it, for the lobby's line.
ALTER TABLE public.duels ADD COLUMN IF NOT EXISTS join_lock text CHECK (join_lock IN ('removed', 'host'));
GRANT SELECT (join_lock) ON public.duels TO authenticated;

-- 2. Who has been given the room's TV code (every seated player gets the same one), and, once one of them has left, the
--    one screen it still answers: the TV already on in the room.
ALTER TABLE public.room_tv_codes ADD COLUMN IF NOT EXISTS given_to uuid[] NOT NULL DEFAULT '{}';
ALTER TABLE public.room_tv_codes ADD COLUMN IF NOT EXISTS only_watcher uuid;

-- 3. Whether a counter is already full, without counting: wrong room codes are counted per network only when wrong.
CREATE OR REPLACE FUNCTION public.rate_limit_full(p_user_id uuid, p_bucket text, p_max integer, p_window_seconds integer)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.rate_limit_hits r
    WHERE r.user_id = p_user_id AND r.bucket = p_bucket AND r.hits >= p_max
      AND r.window_start >= now() - make_interval(secs => p_window_seconds)
  )
$$;
REVOKE ALL ON FUNCTION public.rate_limit_full(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rate_limit_full(uuid, text, integer, integer) TO service_role;

-- 4. A deleted account's id leaves these two columns too (beside accounts.forget_removed_user_rows, 20261211130300).
CREATE OR REPLACE FUNCTION accounts.forget_removed_user_tv() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, accounts AS $$
BEGIN
  UPDATE public.room_tv_codes SET given_to = array_remove(given_to, OLD.id) WHERE OLD.id = ANY (given_to);
  DELETE FROM public.room_tv_codes WHERE only_watcher = OLD.id;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION accounts.forget_removed_user_tv() FROM PUBLIC, anon, authenticated, service_role;
DO $trigger$
BEGIN
  DROP TRIGGER IF EXISTS accounts_forget_removed_user_tv ON auth.users;
  CREATE TRIGGER accounts_forget_removed_user_tv AFTER DELETE ON auth.users FOR EACH ROW EXECUTE FUNCTION accounts.forget_removed_user_tv();
EXCEPTION WHEN insufficient_privilege THEN
  PERFORM migration_log.note('warning', 'accounts: no trigger on auth.users (insufficient privilege); a removed user''s id stays on a room''s TV code until the room goes; see docs/accounts/README.md');
END
$trigger$;
