-- L6 (load and safety audit, Dec 2026): a ban stopped one user id, so a banned guest who cleared site data (or a
-- banned account that signed out) came back as a new guest in a minute. Additive and idempotent: one table and two
-- service-role functions; no stored row, policy or grant elsewhere changes (rule 4).
--
-- How a banned player who comes back as a new guest is recognised: whenever the server sees a request from a banned
-- player (opening the app, which reads their notices, or trying a room, chat, rated play or a challenge), it notes the
-- network key of that request beside their ban: the same key the new-guest limit already uses (public.network_key,
-- the first 16 bytes of SHA-256('duelz-ip:' || address) as a uuid; the address itself is never stored). The key is kept
-- for the ban's length, at most 7 days, and only while the ban stands. A guest (no account) whose request comes from a
-- noted key is refused rooms, chat, rated play and challenges with its own message; Practice and offline play keep
-- working, and accounts on that network are never refused by it. Nothing new is stored about anyone else: no address,
-- device id or link from a new guest to the banned one.

CREATE TABLE IF NOT EXISTS moderation.banned_networks (
  network_key uuid NOT NULL,
  -- The banned player whose ban this follows (an unban, or the ban running out, ends it at once).
  user_id uuid NOT NULL,
  until timestamptz NOT NULL,
  noted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (network_key, user_id)
);
CREATE INDEX IF NOT EXISTS banned_networks_until_idx ON moderation.banned_networks (until);
ALTER TABLE moderation.banned_networks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON moderation.banned_networks FROM PUBLIC, anon, authenticated, service_role;

-- Notes the network key of a request from a player who is banned now (does nothing for anyone else), for the ban's
-- length but at most 7 days, and drops every noted key that has run out. Answers whether a key was noted.
CREATE OR REPLACE FUNCTION public.moderation_note_banned_network(p_user_id uuid, p_network_key uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, moderation
AS $$
DECLARE
  v_until timestamptz;
BEGIN
  DELETE FROM moderation.banned_networks WHERE until <= now();
  SELECT least(s.banned_until, now() + interval '7 days') INTO v_until
    FROM moderation.player_state s
   WHERE s.user_id = p_user_id AND s.banned_until > now();
  IF v_until IS NULL OR p_network_key IS NULL THEN
    RETURN false;
  END IF;
  INSERT INTO moderation.banned_networks (network_key, user_id, until)
  VALUES (p_network_key, p_user_id, v_until)
  ON CONFLICT (network_key, user_id) DO UPDATE SET until = greatest(moderation.banned_networks.until, EXCLUDED.until);
  RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION public.moderation_note_banned_network(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.moderation_note_banned_network(uuid, uuid) TO service_role;

-- Whether a caller is a guest (no account) on a network noted for a ban that still stands (never their own).
CREATE OR REPLACE FUNCTION public.moderation_network_banned(p_user_id uuid, p_network_key uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, moderation
AS $$
  SELECT p_network_key IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.user_id = p_user_id)
     AND EXISTS (
       SELECT 1
         FROM moderation.banned_networks n
         JOIN moderation.player_state s ON s.user_id = n.user_id
        WHERE n.network_key = p_network_key
          AND n.until > now()
          AND s.banned_until > now()
          AND n.user_id <> p_user_id);
$$;
REVOKE ALL ON FUNCTION public.moderation_network_banned(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.moderation_network_banned(uuid, uuid) TO service_role;
