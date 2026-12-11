-- The Daily's place line counts accounts only (load and safety audit L15, Joe's decision of 11 Dec 2026, option (a)).
-- Non-destructive: one read-only function. A Daily allows one attempt per sign-in, and a fresh guest (a second device,
-- a private window) is a new sign-in, so a second go used to take a place on everyone's "3rd of 45" line. The Daily top
-- 100, the Daily Champion and Top 100 badges and Score Attack's entry and prizes already count accounts only; this
-- gives the server the accounts among a room's attempts so the place line does the same (a guest still sees where their
-- own score would sit, and is counted for nobody else). No attempt, score or result changes.

CREATE OR REPLACE FUNCTION public.async_room_account_ids(p_room_id uuid)
RETURNS uuid[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(array_agg(a.user_id), '{}')
    FROM public.async_attempts a
   WHERE a.room_id = p_room_id
     AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = a.user_id);
$$;
REVOKE ALL ON FUNCTION public.async_room_account_ids(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.async_room_account_ids(uuid) TO service_role;
