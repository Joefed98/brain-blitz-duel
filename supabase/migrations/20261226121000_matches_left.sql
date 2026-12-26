-- Matches every phone has left (ranked and economy fixes, 26 Dec 2026; docs/audit-dec26/ranked-economy-fixes.md R6).
-- A live match both players dropped out of had nobody to end it: it stayed open, and refused both of them a new search,
-- until one came back and won by being seen last. The 5-minute sweep now looks for them too.
--
--   * mm_matches_left: live matches still being played whose every player's last sign of life (their heartbeat, their
--     place in the room, or their joining it) is older than p_quiet_seconds. The server then ends each by its own rules.
--
-- Read only. No stored match, rating or result changes.
CREATE OR REPLACE FUNCTION public.mm_matches_left(p_quiet_seconds integer, p_limit integer)
RETURNS SETOF uuid
LANGUAGE sql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT m.id
    FROM public.mm_matches m JOIN public.duels d ON d.id = m.duel_id
   WHERE m.status = 'playing' AND m.kind = 'live' AND m.ended IS NULL AND d.status = 'in_progress'
     AND m.created_at < clock_timestamp() - make_interval(secs => p_quiet_seconds)
     AND NOT EXISTS (
       SELECT 1 FROM public.duel_players p LEFT JOIN public.duel_presence s ON s.duel_id = p.duel_id AND s.user_id = p.user_id
        WHERE p.duel_id = d.id
          AND greatest(p.last_seen_at, p.joined_at, s.last_seen_at) >= clock_timestamp() - make_interval(secs => p_quiet_seconds))
   ORDER BY random()
   LIMIT p_limit
$$;
REVOKE ALL ON FUNCTION public.mm_matches_left(integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mm_matches_left(integer, integer) TO service_role;
