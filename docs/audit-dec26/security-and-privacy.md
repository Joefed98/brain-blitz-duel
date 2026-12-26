# Joulz security and privacy review · 26 December 2026

**Release recommendation — hold open registration for strangers until the must-fix controls below have evidence.** The most consequential product decision is who counts as a friend. A room can be public or reached from a shared result, while the chat policy treats a room as a trusted group. Decide the audience on the server before enabling free text.

Reviewed `claude/gameplay-batch-dec22` at `580bb7eefa3ff1f4bf2b941aaf76115231608e38`. This is a defensive review of data handling, declared access, production output and existing local regression tests. No live application, provider account, user data, external delivery or attack simulation was used. No app changes. The checks below describe how to verify a control with synthetic fixtures. They do not establish exploitability or certify every path.

**Must fix before strangers** means require a change or evidence of equivalent enforcement before launch. **Should fix** means put an owner and date on the improvement. **Minor** means maintenance with limited direct privacy impact. A passing test applies only to its fixtures. Appendix A records table, column, policy and routine metadata. Appendix B indexes every literal TanStack server function with a review criterion. It does not prove every helper or SQL routine implements that criterion.

## What reaches a phone

| Audience | Data needed | Boundary to preserve |
|---|---|---|
| Signed out | Public catalogue, examples, clock and build information | No account records. TV reads require a distinct display credential. |
| Anonymous Auth guest | Own guest progress and permitted public content | Supabase puts guests in authenticated. Check account status and age separately. |
| Prospective joiner | Minimal lobby state and availability | A four-character code locates a room. Admission must precede roster, chat, puzzle or history access. |
| Active player | Public seat fields, released puzzles, own submission status, chat and permitted results | No account IDs for other seats, private deals, future solutions or opponents’ in-progress inputs. |
| Host | Current room management | Host authority adds no right to early results, private profiles or another seat’s inputs. |
| TV | A filtered display, public cards and eligible replay | No player actions, account IDs, chat history or private answer payloads. |
| Former member | Only deliberately retained personal history | End room subscriptions, presence, reactions and new reads according to removal policy. |

The local catalogue shows RLS enabled on all 132 public tables. The client gets selected columns on duels and duel_players. The submitted_round field is a progress signal. The intended round_results policy distinguishes a player's own slot from an ended round. The service-role client in `src/integrations/supabase/client.server.ts` bypasses RLS, so server responses need independent audience checks. In particular, checking that a view hides a field says nothing about the underlying table, a broadcast or a replay.

## Decisions and verification

### 1. Separate public rooms from trusted chat — must fix before strangers

**Evidence and impact.** `src/lib/safety/chatPolicy.ts` includes room in FRIEND_CONTEXTS. `src/config/publicGames.ts` describes a persistent public room. The room policy permits typing by guests and under-18s. The stranger policy uses quick phrases for guests, minors and unknown age. A code or a shared invitation establishes no friendship. Free text can carry personal contact details or harassment even after profanity filtering.

**Change.** Store a room audience. Default public, shared and unknown groups to the stricter policy. Apply it to delivery as well as composition. Require mutual friendship for any exception and recalculate on join, block and departure. Make mute and report available to the recipient.

**Verify.** 1. Seed private, public and mixed-age rooms. 2. Compare the server's permitted message types for each age and relationship. 3. Confirm adding an unknown participant immediately changes permissions for existing participants.

### 2. Make database permissions explicit — must fix before strangers

**Evidence and impact.** Appendix A records multiple applicable policies on duels, duel_players, room_messages and round_results. The ALL rules include a true USING condition and false write check. PostgreSQL combines permissive rules with OR. A false write check alone cannot establish read isolation. The harness also supplies broad default grants, including administrative privileges on intro_demos. Local metadata cannot establish the deployed API’s effective reach. The data at stake includes other rooms’ membership, messages and submitted answers.

**Change.** Remove blanket permissive policies in favor of operation-specific rules and revoke surplus grants at table, column and default-privilege level. Allow public example reads only. Keep solution and archive tables server-only. Restrict definer routines to required callers with fixed search paths. Review views for invoker semantics. Keep writes through narrowly scoped operations except deliberately allowed own preferences.

**Verify.** 1. Prepare a signed-out role, guest, two players, unrelated account and removed member in isolated fixtures. 2. Compare expected projections in lobby, play, reveal and rematch for table, view, RPC and Realtime under actual API roles. 3. Require zero unrelated rows, zero early opponent answers and unchanged protected rows after disallowed operations. Include old rows, pending deletion and column-level grants. Repeat against a sanitized copy of deployed permissions. No cross-room disclosure was reproduced in this review.

### 3. Make removal and display access expire together — must fix before strangers

**Evidence and impact.** `src/lib/duel/{roomCode,duel.functions,chat.functions}.ts`, `src/lib/tv/{tv,tv.functions}.ts` and `src/lib/share/roomShare.ts`. Room codes are four characters. A seated player can obtain the room's six-character TV credential. It lasts 12 hours including Play again. Three display reads accept optional authentication. A shared screen can outlast the group that paired it. Local room and TV tests passed for their authorization and reveal fixtures.

**Change.** Treat the room code as a locator. Offer host approval or invite-only admission, room lock and explicit screen disconnect. Bind the caller to the active seat and game generation on each mutation. Require current host for settings, start, mute, kick and disband. Serialize conflicting decisions. Revoke viewer credentials and topic access on disconnect or audience change. Display mode must never confer a seat.

**Verify.** 1. Create a synthetic host, player and TV. 2. Exercise a host change, removal, reconnect, rematch and disband in the normal lifecycle. 3. Confirm old subscriptions stop, observers cannot write, only one active owner occupies a seat and every screen observes the same release deadline.

### 4. Confirm logout before showing guest state — must fix before strangers

**Evidence and impact.** `src/integrations/supabase/client.ts` enables persistence and refresh. `src/lib/account/accountApi.ts:148–166` attempts push cleanup, awaits signOutDevice and publishes guest state. `auth.ts:159–163` returns an outcome that this caller discards. A failed local sign-out can leave visible state inconsistent with session state. A shared phone could continue showing the prior user's data or notifications.

**Change.** Handle the returned outcome. Lock private UI until local session removal is confirmed, coordinate tabs and invalidate subject-specific caches. Persist a retry for failed push unlinking without keeping tokens in logs. Clearly distinguish this-device logout from global revocation.

**Verify.** 1. Use two synthetic accounts in one browser profile. 2. Simulate offline logout and a failed subscription deletion using the existing stand-ins. 3. Reload, reconnect and switch users. Require no previous identity, queued private action, notification or automatic restoration.

### 5. Make moderation and cost controls reliable during outages — must fix before strangers

**Evidence and impact.** `src/lib/safety/moderation.server.ts` documents permissive behavior on read failures. `src/lib/duel/rateLimit.server.ts` distinguishes normal and failClosed counters and a missing-function exception. A degraded control can affect bans, mutes, mail spend, CPU and row growth precisely when the database is under pressure. Existing tests exercise normal enforcement and selected error behavior.

**Change.** Refuse new stranger interactions, outbound sends and costly allocations when their required guard is unavailable. Keep local practice and already-started safe play available. Check migrations before release. Add independent edge ceilings, concurrency and payload limits, daily spend cutoffs and retention alarms. Keep network sanctions time-limited and appealable on shared networks.

| Source constants | Configured allowance | Additional budget to enforce |
|---|---|---|
| Room creation, challenge creation, room lookup | 20/hour, 10/hour, 60/10 minutes | Active rooms, deal work, simultaneous joins and expired lobbies |
| Sign-in and linking mail | 10/network/10 minutes and 5/address/hour | Provider-wide daily spend and resend cooldown |
| Practice deals, packs, grades, checks per network | 400/10 minutes, 100/hour, 600/10 minutes, 1,500/10 minutes | Generated deals, replay ticks, compressed and expanded bytes |
| Room checks, reports | 1,500 and 20 per 10 minutes respectively | Per-room fan-out, unique reports and reviewer queue |
| TV display | 400/device, 1,200/network, 1,500/code per 10 minutes for view | Simultaneous displays, replay bytes and stale watchers |
| Client analytics | 30 calls/10 minutes, 20 events/call per documented contract | Rows per day, deduplication and storage size |

These are declared buckets. Actual coverage, network attribution and cumulative cost need measurement. Include username checks, friend search, invites, polling, queue churn, score replay, demo saves, feedback, CSP reports and notifications in that measurement.

**Verify.** 1. Give each dependency a small synthetic quota and a simulated unavailable response. 2. Check boundary decisions with a fake clock, including simultaneous requests. 3. Confirm denied work produces no billable side effect and retries are idempotent. Monitor counters without logging addresses in clear text.

### 6. Keep email identity and deletion private — should fix

**Evidence and impact.** `src/lib/account/{account.functions,account.server,auth}.ts`, `docs/accounts/README.md`. The email flow distinguishes existing and absent accounts. Membership itself is personal information. Sign-up links the confirmed email to the guest ID. Signing into a different existing account leaves guest progress behind. The code uses magic links and six-digit OTPs with separate email and email_change modes. No password entry/reset flow was identified in the account module. Provider password settings remain unverified.

