# Pre-deploy audit · 27 December 2026

## Must fix before deploy

**Hold new matches until the first two checks are covered.** The old game records tested cleanly. The danger is what happens when old and new versions meet.

1. **Keep old phones out of newly dealt games until they refresh.** The old phone got the right score on only 3 of 84 additional replay fixtures. It also cannot show Ready during most new ranked intros. Let existing rounds finish.
2. **Pause ranked searches across the database change.** An hour-old abandoned search became matchable again in the migration test. Keep the queue closed until only the new server is polling and the ten-second window has passed.
3. **Keep the separate live Worker off the public route.** With all three switches off and a test key installed, the original socket still opened. Confirm the route is absent or disabled before shipping. The main app can ship independently of this Worker.
4. **Check the retirement list before migrations and again after the last old server stops.** Unexpected entries can halt the migration. An old server can also put Flash and Slider back into the database totals. I reproduced the change from 321 stars back to 327.

Compared `main` at `73e2e2bc2` with `claude/gameplay-batch-dec22` at `2827902c2`. Paths are relative to the repository. SQL filenames below are in `supabase/migrations/`. All tests used local data. No production queries, deploys or changes to game code.

### 1 · Old phones can play different rules and miss Ready

**Proof.** I passed the additional entries in `scripts/fixtures/replay-runs.json` (zero-based indices 347–430) to **main's** `src/lib/replay/steppers.ts:219,323,376` using `makeStepper` and `replayToEnd`. Of 84 runs, 70 gave a different score and 11 had no stepper. Minefield #348 gave 6 for a stored 200. Bubble #354 gave 0 for 192. The server still decides the award. This measures incompatible simulation and replay, not a percentage of players who will lose points.

The new server stamps rated and tournament rooms in `src/lib/rated/rated.server.ts:650–679,1014`. The policy in `20261227110000_round_deal_at_countdown.sql:13–45` withholds the full board for up to 30 seconds for all but seven games. The new client reads a brief. Main's `src/lib/duel/api.ts:80–96` reads only released boards, and `src/routes/duel.$code.tsx:1192–1196,1621–1627` requires the board to mount RoundIntro. An old seat can remain on the title while everyone waits. Main's `src/lib/appUpdate.ts:225–242` holds updates during intro and play. Version logging at submission is too late (`src/lib/appVersion.ts:47–62`).

**Release check.** Resume an old installed app into a new rated match and require a refresh before seating. Check two phones reach Ready, see the same board and submit under the same rules. Cover Practice packs too. `src/lib/duel/practice.functions.ts:637–676` takes types and count without a supported revision, while main's `src/lib/offline/packs.ts:104–112` labels incoming deals with the local build's stamp and `:66–80` takes the first deal without comparing its revision.

### 2 · The queue migration makes absent players look present

**Proof.** I inserted an unclaimed mixed best-of-three search with a join time one hour in the past before the batch. After `20261226120400_rated_queue_and_rematch.sql:17–35,46–76`, its new `seen_at` was migration time and `mm_queue_claim` returned true without a poll. The default applies to existing rows. The new server refreshes that field on each poll (`src/lib/rated/rated.server.ts:531–554`). Main's `src/lib/data/rated.server.ts:63–74` calls the claim without renewing it. If the upload fails after SQL, even active searches on the old server can age out.

**Release check.** Drain searches and wait more than ten seconds after migration before reopening on the new server. Verify a stale row cannot pair and two freshly polling accounts can. Keep ranked paused if the Worker rolls back.

### 3 · The original live socket ignores the newer switches

**Proof.** In local workerd with `workers/live/wrangler.jsonc` defaults, empty settlement URL and only a disposable signing key, field, crowd and show returned 503. The original supported list returned 200 with `blockfall@4` and the original WebSocket opened. `workers/live/src/index.ts:45–75` checks key length for that branch. `workers/live/src/object.ts:106–121` accepts the socket before a ticket. Ticket checks still apply to play. I found no evidence that this grants a seat or settles a result.

The Worker is separately deployed, with workers.dev disabled (`workers/live/wrangler.jsonc:1–13`). The main app's settlement entry is gated in `src/server.ts:112` and tickets are refused in `src/lib/live/field/live.functions.ts:14–17`. I could not see the dashboard route. If the Worker is unbound, this release check is satisfied. Before binding it, require the off-state test to cover the original socket as well.

### 4 · Retirement migrations and old server startup disagree

**Proof.** `20261224150000_flash_retired.sql:6–17` requires the current list to be a subset of its 23 IDs. Even an already-retired Slider fails this first guard. `20261226115900_slider_retired.sql:6–17` then sets 24 retired and 321 stars. Both guards pass on the main schema. Compare the live singleton against the **first** target before applying anything. Reconcile unexpected IDs without discarding them.

I saved the main singleton, applied the batch, then called `game_retirement_sync` with the saved values. It returned true and restored 22 retired and 327 stars. `20261117300000_retired_games.sql:52–74` accepts either list. `src/lib/data/retirement.server.ts:16–36` caches a successful sync per process, so a new process that already synced may never repair a later old write. After cutover verify exact IDs and 321 stars on a fresh counting call. This affects totals and badge eligibility. Stored stars remained intact.

## Fix soon after

### 5 · Old offline runs can land on the next account

Main's `src/lib/offline/queue.ts` stored no player. The upgraded `src/lib/offline/queue.ts:130–140,202–215,286–306` includes every ownerless run for any signed-in player, then sends the deal without a player field. Pack seals contain the seed, with no owner (`src/lib/duel/practice.functions.ts:666–667,708–714`). On a shared install, A plays offline before updating, B signs in first and the queue can credit B. The new per-player filter protects records carrying an ID. Ask who should receive legacy runs before syncing them on a shared device.

