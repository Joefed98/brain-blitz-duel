# History: Speed, offline, security and data

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). Loading and speed fixes, the typed data layer, analytics, battery, offline practice, haptics, security fixes before the Supabase move, the practice receipt bound, and the old "Trusted client inputs" ruling.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

- **Speed fixes 1 and 5** (8 Nov 2026, `docs/speed-fixes-nov-2026.md`; presentation and loading only, no stamps):
  the phone never imports `registry.ts` (only `*.server.ts` and `puzzles.ts` may; game-catalogue-check). Names,
  categories, clocks and the timing helpers come from the light `src/lib/duel/catalogue.ts` (data generated into
  `catalogue.data.ts`); a game's Stage, Reveal and intro example from its own chunk (`gameModules.ts`, generated;
  `gameLoader.ts` `loadGameDef` / `preloadGame` / `useGameDef`; `components/duel/GameParts.tsx`). Rooms preload the
  current and next round's game, practice awaits the game's chunk with its deal, the Daily and challenges preload
  theirs. Sounds (`src/lib/sound.ts`): the first tap decodes only group `core`; rooms load `room` and `voice`; a
  game's intro and stage call `loadGameSounds(type)` (its own `<gameId>.…` slots plus `voice` and `arc_*` / `pz_*`),
  the last two games kept, five decodes at once; a slot not yet decoded is silent and fetched; rooms decode the next
  round's sounds during the current one and the intro's Ready waits for `gameSoundsReady` (sound-on-demand-check).
  Checks that play every slot call the checks-only `loadAllSounds()` after `unlockAudio()`. `bun
  scripts/perf-budget.ts` reports the first-screen download (1,519 KB / 419 KB gzip, was 4,651 / 1,397) and the first
  tap's decoded sound (≈9 MB, was ≈107).
- **Speed fixes F1 and F2** (Dec 2026, `docs/audit-dec-2026/speed-and-smoothness.md`; loading and drawing only, no
  stamps): the Games tab and a game's page no longer load the practice round's code: its screens come from
  `src/components/practice/practiceRound.tsx` (`loadPracticeRound`, awaited with the deal; Suspense falls back to the
  "Making a puzzle" screen), a game page warms them when idle, and its "?" help is lazy. A game page's goal and how-to
  lines come from `src/components/games/gameGuide.data.ts`, written by `bun scripts/game-guide.ts` (**re-run it after
  changing a game's instructions or a Speed level's lines**; game-guide-check fails until then, and also fails if the
  catalogue's modules import the help text, bandParts or the practice round again). `signature.ts` reads the band specs
  through `bandSpecsRef.ts`. The catalogue's tile names are fitted in one batch (all tiles' writes, then reads, per step;
  settled fits cached by name and width), the same results as before.