**Change.** Give a neutral pre-verification response, restrict redirects, require fresh proof for sensitive changes and notify the old address when an email changes. Keep guest ownership separate from the device's local history. Disable unused password flows or require strong password, recovery and session controls. Preserve the under-13 gate and treat unknown age conservatively.

**Verify.** 1. Model unconfirmed guest, confirmed guest, established account and pending deletion. 2. Check expiry, single use, cancellation, address changes and account switching. 3. Confirm linking preserves the same ID, switching moves no records and deletion immediately suppresses private actions even while issued access tokens age out.

Deletion is documented as immediate hiding and global refresh revocation with a 30-day cancellation window. Daily cleanup also ages inactive guests out after 13 months. More than 25 due accounts or 500 guests brakes the whole cleanup. Alert on this state. Check anonymized results, old names, reports, analytics, exports, notification subscriptions and backup expiry separately. Retained results preserve opponents' history.

### 7. Keep game authority on the server — must fix before strangers

**Evidence and impact.** `src/lib/duel/{duel,asyncRoom,practice}.functions.ts`, `src/lib/rated/`, `src/lib/replay/`. The project uses server grading, sealed practice data and deterministic arcade replay. A syntactically valid input log alone establishes neither ownership nor timely play. An early reveal, double settlement or cross-mode credit would affect rankings and rewards.

**Change.** Bind the stored deal, rules version, seat, attempt, server deadline and mode. Cap nested input length, replay work and progress messages. Treat client time remaining, finished pings, device and telemetry as claims. Make settlement and reward issuance atomic and unique. Keep example editing gated on server authority. Return an explicit public projection from every path, including errors, reconnects, word checks, ghost feeds and TV.

**Verify.** 1. Use versioned fixtures for a live room, async challenge, rated match, tournament and offline practice. 2. Compare server results for retries and clock boundaries, including the last round. 3. Assert one settlement, no private fields before release and no change to historical scores. Existing room and security checks cover a subset.

### 8. Limit what names, avatars and reports can convey — should fix

**Evidence and impact.** `src/lib/duel/{displayName.server,chat.functions,chatConstants}.ts`, `src/lib/names/`, `src/lib/economy/economy.functions.ts`. Normalization, character stripping, reserved-name checks and stored chat masking reduce abuse. Chat constants set 120 characters, two seconds between messages, 30 per player and a one-second reaction gap. Filters cannot establish identity, consent or intent. A copied display name can still mislead a stranger.

**Change.** Render user input as plain text on every surface. Give staff and hosts a server-assigned badge distinct from text. Validate avatar and emote IDs against enabled assets and ownership. Carry restrictions through copied names, scoreboards, TV, result cards and push previews. Deduplicate reports by reporter and subject, protect reporter identity and provide review of automated sanctions.

**Verify.** 1. Use the maintained names corpus and synthetic owned/unowned assets. 2. Compare room, challenge, replay and notification display. 3. Confirm muted, blocked, renamed and banned states propagate, and multiple reports of the same incident do not multiply sanctions.

### 9. Minimize linked activity and operational logs — should fix

**Evidence and impact.** `docs/analytics.md`, `src/lib/data/events.server.ts`, `docs/event-feed.md`, `docs/moderation.md`. Analytics links even guests by Auth ID to room, game, mode, time, score, completion, duration, build, platform, input and props. The documented writer excludes names, email, raw agent and IP. A reporting view can join names. The browser queues up to 100 events. Share attribution and beta events have separate lifecycles. An activity timeline can reveal routines even without contact fields.

| Record | Documented lifetime or handling | Evidence to retain |
|---|---|---|
| Raw analytics | 13 months, daily analytics-retention | Last successful purge, oldest row, staff read roles |
| Room messages | 90 days except evidence attached to reports | chat-retention run and orphan check |
| Reports and moderation actions | Two years, referenced messages eligible on next run | Restricted review roles and expiry counts |
| Account cleanup | Daily account-cleanup with volume brake | Last completion, backlog and alert destination |
| CSP reports | Restricted fields per docs/security/csp-trial.md | Sanitized report sample and receiving log policy |
| Worker requests, Auth, SMTP, database logs and backups | Provider retention unverified | Redaction, region, export destinations and deletion schedule |

**Change.** Prefer short-lived pseudonyms and aggregates. Define per-purpose expiry for shares, beta rows, network keys, queues and exports. Remove credentials, codes, query strings, raw inputs, addresses and chat from exceptions. Restrict access to joined reports. Enforce block, deletion, under-18 and online-visibility rules consistently in the feed and boards.

**Verify.** 1. Record a synthetic game and a failed action. 2. Trace only the expected fields across the queue, event table, reporting view and error sink. 3. Advance the retention clock and confirm deletion, redaction and absent names in feed results.

### 10. Separate sharing and notifications from room admission — should fix

**Evidence and impact.** `src/lib/share/{roomShare,shareResult,shareRef}.ts` and `src/lib/push/{push.functions,notify.server,rules}.ts`. Shared results may contain names, scores and a room link. The clipboard fallback and forwarded images outlive the game. The link can lead to a lobby again after Play again. The passing share test found no answer content in its fixture. Notifications can appear on a locked screen. The documented three-per-day limit excludes room invites, and a fresh invite has a quiet-hours exception.

**Change.** Default to a score-only card with aliases. Make an expiring invitation a separate explicit action. Keep codes out of referrers, analytics, previews and access logs. Use generic lock-screen text. Validate push provider destinations, forbid arbitrary redirects, scope subscriptions to the active account and cap by recipient, sender and device including invitations. Retire expired endpoints.

**Verify.** 1. Share a synthetic result with a fake push transport. 2. Check the preview, image, clipboard and click destination before and after a rematch. 3. Confirm muted friends, opt-out, logout, expired invitations and device reassignment stop further delivery.

### 11. Give shared devices a real reset — should fix

**Evidence and impact.** `src/lib/offline/{packs,serviceWorker}.ts` (worker source is `sw.template.js`), `src/lib/account/auth.ts`, `src/lib/duel/session.ts` and `docs/offline-practice.md`. The design keeps two app builds, shared media, navigation fallbacks including /profile, offline practice packs, preferences and queued work. rememberLeftGuest retains up to five previous guest IDs. Browser storage survives a change of person. A cached shell alone does not establish that personal data was cached.

**Change.** Cache only anonymous shells and public immutable assets. Exclude callbacks, private HTML, API responses and URLs containing credentials. Partition pending submissions and history by subject. Add a clear-this-device action covering storage, IndexedDB, caches, push and other tabs. Document what happens to unsynced practice.

**Verify.** 1. Fill offline storage with a synthetic user. 2. Sign out, reset and open a second session offline. 3. Inspect rendered history, queued ownership, cached responses and subsequent sync for separation.

**Minor maintenance.** The local offline-art-check flagged public/tiles-416 outside the shared media classification. Classify its 108 tracked files deliberately, then compare two builds for duplicate storage. This test concerns cache size.

### 12. Enforce the production boundary — should fix

**Evidence and impact.** The tracked `.env` names cover Supabase URL, project ID and publishable key with server and Vite variants. These identifiers belong in a public-client threat model. Keep service-role, signing, practice, Turnstile secret, VAPID private and deployment credentials server-only. `src/lib/security/csp.ts` defines a report-only CSP, including Cloudflare Turnstile and Google font origins. Report-only records violations without blocking scripts. `src/routes/__root.tsx` includes inline boot scripts. Third-party requests can disclose network metadata. A changed boot script or dependency can alter what runs in an authenticated origin.

**Change.** Validate production headers on rendered pages and errors. Approve required boot hashes, restrict frames and connections, enforce CSP after reviewing reports and use a restrictive referrer policy. Self-host fonts where feasible. Review Tally feedback references and consent separately. Scope preview credentials away from production. Pin and verify the lockfile in CI, inventory transitive dependencies, review install scripts and advisory updates for React, TanStack Start, Vite and supabase-js. Rotate any confirmed private material and review its use.

**Verify.** 1. Build with synthetic public configuration and isolated server-only canaries. 2. Check emitted assets, maps, SSR HTML, serialized errors, service worker and CI logs. 3. Fail release on private canaries or unexpected script origins. Keep repository-history scanning and a current advisory review as separate release checks.

**Local evidence.** A limited pattern scan of 9,028 tracked and 1,063 public-build files in selected text formats returned no matches for long Supabase secret-key literals, common PEM private-key headers or three-part JWT-shaped literals. The public output also contained none of the seven development markers associated with the failed source check. This scan excludes history, runtime HTML, provider secrets and other credential formats. No live advisory lookup or full dependency provenance audit was performed.

## Checks run locally

PostgreSQL 17.12, Bun 1.4.2 and Node 24.22.3. The repository harness used Unix sockets and local Auth/PostgREST substitutes. No real phone, external mail or push delivery was tested.

