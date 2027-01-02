# History: Checks, CI and process

> Moved word for word out of `CLAUDE.md` on 17 Dec 2026 (main a099c357). The old "Checks" section (workflows, merge rule, shard rules, migrations from GitHub, check plumbing, baselines, any-change check lists), the old "Screenshots" section and the old "Working process" bullets.
> Dates and wording are the originals; nothing here has been updated since. Current rules live in `CLAUDE.md`.

## Checks

- **GitHub Actions: fast checks on every push, browser checks when ready** (CI cost cut, 1 Nov 2026;
  `docs/ci-cost-nov-2026.md`). Two workflows, split by `.github/ci/shards.ts` and `.github/ci/plan.ts`:
  - **Checks** (`.github/workflows/checks.yml`) on every PR open / push / reopen / leaving draft: every check that
    starts no browser (scoring, replay, standard, type-level, unit-style), shards `a`–`g`. A new push cancels the run in
    progress; PRs only (no push trigger), so a commit is checked once.
  - **Full suite** (`.github/workflows/full-suite.yml`): every check that starts Chromium, shards `play1`–`play25`
    (`play21` is the browser catch-all), plus the one job to merge on, **full-suite-passed** (success only if every
    browser shard ran and passed; skipped never counts). It runs when a PR gets the label `ready-to-merge` (and again
    on each new push while the label is on), when a PR leaves draft, by hand (Actions → Full suite → Run workflow;
    "record arcade baseline" lives here) and weekly on main (Sunday 22:41 UTC) when main changed in the past week. Add the label only when a PR is
    otherwise finished: every push while it is on re-runs the Full suite.
  - **typecheck (src)** (7 Nov 2026, `docs/audit-nov-2026/build-health.md` item 6): a Checks job beside the shards runs
    `tsc --noEmit -p tsconfig.json` (src/, ~50 s); Lovable's build strips types without checking them. scripts/ is
    not type-checked yet. ci-shards-check proves the job is there.
  - **build (production)** (9 Nov 2026): a Checks job beside the shards runs `bun run build`, the Cloudflare deploy's
    build, on placeholder public Supabase values (no secrets, nothing deployed; ~1 min) and fails on any build error,
    TanStack Start's import-protection errors included (Lovable's config: client code may not import files under a
    `server/` directory or `server-only`; `*.server.*` file names are not covered). ci-shards-check proves the job is there.
  - Flake fixes (7 Nov 2026, the audit's item 7; no limit changed): a desktop arcade play over its 60 fps limit is
    played once more only when /proc shows other processes left the browser under 1.25 cores through the judged
    play windows (arcade-lowend-check's rule); replay-play-check judges 1× and 2× on the player's own frame clock
    (ReplayCanvas caps a frame's gap at 100 ms); replay-board-check samples 14 s from the replay panel's first
    appearance; offline-check waits for the app's own reload onto a new worker before reloading.
  - Which side a check is on is worked out from its source (`.github/ci/browser.ts`: it, or a script it imports or
    spawns, launches Chromium through Playwright), never by hand; a browser check listed in a fast shard runs in
    `play21` instead. ci-shards-check proves every routine check runs exactly once, no browser starts on a push, and
    the workflows' matrices match the shards.
  - PRs that change only `docs/**`, `screenshots/**`, `*.md` or `.lovable/**` skip both, except `docs/beta-sql.md`
    and `docs/sound-cues/**` (checks read them). Each job's summary lists every check by name with pass / fail /
    timeout. Free plan, 2,000 minutes a month.
  - **Merge rule (the captain follows it; branch protection isn't available on this plan):** a PR merges only when
    Checks is green **and** full-suite-passed is green on its latest commit. When a PR is otherwise ready (fast checks
    green, review done), the captain adds the `ready-to-merge` label, waits for full-suite-passed, then merges (merge
    commit). A skipped full-suite-passed is not a pass. A docs-only PR (both workflows skipped) merges without them.
    If main moves on, merge main in: the label stays on, so the push re-runs both.
  - **Quick and full depth.** PR runs (and local runs) use quick depth for the two slow
    checks: snip-check searches every template but the full cut-time grid only for the
    one-pin and hardest templates (~90 s on CI instead of ~8 min), and puzzle-bank-check
    rebuilds 2 sampled entries per bank instead of 8 (it still verifies every entry and
    checks the SHA-256 and duplicates). **Full depth is one click:** Actions → Checks →
    Run workflow (on the branch) with "full" ticked (the default), or locally
    `bun scripts/snip-check.ts --full`, `bun scripts/run-checks.ts --full <filter>`
    (`CHECKS_FULL=1`). Use full depth after changing Snip's sim or templates, or a
    banked generator or verifier.
  - Split checks: an entry `<file>@<k>/<n>` in `shards.ts` runs part k of n
    (`--part=k/n`). puzzle-bank-check's every-entry verification is split over four of `a`–`g`
    (one part each, under 90 s on a 2-core runner); arcade-play-check's 22 active arcade games (and Letterfall) over
    `play1`–`play5`; arcade-self-replay-check's entries over eight (`@1/8`–`@8/8`; four until 24 Dec 2026, when each ran past its time; each entry on its own
    PRNG stream, so a part runs the same seeds as a whole run). Together the parts check exactly what one whole run does.
  - While working, run only the checks for what you changed (`bun scripts/<name>-check.ts`,
    or `bun scripts/run-checks.ts <filter>`). **Don't run the full suite locally.**
  - When done, open or update the PR and let Actions run the suite. Don't watch the run
    unless asked.
  - Push fixes in as few commits as possible: every push triggers a full run (a newer
    push cancels the one in progress).
  - arcade-play-check (headless Chromium) runs in the `play1`–`play5` jobs, which install
    Playwright's Chromium. Each job plays its games one at a time, as a whole run and the
    baseline recording do, so the per-game frame-time comparison is unchanged. CI never
    compares frame times with the local fixture: it uses
    `.github/ci/arcade-play-baseline.json`, recorded on a CI runner (Actions → Checks →
    Run workflow with "record arcade baseline", one job playing every game; then commit
    the artifact's file there). Without that file it applies only the absolute
    under-30-fps ceiling. Re-record after a change that should alter frame times on
    purpose. Never loosen the limits to get green.
  - Browser checks that load a page first (arcade-play, bottom-clearance, replay-play,
    beat-hold-browser, safe-area-screens) warm the cold dev server once, unmeasured, before
    anything is judged, and retry a page load that timed out once (`scripts/browser-load.ts`;
    safe-area-screens-check keeps its own copy from #64). Every wait after the load and every
    limit stands.
  - A new `scripts/*-check.ts` runs automatically (in the catch-all shard); add it to a
    shard in `.github/ci/shards.ts` if it is slow.
  - **Page screens and their checks** (14 Nov 2026, check plumbing, Joe's rules for every session):
    - New screens go in their own `scripts/screens/<area>.ts` (default export: a function returning that area's
      `ThemeScreen[]`; helpers end in `-fixture.ts`). `scripts/area-screens.ts` finds every area file (name order) and
      theme-check and no-wrap-check draw them after the core list. **Never edit `THEME_SCREENS`** (closed at
      `APPEARANCE_SCREENS`) **or the theme / no-wrap parts in `.github/ci/shards.ts`**: their jobs (`play-theme-*`,
      `play-nowrap-*`) and fixed part counts come from `PAGE_CHECK_SPLITS`, parts are split by draw count at run time, and
      ci-shards-check fails once any part passes its draw ceiling (40). Then raise that check's `parts` (and `jobs` if
      needed) in `PAGE_CHECK_SPLITS`: a pre-approved routine consequence for any session or the captain, marked "Changed with
      Joe's approval, 14 Nov 2026 (routine: page-check growth)".
    - Run every new or changed check 10 times before opening the PR: `bun scripts/repeat-check.ts <check>[@k/n] [times=10]`.
    - Write assertions about what matters (presence, relations, behaviour), never exact positions in shared lists or
      counts other areas will change.
- **Migrations from GitHub** (Wave 0, 9 Nov 2026, `docs/supabase-move/migrations-ci.md`): every push to `main`
  proves all of `supabase/migrations` on a fresh local PostgreSQL, then, right before `wrangler deploy`,
  `bun scripts/migrate.ts --live` applies the files not yet in the London project's
  `supabase_migrations.schema_migrations` through the Management API (one transaction a file, its history row first,
  stopping at the first error, so the deploy doesn't run; secrets `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF`).
  New files with DROP TABLE, DROP COLUMN, TRUNCATE or DELETE / UPDATE without WHERE are refused unless they carry
  `-- destructive: approved by Joe`; a PR may not change or delete a merged migration (only one that failed on
  main, with `-- edited: not applied live, approved by Joe`). PRs run Checks' `migrations` job (the guard and
  `--local`) and migrations-check (~5 s, shard `e`). **A schema change is a new file; never edit a merged one.** Notices and warnings (9 Nov 2026): each file's are printed under it (`WARNING from <file>: …`;
  warnings in the run summary, and as annotations on the live run): `--local` reads psql's, and `--live` reads the rows
  `migration_log.note(level, message)` kept during the file (`20261109150000_migration_log.sql`; the Management API
  returns no notices, so a plain RAISE never reaches the deploy log). migrations-check section 5 proves both paths.
  **To show a warning or notice in the live deploy log, a migration must call `migration_log.note('warning'|'notice',
  '...')`, never a plain RAISE** (a plain RAISE shows only in the local run). PUBLIC, anon and authenticated have no right
  on the `migration_log` schema, its table or `note()` (migrations-check 3a).
- **Server functions on a real database** (7 Nov 2026, `docs/audit-nov-2026/build-health.md` items 3–4):
  `scripts/server-fn-harness.ts` runs the app's real `createServerFn` handlers (real `requireSupabaseAuth`, real
  supabase-js clients) against a local PostgreSQL 16 with every `supabase/migrations` file applied in order, through a
  small PostgREST / GoTrue stand-in that applies roles, RLS and column grants as Supabase does and refuses any query
  shape it doesn't serve (`PGRST_HARNESS`). server-functions-check (~5 s, shard `e`) plays create, preview, join,
  settings, remove, start, every phase, submit (racing duplicates, one row per player, the stored score equal to
  practice's replay of a real bot log, `input_type`), reveal, continue, finish, Play again, leave and disband, plus chat,
  the daily, async rooms and a friend challenge; it fails on CI without the PostgreSQL binaries. Add a flow there when a
  server function changes, and extend the stand-in (never loosen it) when the server code needs a new query shape.
  `recordInputType` (`inputType.server.ts`) logs `[input-type]` and returns its failures (never fails a submission).
- **A check's limit really ends it** (13 Dec 2026, Joe's laptop run: arcade-play-desktop-check@2/2 sat 5,896 s under a
  1,500 s limit): run-checks runs each check through `runLimited` (`scripts/run-checks-process.ts`): its own process group,
  `JOULZ_CHECK_RUN=<token>` in the environment of everything it starts, and on timeout the group plus every process
  carrying the token (a detached Chromium, a dev server) is killed and the result returned within 5 s without waiting for
  the pipes; a check that exits but leaves a process holding its output is not held to its limit. (Killing only the
  wrapper used to leave Chromium holding the pipes, so `close` never came.) Linux/WSL scan of /proc.
  run-checks-kill-check (~4 s, no browser) proves it.
- Run all (Actions does this; locally only if Joe asks): `bun scripts/run-checks.ts`
  (each `scripts/*-check.ts(x)` in its own `bun` process; 300 s limit, `snip-check.ts` 1,800 s; `--include-optional` adds the deep Orbit
  belt check; `--full` runs full depth; `--json=<path>` saves results; extra args filter
  by filename, and `<file>@<k>/<n>` runs one part).
- One check: `bun scripts/<name>-check.ts`.
- A check fails if it exits non-zero, times out, or prints a FAIL summary.
- Install deps first. Many checks import server functions (`@tanstack/react-start`) or
  need `happy-dom` / `@napi-rs/canvas`; a "Cannot find module" failure is an
  environment problem, not a check result.
- **Package registry:** `bun.lock` pins 54 packages to Lovable's private npm cache
  (`europe-west*-npm.pkg.dev/lovable-core-prod/...`), which returns 403 outside Lovable.
  The approved workaround: back up `bun.lock`, temporarily rewrite those URLs to
  `https://registry.npmjs.org/` (same versions and integrity hashes), run
  `bun install --frozen-lockfile`, then restore `bun.lock` and confirm
  `git diff -- bun.lock` is empty. **Never commit a changed `bun.lock`** unless Joe asks (CI and the
  Cloudflare deploy install from it with the same rewrite, and Lovable still reads it). Joe's cloud environment can do this automatically through a setup script
  (kept in the environment settings, not in the repo); if `node_modules` is missing at
  session start, the script didn't run, so ask Joe before working around it.
- **Baseline:** whatever the latest green PR run of the Checks workflow reports (143
  routine checks as of 14 Oct 2026, after the deletion and the 14 Oct batches: the 145
  `scripts/*-check.ts(x)` less the two `--include-optional` ones, which never run in CI; the CI
  summary lists puzzle-bank-check as its 4 parts, arcade-play-check as its 5,
  bottom-clearance-check as its 3 and arcade-self-replay-check as its 2, 153 rows in all. The 14 Oct deletion removed sum-hunt-check, added
  removed-games-check and renamed stroke-tiles-rings-check to tiles-rings-check and
  gravity-chain-intruder-check to gravity-maze-check). CI times (2-core runners), quick depth: arcade-play-check ~3 min per play job
  (~11 min whole), snip-check ~90 s (full ~8 min CI, ~12 min locally), each
  puzzle-bank-check part ~65 s (whole ~5 min CI, ~4 min on 4 local cores); arcade-fx,
  arcade-self-replay, ink-live-bottom and orbit-camera ~60–70 s; burst-swing-score and
  reveal-score ~50 s. new-types checks seeded bank draws and takes ~10 s. number-batch-check (Brimful, Checkout, Ballpark: same-seed puzzles, BFS and exhaustive-search proofs, score anchors) takes ~12 s. wordfall-check (Letterfall dictionary, plan, a 20-seed bot proving par through the server replay, identity proof) takes ~6 s. arcade-batch1-check (legacy identity + 150 proofs for Jaywalk, Roofbound, Ball Tracker, Slice) takes ~2 min; arcade-batch2-check (legacy digests, bots proving 150 for Gemstone, Coral Pop, Meteor, Hover) takes ~60 s. arcade-batch4-check (legacy digest, stored Scrumper plans for all 60 templates, bots proving 150 for Scrumper, Junction, Tilt, High Rise) takes ~30 s. arcade-batch5-check (legacy digest, bots proving 150 for Swish, Flightpath, Rally, Tempo, Rainbow Bridge, Orbit's hole witnesses) takes ~45 s. arcade-tuning-a-check (Tuning A: pre-change runs replaying to the same score and state for High Rise, Wavefront, Orbit, Grappler and Tilt; Wavefront shapes, Orbit fly-in and earlier misses, Grappler touch stars, every Tilt cup reachable, 150 proofs) takes ~15 s; `CHECKS_FULL=1` checks every Grappler bank course and 40,000 Tilt seeds. ink-live defaults to 20 seeds; `INK_LIVE_SEEDS=60` runs the full set. attention-rework-check (14 Oct 2026: Eagle Eye `scanRev 1`, Double Take `spotRev 1`, Tally `countRev 2`; legacy and new-stamp fixtures `scripts/fixtures/attention-rework-*.json.gz`, generation, anchors, random play) takes ~1 s. tap-log-check (Flash, Bang On and Ascend tap logs against honest runs recorded on main, phone parity in happy-dom, tampered logs) takes ~30 s; arcade-tuning-c-check (Tuning C: 72 pre-change runs replaying to the same score and state for Gemstone, Grappler, Hover, Rainbow Bridge, Roofbound, Tempo, Wavefront, Tilt and Slice; Gemstone's wait and 2,500 par, the score-only curves on identical play, Roofbound's 10 s bend, Wavefront's slower waves 3–4 and timed boss kill, Tilt's amber start, hole-mouth stars and a scripted 150, Slice's blade, Junction retired, 150 proofs) takes ~45 s; tuning-b-check (Flightpath bullRev 4 balloons and 150 via the server replay, Breaker's 3.5 s Fireball, Rally pads never overlapping, no per-game arena fills, Fission controls) takes ~5 s; `TAP_LOG_PARITY=all` plays every recorded run through the phone. codeword-check (all 1,000 Cryptogrid boards proven unique with four and five givens), strikeout-check and swapword-check take under 10 s each (word batch 2, 14 Oct: each also replays a legacy fixture recorded on main). letterwheel-check (Roundabout `wheelRev 1`: 3,456 stored-round cases and reveals, both banks rebuilt byte for byte, 300 new boards proved, miss costs, random tracing) takes ~22 s; wordsearch-check (Lookout's 76-theme bank rebuilt, chip counts, 840 stored answers) ~13 s. move-limits-check (13 Oct 2026: Colour Flood, Polypotions, Topsy-Turvy, Counterweight, Operator and Brimful limits, Tally's counts; legacy identity on `scripts/fixtures/move-limits-legacy.json.gz`, enforcement, random play, counters) takes ~2 s. careless-play-check (Flash and Bang On `tapRev: 2`, Pull! `clayRev: 4`: older stamps unchanged, stored breakdowns, careless lines and honest bands on 30 room seeds) takes ~8 s. speed-oct14-check (Speed tuning, 14 Oct 2026: Flash and Bang On `tapRev: 3`, `chainCycleRev: 1`, Pull! `clayRev: 5`; stored rounds on `scripts/fixtures/speed-oct14-legacy.json.gz` and `speed-oct14-rounds.json.gz`, new decoys, blind spots and curves, 14–16 birds, before/after bands from `scripts/speed-bands-oct14.ts`) takes ~10 s. pattern-logic-oct14-check (14 Oct 2026: Jumbled `tilesRev 1`, Colour Flood `floodRev 2`, Box Six `sudokuRev 1`, Bomb `bombVersion 3`; stored-round identity on `scripts/fixtures/pattern-logic-oct14.json.gz` and, recorded on unmodified main, `scripts/fixtures/pattern-logic-oct14-legacy.json.gz`, new-round stamps and rules) takes ~5 s; bomb-v3-check (all 300 v3 bomb cards proved from their clue text over 60,480 sequences) takes ~5 s. arcade-tuning-e-check (Tuning E, 13 Oct 2026: 32 pre-change High Rise, Meteor, Scrumper and Hover runs replaying to the same score and state; taller worlds per stored revision; Hover's drifting course; Meteor's 28 rows; Scrumper's 2/3/5 mix, crook rules, stored rev-5 plans at every wobble, hard levels needing their catch; best scores via the server replay) takes ~2 min. arcade-tuning-f-check (Tuning F, 14 Oct 2026: 40 pre-change and 40 new-stamp runs replaying to the same score and state for Breaker, Rally, Tempo, Meteor and Orbit; the Fireball, the second bumper, the thinned chart, the rock pace; 30,720 synthetic Orbit flights at 1–40 px a tick and real runs proving a touched black hole always registers; 150 on every new stamp; Hover's border-light levels; Fission's arrows) takes ~15 s; `CHECKS_FULL=1` flies through every bank course's holes. arcade-tuning-f2-check (Tuning F second set, 14 Oct 2026: 48 pre-change Jaywalk, Slice, Coral Pop, Grappler, Gemstone and Scrumper runs replaying to the same score and state, runs on the new revisions, Jaywalk's 13 px walker, Slice's 620 px slice, Gemstone's 2,800 par, best scores via the server replay) takes ~15 s; bubble-rev4-check (Coral Pop's directional torpedo, stored rev-4 runs) takes ~1 s; swing-rev8-check (Grappler's evenly spread stars, stored rev-8 runs, the dragon label; `CHECKS_FULL=1` checks every bank course) takes ~17 s; snip-rev7-check (every one of the 4,435 Scrumper per-pin deals replayed with its stored plan, older-revision digests, stored rev-6/rev-7 runs, a 150) takes ~50 s.- **Any arcade change** (a sim, renderer, art, effect or arcade stage): run
  `bun scripts/arcade-play-check.ts` with the game's own checks, arcade-self-replay,
  arcade-fx and reveal-score. It plays all 22 active arcade games (and Letterfall, plus Tenfall, Mixed Signals, Bonk and Pull!, all with the arcade play-screen layout proof) in headless Chromium
  (390 × 700, practice mode, 15 s of scripted taps and swipes each, about 10–12 minutes; the play-screen
  layout proof runs first on its own practice run with the clock frozen, as bottom-clearance-check, so a
  game that dies in seconds without input stays on its play screen and no played run loses time to it)
  and fails if the sim tick or HUD timer stops (judged over the span the HUD was sampled), a console or page error appears, the
  average frame time is far above the per-game baseline from main
  (`scripts/fixtures/arcade-play-baseline.json`; rerecord with `--record` against main)
  or a drawn object jumps further than it can move. Pass game ids to run only those, or
  `--part=k/n` for one CI group (`play4` holds flip, Roofbound).
  It starts its own Vite dev server (or `--url=<origin>`) and needs the pre-installed
  Chromium; run-checks gives it 1,500 s.
- **Bottom clearance** (14 Oct 2026): bottom-clearance-check (headless Chromium, ~10 s a game, ~20 s a puzzle with
  the 15 Oct seam pass, split over `play6`–`play13` as `@1/8`–`@8/8`) opens every active game's intro and live stage in practice at
  375×667 and 390×844, each also 80 px shorter (a browser bottom toolbar shortens the dynamic viewport by
  its height), and fails if any control in the stage (or the intro's Ready) sits under 12 px above the
  visible bottom, is clipped by the game region, or the shell does not end at the dynamic viewport's
  bottom. Game screens are `.game-viewport` (100dvh) with the inset + 16 px under the controls; per-game
  lifts live in `src/polish-layout/bottom.css` (layout 3, `.game-column-lifted`). Run it after a stage
  layout change. Arcade play screens (15 Oct 2026, `data-arcade-play`: the live round of the arcade games
  and the engine games on the arcade stage) are as large as possible instead: a 44 px header row, an
  edge-to-edge box from 4 px under it, the column and its lowest control ending exactly 16 px above the
  bottom whatever the home-bar inset (also proved with a 34 px home bar emulated, here and in
  arcade-play-check); controls inside a 34 px home-bar zone are printed as NOTE lines, not failures, and a
  pixel test fails on any gap pixel that is not `--screen-edge` (#070709) with a notch and home bar
  emulated (`docs/arena-sizes-oct-2026.md` has every box and world size, 414×896 included), and once more as an iPhone 11
  home-screen app (414×896, 48/34 px insets, laid out 848 px short, `navigator.standalone`), where the column and lowest
  control end 16 px above the screen's bottom and nothing clips. Each puzzle's intro, stage and timed-out
  reveal is also drawn with a 47 px notch and 34 px home bar and fails on a colour seam in the top or
  bottom strip (`data-puzzle-screen`: the page behind is `--screen-edge` and the strips fade to it).
- **Safe areas on the other screens** (14 Oct 2026): `viewport-fit=cover` lets every page draw under a
  notch and home bar, so safe-area-screens-check (headless Chromium, ~2 min, shard `play4`) draws the home /
  room join, practice list, sound settings, practice and room round intros, a help sheet, and the room's
  lobby, link join, Prepare to Duel, round title, result, standings, winner reveal and podium (the real
  routes through `scripts/safe-area-harness.tsx`, network stubbed) with a 47 px notch and 34 px home bar
  emulated (`Emulation.setSafeAreaInsetsOverride`) at 375×667 and 390×844. It fails if text or a control
  sits under either inset (a scrolling page at its scroll end), a control is covered, or an intro or room
  moment scrolls. It also draws the room's live round (arcade and puzzle screens; 6- and 7-round rooms, the final
  round, the bank's longest name) at 414×896 as an iPhone 11 home-screen app, 390×844, 375×667, 360×800, 600×900 and
  1024×768 and fails unless the arcade header stays 44 px (52 px to the arena) with the timer centred and the round label
  in its widest fitting form, on at most two unwrapped lines, 8 px clear of every header item (`--geometry=<file>` writes
  every box for a before → after run on main). Run it after changing a non-game screen's or the play header's layout.
- **First paint** (16 Oct 2026, display only): first-paint-check (headless Chromium, ~2 min, shard `play3`) starts
  18 practice puzzle rounds (two or more per category) and 4 room rounds (the server moving the phase on, no input) as an
  iPhone 11 home-screen app at 414×896 with the CPU slowed 4×, the intro page scrolled to its end first, and fails if the
  stage, any `[data-game-arena]` or the board is ever more than 0.5 px from its final box in any frame from the first one
  (or the page is scrolled). GameLayout's entrance is a fade only (`animate-round-in`; phase-in's 10 px rise was drawn
  part-way through on a slow first frame), the game screen's scroll reset runs before paint, and boards that size from
  their container measure in `useBeforePaint` (a layout effect), never after the first frame. Pass game ids to run only
  those (practice and room). Run it after changing a puzzle board's sizing or GameLayout.
  Its standalone pass (17 Oct 2026, fix-up after #95; `--late-only` runs it alone) opens 7 practice and 2 room rounds as a
  reopened home-screen app: laid out 414×896 with no insets, then, from the stage's first frame, the 414×848 viewport and
  the 48/34 px insets (CDP, a frame or two late, as iOS settles them). PhoneShell's geometry hold (`useGeometryHold`,
  `data-geometry-hold`, standalone puzzle play screens only) keeps the round hidden, its fade paused, until the insets
  have arrived and the geometry reads the same for 3 frames (at most 400 ms); held frames are not judged, every visible
  one is. The arcade shortfall (`useStandaloneShortfall`) is applied in a layout effect, before the first paint.
- **Screen bottoms** (16 Oct 2026, display only): screen-bottom-check (headless Chromium, ~1 min, shard `play6`) draws 21
  non-game screens (home, first-time intro, practice list, tournaments, profile and practice round intro, lobby with 2 and 10 players, link join, Prepare
  to Duel, round title, room round intro, round result, standings and podium with 2 and 10 players, round result and standings after an arcade round, winner reveal) as an
  iPhone 11 home-screen app and, at the top, middle and end of each page's scroll, fails unless html and body are
  `--screen-edge` (#070709: what shows below a short page, below the 848 px layout viewport and on overscroll) and the
  bottom 34 rows are #070709 in the background alone and wherever no content covers them. The page shells pin their
  screen background to the viewport and its bottom strip is that black across the home-bar inset (polish-layout/bottom.css
  "Every screen's bottom").
- **Tap targets** (Pull!, Mixed Signals, Tempo): tap-mapping-check (~20 s) draws frames with the
  real renderer (@napi-rs/canvas), finds each target's drawn pixels, and sends taps through the phone's own
  mapping (`src/components/puzzles/tapMapping.ts`) into the sim on the next tick: a tap on the drawn centre
  must hit and a tap 3 px past the drawn edge must miss (clays and birds all round, each drawn over a zone at
  exactly its sim hit area; gates and lanes left and right, since lanes are picked by x). Bonk is reported,
  not enforced: its whole-cell tap box is intended. Run it after changing one of those renderers, their tap
  handlers or tapMapping.ts.
- **Low-end performance** (16 Oct 2026, presentation only): `src/lib/fx/lowEnd.ts` steps an arena into reduced
  effects after sustained slow frames (pixel ratio ≤ 1, then 0.75; decorative passes skipped; the screen clock at 4 Hz
  instead of 10 while an arena is live), never at full frame rate; every arcade-stage canvas sizes through `arcadeCanvasRatio()`. `bun scripts/arcade-perf.ts [games] [--rates=1,4,6]
  [--profile] [--raster]` measures frame times under CDP CPU slowdown and attributes them (a tool, not a check);
  arcade-lowend-check (~4 min, shard `play5`) fails if Tilt, Ball Tracker, Ink Bridge, Grappler or Orbit average
  under 30 fps at 4× slowdown (390×844), or if reduced effects switch on at normal speed (plain, a 30 Hz-capped
  screen, one 500 ms stall; slowness is judged by each frame's own work, never the gap between frames); a normal-speed step down is played once more only when /proc shows other processes left the browser under 1.25 cores through the judging window, and that second play must keep full effects). Before → after for every game:
  `docs/arcade-lowend-oct-2026.md`. Geometry/pixel browser checks pin full effects (`DEVICE_INIT`).
- puzzle-input-tuning rewrites `.lovable/audits/puzzle-input-oct6.md`; restore it
  (`git checkout`) before committing.
- `scripts/*-bank.ts` rebuild server-only banks; run them only when a bank must change.
  The six slow-generator banks (`flow`, `blockparty`, `tubes`, `gravity`, `lightup`,
  `iceslide`; `scripts/puzzle-bank-lib.ts`) are seeded and rebuild byte-for-byte;
  `bun scripts/<game>-bank.ts --check` proves it without writing. Any change to one of
  those generators or verifiers must be followed by rebuilding its bank.


- **The local full suite made faster and resumable** (24 Dec 2026, `docs/checks/suite-speed-dec24.md`; how to run it:
  `docs/ci/full-suite-local.md`). In `scripts/full-suite-local.sh` a shard's checks share one dev server of the app and one bundled copy of
  the test page (`scripts/harness-bundle.ts`: its `SHARED_HARNESS` list says which checks; one joins it only after passing 10 of 10 there),
  every check still with its own Chromium; page shards run several at once; finished shards are kept per commit (`--fresh` runs all).
  `play21` (115 min) was split into `play21`, `play26`–`play29` and `play-page-1`. CI has the new shard list and none of the sharing.
  A new slow browser check gets a line on a short play shard, not `play21`'s catch-all.

## Screenshots (design tools, not checks)

- **One screenshot tool:** `bun scripts/shots/capture.ts <game ids…> | --category=<id> | --all
  [--sizes=375x667,390x844] [--phases=intro,play,solve,reveal,timeout,full] [--tag=after] [--out=<dir>, default
  `.shots/`, which is gitignored]
  [--url=<origin>] [--dpr=1]`. Any game at any viewport: practice mode on the fixed intro example with
  `Math.random` seeded (so two trees show the same puzzle), the practice grade request held so completion
  effects can be photographed, frames `<game>-<w>x<h>-<phase>-<tag>.png` and `report-<tag>.json` (play-area
  and board gaps, reveal scrolling, smallest text, lowest contrast, sound cues, page errors). It starts its
  own dev server unless `--url` is given. Before/after: run main in a git worktree on another port with
  `--tag=before`, then `bun scripts/shots/sheets.ts` (reads `.shots/` unless `--in`, writes `<in>/sheets/` unless `--out`) for one
  sheet per game and size. Commit chosen sheets to `screenshots/<wave>/` deliberately; raw frames stay in `.shots/`.
- A game without a driver still gets its intro, an untouched mid-play frame, its completion effect through
  the dev preview hooks and a timed-out reveal. To play one for real, add a driver in
  `scripts/shots/drivers/` (contract in `scripts/shots/driver.ts`, register it in `drivers/index.ts`);
  don't make a per-wave copy of the tool.
- **Intro demos after a layout change:** `bun scripts/shots/demo-taps.ts --old=<origin> --url=<origin>
  [games…]` checks whether coordinate demos recorded on an older tree (a worktree of the commit they were
  recorded on, with `scripts/shots/demo-mount.tsx` copied in) still land every touch on the same target
  in today's intro-demo player. Stop the ones that miss with a presentation revision in
  `src/components/puzzles/wordInput.ts` until they are re-recorded.


## Old Working process (shortened in CLAUDE.md)

## Working process

- **Prompt reports must list every check by name** with pass / fail / timeout, never
  just a count.
  For the full suite, cite (or link) the PR's Checks run rather than a local run.
- **Joe does all device and phone testing.** Don't claim something works on a phone;
  say what was verified in code and checks.
- **Lovable and Claude Code must never edit at the same time.** Agree who holds the
  branch before starting.
- **Changes reach the live app when they merge to `main`**: the Deploy to Cloudflare workflow applies new
  migrations, builds and deploys. Pushing a branch does not deploy (a `deploy-preview` label uploads a preview only).
- Lovable syncs `main`: never force-push, rebase, amend or squash pushed commits, and
  keep the branch building.
- Develop on the session's feature branch; don't open PRs unless asked.
- Root-level scratch files (`fix.py`, `check_example.ts`, `m.md`, `mem/`, `roadmap.md`)
  are Lovable working notes, not app code.
- Not legal advice: naming, IP, dictionary licensing and real-money items need Joe's
  adviser (see the master plan).

## Batch repairs (2 Jan 2027)

- **A check's own dev server is the suite's lean, warmed one** (`scripts/dev-server-env.ts`): a cold `vite dev` on this batch needs
  about 6 GB and up to three minutes for its first practice deal, and at the usual 4 GB limit it never got there, so app-shell-check,
  no-clock-ui-check and the others said a screen "never appears". They now start the guard the full suite uses on a small machine.
  `JOULZ_VITE_GUARD=off` asks for plain vite. No wait or assertion changed.
- **Fixed dates run out.** daily-tournaments-play-check entered cups dated December 2026 against the database's own clock; its days are
  now in 2036, with the same spacing.
- **A check that reads a sealed deal gives its server the key** (no-clock-ui-check, `PRACTICE_SEAL_KEY`), so it doesn't depend on what
  the machine has set.
- **Nothing read while the page is still settling**: countdown-preview-check waits in real time for a page whose clock is held, and
  opens an intro afresh when the app gave its picture up; event-ticker-room-check has fresh news for each size and leaves out of its
  comparison whatever changes by itself.
- **The machine's load is not the player's**: landscape-check makes Meteor's moves again on
  a fresh run when the run in hand crashed part way; three-switch-check runs in quarters, as 19 games no longer fit one run's limit.
- **A harness server watches no files** (`scripts/safe-area-server.ts`, `watch: null`): each one watched the whole repo, mockups included,
  and four at once ran the machine out of file watches (goal-line-check, "ENOSPC"). arcade-standard-check is in eighths.
- **A board that refuses the frame's nudge** (`translate: none` in Chain, Ascend, Word and Number looks): `PuzzleFrame` took its own nudge off the
  readings although the board had never moved, so Chain's `--board-shift` grew 7 px at every change (7, 14, 21, 28) and the frame was never settled. Nothing
  moved on screen. It now takes off only a nudge that is in effect. countdown-preview-check compared two such readings and failed by chance.
- **countdown-preview-check**: a game whose picture isn't ready in three intros beside two other pages has its turn again alone, with every assertion.
- **arcade-device-bottom-check** runs in sixteenths: an eighth is 11 games, more than its own 270 s limit on a loaded machine (`@k/8` is `@k/16` and `@(k+8)/16`).
- **no-wrap-check** in 207 parts (was 153): a part of 38 draws took 261 s alone, 300 s and more beside anything else.
- **practice-flow-check** runs in sixths: "intro" and "memory" each have a part to themselves (together they passed 300 s on a loaded machine).
- **strip-fit-check** runs in eighths (a quarter took 4 to 5 minutes, at the limit).
- **moments-intro-check** runs in halves (`--part=k/2`): 294 s whole, over the 300 s limit on a busy machine.
- **Check lines changed with Joe's yes, 2 Jan 2027**: number-word-review-fixes-check reads Forage's word counts from its new reveal too; retro-overhaul-check
  lets Blockzone draw its "HOLD" label; three-switch-check leaves out the retired Free Kick, Home Run, Bin Toss and Alley Roll, and Roofbound (2D since
  flipRev 19); phone-gap-check expects Forage's target of 100 (the level pace).
- **Swerve and Grappler left the event ticker**: from swerveRev 6 and swingRev 24 they fill the phone, so the strip shrank them (`docs/live/ticker.md`).