- **App speed and flow** (24 Dec 2026, `claude/app-speed-flow-dec24`; loading, drawing and hand-overs only: no rule,
  score, grade, stamp, stored row or sound file changes). Measured on production builds with `scripts/speed/flow-timing.ts`
  (a tool, not a check: a local database and Realtime stand-in, HTTP/2 and brotli, CPU 4x, 100 ms, 750 KB/s).
  *One game without the others*: the phone build splits the shared files every game reads (`src/lib/build/splitShared.ts`:
  the sims' constants, the sound list, the renderers' helpers) into one part per declaration, so a game fetches the parts it
  reads; tables with a row per game (`KEYED_TABLES`) are read through the loaded games' rows (`src/lib/duel/gameRows.ts`,
  awaited by `gameLoader.ts`); `src/lib/build/fileLayout.ts` then puts small files where they are always loaded together,
  and Vite's preload helper looks its links up once instead of once a file (`quickPreload`: the build stops if Vite's own
  changes). The intro's demo art, a practice round's reveal (`practiceRevealParts.ts`) and a room's reveal, podium and
  highlights (`roomReveal.tsx`) load after the round's own code. **Never import `AnswerReveal`, `revealRenderers` or the
  replay steppers from what a round starts with** (game-code-split-check). *Music last*: `src/lib/loadLane.ts`; a music file
  asked for while a game's code or first sounds are on their way waits for them (10 s at most), is fetched at low priority,
  and fades in over 1.2 s when it arrives mid-round; a game's many small start sounds come 16 at a time once its intro is up
  (5, as they decode, before that). *The Daily*: its page loads the round's screens alone, the results screen (every game's
  art) during the run, and a first intro no longer waits for a second clock measurement. *Tabs*: the other tabs' code is fetched in idle moments and as a finger
  goes down (`src/lib/nav/tabPreload.ts`); the Games tab's tiles draw the names and stars in view first and the rest just
  after the paint, and a name drawn before starts on its known fit (`GameTile.tsx`; never read `window.innerWidth` per tile:
  it lays the page out); Compete's hub and trophies keep their last answer for 10 minutes while a fresh one comes. *Words*:
  a sent word shows at once as sent and settles on the server's answer (`PendingWords.tsx`, drawn by FeedbackStage; the
  server still judges every word). *Rooms* (`src/lib/duel/roomHandover.ts`): the results screen opens with everyone's scores
  read, a player's own score comes with its event, the other phones step in after 1.2 to 2.1 s instead of 2.5 s, a step taken
  whose event was lost is noticed 0.7 s later instead of 3 s, a reveal that failed to load is asked for again, and a phone
  back on the network reads the room at once. *Audit findings*: 6 (a Daily that failed to load says so, with Try again:
  `DailyStatus.failed`), 8 (the launch cover holds, 2.5 s at most, while Home's Play has no game), 9 (Games tab, above),
  14 (one sound per dropout), 15 (room-e2e-check's stalled Start). It ran Vite's dev server, whose first Start compiles
  the generator and so every game: 132 s after the tap on this branch, against the check's 60 s; on the batch before it,
  the dev server ran out of memory. Since 25 Dec 2026 (Joe) it builds the app for production first and plays on that,
  with every deadline and assertion as it was. **Its build is held to a small memory** (one bundler thread, a 1.5 GB
  heap): left to itself `vite build` peaks at 5.0 GB, held, the whole check peaks at 4.0 to 4.3 GB and takes about 10 s longer. The
  production server ignores SIGTERM: a check that starts one must kill it (SIGKILL), or each run leaves about 500 MB
  behind. A Start that deals nothing in time is reported with the calls it was waiting for. What was left in other
  sessions' files is listed for a follow-up in `docs/build-dec-2026/app-speed-flow.md`. Numbers for every game:
  `docs/build-dec-2026/app-speed-flow.md`. Checks: game-code-split-check, room-handover-check.
- **Speed fixes, PR 2** (Dec 2026, the same audit; loading, drawing and network timing only, no stamps). *L1*: a Cron
  Trigger task that needs the app's code hands its work to the app bundle (`src/lib/serverTask.ts`: the task makes a
  Request, the app answers only that exact object, `serverTaskAnswer.ts`), so the tournaments tick no longer builds a
  second copy of the generator; and nitro's `compiled` hook removes server chunks the entry can't reach
  (`src/lib/build/pruneServerOutput.ts`; Cloudflare uploads every `.mjs`). **A new task must not import the generator,
  the puzzle bank, the dictionary or the registry** (server-task-check). *F7*: the commentator's lines are their own sound group, `commentary`, loaded by a room after its moments, never by a game's start. The celebrations and moments (every `moment.*`, `rated.*`, `show.*`, `brand.*` and `shared.*` slot but the shared UI, help and lane sounds) are the `moments` group (Joe, 11 Dec 2026), except those that can play before a first round's intro (`playsBeforeAnyRound`: sign-up, the brand sounds, the tab pages, settings, the lobby, Prepare to Duel, the rated VS screen, a Daily result reopened from Home), which stay in core (36 slots, pinned in sound-moments-check): never at the first tap (68 files, was 129), at once when a game's intro opens or a room is entered, else `MOMENTS_AFTER_CORE_MS` (1.5 s) after the first tap's core set; the intro's Ready waits for them, so a session's first reveal, tier sting or celebration is never silent (sound-moments-check). *F8/F11*: the
  first offline download waits for 8 s on the Games list with no game page open, takes `/assets/` files from the
  browser's cache, and the worker enables navigation preload. *F10*: a practice word or move check asks the rate limit
  alongside the check. *F12*: the first tap's sound fetches start after the next paint; the Daily route's round and
  results screens load lazily. *F16*: Press Start 2P is self-hosted (`gameArtFonts.css`), no Google Fonts stylesheet.
- **`src/lib/data/` — the typed data layer** (9 Nov 2026, architecture audit B2): every Supabase table read and write
  and every RPC is a typed function in one module per area (`rooms`, `players`, `results`, `async`, `challenges`,
  `chat`, `practice`, `beta`, `limits` `.server.ts`; the phone's RLS reads in `roomReads.ts` / `chatReads.ts`; never `*.client.ts`, which the server build refuses),
  on the generated `Database` type (`Db` in `db.ts`, `adminDb()` the service-role client); no `any` on a client.
  Grading and rules stay where they were. **Add new queries there, never inline** (realtime channels stay in their
  hooks). Wiring checks name the data functions (`restartRoom(`, `insertRoundResult(`…) and read the query text in
  `src/lib/data`; server-functions-check covers every room, chat, async, challenge, replay, share and terms function.
- **Analytics** (9 Nov 2026, `docs/analytics.md`; recording only, nothing players see): `analytics.events` and the
  dashboard view `analytics.player_activity` (`supabase/migrations/20261109140000_analytics_events.sql`; schema not
  exposed to the API, no grants to anon / authenticated, written only through the service-role RPC
  `record_analytics_events`; 13-month retention by pg_cron where available). **Every write goes through
  `recordEvents` in `src/lib/data/events.server.ts`** (fire-and-forget: never awaited for a reply, never throws,
  `waitUntil` on Cloudflare). The server records room, round, daily, challenge and practice moments at the edges of
  the existing server functions (next to the beta recorder's calls, which are unchanged); the phone sends only
  `CLIENT_EVENTS` (app opened, share tap, invite opened, error shown, offline game) through `recordClientEventsFn`,
  queued offline (`src/lib/analytics/clientEvents.ts`). No email, IP, user agent or name is stored.
  analytics-events-check (~8 s, server-function harness) proves the flows, the client rules, failure isolation,
  privacy, the view and retention.
- **Battery** (31 Oct 2026; presentation, sound and network timing only, no stamps; `src/lib/battery.ts`): canvases render at
  a pixel ratio of at most 2 (`canvasRatio`, also behind `arcadeCanvasRatio`); every arcade loop takes its next frame through
  `arenaFrame(loop)` / `cancelArenaFrame(loop, frame)` (none while hidden, resuming on return; once the run is over,
  `arcadeClockEnded`, or the stage locked, SteadyOrPlain's `setArenaLocked`, for 2 s it draws once a second); a new arcade
  loop must use them. The timer ring steps once a second outside arcade play screens, standings/podium rows move only when
  their contents change, the room clock ticks every 250 ms between rounds (`roomTick.ts`), waiting dots step at 2.5 Hz.
  Sound (`sound.ts`): the AudioContext is suspended ~5 s after the last source ends and woken by the next `start()`, and
  suspended while hidden. Rooms (`useDuel`): realtime refetches batched to one a second (`batched`), heartbeat and polls
  off while hidden, the 8 s safety-net poll only while the channel is down. Battery saver (Profile → settings,
  `duelz-battery-saver:v1`, `<html data-battery-saver>`, off by default): `arcadeReducedEffects()` on (fewer particles and
  glows at full pixel ratio), half the celebration sparks, endless decorative CSS motion off, puzzles' animation frames at
  30 fps (`capPuzzleFrames`; never arcade or Speed). battery-check (headless Chromium, ~2 min; `--report`,
  `--arcade=<ids> [--dpr=3]` for CPU per frame) proves idle screens at ~0 fps, loops stopping when hidden or parked, the
  ratio cap and the audio suspend.
- **Offline practice** (31 Oct 2026, `docs/offline-practice.md`; presentation, device storage and practice grading
  plumbing only, no game's rules, scoring or stamps changed): a hand-written service worker
  (`src/lib/offline/sw.template.js`, written per build to `/sw.js` by `swPlugin.ts` from vite.config.ts with the build id,
  every client file, the public files and the kept pages; production only) keeps the app, fonts, tiles, sounds and music;
  a new build's worker waits and takes over only while the updater's gate is "now" (`serviceWorker.ts`; the updater's
  reload hands over to it instead of unregistering it). Practice packs (`packs.ts`, `practicePackFn`: up to 10 deals a
  game, the public half plus the server's sealed token, tied to the game's stamps, replaced when they change) are topped
  up in the background (not with Settings' Offline practice switch off, on a metered connection or while a round is on
  screen). Since 4 Nov 2026 (`packGrowth.ts`) a new device downloads nothing until its first finished practice round
  (the top-up starts back on the list), then 3 deals a game, growing 5, 7, 9, 10 over later visits (a device that already
  held packs keeps the full target); no top-up with Battery saver, Save-Data or a 2G connection; and a browser under
  automation (`navigator.webdriver`, the checks) never tops up unless the page sets `window.__DUELZ_ALLOW_PACKS__`
  (offline-check does). A run from a pack, or with no connection, is queued in IndexedDB (`queue.ts`) and sent oldest first, after a
  sign-in refresh, to `practiceGradeQueuedFn` (practice's own grading; a deal changed on the phone is rejected:
  "Couldn't be confirmed"); confirmed runs update practice bests only. Arcade runs show the phone's own score as
  provisional, puzzles "Score pending", both with a clock (`src/components/offline/`). The nine games whose stage asks
  the server during play are online only (`ONLINE_ONLY_TYPES`, no pack). Play, Tournaments, rooms, the daily and
  challenges show an offline state (`OnlineOnly`); a slim banner and Practice's iPhone install card are shown from
  `<html data-offline>` / `data-offline-install` (`OFFLINE_BOOT`). offline-check (headless Chromium on a production
  build, 414×896 and 375×667, shard `play20`, ~5 min) proves it; ~16 MB stored with every pack full.
- **Haptics** (31 Oct 2026; presentation and device storage only, no stamps; `src/lib/haptics.ts`): main moments
  only, through one helper with named patterns (`tick`, `go`, `success`, `error`, `impact`, `celebrate`) and an adapter
  (`setHapticsAdapter`; the web Vibration API today, so Android only: iPhone Safari has none and gets nothing; a
  Capacitor plugin can plug in later without touching a call site). Moments: the countdown's 3, 2, 1 (`tick`) and GO
  (`go`) in RoundIntro; a puzzle's correct / wrong answer from the shared signals (`usePuzzleHaptics`, mounted by
  PhoneShell on puzzle screens) and its completion when the verdict lands (`useSignatureVerdict`); arcade goals, home
  runs and pots (`success`), Cue Ball's foul (`error`), lives lost and crashes (`impact`) in the sound observers
  (`feel` in `gameSounds.ts`), the arcade buzzer (`impact`, arcadeFeedback); the podium / two-player final for the
  winner (`celebrate`); the between-rounds chat toast keeps its tick (chat-notice-check asserts it). In-game moments
  pass `{ inGame: true }`: only with a live `[data-game-stage]` on screen, never in an intro demo, replay or answer
  reveal (`holdHaptics`). Every tappable control in app chrome (buttons, links, tabs, switches, radios, options, menu
  items; never inside game art) gets the light `tick` on a completed tap through `src/lib/pressFeel.ts` (Joe's
  decision, 27 Nov 2026); never on drags or routine in-game hits: **don't call `navigator.vibrate` or add a
  `haptic()` call outside the listed sites** (haptics-check's `CALL_SITES` pins them). Settings → Haptics, on by
  default (`duelz-haptics:v1`), "Not supported on this device" where there is none. haptics-check (~16 s, happy-dom).
- **Practice receipt bound** (7 Nov 2026, Code audit 5 issue 16e; `src/lib/duel/practiceReceipt.ts`): live practice
  deals are sealed with the server's deal time (`__dealtAt`, dropped by every unseal); the phone asks for a sealed start
  token (`practiceStartFn`) as the round's clock starts and sends it with the answer; practiceGradeFn holds the claim
  with the room's rule (trustedMsRemaining, 1.5 s) against the token's start (held to the deal + INTRO_MS + 5 s) or,
  with none, the intro's own start (deal + INTRO_MS); tap and action logs are held to the same receipt. Older seals keep
  the length clamp; queued offline runs keep it by design. practice-receipt-check (~1 min).
- **Security fixes before the Supabase move** (7 Nov 2026; server only, no game's rules, scoring or stamps changed):
  *H1* every practice token seals a digest of the public half it was dealt with and
  every practice handler opens it through `openDeal` (`src/lib/duel/practiceSeal.server.ts`), merging only the public
  fields the phone sent, so a signed-out caller can't grade a board, seed, stamp or clock the server never dealt (a
  token from before the digest is refused; a queued run from one comes back "Couldn't be confirmed"); Hanoi's table is
  built only for a legal board (`towerBoardLegal`, at most 10 discs) and kept 8 at most, Rings' cache keyed by the
  folded pattern. *M2* one name cleaner, `displayName.server.ts` (NFKC, no control / bidi / zero-width characters, 14
  code points, offensive names checked with look-alikes folded, reserved names Joulz / Duelz / staff words) for room
  create and join, the daily, challenges and the room-to-challenge copy; chat takes the same strip and `censorChat`.
  *M4* create buckets fail closed except while `take_rate_limit` is missing; per-address buckets (`withinIpRateLimit`,
  a hash of cf-connecting-ip, never stored) on practice deals, packs, grades and checks, the demo key and creates;
  per-user buckets on room and challenge starts and lobby looks. *M5* `src/lib/securityHeaders.ts` on every production
  response (frame-ancestors self and lovable.dev, nosniff, referrer policy, HSTS over HTTPS; no script CSP yet). *M6* a
  player who left can't answer, READY, check words or moves, or change their look (`playerHasLeft`). *M7* intro-demo
  saves in a production build need the server's `INTRO_DEMO_SAVES=1`. *L1* `dbError` (`src/lib/duel/dbError.ts`)
  logs and returns a plain message; room ids checked as uuids first. *L3* chat's gap and per-room cap as atomic
  buckets. *L4* room shares up to 16 players, the terms date the server's, beta events limited. *L7* no seeds in logs.
  *L8* `PRACTICE_SEAL_KEY` (tokens `k2.`), older tokens still open on the service-role key's digest. *L13* a standard
  puzzle's body cut to its cap before the standard grader (`standardParts`). *H2* (8 Nov 2026, Joe's option (a)): a
  daily's or challenge's solutions stay on the server until the room's window closes (`SolutionLock` in `asyncRoom.ts`,
  `solutionLockFor` / `lockedExtra` in `asyncRoom.server.ts`): `asyncRoundReveal` and `challengeRoundBoard` take the
  server's `nowMs` and, while locked, return the public half only, summaries worked out from it, no answer line, and
  every result row's `extra` without the private half's field names at any depth (some extras keep `minMoves` or `par`);
  the final board's rows too; the player's own score and answer come at once; arcade rounds and games with nothing
  private are never locked. The reveal draws "Solution unlocks at midnight" / "Solution unlocks when the challenge
  closes" in the board's place (`AnswerReveal` `solutionLock`, `revealLockLine` in `asyncApi.ts`). security-fixes-check
  (~9 s) sweeps a throwaway daily and challenge attempt and every active puzzle's stored extra.
- **Speed fixes 2, 4 and 6** (8 Nov 2026, `docs/speed-fixes-nov-2026.md`, from `docs/audit-nov-2026/performance.md`;
  network and device storage only, no stamps). *Offline download*: a device without a finished practice round, or on
  Save-Data / metered / 2G / Battery saver / a room on screen, registers `/sw.js?fill=later` (`registrationUrl`), whose
  install downloads nothing; the download comes from the page's FILL message (`requestWorkerFill`, never awaited by the packs,
  under `offlineDownloadAllowed`, which also holds packs while a room, daily or challenge is on screen); any install
  defers on those connections or with a room open (`fillDeferred`); a download fetches only what changed
  (`CONFIG.appHash` from swPlugin, the record `/__joulz-manifest`; kept media hashed on the phone only when the record
  doesn't know it). Devices with `/sw.js` keep it. *Results refetch*: `ROOM_RESULT_COLUMNS` (`roomResults.ts`)
  leaves out `answer`; this device's own answers come once a row by id (`OwnAnswers`); other players' rows carry
  `answer: null` (replays fetch their log through their own server calls). *Timeouts* (`src/lib/net/request.ts`):
  `POLICIES` per call (`fetch: fetchFor(...)` at the call site, `createStart`'s `serverFns.fetch` 60 s default, pack deals `POLICIES.background` 3 min,
  `supabaseRead` for the room's reads, `abortable`); only reads retry here, the answer is retried by roomSend (the
  server keeps one row); the clock's samples end at 3 s and slow ones don't replace a measured clock; a phase still
  due 3 s on re-reads the room (`CATCH_UP_AFTER_MS`). Dev servers get 6× the limits. offline-delta-check (~1 s),
  net-request-check (~15 s), server-functions-check's "results refetch" section.
- **Speed fixes 3 and 7** (9 Nov 2026, `docs/speed-fixes-nov-2026.md`; room data, network and build only, no stamps):
  room realtime is per room (`filter` on every `useDuel` and chat subscription, security L6); heartbeats go to
  `duel_presence` (`presence.server.ts`, outside `supabase_realtime`), whose reply carries the room's last-seen times
  for the phone to lay over its rows (`roomSeen.ts`); player updates apply in place; the server reads the later of
  both columns (`withPresence`, `disband_stale_room`). Migration `20261109130000_room_presence.sql` is **applied**
  (idempotent; without it the heartbeat writes `duel_players` as before). The server build is minified
  (`nitro: { minify: true }`) and `gradeAnswer` lives in `gradeAnswer.server.ts` (re-exported by generate.server), so
  the first room answer loads 5.8 MB instead of 23.6 MB. room-presence-check (~1 s); server-functions-check's
  "heartbeat presence" section.

## From the Rules section

**Trusted client inputs (updated 12 Oct 2026, ruling D):** Flash (`reaction`), Bang On
(`stopwatch`) and Ascend (`numhunt`) rounds stamped `tapRev: 1` send raw tap logs, and the
server works out every reaction, false start, distance, count reached and wrong tap from
them against the stored puzzle (`src/lib/duel/tapLog.ts`, proved by `tap-log-check`).
What remains client-side is the tap timing (the phone's synced clock, held to the round
and the 1.5 s receipt check) and which taps the phone chooses to send; fully server-timed
taps would need live streaming before money play. Unstamped rounds keep the old summary
grading. See `docs/duelz-scoring-reference.md` section 14.
- **Offline practice, the phone's own score** (24 Dec 2026, `docs/audit-dec24/offline-install.md`; behind
  `src/config/offlineScoresConfig.ts`, off; no rule, score, stamp or look changed). The phone marks an offline round with the
  server's own code (`src/lib/offline/phoneGradePlugin.ts`) and shows it as normal; the server's result replaces it once the round syncs.
  73 of 96 offline games covered. With no switch: one bad round no longer holds up the queue, one tab sends at a time, and
  a full phone no longer loses the round. Hover's Continue button, covered by an invisible layer, can be tapped again. An app whose start-up files failed (the browser stopped the worker mid-load) opens itself again once (`offline-start-check`). *25 Dec 2026, on the
  new batch*: Practice asks once more for a game's files that were cut off on their way; the room finale's Captain, retired games'
  effects and the sounds of screens that need a signal wait until used (the download was 65.6 MB with the batch's art, 63.6 MB after). *Later that day, on Joe's
  answers*: a round is sent only while the player who played it is signed in; the marking's searches for how far a board is from
  solved, for puzzles the phone doesn't mark, are taken out of its copy (`SOLVERS`); the check lines Joe approved are made.
