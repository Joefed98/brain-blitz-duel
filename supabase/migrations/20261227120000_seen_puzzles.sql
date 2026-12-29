-- The boards a match's players have already met, newest first (the outside audit's finding 7; docs/rated/fair-play.md):
-- every game of every room they sat in, every Daily or challenge they played, and their kept Practice plays (15 days).
-- src/lib/rated/seenContent.server.ts reads them so a rated deal skips them. Reads only; service role only.

CREATE OR REPLACE FUNCTION public.mm_seen_puzzles(p_users uuid[], p_types text[], p_limit integer DEFAULT 600)
RETURNS SETOF jsonb
LANGUAGE sql STABLE SET search_path = public AS $$
  WITH rooms AS (
    SELECT j.duel_id FROM public.room_joins j WHERE j.user_id = ANY (p_users)
    UNION SELECT p.duel_id FROM public.duel_players p WHERE p.user_id = ANY (p_users)
    UNION SELECT a.duel_id FROM public.duel_players_archive a WHERE a.user_id = ANY (p_users)
  ), recent AS (
    SELECT d.id, d.created_at, d.puzzles_public FROM public.duels d JOIN rooms r ON r.duel_id = d.id ORDER BY d.created_at DESC LIMIT 200
  ), seen AS (
    SELECT r.created_at AS at, e.value AS puzzle
      FROM recent r, jsonb_array_elements(CASE WHEN jsonb_typeof(r.puzzles_public) = 'array' THEN r.puzzles_public ELSE '[]'::jsonb END) e
    UNION ALL
    SELECT rp.released_at, rp.puzzle FROM recent r JOIN public.duel_round_puzzles rp ON rp.duel_id = r.id
    UNION ALL
    SELECT a.started_at, e.value
      FROM public.async_attempts a JOIN public.async_rooms ar ON ar.id = a.room_id,
           jsonb_array_elements(CASE WHEN jsonb_typeof(ar.puzzles_public) = 'array' THEN ar.puzzles_public ELSE '[]'::jsonb END) e
     WHERE a.user_id = ANY (p_users) AND a.started_at > now() - interval '120 days'
    UNION ALL
    SELECT pd.recorded_at, pd.puzzle FROM public.mm_practice_deals pd WHERE pd.user_id = ANY (p_users) AND pd.game = ANY (p_types)
  )
  SELECT s.puzzle FROM seen s WHERE s.puzzle ->> 'type' = ANY (p_types) ORDER BY s.at DESC LIMIT least(greatest(p_limit, 0), 2000)
$$;
REVOKE ALL ON FUNCTION public.mm_seen_puzzles(uuid[], text[], integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mm_seen_puzzles(uuid[], text[], integer) TO service_role;