| Check | Result | Scope |
|---|---|---|
| Local migration and catalogue snapshot | Pass | 167 migrations, 149 tables including two provider stand-ins |
| security-fixes-check | Pass, 115 | Existing regression assertions |
| security-hardening-check | **Fail**, 36 passed, 1 failed | Section 6 direct window marker rule. Its own PostgreSQL discovery only checks /usr/lib/postgresql, so section 1 used SQL text. Other checks and the catalogue used the custom PostgreSQL installation. |
| security-rooms-check | Pass, 93 | Membership, channel, removal and rated fixtures |
| security-trials-check | Pass, 54 | CSP trial, timing log and feedback reference |
| accounts-check | Pass, 182 | Guest continuity, profile, age and cleanup |
| analytics-events-check | Pass, 117 | Analytics contract |
| moderation-check | Pass, 173 | Chat, bans, reports and retention |
| push-notifications-check | Pass, 154 | Rules, subscriptions and mocked transport |
| tv-check | Pass, 193 | Pairing, view and reveal timing |
| share-check | Pass, 277 | Links, card, clipboard and Chromium fixtures |
| offline-art-check | **Fail**, 1 failure | Media classification of tiles-416 |
| bun run build | Pass | Local production output. TanStack reported inputValidator deprecations. |

The window rule named `src/lib/roundEnd/run.ts` and `src/puzzles/{downhill,freekickV8Stage,homerun,racing,slipstream}.tsx`. The inspected references have development guards and include writes. Move them behind the approved check helper and keep the regression assertion intact. No production override was demonstrated.

## Appendix A · Local database evidence

The harness creates API roles, default grants and simplified Auth and Realtime objects before applying the migrations. This snapshot covers ordinary and partitioned tables outside system schemas. Treat auth.users and realtime.messages as stand-ins. Views, storage, sequences, extensions and provider-managed objects require separate deployment evidence.

Read each row together with the column table and policy predicates below. The three role columns show inherited table privileges including PUBLIC. A dash means no whole-table grant. **Full** includes SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER and MAINTAIN on PostgreSQL 17. RLS governs data rows. Administrative privileges such as TRUNCATE require separate review. The service role bypasses RLS. A signed-in guest normally uses authenticated. Only auth, public and realtime show schema USAGE for both phone roles in this harness. Service also has leaderboards USAGE. API schema exposure is a separate switch.

### Table privileges and policies

| Table | RLS | anon | authenticated | service_role | Policies with command and role |
|---|---|---|---|---|---|
| `accounts.admin_log` | on | — | — | — | — |
| `accounts.username_holds` | on | — | — | — | — |
| `analytics.events` | on | — | — | — | — |
| `auth.users` | off | — | — | — | — |
| `economy.admin_log` | on | — | — | — | — |
| `migration_log.notes` | off | — | — | — | — |
| `moderation.actions` | on | — | — | — | — |
| `moderation.banned_networks` | on | — | — | — | — |
| `moderation.player_state` | on | — | — | — | — |
| `moderation.rated_flags` | off | — | — | — | — |
| `moderation.tournament_flags` | off | — | — | — | — |
| `pass.admin_log` | on | — | — | — | — |
| `plus.admin_log` | on | — | — | — | — |
| `public.app_switches` | on | — | — | SELECT | — |
| `public.async_attempts` | on | — | — | Full | async_attempts_read (SELECT authenticated) |
| `public.async_events` | on | — | — | Full | — |
| `public.async_results` | on | — | — | Full | — |
| `public.async_room_secrets` | on | — | — | Full | — |
| `public.async_rooms` | on | — | — | Full | async_rooms_read (SELECT authenticated) |
| `public.avatar_options` | on | SELECT | SELECT | SELECT | avatar_options_read (SELECT anon,authenticated) |
| `public.badges` | on | SELECT | SELECT | SELECT | badges_read (SELECT anon,authenticated) |
| `public.brain_family_games` | on | — | — | SELECT | — |
| `public.brain_profile_medians` | on | — | — | SELECT | — |
| `public.card_badges` | on | — | SELECT | SELECT | card_badges_read_own (SELECT authenticated) |
| `public.card_titles` | on | — | SELECT | SELECT | card_titles_read_own (SELECT authenticated) |
| `public.catalogue_items` | on | SELECT | SELECT | SELECT | catalogue_items_read (SELECT anon,authenticated) |
| `public.catalogue_renamed` | on | SELECT | SELECT | SELECT | catalogue_renamed_read (SELECT anon,authenticated) |
| `public.challenge_events` | on | — | — | Full | — |
| `public.challenges` | on | — | — | Full | — |
| `public.coin_ledger` | on | — | SELECT | SELECT | coin_ledger_read_own (SELECT authenticated) |
| `public.coin_wallets` | on | — | SELECT | SELECT | coin_wallets_read_own (SELECT authenticated) |
| `public.consumable_balances` | on | — | SELECT | SELECT | consumable_balances_read_own (SELECT authenticated) |
| `public.consumable_kinds` | on | SELECT | SELECT | SELECT | consumable_kinds_read (SELECT anon,authenticated) |
| `public.consumable_ledger` | on | — | SELECT | SELECT | consumable_ledger_read_own (SELECT authenticated) |
| `public.csp_reports` | on | — | — | Full | — |
| `public.daily_board_entries` | on | — | — | Full | — |
| `public.daily_boards` | on | — | — | Full | — |
| `public.daily_streak_freezes` | on | — | SELECT | SELECT | daily_streak_freezes_read_own (SELECT authenticated) |
| `public.duel_players` | on | — | — | Full | No client writes to players (ALL anon,authenticated), Participants can read players of their duel (SELECT authenticated) |
| `public.duel_players_archive` | on | — | — | Full | — |
| `public.duel_presence` | on | — | — | Full | — |
| `public.duel_removed_players` | on | — | — | Full | — |
| `public.duel_round_puzzles` | on | — | SELECT | Full | Players read their room's released rounds (SELECT authenticated) |
| `public.duel_secrets` | on | — | — | Full | — |
| `public.duels` | on | — | — | Full | No client writes to duels (ALL anon,authenticated), Participants can read their duel (SELECT authenticated) |
| `public.early_access_games` | on | — | — | SELECT | — |
| `public.economy_reasons` | on | — | — | SELECT | — |
| `public.friend_events` | on | — | — | Full | — |
| `public.friend_invite_links` | on | — | SELECT | Full | friend_invite_links_read_own (SELECT authenticated) |
| `public.friend_requests` | on | — | — | Full | friend_requests_read_own (SELECT authenticated) |
| `public.friend_settings` | on | — | SELECT | Full | friend_settings_read_own (SELECT authenticated) |
| `public.friendships` | on | — | — | Full | friendships_read_own (SELECT authenticated) |
| `public.game_retirement` | on | — | — | Full | — |
| `public.gem_unlocks` | on | — | SELECT | SELECT | gem_unlocks_read_own (SELECT authenticated) |
| `public.hill_bests` | on | — | — | SELECT | — |
| `public.hill_deals` | on | — | — | SELECT | — |
| `public.hill_runs` | on | — | — | SELECT | — |
| `public.intro_demos` | on | Full | Full | Full | Intro demos are public (SELECT anon,authenticated) |
| `public.inventory_items` | on | — | SELECT | SELECT | inventory_items_read_own (SELECT authenticated) |
| `public.leaderboard_generations` | on | — | — | Full | — |
| `public.leaderboard_rating_rows` | on | — | — | Full | — |
| `public.leaderboard_settings` | on | — | — | Full | — |
| `public.loadout_slots` | on | — | SELECT | SELECT | loadout_slots_read_own (SELECT authenticated) |
| `public.loadouts` | on | — | SELECT | SELECT | loadouts_read_own (SELECT authenticated) |
| `public.mm_match_players` | on | — | — | Full | — |
| `public.mm_matches` | on | — | — | Full | — |
| `public.mm_practice_deals` | on | — | — | Full | — |
| `public.mm_progress` | on | — | — | Full | — |
| `public.mm_queue` | on | — | — | Full | — |
| `public.mm_run_uses` | on | — | — | Full | — |
| `public.mm_runs` | on | — | — | Full | — |
| `public.notification_log` | on | — | — | Full | — |
| `public.notification_settings` | on | — | SELECT | Full | notification_settings_insert_own (INSERT authenticated), notification_settings_read_own (SELECT authenticated), notification_settings_update_own (UPDATE authenticated) |
| `public.owed_rewards` | on | — | — | SELECT | — |
| `public.pass_claims` | on | — | — | SELECT | — |
| `public.pass_joules` | on | — | — | SELECT | — |
| `public.pass_member_resets` | on | — | — | SELECT | — |
| `public.pass_members` | on | — | — | SELECT | — |
| `public.pass_premium` | on | — | — | SELECT | — |
| `public.pass_seasons` | on | — | — | SELECT | — |
| `public.pass_title_unlocks` | on | — | — | SELECT | — |
| `public.pass_weeks` | on | — | — | SELECT | — |
| `public.player_badges` | on | — | SELECT | SELECT | player_badges_read_own (SELECT authenticated) |
| `public.player_blocks` | on | — | — | Full | player_blocks_read_own (SELECT authenticated) |
| `public.player_presence` | on | — | — | Full | — |
| `public.player_public_ids` | on | — | — | Full | — |
| `public.plus_memberships` | on | — | — | SELECT | — |
| `public.plus_perk_grants` | on | — | — | SELECT | — |
| `public.plus_settings` | on | — | — | SELECT | — |
| `public.practice_challenge_deals` | on | — | — | — | — |
| `public.practice_challenge_progress` | on | — | SELECT | SELECT | practice_challenge_progress_own (SELECT authenticated) |
| `public.practice_deal_plays` | on | — | — | — | — |
| `public.practice_graded_deals` | on | — | — | — | — |
| `public.practice_plays` | on | — | — | Full | — |
| `public.practice_progress` | on | — | — | SELECT | — |
| `public.practice_progress_start` | on | — | — | SELECT | — |
| `public.practice_refresh_notes` | on | — | — | SELECT | — |
| `public.profiles` | on | — | SELECT | Full | profiles_read_own (SELECT authenticated), profiles_update_own (UPDATE authenticated) |
| `public.push_friend_deliveries` | on | — | — | Full | — |
| `public.push_subscriptions` | on | — | SELECT DELETE | Full | push_subscriptions_delete_own (DELETE authenticated), push_subscriptions_read_own (SELECT authenticated) |
| `public.rate_limit_hits` | on | — | — | Full | — |
| `public.rated_games` | on | — | — | SELECT | — |
| `public.rated_match_players` | on | — | — | SELECT | — |
| `public.rated_matches` | on | — | — | SELECT | — |
| `public.rated_pair_days` | on | — | — | SELECT | — |
| `public.rated_profiles` | on | — | — | SELECT | — |
| `public.rated_ratings` | on | — | — | SELECT | — |
| `public.rated_run_uses` | on | — | — | SELECT | — |
| `public.rated_standings` | on | — | — | SELECT | — |
| `public.rated_standings_meta` | on | — | — | SELECT | — |
| `public.room_choices` | on | — | — | Full | — |
| `public.room_events` | on | — | — | Full | — |
| `public.room_joins` | on | — | — | Full | — |
| `public.room_messages` | on | REFERENCES TRIGGER MAINTAIN | REFERENCES TRIGGER MAINTAIN | Full | No client writes to messages (ALL anon,authenticated), Players still in the room read its messages (SELECT authenticated) |
| `public.room_reports` | on | — | — | Full | — |
| `public.room_tv_codes` | on | — | — | Full | — |
| `public.room_watch_reaction_counts` | on | — | — | Full | — |
| `public.round_results` | on | — | SELECT | Full | No client writes to results (ALL anon,authenticated), Participants can read own results and finished rounds (SELECT authenticated) |
| `public.round_results_archive` | on | — | — | Full | — |
| `public.season_closes` | on | — | — | SELECT | — |
| `public.season_placement_resets` | on | — | — | SELECT | — |
| `public.season_rated_matches` | on | — | — | SELECT | — |
| `public.season_reward_sets` | on | — | — | SELECT | — |
| `public.season_rewards` | on | — | — | SELECT | — |
| `public.share_events` | on | — | — | Full | — |
| `public.shop_days` | on | — | — | SELECT | — |
| `public.shop_weeks` | on | — | — | SELECT | — |
| `public.shop_wishlist` | on | — | SELECT | SELECT | shop_wishlist_read_own (SELECT authenticated) |
| `public.terms_events` | on | — | — | Full | — |
| `public.titles` | on | SELECT | SELECT | SELECT | titles_read (SELECT anon,authenticated) |
| `public.tournament_arena_duels` | on | — | — | SELECT | — |
| `public.tournament_arena_players` | on | — | — | SELECT | — |
| `public.tournament_arena_queue` | on | — | — | SELECT | — |
| `public.tournament_awards` | on | — | — | Full | — |
| `public.tournament_entries` | on | — | SELECT | SELECT | tournament_entries_read_own (SELECT authenticated) |
| `public.tournament_events` | on | — | SELECT | SELECT | tournament_events_read (SELECT authenticated) |
| `public.tournament_hall_of_fame` | on | — | — | Full | — |
| `public.tournament_matches` | on | — | — | Full | — |
| `public.tournament_prizes` | on | — | SELECT | SELECT | tournament_prizes_read_own (SELECT authenticated) |
| `public.tournament_reminders` | on | — | SELECT | SELECT | tournament_reminders_read_own (SELECT authenticated) |
| `public.tournament_results` | on | — | SELECT | SELECT | tournament_results_read_own (SELECT authenticated) |
| `public.tournament_rounds` | on | — | — | Full | — |
| `public.tournament_seeds` | on | — | — | Full | — |
| `public.tournament_trophies` | on | — | SELECT | SELECT | tournament_trophies_read_own (SELECT authenticated) |
| `public.unblock_bank` | on | Full | Full | Full | — |
| `realtime.messages` | on | — | SELECT INSERT | Full | Joulz room members read room topics (SELECT authenticated), Joulz room members send on ghost topics (INSERT authenticated) |
| `shop.admin_log` | on | — | — | — | — |
| `shop.testers` | on | — | — | — | — |
| `tournaments.admin_log` | on | — | — | — | — |

