# CLAUDE.md — Joulz

Guide for Claude Code sessions. Keep this file short: it is loaded every session. The dated record of every batch, tuning, stage and wave (and every version stamp) is in `docs/history/`; grep it when you need the "why", don't read it whole.

Before any work read `DESIGN.md` (repo root: the `--jz-*` tokens, the gold rule, one font, components, `scripts/design-lint.ts`; follow it for every screen change) and the `AGENTS.md` files (root, `scripts/`, `src/lib/arcade/`, `src/lib/duel/`, `src/puzzles/`). They hold per-area design and engine rules and override anything general here. Background: `docs/duelz-master-plan.md`, `docs/duelz-scoring-reference.md`.

## What Joulz is

A multiplayer skill-game app (the repo, many ids and storage keys still say Duelz or brain-blitz-duel). Players join a room by a short code (up to 16) and play the same timed rounds dealt once on the server from the room seed; there are also Practice, the Daily, friend challenges, rated play and tournaments, with accounts, a shop and a pass. The games are puzzles (Word, Number, Speed, Attention, Pattern, Logic) and arcade games (Retro, Sports, Cards & Board, Action, Strategy, Joulz); some are retired to practice. **Take game counts, names and categories from `src/lib/duel/gameNames.ts`, `catalogue.ts` and `registry.ts`, never from memory, docs or an older branch.** Live at https://joulz.uk (Cloudflare Workers + Joe's own Supabase project in London; Lovable no longer hosts it but still syncs `main`). Every absolute URL is built on `APP_URL` (`src/config/appUrl.ts`), never the page's own origin.

## Stack

