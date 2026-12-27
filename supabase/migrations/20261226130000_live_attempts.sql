-- Live matches (docs/live/audit-fixes-dec26.md, findings 1, 2, 3 and 9): each round played live has one attempt. Who plays
-- it, on what terms and by when is fixed once, when the round's play opens; how it ended is decided once, in the same
-- transaction as its results and the room's move to the reveal. What the live server says that can't be stored is kept to be
-- looked at. Additive: two tables and three service-role functions. No stored round, result or room changes, and nothing
-- here is called while live games are off.

CREATE TABLE IF NOT EXISTS public.live_attempts (
  duel_id uuid NOT NULL REFERENCES public.duels (id) ON DELETE CASCADE,
  -- Which game in the room (Play again starts a new one), and the round.
  game_index integer NOT NULL CHECK (game_index >= 0),
  round_number integer NOT NULL CHECK (round_number >= 1),
  -- What every ticket and the result must agree with: the game and its revision, the deal, the terms and the players' slots.
  manifest jsonb NOT NULL,
  opened_at timestamptz NOT NULL,
  join_by timestamptz NOT NULL,
  play_by timestamptz NOT NULL,
  -- The slots that have asked for a ticket.
  asked integer[] NOT NULL DEFAULT '{}',
  -- Why the live server's own word on it could not be stored (live_quarantine has what it said).
  held text,
  state text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'stored', 'void')),
  reason text,
  -- The match's record: its sum, and for a whole room's match the record itself (a pair's is each player's stored answer).
  record_sum text,
  record text,
  settled_at timestamptz,
  PRIMARY KEY (duel_id, game_index, round_number)
);
ALTER TABLE public.live_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.live_attempts FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.live_attempts TO service_role;