### Additional column privileges

| Table | Role | Operation | Columns |
|---|---|---|---|
| public.async_attempts | authenticated | SELECT | colour, display_name, finished_at, icon, id, room_id, round_scores, rounds_done, tie_ms, total_score |
| public.async_rooms | authenticated | SELECT | closes_at, day, id, kind, opens_at, room_key, round_count |
| public.duel_players | authenticated | SELECT | colour, created_at, display_name, duel_id, icon, id, intro_ready_round, joined_at, last_reaction_at, last_seen_at, muted_by_host, player_slot, public_id, ready_round, status, submitted_round |
| public.duels | authenticated | SELECT | add_arcade, add_maths, created_at, current_round, deal_origin_id, disbanded_at, format_state, host_public_id, id, max_players, next_duel_id, no_maths, phase, phase_started_at, puzzles_public, room_code, round_count, round_order, round_started_at, scoring_mode, selected_categories, series, start_claimed_at, status, tournament_history |
| public.notification_settings | authenticated | INSERT | daily_streak, enabled, friend_accepted, friend_challenge, friend_request, room_invite, tournament_starting, user_id |
| public.notification_settings | authenticated | UPDATE | daily_streak, enabled, friend_accepted, friend_challenge, friend_request, room_invite, tournament_starting |
| public.profiles | authenticated | UPDATE | colour, country |
| public.room_messages | anon | SELECT | created_at, duel_id, id, sender_name, sender_public_id, text |
| public.room_messages | authenticated | SELECT | created_at, duel_id, id, sender_name, sender_public_id, text |

### Row predicates

Local pg_policies output. CHECK denotes a write condition. With no separate CHECK, PostgreSQL reuses USING where applicable. Permissive policies for a matching role and command combine with OR. A policy name is descriptive only. The messages row here belongs to realtime.

| Relation | Operation | Condition |
|---|---|---|
| async_attempts | SELECT | `((user_id = auth.uid()) OR ((finished_at IS NOT NULL) AND async_board_open(room_id)))` |
| async_rooms | SELECT | `(kind = ANY (ARRAY['daily_puzzle'::text, 'daily_arcade'::text]))` |
| avatar_options | SELECT | `true` |
| badges | SELECT | `true` |
| card_badges | SELECT | `(user_id = auth.uid())` |
| card_titles | SELECT | `(user_id = auth.uid())` |
| catalogue_items | SELECT | `true` |
| catalogue_renamed | SELECT | `true` |
| coin_ledger | SELECT | `(user_id = auth.uid())` |
| coin_wallets | SELECT | `(user_id = auth.uid())` |
| consumable_balances | SELECT | `(user_id = auth.uid())` |
| consumable_kinds | SELECT | `true` |
| consumable_ledger | SELECT | `(user_id = auth.uid())` |
| daily_streak_freezes | SELECT | `(user_id = auth.uid())` |
| duel_players | ALL | `true CHECK false` |
| duel_players | SELECT | `is_duel_participant(duel_id)` |
| duel_round_puzzles | SELECT | `(is_duel_participant(duel_id) AND (game_index = room_game_index(duel_id)))` |
| duels | ALL | `true CHECK false` |
| duels | SELECT | `is_duel_participant(id)` |
| friend_invite_links | SELECT | `(auth.uid() = user_id)` |
| friend_requests | SELECT | `((auth.uid() = from_user_id) OR (auth.uid() = to_user_id))` |
| friend_settings | SELECT | `(auth.uid() = user_id)` |
| friendships | SELECT | `((auth.uid() = user_low) OR (auth.uid() = user_high))` |
| gem_unlocks | SELECT | `(user_id = auth.uid())` |
| intro_demos | SELECT | `true` |
| inventory_items | SELECT | `(user_id = auth.uid())` |
| loadout_slots | SELECT | `(user_id = auth.uid())` |
| loadouts | SELECT | `(user_id = auth.uid())` |
| messages | INSERT | ` CHECK ((extension = 'broadcast'::text) AND room_topic_allowed(realtime.topic(), true))` |
| messages | SELECT | `room_topic_allowed(realtime.topic(), false)` |
| notification_settings | INSERT | ` CHECK (user_id = auth.uid())` |
| notification_settings | SELECT | `(user_id = auth.uid())` |
| notification_settings | UPDATE | `(user_id = auth.uid()) CHECK (user_id = auth.uid())` |
| player_badges | SELECT | `(user_id = auth.uid())` |
| player_blocks | SELECT | `(auth.uid() = blocker_id)` |
| practice_challenge_progress | SELECT | `(user_id = auth.uid())` |
| profiles | SELECT | `(user_id = auth.uid())` |
| profiles | UPDATE | `((user_id = auth.uid()) AND (deletion_requested_at IS NULL)) CHECK (user_id = auth.uid())` |
| push_subscriptions | DELETE | `(user_id = auth.uid())` |
| push_subscriptions | SELECT | `(user_id = auth.uid())` |
| room_messages | ALL | `true CHECK false` |
| room_messages | SELECT | `can_read_room_chat(duel_id)` |
| round_results | ALL | `true CHECK false` |
| round_results | SELECT | `(is_duel_participant(duel_id) AND ((player_slot = my_duel_slot(duel_id)) OR duel_round_ended(duel_id, round_number)))` |
| shop_wishlist | SELECT | `(user_id = auth.uid())` |
| titles | SELECT | `true` |
| tournament_entries | SELECT | `(user_id = auth.uid())` |
| tournament_events | SELECT | `true` |
| tournament_prizes | SELECT | `(user_id = auth.uid())` |
| tournament_reminders | SELECT | `(user_id = auth.uid())` |
| tournament_results | SELECT | `(user_id = auth.uid())` |
| tournament_trophies | SELECT | `(user_id = auth.uid())` |

