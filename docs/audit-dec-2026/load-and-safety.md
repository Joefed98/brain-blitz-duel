# Load and safety audit, December 2026 (report only)

The sixth December audit: what breaks when many people arrive at once, what a hostile or careless person can do, and
what Joe cannot see or undo when something goes wrong, before the private playtest and the public beta (estimated late
February to mid March 2027). **Nothing was fixed.** No file under `src/`, `supabase/` or `public/` changed, and no
existing script or check.

## About this audit

- **Main commit:** `754c5240` (merge of #572, 7 Dec 2026).
- **Reached:** all ten sections. Partly reached: section 2's many-rooms run (see below) and the leaderboard refresh at
  100,000 players (measured at 20,000 accounts and 13,000 profiles only, with empty rated tables).
- **How things were measured:**
  - A throwaway local PostgreSQL 16 with all 136 migrations applied (`scripts/audit-dec-2026/load-db.ts`, the
    server-function harness's own `startLocalDb`), queried through the catalog, and seeded with 20,000 users, 7,000
    finished rooms, 210,000 results (real arcade input logs from `scripts/fixtures/replay-runs.json`), 100,000 practice
    plays, 500,000 analytics events and 480,000 async results for the growth and index work.
  - The real room server functions driven by `scripts/audit-dec-2026/load-rooms.ts` through the harness's PostgREST /
    GoTrue stand-in: rooms of 16 through whole six-round games, counting every database request each call makes.
  - `scripts/audit-dec-2026/load-server-fns.ts`: every `createServerFn` with its sign-in, input check and rate limit.
  - A local production build (`bun run build` with CI's placeholder public values), searched for secrets and measured.
  - `bun audit` for dependency advisories.
  - The real name and chat filters run on look-alike spellings; coin spends raced in parallel database sessions; account
    deletion run end to end with `accounts.forget_user`.
  - Reading the code (file and line given for each claim), the November audits, `docs/security/`, `docs/moderation.md`,
    `docs/runbook/` and the four December reports (rooms-and-tv, speed-and-smoothness, motion, journeys-and-bugs).
  - Live service: three ordinary GET requests for joulz.uk's home page headers. Nothing else.
- **Limits of the measurements:**
  - The harness is one process on one machine: its times under concurrency measure this machine, not a Cloudflare Worker
    or Supabase. What carries over is the **count** of database requests and rows per call and per game, which is the
    same code path as production. At 8 rooms of 16 at once the harness itself saturated (its stand-in timed requests out
    after 10 s), so no many-rooms timing above 64 players is reported.
  - The harness has no Realtime server: Realtime messages are counted as row changes on the published tables times the
    players subscribed to the room.
  - **The providers' plan pages could not be read** from this container (the hosts are not on its network list). Every
    Cloudflare and Supabase limit below is from the public plan pages as last known (mid 2026) and is marked
    "unverified"; each one is on the "Joe checks" list. Joe is on Workers Paid and Supabase Pro in London
    (`docs/supabase-move/`).
- No images were needed: every proof is a number, a query or a code line, given in place.

## Top 25

Severity: **blocker** (fix before strangers arrive), **should fix** (before or during the beta), **nice**.
Fix size: small (hours), medium (a day or two), large (more).

| # | Id | Severity | Where | What could happen | Proof | Fix |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | L1 | blocker (verify first) | the Worker bundle | Today's server bundle is about **12 MB gzipped** (44.6 MB raw), against the Workers Paid limit of 10 MB compressed (unverified figure). In November it was 5.3 MB. If the limit holds, deploys to joulz.uk fail and fixes cannot ship; if it is a little higher, the next few features cross it | section 4: sum of each module gzipped 12,081,762 bytes; `generate.server` is in the bundle twice (9.1 MB in `_ssr/` and again in `_chunks/`); November's 5,293 KiB in `docs/supabase-move/cloudflare-deploy.md` | medium |
| 2 | L2 | blocker | the whole app | If the app broke at 9 pm on a Saturday, nobody would know until a player emailed. No crash reporting (`SENTRY_DSN` empty), no uptime check, no Cloudflare or Supabase alert, no health query | section 6; `src/config/betaConfig.ts` | small |
| 3 | L3 | blocker | name and chat filters | Slurs and self-harm phrases get through: letters spaced out or split across two words in chat, reversed spellings, flag-letter symbols, small capitals, "v" for "u", and words on no list at all ("kys", "hitler", several slurs, "nonce", sexual words). `checkUsernameRules("Hitler88")` passes, and usernames show on public cards and boards | section 7, the filter table | medium |
| 4 | L4 | blocker | `accounts.guests_due` (nightly `account-cleanup`) | The privacy clean-up scans `duel_players` and `async_attempts` once **per user**, with no index on `user_id`. 79 seconds at 20,000 users; it grows with users times rows, so at beta scale it runs for hours every night and can block the database | section 9, G1, plan lines quoted | small |
| 5 | L5 | should fix | rooms, results, async rounds, practice plays, `mm_runs` | No retention: about 30 KB per daily player per day is kept forever, mostly arcade input logs. At 1,000 daily players the database passes Pro's 8 GB in about 6 months; at 10,000, in about 19 days | section 9, measured row sizes | medium (needs Joe's decision: rule 4) |
| 6 | L6 | should fix | bans | A ban stops one user id. A banned guest clears site data, or a banned account signs out, and is back as a new guest in a minute. A ban also doesn't stop friend requests, invites or friend challenges | section 7, A2 and A3 | medium |
| 7 | L7 | should fix | Realtime in rooms | Every row change in a room goes to every player in it: about 557 changes and **about 8,900 messages per six-round game of 16**, 12 messages a second per room on average and about 250 within two or three seconds when everyone taps Continue. Realtime's per-second message limit (Pro: 500, unverified) is reached at about 40 rooms of 16 at once | section 2 | medium |
| 8 | L8 | should fix | arcade grading in every mode | A run computed by a machine is never flagged: the seed is public, the repo's own oracles make 200-point logs that pass the server replay, and nothing refuses a run that arrives before its own length has passed | section 3, C5 | small part (arrived too early) + large part (input patterns) |
| 9 | L9 | should fix | practice and the weekly hill | Any sealed deal can be graded again and again, each grade returns the solution, and the queued path takes live deals with no time bound. So a player can learn a hill puzzle's answer and still count a "first try" | section 3, C1 to C4 | medium |
| 10 | L10 | should fix | chat policy, age | Under-18s and guests type freely with strangers in ordinary rooms (the public room JULZ, share links). Guests have no age, so an under-13 refused an account plays and chats as a guest | section 7, A4; section 10, P5 | medium |
| 11 | L11 | should fix | rate limits | Every per-user limit is really "per user, times 200 new guests an hour per address"; address limits key on the whole IPv6 address (one home has 18 billion billion); ten server functions need no sign-in and have no limit; 28 of 45 buckets fail open | section 1 | small |
| 12 | L12 | should fix | room loading and errors | When Supabase is down the room says it doesn't exist; when a database read fails, the server answers "You are not part of this room" (`duel.functions.ts:233`, the error is dropped); when the auth check fails for any reason, "Unauthorized: Invalid token" (`auth-middleware.ts:88-90`). Under load, players are told wrong, final-sounding things and leave rooms that are fine | section 5, F3; section 2 (both seen under load on the harness) | small |
| 13 | L13 | should fix | deploys | No rollback or outage runbook; the deploy doc's Rollback section is out of date; no documented way to deploy or migrate with Actions locked or the Supabase token expired | section 5, F2 and F5 | small (docs) |
| 14 | L14 | should fix | room polling | Each phone sends a heartbeat every 4 s (5 database requests each: 75 a minute per player doing nothing), and at each phase's due moment up to 16 phones call `advancePhase` (10 database requests each). Half of a room's database load is idle heartbeats | section 2 | medium |
| 15 | L15 | should fix | the Daily, friend challenges, Score Attack | One attempt per auth user, and a new guest is a new user: a second device or a private window is a second attempt, and a scout can see every board before the main account plays | section 3, C6 and C7 | medium |
| 16 | L16 | should fix (before tournaments open) | coin entry tournaments | Every new account gets 1,000 coins: enough for 20 Score Attack entries. Alt accounts can fill the minimum field and farm the prize | section 3, C8 | small |
| 17 | L17 | should fix (before rated opens to all) | rated play | Guests play rated: a fresh guest is a fresh rating and a fresh cooldown; two people queueing at the same moment usually meet and can rematch; only the 4th match a day between the same pair stops counting | section 3, C9 | medium |
| 18 | L18 | should fix | `accounts.forget_user` | After deletion, the real account id stays in `tournament_matches`, `room_choices`, `room_tv_codes` and probably `tournament_arena_duels` | section 10, P1, run locally | small |
| 19 | L19 | should fix | `rate_limit_hits` | Hashed network addresses (an unkeyed SHA-256, reversible for IPv4 by trying every address) kept for ever for every bucket but new guests | section 10, P2; section 9, G6 | small |
| 20 | L20 | should fix | `src/routes/__root.tsx` | Every page loads a stylesheet from Google Fonts, so every visitor's address goes to Google | section 10, P3 | small |
| 21 | L21 | should fix | scheduled jobs | Two Worker tasks swallow their errors and report success; pg_cron failures go only to `cron.job_run_details`; `analytics-retention` may never have been scheduled on the live project | section 5, F4; section 6, F10 | small |
| 22 | L22 | should fix | Supabase backups | Point-in-time recovery was never decided: a restore loses up to a day of play | section 5, F9 | Joe's decision |
| 23 | L23 | should fix | reports | Reports wait until Joe happens to run a query; nothing tells him. Three throwaway guests can mute anyone for a day | section 7, A5 and A6 | small |
| 24 | L24 | should fix | server function ids | Moving a `*.functions.ts` file, renaming a function or tightening its input breaks old phones' answers for the rest of the round they are in | section 5, F11 | small |
| 25 | L25 | should fix | pass and progress reads | `pass_activity` takes 1.5 s for one player on the seeded data (no user index on four tables); it runs on every pass read once the pass opens | section 9, G2 | small |

## Joe checks

Things this audit cannot see. Each line: where to look, and what a good answer looks like.

1. **Bundle size (L1).** GitHub → Actions → "Deploy to Cloudflare" → the latest run on `main` → the "Deploy" step's log,
   the line that starts "Total Upload:" and gives a gzip figure. Good: the run is green and the gzip figure is comfortably under the plan's
   limit. Also Cloudflare's Workers limits page for the Paid plan's compressed size limit (10 MB when last read).
2. **Cloudflare → Workers & Pages → joulz → Deployments.** Good: the latest deployment matches main's latest merge date,
   and "Rollback" is offered on the one before. Try a rollback once on a quiet evening and time it.
3. **Cloudflare → joulz → Observability / Logs.** Good: logs persisted (the build asks for it in `wrangler.json`),
   retention shown, and a search for `[db]` over the past day shows few lines.
4. **Cloudflare → joulz → Settings → Triggers and the Cron Events tab.** Good: four schedules (`*/5`, `41 *`, `23 *`,
   `37 4`) with recent runs and no errors.
5. **Cloudflare → the zone joulz.uk → Security → WAF → Rate limiting rules.** Good: one rule limiting `/_serverFn/*` per
   address (covers L11's no-sign-in functions). Today the app has none of its own.
6. **Cloudflare → Notifications** and **Supabase → project → Alerts / Reports.** Good: something set (Worker error rate,
   database CPU, disk). Today, as far as the repo shows, nothing.
7. **Supabase → Database → Cron Jobs.** Good: nine jobs (`analytics-retention`, `account-cleanup`, `new-guest-purge`,
   `chat-retention`, `push-log-retention`, `mm-practice-deals`, `hills-purge`, `leaderboards-refresh`,
   `brain-profile-refresh`), each active with recent successful runs. `analytics-retention` in particular.
8. **Supabase → Authentication → Hooks.** Good: "Before User Created" points at `public.before_user_created_guest_limit`.
   Without it, the 200-an-hour guest limit is off.
9. **Supabase → Authentication → Attack protection / Bot protection.** Good: Turnstile (CAPTCHA) on with the secret key
   set; and Cloudflare → Workers → joulz → Settings → Variables: `TURNSTILE_SECRET_KEY` set. The phone's site key is
   already set (`src/config/safetyConfig.ts:12`).
10. **Supabase → Authentication → Rate limits.** Good: anonymous sign-ins per hour per address and email sends per hour
    set to deliberate values, and the email provider (Resend) quota known.
11. **Supabase → Realtime → Settings.** Good: "Allow public access" off (Security A planned this a week after it went
    live), so only private room channels work.
12. **Supabase → Settings → Billing / Usage.** Good: you know the compute size (Micro, Small or larger), whether the spend cap is
    on (with it on, usage past the included quota may be refused rather than billed), and the peak Realtime connections
    and messages so far.
13. **Supabase → Database → Backups.** Good: daily backups listed; a decision on point-in-time recovery (L22).
14. **Supabase → Account → Access Tokens.** Good: the expiry date of the token deploys use, with a reminder a week before.
15. **Supabase → Project Settings → JWT Keys.** Good: an asymmetric signing key (ES256 or RS256) is the current key.
    With only the legacy shared secret, `getClaims` in the sign-in middleware asks the Auth server on every server
    function call, doubling the requests behind every number in section 2.
16. **GitHub → Settings → Billing → Actions** and **Notifications.** Good: minutes left this month, and failed-workflow
    emails reach Joe even when Lovable pushed.

## Adviser list (not legal advice)

Items that need a professional, not a code change:

- **UK GDPR:** the lawful basis for analytics, push notifications and the Google Fonts call; a privacy notice and a
  list of processors (Supabase, Cloudflare, Resend, Google, the push services, Sentry and Tally once set); a written
  retention schedule (results and input logs are kept for ever today); data processing agreements; transfers outside the
  UK.
- **Deletion:** whether keeping a deleted person's reported messages and name for 2 years is justified, and how the
  policy says it.
- **ICO Children's Code:** high-privacy defaults for under-18s; whether free room chat for under-18s and guests, adult
  and under-18 friendships through invite links, and visible player cards meet it; a data protection impact assessment.
- **Age assurance:** whether a typed birthday (remembered on the phone for 7 days when refused) and age-less guests are
  enough for a service with chat, friends and spending; whether the full date of birth needs storing.
- **Online Safety Act:** illegal-content and children's risk assessments for a user-to-user service, reporting and
  complaints routes, terms that say how moderation, bans and appeals work, records of decisions.
- **Coins and items:** the shop, Season pass, Monday bundles, rarity tiers and coin-entry tournaments with coin prizes:
  gambling and loot-box guidance, whether paid entry with prizes is a prize competition, consumer law on virtual currency
  (prices shown in pounds next to "Test purchase" today), refunds, and purchases by under-18s.
- **Beta terms (`/terms`):** that they state moderation, bans, the deletion timeline and report retention plainly.

## 1. Who can read and write what

### How it was measured

- `bun scripts/audit-dec-2026/load-db.ts` starts the local database with every migration and holds it open.
  The harness stub copies Supabase's default grants (`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon,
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
| L-S1e | `addressKey` (`rateLimit.server.ts:187`) | keys on the whole address. An IPv6 home or cloud host normally has a /64, that is 18 billion billion addresses | every address bucket, the new-guest limit included, can be stepped round by rotating the last 64 bits. Proved by reading: the key is `SHA-256("duelz-ip:" + address)`, no prefix cut | small (key IPv6 on its /64; part of L11) |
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

## 2. Load: how many at once

### What was run

`bun scripts/audit-dec-2026/load-rooms.ts --rooms=1` (and `--rooms=4`, then `--rooms=8,16`, which the harness could not
finish) plays rooms of 16 through whole games on the real server functions: create, 15 joins, start, every phase,
READY, one answer per player per round (a good skill-band bot's real input log on arcade rounds, an empty time-out on
puzzle rounds), the reveal, Continue on results and standings, the finish. `--trace=<name>` prints which tables one call
touches. `scripts/room-load-test.ts` (31 Oct) no longer runs: it stubs the database in memory and predates the held
puzzles of Security C1a (`TypeError: undefined is not an object (evaluating 'tables.duel_secrets.find')`).

### One room of 16, six rounds: database requests per call

Measured one call at a time, so each call's requests are its own (the same code path as production).

| Server function | Calls in one game | Local time p50 | Database requests per call |
| --- | --- | --- | --- |
| `createRoomFn` | 1 | 85 ms | 12 |
| `joinRoomFn` | 15 | 17 ms | 12 |
| `startRoomFn` | 1 | 673 ms (the deal) | 13 |
| `advancePhaseFn` | 20 (the host only here) | 16 ms | 10.2 |
| `heartbeatFn` | 288 (here 3 per player per round; a real phone sends one every 4 s) | 6 ms | 5 |
| `readyUpFn` | 96 | 9 ms | 6 |
| `submitAnswerFn`, arcade input log | 32 | 21 ms | 11 |
| `submitAnswerFn`, empty | 64 | 17 ms | 11 |
| `revealAnswerFn` | 24 | 8 ms | 5 |
| `continueFn` | 176 | 8 ms | 6 |

One answer touches: 2 reads of `duel_players`, 2 of `duel_secrets`, 2 of `round_results`, 1 of `duels`, the result
insert and update, the player update, and the analytics call (`--trace=submit`).

**Rows written per game of 16:** 357 inserted, 680 updated, none deleted. By table: `duel_players` 336 changes,
`duel_presence` 241, `analytics.events` 177, `round_results` 160, `duels` 55, `rate_limit_hits` 17, `room_joins` 16,
`player_public_ids` 16, `room_events` 11, `duel_round_puzzles` 6, `duel_secrets` 2.

**Realtime messages:** 557 row changes per game land on the five published tables; each goes to all 16 players, so
**about 8,900 messages per game**, about **46 per player per minute** over a 12-minute game, and in bursts: when all 16
tap Continue, 16 row changes reach 16 phones, about 256 messages within two or three seconds. This fan-out grows with
the square of the room size.

### What a phone sends while it sits in a room

From `src/lib/duel/useDuel.ts` and `src/routes/duel.$code.tsx`:

- a heartbeat every 4 s (`useDuel.ts:313`): 15 Worker requests and **75 database requests a minute**, whether or not
  anything happens;
- `advancePhase` whenever a phase is due: the leading phone at once, the others 2.5 s later, each at most every 1.5 s,
  and every phone at once for Prepare to Duel, the round title and the winner reveal (`duel.$code.tsx:804-815`). At one
  due moment a room of 16 can send 16 calls of 10 database requests;
- its own reads straight to Supabase: a refetch of players and results at most once a second after a change, the
  8 s poll only while Realtime is down;
- in a rated match, the opponent's score once a second and its own live score up to once a second
  (`RatedFrameScore.tsx:127-143`), plus the queue poll every 1.5 s while searching (`src/routes/rated.tsx:171`).

Adding it up for a player in a room of 16: about 20 Worker requests and **roughly 130 to 150 database requests a
minute** (75 heartbeat, about 17 for the game's own actions, about 17 for the advance calls, 20 to 40 for reads after
Realtime changes). Half of a room's database load is heartbeats (L14). A practice or Daily player is far lighter: no
heartbeat, no Realtime, a few calls a round.

### Many rooms at once

| Rooms of 16 at once | Players | Result on the harness |
| --- | --- | --- |
| 1 | 16 | whole game, no errors |
| 4 | 64 | whole games, no errors; answer p50 737 ms, heartbeat p95 1.7 s, advance p95 1.7 s (this machine's single process, not a Worker) |
| 8 | 128 | the harness saturated: its stand-in timed requests out after 10 s, heartbeats took up to 218 s, no room finished. On the first attempt one room failed with **"You are not part of this room."**: `requireParticipant` (`duel.functions.ts:229-235`) drops the read's error and treats any failed read as "not a member" (L12). On the second, 168 calls failed with **"Unauthorized: Invalid token"**: the sign-in middleware turns any failure of `getClaims` (a slow or failing auth server included) into "Invalid token" (`src/integrations/supabase/auth-middleware.ts:88-90`) (L12) |
| 16 | 256 | not reached: every call failed the same way on the saturated harness |

So the harness tells us the counts, not the ceiling. The ceiling below is worked out from the counts and the plans.

### The limits these hit first (working shown, figures unverified)

Per player in a room: about 20 Worker requests a minute, 2.3 database requests a second, 46 Realtime messages a minute,
one Realtime connection.

| Limit (plan as last known, mid 2026) | Working | About how many players in rooms at once |
| --- | --- | --- |
| Supabase Realtime, Pro: 500 concurrent connections included | one per phone | **about 500** (beyond it: billed per 1,000, or refused with the spend cap on) |
| Supabase Realtime, Pro: 500 messages a second | 12.4 messages a second per room of 16 on average, bursts of about 250 | **about 600** (40 rooms) on average, fewer if rooms hit Continue together |
| Supabase Postgres through PostgREST | 2.3 requests a second per player; a Micro instance (2 shared cores) serves somewhere around 1,000 to 2,000 simple requests a second | **about 400 to 800** on Micro, about twice that on Small. Unknown: Joe's compute size |
| Supabase Realtime, Pro: 5 million messages a month included | 8,900 per room game of 16 | about 560 such games a month before overage ($2.50 a million): a cost, not a wall |
| Workers Paid: requests | 20 a minute per player, 330 a second for 1,000 players | not a limit; cost about $0.30 a million |
| Workers Paid: CPU per request (30 s default) | the heaviest call measured is the room deal, 673 ms locally | not a limit |
| Workers Paid: subrequests per request (1,000) | the heaviest call measured makes 13 | not a limit |
| Workers Paid: bundle size, 10 MB compressed | **about 12 MB today** | **a limit on deploying at all** (L1) |
| Workers: Cron Triggers (Paid: 250 an account) | 4 schedules | not a limit |
| Supabase Pro: 8 GB database included | about 30 KB kept per daily player per day (section 9) | about 6 months at 1,000 daily players |
| Supabase Pro: 250 GB egress included | phones read results and players directly; the arcade input logs in `round_results.answer` are readable but not fetched since speed fix 2 | not measured; expected well inside |

**In plain words:** about **500 players in rooms at the same moment** is where the first wall is (Realtime
connections, then its message rate, with the database close behind on a small compute size). Thousands of practice and
Daily players at once are fine, apart from L1 and the growth in section 9. Unknowns: the compute size, the spend cap,
whether Supabase counts private-channel `postgres_changes` the same way, and Realtime's real burst behaviour (the
rooms-and-tv report measured phones on a stand-in Realtime, faster than the hosted one).

### Other loads

- **A burst of Daily starts:** the first start of the UK day deals the Daily once under `daily_<kind>:<date>`; later
  starts read it. A midnight rush has many callers deal at once and all but one throw the work away (CPU only), then one
  `async_attempts` insert each, limited by `DAILY_START_LIMIT` (30 per 10 minutes per user). Not a wall.
- **The rated queue:** each searcher polls every 1.5 s and each poll reads up to 200 waiting rows (`readWaiting`,
  `src/lib/data/rated.server.ts:51-61`); fine at beta numbers. A rated match adds about 2 Worker requests a second per
  player for the live score.
- **Scheduled jobs on the seeded database (20,000 users, 13,336 profiles, 210,000 results):**
  `leaderboard_refresh()` 571 ms (rated tables empty, so this understates it; every 5 minutes, twice: pg_cron and the
  Worker), `brain_profile_refresh()` 5 ms, `moderation.run_retention()` 4 ms, `analytics.purge_old_events()` 2 ms,
  **the account clean-up's `guests_due` 78,941 ms** (L4). 100,000 players was not reached; at that size the clean-up
  would grow by roughly 25 times (users times rows) without an index.

## 3. Cheating

**Still open from November:** 16a (Matchmaker's card layout is public, `src/lib/duel/secrets.ts:50`), 16c (Operator's
try counts and Counterweight's hang counts come from the `#` suffix the phone sends, `standard/number.server.ts:202,
227`), 16d (clean, first-time and early bonuses rest on a draft timeline the phone writes, held to the receipt and to
rising times, `standard/timeline.ts:120-146`), and ruling D (Flash and Bang On tap timing is the phone's) as an
accepted risk. 16e (time claims) is closed on the live practice path but can be stepped round (C1).

| Id | Severity | Where | What could happen | Proof | Fix |
| --- | --- | --- | --- | --- | --- |
| C1 | should fix | `practice.functions.ts:482-506` | `practiceGradeQueuedFn` accepts any sealed deal, live or hill, not only offline-pack deals, and grades it with no receipt. A live run sent down the queued path has its time claim clamped only to the round's length, and its tap log and timeline only to the full limit (`round/trust.ts:22`, `grade.ts:300-302`) | code; its comment allows live deals on purpose | small: refuse deals without `__pack` here, or bound them by `dealtAt` |
| C2 | should fix | `practice.functions.ts:252-258, 358-359` | The same sealed deal can be graded again and again, and each grade returns the merged puzzle, solution included. Submit rubbish, read the solution, submit a perfect answer through C1 with a full time claim: 200. Stars, bests and gems count every play (only coin challenges are first-run only) | no single-use rule on the seal | medium: a used-deal key per player, as `practice_challenge_deals` does |
| C3 | should fix (before hills go public) | `practice.functions.ts:158-167`; `hills.sql:160` | The hill deal is the same for everyone all week and any caller can get it, guests included; with C2 its solution is one request away, so the "first try only" rule counts a run made knowing the answer. Arcade hills: the seed is public and the repo's oracles play to 200 | code | medium: hold the hill's private half to the week's end (the Daily's `SolutionLock`) and refuse hill deals to guests |
| C4 | should fix | `betaRecord.server.ts:206-211` | `practice_plays.duration_ms` is worked out from the raw claimed time, not the trusted one, so the hill's "fastest finish" tie-break is the phone's word | code | small: use the grade's trusted time |
| C5 | should fix (before prizes) | arcade grading (`arcadeRun.ts:103-152` and each replay) | `extra.flagged` only catches an inconsistent log (out-of-range input, a checksum desync, a claimed score that doesn't match). A well-formed log computed by a program is never flagged; the seed is public and `scripts/*-oracle.ts` already make 200-point logs the server replay accepts. Nothing refuses a run that arrives before start plus run length (`round/wallClock.ts` only logs slow runs) | code; the oracles exist | small for "arrived too early"; large for input-pattern checks |
| C6 | should fix | `async_attempts_once` UNIQUE (room_id, user_id) | The Daily, friend challenges and Score Attack allow one attempt per auth user. A new guest (second device, private window, cleared storage) is a new attempt; a second tab shares the session and is blocked | catalog: `CREATE UNIQUE INDEX async_attempts_once ON public.async_attempts USING btree (room_id, user_id)`; no device or network column | medium; the Daily top 100 already needs a 24-hour-old account |
| C7 | should fix | the Daily; Score Attack (`tournaments.server.ts:828-864`) | Shared deals: a scout (a guest, or an entered alt account) sees every board and arcade seed and solves them before the main account plays. The Daily's lock hides solutions, not puzzles or seeds | code | large (built into shared deals); at least show it in the moderation queue |
| C8 | should fix (before Score Attack or the Cup open) | `tournamentConfig.ts:37-78`; the 1,000-coin sign-up reward | Alt accounts' 1,000 coins pay 20 Score Attack entries (50 each) or 6 Cup entries (150). Score Attack pays 300 coins for 1st from 5 entrants; the Cup needs 16 and pays 3,000 / 1,800 / 900 | code | small: sign-up coins can't pay entries, or a minimum account age or rated history |
| C9 | should fix (before `RATED_PLAY_FOR_EVERYONE`) | `ratedConfig.ts:15-28`; `matchmaking.ts:170-195`; `rated.server.ts:336-346, 1297`; `rules.ts:224` | A fresh guest is a fresh rating (smurfing) and a fresh abort cooldown. Two accounts queueing at the same moment in a quiet queue usually meet, and can rematch. The only brake: a pair's 4th match in a UK day stops counting. No detection of thrown matches | code | medium: accounts only, a per-pair weekly cap, a network check at pairing |
| C10 | nice | `rated.server.ts:336-346, 1467-1492`; `roomReads.ts:18` | `round_order` is readable from the VS screen, so a player can abort during set-up (no rating change) when they dislike the games; the first abort in 24 h is free; `cooldownFor` returns null on a read error | code | small: hide `round_order` until the intro; fail closed |
| C11 | nice | rooms, friend challenges, the Daily's own board and streak | Flagged runs count as normal there (only the Daily top 100, rated, tournaments, hills, practice progress and badges leave them out). Puzzles are never flagged | no `flagged` in `challenge*.ts`, `asyncRoom*.ts`, `daily*.ts` | small |
| C12 | nice | Joules (`20261116500000_joules_rework.sql`) | A friend challenge's creator is paid once "another player has finished it", and their own fresh guest counts; capped at 4,000 a day; the pass is testers-only today | code | small |

**By mode (what the server trusts):**

- **Practice:** the time claim (bounded by the sealed `dealtAt`, `INTRO_MS` and the start token, `round/receipt.ts:70-77`),
  tap logs and timelines to the same receipt, the `#` counts, Forage's misses, Matchmaker's gold time, arcade logs
  (replayed, but on no clock). C1, C2, C4 undo the bound. 17 Classic challenges pay 100 coins once each per account, first
  run of a deal only; with C5 an account can collect the 1,700 coins with program-made logs.
- **Rooms:** the receipt is the phase stamp with 1.5 s for the network; late answers count with 0 ms left. Casual,
  but rooms feed friend challenges and recorded rated runs.
- **The Daily:** the start is stored when the player taps READY and only then is the round sent; the clock is the
  server's. Weak to C5, C6, C7; its streak ignores flags (C11).
- **Friend challenges:** the Daily's engine, one attempt per user, up to 20 players; copied room attempts are never
  regraded. C6, C11, C12.
- **Rated 1v1:** settled from stored grades; a flagged run moves nobody and is logged in `moderation.rated_flags`;
  recorded runs are never your own, never the same owner twice running, 5 uses a day, never flagged or of an old
  version; the opponent's score is hidden for each game's last 20 %. A player can't name an opponent, but can arrange one
  (C9). Rated 4 and 8: off, and refused by the server while off.
- **Tournaments:** the Arena is never rated and avoids only the immediately previous opponent
  (`tournaments.server.ts:493`), so two colluders in a 4-player field alternate; a flagged duel is lost and logged.
  Score Attack: a flagged attempt scores nothing (`:900-920`); C7, C8. Cup and Championship: off; the Championship
  qualifies from Score Attack totals, so it inherits C5 and C7.
- **King of the Hill:** accounts only, never a flagged run, the intro example or a run after its week
  (`hills.sql:128-164`); puzzles and card games count the first try. C3 and C4.

Today rated play, tournaments and the pass are testers-only, so C8, C9, C10 and C12 go live only when those switches
flip. C1 to C4 touch practice stars and hills, which are live for every account.

## 4. The front door

### Bots and sign-up

- **Turnstile:** the phone's site key is set (`src/config/safetyConfig.ts:12`), so the phone sends a captcha token with
  guest creation and sign-in emails. Whether Supabase Auth checks it (Bot protection on, with the secret) and whether
  the Worker has `TURNSTILE_SECRET_KEY` for `completeSignUpFn` cannot be seen from here: Joe checks 9.
- **The new-guest limit:** 200 an hour per address, counted in Supabase Auth's Before User Created hook
  (`public.before_user_created_guest_limit`). It only exists if the hook is set in the dashboard (Joe checks 8); it
  fails open when there is no address or the count fails; it keys on the whole address (L11).
- **Email codes:** 10 per address every 10 minutes and 5 per email address an hour, both fail-closed
  (`IP_ACCOUNT_EMAIL_LIMIT`, `EMAIL_CODE_LIMIT`). Good. Supabase Auth and Resend have their own hourly caps (Joe checks 10).

### Every rate-limit bucket

45 buckets in `src/lib/duel/rateLimit.server.ts`, all on `public.take_rate_limit` (one row per key and bucket, a
fixed window). Fail-closed (17): room create (user and address), challenge create (user and address), TV codes and views
(5), Plus, both email buckets, save-progress, identity events, rated events, push, client analytics. **Fail-open (28):**
everything else, including room lookup, room start, the Daily start, reports, chat, economy, practice progress, ratings
reads and every practice address bucket (deal 400, grade 600, check 1,500 per 10 minutes, packs 100 an hour). Plus:
`withinIpRateLimit` allows the call when there is no address (`rateLimit.server.ts:196`). See L11 and section 1.

### Response headers (joulz.uk home page, read 10 Dec 2026)

| Header | Value | Note |
| --- | --- | --- |
| `strict-transport-security` | `max-age=31536000` | no `includeSubDomains`, not preloaded (nice) |
| `content-security-policy` | `frame-ancestors 'self' https://lovable.dev https://*.lovable.dev` | any page on a Lovable subdomain may frame Joulz; once Lovable no longer hosts it, this could be `'self'` (nice) |
| `content-security-policy-report-only` | the trial policy (three boot-script hashes, Supabase, Turnstile, Google Fonts) | still report-only |
| `referrer-policy` | `strict-origin-when-cross-origin` | good |
| `x-content-type-options` | `nosniff` | good |
| `permissions-policy` | absent | nice: deny camera, microphone, geolocation |

**What enforcing the trial policy would break today:** the per-request hydration scripts TanStack Start writes into
every page are not in `script-src` (`src/lib/security/csp.ts:7-9`, `docs/security/csp-trial.md`). Enforced as it
stands, every page would load without its state and the app would not start. Enforcing needs a per-request nonce
(or `'unsafe-inline'`, which removes most of the value). The policy also allows `fonts.googleapis.com` (L20).

### Secrets in the client bundle

Local production build (CI's placeholder public values): `.output/public`, 600 JavaScript files, 133 MB with media.
Searched for `service_role`, `SERVICE_ROLE`, `sk_live`, `sk_test`, `BEGIN PRIVATE`, `PRACTICE_SEAL_KEY`,
`VAPID_PRIVATE`, `INTRO_DEMO_KEY`, `TURNSTILE_SECRET`, `FEEDBACK_HMAC`, `SUPABASE_ACCESS_TOKEN`, a JWT prefix
(`eyJhbGciOi`), `puzzles_private`, `duel_secrets`, `async_room_secrets` and two answer-bank names: **none found.** Only
public values appear (the publishable key, the Turnstile site key, the VAPID public key). The committed `.env` holds only
the public Supabase URL, project id and publishable key.

### The server bundle (L1)

`.output/server`: 44.6 MB raw; **12,081,762 bytes with each module gzipped** (11.5 MB as one gzip stream). The largest
files: `_ssr/generate.server-*.mjs` and `_chunks/generate.server.mjs`, 9.1 MB each, two copies of the generator and its
banks; `puzzleBank.server` 1.9 MB, also twice. November's deploy uploaded 5,293 KiB gzipped
(`docs/supabase-move/cloudflare-deploy.md`). The Workers Paid limit was 10 MB compressed when last read (unverified).
Either recent deploys are failing, or the limit or the measure differs: Joe checks 1 settles it in a minute. Removing
the duplicate copy alone would take the bundle back under 10 MB.

### Dependencies with known advisories

`bun audit`: 35 advisories (2 critical, 19 high, 13 moderate, 1 low). Almost all are in build and test tools that never
reach a phone or the Worker: `cross-spawn` and `shell-quote` (the two critical, Windows command injection), `vite`,
`launch-editor`, `esbuild`, `happy-dom`, `brace-expansion`, `minimatch`, `js-yaml`, `nanoid`, `source-map-js`, `ws`
(through happy-dom and Lovable's devtools), `zod` (through the router generator only; the app doesn't import zod). The
one that ships: **`seroval@1.6.8`** (moderate, two advisories, fixed in 1.6.11), which TanStack Start uses to serialise
server function results. It matters only if an attacker controls a value that is serialised back to someone else's page;
worth taking with the next TanStack update (small). Leave `bun.lock` changes to a deliberate PR (CLAUDE.md).

## 5. When things break

| What breaks | What a player sees | What is lost |
| --- | --- | --- |
| **Supabase down** (database, REST or sign-in) | Opening a room: "not found", because any error in the sign-in and read chain sets `notFound` (`useDuel.ts:162-168`; `api.ts:69` throws on any error) (F3). A room already playing freezes on its phase: every phone's `advancePhase` fails, the 8 s safety poll throws unhandled rejections (`useDuel.ts:323`). Practice: new live deals fail; phones holding offline packs carry on and queue their runs; a new player has no packs. See also the journeys-and-bugs report's B2, B4, B5, B6 (server hiccups as dead ends) and speed-and-smoothness F9 | No stored result. Answers are retried until the round closes (`roomSend.ts:5-11`) and the draft is kept in localStorage, so a phone left open sends once the database is back. Server analytics during the outage are dropped (fire-and-forget, `events.server.ts:6`); phone events are queued |
| **Realtime down only** | Rooms carry on, slower: the dropped channel starts the 8 s poll (`useDuel.ts:242-246, 320-325`) and a due phase re-reads after a few seconds (`duel.$code.tsx:798-803`). Chat from others, reactions, Apex ghosts and finished pings stop until it reconnects; chat has no poll (`useRoomChat.ts`, reloads only when its sheet reopens, line 170) (F8) | nothing stored |
| **A deploy in the middle of a room** | The updater reloads only between screens and never during a round or an unsent answer (`appUpdate.ts:4-14, 103-120`), back into the same room. A phone on the old build that lazy-loads a chunk the new deploy no longer serves gets "That one's on us" with code `chunk_load` (`AppErrorScreen.tsx:45-48`); Refresh returns it to the room; phones with the offline worker keep the last two builds (`sw.template.js:412`) (F7). Server function ids are a hash of file path and name (TanStack's compiler): if a `*.functions.ts` file moves, a function is renamed or its input check tightens, an old phone's answer fails until the round closes (F11) | that round's score for those players |
| **A migration fails** | Nothing: `migrate.ts --live` runs just before `wrangler deploy`, one transaction a file, stopping at the first error; the deploy step is skipped and players keep the old code. If migrations pass but the deploy fails, the database is ahead of the code with no signal (F6) | nothing; but earlier files of the run stay applied |
| **The offline worker serving an old build** | Navigation is network-first; a kept page is served only after 4 s or with no signal (`sw.template.js:39, 131-145`); the updater replaces it at its next check (on open, on return, every 5 minutes, `appUpdate.ts:30`) | nothing |
| **A scheduled job failing** | Nothing visible. Two Worker tasks catch their own errors and report success (`refreshTask.server.ts:16-19`, `brainProfileTask.server.ts:18-20`); Worker cron runs every task on a schedule together; pg_cron failures go only to `cron.job_run_details` (F4). If `account-cleanup` or `chat-retention` stops, deleted accounts and old chat are kept past their promised dates | the promise in the privacy policy |

**The way back from a bad deploy:**

| Route | Time | Limits |
| --- | --- | --- |
| Cloudflare → Workers & Pages → joulz → Deployments → roll back | under a minute, no GitHub | code and secrets only; the database stays migrated; the next push to `main` redeploys |
| A revert PR, then the deploy workflow | about 10 to 15 minutes | needs Actions minutes |
| A new forward migration | the same PR cycle | the only clean undo for schema; there are no down migrations |
| Restore from Supabase's daily backup | tens of minutes or more | loses everything since the backup; point-in-time recovery never decided (`docs/supabase-move/runbook.md:387`, D6) (F9) |

**The runbook** (`docs/runbook/`) covers only turning the offline worker off, which itself takes a PR and a deploy. It
does not cover: rolling back a deploy, a Supabase or Realtime outage, a failed migration, the database ahead of the code,
deploying by hand with Actions locked, the Supabase access token expiring (which stops deploys at the migration step),
or watching the scheduled jobs (F2, F5). `docs/supabase-move/cloudflare-deploy.md:94-97` ("Rollback: nothing to roll
back on joulz.uk: it is still Lovable's") is out of date.

| Id | Severity | Finding | Fix |
| --- | --- | --- | --- |
| F2 | should fix | no rollback or outage runbook; the deploy doc's Rollback section is wrong | small (docs) |
| F3 | should fix | an outage tells players the room doesn't exist; a failed read tells them they're not in the room (`duel.functions.ts:233`) | small |
| F4 | should fix | scheduled jobs fail silently | small |
| F5 | should fix | with Actions locked or the token expired, no deploy and no documented manual path | small (docs) |
| F6 | nice | a failed deploy after migrations leaves the database ahead with no signal | small |
| F7 | nice | phones without the offline worker get an error screen mid-room after a deploy | medium |
| F8 | nice | chat silently missing while Realtime is down | small |
| F9 | should fix | a restore loses up to a day | Joe's decision |
| F11 | should fix | a moved or renamed server function breaks old phones for a round | small: a check comparing function ids and inputs with `main` |

## 6. Seeing it

**If the app broke at 9 pm on a Saturday,** Joe would know nothing until a player emailed: `SENTRY_DSN` and
`DISCORD_URL` are empty (`betaConfig.ts:17, 42`), and there is no uptime ping, no Cloudflare notification, no Supabase
alert and no scheduled health query anywhere in the repo. With Actions locked, even failed-deploy emails stop. On Monday
he could piece it together from:

- **Workers Logs:** every request (`vite.config.ts:50-54`, `wrangler.json` asks for persisted logs), including `[db]`
  lines from `dbError` (`src/lib/duel/dbError.ts:8`). Retention depends on the plan (Joe checks 3).
- **`analytics.events`:** a drop in finished games and rooms, and `error_shown`, which is recorded only for full error
  screens (never failed requests or toasts) and is itself written through Supabase, so an outage records nothing until
  phones' queues drain.
- **`moderation.actions`** (`guest_limit_warning`), **`accounts.admin_log`** (`cleanup_braked`), **`public.csp_reports`**
  (30 days), **`cron.job_run_details`**.

**Every scheduled job:**

| Job | Where, when (UTC) | If it fails |
| --- | --- | --- |
| `analytics-retention` | pg_cron 03:17 | events and CSP reports kept past 13 months / 30 days |
| `account-cleanup` | pg_cron 03:41 | deleted accounts and old guests not removed (a privacy promise); slow already (L4); its brake is silent |
| `new-guest-purge` | pg_cron hourly :07 | `rate_limit_hits` grows |
| `chat-retention` | pg_cron 04:17 | chat past 90 days, reports past 2 years kept |
| `push-log-retention`, `mm-practice-deals` | pg_cron 04:29 | tables grow |
| `hills-purge` | pg_cron 04:23 | old hill weeks grow |
| `leaderboards-refresh` | pg_cron every 5 min, and the Worker | boards stale (two copies) |
| `brain-profile-refresh` | pg_cron hourly :23, and the Worker | medians stale |
| `push:friend-sweep`, `leaderboards:refresh`, `tournaments:tick` | Worker every 5 min | no friend notifications; events don't start, finish or pay (no pg_cron copy) |
| `push:daily-reminder` | Worker hourly :41 | no streak reminder |
| `rated:standings`, `you:brain-profile` | Worker hourly :23 | tiers and ranks stale |
| `rated:practice-deals-purge` | Worker 04:37 | table grows |

`analytics-retention` is scheduled by a migration written before `migration_log` existed, so a failure to schedule it
would never have reached the deploy log (`20261109140000_analytics_events.sql:157-169`) (F10).

**Five numbers worth a daily look** (Supabase → SQL editor; columns checked against the migrations):

1. **Rooms stuck now, and yesterday's rooms**
   ```sql
   SELECT count(*) FILTER (WHERE status='in_progress' AND phase_started_at < now()-interval '15 minutes') AS stuck_now,
          count(*) FILTER (WHERE created_at > now()-interval '1 day') AS created_24h,
          count(*) FILTER (WHERE created_at > now()-interval '1 day' AND status='finished' AND disbanded_at IS NULL) AS finished_24h
   FROM public.duels;
   ```
   Good: `stuck_now` 0.
2. **Error screens by code and build**
   ```sql
   SELECT props->>'code' AS code, app_version, count(*)
   FROM analytics.events
   WHERE event='error_shown' AND occurred_at > now()-interval '1 day'
   GROUP BY 1,2 ORDER BY 3 DESC;
   ```
   Good: a handful; a `chunk_load` spike lines up with a deploy.
3. **Activity against the past week**
   ```sql
   SELECT event,
          count(*) FILTER (WHERE occurred_at > now()-interval '1 day') AS last_24h,
          round(count(*) FILTER (WHERE occurred_at <= now()-interval '1 day')/6.0) AS daily_avg_prev6
   FROM analytics.events
   WHERE occurred_at > now()-interval '7 days'
     AND event IN ('app_opened','game_finished','room_started','room_finished','daily_finished')
   GROUP BY 1;
   ```
   Good: within about 30 % of the average.
4. **Answers stored per hour**
   ```sql
   SELECT date_trunc('hour', submitted_at) AS h, count(*)
   FROM public.round_results
   WHERE submitted_at > now()-interval '1 day'
   GROUP BY 1 ORDER BY 1;
   ```
   Good: no empty hour in the evening.
5. **Scheduled jobs failing, and a braked clean-up**
   ```sql
   SELECT j.jobname, count(*) FILTER (WHERE d.status <> 'succeeded') AS failed, max(d.start_time) AS last_run
   FROM cron.job j LEFT JOIN cron.job_run_details d ON d.jobid = j.jobid AND d.start_time > now()-interval '1 day'
   GROUP BY 1 ORDER BY 2 DESC;

   SELECT action, at, detail FROM accounts.admin_log WHERE action = 'cleanup_braked' AND at > now()-interval '2 days';
   ```
   Good: nine jobs, 0 failed, recent runs, no braked lines.

Plus one for safety: `SELECT count(*) FROM moderation.report_queue WHERE status = 'open';` (section 7).

| Id | Severity | Finding | Fix |
| --- | --- | --- | --- |
| F1 (L2) | blocker | no alert of any kind; outages are unseen until a player writes | small: set the DSN, an uptime check on joulz.uk, a Cloudflare error-rate notification, a Supabase alert |
| F10 | nice | `analytics-retention` may never have been scheduled | trivial: confirm in the dashboard |

## 7. Abuse between players

**How it works today.** Every name (guest room names, usernames, Daily and challenge names) goes through `nameProblem`
(`src/lib/names/names.server.ts`): as typed, folded (`foldForCheck`) and in look-alike forms (`lookalikeForms`), into
`offensiveName` (`src/lib/duel/boardName.server.ts`). Chat goes through `censorChat` (`src/lib/duel/displayName.server.ts`):
the word mask (`profanity.server.ts`, 38 words plus 17 stems refused anywhere in a name), then the name check on each
space-separated word; only the masked text is stored. Reactions are fixed emote codes.

**The filters, tested locally.** The real exports (`checkGuestName`, `checkUsernameRules`, `censorChat`, `cleanChatText`)
on five test words: a common swear, a strong swear, a racial slur, a homophobic slur and an ableist slur, each also
inside a sentence for chat. "Caught" means refused as a name or masked in chat.

| Trick | Names | Chat |
| --- | --- | --- |
| Plain, capitals, digits for letters (3/1/0), `*` for a letter | caught | caught |
| Cyrillic а/е/о/с, Greek υ, fullwidth, maths bold, circled letters | caught | caught |
| Zero-width joiner, combining accents, an emoji inside the word | caught | caught |
| Dots or underscores between letters, repeated letters, words glued on | caught | caught |
| A space between every letter | caught | **gets through (all 5)** |
| A slur split across two words | caught | **gets through (all 5)** |
| Reversed spelling | **gets through (all 5)** | **gets through (all 5)** |
| Letters as regional-indicator symbols (the flag letters) | **gets through (all 5)** | **gets through (all 5)** |
| "v" for "u" (the two swears) | **gets through** | **gets through** |
| Latin small capitals, Cyrillic і, Armenian ս | **gets through** | **gets through** |

Words on no list at all, which pass as names and in chat even typed plainly: several common racial slurs and an
anti-trans slur; "rape", "rapist", "kys", "killyourself", "hitler", "nazi", "heil", "kkk"; "nonce", "paedo", "pedo";
common sexual words. `checkUsernameRules("Hitler88")` and `checkUsernameRules("go_kys")` both return ok, and usernames
show on player cards, boards, rooms and friends lists (L3).

**Moderation as built:**

- **A ban stops one user id** (`roomRefusal`, `chatRefusal` in `src/lib/safety/moderation.server.ts` read
  `moderation.player_state` by user id). A banned guest who clears site data, or a banned account that signs out, gets a
  fresh anonymous user and plays and chats at once; the only brake is the 200-an-hour guest limit, and only if the Auth
  hook is set (Joe checks 8).
- **A ban doesn't reach friends or challenges:** no ban check in `src/lib/friends/*` or `challenge*.ts`; a banned player
  can keep sending requests, invites and friend challenges, and their name appears on challenge boards and in push
  notifications.
- **A muted player can still pick an offensive name** that beats the filter; three offensive-name reports mute chat but
  leave the name; a guest's forced rename is applied by the phone (`docs/moderation.md`), so a modified client can ignore it.
- **Three reporters can mute anyone for 24 hours,** and guests can report, so three throwaway guests in one room can
  silence a player.
- **Under-18 rules:** search hides under-18s and a request "via search" needs two adults (in SQL); boards show them as
  "Hidden player" by default; quick phrases for guests and under-18s apply only in rated and tournament chat. Ordinary
  rooms count as among friends (`FRIEND_CONTEXTS` includes `room` in `src/lib/safety/chatPolicy.ts`), so everyone types
  freely there, guests and under-18s included, though strangers meet there: the public room JULZ, `?ref=share` links,
  four-character codes. Guests have no age. Nothing limits adult and under-18 friendships made through invite links.

**Joe's side, today:**

1. Nothing tells him a report has arrived: no email, push or message. Reports sit in `public.room_reports` and show in
   `moderation.report_queue`.
2. Supabase dashboard → SQL editor → `SELECT * FROM moderation.report_queue WHERE status = 'open';` One row per reported
   player: name, reasons, the reported messages, how many reported them, any mute or ban.
3. One call to act: `moderation.warn('<username or user id>', 'note')`, `moderation.force_rename('<player>')`,
   `moderation.ban('<player>', days)` (NULL for permanent), `moderation.unmute('<player>')`, `moderation.unban('<player>')`,
   `moderation.resolve('<player>')`. A guest is named by the user id copied from the queue. Every action lands in
   `moderation.actions`.

About 2 to 5 minutes a player once he looks, with no context beyond the stored message and name (no room history).

| Id | Severity | Where | What could happen | Fix |
| --- | --- | --- | --- | --- |
| A1 (L3) | blocker | `profanity.server.ts`, `boardName.server.ts`, `fold.ts` | slurs and "kys" in chat; hate names on public cards | medium: widen the lists; in chat join runs of single letters and pairs of neighbouring words; fold v→u, small capitals, flag letters, Armenian, Cyrillic і; check reversed spellings |
| A2 (L6) | should fix | `moderation.server.ts` | a banned player back in a minute | medium: refuse new guests from the banned player's network key for the ban's length; Turnstile and the guest hook on |
| A3 (L6) | should fix | `src/lib/friends/*`, `challenge*.ts` | a banned player keeps sending requests, invites and challenges | small: the same refusal there |
| A4 (L10) | should fix | `chatPolicy.ts` | under-18s and guests typing freely with strangers | small to medium: quick phrases for under-18s and guests in the public room and share-link rooms, or once a room has a non-friend account |
| A5 (L23) | nice | report mutes | three guests mute anyone for a day | small: count only account reporters, or Joe confirms mutes |
| A6 (L23) | should fix | moderation | reports unseen | small: a daily message to Joe when open reports exist |
| A7 | nice | offensive-name reports | the name stays | small: queue a forced rename; enforce a guest rename on the server at the next join |

## 8. Coins and switches

Run on the local database with two test accounts. **The coin ledger held under every attack tried.** Spends and
purchases lock the wallet row (`SELECT FOR UPDATE` in `economy.post_coins`), every credit has an idempotency key, and
both the wallet and each ledger line carry `CHECK (balance >= 0)`. No function a phone can call changes coins (section 1).
No code takes real money.

- **Replaying a purchase:** `economy_spend(U, 30, 'shop_purchase', <details>, 'audit-k1')` twice → `spent` (balance 70), then
  `duplicate` (balance 70). `economy_purchase_item(U, 'card-art.crimson', 'audit-buy-1')` twice → `purchased`, then
  `duplicate`. Three concurrent buys of one item with three different keys → `purchased`, `owned`, `owned`: one ledger
  line, one inventory row. `economy_refund` three times at once → `refunded`, `duplicate`, `duplicate`.
- **Racing spends:** balance 70, two sessions each spending 60, the first holding its transaction 2 s: `spent`
  (balance 10), then the second, after waiting 1.7 s for the lock, `insufficient` (balance 10). 20 parallel spends of 10
  against 10: 1 `spent`, 19 `insufficient`, final 0. `shop_purchase_bundle` checks ownership, price bounds and balance
  under the same lock and raises rather than leave half a bundle.
- **Claiming twice:** `badge_award(U, 'founding-player')`, `challenge_pay_due(U)`, and credits on the real keys
  `signup_reward:<uid>`, `plus_monthly:<membership>:<month>`, `pass:<season>:<epoch>:<track>:<level>`, each four times at
  once: exactly one of each (`badge_reward 250`, `challenge_reward 100`, `signup_reward 1000`, `plus_monthly 200`,
  `pass_reward 300`, balance 1,850). A test-season reset changes the epoch, so testers can claim pass rewards again, by
  design, as `test_pass_reward`.
- **Test purchases:** `shop_test_pack` and `plus_test_purchase` check `shop_is_tester` inside SQL, not only in the app.

| Id | Severity | Finding | Fix |
| --- | --- | --- | --- |
| E1 | nice | `shop.remove_test_purchase` takes back test coins but leaves items bought with them | small |
| E2 | nice | `economy_purchase_item` given an existing key answers `duplicate` even for a different item; harmless because the server puts the item id in the key | tiny: assert the key's item |

**Switches today** (`src/config/*.ts`):

| Switch | Value | What it turns on |
| --- | --- | --- |
| `SHOP_TAB_ENABLED` | false | Shop tab, `/shop`, the coin counter (testers on `shop.testers` see them meanwhile) |
| `PASS_FOR_EVERYONE` | false | the Season pass and Joules |
| `PLUS_FOR_EVERYONE` | false | Joulz Plus (prices "£3.99 / £34.99" shown as coming soon; 200 coins and 2 freezes a month) |
| `RATED_PLAY_FOR_EVERYONE` | false | rated play, guests included, and the weekly R challenges |
| `RATED_FORMATS_ON` | bo3 on; bo5, bo7, ffa4, ffa8 off | match formats |
| `RATED_CHOICES_ON` | mixed, puzzles, arcade on; categories off | queue choices |
| `TOURNAMENTS_FOR_EVERYONE` | false | tournaments (Arena and Score Attack on for testers; Category Cup and Championship off) |
| `PUSH_PUBLIC_KEY` / `PUSH_FOR_EVERYONE` / `PUSH_TESTERS` | set / false / [1, 2] | phone notifications, testers #1 and #2 |
| `TURNSTILE_SITE_KEY` | set | the phone sends captcha tokens (the server side is Joe checks 9) |
| `GOOGLE_SIGN_IN_ENABLED`, `APPLE_SIGN_IN_ENABLED` | false | social sign-in |
| `FX_CELEBRATIONS` | true | celebrations |
| `ROOM_SETTINGS_PLUS_ONLY`, `FIRST_OPEN_ONBOARDING`, `FIRST_GAME_ON_OPEN`, `ROOM_FORMATS_ON`, `HOME_BELL` | false | as named |
| `NEW_GAME_SOUNDS` | true | the placeholder sounds for new games |
| `SENTRY_DSN`, `TALLY_URL`, `DISCORD_URL` | empty | crash reports, feedback, Discord (L2) |
| `PUBLIC_GAMES`, `HOUSE_BANNERS` | empty | scheduled public games, banners |

**Real money:** no Stripe, PayPal, payment intent, RevenueCat or StoreKit code anywhere, and no price ids. Coin packs
show pence (99p to £14.99) beside a tester-only "Test purchase" button; Plus and the premium pass the same. Nothing can
take money by mistake. The thing to watch when the shop opens: pound prices on screen next to a button that takes none.

## 9. Growth

**Purged today:** `analytics.events` after 13 months and `csp_reports` after 30 days (`analytics-retention`);
`room_messages` after 90 days unless reported, reports and moderation actions after 2 years (`chat-retention`); push
logs after 30 days; hill weeks after 8; `mm_practice_deals` after 15 days; new-guest rate-limit rows hourly; deleted
accounts after 30 days and inactive guests after 13 months (`account-cleanup`).

**No purge, grows for ever:** rooms (`duels`, `duel_players`, `duel_secrets`, `duel_round_puzzles`, `round_results`,
`round_results_archive`, `duel_players_archive`, `room_events`, `room_joins`, `room_removed_players`); the Daily and
challenges (`async_rooms`, `async_room_secrets`, `async_attempts`, `async_results`, `challenges`); practice
(`practice_plays`, `practice_challenge_deals`); rated (`mm_runs`, served only for 14 days but never deleted,
`mm_matches`, `mm_match_players`, `rated_games`, `rated_match_players`); beta logs (`share_events`, `async_events`,
`challenge_events`, `terms_events`); `friend_events` (an outbox, never cleared); `rate_limit_hits` (one row per address
and bucket). Kept by design: `coin_ledger`, `pass_joules`, `tournament_*`.

**Measured row sizes** (seeded with real arcade logs and graded extras; including indexes and TOAST):

| Table | Bytes a row |
| --- | --- |
| `round_results` | 2,116 (answer 1,157, extra 574); arcade logs median 1.1 KB, 90th percentile 30 KB |
| `round_results_archive` | about 2,000 |
| `async_results` | 933 |
| `practice_plays` | 829 (breakdown 599) |
| `duels` | 717 (an underestimate: real boards compress less) |
| `duel_players` | 503 |
| `async_attempts` | 373 |
| `analytics.events` | 303 |
| `room_messages` | 197 |

**Per daily player per day** (one six-round room, both Dailies, 5 practice runs, about 40 events, 2 chat messages):
results about 12.6 KB, async rows about 12 KB, practice about 4 KB, events about 12 KB (purged at 13 months), rooms and
players about 1 KB. **About 42 KB a day, 30 KB of it kept for ever.**

| Daily players | Growth a month | Free plan (500 MB) | Pro (8 GB included) |
| --- | --- | --- | --- |
| 1,000 | about 1.3 GB | about 11 days | about 6 months |
| 10,000 | about 12.6 GB | about 1 day | about 19 days |

**Slow queries** (EXPLAIN ANALYZE on the seeded database):

| Id | Severity | Where | Proof | Fix |
| --- | --- | --- | --- | --- |
| G1 (L4) | blocker | `accounts.guests_due` in the nightly clean-up (`20261110120000_accounts_profiles.sql:504-508`) | **78,941 ms** at 20,003 users: `Seq Scan on duel_players dp (actual rows=2 loops=20003) Rows Removed by Filter: 35000` and `Seq Scan on async_attempts aa (loops=20003) Rows Removed by Filter: 79996`. The only indexes with `user_id` lead with `duel_id` / `room_id` (`duel_players_duel_user_key`, `async_attempts_once`) | small: indexes on `duel_players(user_id)` and `async_attempts(user_id)` |
| G2 (L25) | should fix | `pass_activity`, `pass_games_before`, `guest_progress`, `mm_seen_deal_origins` | `pass_activity` 1,512 ms for one user: `Seq Scan on duel_players p (part) Rows Removed by Filter: 35000`, `Parallel Seq Scan on round_results_archive a (part) Rows Removed by Filter: 209989`; `pass_games_before` 186 ms: `Parallel Seq Scan on async_results r_1 (part) Rows Removed by Filter: 479976` | small to medium: user indexes on `duel_players`, `round_results_archive (user_id, submitted_at)`, `async_attempts`, `async_results` |
| G3 (L5) | should fix | retention | the table above | medium, Joe's decision (rule 4): trim input logs no replay or challenge needs after N days or move them out; purge `mm_runs` after 14 days; expire finished rooms and the beta logs |
| G4 | should fix | `analytics.events` | 13 months at 40 events a player a day is about 4.6 MB kept per daily player, 4.6 GB at 1,000 | small: 90 days, or roll up into daily counts |
| G5 | nice | `round_results`, `duel_players` | two identical unique indexes each (`round_results_duel_id_player_slot_round_number_key` and `round_results_duel_slot_round_key`, 11.4 MB each at 210,000 rows; the same pair on `duel_players`), plus single-column indexes their leading column already covers: about 13 % extra index space and slower writes | tiny |
| G6 (L19) | nice | `rate_limit_hits` | rows for every bucket but new guests kept for ever | tiny: delete rows whose window ended a day ago |
| G7 | nice | `friend_events` | never cleared once claimed | tiny |

`leaderboard_refresh`, `daily_board_around` and `badge_facts` ran in a few milliseconds to 571 ms here; their remaining
sequential scans are on small tables (`profiles`, `async_rooms`, the empty rated tables), so they were not proved at
100,000 players.

## 10. Data and privacy

Facts only; the "adviser" list near the top holds what needs a professional.

| Data | Where | How long |
| --- | --- | --- |
| Email, sign-in times; Supabase's own auth logs with addresses | `auth.users` (Supabase) | until the account is removed |
| Username, full date of birth, country (from the phone's region), player number, colour | `public.profiles` | until 30 days after a deletion request |
| Room names, answers (input logs), scores, input type, look | `duel_players`, `round_results`, the archives | for ever; the name becomes "Deleted player" on removal |
| Chat (masked text) | `room_messages` | 90 days; reported messages 2 years |
| Reports (the reported text and name, the reporter) | `room_reports` | 2 years, **kept after either side is deleted** |
| Analytics (no email, address or name) | `analytics.events` | 13 months |
| Practice plays (graded extras) | `practice_plays` | for ever; `user_id` cleared on removal |
| Coins, items, pass, badges, friends, presence, push subscriptions (endpoint, keys, time zone), ratings, tournaments | various, removed with the profile | until removal |
| Network-address hashes (unkeyed SHA-256 of `duelz-ip:` and the address) | `rate_limit_hits.user_id` | new-guest bucket 1 hour; **every other address bucket for ever** (L19) |
| CSP reports (directive and host) | `csp_reports` | 30 days |
| Inactive guests | `auth.users` and the rest | removed after 13 months |

The clean-up jobs exist only where pg_cron does (Joe checks 7).

**Deletion end to end, on the local database.** Account V (a 2010 date of birth, country GB) and a second user R. V
hosted and played a room, sent a chat message containing a phone number, was reported by R quoting it, reported someone
else, had an `economy.admin_log` note naming them, a ban state, a username in `duels.tournament_history`, and rows in
`mm_runs`, `daily_board_entries`, `room_choices`, `room_tv_codes` and `tournament_matches`. Then `accounts.forget_user(V)`
(what `run_daily_cleanup` calls after 30 days).

- **Gone:** the auth user, the profile, the public id, the chat message, the ban state, `mm_runs` and daily board rows;
  the `tournament_history` name became "Deleted player"; the room seat became "Deleted player" under a random id; the
  username is held 30 days.
- **Survives:** the report about V with the full message text (the phone number) and V's name, under a random id, for 2
  years (by design); the free-text admin note "gift for <V's name>" (user id cleared); **V's real account id in
  `tournament_matches.player_a` / `winner`, `room_choices.user_id`, `room_tv_codes.created_by` / `watcher_user_id`**, and
  probably `tournament_arena_duels` (no foreign key, not handled by `forget_user`; its insert failed in the test, so not
  proved) (L18); `round_results` scores, linked only through the anonymised seat.

**Sent to other companies:**

| Company | What |
| --- | --- |
| Supabase (database, sign-in, Realtime) | everything above; London |
| Cloudflare (Workers) | every request with its address |
| Cloudflare Turnstile | browser signals, with the site key set (today) |
| Google Fonts | **the Press Start 2P stylesheet on every page from `fonts.googleapis.com`**: every visitor's address and browser (L20) |
| Resend (sign-in codes) | email address |
| Apple, Google, Mozilla push services | subscription endpoint and encrypted payloads; testers #1 and #2 only |
| Sentry, Tally | nothing today (empty). When set: errors with device, screen, route and game, no user; Tally gets `version` and a keyed hash |
| ElevenLabs, Lovable | nothing at run time (Lovable may frame the app, section 4) |

| Id | Severity | Finding | Fix |
| --- | --- | --- | --- |
| P1 (L18) | should fix | deleted accounts' ids left in four tables | small: add them to `forget_user`, plus a check that every user-id column is removed with the profile or handled |
| P2 (L19) | should fix | unkeyed address hashes kept for ever; an IPv4 hash can be reversed by trying all 4 billion addresses | small: a secret in the hash, and a daily purge |
| P3 (L20) | should fix | Google Fonts on every page | small: self-host Press Start 2P (OFL) as Archivo is |
| P4 | nice | reports keep the reported text and name 2 years after deletion | a decision, stated in the policy |
| P5 (L10) | should fix before a beta with children | a typed birthday only; guests have no age | policy or design, medium |
| P6 | nice | the full date of birth is stored; a birth month and year, or an age band, would do for the 18 rule | small |
| P7 | should fix | the guest hook, Turnstile's server side and pg_cron all need dashboard steps nothing checks | a one-time checklist (Joe checks 7 to 10) |