TanStack Start (React 19, file routes in `src/routes/`, server functions via `createServerFn` in `src/lib/duel/*.functions.ts`), Vite 8, Tailwind 4, Radix/shadcn. Supabase (Postgres, realtime, RLS; `supabase/migrations/`). Cloudflare Workers (nitro `cloudflare-module`). Bun is the package manager and script runner (`bun.lock`, `bunfig.toml` with a 24 h minimum-release-age guard: don't add exclusions without asking Joe).

## Rules (non-negotiable)

1. **Deterministic arcade engine.** Fixed 60-tick timestep, integer 1/256-px physics,
   seeded PRNG carried in state, no `Math.random`, no floats or wall clock in a sim. The
   phone records the input log on the sim tick it applied; the server replays that log
   and stores its own score. Art, sound, camera and effects observe the sim and never
   write to it.
2. **Version-stamp every gameplay change.** Any change to rules, generation, physics,
   timing or scoring is gated on a stamp in the stored puzzle (`…Rev` / `…Version`, e.g. `clashRev`, `orbitRev`, `puzzleScoreRev`, `speedPar`). Every stamp ever dealt is listed in `docs/history/` (the old list is `stamps.md`; each batch is in its area file; each arcade game's page in `docs/arcade-standard/`). Unstamped/older rounds must replay and score exactly as before. Prove it with the game's legacy-replay/identity check. New arcade stamps follow the arcade scoring standard (`docs/arcade-standard/README.md`: parts summing to exactly 200, one helper `src/lib/arcade/arcadeStandard.ts`, one check `arcade-standard-check`).
3. **Arcade bounds rule.** Drawn art must sit within 2 px of the sim's collision bounds,
   so what players see is what collides.
4. **Never rewrite stored data.** No migrations or scripts that change saved rounds,
   puzzles, results, input logs or demos. Never regrade old rounds.
5. **Rooms are identical for every player.** All content (puzzles, order, arcade seeds,
   schedules) is derived once from the room seed on the server and stored; nothing
   random is generated per device. Answers/solutions stay server-only.
6. **Finish rule.** Puzzles score on the scoring standard (`docs/scoring-standard.md`): a finish is 150 + speed + bonus, up to 200; unfinished credit stays below that. Older stamps keep their own finish rules (`puzzleScoreRev` 2/3, `speedPar`), described in `docs/history/puzzles.md`.
7. **Server is the arbiter.** Clients never send scores or correctness; the server
   grades from moves/inputs. Only AnswerReveal's stored score is ever shown.
8. Keep display names in `gameNames.ts`; `PuzzleType` ids never change.

## Working rules for every session

1. **Before pushing, merge the latest `main` into your branch** and re-run your checks on the merged tree.
2. **The swingRev 6 star fixture is frozen; re-recording it needs Joe's approval in the session that asks.**
   (`scripts/fixtures/arcade-tuning-a-swing-v6-stars.json`; `scripts/arcade-tuning-a-swing-v6-record.ts` refuses to
   overwrite it without `--overwrite-approved`.) **Never rebuild `scripts/fixtures/replay-runs.json` over existing runs** (e.g. a fresh `scripts/replay-fixtures.ts`
   write): keep every stored run and add each new-stamp run once.
3. **Append new self-replay entries at the end of the list** (`scripts/arcade-self-replay-check.ts`), never mid-list:
   each entry has its own PRNG stream and the `@k/n` parts split by position.
4. **Take game counts, names and categories from `main`** (`src/lib/duel/gameNames.ts`, `src/lib/duel/registry.ts`),
   never from memory or an older branch.
5. **Never loosen or delete an assertion** to get green, and leave `bun.lock` unchanged.
6. **Never pass a fresh `dangerouslySetInnerHTML` object on render**: keep one `{ __html }` object per markup (a module-level cache or `useMemo`), or React 19 rewrites it on every clock tick (battery-check; icons-check and art-check prove 0 DOM changes on an unchanged re-render).

## Joe's standing rules

- No text is ever cut with "…": shrink it to fit (10 px minimum) or take two lines.
- Every redesign must look like its signed-off gallery mockup: compare sheets at 375×667 and 390×844 and list every difference before reporting.
- Every new or re-stamped game is proved to reach 200 on every dealt deal through the server replay (Five Hands is the one named exception).
- One editor per branch: never a Claude session and Codex on the same branch at once.
- Show Joe the exact before and after of any check line, threshold or fixture change before making it.
- **Standing pre-approval (Joe, 18 Dec 2026):** check-line changes that only follow from adding a game (counts, star totals including the star-total migration, adding the new game's id to a list, fixtures re-recorded only to add the new game) are pre-approved. Everything else (a changed limit or threshold, a removed assertion, a fixture re-recorded for an existing game) needs Joe's yes on the exact old and new lines first.

## Working process

- **GitHub Actions is locked for billing** (Dec 2026): the Checks and Full suite workflows don't run for now. Run only the checks for what you changed (and the ones that read what you touched); **don't run the full suite locally**. **Joe runs the full suite and deploys from his laptop.** The old label-and-merge rule is in `docs/history/checks-and-ci.md` and is on hold.
- **Draft PRs only, and only when asked. Don't merge.** Develop on the session's branch. Push fixes in as few commits as possible.
- **Prompt reports list every check by name** with pass / fail / timeout, never just a count, and say which checks were run locally.
- **Joe does all device and phone testing.** Don't claim something works on a phone; say what was verified in code and checks.
- **Lovable and Claude Code must never edit at the same time.** Agree who holds the branch before starting. Lovable syncs `main`: never force-push, rebase, amend or squash pushed commits, and keep the branch building.
- **Joe deploys from his laptop with `scripts/deploy-local.sh`** (`docs/local-deploy.md`) while Actions is locked; merging to `main` deploys nothing by itself right now. Pushing a branch deploys nothing.
- **The test address** (https://test.joulz.uk, `docs/test-address.md`): a private copy of any branch, with its own Workers and database. `scripts/deploy-test.sh` only; never set `JOULZ_TEST_BUILD` by hand.
- Root-level scratch files (`fix.py`, `check_example.ts`, `m.md`, `mem/`, `roadmap.md`) are Lovable working notes, not app code.
- Not legal advice: naming, IP, dictionary licensing and real-money items need Joe's adviser (see the master plan).

## Checks

- One check: `bun scripts/<name>-check.ts`. Several: `bun scripts/run-checks.ts <filter…>` (`<file>@<k>/<n>` runs part k of n; `--full` or `CHECKS_FULL=1` for full depth; `--json=<path>`). A check fails if it exits non-zero, times out or prints a FAIL summary. A new `scripts/*-check.ts` is picked up automatically; slow ones get a shard line in `.github/ci/shards.ts`.
- Install deps first: a "Cannot find module" failure is an environment problem, not a check result. **Registry workaround:** `bun.lock` pins 54 packages to Lovable's private npm cache, which returns 403 outside Lovable. Back up `bun.lock`, temporarily rewrite those URLs to `https://registry.npmjs.org/` (same versions and hashes), run `bun install --frozen-lockfile`, then restore `bun.lock` and confirm `git diff -- bun.lock` is empty. **Never commit a changed `bun.lock`** unless Joe asks. If `node_modules` is missing at session start, ask Joe before working around it.
- **Never loosen a limit or delete an assertion to get green.** Browser checks use the pre-installed Chromium; arcade-play-check and the other browser checks start their own dev server.
- Run `bun scripts/ci-shards-check.ts` after touching `scripts/*-check.ts` names, `.github/ci/` or the workflows.
- A schema change is a new migration file; never edit a merged one (`docs/supabase-move/migrations-ci.md`).
- New or changed checks: run them 10 times first (`bun scripts/repeat-check.ts <check>[@k/n] [times=10]`). Write assertions about what matters, not exact positions in shared lists.
- New page screens go in their own `scripts/screens/<area>.ts`; never edit `THEME_SCREENS` or the theme / no-wrap parts in `.github/ci/shards.ts` (raise `PAGE_CHECK_SPLITS` instead).
- Screenshots: `bun scripts/shots/capture.ts <ids…> | --category=<id> | --all` (tool, not a check); details in `docs/history/checks-and-ci.md` "Screenshots".

## When you change…

- **register or retire a game** → `bun scripts/game-catalogue.ts` (game-catalogue-check fails until it's run); a retired game goes in `RETIRED_TYPES` (`catalogue.ts`), a practice only one in `PRACTICE_ONLY_TYPES` one Ranked deals goes in `RANKED_ROSTER` (`rankedRoster.ts`, `docs/rated/roster-jan1.md`) and one it must leave out in `RANKED_OUT_TYPES` (roster-moves-check; `docs/roster-moves-dec26.md`); category-pool-check pins the counts, so a registration or retirement updates its expected counts.
- **a new arcade game** → a line in `src/lib/duel/arcadeGroups.ts` and in `src/lib/duel/desktopModes.ts`, a `LIVE_BANDS` entry (`src/lib/arcade/liveBands.ts`), an arcade-standard entry (`scripts/arcade-standard/<type>.ts`, `STANDARD_ROSTER`, a page in `docs/arcade-standard/`) and sound cues in `src/lib/fx/manifest.ts` (`url: null` until a file exists, then `bun scripts/sound-cue-sheet.ts`).
- **any new game** → a motif (`docs/design/game-motifs/motifs.py`, then `bun scripts/game-motifs-build.ts`), a `GAME_IDENTITY` entry (`src/lib/gameIdentity/games.data.ts`), a moment name (`src/lib/words/moments.ts`), a mood (`src/lib/games/moods.ts`); a name with a 9+ letter word needs a line in `TILE_NAME_BREAKS`.
- **a game's look** → `bun scripts/shots/tile-scenes.ts <type>`; after re-exporting a tile `bun scripts/reveal-palette.ts`; posters `TILE_POSTER=1 bun scripts/shots/tile-scenes.ts`.
- **a game's instructions, or a Speed level's lines** → `bun scripts/game-guide.ts`.
- **a stamp a generator deals** → `bun scripts/practice-stamps.ts`.
- **a new deal era / check pin** → add it to `DEAL_PINS` in `src/lib/duel/dealEra.ts` (never a module-level `let`); new code passes `DealOptions`.
- **source art** → re-run its builder (each has `--check`): `icons-build.ts`, `nav-art.ts`, `cosmetics-art.ts`, `player-card-art.ts`, `shop-previews.ts`, `look-previews.ts`, `strategy-art-data.ts`, `logic-art.ts`, `tournament-art.ts`, `home-art.ts`, `brand-icons.ts`; after changing a file in `public/sounds/` re-measure with `scripts/sound-audit-nov-2026/measure.py`.
- **an arcade sim, renderer or stage** → `arcade-play-check` with the game's own checks, `arcade-self-replay-check`, `arcade-fx-check`, `reveal-score-check`; a play-screen layout change also `arcade-device-bottom-check`, `arcade-play-check`, `bottom-clearance-check`. A new arcade loop uses `arenaFrame(loop)` (`src/lib/battery.ts`) and `arcadeCanvasRatio()` (`src/lib/fx/lowEnd.ts`).
- **a skinned or tab screen** → `theme-check` and `no-wrap-check`; colours, fonts, `@keyframes` → `design-lint-check`.
- **a server query** → add it as a typed function in `src/lib/data/`, never inline; writes of analytics go through `recordEvents` (`src/lib/data/events.server.ts`); a Cron Trigger task must not import the generator, bank, dictionary or registry (server-task-check); a column added to `duels`, `duel_players` or `room_messages` must be granted to phones and added to the `PHONE_*_COLUMNS` lists (public-ids-check); a new economy reason is an INSERT into `public.economy_reasons` in a new migration.
- **never** import `three` outside `src/lib/three/`; never register anything by a bare side-effect `import "./x"` (the production build drops it; no-side-effect-imports-check); never call `navigator.vibrate` or add a `haptic()` call outside the sites haptics-check lists.

## Map

- Rules of the game's look: `DESIGN.md`; components `src/design/components/`, tokens `src/design/tokens.css`; the puzzle frame `src/components/frame/PuzzleFrame.tsx` (DESIGN.md section 9); game effects kit `docs/design/game-fx/README.md`.
- Puzzles: `src/puzzles/<game>.tsx`, generators and graders `src/lib/duel/` (`standard/` for the scoring standard `docs/scoring-standard.md`); levels framework `docs/design/difficulty/README.md`; history `docs/history/puzzles.md`.
- Arcade: sims and art `src/lib/arcade/`, per-game pages and scoring `docs/arcade-standard/` (start at its README), 3D engine `docs/three-engine.md` and `src/lib/three/`, bands `docs/arcade-score-bands-oct-2026.md`; history `docs/history/arcade.md`.
- Rooms and rated: room flow `src/lib/duel/`, round engine `src/lib/round/` (`docs/round-engine/plan.md`), rated `src/lib/rated/` (`docs/rated/README.md`; rivals, mastery, seasons and best moments `docs/rated/story.md`), tournaments `docs/tournaments/README.md`, leaderboards `docs/leaderboards.md`; history `docs/history/rooms-and-rated.md`.
- Economy and accounts: `src/lib/economy/`, `src/lib/account/` (`docs/economy/README.md`, `docs/accounts/README.md`, `docs/friends.md`, `docs/moderation.md`); history `docs/history/economy-and-accounts.md`.
- App and screens: `src/components/`, `src/routes/`, `src/polish-*/` styles, the event feed `docs/event-feed.md`; history `docs/history/app-and-design.md`.
- Sound: `src/lib/sound.ts`, `src/lib/fx/` (`docs/sound-cues/README.md`); history `docs/history/sound.md`.
- Loading, offline, data, analytics: `docs/offline-practice.md`, `docs/analytics.md`, `docs/supabase-move/`; history `docs/history/speed-and-offline.md`.
- Checks, CI, screenshots: `scripts/`, `.github/ci/`; history `docs/history/checks-and-ci.md`. Index of the history files: `docs/history/README.md`.