### Database routines

Non-extension pg_proc entries grouped by execution context and phone EXECUTE privileges. Overloads can repeat. Schema USAGE and API exposure still apply. Review definer ownership, fixed search paths, caller binding and result projection separately whenever these grants change.

| Schema | Context | anon | authenticated | Routines |
|---|---|---|---|---|
| accounts | invoker | f | f | is_founding, profiles_guard |
| accounts | definer | f | f | accounts_due, admin_assign_player_one, admin_set_date_of_birth, forget_removed_user_rows, forget_user, guests_due, run_daily_cleanup |
| analytics | definer | f | f | purge_old_events |
| auth | invoker | t | t | jwt, role, uid |
| economy | invoker | f | f | ledger_guard |
| economy | definer | f | f | account, account_summary, active_account, add_item, adjust_coins, forget_removed_profile, grant_coins, grant_consumable, grant_item, log, note_event, on_new_profile, post_coins, post_consumable, remove_item, restore_item, withdraw_item |
| friends | invoker | f | f | is_adult, lock_pair |
| friends | definer | f | f | active_account, are_friends, befriend, blocked_either, card, friend_count, open_room, shows_online, status_of |
| leaderboards | invoker | f | f | is_adult, rating_source |
| leaderboards | definer | f | f | friends, row_json, scope_rows, shown |
| migration_log | invoker | f | f | note |
| moderation | definer | f | f | ban, force_rename, forget_removed_user, log, player, rated_flag_queue, rated_flag_resolve, resolve, run_retention, state_for_update, tournament_flag_queue, tournament_flag_resolve, unban, unmute, warn |
| pass | definer | f | f | close_season, close_test_season, create_season, end_season, end_test_season, log, remove_test_purchase, remove_test_season_rewards, remove_test_season_tier_rewards, reset_test_season, season_close_run, season_report, set_season_dates, start_test_season, summary, test_purchases, week |
| plus | definer | f | f | clear_early_access, forget_removed_profile, list_members, log, mark_early_access, remove_test_purchase, remove_test_rewards, start_test |
| public | invoker | f | f | cast_room_veto, catalogue_skip_renamed, claim_room_deal, close_room_draft, close_room_underdog, close_room_veto, hill_week_of, level_name, mm_seen_deal_origins, network_key, network_of, push_claim_friend_events, push_log_retention, push_reserve_at, push_streak_candidates, rated_ms, release_room_deal, room_draft_step, room_format_step, room_knockout_drop, season_reset_rating, season_tier_rank, start_dealt_room |
| public | definer | f | f | async_attempts_behind, async_result_look, async_room_account_ids, async_room_repair, badge_award, badge_facts, badge_mark_seen, badge_public_cards, badge_set_card, badge_set_title, before_user_created_guest_limit, brain_profile_refresh, challenge_attempt_cap, challenge_first_run, challenge_pay_due, challenge_record, cosmetics_public, create_profile, daily_board_around, daily_board_badge_facts, daily_board_page, daily_board_yesterday, daily_friend_nudge, daily_history, daily_streak_freeze, disband_stale_room, economy_credit, economy_equip, economy_grant_consumable, economy_grant_item, economy_public_cards, economy_purchase_item, economy_refund, economy_set_avatar, economy_spend, economy_use_consumable, event_feed, file_room_report, fill_player_public_id, friends_are_friends, friends_block, friends_challenge_send, friends_count, friends_head_to_head, friends_invite_token, friends_link_owner, friends_overview, friends_presence_beat, friends_profile, friends_remove, friends_respond, friends_room_invite, friends_search, friends_send_request, friends_set_show_online, friends_unblock, friends_waiting, game_retirement_sync, guest_limit_warning, guest_progress, hill_board, hill_kings, hill_purge, hill_read_deal, hill_record_run, hill_store_deal, leaderboard_around, leaderboard_page, leaderboard_refresh, leaderboard_refresh_daily, leaderboard_refresh_ratings, leaderboard_set_visibility, leaderboard_visibility, mm_claim_settle, mm_forget_removed_user, mm_is_tester, mm_purge_practice_deals, mm_queue_claim, mm_recent_aborts, mm_run_use, moderation_ack, moderation_network_banned, moderation_note_banned_network, moderation_status, ops_watch, owe_reward, owed_reward_paid, pass_activity, pass_claim_reward, pass_credit_joules, pass_games_before, pass_grant_premium, pass_joules_since, pass_member_reset, pass_note_level, pass_record_claim, pass_record_week, pass_state, pass_titles_of, pass_unlock_title, play_again_with_winner, players_hidden_outside, plus_early_access, plus_granted_months, plus_is_member, plus_membership, plus_note_grant, plus_set_mark, plus_test_purchase, practice_claim_deal, practice_gems_for, practice_keep_challenges, practice_mark_refresh_note_seen, practice_play_outcome, practice_profile_gems, practice_record_play, practice_refresh_note_due, practice_star_total, practice_store_play, practice_sync_gems, public_id_of, public_ids_of, public_profiles, purge_rate_limit_hits, rated_apply_match, rated_badge_facts, rated_career, rated_recompute_standings, rated_set_tiers, rated_state, rated_tier_counts, rated_week_change, rated_week_matches, rated_win_count, ratings_season_reset, record_analytics_events, release_round_puzzles, rename_profile, restart_duel_room, result_look_for, retired_game_ids, rival_blocked, room_format_tidy, room_game_looks, room_mystery_mask, room_send_reaction, room_watch_reaction, room_watch_reactions_sent, round_result_archive_look, round_result_look, season_at, season_note_rated_match, season_note_tier, season_placement_for, season_reset_ratings, season_reward_seen, season_standing, season_titles_of, season_view, shop_is_tester, shop_purchase_bundle, shop_record_days, shop_record_week, shop_test_pack, shop_wishlist_set, take_rate_limit, tournament_arena_join, tournament_arena_leave, tournament_arena_pair, tournament_arena_set_room, tournament_arena_settle, tournament_arena_void, tournament_cancel, tournament_ensure_event, tournament_enter, tournament_finish, tournament_flag, tournament_flagged_players, tournament_mark_paid, tournament_mark_reminded, tournament_pay_prize, tournament_remind, tournament_rounds_lock, tournament_rounds_unlock, tournament_set_room, tournament_set_status, username_status |
| public | definer | f | t | async_board_open, can_read_room_chat, duel_round_ended, is_duel_participant, my_duel_slot, my_public_id, room_game_index, room_topic_allowed |
| realtime | invoker | t | t | topic |
| realtime | definer | f | f | send |
| shop | invoker | f | f | pack_coins |
| shop | definer | f | f | add_tester, day, list_testers, log, on_player_one, remove_test_purchase, remove_tester, test_purchases |
| tournaments | definer | f | f | cancel_event, summary |

## Appendix B · Server function contracts

The index covers literal createServerFn exports in src. Paths start at src/lib. Each row gives the declaration line, the Supabase middleware declared before the handler, and input fields from inline type annotations where available. “Other” means inspect the handler or helper for the actual identity rule. An anonymous Supabase session can satisfy required middleware. “Validator” means a validation hook is declared. It says nothing about semantic correctness. The last column is the acceptance criterion for that operation, not a claim that every execution path passed a test.

For every write, bind the actor to verified server context, validate size and type before expensive work, check current authority inside the transaction and make retries safe. For every read, apply privacy rules to the subject, viewer and phase before serializing. Never accept client times, IDs, visibility flags or telemetry as proof of entitlement.

