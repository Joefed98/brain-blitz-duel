# Load and safety audit, December 2026 (report only)

The sixth December audit. Nothing was fixed: no file under `src/`, `supabase/` or `public/` changed, and no existing
script or check. Everything was measured on a throwaway local PostgreSQL 16 with all 136 migrations applied (the
server-function harness's own `startLocalDb`), on local builds and by reading the code. Nothing touched joulz.uk or the
live Supabase project.

**Status: in progress.** Sections are added one commit at a time; the top 25 and the lists are written last.

## Section 1. Who can read and write what

### How it was measured

- `bun scripts/audit-dec-2026/load-db.ts` starts the local database with every migration and holds it open.
  The harness stub copies Supabase's default grants (`ALTER DEFAULT PRIVILEGES ... GRANT ALL ON TABLES TO anon,
  authenticated`), so a table without row-level security would show up as readable.
- Catalog queries (`pg_class.relrowsecurity`, `pg_policies`, `has_table_privilege`, `has_column_privilege`,
  `has_function_privilege`, `pg_publication_tables`).
- `bun scripts/audit-dec-2026/load-server-fns.ts --csv` lists all 208 `createServerFn` exports with their sign-in
  middleware, their input validator and a hint of a rate limit (a name match that follows one call into a
  `*.server.ts` module, so it misses limits behind local helpers; every "no" in the table below was read by hand).

### The database: strong

| Measure | Result |
| --- | --- |
| Tables in `public` with row-level security on | 128 of 128 |
| Tables in other schemas (`accounts`, `analytics`, `economy`, `moderation`, `pass`, `plus`, `shop`, `tournaments`, `friends`, `leaderboards`, `migration_log`) | the schemas grant no USAGE to `anon` or `authenticated`, so unreachable from the API |
| Views phones can read | one, `catalogue_shop`, with `security_invoker = true` |
| Database functions in `public` | 198 (176 security definer) |
| Functions `anon` can call | 0 |
| Functions `authenticated` can call | 8, all security-definer helpers used inside policies (`is_duel_participant`, `my_duel_slot`, `duel_round_ended`, `room_game_index`, `can_read_room_chat`, `async_board_open`, `my_public_id`, `room_topic_allowed`) |
| Tables in the Realtime publication | `duels`, `duel_players`, `round_results`, `room_messages`, `duel_round_puzzles`, each with a restrictive "no client writes" policy and a participant-only read policy |
| Realtime broadcast | `realtime.messages` policies: read and send only on topics `room_topic_allowed` accepts (players still in the room) |

Columns phones can read on the tables that matter:

| Table | Hidden from phones | Readable, and by whom |
| --- | --- | --- |
| `duels` | `host_user_id` | everything else, by the room's players: `puzzles_public` is `[]` while a room started since Security C1a plays, `tournament_history` holds names |
| `duel_players` | `user_id` | names, colours, public ids, `last_seen_at`, by the room's players |
| `room_messages` | `sender_user_id` | text and names, by players still in the room |
| `round_results` | (none) | your own row at once; every other player's row, `answer` (input logs and tap logs) and `extra` included, once the round has ended |
| `async_rooms` | `seed`, `round_order`, `puzzles_public`, `created_by` | the Daily rows' window columns, by anyone signed in |
| `async_attempts` | `user_id`, `started_at` | display name, colour, scores, by anyone signed in while the board is open |
| `profiles` | (none) | your own row only, `date_of_birth` included |
| `friend_requests`, `friendships`, `player_blocks` | every column | nothing (Security C3) |

No account id, email, answer, solution or seed of another player is readable by a phone, with two small exceptions
listed as findings below (L-S1a, L-S1b). This is a clear improvement on the November state and needs no work before
the beta.

**One fact to keep in mind for everything below:** `authenticated` is not "a person with an account". Every guest is
a Supabase anonymous sign-in and so has the `authenticated` role. Any rule that says "signed in" means "anyone who
opened the app".

### Server functions

208 server functions: 185 require a signed-in caller (`requireSupabaseAuth`), 3 take an optional one (the TV pages),
20 take none. 151 check their input with `src/lib/validate.ts`, 7 with a hand-written check, 50 have no input
validator (42 of those take no input at all; the other 8 are the no-sign-in reads below).

Rate limits: `src/lib/duel/rateLimit.server.ts` holds 45 buckets. Each is a counter row in `public.rate_limit_hits`
keyed by a user id, or by a SHA-256 of the caller's address (`cf-connecting-ip`). 17 buckets are marked `failClosed`;
the other 28, and every address bucket for practice, **let the call through when the counter fails**
(`withinRateLimit`, `rateLimit.server.ts:154-171`). `withinIpRateLimit` also lets the call through when there is no
address (`rateLimit.server.ts:196`).

### The ones that fall short

| Id | Where | What falls short | What could happen | Size |
| --- | --- | --- | --- | --- |
| L-S1c | `appVersionFn`, `serverTimeFn`, `dailyStatusFn`, `challengeStatusFn`, `getCatalogue`, `getAvatarOptions`, `getIntroDemoFn`, `dailyPlayedTodayFn`, `earlyAccessFn`, `ratedMultiSizesFn` | no sign-in, no rate limit; six of them read the database (`getIntroDemoFn` returns a stored demo log; `getCatalogue` 110 catalogue rows) | one script can call them as fast as the Worker answers. Each call is a billed Worker request and one or more database reads. Nothing in the app slows it; only Cloudflare's own DDoS layer and any WAF rule Joe has set (unknown, see "Joe checks") | small (an address bucket each, or one Cloudflare rate-limit rule on `/_serverFn/*`) |
| L-S1d | every per-user bucket (45 buckets, e.g. `START_ROOM_LIMIT`, `REPORT_LIMIT`, `ECONOMY_LIMIT`, chat) | keyed by user id, and a new user id costs nothing: Supabase anonymous sign-in, held only by the new-guest limit of 200 an hour per address | every per-user limit is really "per user, times 200 an hour per address". For example 20 reports per 10 minutes becomes 4,000 an hour from one address | small to medium (pair the user buckets that matter with an address bucket, as room create already does) |
| L-S1e | `addressKey` (`rateLimit.server.ts:187`) | keys on the whole address. An IPv6 home or cloud host normally has a /64, that is 18 billion billion addresses | every address bucket, the new-guest limit included, can be stepped round by rotating the last 64 bits. Proved by reading: the key is `SHA-256("duelz-ip:" + address)`, no prefix cut | small (key IPv6 on its /64; see L4 in section 4) |
| L-S1f | 28 of 45 buckets and every address bucket | fail open | when the database is slow or failing, the limits switch themselves off exactly when the database most needs them. Correct for availability, but it should be a decision, not a default | small (decide per bucket) |
| L-S1a | `round_results.answer` | every player in a room can read every other player's full answer (arcade input logs, tap logs, word lists) once the round ends | not a leak of a secret (the round is over), but it is a few KB per player per round that a phone never needs (speed fix 2 already stopped fetching it) and lets anyone copy a winner's input log for a replay study | small (column grant) |
| L-S1b | `profiles.date_of_birth` | readable by its owner through the API | the owner only; noted because it is the one piece of special data a phone can read. Fine as it is | none needed |

Rate-limit coverage in numbers: of the 185 signed-in functions, 111 have no limit in the handler or the first server
function it calls. Most are reads of the caller's own data (wallet, loadout, badges, pass), which are cheap but each
one is a Worker request plus database work, and with L-S1d every one of them can be called by thousands of guests.
That is a load question more than a safety one; section 2 puts numbers on it.

Earlier findings this does not repeat: security fixes H1, M2, M4 to M7, L1 to L13 (7 Nov 2026), Security A (private
Realtime channels), C1a (held puzzles), C1b and C3 (public ids). All were re-checked above where the catalog shows
them, and hold.
