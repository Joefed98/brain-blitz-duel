-- L4 (load and safety audit, Dec 2026): the nightly account clean-up's accounts.guests_due looks up each anonymous
-- user's latest room seat, Daily or challenge attempt and room presence. duel_players, async_attempts and
-- duel_presence had no index that leads with user_id (theirs lead with duel_id / room_id), so each of the three
-- sub-queries scanned its whole table once per user: 79 s at 20,000 users on the audit's seeded copy, growing with
-- users times rows. These indexes make each a lookup. room_joins and practice_plays already have one
-- (room_joins_user_idx, practice_plays_user_idx).
--
-- Indexes only: no row, function, policy or grant changes (rule 4). Idempotent. A plain CREATE INDEX (migrate.ts
-- runs each file in a transaction, so CONCURRENTLY is not possible) holds writes on each table for the build's
-- length, a moment at today's sizes. scripts/guest-cleanup-index-check.ts proves the plan and times it.

CREATE INDEX IF NOT EXISTS duel_players_user_idx ON public.duel_players (user_id);
CREATE INDEX IF NOT EXISTS async_attempts_user_idx ON public.async_attempts (user_id);
CREATE INDEX IF NOT EXISTS duel_presence_user_idx ON public.duel_presence (user_id);