| File | Function | Auth | Declared input hook and field hints | Required server decision |
|---|---|---|---|---|
| account/account.functions.ts L38 | `accountStatusFn` | Required | — | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L47 | `checkUsernameFn` | Required | Validator username | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L57 | `startSignUpFn` | Required | Validator method, dateOfBirth, username | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L74 | `completeSignUpFn` | Required | Validator | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L116 | `changeUsernameFn` | Required | Validator username | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L126 | `requestAccountDeletionFn` | Required | — | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L138 | `cancelAccountDeletionFn` | Required | — | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L147 | `guestProgressFn` | Required | — | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L156 | `noteSignInFn` | Required | Validator method | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L169 | `noteSignOutFn` | Required | — | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L192 | `requestSignInEmailFn` | Required | Validator email, captchaToken | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/account.functions.ts L208 | `requestSignUpEmailFn` | Required | Validator email | Verify the session, provider confirmation, age and ownership before account changes. Keep event claims informational. |
| account/saveProgress.functions.ts L13 | `recordSaveProgressFn` | Required | Validator event, prompt, from, method | Bind progress to the caller. Deduplicate saves. |
| analytics/analytics.functions.ts L18 | `recordClientEventsFn` | Required | Validator events | Limit batch size and props. Assign identity and receipt time on the server. |
| appVersion.functions.ts L9 | `appVersionFn` | Other | — | Return public build metadata only. |
| badges/badges.functions.ts L45 | `syncMyBadges` | Required | — | Use earned badges and title ownership. Apply card visibility to other players. |
| badges/badges.functions.ts L54 | `getMyBadges` | Required | — | Use earned badges and title ownership. Apply card visibility to other players. |
| badges/badges.functions.ts L62 | `setMyCardBadges` | Required | Validator badges | Use earned badges and title ownership. Apply card visibility to other players. |
| badges/badges.functions.ts L71 | `setMyTitle` | Required | Validator title | Use earned badges and title ownership. Apply card visibility to other players. |
| badges/badges.functions.ts L82 | `markBadgesSeen` | Required | Validator badges | Use earned badges and title ownership. Apply card visibility to other players. |
| badges/badges.functions.ts L91 | `getCardBadges` | Required | Validator playerIds | Use earned badges and title ownership. Apply card visibility to other players. |
| badges/badges.functions.ts L108 | `getMyDailyRecord` | Required | — | Use earned badges and title ownership. Apply card visibility to other players. |
| beta/feedback.functions.ts L19 | `feedbackRefFn` | Required | — | Return a scoped reference without identity fields. |
| beta/terms.functions.ts L11 | `recordTermsAgreedFn` | Required | Validator version, agreedAt | Bind acceptance to the caller and current terms version. |
| challenges/challenges.functions.ts L20 | `getMyChallengesFn` | Required | — | Return only challenges visible to this player. |
| cosmetics/cosmetics.functions.ts L15 | `getPublicCosmeticsFn` | Required | Validator playerIds | Return approved public assets only. |
| duel/asyncRoom.functions.ts L35 | `asyncAttemptFn` | Required | Validator roomId | Bind attempt to owner and stored deal. Enforce deadlines, replay grading and reveal phase. |
| duel/asyncRoom.functions.ts L54 | `asyncRoundStartFn` | Required | Validator roomId, roundNumber | Bind attempt to owner and stored deal. Enforce deadlines, replay grading and reveal phase. |
| duel/asyncRoom.functions.ts L69 | `asyncSubmitFn` | Required | Validator roomId, roundNumber, answer, msRemaining, extra, clientVersion, inputType | Bind attempt to owner and stored deal. Enforce deadlines, replay grading and reveal phase. |
| duel/asyncRoom.functions.ts L107 | `asyncRevealFn` | Required | Validator roomId, roundNumber | Bind attempt to owner and stored deal. Enforce deadlines, replay grading and reveal phase. |
| duel/asyncRoom.functions.ts L131 | `asyncCheckWordFn` | Required | Validator roomId, roundNumber, word, found, path | Bind attempt to owner and stored deal. Enforce deadlines, replay grading and reveal phase. |
| duel/asyncRoom.functions.ts L155 | `asyncCheckMovesFn` | Required | Validator roomId, roundNumber, moves | Bind attempt to owner and stored deal. Enforce deadlines, replay grading and reveal phase. |
| duel/challenge.functions.ts L66 | `challengeStatusFn` | Other | — | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L79 | `createChallengeFn` | Required | Validator categories, rounds, displayName, colour, icon | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L107 | `challengeFromRoomFn` | Required | Validator duelId | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L128 | `challengeInfoFn` | Required | Validator code, opened | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L155 | `startChallengeFn` | Required | Validator code, displayName, colour, icon | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L183 | `challengeRosterFn` | Required | Validator roomId | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L198 | `challengePingsFn` | Required | Validator roomId, roundNumber | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L213 | `challengeRoundBoardFn` | Required | Validator roomId, roundNumber | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L236 | `challengeFinalFn` | Required | Validator roomId | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L252 | `myChallengesFn` | Required | Validator codes | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L270 | `challengeFollowupFn` | Required | Validator kind, code | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L294 | `challengeFromResultFn` | Required | Validator kind, ref, displayName, colour, icon | Check invite scope, roster eligibility, close time and board visibility. |
| duel/challenge.functions.ts L321 | `oneGameInfoFn` | Required | Validator code, opened | Check invite scope, roster eligibility, close time and board visibility. |
| duel/chat.functions.ts L55 | `sendRoomMessageFn` | Required | Validator roomId, text | Bind sender, target and room. Check active seat, safety state and host authority for moderation. |
| duel/chat.functions.ts L178 | `allowReactionFn` | Required | Validator | Bind sender, target and room. Check active seat, safety state and host authority for moderation. |
| duel/chat.functions.ts L192 | `sendReactionFn` | Required | Validator | Bind sender, target and room. Check active seat, safety state and host authority for moderation. |
| duel/chat.functions.ts L220 | `watchReactionsSentFn` | Required | Validator | Bind sender, target and room. Check active seat, safety state and host authority for moderation. |
| duel/chat.functions.ts L243 | `reportMessageFn` | Required | Validator roomId, messageId, reason | Bind sender, target and room. Check active seat, safety state and host authority for moderation. |
| duel/chat.functions.ts L283 | `reportPlayerFn` | Required | Validator roomId, slot, reason | Bind sender, target and room. Check active seat, safety state and host authority for moderation. |
| duel/chat.functions.ts L326 | `setPlayerMutedFn` | Required | Validator roomId, slot, muted | Bind sender, target and room. Check active seat, safety state and host authority for moderation. |
| duel/daily.functions.ts L26 | `dailyStatusFn` | Other | — | Use server day, eligible attempt and board visibility. |
| duel/daily.functions.ts L58 | `dailyStartFn` | Required | Validator kind, displayName, colour, icon | Use server day, eligible attempt and board visibility. |
| duel/daily.functions.ts L108 | `dailyBoardFn` | Required | Validator kind, day | Use server day, eligible attempt and board visibility. |
| duel/duel.functions.ts L425 | `createRoomFn` | Required | Validator displayName, look | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L467 | `roomPreviewFn` | Required | Validator roomCode | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L495 | `joinRoomFn` | Required | Validator | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L588 | `startRoomFn` | Required | Validator roomId | Check current host, room and legal phase atomically. Resolve targets in that room. |
| duel/duel.functions.ts L806 | `setRoomModesFn` | Required | Validator roomId, categories | Check current host, room and legal phase atomically. Resolve targets in that room. |
| duel/duel.functions.ts L847 | `setRoomSettingsFn` | Required | Validator roomId, picks, rounds, scoring, level, mode, extras | Check current host, room and legal phase atomically. Resolve targets in that room. |
| duel/duel.functions.ts L873 | `setPlayerLookFn` | Required | Validator roomId, colour, icon | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L892 | `removePlayerFn` | Required | Validator roomId, slot | Check current host, room and legal phase atomically. Resolve targets in that room. |
| duel/duel.functions.ts L917 | `leaveRoomFn` | Required | Validator roomId | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L958 | `disbandRoomFn` | Required | Validator roomId | Check current host, room and legal phase atomically. Resolve targets in that room. |
| duel/duel.functions.ts L987 | `checkHostPresenceFn` | Required | Validator roomId | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1034 | `advancePhaseFn` | Required | Validator roomId, hostNext | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1261 | `submitAnswerFn` | Required | Validator roomId, roundNumber, answer, msRemaining, extra, clientVersion, inputType | Use stored round, server deadline and own seat. Return only phase-allowed feedback. |
| duel/duel.functions.ts L1387 | `readyUpFn` | Required | Validator roomId, roundNumber | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1415 | `castVetoFn` | Required | Validator roomId, game, lock | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1449 | `pickUnderdogFn` | Required | Validator roomId, game | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1478 | `castDraftFn` | Required | Validator roomId, game | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1519 | `underdogOptionsFn` | Required | Validator roomId | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1540 | `continueFn` | Required | Validator roomId, roundNumber, phase | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1573 | `finishNowFn` | Required | Validator roomId | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1594 | `heartbeatFn` | Required | Validator roomId | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1622 | `revealAnswerFn` | Required | Validator roomId, roundNumber | Use stored round, server deadline and own seat. Return only phase-allowed feedback. |
| duel/duel.functions.ts L1691 | `offerSeriesFn` | Required | Validator roomId, start | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1723 | `answerSeriesFn` | Required | Validator roomId, accept, start | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1757 | `nextSeriesGameFn` | Required | Validator roomId | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1780 | `rematchFn` | Required | Validator roomId | Resolve seat and phase from current room state. Check host authority separately. |
| duel/duel.functions.ts L1874 | `checkWordFn` | Required | Validator roomId, roundNumber, word, found, path | Use stored round, server deadline and own seat. Return only phase-allowed feedback. |
| duel/duel.functions.ts L1950 | `checkMovesFn` | Required | Validator roomId, roundNumber, moves | Use stored round, server deadline and own seat. Return only phase-allowed feedback. |
| duel/introDemo.functions.ts L193 | `getIntroDemoFn` | Other | Validator type | Serve only published example content. |
| duel/practice.functions.ts L156 | `practiceGenerateFn` | Other | Validator type, example, level, hill, track | Verify sealed deal and replay limits. Keep practice independent of competitive credit. |
| duel/practice.functions.ts L227 | `practiceSameDealFn` | Other | Validator puzzle, sealed | Verify sealed deal and replay limits. Keep practice independent of competitive credit. |
| duel/practice.functions.ts L245 | `practiceStartFn` | Other | Validator sealed | Verify sealed deal and replay limits. Keep practice independent of competitive credit. |
| duel/practice.functions.ts L290 | `practiceGradeFn` | Other | Validator puzzle, sealed, answer, msRemaining, extra, clientVersion, inputType, start | Verify sealed deal and replay limits. Keep practice independent of competitive credit. |
| duel/practice.functions.ts L541 | `practicePackFn` | Other | Validator types, count | Verify sealed deal and replay limits. Keep practice independent of competitive credit. |
| duel/practice.functions.ts L587 | `practiceGradeQueuedFn` | Other | Validator puzzle, sealed, answer, msRemaining, extra, clientVersion | Verify sealed deal and replay limits. Keep practice independent of competitive credit. |
| duel/practice.functions.ts L616 | `practiceCheckWordFn` | Other | Validator puzzle, word, found, path, sealed | Verify sealed deal and replay limits. Keep practice independent of competitive credit. |
| duel/practice.functions.ts L678 | `practiceCheckMovesFn` | Other | Validator puzzle, sealed, moves, start | Verify sealed deal and replay limits. Keep practice independent of competitive credit. |
| duel/practice.functions.ts L721 | `checkDemoKeyFn` | Other | Validator key | Require editor authorization and bounded, verified examples. Ignore client dev flags. |
| duel/practice.functions.ts L737 | `saveIntroDemoFn` | Other | Validator puzzle, sealed, answer, dev, key | Require editor authorization and bounded, verified examples. Ignore client dev flags. |
| duel/practice.functions.ts L785 | `savePuzzleDemoFn` | Other | Validator puzzle, sealed, log, dev, key | Require editor authorization and bounded, verified examples. Ignore client dev flags. |
| duel/practice.functions.ts L826 | `saveStagedDemoFn` | Other | Validator puzzle, sealed, log, dev, key | Require editor authorization and bounded, verified examples. Ignore client dev flags. |
| duel/share.functions.ts L30 | `recordShareEventFn` | Required | Validator | Accept bounded attribution only. Never grant membership. |
| duel/time.functions.ts L7 | `serverTimeFn` | Other | — | Return server time only. |
| economy/economy.functions.ts L51 | `getCatalogue` | Other | — | Resolve wallet, ownership and allowed asset IDs server-side. Project public cards. |
| economy/economy.functions.ts L59 | `getAvatarOptions` | Other | — | Resolve wallet, ownership and allowed asset IDs server-side. Project public cards. |
| economy/economy.functions.ts L67 | `getMyWallet` | Required | — | Resolve wallet, ownership and allowed asset IDs server-side. Project public cards. |
| economy/economy.functions.ts L76 | `getMyInventory` | Required | — | Resolve wallet, ownership and allowed asset IDs server-side. Project public cards. |
| economy/economy.functions.ts L85 | `getMyLoadout` | Required | — | Resolve wallet, ownership and allowed asset IDs server-side. Project public cards. |
| economy/economy.functions.ts L94 | `equip` | Required | Validator slot, itemId | Resolve wallet, ownership and allowed asset IDs server-side. Project public cards. |
| economy/economy.functions.ts L114 | `setAvatar` | Required | Validator | Resolve wallet, ownership and allowed asset IDs server-side. Project public cards. |
| economy/economy.functions.ts L146 | `getPublicCard` | Required | Validator playerId | Resolve wallet, ownership and allowed asset IDs server-side. Project public cards. |
| feed/feed.functions.ts L13 | `eventFeedFn` | Required | — | Apply blocks, age, deletion, board and online visibility before naming anyone. |
| friends/friends.functions.ts L48 | `friendsOverviewFn` | Required | — | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L55 | `friendsWaitingFn` | Required | — | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L62 | `friendProfileFn` | Required | Validator playerId | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L70 | `friendSearchFn` | Required | Validator query | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L78 | `friendRequestFn` | Required | Validator playerId | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L86 | `friendLinkRequestFn` | Required | Validator token | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L94 | `friendRespondFn` | Required | Validator requestId, accept | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L105 | `friendRemoveFn` | Required | Validator playerId | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L113 | `friendBlockFn` | Required | Validator playerId | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L121 | `friendUnblockFn` | Required | Validator playerId | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L129 | `friendReportFn` | Required | Validator playerId, reason | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L140 | `friendInviteFn` | Required | Validator playerId | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L148 | `friendChallengeFn` | Required | Validator playerId, code | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L159 | `friendLinkFn` | Required | Validator reset | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L167 | `friendLinkOwnerFn` | Required | Validator token | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L175 | `friendShowOnlineFn` | Required | Validator show | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| friends/friends.functions.ts L185 | `friendBeatFn` | Required | Validator activity | Bind both parties, current relationship, blocks and recipient limits. Scope invite links. |
| home/dailyCounts.functions.ts L25 | `dailyPlayedTodayFn` | Other | Validator | Return aggregate counts only. |
| home/featuredToday.functions.ts L13 | `featuredTodayFn` | Required | — | Use the server calendar and public content. |
| home/rival.functions.ts L12 | `rivalLineFn` | Required | — | Apply relationship and activity visibility. |
| home/weekChange.functions.ts L20 | `ratedWeekChangeFn` | Required | — | Scope history to the caller and server week. |
| identity/identityEvents.functions.ts L12 | `recordIdentityEventFn` | Required | Validator event, who, slot, reason | Bound event names and props. Assign actor server-side. |
| identity/roomCards.functions.ts L16 | `roomCardsFn` | Required | Validator roomId | Require current room audience and return public fields. |
| identity/roomLooks.functions.ts L14 | `roomGameLooksFn` | Required | Validator roomId, game | Require room audience. Resolve equipped assets from inventory. |
| leaderboards/hills.functions.ts L21 | `hillBoardFn` | Required | Validator game | Respect board visibility and public aliases. |
| leaderboards/hills.functions.ts L29 | `hillKingsFn` | Required | — | Respect board visibility and public aliases. |
| leaderboards/leaderboards.functions.ts L32 | `ratingBoardFn` | Required | Validator board, scope, period, offset | Bind preference writes to self. Apply visibility before ranking output. |
| leaderboards/leaderboards.functions.ts L48 | `aroundBoardFn` | Required | Validator board, scope, period | Bind preference writes to self. Apply visibility before ranking output. |
| leaderboards/leaderboards.functions.ts L63 | `dailyTopBoardFn` | Required | Validator kind, day, scope | Bind preference writes to self. Apply visibility before ranking output. |
| leaderboards/leaderboards.functions.ts L78 | `dailyAroundBoardFn` | Required | Validator kind, day | Bind preference writes to self. Apply visibility before ranking output. |
| leaderboards/leaderboards.functions.ts L92 | `boardVisibilityFn` | Required | — | Bind preference writes to self. Apply visibility before ranking output. |
| leaderboards/leaderboards.functions.ts L99 | `setBoardVisibilityFn` | Required | Validator show | Bind preference writes to self. Apply visibility before ranking output. |
| pass/pass.functions.ts L36 | `getPassFn` | Required | — | Verify season, earned level and single claim. Restrict test operations to testers. |
| pass/pass.functions.ts L44 | `claimPassRewardFn` | Required | Validator track, level | Verify season, earned level and single claim. Restrict test operations to testers. |
| pass/pass.functions.ts L56 | `testPremiumFn` | Required | — | Verify season, earned level and single claim. Restrict test operations to testers. |
| pass/pass.functions.ts L64 | `passLevelSeenFn` | Required | Validator level | Verify season, earned level and single claim. Restrict test operations to testers. |
| pass/pass.functions.ts L73 | `passJoulesSinceFn` | Required | Validator sinceMs | Verify season, earned level and single claim. Restrict test operations to testers. |
| plus/plus.functions.ts L27 | `plusStatusFn` | Required | — | Verify entitlement, tester status and archive eligibility on the server. |
| plus/plus.functions.ts L34 | `plusTestPurchaseFn` | Required | Validator plan | Verify entitlement, tester status and archive eligibility on the server. |
| plus/plus.functions.ts L48 | `plusSetMarkFn` | Required | Validator on | Verify entitlement, tester status and archive eligibility on the server. |
| plus/plus.functions.ts L56 | `dailyArchiveFn` | Required | — | Verify entitlement, tester status and archive eligibility on the server. |
| plus/plus.functions.ts L63 | `dailyArchiveStartFn` | Required | Validator kind, day | Verify entitlement, tester status and archive eligibility on the server. |
| plus/plus.functions.ts L82 | `earlyAccessFn` | Other | — | Verify entitlement, tester status and archive eligibility on the server. |
| practice/progress.functions.ts L20 | `getMyPracticeProgressFn` | Required | — | Scope progress to self and version. Acknowledge once. |
| practice/progress.functions.ts L30 | `markPracticeRefreshNoteSeenFn` | Required | — | Scope progress to self and version. Acknowledge once. |
| profile/ratedWins.functions.ts L16 | `ratedWinCountFn` | Required | — | Use settled wins owned by the caller. |
| push/push.functions.ts L40 | `savePushSubscriptionFn` | Required | Validator endpoint, keys, p256dh, auth | Bind endpoint and preferences to caller. Validate destinations and deduplicate receipts. |
| push/push.functions.ts L58 | `removePushSubscriptionFn` | Required | Validator endpoint | Bind endpoint and preferences to caller. Validate destinations and deduplicate receipts. |
| push/push.functions.ts L68 | `pushSettingsFn` | Required | — | Bind endpoint and preferences to caller. Validate destinations and deduplicate receipts. |
| push/push.functions.ts L77 | `setPushSettingsFn` | Required | Validator | Bind endpoint and preferences to caller. Validate destinations and deduplicate receipts. |
| push/push.functions.ts L88 | `notePushAnswerFn` | Required | Validator answer, moment | Bind endpoint and preferences to caller. Validate destinations and deduplicate receipts. |
| push/push.functions.ts L104 | `notePushOpenedFn` | Required | Validator event | Bind endpoint and preferences to caller. Validate destinations and deduplicate receipts. |
| rated/career.functions.ts L12 | `careerFn` | Required | Validator player | Return authorized settled records only. |
| rated/multi/multi.functions.ts L11 | `ratedMultiSizesFn` | Other | — | Check eligibility and allow one active queue position. |
| rated/multi/multi.functions.ts L16 | `joinRatedMultiQueueFn` | Required | Validator size, choice | Check eligibility and allow one active queue position. |
| rated/rated.functions.ts L37 | `ratedStatusFn` | Required | — | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L44 | `ratedQueueJoinFn` | Required | Validator format, choice | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L57 | `ratedQueuePollFn` | Required | — | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L65 | `ratedQueueLeaveFn` | Required | — | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L73 | `ratedMatchFn` | Required | Validator matchId | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L83 | `ratedOpponentScoreFn` | Required | Validator matchId | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L98 | `ratedGhostFn` | Required | Validator matchId | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L109 | `ratedProgressFn` | Required | Validator matchId, round, score | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L123 | `ratedSettleFn` | Required | Validator matchId | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L136 | `ratedRematchFn` | Required | Validator matchId | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L147 | `ratedHeadToHeadFn` | Required | Validator opponentId | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L161 | `ratedRoomFn` | Required | Validator roomId | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L176 | `ratedStakesFn` | Required | Validator matchId | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/rated.functions.ts L190 | `ratedStakesEstimateFn` | Required | Validator format, choice | Require match ownership and current phase. Compute settlement once from stored scores. |
| rated/ratedEvents.functions.ts L12 | `recordRatedEventFn` | Required | Validator | Treat event input as telemetry only. |
| rated/ratings.functions.ts L28 | `getMyRatingsFn` | Required | — | Project allowed players and use stored ratings. |
| rated/ratings.functions.ts L39 | `getRatingsForFn` | Required | Validator playerId | Project allowed players and use stored ratings. |
| rated/ratings.functions.ts L57 | `placementStatusFn` | Required | — | Project allowed players and use stored ratings. |
| rated/ratings.functions.ts L65 | `getTierLadderFn` | Required | — | Project allowed players and use stored ratings. |
| replay/replay.functions.ts L18 | `roundReplayFn` | Required | Validator roomId, roundNumber | Require authorized audience and completed reveal. Omit private logs. |
| replay/replay.functions.ts L32 | `gameReplaysFn` | Required | Validator roomId | Require authorized audience and completed reveal. Omit private logs. |
| safety/safety.functions.ts L21 | `safetyStatusFn` | Required | — | Bind warnings and name changes to caller and current moderation state. |
| safety/safety.functions.ts L30 | `ackWarningFn` | Required | — | Bind warnings and name changes to caller and current moderation state. |
| safety/safety.functions.ts L39 | `pickForcedNameFn` | Required | Validator name | Bind warnings and name changes to caller and current moderation state. |
| seasons/seasons.functions.ts L24 | `getMySeasonsFn` | Required | — | Scope rewards to owner and season. Deduplicate acknowledgment. |
| seasons/seasons.functions.ts L32 | `seasonRewardSeenFn` | Required | Validator season | Scope rewards to owner and season. Deduplicate acknowledgment. |
| shop/shop.functions.ts L40 | `getShopFn` | Required | Validator section | Price on server, debit atomically and restrict test grants. |
| shop/shop.functions.ts L52 | `shopStatusFn` | Required | — | Price on server, debit atomically and restrict test grants. |
| shop/shop.functions.ts L60 | `buyItemFn` | Required | Validator itemId, requestId | Price on server, debit atomically and restrict test grants. |
| shop/shop.functions.ts L72 | `buyBundleFn` | Required | Validator requestId | Price on server, debit atomically and restrict test grants. |
| shop/shop.functions.ts L81 | `testPackFn` | Required | Validator pack, requestId | Price on server, debit atomically and restrict test grants. |
| shop/shop.functions.ts L93 | `wishlistFn` | Required | Validator itemId, on | Price on server, debit atomically and restrict test grants. |
| tournaments/events.functions.ts L15 | `bigEventFn` | Required | Validator eventId | Return published events and visible winners. |
| tournaments/events.functions.ts L35 | `hallOfFameFn` | Required | — | Return published events and visible winners. |
| tournaments/tournaments.functions.ts L37 | `tournamentHubFn` | Required | — | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L45 | `tournamentEventFn` | Required | Validator eventId | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L55 | `tournamentEnterFn` | Required | Validator eventId, entry | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L66 | `tournamentRemindFn` | Required | Validator eventId, on | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L77 | `arenaReadyFn` | Required | Validator eventId | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L85 | `arenaPollFn` | Required | Validator eventId | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L94 | `arenaLeaveFn` | Required | Validator eventId | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L103 | `arenaBoardFn` | Required | Validator eventId | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L112 | `scoreAttackStartFn` | Required | Validator eventId | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L120 | `scoreAttackBoardFn` | Required | Validator eventId | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tournaments/tournaments.functions.ts L130 | `myTrophiesFn` | Required | — | Bind entry, eligibility and attempt to server schedule. Enforce arena visibility. |
| tv/tv.functions.ts L22 | `tvCodeFn` | Required | Validator roomId | Issue only to a seated player in the requested active room. |
| tv/tv.functions.ts L39 | `tvViewFn` | Optional | Validator code, sound | Scope to a live room display. Never accept seat authority from a TV code. |
| tv/tv.functions.ts L64 | `tvCardsFn` | Optional | Validator code | Scope to a live room display. Never accept seat authority from a TV code. |
| tv/tv.functions.ts L87 | `tvReplayFn` | Optional | Validator code, round | Scope to a live room display. Never accept seat authority from a TV code. |
| you/brainProfile.functions.ts L12 | `brainMediansFn` | Required | — | Return aggregates with a minimum sample size. |

