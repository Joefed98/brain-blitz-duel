-- What the server saw of a round while it was played (27 Dec 2026; the outside audit docs/audit-dec26/game-fairness.md,
-- findings 1, 4, 6 and 8; docs/rated/fair-play.md). Additive only: two new tables, one function, one trigger. No stored room,
-- result or log is read again or changed, and a round whose puzzle carries no `fairRev` stamp writes nothing here.
--
--  * round_play: when a round's play began, on the server. The room row can't say once the reveal has begun (its
--    phase_started_at is the reveal's by then), so a late answer had no clock to be held to.
--  * round_commits: the play a phone had sent while the clock ran, with the server's own time for each. A late answer is
--    graded on the last of these, never on what it brings.
--
-- Service role only: no phone reads or writes either table.

CREATE TABLE IF NOT EXISTS public.round_play (
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  game_index integer NOT NULL,
  round_number integer NOT NULL CHECK (round_number BETWEEN 1 AND 12),
  started_at timestamptz NOT NULL,
  PRIMARY KEY (duel_id, game_index, round_number)
);

CREATE TABLE IF NOT EXISTS public.round_commits (
  duel_id uuid NOT NULL REFERENCES public.duels(id) ON DELETE CASCADE,
  game_index integer NOT NULL,
  round_number integer NOT NULL CHECK (round_number BETWEEN 1 AND 12),
  player_slot integer NOT NULL,
  seq integer NOT NULL,
  -- Ms from the round's start to the moment the server received it.
  at_ms integer NOT NULL,
  answer text NOT NULL,
  -- 'draft': the answer so far. 'moves': a move list the server gave feedback on.
  kind text NOT NULL DEFAULT 'draft' CHECK (kind IN ('draft', 'moves')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (duel_id, game_index, round_number, player_slot, kind, seq)
);
CREATE INDEX IF NOT EXISTS round_commits_created_at_idx ON public.round_commits (created_at);

ALTER TABLE public.round_play ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.round_commits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.round_play, public.round_commits FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.round_play, public.round_commits TO service_role;

-- The round's start, in the transaction that begins it. It follows the room's own stamp while the round is on.
CREATE OR REPLACE FUNCTION public.note_round_play()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_stamped boolean;
BEGIN
  IF NEW.status <> 'in_progress' OR NEW.phase IS DISTINCT FROM 'puzzle' OR NEW.phase_started_at IS NULL
     OR (OLD.phase = 'puzzle' AND OLD.current_round = NEW.current_round AND OLD.phase_started_at = NEW.phase_started_at) THEN
    RETURN NULL;
  END IF;
  SELECT coalesce((s.puzzles_public -> (NEW.current_round - 1)) ? 'fairRev', false) INTO v_stamped
    FROM public.duel_secrets s WHERE s.duel_id = NEW.id;
  IF v_stamped IS NOT TRUE THEN
    RETURN NULL;
  END IF;
  INSERT INTO public.round_play (duel_id, game_index, round_number, started_at)
  VALUES (NEW.id, coalesce(jsonb_array_length(NEW.tournament_history), 0), NEW.current_round, NEW.phase_started_at)
  ON CONFLICT (duel_id, game_index, round_number) DO UPDATE SET started_at = excluded.started_at;
  -- Commits are working notes, kept two weeks for the review of a flagged match. A few old ones go with each new round;
  -- rows another room is removing are skipped, so a phase change never waits here.
  DELETE FROM public.round_commits c
   WHERE c.ctid = ANY (ARRAY(SELECT o.ctid FROM public.round_commits o
                              WHERE o.created_at < now() - interval '14 days' ORDER BY o.created_at LIMIT 500 FOR UPDATE SKIP LOCKED));
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.note_round_play() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS duels_note_round_play ON public.duels;
CREATE TRIGGER duels_note_round_play
  AFTER UPDATE OF phase, phase_started_at, current_round, status ON public.duels
  FOR EACH ROW EXECUTE FUNCTION public.note_round_play();

-- Stores one commit, timed from the round's start, while the round is on and the player still owes its answer.
-- p_latest: only the newest is kept (an arcade run's log grows, and its replay needs only the last). Otherwise at
-- most 300 of each kind a round and 2 million characters, far above what a phone sends.
-- False: nothing stored (the round is over, not theirs, or not a stamped one).
CREATE OR REPLACE FUNCTION public.commit_play(
  p_duel uuid, p_user uuid, p_round integer, p_seq integer, p_at timestamptz, p_answer text, p_kind text, p_latest boolean
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_game integer;
  v_slot integer;
  v_start timestamptz;
  v_ms integer;
BEGIN
  SELECT coalesce(jsonb_array_length(d.tournament_history), 0), p.player_slot, r.started_at INTO v_game, v_slot, v_start
    FROM public.duels d
    JOIN public.duel_players p ON p.duel_id = d.id AND p.user_id = p_user AND p.status <> 'left'
    JOIN public.round_play r ON r.duel_id = d.id AND r.game_index = coalesce(jsonb_array_length(d.tournament_history), 0)
                            AND r.round_number = d.current_round
   WHERE d.id = p_duel AND d.status = 'in_progress' AND d.phase = 'puzzle' AND d.current_round = p_round;
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  v_ms := greatest(0, round(extract(epoch FROM (p_at - v_start)) * 1000))::integer;
  IF p_latest THEN
    INSERT INTO public.round_commits (duel_id, game_index, round_number, player_slot, seq, at_ms, answer, kind)
    VALUES (p_duel, v_game, p_round, v_slot, 0, v_ms, p_answer, p_kind)
    ON CONFLICT (duel_id, game_index, round_number, player_slot, kind, seq)
      DO UPDATE SET at_ms = excluded.at_ms, answer = excluded.answer WHERE public.round_commits.at_ms <= excluded.at_ms;
    RETURN true;
  END IF;
  INSERT INTO public.round_commits (duel_id, game_index, round_number, player_slot, seq, at_ms, answer, kind)
  SELECT p_duel, v_game, p_round, v_slot, p_seq, v_ms, p_answer, p_kind
   WHERE (SELECT count(*) < 300 AND coalesce(sum(length(c.answer)), 0) + length(p_answer) < 2000000 FROM public.round_commits c
           WHERE c.duel_id = p_duel AND c.game_index = v_game AND c.round_number = p_round AND c.player_slot = v_slot AND c.kind = p_kind)
  ON CONFLICT DO NOTHING;
  RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION public.commit_play(uuid, uuid, integer, integer, timestamptz, text, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.commit_play(uuid, uuid, integer, integer, timestamptz, text, text, boolean) TO service_role;

-- Stores the attempts a player asks a verdict on (Strikeout, Swapword, Codebreaker, Safe Cracker, Word Thief), before the
-- verdict goes back. p_moves: every attempt so far, each ended by a comma, so one list extends another exactly when it
-- starts with it. A list that extends the last one kept, or repeats part of it (a retry), is accepted; one that goes back
-- on it is refused, unless p_any (Word Thief, whose wrong tries are counted one by one). One at a time per player.
CREATE OR REPLACE FUNCTION public.commit_moves(
  p_duel uuid, p_user uuid, p_round integer, p_at timestamptz, p_moves text, p_any boolean
) RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_last text;
  v_rows integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended('commit_moves:' || p_duel::text || ':' || p_user::text, 0));
  SELECT c.answer, c.seq INTO v_last, v_rows
    FROM public.round_commits c
    JOIN public.duels d ON d.id = c.duel_id AND c.game_index = coalesce(jsonb_array_length(d.tournament_history), 0)
    JOIN public.duel_players p ON p.duel_id = d.id AND p.user_id = p_user AND p.player_slot = c.player_slot
   WHERE c.duel_id = p_duel AND c.round_number = p_round AND c.kind = 'moves'
   ORDER BY c.seq DESC LIMIT 1;
  IF v_last IS NOT NULL THEN
    IF starts_with(v_last, p_moves) THEN
      RETURN true;
    ELSIF NOT p_any AND NOT starts_with(p_moves, v_last) THEN
      RETURN false;
    END IF;
  END IF;
  RETURN public.commit_play(p_duel, p_user, p_round, coalesce(v_rows, 0) + 1, p_at, p_moves, 'moves', false);
END;
$$;
REVOKE ALL ON FUNCTION public.commit_moves(uuid, uuid, integer, timestamptz, text, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.commit_moves(uuid, uuid, integer, timestamptz, text, boolean) TO service_role;
