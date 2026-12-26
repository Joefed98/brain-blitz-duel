-- Two readings (26 Dec 2026; docs/audit-dec26/ranked-economy-fixes.md E11 and R10). Nothing stored changes.
--
-- 1. public.public_ids_of: an id with no account behind it (a deleted player's stand-in) was answered with a new random
--    public id on every call, so two answers about one match named the same stranger twice. It is now always the same
--    one for the same id. It still names nobody: it is kept nowhere, and it says nothing of the id it stands for.
CREATE OR REPLACE FUNCTION public.public_ids_of(p_user_ids uuid[])
RETURNS TABLE (user_id uuid, public_id uuid)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
BEGIN
  INSERT INTO public.player_public_ids (user_id)
  SELECT DISTINCT u.id FROM auth.users u WHERE u.id = ANY (coalesce(p_user_ids, '{}'))
  ON CONFLICT (user_id) DO NOTHING;
  RETURN QUERY
    SELECT ids.id, coalesce(p.public_id, md5('nobody:' || ids.id::text)::uuid)
      FROM (SELECT DISTINCT unnest(coalesce(p_user_ids, '{}')) AS id) ids
      LEFT JOIN public.player_public_ids p ON p.user_id = ids.id
     WHERE ids.id IS NOT NULL;
END
$$;
REVOKE ALL ON FUNCTION public.public_ids_of(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.public_ids_of(uuid[]) TO service_role;

-- 2. public.rated_career_pair: one player's record against one other, by rated_career's own rule for a rival (live, 1v1,
--    never a match frozen for a flagged run), however many others they have met more. Null when they never met.
CREATE OR REPLACE FUNCTION public.rated_career_pair(p_user_id uuid, p_rival uuid)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE WHEN count(*) = 0 THEN NULL ELSE jsonb_build_object(
           'id', p_rival, 'played', count(*), 'wins', count(*) FILTER (WHERE me.result = 'win'),
           'losses', count(*) FILTER (WHERE me.result = 'loss'),
           'latest', to_jsonb((array_agg(me.result ORDER BY me.finished_at DESC, me.match_id DESC))[1:20])) END
    FROM rated_match_players me
    JOIN rated_match_players them ON them.match_id = me.match_id AND them.player_id = p_rival AND them.side = 'live'
    JOIN rated_matches m ON m.match_id = me.match_id
   WHERE me.player_id = p_user_id AND me.side = 'live' AND p_rival <> p_user_id
     AND m.format ->> 'kind' = 'duel' AND me.frozen IS DISTINCT FROM 'flagged_run';
$$;
REVOKE ALL ON FUNCTION public.rated_career_pair(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rated_career_pair(uuid, uuid) TO service_role;