## Ten to fix first

| Order | Owner | Release evidence |
|---|---|---|
| 1 | Database | Replace blanket policies and excess grants. Prove cross-room, answer and profile isolation under effective API roles. |
| 2 | Safety | Classify public and shared rooms as stranger contexts. Prove age, friendship and block handling on send and delivery. |
| 3 | Accounts | Confirm logout, clear local identity and stop push across tabs and account switches, including failures. |
| 4 | Rooms | Recheck active seat and host atomically. End removed players’ access and support immediate TV revocation. |
| 5 | Gameplay | Prove phase-safe responses and exactly one settlement across every game mode, replay and reconnect. |
| 6 | Operations | Require working moderation and quota dependencies. Bound mail, replay, fan-out and storage independently. |
| 7 | Identity | Normalize email responses, verify linking and session expiry, and alert on stalled deletion. |
| 8 | Privacy | Separate result sharing from invitations, minimize lock-screen text and enforce recipient budgets. |
| 9 | Data | Prove retention jobs run, minimize linked logs and queues, and verify shared-device reset. |
| 10 | Release | Enforce reviewed CSP, check real build secrets and dependencies, and resolve both failed checks. |

## Only the live Supabase and Cloudflare settings can confirm

- **Supabase database and Realtime.** Applied migration versions, actual default grants and exposed schemas, view owners, RPC privileges, publication membership, private channel enforcement and any Storage bucket policies.
- **Supabase Auth.** Guest hook, CAPTCHA enforcement, provider and password settings, linking, redirect allowlist, email confirmation, OTP lifetime, SMTP quotas, JWT lifetime, refresh rotation and session revocation settings.
- **Supabase operations.** Scheduled jobs and last successful runs, deletion backlog, backup expiry, log drains, dashboard roles and cost alerts.
- **Cloudflare edge.** Worker routes and preview isolation, trusted client-address handling, Turnstile hostnames, WAF and rate rules, cache bypass for private responses, deployed headers and binding scopes.
- **Cloudflare operations.** Request sampling and redaction, Logpush destinations, retention, CPU and spend limits, deployment permissions and secret rotation records.
