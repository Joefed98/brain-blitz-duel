-- Stage 3 PR 10: the final round's results held on the server (4 Dec 2026). Additive: replaces one function's body, no
-- stored row changes.
--
-- round_results' read policy (own row, or public.duel_round_ended) opened every round's rows at its results screen. In a
-- room's last round (round >= round_count) that screen comes before the winner reveal, so a modified app could read
-- everyone's final scores early. Another player's row for the last round now opens only in the winner reveal or once
-- the room has finished (Finish now and a rated or Arena match stopped early both reach one of those). Earlier rounds
-- keep today's rule exactly, and a player's own row is readable throughout (the policy's first branch). Realtime row
-- changes follow the same policy. The same rule is in src/lib/replay/access.ts (the reveal and replays).
CREATE OR REPLACE FUNCTION public.duel_round_ended(_duel_id uuid, _round integer)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT public.is_duel_participant(_duel_id) AND _round >= 1 AND EXISTS (
    SELECT 1 FROM public.duels d
    WHERE d.id = _duel_id
      AND (
        d.status = 'finished'
        OR (
          d.status = 'in_progress'
          AND (
            d.current_round > _round
            OR (d.current_round = _round AND d.phase IN ('result', 'standings', 'winner_reveal'))
          )
          AND (_round < d.round_count OR d.phase = 'winner_reveal')
        )
      )
  )
$function$;
REVOKE ALL ON FUNCTION public.duel_round_ended(uuid, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.duel_round_ended(uuid, integer) TO authenticated, service_role;
