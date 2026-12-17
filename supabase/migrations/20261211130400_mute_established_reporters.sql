-- The automatic chat mute counts only established reporters (load and safety audit L23, Joe's decision of 11 Dec
-- 2026): an account, or a guest whose sign-in is more than 24 hours old. Three throwaway guests made a minute ago no
-- longer mute anyone; their reports are still stored, counted per day as before, and shown in moderation.report_queue
-- and the daily ops notice. Non-destructive: it replaces one function; no report changes.

CREATE OR REPLACE FUNCTION public.file_room_report(
  p_duel_id uuid, p_message_id uuid, p_reporter_user_id uuid, p_reported_user_id uuid, p_reason text,
  p_message_text text, p_reported_name text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, moderation
AS $$
DECLARE
  v_reason text := coalesce(p_reason, 'abusive_chat');
  v_day date := (now() AT TIME ZONE 'Europe/London')::date;
  v_state moderation.player_state%ROWTYPE;
  v_counts boolean := false;
  v_id uuid;
  v_since timestamptz;
  v_reporters integer;
  v_muted boolean := false;
BEGIN
  IF v_reason NOT IN ('offensive_name', 'abusive_chat', 'cheating') THEN
    RAISE EXCEPTION 'file_room_report: unknown reason %', v_reason;
  END IF;
  IF p_reported_user_id IS NOT NULL AND p_reported_user_id IS DISTINCT FROM p_reporter_user_id THEN
    -- Every report about one player goes through their state row's lock, so two at once count once.
    v_state := moderation.state_for_update(p_reported_user_id);
    v_counts := NOT EXISTS (
      SELECT 1 FROM public.room_reports
       WHERE reporter_user_id = p_reporter_user_id AND reported_user_id = p_reported_user_id
         AND uk_day = v_day AND counts);
  END IF;
  INSERT INTO public.room_reports
    (duel_id, message_id, reporter_user_id, reported_user_id, reason, message_text, reported_name, uk_day, counts)
  VALUES (p_duel_id, p_message_id, p_reporter_user_id, p_reported_user_id, v_reason,
          left(p_message_text, 500), left(p_reported_name, 64), v_day, v_counts)
  RETURNING id INTO v_id;

  IF v_counts AND v_reason IN ('abusive_chat', 'offensive_name')
     AND (v_state.muted_until IS NULL OR v_state.muted_until <= now()) THEN
    v_since := greatest(now() - interval '24 hours', coalesce(v_state.muted_at, '-infinity'),
                        coalesce(v_state.mute_lifted_at, '-infinity'));
    -- Only established reporters count (Joe, 11 Dec 2026, audit L23): an account, or a guest signed in over a day
    -- ago, judged now. Every report is still stored and shown in Joe's queue.
    SELECT count(DISTINCT r.reporter_user_id) INTO v_reporters
      FROM public.room_reports r
     WHERE r.reported_user_id = p_reported_user_id AND r.counts
       AND r.reason IN ('abusive_chat', 'offensive_name') AND r.created_at > v_since
       AND (EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = r.reporter_user_id)
            OR EXISTS (SELECT 1 FROM auth.users u WHERE u.id = r.reporter_user_id AND u.created_at <= now() - interval '24 hours'));
    IF v_reporters >= 3 THEN
      UPDATE moderation.player_state
         SET muted_until = now() + interval '24 hours', muted_at = now(), updated_at = now()
       WHERE user_id = p_reported_user_id;
      PERFORM moderation.log('auto_mute', p_reported_user_id, v_id,
                             jsonb_build_object('reporters', v_reporters, 'hours', 24), 'system');
      v_muted := true;
    END IF;
  END IF;
  RETURN jsonb_build_object('id', v_id, 'counts', v_counts, 'muted', v_muted);
END;
$$;
REVOKE ALL ON FUNCTION public.file_room_report(uuid, uuid, uuid, uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.file_room_report(uuid, uuid, uuid, uuid, text, text, text) TO service_role;