CREATE TABLE IF NOT EXISTS public.live_quarantine (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  -- Not a reference: the room may be gone.
  duel_id uuid NOT NULL,
  game_index integer NOT NULL,
  round_number integer NOT NULL,
  why text NOT NULL,
  body jsonb NOT NULL,
  body_sum text NOT NULL UNIQUE,
  at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS live_quarantine_at_idx ON public.live_quarantine (at);
ALTER TABLE public.live_quarantine ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.live_quarantine FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.live_quarantine TO service_role;

-- Opens a round's attempt, or answers the one that stands: the first caller's terms are the round's. Null when the room is
-- not in that round's play. `p_asked`: the slot asking for a ticket.
CREATE OR REPLACE FUNCTION public.open_live_attempt(p_attempt jsonb, p_asked integer DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_room uuid := (p_attempt->>'duel_id')::uuid;
  v_game integer := (p_attempt->>'game_index')::integer;
  v_round integer := (p_attempt->>'round_number')::integer;
  v_duel public.duels%ROWTYPE;
  v_row public.live_attempts%ROWTYPE;
BEGIN
  SELECT * INTO v_duel FROM public.duels WHERE id = v_room FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO v_row FROM public.live_attempts WHERE duel_id = v_room AND game_index = v_game AND round_number = v_round;
  IF NOT FOUND THEN
    IF v_duel.status <> 'in_progress' OR v_duel.phase <> 'puzzle' OR v_duel.current_round <> v_round
       OR coalesce(jsonb_array_length(v_duel.tournament_history), 0) <> v_game THEN
      RETURN NULL;
    END IF;
    INSERT INTO public.live_attempts (duel_id, game_index, round_number, manifest, opened_at, join_by, play_by)
    VALUES (v_room, v_game, v_round, p_attempt->'manifest', (p_attempt->>'opened_at')::timestamptz,
            (p_attempt->>'join_by')::timestamptz, (p_attempt->>'play_by')::timestamptz)
    RETURNING * INTO v_row;
  END IF;
  IF p_asked IS NOT NULL AND v_row.state = 'open' AND NOT p_asked = ANY (v_row.asked) THEN
    UPDATE public.live_attempts SET asked = asked || p_asked
     WHERE duel_id = v_room AND game_index = v_game AND round_number = v_round RETURNING * INTO v_row;
  END IF;
  RETURN to_jsonb(v_row) - 'record';
END
$$;
REVOKE ALL ON FUNCTION public.open_live_attempt(jsonb, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.open_live_attempt(jsonb, integer) TO service_role;

-- Decides an attempt, once: its results, its record, the room's move to the reveal and the round's end, all or none.
-- `p`: attempt (as open_live_attempt's, for a round nobody had opened), state ('stored' or 'void'), reason, record,
-- results (round_results' own columns, one row a player) and at. Answers 'stored' or 'void'; 'again' for the very decision
-- that stands; 'conflict' for another one, or when any of these rows is there already; 'over' when the room has left the round.
CREATE OR REPLACE FUNCTION public.settle_live_attempt(p jsonb)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_attempt jsonb := p->'attempt';
  v_room uuid := (v_attempt->>'duel_id')::uuid;
  v_game integer := (v_attempt->>'game_index')::integer;
  v_round integer := (v_attempt->>'round_number')::integer;
  v_state text := p->>'state';
  v_at timestamptz := (p->>'at')::timestamptz;
  v_sum text := CASE WHEN p->>'record' IS NULL THEN NULL ELSE encode(sha256(convert_to(p->>'record', 'UTF8')), 'hex') END;
  v_duel public.duels%ROWTYPE;
  v_row public.live_attempts%ROWTYPE;
BEGIN
  -- The room first, as every other writer of it does: two calls, or a call and the watchdog, come through one at a time.
  SELECT * INTO v_duel FROM public.duels WHERE id = v_room FOR UPDATE;
  IF NOT FOUND THEN RETURN 'over'; END IF;
  SELECT * INTO v_row FROM public.live_attempts WHERE duel_id = v_room AND game_index = v_game AND round_number = v_round FOR UPDATE;
  IF FOUND THEN
    IF v_row.state <> 'open' THEN
      RETURN CASE WHEN v_row.state = v_state AND v_row.record_sum IS NOT DISTINCT FROM v_sum THEN 'again' ELSE 'conflict' END;
    END IF;
    IF v_row.manifest <> v_attempt->'manifest' THEN RETURN 'conflict'; END IF;
  END IF;
  IF v_duel.status <> 'in_progress' OR v_duel.phase <> 'puzzle' OR v_duel.current_round <> v_round
     OR coalesce(jsonb_array_length(v_duel.tournament_history), 0) <> v_game THEN
    RETURN 'over';
  END IF;
  IF EXISTS (SELECT 1 FROM public.round_results WHERE duel_id = v_room AND round_number = v_round) THEN RETURN 'conflict'; END IF;
  IF v_state = 'stored' THEN
    INSERT INTO public.round_results (duel_id, player_slot, round_number, answer, is_correct, ms_remaining, reaction_avg_ms,
                                      correct_count, errors, extra, score)
    SELECT v_room, r.player_slot, v_round, r.answer, r.is_correct, r.ms_remaining, r.reaction_avg_ms,
           r.correct_count, r.errors, r.extra, r.score
      FROM jsonb_to_recordset(p->'results') AS r(player_slot integer, answer text, is_correct boolean, ms_remaining integer,
             reaction_avg_ms integer, correct_count integer, errors integer, extra jsonb, score integer);
  END IF;
  INSERT INTO public.live_attempts AS a (duel_id, game_index, round_number, manifest, opened_at, join_by, play_by, state,
                                         reason, record_sum, record, settled_at)
  VALUES (v_room, v_game, v_round, v_attempt->'manifest', (v_attempt->>'opened_at')::timestamptz,
          (v_attempt->>'join_by')::timestamptz, (v_attempt->>'play_by')::timestamptz, v_state, p->>'reason', v_sum,
          CASE WHEN v_attempt->'manifest'->>'kind' = 'crowd' THEN p->>'record' END, v_at)
  ON CONFLICT (duel_id, game_index, round_number) DO UPDATE
     SET state = excluded.state, reason = excluded.reason, record_sum = excluded.record_sum, record = excluded.record,
         settled_at = excluded.settled_at;
  UPDATE public.duels SET phase = 'reveal', phase_started_at = v_at WHERE id = v_room;
  INSERT INTO public.room_events (duel_id, game_index, round_number, event, reason, at)
  VALUES (v_room, v_game, v_round, 'round_ended', CASE WHEN v_state = 'stored' THEN 'all_answered' ELSE 'timer' END, v_at)
  ON CONFLICT DO NOTHING;
  RETURN v_state;
END
$$;
REVOKE ALL ON FUNCTION public.settle_live_attempt(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.settle_live_attempt(jsonb) TO service_role;

-- Keeps what the live server said of a match when it can't be stored; the same words once, however often they are said.
-- `p_final`: they were about this very attempt, so nothing better is coming and the round can end without a result.
CREATE OR REPLACE FUNCTION public.hold_live_evidence(p_room uuid, p_game integer, p_round integer, p_why text, p_body jsonb, p_final boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.live_quarantine (duel_id, game_index, round_number, why, body, body_sum)
  VALUES (p_room, p_game, p_round, p_why, p_body, encode(sha256(convert_to((p_body - 'at')::text, 'UTF8')), 'hex'))
  ON CONFLICT (body_sum) DO NOTHING;
  IF p_final THEN
    UPDATE public.live_attempts SET held = p_why
     WHERE duel_id = p_room AND game_index = p_game AND round_number = p_round AND state = 'open' AND held IS NULL;
  END IF;
END
$$;
REVOKE ALL ON FUNCTION public.hold_live_evidence(uuid, integer, integer, text, jsonb, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.hold_live_evidence(uuid, integer, integer, text, jsonb, boolean) TO service_role;
