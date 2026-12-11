-- A deleted account's id leaves the last four tables that kept it (load and safety audit L18, Dec 2026), and the ban
-- network notes (20261211120200_ban_networks.sql). Non-destructive to anyone else's data: when an auth user is removed
-- (accounts.forget_user deletes it last; the accounts clean-up runs it 30 days after a deletion request, or for a guest
-- idle 13 months), a trigger points their tournament matches, Arena duels, room vetoes and TV codes at one fresh random
-- id (brackets, results and rooms read as before, with a stranger's id in place of theirs), clears a TV's watcher, and
-- deletes their ban network notes. No score, result or round changes.

CREATE OR REPLACE FUNCTION accounts.forget_removed_user_rows()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, accounts
AS $$
DECLARE
  t uuid := gen_random_uuid();
BEGIN
  UPDATE public.tournament_matches SET player_a = t WHERE player_a = OLD.id;
  UPDATE public.tournament_matches SET player_b = t WHERE player_b = OLD.id;
  UPDATE public.tournament_matches SET winner = t WHERE winner = OLD.id;
  UPDATE public.tournament_arena_duels SET a_user = t WHERE a_user = OLD.id;
  UPDATE public.tournament_arena_duels SET b_user = t WHERE b_user = OLD.id;
  UPDATE public.room_choices SET user_id = t WHERE user_id = OLD.id;
  UPDATE public.room_tv_codes SET created_by = t WHERE created_by = OLD.id;
  UPDATE public.room_tv_codes SET watcher_user_id = NULL WHERE watcher_user_id = OLD.id;
  IF to_regclass('moderation.banned_networks') IS NOT NULL THEN
    DELETE FROM moderation.banned_networks WHERE user_id = OLD.id;
  END IF;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION accounts.forget_removed_user_rows() FROM PUBLIC, anon, authenticated, service_role;

DO $trigger$
BEGIN
  DROP TRIGGER IF EXISTS accounts_forget_removed_user_rows ON auth.users;
  CREATE TRIGGER accounts_forget_removed_user_rows AFTER DELETE ON auth.users
    FOR EACH ROW EXECUTE FUNCTION accounts.forget_removed_user_rows();
EXCEPTION WHEN insufficient_privilege THEN
  PERFORM migration_log.note('warning', 'accounts: no trigger on auth.users (insufficient privilege); a removed user''s tournament matches, vetoes and TV codes keep their id; see docs/accounts/README.md');
END
$trigger$;
