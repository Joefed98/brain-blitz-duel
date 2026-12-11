-- B1 (journeys audit, Dec 2026): the Daily, friend challenges and Score Attack refused names of 15 or 16 letters.
-- Idempotent and safe to apply at any time.
--
-- 20261021130000 made async_attempts.display_name CHECK (char_length BETWEEN 1 AND 14), the room name limit of the
-- time. Guest names and usernames go to 16 code points since 10 Nov 2026 (GUEST_NAME_MAX, src/lib/names/username.ts),
-- so 42 % of generated guest names ("Radiant Star 61") and every 15–16-letter username broke the insert, which the
-- phone showed as "Can't reach us". This widens the check to 16, the one name limit everywhere a name is stored
-- (char_length counts code points, as GUEST_NAME_MAX does). No stored row changes (rule 4): every existing name is
-- already 1–14. RLS and grants are unchanged. scripts/name-length-check.ts proves it and fails if GUEST_NAME_MAX ever
-- outgrows the bound here.

ALTER TABLE public.async_attempts DROP CONSTRAINT IF EXISTS async_attempts_display_name_check;
ALTER TABLE public.async_attempts
  ADD CONSTRAINT async_attempts_display_name_check CHECK (char_length(display_name) BETWEEN 1 AND 16);