### 6 · A deferred upgrade can strip the last working install's pictures

`src/lib/offline/sw.template.js:63–68,315–334,379–389` calls `dropStaleMedia` when downloading is deferred or app storage runs out. It deletes changed files from the one shared media cache before replacements arrive. The old page remains available at lines 170–178. All 108 changed files under `public/tiles/` previously used that shared cache, so falling back to the old app cache cannot normally recover those tiles. A phone that updates on data saver and then loses signal can open Practice with missing pictures. Keep the previous copy until a replacement is stored. Test the old installed build with a deferred update followed immediately by airplane mode.

### 7 · A queued Flash run is permanently rejected

`src/lib/duel/catalogue.ts:114–118` retires Flash and Slider. `src/lib/duel/practice.functions.ts:696–701` rejects a queued retired game before grading. `src/lib/offline/queue.ts:271–300` marks it resolved and eventually removes it. Flash could be packed on main. Slider was online only, though an interrupted online submission can also be queued. This is explicit retirement policy, separate from replay correctness. Decide whether to honour pre-cutover runs. At minimum explain the retirement in `src/components/offline/OfflineRuns.tsx:28–34`, which only says “Couldn’t be confirmed”.

## Minor

### 8 · An old Safe Cracker pack can promise offline play when none is available

`src/lib/offline/offlineStatus.ts:35–36` moves Safe Cracker online. `src/lib/offline/packs.ts:46–61` excludes it from top-ups but still counts any playable game's old deals. With only Safe Cracker left, `src/components/offline/useAnySaved.ts:18–22` reports a saved game while `src/routes/practice.tsx:559,1125,1470` refuses offline play. Count only games eligible for offline play.

### 9 · The release script and the size review quote different limits

`scripts/deploy-local.sh:225–229,261–271` prints a 10 MB gzip limit and continues after a successful dry run. `docs/build-dec-2026/server-cost-size.md:15–29` cites a newer 64 MiB uncompressed limit. The build exceeds the former and fits the latter. The exact measurements are below. The size message alone does not establish an upload failure. Confirm the applicable [Cloudflare limit](https://developers.cloudflare.com/workers/platform/limits/) before committing the migrations. I could not independently retrieve that page or inspect account limits. Align the script and deployment notes, including the CI summary in `.github/workflows/deploy-cloudflare.yml:225–231`.

## Evidence and limits

- **Migration order.** The repository runner listed 192 files and accepted all 37 additions through `refusalsFor` (`scripts/migrate-lib.ts:309–353`). No duplicate version or edit to a previously shipped migration. New versions run from `20261224100000` through `20261227120000`, after main's `20261218121000`. The live runner commits one file at a time, so a later error leaves earlier changes in place. Check the live ledger against this order.
- **Database exercise.** Applied the history in lexical order in PGlite with Supabase roles, minimal auth objects and publication, omitting pg_cron installation. One run used an empty schema and one added the old queue row and saved the retirement singleton before the batch. No SQL errors. Review of migration-time writes found retirement settings, switch seeds and badge wording, and no direct rewrite of saved deals, round results or input logs. The cleanup in `20261227100000_round_play_record.sql:42–70` acts on new temporary commits older than 14 days when play starts. The unique play index in `20261225100000_practice_play_once.sql:9–20` is on a newly created table. Production row counts, lock duration, hosted auth, Realtime, cron and the actual migration ledger remain unverified.
- **Repeated definitions.** The later queue lease, pass claim, practice receipts, live feed and race-ghost files replace earlier definitions of `mm_queue_claim`, `pass_claim_reward`, `practice_store_play`, `practice_keep_challenges`, `event_feed` and `room_topic_allowed`. The final definitions installed together. The later pass function claims before payout and the receipt window changes from 60 to 400 days. I did not exercise real balances or concurrent payouts.
- **Old rounds on new code.** Used main's unmodified 347 fixtures with both versions of `scripts/replay-server-table.ts` and `gradeAnswer`. All stored scores and hashes of serialized server replay outputs matched. In 2,358 grading probes across three old deals per registry entry, only `extra.diag` differed. These probes used blank and simple inputs, not full solutions. All 393 old public/private pairs sealed locally with main's practice code opened under the batch with the same test key. Opening a seal does not override retirement or account rules.
- **Other checks.** Practice stamps current for 131 registered types. 108 signature rows changed relative to main, broader than the 22-game guide update. Roster checks passed with 107 playable games, three practice only and Rummy Rush excluded from ranked. Offline delta, media refresh and art checks passed (55, 718 and 100 assertions). Live gate, silence and all four local Worker checks passed. Fair commits passed 27 checks. The fair-intro script skipped database play because native PostgreSQL binaries were unavailable.
- **Final revision.** Reran the 347-run comparison and `scripts/replay-check.ts` on `2827902c2`. All 19,065 replay checks passed across 743 stored runs. A clean production-mode Cloudflare build in a temporary copy with placeholder Supabase settings passed. Wrangler 4.153.0 dry run with the deploy script's date and output options measured **36,894.31 KiB raw and 10,536.71 KiB gzip**, with 5,707 static files. The earlier `ef82be091` build measured 36,894.23 and 10,535.72 KiB respectively. The intervening commits changed presentation, tests and documentation. The migration, Worker and offline library files tested earlier were unchanged.
- **Scope.** Targeted checks only. Keep the scheduled full suite and a real installed-phone upgrade test. I did not verify every screen, sound or motion effect on devices.
