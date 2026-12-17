# CLAUDE.md — Duelz

Guide for Claude Code sessions. Read `docs/` first (master plan, game bank, scoring
reference) and **`DESIGN.md` (repo root) for every screen's look**: the `--jz-*` tokens in
`src/design/tokens.css`, the gold rule, one font (Archivo), type roles, cuts and radii, motion, components
and `scripts/design-lint.ts`; follow it for any screen change (it replaced `docs/design-system.md` on 6 Nov
2026), then the `AGENTS.md` files (root, `scripts/`, `src/lib/arcade/`,
`src/lib/duel/`, `src/puzzles/`). Those hold Lovable's per-area design rules and
override anything general here.

## What this is

Duelz: a multiplayer skill-game app. Up to 16 players (`MAX_PLAYERS`, 10 until 31 Oct 2026) join a room with a
short code and play the same timed rounds; 92 active games across Word, Number, Speed, Attention,
Pattern, Logic and Arcade (Word 9, Number 9 (Kakuro since 1 Nov 2026), Speed 6, Attention 4 (Bomb Defusal moved from Logic on 3 Nov 2026; Eagle Eye and Tally retired on 14 Dec 2026), Pattern 10, Logic 14 (Trail moved from Number on 27 Oct 2026; Loopline, Regions and Island Link since 1 Nov 2026, shown as Fences, Fillomino and Bridges until 3 Nov 2026),
Arcade 37 with Pinball (Jaywalk shown as Spacewalk and Orbit in Action since 3 Nov 2026), since 1 Nov 2026 Blockfall (Retro; shown as Blockzone since 3 Nov 2026, `blockfallRev` 2), Alley Roll (Sports; shown as Ringer since 3 Nov 2026), Ricochet back as the ninja wall-climb (`ricoRev` 2, Action; shown as Moon Climb since 3 Nov 2026, `ricoRev` 3) and Iron Wall (id `bastion`, shown as Bastion until 3 Nov 2026) back as the tank-defence shooter (`bastionRev 2`; `bastionRev 3` since 3 Nov 2026, Action), and, since 30 Oct 2026, the Cards & Board group's Minefield (shown as Minesweeper until 31 Oct 2026), Mahjong Solitaire, Free Cell and Summit (shown as FreeCell and TriPeaks until 31 Oct 2026), since 31 Oct 2026 Five Hands, since 1 Nov 2026 Pyramid (shown as Thirteen since 3 Nov 2026), and the Sports group's Home Run, Top Bins, Apex (shown as Home Run Derby, Free Kick and Racing until 31 Oct 2026), Crazy Golf, Cue Ball and Curl Champ (shown as Minigolf, Speed Pool and Curling until 31 Oct 2026) dealt in rooms; 12 retired to practice: Swerve, Steady, Dual,
Rooftop Run, Junction, Dig, Hot Floor, since 20 Oct 2026 Letterfall and, since 27 Oct 2026
(Joe's decision), Scrumper (`snip`: out of room draws and the Practice list's main shelves, in its
Retired section; stored rounds replay and grade as before; icon and name kept; category-pool-check pins
the counts) and, since 1 Nov 2026 (Joe's decision), Full House (`pokersquares`, retired the same way: out of room draws,
the Cards & Board room pool and presets; practice bests and stored replays stay), and Muggins (`muggins`, practice only from
launch, Joe's decision of 2 Nov 2026: its medians did not rise with skill; retired the same way) and, since 3 Nov 2026,
Golf Solitaire (`golfsol`, the Cards & Board batch, retired the same way)). Every category the lobby offers keeps at
least 6 active games (`category-pool-check`). On 14 Oct 2026, 19 retired games and the Memory
category were deleted; old rooms' rounds of them show only the name and stored score
(`src/lib/duel/removedGames.ts`, proved by `removed-games-check`). Built in Lovable, synced to this repo.
Since the Supabase move (9 Nov 2026, `docs/supabase-move/`) https://joulz.uk (the primary domain since 31 Oct 2026; playjoulz.com and the
old https://brain-blitz-duel.lovable.app redirect to it) runs on Cloudflare Workers (the Worker `joulz`, deployed from `main` by
`.github/workflows/deploy-cloudflare.yml`) with Joe's own Supabase project in London; Lovable no longer hosts it, and Lovable
Cloud is not the live database. Every link the app hands out and every absolute URL in the page head
is built on `APP_URL` (`src/config/appUrl.ts`), never the page's own origin; `docs/domain-move-oct-2026.md` lists the settings
outside the repo.

## Stack

- TanStack Start (React 19, TanStack Router file routes in `src/routes/`, server
  functions via `createServerFn` in `src/lib/duel/*.functions.ts`), Vite 8, Tailwind 4,
  Radix/shadcn UI (`src/components/ui/`).
- Supabase (Joe's own project, London) for Postgres, realtime and RLS (`src/integrations/supabase/`,
  `supabase/migrations/`, applied automatically on merge to `main`: `docs/supabase-move/migrations-ci.md`).
- Hosting: Cloudflare Workers (nitro's `cloudflare-module` build; `docs/supabase-move/cloudflare-deploy.md`).
- Bun is the package manager and script runner (`bun.lock`, `bunfig.toml` with a 24 h
  minimum-release-age guard; don't add exclusions without asking Joe).

## Where things live

- `src/puzzles/<game>.tsx` — one module per puzzle type (UI + definition), registered in
  `src/lib/duel/registry.ts` (`RETIRED_TYPES` = practice-only, now in `catalogue.ts`); **then run
  `bun scripts/game-catalogue.ts`** (game-catalogue-check fails until the catalogue and loaders match).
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
- `src/lib/duel/` — room flow, generators (`*.server.ts`, server-only), banks
  (`*Bank.server.ts`, built by `scripts/*-bank.ts`), shared rules (`<game>.ts`, imported
  by both phone and server), grading (`grade.ts`), scoring (`scoring.ts`,
  `stagedRounds.ts`, `speedPar.ts`), display names (`gameNames.ts`), dictionary
  (`dictionary.server.ts`, server-only SCOWL British list; Letterfall alone ships an exact
  packed copy to the phone, `public/wordfall/words-<hash>.txt`, identical to the server's
  `arcade/wordfallWords.data.ts`; both rebuilt by `scripts/wordfall-dict.ts`).
- Tuning E taller worlds (High Rise skylineRev 4, Meteor snakeRev 5, Scrumper snipRev 5, Hover hoverRev 5): the world height rides in the state and stages, reveals and effects size from the stored revision (`<game>WorldHFor`, `revealWorldH`, `fxSpecAt`).
- Tuning F (14 Oct 2026): Breaker brkRev 5 (2.5 s Fireball), Rally rallyRev 5 (second bumper from 45 s), Tempo beatRev 5 (a tenth fewer notes), Meteor snakeRev 6 (more rocks), Orbit orbitRev 7 (swept black holes: every hole ahead, the rocket's whole body; `orbitRev3StartFor(rev)` picks a bank course's start); Hover's faint arena border lights (`level` on the shared border lights; barriers unchanged) are display only.
- **Meteor's border** (16 Oct 2026, display only; `drawBorder` in `src/lib/arcade/snake.renderer.ts`): the board's 1 px
  frame is drawn over the scanlines in whole device pixels (`retroScreen`'s `overlay`), and every 4 s gives a 0.6 s inner
  glow pulse and steps through #4BFF7A, #3DFFE0, #FF4FD8, #FFB43A (`meteorBorderLook`); colour and glow only, never size, the
  glow inside the board only, square corners, no sound. Reduced motion and reduced effects hold #4BFF7A with no pulse. No
  snakeRev change; the intro demo plays on (no touch target moved).
- Taller worlds batch 1 (16 Oct 2026, the Tuning E pattern): Breaker brkRev 6 and Rally rallyRev 6 (390×730 courts), Wavefront wavRev 6 (390×730, bolts 10 px a tick), Fission burstRev 4 (390×650, every bounce and ceiling height scaled by `burstGeometry`); knots refitted; arcade-tuning-g1-check (~2 s) replays 88 pre-change runs on every older revision and 32 on the new stamps; the four intro demos stay stopped until re-recorded on the tall revision.
- Taller worlds batch 2 (16 Oct 2026, the same pattern): Tempo beatRev 6, Slice sliceRev 6, Coral Pop bubbleRev 5 (390×730), Mixed Signals clashRev 5 (390×650, with a gentler unfinished credit) and Pull! clayRev 6 (360×680 sky); arcade-tuning-g2-check (~3 s) replays 116 pre-change runs on every older revision and 40 on the new stamps; the five intro demos stay stopped until re-recorded on the tall revision.
- Taller worlds batch 3 (16 Oct 2026, the same pattern): Grappler swingRev 9 (390×730 cavern, the lava 110 px lower, stars re-proved, rooms deal the 298 bank courses re-proved on it, `swingBankV9.server.ts`), Orbit orbitRev 8 (rev 7 play in a 390×650 view, the extra height ahead) and Ball Tracker btRev 4 (12 rows, 700×1300, its own proved bank `ballTrackBankTall.server.ts`); arcade-tuning-g3-check (~15 s) replays 72 pre-change runs on every older revision and 24 on the new stamps; the three intro demos stay stopped until re-recorded on the tall revision.
- **Arcade play screen** (15 Oct 2026, display only; `data-arcade-play` in `src/polish-layout/bottom.css`): the live
  round of the 22 arcade games and the five engine games on the arcade stage (Letterfall, Tenfall, Bonk, Pull!, Mixed
  Signals) has one 52 px header (a 44 px row, 4 px from the top or just under a notch) with the timer centred, score or
  PRACTICE left, "?" and sound right. In a room (16 Oct 2026) the round and game (`RoundLabel`) sit between the score and
  the timer, 8 px from each, in place of the round pips, stepping down "Round 2 of 6 · Gemstone" → "Round 2 of 6" over the
  name → "2/6 · Gemstone" → "2/6" over the name ellipsised (phones get the last; "Final round" on the last round). Every arena sits in `ArcadeArenaSlot` (the five engine games use the same box):
  edge to edge, down to 8 px above its controls or 16 px above the visible bottom, the world at the largest uniform
  scale that fits, top-anchored. The lowest control row ends exactly 16 px above the bottom, inset or not. Every gap is
  `--screen-edge` #070709; there are no per-game arena fills. Why: the largest undistorted world on every phone, the
  same world and inputs everywhere, no seams. `docs/arena-sizes-oct-2026.md` lists every box and world size.
  "The bottom" is the physical bottom of the screen: an iOS home-screen app is laid out short by the top inset (WebKit bug
  254868), so the play screen adds the measured shortfall (`--standalone-short`, PhoneShell) to its height, and so does the
  page's root (`html:has([data-arcade-play])`, body being 100 % of it): html and body are locked `overflow: hidden`, and at
  100 % of the short viewport they cut tall worlds and the lowest controls 48 px above the screen's bottom (fix-up, 15 Oct
  2026). Every clipping box ends at the screen's bottom; nothing clips above the 16 px strip. Tilt's world is
  centred in its box; Orbit's SET CHECKPOINT is 44 px tall and narrower, in the world's reserved top-right corner on orbitRev 12 since 27 Oct 2026. arcade-device-bottom-check (headless Chromium,
  in eight parts since 2 Nov 2026 (six from 17 Oct 2026, when a half with the Meteor passes ran past run-checks' 300 s on CI; seven from 31 Oct 2026, when with the Cards & Board and Sports games a third of the layout passes reached the check's 270 s watchdog; eight when Pyramid and Golf Solitaire took a quarter there again): its games' layout passes in fifths, `@1/8` and `@2/8` on `play1`/`play2`, `@3/8` on `play10`, `@4/8` on `play19` and `@5/8` on `play20`, and its three Meteor edge passes one each on `play7`–`play9` as `@6/8`–`@8/8`) reproduces the iPhone 11 and 14 home-screen app and Safari geometry (`scripts/device-emulation.ts`:
  the short layout viewport, the full screen, the insets, `navigator.standalone`, which the app keys on, and `display-mode:
  standalone` answered in-page since Chromium cannot emulate it) and fails if any clipping ancestor, html and body included,
  cuts the box, the world, a scene canvas or a control, and (16 Oct 2026, bottom-flash fix-up) fails unless the iPhone 11 home-screen
  pass holds still for 3 s after a dispatched resize: root, body and shell heights, `--standalone-short` and the scene canvas size
  unchanged, no root style rewrite, no scene redraw (PhoneShell measures the shortfall once per screen size, orientation and inset,
  with the growth taken off, so it can't feed back), and (16 Oct 2026, Meteor bottom-flash fix) plays Meteor for 5 s at DPR 2 on that setup with a scripted rock landing and shower, failing unless the arena's bottom device rows show exactly what its canvas painted every frame (Meteor's canvas is whole CSS pixels inside its box, never rounded past it, and its retro screen fills it edge to edge), and (16 Oct 2026, Meteor border fix) judges the canvas's bottom 48 device rows with the clock running: no row may change across the board's width between frames outside the border's own pulse or the success layer's edge effects (the flash that remained was the board's bottom border under the drifting scanlines, darkened 28 % one phase in three; the border is now drawn over them, `retroScreen`'s overlay), the border must step colour and glow, and with prefers-reduced-motion or reduced effects it must hold #4BFF7A with no pulse; arcade-play-check and bottom-clearance-check measure every arcade play screen as an
  iPhone 11 home-screen app once more the same way. Run them after any arcade play-screen layout change.
- **Arena scenes** (15 Oct 2026, display only; `src/lib/arcade/arenaScene.renderer.ts`): ten games (Gemstone, Tilt, Bonk,
  Tenfall, Flightpath, Swish, Pull!, Roofbound, Rainbow Bridge, Jaywalk; `ARENA_SCENE_GAMES`) paint their own scenery
  behind the world out to the arena box's edges on the play screen (ArcadeArenaSlot `scene`, one canvas painted per
  integer canvas size, never per frame, `pointer-events: none`, so a tap or drag in it records no input); the world, its place
  and its tap mapping are unchanged, and the gap is black elsewhere.
- **Screen fill-ins** (17 Oct 2026, display only; `src/lib/arcade/arenaFills.renderer.ts`): every active arcade game paints
  a light, soft backdrop round its world (darker than the play area, starting from the world edge's own colour) out to the
  screen's bottom (behind the controls, the 16 px strip and the home bar) and, where listed, its sides: ArcadeArenaSlot portals
  the scene canvas into `[data-arcade-play]` under the column (the header row stays black but for Gemstone's velvet). Seven
  games add a slow `ambient` layer (Pinball's and Rally's retro lamps, lit only by `arenaLight` from their sound observers;
  Tempo's notes, Meteor's stars, Jaywalk's walkers, Roofbound's lava, Fission's reactions), still under reduced motion or
  reduced effects. Pinball, Meteor, Scrumper, Gemstone and (item 28) Bonk are centred on the play screen only (`playCentre`). No frame round
  any world (the play area's accent ring is off on the play screen; real walls in Breaker, Rally, Fission and Gemstone's board
  are soft shades; Meteor keeps its border). Rally's HUD shows "GOLD n · PADS n" on rallyRev 3+. Pull!'s scene starts in its world's bottom grass
  and Bonk's meadow has soft tufts, faded flowers and small stones on a faint band of soil (static). arcade-fill-check
  (headless Chromium, ~10 s a game; the 22 active arcade games plus Pull! and Bonk, in thirds on `play11`–`play13`) fails
  on a black strip, a border line or seam at 414×896 (home-screen app) and 390×844, or a moving fill under reduced motion. Run it after changing a fill or a world's edge art.
- `src/lib/arcade/liveBands.ts` — each arcade band game's dealt stamp and curve; the "?" help's numbers (top, a good
  run) come from it, so a new stamp updates the help here (arcade-help-bands-check fails until it does).
- `src/lib/arcade/` — the deterministic engine (`engine.ts`) and one sim per arcade game
  (`<game>.ts`), with art in `*.renderer.ts` (never imported by the sim or server).
  Seeds and revision stamps come from `src/lib/duel/arcade.server.ts`.
- Strikeout, Cryptogrid and Swapword (`strikeout`, `codeword`, `swapword`): answers from
  `commonWords.server.ts` (SCOWL sizes ≤ 35, built by `scripts/common-words-build.ts`) through
  `answerWords()` in `dictionary.server.ts` (Strikeout `strikeoutRev 2`'s 8-letter answers from
  `strikeoutWords.server.ts`, `scripts/strikeout-words-build.ts`, same rules); boards from the room seed (`wordSeed.server.ts`;
  Cryptogrid from the 1,000-board bank `codewordBank.server.ts`, `scripts/codeword-bank.ts`).
  Live feedback comes from `checkMovesFn` / `practiceCheckMovesFn` (`moves.server.ts`): the phone
  sends its whole move list and gets back only the board view. Shared QWERTY keypad:
  `src/components/puzzles/LetterKeypad.tsx`.
- `src/lib/fx/signature.ts` — the shared signature beat (gold flash + app-logo burst on every
  solve/finish, fired only from the common points: the rooms/practice verdict and arcadeFeedback);
  `src/lib/fx/roomMoments.ts` — the room's big-moment effects (Prepare to Duel, round titles 1–6, Final
  Round, the winner reveal; display only, CSS `rfx-*`, cues `room.*`, `room-moments-check`);
  `src/lib/fx/soundCues.ts` and `docs/sound-cues/` — named sound cues (`duelz-sound` events,
  `<gameId>.<event>` / `shared.<event>`; `?dev=1` logs them). Every cue, arcade moment and music slot has
  an entry in `src/lib/fx/manifest.ts` (`url: null` until a file is set; `docs/sound-cues/README.md` says how);
  `docs/sound-cues/cue-sheet.md`/`.csv` (`bun scripts/sound-cue-sheet.ts`) lists them, `sound-manifest-check` proves it. Every arcade-stage visual effect has a cue
  (`docs/sound-cues/arcade-effects.md`: success effects through `momentFrame` in `src/lib/fx/momentCues.ts`, renderer
  effects in `gameSounds.ts`); audio files are one per recording in `public/sounds/`, several slots may share one.
- **Sound batches 2 and 3** (18 Oct 2026, presentation only): `docs/sound-cues/batch2-mapping.csv` and
  `batch3-mapping.csv` (must-haves wired; the 17 nice-to-have recordings are not made) point manifest slots at
  `public/sounds/`; slots may set play caps (`gapMs`, `voices`) and a `rate`, kept in `playSlotOr` / `playCueSlot`;
  named loops go through `loopCue()` (0.25–0.35, 500 ms fades, one per game); `puzzleReject()` announces
  `shared.reject` unless the move already plays `wrong`; five voice lines (`voice.*`, `playVoice`). sound-manifest-check
  proves every file is used and the caps hold.
- **Sound batch 4** (20 Oct 2026, presentation only; `docs/sound-cues/batch4-sound-polish.md`, `batch4-mapping.csv`):
  49 recordings wired (trimmed, levelled to the library's median loudness); `shared.roundResults` on the Round results
  screen for everyone but the top scorer (who hears `round_won`, never both), `slice.specialIn`, `matchup.jackpotBlast`
  (in place of `arc_rainbow`; the bomb is unchanged), no generic combo on Gemstone cascades, Roofbound's speed-up sounded
  on every third step only. Tempo's `music_beat` is tick-locked (`syncBeatTrack` in `src/lib/sound.ts`: since 27 Oct 2026 from tick 0, looping
  seconds 8–56, preloaded during the intro; before that from tick 120 on its downbeat, re-synced past 40 ms, never in `roundMusicFor`), the synth beat its fallback until it decodes.
- **Scoring targets** (18 Oct 2026, `docs/scoring-targets.md`): about 100 average, 120 good, 135 great, 140–150 near-perfect.
  Every arcade band game's new revision keeps its play and lifts its curve through `BAND_TARGET_MAP` (`band: 2` states,
  `bandCurveOf`), Wavefront on its own gentler curve, Swish with a 21 px spinner; Nucleus, Forage and Bonk score on new
  curves; the help's good run is 120 points. scoring-targets-check (~5 s) proves it; older checks compare the dealt stamp
  through `playRevOf` (`scripts/scoring-targets-revs.ts`); `bun scripts/arcade-skill-bands.ts --rev=now` measures today's revisions.
- **Score bands** (19 Oct 2026, `docs/scoring-targets.md`, replacing the targets above, which proved lenient): perfect 150
  only, near perfect 130–149, great 110–129, good 90–109, decent 80–89, average 60–79, smoothly down to 0. Puzzles deal
  `puzzleScoreRev 2` (`puzzleScoreRev2.ts`: the rev-1 grade turned into a result, 0–99 unfinished progress, 100–200 a
  finish by time left and efficiency, then each game's knots in `puzzleBands.data.ts`, fitted by
  `bun scripts/puzzle-bands-fit.ts --write`; help text from `puzzleBandsText.ts`); arcade band games deal a new
  revision on `band: 3` (`bandCurveOf` → `bandStrict`, each game's strict curve in `strictBands.data.ts`, fitted by
  `scripts/arcade-bands-fit.ts` from `arcade-skill-bands.ts --json` runs); engine games map their totals in the sim
  (`tenRev` 2, `clashRev` 6, `whackRev` 2, `clayRev` 7, `wordfallRev` 3). The help's good run is 100 points.
  scoring-bands-check (~12 s) proves it on `scripts/fixtures/scoring-bands-runs.json.gz` (`bun scripts/scoring-bands-record.ts`).
  Checks written for the rev-1 shape pin new puzzles to it (`pinDealtPuzzleScoreRev(1)`, or `pinRev1Shape` for the
  fairness kits). The six stages that only locked in themselves (Gridlock, Tessellate, Exact, Double Take, Forage,
  Nucleus) now send drafts, so a reveal that arrives first never submits ""; Safe Cracker's rev-2 draft carries the
  dials left standing (`tries;dddd`, never a try).
- **Player colours, icons and podium awards** (17 Oct 2026, presentation and room data only, no version stamps):
  `src/lib/duel/playerLook.ts` (ten colours `PLAYER_COLOURS`, each ≥ 4.5:1 on the background and under the badge's
  near-black glyph, every pair ≥ 10 ΔE2000 apart with normal vision and simulated protan/deutan/tritan vision; sixteen
  icon ids; `resolvePlayerLooks`, the same on every phone and the server), `playerLook.server.ts` (the server picks a free
  colour on join, the device's remembered one when free, retrying on the unique `(duel_id, colour)` index; `setPlayerLookFn`
  changes colour/icon in the lobby only; `rematchFn` stores slot colours so Play again keeps them), `PlayerBadge` (initial
  or icon on the colour, beside the name in the lobby, round results, standings, both final screens and chat; never colour
  alone; the winner reveal shows no player). Icons are original line drawings (`src/components/duel/playerIcons.tsx`, no
  library; always on, the `PLAYER_ICONS_ENABLED` switch removed on 7 Nov 2026). Columns `duel_players.colour`
  / `.icon` come from `supabase/migrations/20261017120000_player_colour_icon.sql`, **applied** (live on Joe's Supabase);
  on a database without it rows have no colour, phones show slot colours with initials and the lobby hides the picker;
  RLS is unchanged (clients only read). Awards (`src/lib/duel/podiumAwards.ts`, `PodiumAwards`): Fastest Finger,
  Perfectionist, Comeback Kid (≥ 2 places), So Close, each only when earned, non-winners first, fixed tie-break (figure,
  fewer awards, final place, slot), from results every player can read; cue `room.award`, skipped with the animation under
  reduced motion or reduced effects. player-looks-check (~5 s) proves the palette, unique colours through joins (racing
  too), lobby changes, leaves and Play again with the real server code, the pre-migration fallback, no new client writes,
  the migration on a local PostgreSQL where installed (unique index, constraints, the real `restart_duel_room`, RLS), and
  awards identical for any row order and only when earned.
- **Practice bests, live "finished" pings and the arcade reveal chart** (17 Oct 2026, presentation and room data only, no
  version stamps): practice keeps each game's best on the device (`practiceBest.ts`; practice_plays stays server-only)
  under the game's version-stamp signature (`practiceStamps.ts`: every top-level `…Rev` / `…Version` / `speedPar` of the
  dealt puzzle), so a game dealt under new stamps starts a fresh best; the list's cards show "Best 132" from
  `PRACTICE_STAMPS` (`practiceStamps.data.ts`, built by `bun scripts/practice-stamps.ts`; **re-run it after any change to a
  stamp a generator deals**, practice-bests-check fails until then); the reveal's "New best!" (`NewBestMoment`, cue
  `shared.momentcard`) shows only when an earlier best was beaten, never on a first run, and is skipped with reduced
  motion or effects. In a room's live round, other players finishing show as a slim strip, "Ali and Jo finished ✓" with
  their badges (`finishedPings.ts`, `FinishedPings.tsx`), laid over the score strip (the arcade header's score and round
  label on arcade play screens), never the play area, timer or controls; silent; no score, answer or result, ever. It
  reads `duel_players.submitted_round`, written by `submitAnswerFn` after the result row is stored and cleared by
  `rematchFn` (`finishedPing.server.ts`); the column comes from `supabase/migrations/20261017140000_player_submitted_round.sql`,
  **applied** (without it no pings show and nothing else changes). Its range was 0–7; `20261109120000_submitted_round_max_rounds.sql` (9 Nov 2026 hotfix, idempotent, applied) widens it to `MAX_ROUNDS` (12), since rounds 8–12 failed the check silently (submitted-round-check: a 12-round room on a local PostgreSQL). The room answer reveal for arcade
  games places every player on one "snake" line that bends round in three rows, 0–50, 51–100 (right to left) and
  101–150, labelled 0, 50, 100 and 150 at the ends and bends (`arcadeChart.ts`, `ArcadeScoreChart`; the only look):
  badges with names, **no points figure for anyone** (your own score is the reveal's big number; exact scores are for
  the results screen), stacked into lanes when they would touch, "You" ringed and labelled (never a colour). To place
  the markers, the reveal phase's arcade progress entries (sent only to players whose own answer is stored) carry each
  other player's stored score, never drawn; answers, lines and details stay closed until the results screen
  (reveal-window-check). Checks: practice-bests-check (~2 s), finished-pings-check (~2 s), arcade-chart-check (~1 s),
  room-extras-check (headless Chromium, ~3 min, its own shard `play14`: ping placement at 414×896 home-screen app and 390×844,
  the snake with 2/6/10 players, every marker's place and no numbers;
  `--shots=<dir>` saves screenshots).
- **Room and layout fixes** (18 Oct 2026; no version stamps, no game's scoring changed):
  - *Room scoring = practice scoring.* `submitAnswerFn` grades through `gradeRoomAnswer` (`src/lib/duel/roomGrade.server.ts`),
    the same `gradeAnswer` practice calls plus the server's receipt time. An answer received in the reveal phase arrived after
    the clock (0 ms left): it used to be measured from the reveal's own `phase_started_at`, which dropped every tap or action
    after ~1.5 s, so a time-out landing just after the buzzer scored 0 (Flash, Bang On, Ascend, Lightbender). The room page
    sends one answer per round (a stage's own submit and the time-out's draft never both go: an empty draft could beat Forage,
    Nucleus, Gridlock, Tessellate, Exact or Double Take's real answer), sends the round's draft if the room reached the reveal
    first, tags drafts with their round (a reload mid-round keeps the restored one), and "everyone answered" counts active
    players only (phone and both server functions). room-practice-grade-check (~15 s) grades 42,690 stored, tap-log, arcade and
    sample answers for all 74 active games as practice and as a room (puzzle phase 80 ms / 1.2 s late, reveal +0.1 s / +3 s).
  - *Arcade play screen height.* In an iOS home-screen app the play screen is `min(100dvh + inset, screen)` and html
    `min(100% + inset, screen)` (`--standalone-short` is now the top inset, `--standalone-screen` the screen's height, neither
    read from layout): a shortfall measured once per screen size used to stay on a layout viewport WebKit had since grown to the
    whole screen (after a room's keyboard, after a few runs), pushing the lowest controls 48 px down (Rainbow Bridge and Mixed
    Signals in rooms, Fission's arrows after repeat plays). arcade-room-practice-check (headless Chromium, ~2 min, in thirds since 25 Oct 2026 on `play15`, `play7` and `play8`)
    draws every arcade play screen in a room and in practice at 848, 896 and 848 again and fails unless room = practice box for
    box and everything ends 16 px above the bottom; fission-repeat-check (~2 min, `play15`) plays Fission four times in a row.
  - *Silent puzzle replays.* The results screen's (and podium's) time-lapse and moment cards play no sound effects: their own
    cues are gone and, while a time-lapse is up, cues named for a game (its Reveal board's) are not played (`quietForReplay`
    in `src/lib/sound.ts`; shared, room and UI cues, voices and direct sounds still play). replay-sound-check (~2 s).
  - *Lobby looks.* Your own row has a "Change ▾" chip; icons, like colours, are one per room (taken ones greyed out, refused by
    `changePlayerLook`, dropped on join, a racing join's duplicate cleared for the higher slot). No migration (no unique index:
    two taps in the same instant could share an icon, harmless).
- **Room screen fixes** (19 Oct 2026; display and room data only, no version stamps, no scoring or grading changed):
  - *Chat* (`src/lib/duel/chatNotice.ts`): placeholder "Chat…"; the chat button shows only other players' unread
    messages, in gold; between rounds a live message from another player shows a toast (their badge, name, first words;
    tap opens the messages) with `playBlip` and a light haptic, at the screen's bottom since 22 Oct 2026 (slides up,
    above the home bar and every control pinned there, `chatToastPlace.ts`; chat-notice-check's browser pass,
    `scripts/chat-toast-browser.ts`, proves it at 414×896 app, 375×667 and desktop); during a round (intro countdown to reveal) nothing but a
    small silent dot on the play header (`RoundChatDot`). chat-notice-check (~1 s, happy-dom).
  - *Finished pings* only for a finish before the buzzer (`src/lib/duel/buzzer.ts`: received in the puzzle phase with
    ≥ 1 s left on the round's own clock, an arcade run's length or the time limit); never a time-out draft, an answer at
    the buzzer, a late one or a run played to the end.
  - *Round leaderboard*: the time column is on the round's own clock and shows it whole ("90s") for anyone who reached the
    buzzer; Bang On shows no time (its stored figure is a distance, "avg N ms off"); arcade runs, Flash and Bang On are
    judged by score alone ("Scored" / "✗", `scoreOnlyVerdict`); summaries fixed to match the stored result (Ascend tap
    logs, Operator's tries suffix and limit, Nucleus/Forage curves, Counterweight's scales, Target rev 1's made distance,
    Hats rev 1, Lights Out, Pull!'s empty shots). round-time-check (~3 s) proves it for every active game.
  - *Awards* (`podiumAwards.ts`): Fastest Finger a full solve of 110+ using at most half the clock (120+ until 19 Oct, decision on #117); Perfectionist the most
    150s; Comeback Kid a climb of 2+ places onto the podium, rooms of 3+ only; So Close a genuinely small gap
    (`isGenuinelyClose` in nearMiss.ts); better figure first, then non-winners. player-looks-check.
  - *No blue boxes* (styles.css): no tap highlight, focus outline/ring or text selection on touch (inputs excepted);
    keyboard focus rings only with hover and a fine pointer. touch-highlight-check (headless Chromium, ~1 min, `play6`).
- **Room follow-ups to the score bands** (19 Oct 2026; room flow and display only, no scoring or band changes): a failed
  room send is retried while the round takes answers (`roomSend.ts`, room-send-check); the round's draft is kept in
  localStorage so a reload keeps it (`roomDraft.ts`, room-draft-check); arcade-clock rounds wait 5 s longer for a late
  stage's run before the time-out and phase close, phone and server (`roomClose.ts`, room-late-run-check); the shared clock
  is re-measured every round and on returning to the app (`clock.ts`, `useDuel`, clock-round-check). The leaderboard and
  reveals show the progress a puzzle's credit counts for Chroma Lines, Shikaku, Lamplighter, Tessellate, Jumbled, Swapword
  and Slider (`progressFigures.ts`, whose counts the graders call), and the curve games' costs as the total's
  (room-figures-check, which also regrades `scripts/fixtures/progress-figures-grades.json.gz`, 3,420 grades of those seven
  games on every score revision recorded on main before the move by `scripts/progress-figures-record.ts`, and fails on any
  difference). The server's close reason ("all_answered" / "timer") comes from `puzzleCloseReason` (beta-recording-check).
  All five new checks take under 10 s.
- **Scoring report batch 2** (20 Oct 2026, `docs/scoring-targets.md` "Scoring report batch 2"; open, speed and
  engine games, no arcade curve or bot changed): Nucleus `wordsmithRev 2` (one curve on word points,
  `WORDSMITH_V2_CURVE`, 140 at most without a word using every tile), Forage `wordHuntRev 2` (the phone sends rejected
  traces as `!cells` after the words; misses beyond 10 + 2 per word cost 3 % each; the traced word shows in the
  `AcceptedWordChip` row), Flash and Bang On `tapRev 4` (one curve each; Flash's decoy cut in `replayFlash` past half
  the decoys tapped), Tenfall `tenRev 3` (tenRev 1's raw score, overshoots beyond 4 cost 5), Pull! `clayRev 8`
  (quick-hit part, `clayQuickScore`), Mixed Signals `clashRev 7` (`CLASH_GREAT_MAP`: unfinished at most 110, a finish
  120+); Letterfall is practice only. The new open-game stamps score on their own curve: their rev-2 knots row is the
  identity (`REV2_IDENTITY_KNOTS` in `puzzleScoreRev2.ts`). `WORDSMITH_REV_TARGET` / `WORDHUNT_REV_TARGET` are the dealt
  stamps (2); the rev-1 curves are `WORDSMITH_REV_CURVE` / `WORDHUNT_REV_CURVE`. Help (`instructions.ts`) and intro
  (`introScore.ts`) texts state the new stamps; Nucleus' and Forage's found words (and Forage's misses) are stage state
  (`useStageState`), so a room reload keeps them. Known exceptions: Tenfall's average 97 (raw shape, to revisit with
  beta data); Forage's misses are reported by the phone. scoring-batch2-check (~10 s,
  `scripts/fixtures/scoring-batch2-runs.json.gz`, `--record` to re-record).
- **Puzzle helper, `puzzleScoreRev 3`** (20 Oct 2026, batch 1 of `docs/scoring-report-oct-2026.md`; results, misses
  and decisions in `docs/scoring-rev3-oct-2026.md`): every finish puzzle scores unfinished = min(110, 110 × progress ÷
  oneShort) and a correct finish = 120 + 30 × min(1, time-left share ÷ fastShare) × efficiency (`puzzleScoreRev3.ts`,
  per-game `fastShare` 0.40–0.75 and `oneShort`; mistakes only cut the 30); progress from `puzzleProgress.ts`
  (server-only: Slider's rows 30/70/90/110, Trail's path, Counterweight/Operator/Brimful credit inside the current
  step, Strikeout's fifth word, Interlock's words being built, Exact's distance, solver distance on Turntable,
  Gridlock, Jumbled, Blackout and Hanoi with best-reached tables cached per board, a push bound on Heave; the rest rev
  1's credit), stored as `extra.progressShare` (finishes: `time`, `efficiency`). Open games keep rev 2's curves. Help
  and intro numbers come from `puzzleBandsText.ts` (`DEALT_LIMIT_S`, "150 if you finish in about N s with no
  mistakes"). Checks proving rev 2 pin new deals to it (`pinDealtPuzzleScoreRev(2)`). scoring-rev3-check (~6 s) on
  `scripts/fixtures/scoring-rev3-runs.json.gz` (`bun scripts/scoring-rev3-record.ts`). `scripts/scoring-report.ts
  --combine=<dir> --rev3-doc=docs/scoring-rev3-oct-2026.md` rewrites the results tables. Same batch: Interlock's Done
  needs all 15 tiles (rev 3 grades a short grid as progress) and word tiles get Slider's gold border; Colour Flood
  `floodRev 3` deals a pool no colour cycling can finish (flood-cycle-check); Strikeout `strikeoutRev 4` (12 strikes),
  Cryptogrid `codewordRev 3` (a sixth starting letter), Swapword `swapwordRev 3` (minimum + 8), Lookout
  `wordSearchRev 2` (no theme-name words, `wordSearchBankRev2.server.ts`); a room round's stage state is saved with
  the draft (`stageState.ts` `persistStageState`, puzzles only), so a reload continues the board
  (stage-state-reload-check).
- **Sharing results** (21 Oct 2026, presentation and beta recording only, no version stamps): the room's final screen
  (Podium and FinalResult) has Share beside Play again (`RoomShareButton`, `th-btn-teal`, one line, 48 px). It goes through
  `shareResult()` (`src/lib/share/shareResult.ts`: title, lines, image, link; reusable for the daily challenge and friend
  challenges): the share sheet (`navigator.share`, the link inside the text, never also `url`; the PNG attached where
  `canShare({ files })`), else the text and link copied and "Copied". Text and link from `roomShare.ts` ("I came 2nd in a
  6-round {APP_NAME} room – 612 pts. Play: <link>"; always the room's link with `?ref=share`; where it leads is decided when
  it's opened, in `JoinFromLink` (`shareLinkJoinable`: the lobby, not disbanded, a seat free → the lobby's join; else a
  redirect to `/?ref=share&room=CODE` and the welcome card), so friends who open it after Play again join the next game and
  no newcomer lands on "This game has finished"). The card (`resultCard.ts`, 1080×1350, drawn when the screen opens so iOS can attach
  it to the tap): APP_NAME, place and total, the top three with medals, the round games' icons (`gameIconImages.tsx`: the
  arcade painters, puzzles' GameIcon SVGs rasterised) and the room code; built only from what the final screen shows, never
  an answer or puzzle. Beta counts (`shareRef.ts` → `recordShareEventFn`, fire-and-forget): `share_tap` (room, place,
  method), `arrival` (the first `?ref=share` visit per device, counted by the root route) and `arrival_finished` (that device's
  first final screen). A home arrival (never a room-lobby one: the lobby is the welcome) sees a one-time welcome card at the top
  of the Play tab on that visit only (`ShareWelcomeCard`, the only Play tab change; the first-time intro is skipped for it,
  as for a room link): "YOUR FRIEND PLAYED {APP_NAME}", TRY A PRACTICE GAME (Warm up's first game), NEXT PUBLIC GAME: {day
  time} (the Tournaments tab, only when one is scheduled) and a ✕, counted as `arrival_welcome` (`shown`, then `dismissed`,
  `practice` or `public`). Table `share_events` from `supabase/migrations/20261021120000_beta_share_events.sql`, **applied**
  (without it the writes fail quietly; queries in `docs/beta-sql.md` section 7). share-check (~1 min, `play17`).
- **Desktop browsers** (17 Oct 2026, presentation and input only; `docs/desktop-support.md` has the control map for every
  game): `src/lib/desktop.ts` (`DESKTOP_QUERY`: a mouse or trackpad, hover and a fine pointer, in a window ≥ 1180×560; phones
  and tablets never match), `src/polish-layout/desktop.css` (pages a centred 480 px column; puzzle screens a centred ≤ 560×1000
  column; arcade play screens a centred ≤ 640×1120 column, the world on whole CSS pixels, 56 px header, 28 px timer, the fill
  over the whole screen), `useGameKeys` (keys on mouse/trackpad devices only, feeding the same handlers and queues as taps;
  `ArcadeCanvasStage`'s `keys` prop, ArrowPad, LetterKeypad and NumberEntry cover many games at once), `KeyCursor` (display-only
  board cursor), `DESKTOP_KEYS` (`src/lib/desktopKeys.ts`, the intro's key line on desktop). Flash, Bang On, Bonk, Tenfall and
  Tempo have no keys (decisions for Joe in the doc). desktop-geometry-check (headless Chromium, shard `play14`) proves 1366×768,
  1440×900, 1920×1080, 1280×720 and resizing; arcade-play-check's 1280×800 layout window is a touch-screen laptop.
- **App shell** (18 Oct 2026, presentation and device storage only, no version stamps): a bottom tab bar
  (`src/components/app/AppTabBar.tsx`: Play `/`, Practice `/practice`, Tournaments `/tournaments`, Profile `/profile`;
  gold = current; fixed above the home bar, `polish-layout/app-shell.css`) drawn by PhoneShell's `tabs` on those four
  screens only (Practice's list, never a round); rooms, rounds, results, podium and games are unchanged. Back: a tab opened
  from Play is pushed (`fromPlayTab`), tab to tab replaces, Play goes back. Play: Quick play (Create a room; join with a
  code), "Rejoin your last room" (`deviceHistory.ts` last room, shown only while the room is open and this device is in it),
  the next public game, Warm up (`practiceRecent.ts`, else Gridlock, Hover, Blackout; `?game=` opens the round). Practice:
  search, category chips, one row per game (icon, name, category, best; the button's name is exactly the game's).
  Tournaments (beta): the schedule Joe edits in `src/config/publicGames.ts` (UK times, `src/lib/publicSchedule.ts`), Next
  up (Add to calendar, an .ics, until lobby time, then Join now to the public room), Coming up, Your results. Profile:
  the look (the lobby's `LookPicker`, saved with `rememberLook` for new rooms), rooms played / wins / podiums and recent
  rooms from this device's own record (`useDeviceRoomRecord` in the room route: each finished game it shows, place and
  points as the final screen shows them; server history can't answer this because Play again deletes results),
  practice bests, settings (the gear: sound, direction controls, How it works). Game icons (`GameIcon`): every game's
  tile scene (a small scene of its own pieces) on a black tile with its category-colour border (since 27 Oct 2026,
  "Hero moments and tile icons" below; until then each game's own art).
  app-shell-check (~2 min, `play15`) proves the tabs, Back, icons, rooms without the tab bar and the card's switch at lobby time.
- **Page skin** (19 Oct 2026, presentation only; `src/polish-layout/theme.css`, `src/lib/theme.ts`): the four tab
  screens, lobby, round leaderboard, answer reveal, standings, results and podium, settings, dialogs and sheets carry
  `data-skin` (PhoneShell `skin`, tabs automatic); inside it the shared `--th-*` tokens replace the page tokens (background
  #07070A, text #F5F5F7 / #BDBDCC, gold #F2C75C, metallic gold and teal buttons `th-btn-gold` / `th-btn-teal`, cards
  `th-card` with `data-tint` gold / teal / me, category pills `th-pill`, chip dots `th-chip-dot` and icon tiles from `data-cat` in each category's own game colour (`--category-*`), medal discs
  `Medal`, scores `th-score`, names `th-name`). `data-skin-off` restores the original tokens for a game's own art inside a
  skinned screen (reveal boards, replays). One font, Archivo, self-hosted in `public/fonts` (OFL) and preloaded from the
  root route (the skin's earlier faces were dropped in design foundation F1, 6 Nov 2026; every `--th-*` colour and font is
  now an alias of a `--jz-*` token). Game screens, round intros and room moments are not skinned. Game
  icon tiles are black with their category's colour as the border (27 Oct 2026). Round leaderboard rows keep time · verdict · summary
  on one line under the name (ellipsis; a tap opens the detail). theme-check (fonts, tokens, contrast ≥ 4.5:1,
  targets ≥ 44 px; `--list` printing a part's draws; its own jobs since 14 Nov 2026, see "Page screens and their checks" under Checks) and no-wrap-check (single-line text never wraps or is cut off but names, at 414×896 app,
  375×667 and desktop; `--list` printing a part's draws; its own jobs too) prove it; run both after changing a skinned screen.
- **Daily challenge and async rooms** (21 Oct 2026, the beta's daily; no game's rules, scoring or grading changed, no
  version stamps): an *async room* (`src/lib/duel/asyncRoom.ts` timings, `asyncRoom.server.ts` engine,
  `asyncRoom.functions.ts` calls, `src/components/async/AsyncRun.tsx` / `AsyncResults.tsx`) is a set of rounds dealt once
  on the server from a seed and stored (`async_rooms` + `async_room_secrets`), played by each player at their own time:
  a round starts when the player taps READY (no auto-start), the server stores that start (`async_results.started_at`) and
  only then sends the round's puzzle; every timing after it is the room's (`roomTimeoutMs`, `roomPuzzleCloseMs`, then a
  late answer with 0 ms left until the reveal's length, then missed = 0), and grading is `gradeRoomAnswer` on that start
  (so practice's). The phone keeps the room's one-answer sender, stored draft and stage state, so a reload continues the
  same round on the same clock. One attempt per device per room (unique index); answers, the private half and other
  players' scores never leave the server before the player's own result (the board only once they finish or the day
  closes). The dailies (`src/lib/duel/daily.ts`, `daily.server.ts`, `daily.functions.ts`): Daily Puzzle (one active game
  per puzzle category) and Daily Arcade (three active arcade games), dealt on the UK day's first start under
  `daily_<kind>:<YYYY-MM-DD>`, avoiding yesterday's games and banked boards; closes at UK midnight (no round starts after
  it; a round started before it finishes); boards ranked by the room tie-break, count shown from 20 players, names as set
  with offensive ones refused (`boardName.server.ts`), start rate-limited (`DAILY_START_LIMIT`). Screens: the Play tab's
  Daily challenge card (`DailyCard`, hidden until the status call finds the tables), `/daily` (tabs Puzzle / Arcade,
  Today / Yesterday, `DailyBoard`), Profile's Daily row (`dailyRecord.ts`: streak and bests, device only). Beta events in
  `async_events` (`recordAsyncEvent`; docs/beta-sql.md section 8, Q8a–c). Migration
  `supabase/migrations/20261021130000_async_rooms_daily.sql` is **applied**: on a database without it the card is
  hidden and nothing else changes. RLS: no client writes at all; clients read only the leaderboard columns of attempts
  on an open board (plus their own row) and the rooms' window columns. daily-check (~15 s; the SQL on a local PostgreSQL
  when installed) proves it; the daily screens are in theme-check and no-wrap-check (`scripts/theme-screens.ts`,
  `scripts/daily-fixture.ts`); `bun scripts/shots/daily-shots.ts` draws the review screenshots
  (`screenshots/daily-oct-2026/`). A friend challenge can reuse the engine as is (kind `challenge`). The deal
  (`dailyRoundOrder`) is the one place the daily reads categories (category-pool-check allows it there only); the stored
  daily keeps its types and puzzles, so a later category move or retirement never changes it (daily-check).
- **Friend challenges** (22 Oct 2026, on the daily's async rooms; no game's rules, scoring or grading changed, no
  version stamps): a challenge is an async room of kind `challenge` (`room_key` `challenge:<CODE>`, 6 characters from
  `CHALLENGE_CODE_ALPHABET`) plus a row in `challenges` (`src/lib/duel/challenge.ts` rules, `challenge.server.ts`,
  `challenge.functions.ts`, `challengeApi.ts`, route `/challenge?code=`). Made from the Play tab's "Challenge a friend"
  card (`ChallengeCard`; categories as the lobby, arcade allowed, 3 / the lobby's 6 or 7 / 10 rounds, never more than
  the categories hold games, `challengeRoundOrder`), the creator plays it alone first and gets the link at the end;
  or from any finished room's podium or two-player final screen (`RoomChallengeButton`: first tap makes or finds the
  game's challenge, second tap shares): the room's own stored puzzles and every player's stored results copied as
  finished attempts (never regraded; one challenge per room game; a round's start is set from its stored time left,
  since rooms keep no per-round start). Friends play the stored rounds through the async-room calls (graded as rooms
  and practice), with `rivals` on `AsyncRun` (`src/components/async/rivals.tsx`): the earlier players (attempts
  finished when this one started, a fixed set) ping "finished ✓" when the friend's own clock passes their stored
  receipt time (`challengePingsFn`, polled each second, slots only; the room's buzzer rule measured at receipt),
  then the reveal (arcade chart), the round leaderboard and standings from `challengeRoundBoardFn` once the friend's
  own result is stored (that round and earlier only; others' rows through `rivalRow`: no answer, `extra` numbers and
  booleans only), and the room's Podium with awards (`actions`: Share, Challenge someone else, New challenge, Done).
  Up to 20 players (server and a database trigger), the link lasts 7 days, one attempt per device; making one is
  rate limited (`CHALLENGE_CREATE_LIMIT` and 10 an hour counted from `challenges`). Profile's "Your challenges"
  (`YourChallenges`: device-remembered codes, `challengeRecord.ts`, plus the server's) shows "Sam beat you 612–580".
  The daily's results and today's board have Share ("I scored 612 on today's Daily Puzzle – can you beat it? <link>",
  `dailyShare.ts`, `shareResult` with `linkPrefix: ""`). Beta: `challenge_events` (created, link_opened,
  friend_finished, followup_room / followup_daily from the device), queries in `docs/beta-sql.md` section 9.
  Migration `supabase/migrations/20261022120000_friend_challenges.sql` is **applied** (after
  20261021130000); without it the card, the podium button and Your challenges stay hidden. challenge-check (~12 s;
  the SQL on a local PostgreSQL when installed); the screens are in theme-check and no-wrap-check;
  `bun scripts/shots/challenge-shots.ts` draws the review screenshots (`screenshots/challenge-oct-2026/`).
- **Play tab without jumps** (22 Oct 2026, presentation and device storage only): the late cards (share welcome,
  Rejoin, Daily challenge, Challenge a friend) are `PlaySlot`s, always in the markup; `PLAY_CARDS_BOOT`
  (`src/lib/playCards.ts`, an inline script in the root's `<head>`) marks `<html data-play-cards>` from device storage
  before the first paint and CSS (`polish-layout/app-shell.css`) hides the slots not reserved; a reserved card draws
  its last known status (`duelz-play-cards:v1`) and updates in place; a "no" from the server collapses it smoothly and
  is remembered; an unreserved card never pops in (it is reserved next visit). The Quick play name row's height is
  reserved the same way; the public-games schedule is read in the first render. play-tab-shift-check (headless
  Chromium, `play13`) proves positions within 2 px from the first frame at 414×896 with a slow server.
- **Share sources** (22 Oct 2026): `share_events.source` (`room` / `daily` / `challenge`, existing rows `room`; added
  in `20261022120000_friend_challenges.sql`) on every Share tap and on arrivals from `?ref=daily` / `?ref=challenge`
  links (`noteLinkArrival`; still one arrival per device), with `daily_kind` / `challenge_code`; queries Q-S4/Q-S5 in
  `docs/beta-sql.md` section 7.
- **Beta extras** (22 Oct 2026, presentation, device storage and beta recording only; no scoring, game or stamp
  changes): the app's public name is **Joulz** (`APP_NAME`, `src/lib/brand.ts`, and the manifest; storage keys, tables,
  the build id keep the old name). Values Joe supplies later live in `src/config/betaConfig.ts`
  (`SENTRY_DSN`, `TALLY_URL`, `CONTACT_EMAIL`, empty until then; read through `betaValue`, which checks can stand in
  through `window.__DUELZ_BETA_CONFIG__`); an empty value switches its feature off with nothing shown or loaded.
  *Crash reporting* (`src/lib/crashReporting.ts`): a first-party client for Sentry's envelope API (no package, so
  bun.lock is untouched), started by the root only when `SENTRY_DSN` is set; uncaught errors, unhandled rejections and
  boundary-caught errors with device type, screen, viewport, display, route pattern, game id and round
  (`useCrashContext` in the room, practice and async runs), the commit as release, no user, names, chat, answers or
  breadcrumbs, no performance data; it only observes, so a round always carries on; `/dev-crash` (development only) raises
  each kind. *Beta terms* (`/terms`, `TermsScreen`, `lib/beta/terms.ts`): shown once before a device's first room (the
  room link's join, Create and Join), daily or challenge (`TermsGate`; never inside a room the device is already in: its
  lobby, rounds, reveals and results show without them, and its next entry point asks), I AGREE stored as `duelz-terms:v1` with its date and
  sent once to `terms_events` (`supabase/migrations/20261023120000_beta_terms_events.sql`, **applied**);
  Profile → settings → Beta terms. The screen harnesses seed an agreement unless `?terms=0`. *Add to Home Screen hint*
  (`HomeScreenHint`): the Play tab's `homescreen` PlaySlot, reserved by the boot script on iPhone Safari outside a
  home-screen app until shown once (`duelz-home-hint:v1`). *Send feedback* (`FeedbackLink`, `lib/beta/feedback.ts`):
  Profile, under the podium and two-player final screen, under the daily results; `TALLY_URL` with `device` (the anonymous
  sign-in id) and `version`. *Public games*: the persistent room **JULZ** (`PUBLIC_ROOM_CODE`; JOULZ isn't a valid code),
  no games scheduled since 27 Oct 2026 (launch night delayed; `PUBLIC_GAMES` empty until the beta date is set, so no Next
  public game card and Tournaments' empty state); new rooms never get it (`RESERVED_ROOM_CODES` always holds `PUBLIC_ROOM_CODE`); made by hand once
  (`docs/beta-sql.md` section 11). The boot script also reserves the next configured public game's card on a fresh device
  (`PUBLIC_CARD_STARTS`), and the server-rendered page draws a time-free stand-in card in that space (the real one
  needs the phone's clock), so it never pops in or jumps. beta-extras-check (~2 min, `play11`) proves it all.
- **Tab screens redesign** (23 Oct 2026, Prompt R, look only; `src/polish-layout/app-pages.css`): the four tab pages
  (PhoneShell marks their column `data-app-page`), the app header (`AppHeader`: `AppWordmark`, APP_NAME
  uppercased with its last letter gold, plus `LogoMark`, `src/components/brand/`) and the tab bar take flat panels of divided rows, the gold
  shine buttons and Archivo (self-hosted, OFL, `public/fonts`); rooms, rounds, results, daily/challenge play, sheets and
  game tiles keep the page skin. The share welcome card keeps the skin's type (share-check). App icons (apple-touch 180,
  manifest 192/512/maskable, favicons 32/16) are the inverted mark on the gold shine from `APP_ICONS` in `brand.ts`, drawn
  by `bun scripts/brand-icons.ts`; the in-game logo (`APP_LOGO_URL`) is unchanged. Review shots:
  `bun scripts/shots/app-pages-shots.ts` (`screenshots/app-redesign-oct-2026/`). Connected to the beta extras (#128):
  Play's Next public game card is one layout (`PublicGameNext`: the teal date tile and three lines, then Join now and
  Add to calendar side by side; reserved 186 px, `PUBLIC_CARD_H`, titled or not, with a same-size stand-in), the Add to Home
  Screen hint a plain panel, and Profile's Send feedback the link on the right of the footer line (`FeedbackLink`);
  play-tab-shift-check covers a cached height and the hint. Gold means "tap to play" (Create a room, the Daily Play and
  Continue pills, Join now, the current tab, the logo and wordmark Z; the selected Practice chip is a light fill since 26 Oct); links, secondary buttons,
  scores and the Beta pill are neutral, icon squares take the category palette (`data-tone`), a played daily shows a grey
  Done pill and "6 rounds · 742", and every `.press` control on the pages sinks to 98 % and lightens while pressed.
  Practice is shelves: with All and no search, one horizontally scrolling row of 104 px square tiles per category
  (`.ap-shelf`, `data-practice-shelf`, "See all" selects the chip); with a category or a search, a grid of three
  (`data-practice-grid`); Retired stays collapsed. Each tile is one button named exactly its game, its best its
  description.
- **The Joulz hero** (23 Oct 2026, display only; `src/lib/arcade/hero.renderer.ts`): Grappler, Jaywalk and Roofbound draw
  the hero (gold cape, gold-outlined black limbs, chest bolt, gold gloves and boots, masked head) on their old stick
  figures' joints (`drawHero`, Jaywalk `drawWalkerHero`, Roofbound `drawRunnerHero`); their game icons (Practice, Play,
  Profile, the share and challenge cards) draw it too, as vectors at the icon's real pixel size, each paint on a fresh
  pose (`detailScale` judges the eye slits and bolt by the icon's real px). The old stick figures are gone.
- **Intro demos, puzzle replays and the arcade reveal line** (23 Oct 2026, Prompt D; display only, no version stamps;
  `docs/demo-replay-audit.md` audits all 73 games): every intro has one layout, GOAL, HOW, a demo box (`IntroStage`) and
  SCORE, the box sized by the text alone; the game's still (its `IntroExample`) fills it until a saved demo draws its first
  frame, and stays for a game without one; the intro fades in without moving. Puzzle time-lapses showed an empty card (their
  fitting box had no width, so every board scaled to 0): fixed, the board laid out as on the answer reveal, Lightbender's
  action-log rounds at their recorded rhythm, Lookout and Roundabout added, at most about 8 s, ending on the stored score;
  every other puzzle shows the winner's real final board with "Replay not available for this game yet". The arcade reveal's
  snake gives each player a 6 px line in their colour (this player's 8 px, on top), fills the spare height and draws all
  text #F3F1EC at 13 px semibold on a dark backing, never overlapping (still no points figure for anyone).
  demo-intro-check (`play18`/`play19`/`play15`, sixths since 8 Nov 2026) proves zero shift from the first frame to the demo playing for every game,
  with and without a demo; replay-board-check (`play19`) plays 46 stored puzzle answers on the room's results screen.
- **Celebrations** (23 Oct 2026, Prompt P; display, sound and animation only, no version stamps): one switch,
  `FX_CELEBRATIONS` in `src/config/betaConfig.ts` (false: every screen exactly as before, proved against
  `scripts/fixtures/celebrations-off.json`, recorded on main), and `HERO_RUN_SCORE` (150). The kit
  (`src/lib/fx/celebrations.ts`): gold spark bursts, the banner pill, the hero's victory pose and run
  (`heroVictoryPose` / `heroRunPose` in `hero.renderer.ts`), the GO strike, all drawn by one fixed full-screen
  layer mounted by the root (`CelebrationLayer`, one canvas, pointer-events none, 120 pooled sparks, its frame loop
  stopped when idle; `celebrationCanvas.ts`); recorded sounds since Prompt S (24 Oct 2026: Joe's
  `public/sounds/sfx_*.mp3`, slots `shared.celebrate.*`, `celebrationSound` / `CELEBRATION_SOUND_SLOTS`; table in
  `docs/sound-cues/shared.md` "Celebrations"; effects channel, preloaded on unlock, skipped if not decoded, silent with
  the switch off). Moments: the podium hero beside the winner's step with a burst and the victory sting on every phone
  ("You win!" and the spark chime on the winner's); the hero run on a reveal of 150+
  (once per round; rooms, practice, daily; not on reopened daily reveals); practice's new best (banner, burst,
  chime); daily streaks of 3, 7 and 30 on the results (today's first daily only); standings, podium and two-player
  final totals counting up from the round before over 1.2 s with a FLIP slide and climbs sparking (tap to skip;
  `useFlipRows`, `AnimatedScore` `skip`); the app header logo charging in once per app open (SMIL, `LogoMark`
  `charge`, memory only; then #133's mark exactly); the zap on Create a room and GO; the lobby's charge meter (`ChargeMeter`, directly under the "{n} of 10 players" line, no label of its own, 20 px reserved); one
  lightning strike on GO (`RoundIntro`; never on Prepare to Duel). Reduced motion: no sparks, runs, strikes or
  count-ups, banners and the podium hero fade in still, sounds kept. Each screen's effects end when it unmounts
  (`useCelebrationScope`). celebrations-check (~2 min with its browser pass, `play13`; `--shots=<dir>`; drawn on a fixed clock, Mon 26 Oct 2026,
  `scripts/fixed-clock.ts`, as are theme-check, no-wrap-check, play-tab-shift-check and screen-bottom-check, so dated Play tab
  and Tournaments screens read the same on any day; the harness reserves the public card from the check's own schedule);
  `bun scripts/celebrations-perf.ts` measures the moments at 4× CPU slowdown. Screenshots:
  `screenshots/celebrations-oct-2026/`.
- **Quick wins before the beta** (23 Oct 2026, Prompt Q; display, docs and checks only, no stamps): Prepare to Duel
  (`DuelStart`) shows the gold `LogoMark` (cropped to its bolt, `viewBox` "6 0.5 16 33") where the old bolt grew, with the
  same zoom; thin branching gold-and-white lightning strikes behind it (`PrepareLightning.tsx`, `src/lib/fx/prepareLightning.ts`:
  ≥ 550 ms apart, so ≤ 2 a second, each gone in 260 ms, a dim gold brightening, none within 700 ms of the gold flash, a
  canvas clear of the home-bar strip, bolts built once per size); reduced motion or reduced effects: no strikes and the
  logo's static glow (prepare-lightning-check). Orbit, Breaker, Gemstone, Meteor and Tempo's icons paint their sprite's
  art at the icon's real size (`paintRocket`, `paintBrick`, `paintMatchupGem`, `paintStamp`, `paintNote`, the same
  painters behind the games' cached sprites, so in-game art is unchanged). Link previews: Open Graph and Twitter
  large-card tags in the root route's head from `LINK_PREVIEW` (`src/lib/brand.ts`, absolute on `APP_URL`, plus a canonical link per path, `canonicalUrl`; there is no
  index.html, TanStack Start renders the head), image `public/og-image.png` from `bun scripts/og-image.ts`
  (link-preview-check). app-shell-check waits out a cold dev server's reload before setup and repeats only the setup once
  on "Execution context was destroyed". The look rules (then `docs/design-system.md`, now `DESIGN.md`) and `docs/stale-code-report.md` (a
  report; nothing deleted).
- **Polish 1: game feedback, fonts and readability** (24 Oct 2026; display and sound only, no stamps; from the game
  look audit): arcade banners and pops on every world but Retro and Space draw in Archivo 800
  (`ARCADE_FX_DISPLAY_FONT`; "Fredoka"/"Nunito" were never loaded; the layer asks `document.fonts` for it once). The shared
  arcade layer has a miss moment (`misses` on each spec in `arcadeFxGames.renderer.ts`, read from the counters the sound
  observers use): a 200 ms faint red edge pulse (`ARCADE_FX_MISS_*`, edge only) and, where a point is given, a small puff
  (a pixel crack on Retro screens, painted once on its own cached canvas and blitted, so a game's own frame gets no
  extra pixel rects: snake-renderer-check counts them on Meteor's death frame); every active arcade game declares one; Gemstone's sliding gems are drawn inside the
  layer so the puff shows over them. Puzzles: Bang On's "Missed" plays `wrong`; Ascend's wrong tap gets the shared
  shake and red outline on the disc, a right tap a quiet `tick`; Interlock and Slider play `fx.onCorrect` for a word the
  player made (not words already on the board at mount). Readability (`polish-layout/readability.css`): puzzle HUD lines
  13 px / 600 on their 16 px line; Lookout letters 60 % of a cell (16–28 px); Bomb Defusal rules 14 px on 1.5;
  Cryptogrid keys 19 px, Clear/Next 16 px. arcade-fx-check proves the miss layer; `bun scripts/shots/miss-shots.ts
  --url=<origin>` draws the review frames (`screenshots/polish1-oct-2026/`).
- **Polish 2: the game frame** (24 Oct 2026; display only, no stamps; `DESIGN.md` "Game screens"): every
  game's live round (PhoneShell `play`) draws GameLayout's one 60 px header (`polish-layout/game-frame.css`,
  `GameFrame.tsx`) instead of the app's top bar and the old arcade row: the name and "{Category} · Practice / Round n
  of N / Daily" left, the 48 px timer ring centred (TimerBar), the score block (`FrameScore`: room total with place or
  opponent, daily total, practice "Best"), "?" and one sound button (MuteToggle `variant="frame"`) right; the arena
  starts directly under it (no 4 px gaps). Puzzles (`data-puzzle-play`) add the goal line (`GoalLine`, `frameGoal`;
  StageProgress games publish "Stage n of N" through `useGoalProgress`), the category gradient background, main's
  board layout exactly (never smaller; `BOARD_FILL` lifts the arena cap for Tally and Don't Break the Chain), the tray
  as its own layer hugging the board (`useBoardTray`, `boardBox` in `src/lib/boardBox.ts`) and a 52 px dock. The
  board-size check: `bun scripts/shots/frame-probe.ts --compare=scripts/fixtures/board-sizes-main.json` (every board at
  least main's size at 414×896 and 375×667, the tray within 24 px above and below).
  Toolkit for the category batches: `.gf-glass` and `gameToolkit.ts` (the unused well, glow, alert ring and
  ArcadeAtmosphere removed 7 Nov 2026). Tools: `bun scripts/shots/before-after.ts` (main beside the branch, `screenshots/before-after/`)
  and `bun scripts/shots/frame-probe.ts` (cut text, tray overflow, dock heights at 414×896 and 375×667).
- **Polish batch R: room and other screens** (25 Oct 2026; presentation only, no stamps;
  `docs/polish-batches/room-screens.md`, `src/polish-layout/room-screens.css`, the old design-system.md "Room and other
  screens"): every non-tab skinned screen (lobby, link join, round results, standings, podium and final, the
  answer reveal's chrome, daily and challenge screens, terms, settings, chat sheet, dialogs, first-time intro)
  takes the tab pages' look, gold only on the action that plays; one room footer row (`RoomFooter`: chat
  button and the main action; Disband / Leave in the header's "⋯" `RoomMenu`); intros draw the game frame's
  header (`bare` PhoneShell); ties shown with `tieDisplay.ts` (tie-display-check); one error layout
  (`ErrorState`) for the 404, room not found and challenge not found; `Wordmark.tsx` retired for
  `AppWordmark`. celebrations-off.json was re-recorded on the branch (switch set off).
- **Tab pages refresh** (26 Oct 2026; presentation and device storage only, no stamps; the old `docs/design-system.md`
  "Tab pages refresh", the design canvas's T-* boards): Play's first visit shows the first-time intro as a
  card (`IntroCard`, Play slot "intro", reserved by `PLAY_CARDS_BOOT` from the onboarding flag; its How it
  works opens the three panels; onboarding-check), the Next public game card says "Lobby opens in 1 h 25
  min" over a quiet "Opens 7:45 pm" until lobby time (`PUBLIC_CARD_H` 220), Today's dailies show Done with
  the score, Challenge a friend joins their panel, new icon tiles (`TabIcons.tsx`); Practice's chips are a
  4 × 2 grid, Recently played, category lists with a BEST column; Tournaments' results are titled from
  `publicGames.ts` with place discs, an empty state with the Discord button (`DISCORD_URL` in
  `betaConfig.ts`, hidden while empty); Profile's badge is the player's colour, and a new player sees Get
  started instead of zeros. Shots: `bun scripts/shots/tab-refresh-shots.ts` (`screenshots/tab-refresh-oct-2026/`).
- **Puzzle top-up** (26 Oct 2026, `docs/depth/topup-oct-2026.md`; puzzles only, no arcade game): 22 puzzles raised to 200
  whose near-perfect play sat under the bar retuned on new stamps (Flash and Bang On `tapRev` 6, `chainDepthRev` 2,
  `clashRev` 9, `scanRev` 3, `countRev` 4, `wordsmithRev` 4, `tileGridRev` 2, `wordSlideRev` 2, `wordHuntRev` 4,
  `strikeoutRev` 6, `swapwordRev` 5, `wheelRev` 3, `depthRev` 2 for Safe Cracker, Box Six, Colour Flood and Shikaku,
  stamp 2 for Tessellate, Pipeline, Lightbender, Turntable and Heave); the same boards and play, partial credit so trying
  play never scores 0. `pinPreTopup` (`src/lib/duel/depthTopup.ts`) deals the stamps before it for the batch checks;
  `bun scripts/depth-topup-bands.ts` measures every game on tuning and fresh seeds; depth-topup-check (~95 s, halves on
  shards a and b) proves legacy grades, deals and the bar. Lookout is left unchanged (its bonus word is found in under
  half of near-perfect runs).
- **Per-game round maximum** (25 Oct 2026, the 200-point foundation; `docs/scoring-200.md`; no game's scoring changed):
  `src/lib/duel/roundMax.ts` (`ROUND_MAX`, 150 for every game today; `SCORE_CEILING` 200; `roundMaxFor`) is what the
  perfect moment and `shared.perfect`, the signature beat's no-finish threshold, the arcade reveal chart's axis, the intro
  and "?" help texts (`{max}`), Perfectionist / So Close / Fastest Finger, the round result's bars and the onboarding read.
  An expansion raises its own line to 200 plus its stamped scoring. Practice bests moved to `duelz-practice-best:v3:` and room
  arcade bests (`arcadeBest.ts`) to `duelz-arcade-room-best:v2:` (fresh once; old records kept, never read). round-max-check (~1 s) proves it.
- **Skill bands with an elite level** (26 Oct 2026, measurement only; `docs/arcade-bands-elite.md`): the arcade
  skill-band tool has seven levels (`ALL_LEVELS`: weak, average, good, great, near, elite = a top-1 % human, perfect =
  no error, used only for each seed's ceiling), paired seeds (`--from=10000` for fresh ones) and the report
  `scripts/arcade-bands-elite.ts`. The bots' Oct 2026 competence fixes are gated on `BotCtx.fixes` (set only by the
  band tool; `--bots=v1` and every check play the old bots). Parked branches' copies are patches in
  `scripts/arcade-skill-bands/parked/`.
- **The x200 expansions under the arcade rule** (26 Oct 2026; `docs/expansions/x200-*.md`): Wavefront `wavRev 10`,
  Tilt `tiltRev 8`, Jaywalk `crossRev 9`, Rainbow Bridge `inkRev 10` and Orbit `orbitRev 12` score to 200 (the parked
  E1/E7/E8 work, finished; their parked stamps 9/7/8/9/11 were never dealt and have no code path). The rule: every run
  deals the same count of scoring items and feature chances (the seed picks only where and when), an oracle player plays
  every tuning (0–59) and fresh (10000–10199) seed to 200 through the server replay (each game's own check), features
  pay on a rising scale (full value only at elite play) and nothing spawns from how a player plays
  (arcade-room-identity-check replays idle, random, weak and elite logs over `scripts/room-identity/<type>.ts`). Tilt
  deals from an oracle-proved bank (`tiltBank.server.ts`). Checks: wavefront-expand-check, tilt-expand-check,
  cross-x200-check, ink-x200-check, orbit-expand-check. **The five intro demos need re-recording** on the new stamps.
- **Expansion E9: Rally, Fission and Flightpath to 200** (26 Oct 2026, `docs/expansions/e9.md`; Rally `rallyRev 10`,
  Fission `burstRev 8`, Flightpath `bullRev 8`; supersedes #154's Rally, #155's Fission and the parked Flightpath branch).
  The arcade rule agreed with Joe: every feature appears at seeded moments and places from the room seed, fixed at init and
  the same for every player, never from how a run has gone; every run holds enough chances for 200; features pay a modest
  fixed amount on top of the base. Rally: a 420 × 784 court, today's two pink pads (each move to its half's next spot on a
  seeded list), spin shots (aim only, no points), six gold bonus targets (`RALLY_V10_*`: seeded tick and place in the upper
  half, 4 s, any ball, +6; HUD "TARGET n/6"), blue returns 1 unit each. Fission: the higher arena, power-ups (DOUBLE, FREEZE)
  falling on a seeded schedule (atoms drop nothing), six golden atoms at seeded moments and spots (4 s), the fast-wave bonus
  and the clean-wave bonus (a shot is one tap, a double beam's two beams one shot; a beam that hits nothing breaks the wave;
  HUD "CLEAN hit/fired"); lives never take more than three quarters of the atoms hit. Flightpath: the parked rev-7 range
  (boards at five distances, the bull streak) plus a dead-centre ring at a quarter of the bull's radius (`BULLSEYE_V8_DEAD_*`).
  Tuning: `bun scripts/expansion-e9-bands.ts` (paired old/new on room seeds 0–59 and 10000–10199, weak to flawless, per-feature
  payouts, `--off`, `--random`) and `scripts/expansion-e9-ceiling.ts` (perfect-play ceilings with the oracles in
  `expansion-e9-oracles.ts`), with the skill-band tool's fixed bots (`fixes`) and its weak, elite and flawless
  levels. expansion-e9-check (~5 s) proves old stamps replay as on main
  (`scripts/fixtures/expansion-e9-legacy.json.gz`, `bun scripts/expansion-e9-legacy.ts <main checkout>`), identical
  features for every player whatever they do, the rules, and Flightpath's ceiling on all 260 seeds; review frames
  `bun scripts/shots/e9-shots.ts` (`screenshots/expansion-e9-oct-2026/`). The three intro demos stay stopped until recorded on
  the new stamps.
- **The ten 200-point arcade games re-measured** (26 Oct 2026, `docs/arcade-200-remeasure.md`): on Joe's simplified bar
  (brilliant > great > good, no played run at 0, an ordinary player's score steady; no number targets, 200 need not be
  reachable on every seed) nine pass unchanged; Coral Pop deals `bubbleRev 9` (bubbleRev 8's play exactly; base units
  the larger of the reef's net shrink and a quarter of the bubbles burst or dropped, `BUB_V9_CREDIT_PER`), so a reef
  grown past its start no longer scores 0; every level's median unchanged.
- **Joe's phone notes** (27 Oct 2026, `docs/phone-notes-oct-2026.md`; scoring formulas unchanged): Swapword
  `swapwordRev 6` (4 more swaps), Counterweight `balanceRev 3` and Brimful `measureRev 3` (1.5× the hangs and pours),
  Topsy-Turvy `gravityRev 4` (2× the tilts; a ball home blocks), Bonk `whackRev 4` (the diamond up 450 ms), Labyrinth
  `mazeRev 2` (stars anywhere reachable), Matchmaker `pairRev 2` (the gold pair pays in the first 30 s; the answer
  carries the gold match's time, `@ms`), Jumbled shown as **Gradient** (`tiles`, `tilesRev 4`: swaps, tiles lock once
  home, a colour scheme per round from `gradientPalette.ts`); Trail is a Logic game; look only: Strikeout's solved
  words above the tiles, Flash's light-orange trap, a softer Chain glow, Mixed Signals' words shrunk to fit their lane,
  slimmer Hanoi discs. New stamps come from `dealtNotesRev` (`phoneNotes.ts`); checks written for older stamps pin
  them with `pinPrePhoneNotes(true)`. phone-notes-check (~4 s) proves it. The Topsy-Turvy, Gradient and Bonk intro
  demos stay stopped until re-recorded on the new stamps.
- **Phone notes, eight arcade games** (27 Oct 2026, `docs/phone-notes-oct-2026/`; Joe's iPhone 11 tests): Breaker
  `brkRev 10` (gold bricks break after any 4 hits, a second double-ball brick in rows 8–11, a refitted curve; power-up
  bricks show their effect, no "+10" pops on any revision), Rally `rallyRev 11` (spin curves the ball for about 2/3 s,
  gold targets 5 s; the ball warms white → orange → red), Tempo `beatRev 10` (wider windows, a lighter chart, easiest
  from the fifth lane; `music_beat` preloaded during the intro and looped from its main groove, seconds 8–56, from
  tick 0 and louder, `prepareBeatTrack`), Meteor `snakeRev 10` (gold stars 5 s, a third wormhole pair, a second
  vertical lane, five seeded 2×2 rocks, a played run never 0; the comet art on every revision), High Rise
  `skylineRev 8` (rev 7's play on a gentler curve; the crane bell on a perfect drop, the gust every 10 floors), Coral
  Pop `bubbleRev 10` (the mine clears two rings; creatures drawn at 82 %), Slice `sliceRev 10` (onion and golden fruit
  1.2× bigger; the onion #CFEDE6), Swish `binRev 8` (the +9 far bucket's mouth 60 %, a close miss 1 unit; a clearer
  ball and a waving wind flag with the strength). Each new stamp draws its predecessor's seeded stream first, so older
  stamps replay as before (each game's own check); the eight intro demos stay stopped until re-recorded.
- **Joe's phone notes on six arcade games** (27 Oct 2026, `docs/arcade-phone-notes-oct-2026.md`): Roofbound `flipRev 9` and
  Tilt `tiltRev 9` keep flipRev 8's and tiltRev 8's play exactly on lifted curves (`FLIP_V9_*`, `TILT_V9_*`; states add
  `lift: 1`, outside the checksum; every run scores at least its rev-8 score; `playRevOf` maps 9 → 8 for older checks;
  their intro demos play only when recorded on 9). Display only: Hover's city gone for deep space with more stars, its
  gold stars drawn 1.2× (8.4 px on a 7 px pickup); Jaywalk a dark evening palette (darker road, dusk wash, lamp pools on
  the verges); Orbit black space (no nebula), no rings round moons (a soft halo to the assist's reach), no field guide
  line or belt track line, the planets' orbit paths kept, its 450 × 782 view drawn 862 tall (`orbitDrawHFor`: 80 rows above the
  camera's frame; the world reaches the bottom) with SET CHECKPOINT in `ORBIT_XP_ZONE`, a reserved top-right corner of those
  rows clipped out of everything in play (`clipOutZone`; `ArcadeCanvasStage` `overlay` can take `send`; earlier revisions keep
  the row; play-control-clearance-check and room-practice-parity-check prove the corner, `scripts/orbit-zone-lib.ts`);
  Roofbound's far city replaced by the cave's depths (stalactites, cold crystals, mist, pale spores); Tilt's camera fixed
  on the disc's centre, scaled to fit the width (`tiltFixedZoom`), and fainter ice; Ball Tracker's reveal, leaderboard
  and final moment count btRev 7's 36 marbles, and the readout under the board counts the seconds to the next
  switch-up ("20 to switch up"). arcade-phone-notes-check (~1 min).
- **Grappler's assault course** (27 Oct 2026, `swingRev 14`, `docs/grappler-assault-oct-2026.md`): a new course on its
  own rules (gated on the state's `assault`; every earlier revision plays and scores as before): 36 sections
  (`SWING_V14_SECTIONS`), each a start ledge, one or two hooks and a landing ledge, two of them squeezes (roof and floor
  close to a gap, a hook before it and one behind); only the section's hooks can be grabbed and nothing past the
  landing ledge is drawn; a miss (lava, squeeze rock) or the dragon's catch restarts the section from its start ledge
  (the clock runs on, the attempt's pickups go back); the dragon 40 % slower; 4 gates on the flight line, 4 gems on
  harder lines, 4 stars on a reeled-in swing; a par per section, "SECTION x / y" in the HUD. Built and proved from any
  seed in the sim (no bank; `generateSwing` deals any seed, `pinSwingPreAssault` deals swingRev 13's bank course for
  the checks written for it). Score: sections on `SWING_V14_BAND_CURVE` (120) + 10 for the course + up to 34 for pars
  + 3 a gate, gem or star. Bots: `scripts/arcade-skill-bands/bots/swingAssault.ts`. swing-assault-check (~1 min;
  `scripts/fixtures/swing-assault-legacy.json` recorded on main, `swing-assault-runs.json`, `--record`); shots
  `bun scripts/shots/swing-assault-shots.ts`. **The intro demo needs recording on swingRev 14.**
- **Grappler's swinging course** (29 Oct 2026, `swingRev 15`, `docs/arcade-standard/swing.md`; Joe: rev 14 was all
  ledges and hooks): mostly the old swinging game again (about 80 % of the course's length), hook to hook with fewer,
  wider-spaced hooks (each grab a choice), with four short ledge runs of rev 14's sections (3, 2, 2 and 3; two
  squeezes) mixed in; gated on the state's `rework` (rev-15 states also carry `assault`, so rev 14's sections,
  restarts, banked pickups, effects and reveal counts carry on; every earlier revision plays and scores as before).
  27 blocks (`SWING_V15_BLOCKS`): swinging stretches of 3–5 hooks (grab the stretch's hooks or the next stretch's
  first, which clears it) and the ledge runs; a miss puts the hero back hanging from the last hook of the stretch held
  (a ledge section: its start ledge; pickups bank at each new hook); the dragon only over the last quarter (`chaseFrom`); 5 gates on the natural line between hooks (3.5 px
  a tick), 5 gems on harder lines, 5 stars on a reeled-in swing, a par per stretch. Built and proved from any seed in
  the sim (`initV15`; `swingReworkPlan(seed)` is the course's witness: its planned route and each pickup's line).
  Score: 140 × the share of the course (straight line, `SWING_V15_BAND_CURVE` on per mille) + 30 for pars + 2 a gate,
  gem or star (30) = 200; nothing for clearing; any input scores 1 or more. Bots:
  `scripts/arcade-skill-bands/bots/swingRework.ts` (look-ahead through `swingBotKit`, perception only).
  swing-rework-check (~3 min; `scripts/fixtures/swing-rework-legacy.json` recorded on main, `swing-rework-runs.json`,
  `--record`); `pinSwingPreRework` deals swingRev 14 for the checks written for it; shots
  `bun scripts/shots/swing-rework-shots.ts`. A build takes ~60–130 ms here, 260–550 ms at a 4× CPU throttle in Chromium,
  so RoundIntro builds the course while the intro is up (`prepareSwingCourse`; rooms and practice) and the round's own
  init is a cache hit (an async round's seed only arrives at its start, so it builds then).
  `bun scripts/swing-rework-bands.ts` measures the bands on any courses. **The intro demo needs recording on swingRev 15.**
- **Practice reveal, fitting reveals, Scrumper retired** (27 Oct 2026, from Joe's phone tests; display and room
  draw only, no stamps, no scoring or grading changed): practice has no separate points page after the answer
  reveal; the reveal (puzzles and arcade) stays up with small Back (the Practice list) and Play again (a new round of
  the same game) under it (`AnswerReveal` `onPlayAgain` / `onBack`, `data-practice-reveal-actions`; no countdown
  in practice). Rooms keep their timed reveal, round results and standings exactly. Every answer reveal fits its
  screen (`useRevealFit` in `AnswerReveal.tsx`): when the board and lines are taller than the space, the boards
  (outermost canvases, svgs and grids) are drawn smaller by a transform with a matching negative margin, down to
  half size, before the whole reveal shrinks (its lines never under 13 px); the reveal tray no longer runs past the
  content's end (its 10 px padding made fill-height reveals, the Logic ones, scroll and fade). Ballpark's line and
  Roundabout's crossword cells got the dark-glass pass (`batch-w-numline.css`, `batch-w-letterwheel.css`, live round
  only). Scrumper is retired (see the counts at the top).
- **The puzzle scoring standard** (27 Oct 2026, `docs/scoring-standard.md`; one PR per category): one shape for 45
  puzzles (Nucleus, Forage, Flash, Bang On, Bonk and Pull! stay outside): a finish is 150 + speed + bonus (max 200; speed
  full by the game's "full by" time, then even to 0 at the buzzer; par bonuses full at par, 0 at twice par; clean
  bonuses less a fixed amount a mistake), unfinished credit at most 130 with "how early" extras. Each game's own live
  stamp moves up by one (`STANDARD_STAMPS` in `src/lib/duel/standard/stamps.ts`, dealt by `dealStandard` in
  `generatePuzzle`; checks written for older stamps pin them with `pinPreStandard(true)`); `gradeAnswer` sends a standard
  puzzle to `standard/grade.server.ts` (each category's module: `word`, `number`, `attention`, `pattern`, `logic`
  `.server.ts`) before the depth path, which still scores every older puzzle. The shape's arithmetic is
  `standard/shape.ts`. Part times: on a timed standard stamp the stage wrapper (`FeedbackStage`) appends a draft
  timeline (`standard/timeline.ts`: every draft with its round-clock time, kept on the device as `duelz.timeline.v1:`);
  `gradeAnswer` splits it off, grades and stores the plain answer, and the grader rebuilds the drafts for the early
  extras and the history-based clean bonuses (none without a valid timeline). standard-legacy-check regrades 5,400
  cases recorded on main 158fd83 (`scripts/standard-legacy-record.ts`); standard-shape-check, standard-timeline-check
  and one `standard-<group>-check` per group prove the rest; `bun scripts/standard-bands.ts [types]` is the sanity
  report (kit players nothing → near-perfect). The graders are imported by name (`STANDARD_GAMES` in `standard/games.server.ts`): until 29 Oct 2026 they were
  registered by bare side-effect imports, which the production build drops (`"sideEffects": false`), so the live app
  graded every standard puzzle on the older path. **Never register anything by a bare `import "./x"`.**
  standard-live-check (~3 min, `play9`) builds the app for production and plays practice rounds in Chromium and room
  rounds on the built bundle, failing unless the server stores the standard's 150 base, and grades every stored arcade
  run through the built bundle; no-side-effect-imports-check (~1 s) fails on any bare side-effect import under `src/`.
- **Joe's phone-test notes** (27 Oct 2026, `docs/phone-notes-oct-2026/`): Fission `burstRev 9` (power-ups carried by
  seeded atoms and dropped as they split, never from the top; the golden atom bounces; BURST back as the third carried
  power-up; a wave-clear time bonus, up to 5 a wave, in place of the clean-wave and fast-wave bonuses; fission-carry-check),
  Wavefront `wavRev 11` (Spread and Shield carried by two seeded ships a wave, the saucer drops the purple laser, no
  hit-streak multiplier, the mothership only after wave 5 is destroyed, a lifted curve; ships silver, grey and black
  chrome on every revision; wavefront-phone-check), Rainbow Bridge `inkRev 11` (no wind zones, 2 silver coins a level,
  pickups further from the easy line and each other, the bonus curve rescaled; ink-v11-check), Gemstone `matchupRev 10`
  (90 s, ice laid once at the start and never refreshed, swaps into and out of ice when they make a line of three, the
  curve refitted; the gem counter gone and the treasure shiny bronze on every revision; gemstone-rev10-check), Pinball
  `pinRev 5` (pinRev 4 for 90 s on a stretched curve; on pinRev 4 and 5 the original vivid pinks, greens and cyans on a
  rich purple table, smoked square-mouthed ramp tubes and a LOCK label; pinball-90-check) and Flightpath (display only, no stamp:
  a landed dart stays on its own board for 700 ms before the next board shows, so it is drawn in the ring it scored;
  rings 1–2 light pinks and 8–9 light golds, a black dart, a waving wind flag with the strength; flightpath-hit-check).
  Gemstone and Pinball follow Tempo's precedent: the definition's clock is 93 s, older 60 s rounds end at 60 s. The
  Fission, Wavefront, Rainbow Bridge and Gemstone intro demos stay stopped until recorded on the new stamps. Review
  shots: `bun scripts/shots/phone-notes-page.ts --url=<origin> --tag=before|after` (`screenshots/phone-notes-oct-2026/`).
- **Hero moments and tile icons** (27 Oct 2026; display, sound and device only, no stamps): the answer reveal's hero
  by this player's own stored score (`heroMomentFor` in `src/lib/fx/celebrations.ts`; lines `HERO_DANCE_SCORE` 190 and
  `HERO_GRAND_SCORE` 200 in `betaConfig.ts`): 150–189 the run as before; 190–199 `heroDance` (on from the left, dances
  `heroDancePose` near the left edge, off, 1.5 s); 200 `heroGrand` (a run, a leap back in the victory pose, a dance, off
  to the right, 3 s; its six gold fireworks dropped on 1 Dec 2026, Joe). A tap anywhere skips it (`skipCelebration`; a passive capture listener, so the
  tap still lands); reduced motion draws the hero still with a short glow (`HERO_STILL_MS`). Cues
  `shared.celebrate.heroDance` / `heroGrand` / `firework` reuse existing files. Every game's tile (`GameIcon`) is a
  small scene drawn with the game's own art: a few of its real pieces in a hand-made state (renderer painters for the
  arcade and engine games, the puzzle's own board components and CSS), defined in `scripts/shots/tile-scenes/<category>.tsx`
  (rules in `scene.tsx`: 104 px square on black, few bold pieces, no HUD, timers, buttons or UI words) and exported by
  `bun scripts/shots/tile-scenes.ts [types…] [--preview=<dir>]` as 208 px WebPs (`public/tiles/<type>.webp`, ~2–13 KB,
  the same bytes every build) plus `src/components/app/gameIcons/tileScenes.data.ts` (content hash on each URL); scenes
  import game art through plain `export`s added for them, nothing else changed in a game. The tile is black with a
  border in the exact `--category-*` colour (theme.css); the share card draws the same image. A game without a scene
  falls back to its line drawing (`conceptIcons.tsx`, today none). tile-scenes-check (~1 s) proves every active game has
  an image, hashes, sizes and the fallback. `arcadeIcons.renderer.ts` stays only for `scripts/shots/sharp-icons-shots.ts`.
  Contact sheet: `bun scripts/shots/tile-icons-sheet.ts` (`screenshots/tile-icons-oct-2026/`). celebrations-off.json was
  re-recorded (only the icon markup changed). **Re-run tile-scenes.ts after changing a game's look.**
- **Joe's iPhone 11 notes, eight arcade games** (28 Oct 2026, `docs/arcade-notes-oct28.md`; look and sound only, no
  stamps): Hover's gap stars alone drawn 1.2× (chain stars at their pickup size); no combo text above Breaker's
  paddle; Tempo's note an 8-bit pulse (`beat.note8bit.mp3`) up a major pentatonic scale by lane and its track louder
  (`BEAT_TRACK_BOOST`); Meteor's comet from Joe's mockup (white-gold head, round fading segments, no eyes; the tail's
  colours change every 5 stars, `COMET_TAILS`); a few Wavefront ships in maroon, navy or dark red (`wavHullTint`);
  Orbit planets' glow full, slight or none (`orbitGlowStrength`); Swish's ball a white baseball with no glow;
  Gemstone's bed `music_matchup2.mp3`. Both sounds come from `bun scripts/chiptune-sounds.ts`
  (`docs/sound-cues/batch5-chiptune.md`). Shots: `bun scripts/shots/arcade-notes-oct28-shots.ts`.
- **Arcade scoring standard, batch A** (29 Oct 2026, `docs/arcade-standard/`): Slice `sliceRev 11`, Breaker
  `brkRev 11`, Tilt `tiltRev 10`, Fission `burstRev 10`, Gemstone `matchupRev 11`, Meteor `snakeRev 11` and Hover
  `hoverRev 10` score in fixed parts that sum to exactly 200: a core on a straight line (no curve, knots or rising scale)
  plus fixed-amount features; speed only on a completed run; any played run scores at least 1. Gameplay changes on the
  new stamps only: Tilt a 4th maze (a smaller, tighter disc, the blue marble alone, carved from the seed in the sim),
  Fission's golden atom takes a life and the run is five fixed waves (87 atoms), Gemstone 4 treasures that swap with a
  gem making a line of three, four goal levels and exactly 10 ice cells, Meteor's combo window 3 s and warp window 2 s
  (core full at 27 stars, the near-flawless median). Slice, Breaker, Meteor and Hover keep the previous stamp's play
  (`LIFT_REVS` in `scripts/scoring-targets-revs.ts`). Each game has `scripts/arcade-standard/<type>.ts` (stamp, parts
  with maximums, a perfect run through the real scoring path) and its own `<game>-standard-check` (older stamps replay
  as on main 73f6bb7, the parts' rules); arcade-standard-check proves every game's parts sum to 200 and a perfect run
  scores 200 with every part at its maximum. The seven intro demos stay stopped until recorded on the new stamps.
- **Arcade scoring standard, batch B** (29 Oct 2026, `docs/arcade-standard/`):
  High Rise `skylineRev` 9, Swish `binRev` 9, Flightpath `bullRev` 9, Pinball `pinRev` 6, Rally `rallyRev` 12 (the spin
  reversed: a left swipe leaves left and curves back right), Coral Pop `bubbleRev` 11 (the mine pops the 4 nearest
  bubbles) and Tempo `beatRev` 11 score on one shape (`src/lib/arcade/arcadeStandard.ts`): a core measure on a straight
  line (`stdLine`, full at the near-perfect skill-band median where there is no fixed maximum) plus fixed features,
  maximums summing to exactly 200, no input 0, anyone who plays at least 1. Each sim exports `<GAME>_STD_SPEC` and
  `<game>StdParts`, listed in `src/lib/arcade/standard/index.ts`; the reveal draws one line per part, the help is
  `liveStdHelp` (LIVE_BANDS `std`), and `arcade-standard-check` proves every game's 200 (`scripts/arcade-standard/<type>.ts`);
  each game's `<game>-standard-check` replays the older stamp's runs unchanged. Flightpath's core is full at 112 (Joe's
  130 is above every seed's ceiling) and Tempo's 1,000 is per mille: decisions for Joe in the doc. The seven intro demos
  stay stopped until recorded on the new stamps.
- **Joe's puzzle notes** (28 Oct 2026, `docs/puzzle-notes-oct-2026.md`; scoring formulas unchanged): Slider
  `wordSlideRev 4` (with four rows locked as words, tap two tiles of the last row to swap them; a move; the server
  applies a swap only while every locked row is a dictionary word, `replayWordSlideFor`), Tally `countRev 6` (tray 2
  asks, seeded, a colour and a shape, a shape alone or a colour alone; `ask` on the stage); look only: Strikeout's solved
  words centred between the top bar and the tiles (the tiles keep their place), Integer Pyramid's stones turning gold
  bottom row first on every completed pyramid, Flash's summary without the flash count. Stamps one above the standard's
  (`dealPuzzleNotes` in `puzzleNotes.ts`, after `dealStandard`); checks written for the standard's pin them with
  `pinPrePuzzleNotes(true)`. puzzle-notes-check (~5 s); shots `bun scripts/shots/puzzle-notes-shots.ts`.
- **Arcade scoring standard, batch C** (29 Oct 2026, `docs/arcade-standard/`): Jaywalk `crossRev 10`, Wavefront `wavRev 12`, Roofbound `flipRev 10`, Rainbow Bridge `inkRev 12`,
  Orbit `orbitRev 13` and Ball Tracker `btRev 8` score on one shape (`src/lib/arcade/arcadeStandard.ts`): the core on a
  straight line (`stdLine`, full at a fixed figure or the Near-perfect median), each feature a fixed share of its own
  maximum, speed only on a completed run (`stdSpeed`), the parts' maximums summing to exactly 200, any played run at least 1
  (`stdTotal`, `stdFinal`), no rising scales. Each game exports `<GAME>_STD` and a straight `*_V<n>_BAND_CURVE` (LIVE_BANDS). Play is
  unchanged on all but Jaywalk (states add `std: 1`; `LIFT_REVS` / `STD_REVS` in `scripts/scoring-targets-revs.ts` map each
  to the revision whose play it keeps); Jaywalk's crossings get busier (the first at half crossRev 9's traffic, full by the
  fourth, up to 15/12 later, each crossing still proved passable; `scripts/cross-std-density.ts`). Orbit's orbitRev 12
  display and bank rules apply to 13 through `orbitXpRev`. Ball Tracker btRev 8 deals 299 of the 300 bank courses (`BT_V8_DEAL` in `ballTrackDealV8.server.ts`, course 56 left out), every one proved to reach 200 by the boosted oracle through the server replay (balltrack-deal-check, all at full depth, 24 at quick, in halves on shards a and b). arcade-standard-check (one entry per game in
  `scripts/arcade-standard/`) proves 200 in parts, perfect runs at 200 through the server replay, a played run ≥ 1 and the
  help's wording. **The Jaywalk, Wavefront, Roofbound and Orbit intro demos stay stopped until recorded on the new stamps**
  (Ball Tracker's and Rainbow Bridge's older demos still play: their HUDs show no score).
- **The arcade scoring standard** (29 Oct 2026, `docs/arcade-standard/README.md`, one page per game in that folder): core on
  a straight line, features fixed amounts, parts summing to exactly 200, at least 1 for any played run, each game on a new
  stamp one above its live one. ONE helper, `src/lib/arcade/arcadeStandard.ts` (`STD_MAX`, `StdSpec`, `stdLine`, `stdEach`,
  `stdSpeed`, `stdFinal`, parts lists and breakdowns); ONE check, `arcade-standard-check`, with an entry per game in
  `scripts/arcade-standard/<type>.ts` (shape in `entry.ts`) and `STANDARD_ROSTER` listing the 21 games of batches A–C,
  Grappler's swingRev 15 and the two Cards & Board games (a game dealt on its standard stamp must have an entry). Don't add a second helper, check or docs
  location for a new game: add its entry, its page and its roster line.
- **Practice switch, arcade groups and tile backgrounds** (30 Oct 2026; presentation and device storage only, no
  stamps): the Practice tab has a Puzzles | Arcade switch under its title ("Puzzles 51" | "Arcade 21", counts from
  the registry through `practiceSideCounts`, `src/lib/duel/practiceSide.ts`; the side shown gold, remembered as
  `duelz-practice-side:v1`); search ("Search puzzles" / "Search arcade games"), Recently played, sections and Retired
  show only that side's games. Puzzles: the six categories (no Arcade chip). Arcade: chips three across (All games,
  Retro, Sports / Cards & Board over two, Action) and one section per group. Groups by registry id in
  `src/lib/duel/arcadeGroups.ts` (Retro #36E2F5 with a soft glow, Sports #4CC24A, Cards & Board #FF5C93, Action the
  arcade colour; tokens `--group-*`; the 11 new Sports and Cards & Board ids are listed and skipped until registered):
  browsing and arcade tile borders (`GameIcon` `data-group`, the share card) only; rooms, the room category picker,
  arcade rounds, the daily arcade and scoring keep Arcade as one category. **A new arcade game needs a line in
  arcadeGroups.ts** (practice-switch-check fails on an active arcade game in no group). Every tile's inside now
  echoes its game's screen (`scripts/shots/tile-scenes/backgrounds.ts`, painted under the scene into the same WebP;
  style rules in the old `docs/design-system.md` "Tile backgrounds" (now DESIGN.md); tile-scenes-check fails on a scene with no background).
  practice-switch-check (~1 min, headless Chromium); shots `bun scripts/shots/practice-switch-shots.ts` and
  `bun scripts/shots/tile-icons-sheet.ts` (`screenshots/practice-arcade-oct-2026/`).
- **Cards & Board: Minesweeper (shown as Minefield since 31 Oct 2026) and Mahjong Solitaire** (30 Oct 2026; `docs/arcade-standard/minesweeper.md`, `mahjong.md`):
  two arcade games born on the arcade scoring standard (`minesRev` 1, `mahjongRev` 1), dealt in rooms from the start
  (the Cards & Board group in `arcadeGroups.ts`; their tiles take the group's `--group-cards` border). Each deals its whole board in the sim from the room seed and the deal is its own
  proof: Minesweeper (`src/lib/arcade/minesweeper.ts`, 10 × 16, 25 mines, 90 s) places the mines try after try until the
  logic solver (`minesSolve`, no guessing) clears the board from a 20–60-square opening revealed for you; Mahjong
  (`mahjong.ts`, 72 tiles in four layers, 120 s) builds the stack backwards, and Shuffle (−5) re-deals the faces left by
  the same build (packed onto the lowest places when the places left can't clear). Scores: core 150 on a straight line
  (safe squares beyond the opening / pairs), No mines hit / No shuffles 20 on the same line, Speed 30 on a clear (full by
  50 s / 65 s, the near-perfect medians); −5 a mine hit / a Shuffle. Art in `minesweeper.renderer.ts` and
  `mahjong.renderer.ts` (faces and characters drawn in code), world "cards" in the shared success layer; the stages are
  ArcadeCanvasStage with a Reveal / Flag switch (long press flags) and a Shuffle button. Oracles
  `scripts/cards-board-oracles.ts`, bots `scripts/arcade-skill-bands/bots/{minesweeper,mahjong}.ts`, measurements
  `bun scripts/cards-board-bands.ts`. cards-board-check (~2 s) proves the deals, every tuning and fresh seed's oracle at
  200 through the server replay, the rules and a deal digest; the band-era checks skip them (`born: true` in LIVE_BANDS, read through
  `liveBornOnStandard`). Intro stills only (no demos recorded).
- **The Sports group** (30 Oct 2026; `docs/arcade-standard/homerun.md`, `freekick.md`, `racing.md`): three new arcade
  games born on the arcade scoring standard at stamp 1, each dealt from a proved deal (`<game>Deal.server.ts`: 300 seeds
  the game's oracle, `scripts/<game>-oracle.ts`, took to exactly 200 through the server replay; `scripts/<game>-deal.ts
  [--check]` rebuilds it; `sports.server.ts` deals them). **Home Run Derby** (`homerun`, `homerunRev` 1, 60 s): ten
  seeded pitches seen from the hitter's eye in a night ballpark; a swipe swings from the tick the finger starts moving
  (12 px), its start height the contact point and its angle the direction; distance 130 (full at 450 ft a pitch), home
  runs 50, signs beyond the fence 20. **Free Kick** (`freekick`, `freekickRev` 1, 75 s): ten seeded kicks (spot, wall,
  keeper, wind); a stroke drawn through the ball aims, curls and powers the shot; goals 130 (10 + up to 3 placement),
  targets 40, curled round the wall 20, five in a row 10. **Racing** (`racing`, `racingRev` 1, 90 s): two laps of a seeded
  circuit from a chase camera at sunset, a one-thumb joystick; distance 140, clean sectors 30 (4 a lap), finish 10, speed
  20 (par 80.8 s); other players in a room show as ghost cars (`raceGhosts.ts`: the room's broadcast channel, display
  only, no collisions or points). The Sports group in `src/lib/duel/arcadeGroups.ts` (tiles take `--group-sports`);
  born on the standard through `born: true` in LIVE_BANDS; the count checks read the registries. Checks: homerun-check, freekick-check,
  racing-check (each `CHECKS_FULL=1` proves all 300 deal seeds), arcade-standard-check's three entries; bands
  `bun scripts/<game>-bands.ts`. No intro demos yet (the intros show their stills). Shared effects
  `sportsFx.renderer.ts`.
- **Cards & Board: FreeCell, TriPeaks, Poker Squares** (30 Oct 2026; `freecell`, `tripeaks`, `pokersquares`; Arcade
  category, born on the arcade scoring standard at `freecellRev` / `tripeaksRev` / `pokerSquaresRev` 1;
  `docs/arcade-standard/freecell.md`, `tripeaks.md`, `pokersquares.md`). Sims in `src/lib/arcade/cards/` (`cards.ts` the
  shared card model; one sim each; integer moves on the engine's 60-tick clock, nothing random after the deal), art in
  `cards.renderer.ts` (the shared deck, backs and blue felt, cached per size) and one `<game>.renderer.ts` each (layout,
  hit tests, HUD chips, the success layer in the new `cards` arcade world), replay plumbing in `src/lib/duel/cards.ts`.
  FreeCell (120 s) and TriPeaks (60 s) deal a bank index: `freecellDeals.data.ts` (300 deals, each solved by
  `scripts/cards/freecellSolver.ts`, par its shortest line) and `tripeaksDeals.data.ts` (300 deals proved to clear with
  a run of ten), built by `scripts/freecell-bank.ts` / `tripeaks-bank.ts` (`--check` rebuilds byte for byte); the proved
  lines are `scripts/fixtures/*-solutions.json`, never shipped. Poker Squares (60 s) builds its target grid from any
  seed in the sim (a seeded hill climb; every line a pair or better, the total at least the core's full 68) and
  shuffles it into the dealing order; its core is full at 68 hand points, the near-perfect median. Speed
  "full by" times are the near-perfect bots' median finish (`bun scripts/cards-bands.ts`): FreeCell 66 s, TriPeaks 27 s.
  cards-check (~8 s) replays every bank deal's line (and 200 Poker Squares targets) to 200 through the server replay.
  Small cards draw a large index (rank and suit side by side across the top strip). Their pink Cards & Board border
  comes from the group map (`arcadeGroups.ts`, `--group-cards`); they share the `cards` arcade world with Minesweeper and
  Mahjong. LIVE_BANDS marks them `born` (no score-band history; the band-era checks pass them by through
  `liveBornOnStandard`), and the count checks read the registries.
- **The Sports group** (30 Oct 2026; `docs/arcade-standard/minigolf.md`, `pool.md`, `curling.md`): three new arcade
  games on the arcade standard from their first stamp, `golfRev` 1, `poolRev` 1 and `curlRev` 1, 120 s each. One kit,
  `src/lib/arcade/sportsKit.ts` (integer ball physics: segments, circles, equal-mass collisions, friction; the run's wire
  format; `replaySportsRun`, the one server replay). Each deals from a bank of seeds its oracle played to exactly 200
  through the server replay (`scripts/<game>-oracle.ts`, `scripts/<game>-bank.ts`, `src/lib/duel/<game>Bank.server.ts`,
  witnesses in `scripts/fixtures/<game>-witness.json`; `src/lib/duel/sports.server.ts` deals): Minigolf's five holes
  (a ramp lane, dogleg, S-bend, two-route island, switchback finale; pars 3–5 = best route + 1, stored in the puzzle), Speed Pool's layouts (cleared
  without a miss or a foul), Curling's sheets (every opponent stone out, eight stones on the button). Effects
  `sportsFx.renderer.ts`; checks minigolf-check, pool-check, curling-check and arcade-standard-check's entries. Their tiles take the Sports
  group's border (`arcadeGroups.ts`, `--group-sports`); LIVE_BANDS marks them `born`. Intro demos are stills until recorded.
- **Sports tuning: Crazy Golf, Cue Ball, Curl Champ** (31 Oct 2026; display names only for `minigolf`, `pool`,
  `curling`; each on a new stamp, the parts and their 200 unchanged, rev 1 dealing, replaying and scoring as before on
  its own bank). **Crazy Golf** `golfRev` 2 (`MINIGOLF_REV_CLASSIC` 1): 20 % more power (`MG_MAX_V_V2`), obstacles on
  every hole (`TEMPLATES_V2`, `mgRollTickV2`): an upright windmill whose sail feet sweep the doorway (64-tick cycle,
  phase seeded, on the round clock), tunnels (hole 4 two to different exits), sand, a dome hill, banked curves and a
  castle gate; ramps drawn as raised slopes on both revisions; witnesses carry waits (`Putt.w`) so the proof times
  the sails; a stroke limit of par + 3 a hole (`mgStrokeLimit`; golfRev 1 keeps six); bank `minigolfBankV2.server.ts` (60 of
  60, re-proved under par + 3), full by 53 s. **Cue Ball** `poolRev` 2 (`POOL_REV_V1` 1):
  the shot's `c` is power alone and `d` the spin dot anywhere in the safe circle (`poolSpinClamp`); the cue drawn behind
  the ball, turned by a drag anywhere (finer further out), a segmented green → red meter, a large spin ball, balls
  rolling into the pocket and dropping (`downAt`, display only); bank `poolBankV2.server.ts` (60 of 60), full by 58 s.
  **Curl Champ** `curlRev` 2: the throw's `d` is the start along the hog line (±100 cm), strokes carry a side
  (`b`: left bends left, right bends right, either carries); a 390 × 540 world (`CURL_VIEW_V2`) so 375-wide phones
  have no side bars; a larger Stone chip (every revision); bank `curlingBankV2.server.ts` (80 kept of 86 proved, 34 of
  120 dropped); no speed part. `ArcadeCanvasStage`'s `PointerPayload` takes an optional `d` (0 for every other game).
  Each game's check replays rev-1 runs recorded before the change; the self-replay list pins the old entries to rev 1
  and appends the rev-2 ones.
- **Small tuning batch** (31 Oct 2026): Minesweeper is shown as **Minefield** (`gameNames.ts`; id and stamps unchanged).
  Mahjong `mahjongRev 2` (`MAHJONG_REV_DEALT`; `docs/arcade-standard/mahjong.md`): rev 1's deal and score plus Undo
  (free, unlimited: the board before the last pair or Shuffle; a Shuffle undone still counts) and Reset (the original
  deal; Shuffles used still count), small buttons beside Shuffle and kind-10 presses `a` 1 / 2 in the move log; the clock
  runs on; rev 1 runs replay as before (cards-board-check, self-replay entry `mahjong/undo`). The game header's name
  (`FrameName` in `GameFrame.tsx`, play header and intro) is measured before the first paint and shrunk to fit its half
  of the header, 19px down to 13px, then two 15px lines, an ellipsis only past that; the capture tool's report records
  it (`frameName`), and `bun scripts/shots/header-sheet.ts --in=<capture dir>` draws the header contact sheet.
- **Cards tuning and Five Hands** (31 Oct 2026; `docs/arcade-standard/freecell.md`, `tripeaks.md`, `pokersquares.md`,
  `fivehands.md`): display names Free Cell, Summit and Full House (ids `freecell`, `tripeaks`, `pokersquares` unchanged;
  `gameNames.ts`). Free Cell `freecellRev 2`: Undo and Reset (input kinds 3 and 4, small buttons in the HUD row either
  side of HOME; undo unlimited, each undo or reset a move for par, the clock running; reset undoable) and a toast for a
  move refused for want of free cells ("Need a free cell to move 2 cards", `fcNoteText`); rev 1 replays on
  `freecellGameV1`. Full House `pokerSquaresRev 2`: the core full at 73 hand points, the elite median (rev 1: 68, near-
  perfect); the elite bot now plans ahead with rollouts. Summit is unchanged (60 s). **Five Hands** (`fivehands`,
  `fiveHandsRev 1`, 60 s; sim `src/lib/arcade/cards/fiveHands.ts`): five dealt cards, then 20 turns of your card (tap a
  row; rows fill evenly, filled rows greyed out) and a discard face up on the overlapping discard rows; the rows score
  as poker hands (`psHand`); hand points 160 (full at 23, the elite median) + made hands 40 (8 a row). Every deck is
  dealt with a witness arrangement reaching 200 (`fhBuildDeal`). cards-check proves rev 1 unchanged on 48 runs recorded on
  main (`scripts/fixtures/cards-rev1-legacy.json`, `scripts/cards-legacy-record.ts`), the rev-2 rules, and 460 Five
  Hands seeds at 200 through the server replay. Intro stills only.
- **Sports tuning: Home Run, Top Bins, Apex** (31 Oct 2026; `docs/arcade-standard/homerun.md`, `freekick.md`,
  `racing.md`, each with a rev-2 section): the display names are Home Run, Top Bins and Apex (ids unchanged). Each deals
  rev 2 from its own proved deal (`<game>DealV2.server.ts`, `bun scripts/<game>-deal.ts --rev=2`: 300 seeds the oracle
  took to exactly 200 through the server replay); the rev-1 deal files are unchanged and rev-1 runs replay as before
  (`scripts/fixtures/homerun-rev1-legacy.json`, `freekick-rev1-legacy.json`, `racing-v1-legacy.json.gz`, proved by each
  game's check). `<GAME>_REV_STD` stays 1; `<GAME>_REV_2` is the new stamp. Parts unchanged (200 each). **Home Run**
  `homerunRev 2`: finer aim (spray 9/16 of the swipe, fair to ±80°; the phone starts the swing after 18 px), the pitch
  type hidden until a radar board shows type and speed after the pitch, EARLY / PERFECT / LATE and a bat-vs-ball height
  marker after each swing; the camera behind the batter's shoulder with the whole batter and a full swing (display, all
  revisions). **Top Bins** `freekickRev 2`: no wind (the chip shows the distance), seeded spots 18–32 yd and up to 35°
  either side, the wall (3–5) and keeper set to each spot; the keeper's hands-down → raise → dive, no foam line, the
  crowd's goal reaction (display). **Apex** `racingRev 2`: F1 start lights (one a second from tick 30, out at tick 330,
  no movement before; the race clock, reveal time and speed part from lights out; run 5,730 ticks, `RACING_TIME_MS` 99 s,
  rev-1 runs still end at 90 s), a softer stick (±10 dead zone, expo, front wheels at most 8 a tick; 64 px thumb throw on
  the phone), the car's side and steered front wheel shown as it yaws (display, all revisions). All three fill the play
  screen at 414×896 and 375×667 (worlds and scenes carried to the box). Shots `screenshots/sports-tuning-oct-2026/`.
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
- **Sound batch 6** (31 Oct 2026, presentation only, no stamps; `docs/sound-cues/batch6-sports-cards.md`,
  `batch6-mapping.csv`): Joe's 86 ElevenLabs recordings for the Sports and Cards & Board games, trimmed (under 3 ms of
  lead, each effect within its budget plus 150 ms), looped (seamless joins, checked as `detectLoopPoints` loops them),
  levelled (effects -1 dBFS peaks, capped at the library's median loudness + 2 dB; beds -18 LUFS) and encoded (44.1 kHz,
  mono 96k; beds, crowd and engines stereo 128k) into `public/sounds/<slot>.mp3`, about 10 MB. The observers live in
  `gameSounds.ts` (cardSounds.ts re-exports): a moment that played a shared sound plays its own file in its place
  (arcade.md), new moments and loops stay silent without one (`effectCue` / `loopCue`; the eight that played a
  celebrations recording through `ownCue`); each game's bed is `music_<gameId>`. Racing's engine loop follows speed
  (`setCueLoopRate` in `src/lib/sound.ts`), its five start lights and lights out (racingRev 2) play `racing_light` and
  `racing_go` on T2's `racing.light` / `racing.go`; TriPeaks' run card rises a semitone a card. sound-batch6-check (~1 s)
  proves every slot's file, length budget, loop flag and format from the MP3 frames. The upload branch was
  `Joefed98-patch-1`; the originals are not in the repo.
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
- **Room settings** (31 Oct 2026; room setup and presentation only, no game's rules, scoring or stamps changed):
  under the lobby's room code a summary line for everyone ("9 rounds · Pattern, Logic, Retro, Sports · about 16 min",
  a preset's name when the picks are one) and, for the host, **Room settings**, a sheet (`RoomSettingsSheet`): presets
  Mixed (the default: Word, Speed, Attention, Pattern, Logic and the arcade groups), Puzzles only and Arcade only
  over ten colour chips (the six puzzle categories, then Retro, Sports, Cards & Board, Action from `arcadeGroups.ts`;
  at least one stays on; editing a chip deselects the preset), then rounds as 3 / 6 / 9 / 12 over a 3–12 slider, linked
  both ways (default 6), capped at the picks' room-eligible games ("Only 6 games in your picks…") with the room's
  estimated length live (`estimateRoomMinutes`). Rules in `src/lib/duel/roomSettings.ts`; the server's only writer is
  `changeRoomSettings` (`roomSettings.server.ts`, through `setRoomSettingsFn`: host only, lobby only, validated, written
  with the room still waiting). Stored in the existing `duels.selected_categories` jsonb (no migration): the picks, then
  a `rounds:N` token, which marks a settings room. Rooms without it keep `pickRoundOrder` exactly (6 rounds, 7 with all
  seven categories) until their host saves; the daily and challenges never read settings. Settings rooms deal through
  `dealRoomRounds` (`roomDeal.ts`) from the room seed: shares within 1, a seeded mixed order with no pick twice running,
  no game repeated within a pick before its games are used, the host's last three rooms avoided as before. A new room
  starts from the host's last settings (`rememberedSettings`; an older room's Arcade read as all four groups, the
  deleted memory option as nothing); Play again keeps them. `ROOM_SETTINGS_PLUS_ONLY` (`betaConfig.ts`, false) would
  keep them for Duelz Plus hosts. Intros take the game's colour (`data-intro-accent`: the category's for a puzzle,
  the group's for an arcade game) on the gradient, title (a fifth lighter, `--intro-title`), dot, labels, tray, ring
  and dots; Ready stays gold. room-settings-check (~10 s) proves presets, the cap, the sheet in happy-dom, server
  refusals, 29k seeded deals and older rooms' deals (`scripts/fixtures/room-settings-legacy.json`, recorded on main);
  theme-check draws the sheet and lobby and checks the intro colours at 414×896 app and 375×667; shots
  `bun scripts/shots/room-settings-shots.ts` (`screenshots/room-settings-oct-2026/`).
- **Rooms of 16 and the colour wheel** (31 Oct 2026, `docs/room-16-oct-2026.md`; presentation and room data only, no
  stamps): `MAX_PLAYERS` 16 (`roomCapacity`, `roomSeats.ts` `seatFor`: the 17th join is refused "That room is full (16
  players)."); migration `20261031150000_room_16_players.sql` (slots 1–16, colours 0–31, share counts 1–20) is **applied**
  (on a database without it the 11th join is refused as full (10) through `RoomSeatsError` and wheel colours past 9
  seat as no colour). Lobby players in two columns; round results and standings compact from 11 players with my row pinned
  (sticky, the list `overflow: clip`); the arcade chart the top 8 plus me from 11 players (`chartShown`); the podium the top three, "Your
  place" and my row (`See all`); the reveal's chart panel never shrinks below its chart (the 375×667 four-part-line
  overlap). Colours: `PLAYER_COLOURS` is a 32-swatch wheel (indices stored, never reorder; 0–9 the October ten), every
  pair ≥ 14 ΔE2000 (`PLAYER_COLOUR_MIN_DE`), drawn by `ColourWheel` in `RoomLobby.tsx` (Profile's default, the lobby's
  own chip for this room); a taken default gives the nearest free swatch (`nearestFreeColour`). Apex draws only the 3
  nearest ghosts (`nearestRacingGhosts`). room-16-check (~1.5 min, `play14`); `bun scripts/room-load-test.ts` (a tool:
  bots on an in-memory test copy, report in the doc); shots `bun scripts/shots/room16-shots.ts`.
- **The computer layout, chess.com style** (31 Oct 2026, `docs/desktop-layout.md`; presentation, input mapping and
  result recording only, no stamps, no game's world, rules, sim, scoring or grading changed): breakpoints in
  `src/lib/layoutMode.ts` (desktop: 1024 px wide and up with a mouse or trackpad; tablet: 700 px and up otherwise, pages
  in two columns, game screens exactly the phone's; phone: unchanged, every new slot renders null there, so its markup is
  byte-identical). PhoneShell marks `data-layout` and draws the 240 px rail (`AppRail`, replacing the tab bar and header;
  76 px on rooms and games), the 112 px banner slot on Play, Practice and Tournaments (`BannerSlot`, house promotions from
  `src/config/banners.ts`, never in rooms, rounds, reveals or standings), a tab page's 320 px right column (`aside`,
  `PageAside`) and a room's 380 px panel (`RoomPanel` through `RoomPanelSlot`: code, round progress by category, standings
  for 16 with playing / finished, chat between rounds). Practice on desktop: switch, search and chips in one row, games a
  3–5 card grid. **Every game declares a desktop mode** (`src/lib/duel/desktopModes.ts`, the registry's `desktop`; a new
  game needs a line): `wide` (puzzles, card and board games), `rotate` (Cue Ball only, Joe's call: the table and balls turned 90° clockwise in `ArcadeArenaSlot`'s rotor;
  pointers through `tapMapping.ts` `arenaPointer` / `arenaSize`; its HUD chips upright on the stage's `hud` strip, ball
  numbers and pop-ups counter-turned: **no text is ever drawn rotated**), `tall` (every other arcade game, upright: full height,
  scenery faded at the edges; Apex's world capped at 340×634 on desktop with its static backdrop, `maxWorldWidth`,
  for 60 fps, and its renderer skips near-grass bands the haze already paints, pixel-identical: racing-render-check). `DesktopControlsHint` shows the keys for 8 s. Every result records its input type
  (`src/lib/inputType.ts` → `input_type` on round_results, async_results, practice_plays, best effort; migration
  `20261031170000_result_input_type.sql` **applied**; it also redefines `restart_duel_room` so Play
  again's archive keeps `input_type`). Checks: desktop-layout-check (thirds,
  `play22`/`play23`), desktop-fairness-check (`play22`), `arcade-play-check --desktop` as arcade-play-desktop-check
  (halves, `play24`/`play25`); desktop-geometry-check proves the new columns. Shots `bun scripts/shots/desktop-layout-shots.ts`.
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
- **Joe's quick fixes** (1 Nov 2026; display, sound and room draw only, no stamps): Orbit's SET CHECKPOINT (orbitRev 12–13)
  sits over the scene, which is drawn behind and around it (no clip out of `ORBIT_XP_ZONE`; the rocket still never enters it,
  play-control-clearance-check); Tempo's hits play only their lane's note (`arcadeFeedback` `combo: false`, no generic combo
  sound each hit; the PERFECT visual stays); Pinball's J-O-U-L-Z (pinRev 4+) shows its usual banner in gold and flashes the
  world's border gold three times, 0.15 s on / 0.15 s off, with the sting `pinball.joulz` (the library's streak flourish;
  pinball-joulz-check); one app-wide home bed (`holdHomeBed` / `useHomeBed`) carries on unbroken across Play, Practice,
  Tournaments, Profile and settings, gives way to the lobby's own `lobby_loop` (follow-up, same day: the lobby crossfades
  it out over 400 ms and leaving the lobby crossfades back) and to a game's music, and resumes where it was (home-music-check,
  docs/sound-cues/music.md); the arcade answer reveal's breakdown is one line until tapped ("142 · core 110 + features
  32" on the standard, `revealSummary`; reveal-fold-check, room-16-check); Full House retired to practice.
- **Tuning: Cue Ball, Free Cell, Five Hands** (1 Nov 2026; each on a new stamp, older stamps replaying and scoring as
  before on `scripts/fixtures/tuning-nov1-legacy.json`, recorded on main by `scripts/tuning-nov1-legacy-record.ts`).
  **Cue Ball** `poolRev 3` (`docs/arcade-standard/pool.md`): poolRev 2's input and parts with a 25 % harder top speed
  (`POOL_MAX_V_V3`, `poolShotVelocity(…, rev)`), 1.75× the follow, draw and side (`POOL_V3_FOLLOW_MAX` 91,
  `POOL_V3_SIDE_MAX` 77, `PoolSpin.strong`) and one more foul, a shot whose cue ball touches no ball (−10, as the
  others); its own proved bank (`poolBankV3.server.ts`, `bun scripts/pool-bank.ts --rev=3`, witnesses
  `scripts/fixtures/pool-witness-v3.json`); the aim turns from a drag's first pixel (the 6 px wait is gone), is sent at
  the input's full ±4096 reach on every revision, and the aim preview's follow/draw bend scales with the stamp; frame
  strip `bun scripts/shots/pool-aim-strip.ts` (`screenshots/cue-ball-aim-nov-2026/`). **Free Cell** `freecellRev 3`
  (`freecell.md`): rev 2's play and 120 s, the core full at 54 units (`FC_CORE_UNITS_V3`, the near-perfect median at
  60 s; `bun scripts/cards-bands.ts freecell --at=60`) instead of all 52 home; the safe auto-move home (every revision)
  flies home on rev 3 (`fly` / `flyTick`, display only, outside the checksum; `fcFlights`). **Five Hands**
  `fiveHandsRev 2` (`fivehands.md`): the steep hand table (`FH_HANDS_V2`: pair 5, two pair 10, trips 20, straight 25,
  flush 35, full house 50, quads 60, straight flush 75), one part, hand points to 200 full at 49 (`FH_CORE_FULL_V2`, near-perfect median 163; per-deck scoring tried and dropped),
  the deck rev 1's shuffle with its witness climbed on the new table (`fhDeal(seed, 2)`). cards-check, pool-check,
  arcade-standard-check and the self-replay entries `pool/v3`, `freecell/v3`, `fivehands/v2` prove it.
- **The prepared shot: Curl Champ, Home Run, Top Bins** (1 Nov 2026; each on a new stamp, the parts and their 200
  unchanged, older stamps replaying and scoring as before from fixtures recorded on main; `docs/arcade-standard/curling.md`,
  `homerun.md`, `freekick.md`, each with a rev-3 section; Joe scored 20–50). **Curl Champ** `curlRev 3`: a weight meter
  with a gold HOUSE zone (the weights that stop an unswept stone in the house for this start, target and turn on an empty
  sheet) and a mark, filled live by the swipe; a faint aim line (the first third of the path at the mark's weight, stepped
  on a copy of the sheet, display only); a gentler weight line (14–19.5 cm a tick); the core's stone line reaches 0 at
  320 cm (`CORE_EDGE_V3`); bank `curlingBankV3.server.ts` (66 proved); desktop − / + and Enter. **Home Run**
  `homerunRev 3`: Contact or Power before each pitch (input kind 2, `HOMERUN_INPUT_MODE`, locked on the release tick;
  buttons over the field's bottom, in the arena overlay and lifted
  12 px clear of the home bar, hidden from the release until the pitch is decided, under a view 60 rows taller than the world
  so the batter and plate sit clear above them (`homerunViewHFor`, display only), C/1 and P/2 on desktop): Contact a wider window and shorter hits, Power a narrower window,
  longer hits and the signs; the pitcher's tell in the last 0.4 s (arm slot, coloured hand, a grip bubble; display only);
  each pitch type its own perfect tick (fastball earlier and tightest); core full at 460 ft a pitch; deal
  `homerunDealV3.server.ts`. **Top Bins** `freekickRev 3`: tap to aim (kind 2), drag to curl with a preview (kind 3),
  hold the power bar (kind 4) and release in the gold (kind 5; a triangle sweep on ticks since the hold, 96 a cycle);
  off the zone the ball rises over the bar or comes in low and slow by how far off; a 90 s run (93 s clock; older runs
  still 75 s); core full at 1,100; deal `freekickDealV3.server.ts`; desktop arrows aim, A/D curl, Space the meter.
  Self-replay: `homerun/v3`, `freekick/v3`, `curling/v3` appended (the curlRev 2 entry pinned to 2). Intro demos: stills.
  Shots `screenshots/sports-prepare-nov-2026/`.
- **Bastion, the tank-defence shooter** (1 Nov 2026, `bastionRev 2`; `docs/arcade-standard/bastion.md`): back in rooms
  under its old id in the Action group, a new game on a new stamp (unstamped rounds are the original shapes turret,
  `src/lib/arcade/bastion.ts`, untouched, and replay exactly as before: bastion-check replays 40 runs recorded on main
  9486004, `scripts/fixtures/bastion-legacy.json`). Sim `src/lib/arcade/bastionTank.ts` (60 s, five seeded waves of 30
  tanks, 63 hit points, the last two bigger and faster; every tank changes speed once; Scout 1 / Medium 2 / Heavy 4,
  weak spots double while exposed, 60 of every 90 ticks; shells land 18–30 ticks after the shot; 5 shells, 2 s reload,
  a swipe reloads early, a tap in the needle's 60 ms green zone halves it, outside jams 0.5 s; three base hits end the
  run), art `bastionTank.renderer.ts` (Joe's mockups: Wave and Base pills, the bottom panel with SHELLS, RELOAD and the
  hint; drawn on the sim's own rectangles), stage `TankStage` in
  `src/puzzles/bastion.tsx` (the crosshair 60 px above the thumb, lift fires; on a computer the mouse aims through
  ArcadeCanvasStage's new `hover`, click fires, R reloads, Space taps). Score: Armour 140 (straight line of 63 HP), Weak
  spots 30, Fast reloads 20, Base intact 10. Oracle `scripts/bastion-oracle.ts` (200 on every seed tried), bots
  `scripts/arcade-skill-bands/bots/bastion.ts`; bastion-check (~10 s). No intro demo yet (the still shows; an original
  demo stays stopped).
- **Iron Wall and Wavefront's ships** (3 Nov 2026; `docs/arcade-standard/bastion.md` "bastionRev 3: Iron Wall"):
  Bastion is shown as **Iron Wall** (`gameNames.ts`; id `bastion` unchanged; "Bastion" dropped as a trademark risk). Rooms deal `bastionRev 3` (`BASTION_REV_IRON`, `bastionIronGame`, `bastionTankGameFor(rev)`;
  `replayBastionTankRun(seed, raw, rev)`): rev 2's plan with waves 4–5 eased (pace 80 / 104 %, were 100 / 134;
  `BT3_WAVE_PACE`), a 90 ms green zone (`BT3_ZONE_W` 45 ‰), and three drones a run on a fixed seeded path from their own
  stream of the seed (`bastionDrones`: one in each of three windows, straight across the sky at 4 px a tick, a 24 × 10
  rectangle drawn exactly, `paintDrone`; a shell on it downs it; never touching the base; a cleared field waits for the
  last one); parts Armour 110, Weak spots 30, Fast reloads 20, Drones 10 each to 30, Base intact 10
  (`BASTION_STD_SPEC_V3`; rev 2 keeps its four parts and checksum). Display on every revision: the crosshair 100 px
  above the thumb (was 60), lane-edge and skyline scenery all outside the road (`BT_SCENERY`), a Drones pill, sky flak,
  a new tile (a tank's glowing weak spot through the crosshair). Sounds `bastion.drone` (loop, arcade-effects.md),
  `bastion.droneDown`, `music_bastion` (Wavefront's bed until recorded). bastion-check section 9 proves rev 2 on runs
  recorded on main (`scripts/fixtures/bastion-rev2-legacy.json`), the rev-3 rules and the oracle at 200 on 260 seeds;
  self-replay `bastion/v3` appended. Wavefront's enemy ships, boss and UFO (display only, every revision, no stamp: the
  hit boxes are unchanged) follow Joe's A + B mockups: gunmetal hulls, magenta neon edges (`WAV_NEON`), orange furnace
  seams (`WAV_FURNACE`), side cannons and fire exhaust with a blue-hot core (`drawExhaust`, burning inside each cell's top
  fifth); kind 0 the Dart, 1 the Raptor, 2 the Bulwark, the boss a Leviathan with a glowing weak core; wavefront-ships-check
  proves every hull and the UFO on its hit box. Both tiles re-exported.
- **Strategy group** (1 Nov 2026; presentation and room setup only, no stamps): the arcade's Action group split in
  two: Action keeps Slice, Roofbound and Grappler; Strategy (`strategy`, `--group-strategy` #8E80FF, a blue-leaning
  violet) takes Tilt, Gemstone, High Rise, Coral Pop, Rainbow Bridge and Ball Tracker (`arcadeGroups.ts`). Practice's
  Arcade chips are the 4-column grid (All games, Retro, Sports, Action; Cards & Board and Strategy over two), the
  room settings sheet has eleven chips and Mixed / Arcade only take all five groups (each its own share). Settings
  are stored as the picks, `rounds:N`, then `groups:2`; a settings room saved before the split (no `groups:2`) reads
  its Action as Action and Strategy (`storedPicks`), so it keeps its games. room-settings-check, practice-switch-check.
- **Blockfall and Alley Roll** (1 Nov 2026; `docs/arcade-standard/blockfall.md`, `alleyroll.md`; working names): two new
  arcade games born on the arcade scoring standard at stamp 1, dealt in rooms. **Blockfall** (`blockfall`, Retro, 60 s;
  sim `src/lib/arcade/blockfall.ts`): a 10 × 20 well, pieces of four squares in the seven shapes from seeded bags of
  seven, next three, hold once a piece, a ghost, gravity faster every 15 s, a top-out ends the run early; drag / tap /
  flick or the HOLD, TURN, DROP pads under the well; lines 140 (full at 33, the elite median) + multi-line clears 40
  (4 / 8 / 12) + a low stack 20; rooms deal a seed from its proved deal (`blockfallDeal.server.ts`, built by
  `bun scripts/blockfall-deal.ts`, the oracle `scripts/blockfall-oracle.ts` on the shared planner
  `scripts/blockfall/planner.ts`). Our own look and name. **Alley Roll** (`alleyroll`,
  Sports, nine balls or 60 s; sim `src/lib/arcade/alleyroll.ts`): a sloping lane, a ramp and a board of 10–50 rings
  with two 100 pockets; slide to line up, swipe up (speed = power, angle = direction); integer physics with no wind and
  no seed (every room the same lane); ring points 150 (full at 540, the elite median) + pockets 30 + hot streak 20.
  Bands `bun scripts/new-arcade-bands.ts [blockfall alleyroll]`; checks blockfall-check, alleyroll-check and
  arcade-standard-check's entries. Library sounds only (`docs/sound-cues/blockfall-alleyroll.md` lists the slots that
  deserve recordings). Intro demos are on the later list (stills).
- **New grid puzzles: Fences, Fillomino, Bridges (Logic) and Kakuro (Number)** (1 Nov 2026; `docs/scoring-standard.md`
  "New grid puzzles born on the standard"): dealt in rooms from the start, born on the puzzle scoring standard at their own
  stamps (`fencesRev` / `fillominoRev` / `bridgesRev` / `kakuroRev` 1; `STANDARD_STAMPS` with `live` 0). Rules and answer
  encodings in `src/lib/duel/<game>.ts` (shared), the seeded generator and the solver that proves exactly one solution and
  grades difficulty in `<game>.server.ts` (built from the room seed salted by type, `gameSeed`), the stage, reveal and fixed
  intro example in `src/puzzles/<game>.tsx`, the look in `src/polish-logic/<game>.css`. One grader for all four,
  `standard/grid.server.ts` (numbers `gridRules.ts`, texts `gridText.ts`): unfinished credit counts the solution's items
  placed *less* the wrong ones, so guessing never pays; the verdict and progress for summaries and reveals come from
  `gridPuzzles.ts`. Kits `scripts/puzzle-fairness/kits-<game>.ts`, checks `scripts/<game>-check.ts`, script helpers
  `scripts/grid-puzzles-lib.ts`; standard-live-check plays all four and grades a room round of each on the production
  build. Intro demos not yet recorded (stills).
- **Ricochet, the ninja wall-climb** (1 Nov 2026, `ricoRev` 2; `docs/arcade-standard/ricochet.md`): back from retirement in
  the Action group under its own id. The ninja is the Joulz hero (`drawHero`) in ninja gear on a 26 × 52 px body box
  that matches the drawing. Sim `src/lib/arcade/ricochetNinja.ts` (two temple walls, tap to leap, a second tap
  in the air the leap's one double jump, cling slides, moss and ice, katanas and shurikens knock 3 m down with a 1 s
  stun, no game over; coins, gold lanterns, scrolls), art `ricochetNinja.renderer.ts`, fill
  `ricochetNinjaScene.renderer.ts`, plumbing `encodeNinjaRun` / `replayNinjaRun` in `src/lib/duel/ricochet.ts`; the stage
  and reveal dispatch on the stamp, so unstamped rounds keep the old shaft, its sim and its 150 exactly. The tower is
  dealt in the sim with a witness route proved through the real step (every item, no hit, 241 m+), so a perfect run is
  200 on every tower. Height 130 (full at 241 m, the near-perfect median) + coins 30 + lanterns 20 + scrolls 20.
  Bands `bun scripts/ninja-bands.ts`, bot `scripts/arcade-skill-bands/bots/ricochet.ts`. No intro demo yet.
- **Arcade tuning: Orbit, Meteor, Grappler, Gemstone** (1 Nov 2026; `docs/arcade-standard/orbit.md`, `snake.md`,
  `swing.md`, `matchup.md`, each with a new section; screenshots `screenshots/arcade-tuning-nov-2026/`). **Orbit**
  `orbitRev 14` (`ORBIT_REV_FUEL`, gated on the state's `fuel`): a fuel tank of 160 ticks of free flight (bottom-right
  meter, `drawFuelMeter`), refilled on any catch; empty ends the run (or the checkpoint respawns) in place of the
  off-screen deaths, after a 0.6 s sputter (display only: smoke, the rocket dropping away, the meter flashing red; the
  stage holds the submit that long, `ArcadeCanvasStage` `endHoldMs`); any planet the rocket reaches catches it
  (`orbitCaptureAny`, above the screen too; jumped planets count for core); the camera leads the flight (display); dealt
  from a new proved zigzag bank of 96 courses (every step 60–220 px sideways, softened on 2 Nov 2026 to bring the middle
  skill levels back; `orbitFuelBank.server.ts`, `scripts/orbit-fuel-bank.ts [--check]`); parts unchanged; `pinOrbitPreFuel(true)` deals
  rev 13; orbit-fuel-check. **Meteor** `snakeRev 12` (`gold2`): a gold star counts 2 core stars, core full at 28 (was
  27); snake-rev12-check. **Grappler** `swingRev 16` (`SWING_REV_DARK`, the state's `dark`): 90 s (5,400 ticks; the
  definition's clock 93 s, older rounds end at 60 s), a 42-block course (six ledge runs, three squeezes), the dragon over
  the last quarter; ledge runs go dark past the next ledge (`swingDarkFrom` / `swingHookLit`: dark hooks can't be
  grabbed, the renderer veils them, landing lights the next part; display only, the whole world dims ~30 % under a soft
  vignette while on a ledge section, `swingLedgeDim`, fading over 20 ticks, the HUD and edge warnings over it); `pinSwingPreDark(true)` deals rev 15;
  swing-dark-check. **Gemstone** `matchupRev 12` (`MATCHUP_REV_SIX`, the state's `six`): six colour goals shown at
  once under the board (seeded sizes 20–60, `matchupV12GoalNeed`), six treasures; core 108 full at 360 gems, treasure
  36, goals 36, ice 10, big lines 10; gemstone-rev12-check. Older stamps replay and score as before (each check's
  legacy fixture recorded on main). The four intro demos stay stopped until recorded on the new stamps.
- **Pyramid, Golf Solitaire and Muggins** (1 Nov 2026; `docs/arcade-standard/pyramid.md`, `golfsol.md`, `muggins.md`):
  three Cards & Board games born on the arcade standard at stamp 1 (`pyramidRev`, `golfSolRev`, `mugginsRev`), each
  with Undo (kind 3, unlimited, restores the score parts) and Reset (kind 4, undoable), the clock running on; the group
  deals seven room games (Muggins practice only, Joe's decision of 2 Nov 2026). **Pyramid** (`pyramid`, 90 s; `src/lib/arcade/cards/pyramid.ts`): pairs to 13, Kings
  alone, the waste pairs, **one pass** through the stock; core 120 on the 28 cards, cleared 10, speed 50 (full by 20 s,
  clears only), pyramid pairs 20 (2 each, up to 10); `pyBuildDeal` builds each deal from the seed (2–4 Kings, every other pyramid card
  in pyramid pairs, so the face-down stock never decides a clear) with a witness proved through the sim, keeping only
  deals no quick player with no plan clears (`pyGreedyClears` modes 0, 1, 3); `scripts/cards/pyramidSolver.ts`
  re-proves samples. **Golf Solitaire** (`golfsol`, 75 s; `golfSol.ts`): one up or down, no wrapping; core 140 on 35,
  all cleared 20, speed 20 (full by 15 s), runs of **four** 20; a bank of 300 deals a strong human line clears
  (`scripts/cards/golfSolHuman.ts`, never seeing the stock) and the solver proves with five runs of four
  (`golfSolDeals.data.ts`, `bun scripts/golfsol-bank.ts [--check]`, ~6 s, lines in
  `scripts/fixtures/golfsol-solutions.json`). **Muggins** (`muggins`, 90 s; `muggins.ts`, art `muggins.renderer.ts` on
  green baize): solo dominoes, ends adding to 5/10/15/20 score; core 150 full at 55 points, hand cleared 20, speed 20
  (full by 19 s), big plays 10; the pile's next tile is face up in the Draw button (`mgNextTile`, the same for everyone);
  **a draw is final** (Undo stops at the latest draw, Reset goes back only to just after it); the player picks the end
  (a tap on either lit end lays the tile there; each shows what it would score; Play takes the higher); `mgBuildDeal` keeps a shuffle only with a witness reaching 200. Pyramid's and Muggins' deals are cached
  per seed and built while RoundIntro is up. Shared thumb-row buttons `cards/cardButtons.renderer.ts`.
  cards-solitaire-check (~6 s) proves 460 seeds each (all 300 Golf deals) at 200 through the server replay, the rules,
  undo, reset and the final draw; bands `bun scripts/cards-bands.ts pyramid golfsol muggins --from=10000` (each page has
  before → after). Sounds reuse the card and tile recordings (`docs/sound-cues/cards-solitaire.md` lists the slots
  wanting their own, a domino clack first). Intro
  stills only.
- **Grappler and Rainbow Bridge batch** (3 Nov 2026; `docs/arcade-standard/swing.md` "swingRev 17",
  `inkbridge.md` "inkRev 13"). **Grappler** `swingRev 17` (`SWING_REV_SLIDE`, the state's `slide`): no gems or stars;
  sliding hooks on seeded level rails (integer triangle wave on the round tick, period 120 or 180, 0 / 4 / 6 / 8 per
  quarter of the course, never a stretch's first hook), a hook stops where it is grabbed, the live position read by the
  grab rule, `swingHookLit` and the renderer (the dark rule holds); each slider phased at home on the course's planned
  grab tick and proved in the build (restart hangs at 8 phases, the route replayed identically); a clean-swing streak
  (a new hook within 150 ticks of the last grab or landing; a miss, catch or stall resets it; HUD "STREAK ×n"); parts
  course 110 (straight line, full at 700 ‰) + pars 40 (over 45 stretches) + gates 10 + streak 40 (2 per 8 in a row);
  rooms deal from a proved deal as Apex's (`SWING_SLIDE_DEAL`, `swingSlideDeal.server.ts`, `bun scripts/swing-slide-deal.ts [--check]`: 120 courses whose oracle, the flawless-level bot, replays to exactly 200, 114 of the first 234 candidates dropped; witnesses `scripts/fixtures/swing-slide-deal-witness.json.gz`); `pinSwingPreSlide(true)` deals rev 16; swing-slide-check. **Rainbow Bridge** `inkRev 13` (`INK_REV_CLOVER`): no ink
  stars, silver coins or wind; 2 clovers a run on the proved bonus line farthest off the easy route; more birds (seeded,
  every level still proved drawable); ink par a level (the proved line's ink + 10 %, HUD "Ink n / par p"); failed drops
  no longer end the run; 25 % more ink a level; parts levels 120 + ink par 30 + trick shots 20 + clovers 10 + speed 20;
  `pinInkPreClover(true)` deals rev 12; ink-v13-check. Both intro demos stay stopped until recorded on the new stamps.
- **Puzzle batch** (3 Nov 2026, `docs/puzzle-batch-nov-2026.md`): display names **Regions** (`fillomino`), **Island
  Link** (`bridges`) and **Loopline** (`fences`), ids and stamps unchanged. Regions plays number first (a 1–9 pad and an
  eraser: pick a number, then tap or drag squares; a square already holding it clears), tints a group of N squares of N
  softly with touching tinted regions always in different shades (right size, never "correct"), and has Undo and Reset;
  Island Link and Loopline get Undo and Reset in the actions row; no scoring change for the three. Labyrinth `mazeRev 4`,
  Topsy-Turvy `gravityRev 6` and Skid `slideRev 3` (`src/lib/duel/parMoves.ts`, `dealParMoves` after the puzzle notes):
  the standard stamp's board with no stars or gems (Topsy-Turvy's stored routes the shortest without stars), a finish
  150 + up to 30 speed + up to 20 par moves (full at par, 0 at twice par), unfinished unchanged; checks written for the
  standard's stamps pin it off with `pinPreParMoves(true)`. puzzle-batch-nov-check (~50 s) proves the deals, 174 answers
  recorded on main regrading exactly (`scripts/fixtures/puzzle-batch-nov-legacy.json.gz`,
  `scripts/puzzle-batch-nov-record.ts`), a flawless solve at 200, the par line, unfinished unchanged, the bands weak →
  flawless and that guessing never pays.
- **Ringer** (3 Nov 2026, `alleyRollRev` 2; `docs/arcade-standard/alleyroll.md`): Alley Roll redesigned and shown as
  Ringer (id `alleyroll`, Sports). A funfair alley (striped awning, bulbs, a polished lane between gold rails); a stepped
  tower of raised cups (10 ring, 20–50, each higher and further back; a ball scores where it comes down through a rim,
  interpolated, never rounded to a tick), two 100 pockets and a gold cup (150) gliding along the top on a path from the
  room seed (`arInitV2`, `arGoldX256`). One swipe, no aiming arrow: its start sets the release, its angle the direction,
  its speed the power (`src/lib/arcade/alleyrollSwipe.ts`, which the bots use too). Parts: Ring points 140 (full at 550,
  the near-perfect median), Gold cup 30 (10 a hit), Roll streak 20 (4 a ball of 30+ after 30+), Pocket hits 10 (5 each).
  Medians weak → flawless 60 / 91 / 119 / 139 / 180 / 190 / 200 (rev 1: 41 / 52 / 66 / 119 / 177 / 200 / 200). Rev 1's
  rounds replay, score and draw their own board as before (alleyroll-check). Sound slots `alleyroll.roll`, `.rolling`,
  `.ramp`, `.ring`, `.pocket`, `.goldCup`, `.gutter`, `.streak`, `music_alleyroll` (library sounds until files;
  `.fifty` and `.rail` removed). Haptics: pocket, gold cup, buzzer. ringer-check (~2 s). Intro still only.
- **Apex's cornering** (3 Nov 2026, `racingRev 3`; `docs/arcade-standard/racing.md` "racingRev 3"): the step-1
  measurement found the steering by design (full lock gives the same heading at every speed; the curve's push grows with
  speed² and a 6× slide past grip makes each corner's limit a cliff: hairpins 110–130 km/h, corners 200–260, chicanes
  210–230). Advisory corner speed signs (red-ringed, before the 150/100/50 boards; `racingCornerAdvice` /
  `racingCornerLimit`, the limit from the centre at full lock rounded down to 10 km/h; drawn on racingRev 3 only); softer
  gravel (to 65 % of the speed it left the tarmac at, `RACING_V3_OFF_KEEP`, throttle twice as strong until that speed is
  regained; `offFrom` / `rec` in the rev-3 checksum); the score is Pace 160 (average speed on a straight line, 0 at 152,
  full at 221.5 km/h) + clean sectors 40, dealt from `racingDealV3.server.ts` (the oracle at 200 on every entry). Display,
  every revision: the car one shape turned up to ~5° into the turn (no flank), the joystick a faint ring and 12 px knob drawn
  no higher than just below the car (`racingStickDrawAt`; the thumb mapping unchanged). racing-check 13–16
  (`scripts/fixtures/racing-v2-legacy.json.gz`), shots `bun scripts/shots/apex-cornering-shots.ts`.
- **Sports batch: Home Run and Cue Ball** (3 Nov 2026; `docs/arcade-standard/homerun.md` and `pool.md`, each with a new
  section; older stamps replay and score as before on `scripts/fixtures/sports-nov3-legacy.json`, recorded on main
  6326101 by `scripts/sports-nov3-legacy-record.ts`). **Home Run** `homerunRev 4` ("pick your spot", its own plan
  `homerunPlanV4` and parts `HOMERUN_STD_SPEC_V4`): before each pitch a tap sets a spot on the field or stands (input
  kind 3, locked at the release), then one tap swings (kind 4) as a faint ring closes on the ball; perfect timing sends
  it to the spot, early pulls it left, late pushes it right and short; fastballs, bending curveballs and floating
  changeups, no tell, no Contact / Power; five fixed signs (fence ±2 ticks, scoreboard ±1, upper deck exact), one lit
  as the bonus sign each pitch; six fielders that shift between pitches catch a ball landing in their circles (no
  distance; `homerun.catch` and the crowd groan); the perfect streak (the exact tick) in the HUD. Distance 120 (full at
  300 ft a pitch) + home runs 40 + bonus signs 20 + perfect streak 20; deal `homerunDealV4.server.ts` (300 seeds, the
  oracle at 200); Space or a click swings on a computer. No buttons over the field, so room-practice-parity-check's
  homerunRev 3 exception is gone. **Cue Ball** `poolRev 4`: the seed's set (`poolSetFor`), spots or stripes, the same
  for everyone (the sim's ids kept, the art swaps them, `poolShownId`), a YOU'RE STRIPES banner and the HUD's named
  rack; 90 s (`poolRunTicksFor`, the definition's clock 93 s); the core full at 5 of your 7, speed full by 69 s; bank
  `poolBankV3.server.ts` (the 60 poolRev 3 layouts re-proved at 200 in 90 s on both sets, `pool-bank.ts --rev=4`).
  Shots `bun scripts/shots/sports-batch-shots.ts` (`screenshots/sports-batch-nov-2026/`). Intro demos: stills.
- **Moon Climb and Blockzone** (3 Nov 2026; `docs/arcade-standard/ricochet.md`, `blockfall.md`, each with a new top
  section; display names for `ricochet` and `blockfall`, ids unchanged). **Moon Climb** `ricoRev 3` (`MOON_REV`; its own
  step, deal and parts in `ricochetNinja.ts` after rev 2's, which is untouched): no coins or gold lanterns; six seeded
  paper sky lanterns float up the shaft (touched in a leap, ridden up 105 ticks, a tap's side, `a` −1 / 1, picks the wall
  to leap off towards; `MODE_RIDE`), slim mid-ledges (18 px) a leap clings to and hops back from, a Flow streak (clean
  landings; a slide of 16 px before the take-off or a hit ends it; "Flow ×N" in the HUD), three rare scrolls on
  double-jump lines; height 125 (full at 245 m) + flow 30 (3 per 7 in a row) + rides 30 + scrolls 15; every tower's
  witness proved to 200 (`moonBuildDeal`); bots `bots/ricochet.ts` (`moonBot`), `bun scripts/ninja-bands.ts --rev=3`.
  **Blockzone** `blockfallRev 2` (`BLOCKFALL_REV_ZONE`): 90 s, no hold and no pads, gestures only (drag, tap, drag down
  = soft drop `BF_INPUT_SOFT`, flick = hard drop), lock delay 30 ticks with up to 10 resets while resting, a gentler
  six-step gravity, a bigger well (34 px squares, `bfLayout`), bevelled blocks and a glowing well (both revisions);
  lines 95 (full at 51) + pieces 65 + multi-line clears 24 + low stack 16; its own proved deal
  (`blockfallDealV2.server.ts`, `bun scripts/blockfall-deal.ts --rev=2`). moon-blockzone-check (~25 s; older stamps
  replay from `scripts/fixtures/moon-blockzone-legacy.json`, recorded on main by `scripts/moon-blockzone-legacy-record.ts`).
  Sound slots in `docs/sound-cues/moon-climb-blockzone.md` (library sounds until Joe's files). Intro demos: stills.
- **Arcade batch: Orbit, Jaywalk, Tilt, Roofbound** (3 Nov 2026; `docs/arcade-standard/orbit.md`, `cross.md`,
  `tilt.md`, `flip.md`, each with a new section; screenshots `screenshots/arcade-batch-nov-2026/`). **Orbit** (display only,
  no stamp): on orbitRev 14 the view holds still in orbit and in flight and pans once after a catch or respawn (24-tick
  smoothstep, longer for far pans, at most 22 px a tick), following only inside a 56 px edge band so the rocket never
  passes the 14 px margin (`orbitStillCamera` / `advanceStill` in `orbitCamera.ts`; the orbitRev 14 look-ahead is gone;
  orbitRev 3–13 keep their camera); stardust (orbitRev 12+) is a twinkling five-speck cluster inside its 4 px pickup with a
  glow and a 650 ms sparkle trail when taken (none under reduced effects or motion). **Jaywalk** `crossRev 11`
  (`CROSS_REV_FLOW`, state `flow`): crossRev 10's courses without coins; core 150 (rows + 2 a crossing, full at 76), the
  no-stop streak 40 (10 for each no-stop crossing after a no-stop crossing, up to 4; a stop is standing on the start kerb
  or island over 30 ticks, the kerb pause excepted; a hit breaks it), close calls 10 unchanged, −15 a hit. **Tilt**
  `tiltRev 11` (`TILT_REV_PAR`, state `parClean`): tiltRev 10's mazes without gold stars; core 140 (35 a maze, up to 20
  of it for progress), par 24 (6 a maze inside its par, `tiltParT`, fixed from the maze), clean run 12 (3 a maze finished
  before the first fall), speed 24 (full by 60 s). **Roofbound** `flipRev 11` (`FLIP_REV_FLOW`, state `flow`): flipRev 8's
  course; no stars dealt (the trails drawn faint, never taken); core 100 clean time (half seconds less 40 a saved crash,
  full at 120), perfect landings 60 (7.5 a sweet spot), double flips 20 (full at 8), flow streak 20 (the longest run of
  clean jumps, full at 50); the sweet landing shows a molten neon-orange "PERFECT" pop (`molten` on the shared pop,
  600 ms, every revision with sweet spots, `flip.sweetLanding`'s sound). Checks: cross-rev11-check, tilt-rev11-check,
  flip-rev11-check (legacy fixtures recorded on main 63261010), orbit-camera-check's still-camera section. The three
  intro demos stay stopped until recorded on the new stamps.
- **Sports batch: Curl Champ's power bar, Top Bins' drawn shot** (3 Nov 2026; each on a new stamp, older stamps replaying
  and scoring as before from fixtures recorded on main 6326101; self-replay `freekick/v4`, `curling/v4` appended).
  **Curl Champ** `curlRev 4` (`docs/arcade-standard/curling.md` "curlRev 4"): tap or drag the power bar (right) to set
  the weight (its marker stays), then Throw (the same kind-1 throw; no swipe); In / Out / Throw over the sheet's bottom,
  lifted clear of the home bar; desktop − / + and Enter. Every end starts with three red stones seeded 35–110 cm from the
  button (`curlingOpponentsV4`), and a stone scores its closeness only when it comes to rest nearer the button than every
  red in the house (`curlCounts`). Parts: Stones 150 (15 on the button to 0 at 1.2 m, `CORE_EDGE_V4`; full at 95,
  `CURL_V4_CORE_FULL`), Takeouts 20, Red ring 20, Holding shot 10. Bank `curlingBankV4.server.ts` (66 of 140 proved,
  witnesses `curling-witness-v4.json`, `bun scripts/curling-bank.ts --rev=4`); curlRev 1–3 replay as before
  (`curling-v3-legacy.json`). **Top Bins** `freekickRev 4` (`freekick.md` "freekickRev 4"): one stroke drawn out from the
  ball sets the shot: where it ends is the target (carried on along the chord if it ends short of the goal), how it bends
  the curl (a quarter-chord bow = ±100; a left bow bends the ball right); the phone sends one SHOT (kind 6; rev 4 has no
  AIM or CURL), redrawable until the power bar, the line kept faintly until the strike; then rev 3's meter. The gold
  corner hoop shrinks kick by kick to 70 % (`fkHoopRFor`, judged and drawn alike); the whistle plays once, before the
  first kick (every revision, sound only). Parts: Goals 120 (full at 750 units), Targets 40, Round the wall 10, Curl bonus
  20 (2 a goal bent ≥ 70, `FK_V4_BENT`), Five in a row 10. Deal `freekickDealV4.server.ts` (`bun scripts/freekick-deal.ts
  --rev=4`, 300 seeds the oracle takes to 200); revs 1–3 replay unchanged (`freekick-rev3-legacy.json`, 112 runs).
  Desktop: drag to draw, arrows and A/D nudge, Space holds the bar. Shots `screenshots/sports-batch-nov-2026/`. **Both
  intro demos need recording on the new stamps** (stills until then).
- **The Cards & Board batch** (3 Nov 2026; `docs/arcade-standard/fivehands.md`, `freecell.md`, `tripeaks.md`, README's
  last section; older stamps replay and score as before on `scripts/fixtures/cards-nov3-legacy.json`, recorded on main by
  `scripts/cards-nov3-legacy-record.ts`). **Five Hands** `fiveHandsRev 3`: flat hand values (`FH_HANDS_V3`: pair 15, two
  pair 20, three of a kind 25, straight 30, flush 35, full house 40, four of a kind 45, straight flush 50) and a bonus
  column: once the rows are complete the player taps one column (`FH_INPUT_PICK`, kind 2; the run ends on the pick; the
  buzzer first counts none; columns are fixed by the deck since rows fill evenly), and the score is the rows' points plus
  the column's, × 1.4 (`fhScoreV3`, floor of × 7 ÷ 5; full at 143), capped at 200 (at least 1 for a played run), the seed's first shuffle dealt as it is: the standard's
  **one named exception** to 200 on every deal (`NOT_200_ON_EVERY_DEAL` in arcade-standard-check; its perfect runs are
  each deck's exact best rows plus best column, `scripts/cards/fiveHandsBest.ts`, scoring min(200, ⌊points × 1.4⌋); the flawless run
  reaches 200 on 165 of 200 fresh seeds). **Free Cell** `freecellRev 4`: 40 cards (Ace to 10, eight columns of five) from its own solved bank
  (`freecellDealsV4.data.ts`, `bun scripts/freecell-bank.ts --rev=4 [--check]`), cards 60 (full at 50 units), par 50 (0
  at 1.5 × par), speed 90 (full by 32 s). **Summit** `tripeaksRev 2`: a stock par per bank deal (the fewest stock turns on
  a clear with a run of ten; `tripeaksStockPar.data.ts`, `bun scripts/tripeaks-stock-par.ts`, ~25 min on one core, in
  parts with `--from/--to/--part` then `--merge`; `--check` re-proves all), shown as STOCK PAR turned/par in the HUD;
  cards 80, peak tops 30, longest run 10, clear 10, stock par 20, speed 50 (full by 20 s). **Golf Solitaire** retired to
  practice (`RETIRED_TYPES`, `RETIRED_ARCADE_GAMES`); **Pyramid** shown as **Thirteen** (`gameNames.ts`, id `pyramid`).
  cards-check, arcade-standard-check, category-pool-check, practice-switch-check, room-settings-check (legacy digest
  re-recorded: the arcade pool changed). Intro stills only.
- **Shared screens batch** (3 Nov 2026; presentation, room setup, sound and input mapping only, no stamps, no game's
  play or scoring changed). *The answer reveal is its own screen* for every game (PhoneShell `reveal`,
  `data-reveal-screen`, `polish-layout/reveal-screen.css`): no frozen world behind the arcade reveal (ArcadeReveal's
  backdrop and scrim are gone), no app top bar (the reveal's header row has the sound button), a gradient in the
  game's own colours from its tile (`revealPalette.ts`, `revealPalette.data.ts` by `bun scripts/reveal-palette.ts`,
  every stop at least 7:1 under white text; **re-run it after re-exporting a tile**). The arcade chart is a snake in
  four rows on one 0–200 axis, each row a band of 50 and each bend the boundary (`arcadeChart.ts` `CHART_ROW_COUNT`,
  `chartOnBend`): no lines across, quiet labels, 0 and 200 at the snake's left ends, 50 and 150 by the right bends,
  100 by the left one, exactly 50/100/150 on the bend; taller (up to 360 px spare). *Categories*: High Rise back in Action, Bomb Defusal an Attention
  puzzle, and games in two categories (`src/lib/duel/alsoIn.ts`: a main category for counts, colours and the border;
  "also in" lists the game in one more Practice section and room pool, only when its main pick isn't also chosen,
  so Mixed counts Pull! once under Speed; `dealRoomRounds` never deals a game twice). Pull! (Speed) is also in
  Sports. Settings saved before keep reading as before (their picks are unchanged; High Rise now deals under Action).
  *Quick fixes*: the offline worker refreshes kept media whose bytes changed (`CONFIG.mediaHash`, SHA-256 per file;
  redrawn tiles such as Moon Climb's, Iron Wall's and Ringer's kept their first copy on phones with offline practice;
  offline-media-refresh-check); Iron Wall's crosshair 120 px above the thumb; Curl Champ's In / Out / Throw centred
  between the hog line and the near house (`CURL_TURN_ROW_TOP`, `ArcadeCanvasStage` `overlayBelowWorld`; the parity
  check's curlRev 4 exception follows it); Blockzone's soft drop ends on lift and on lock (`blockfallSoftDrop.ts`
  through the stage's new `discreteTick`; a flick's release used to send only the drop, so the sim's `soft` stayed
  on for every later piece; blockzone-soft-check). *Sounds*: Joe's `sounds-nov-2026` files for every Moon Climb, Iron
  Wall, Blockzone and Ringer slot in `docs/sound-cues/mapping-nov-2026.csv`, their four beds and Gemstone's
  `music_matchup.mp3` (the chiptune `music_matchup2.mp3` removed); voice lines `round8`–`round11` and five moment
  lines through `queueVoice` (never over another line; `src/lib/fx/roomVoices.ts`): `voice.newBest` (practice's New
  best, or a room run beating the device's best for the game), `voice.photoFinish` (the room's final top two 1–5 apart, only at the end), `voice.newLeader` (standings, first place changed hands),
  `voice.cleanSweep` (one player took every round), `voice.draw` (first place shared at the end, in place of
  `voice.tie` there). *Audit*: `screenshots/audit-nov-2026/` and `docs/audit/intro-reveal-text.md` (no text
  changed). New checks: reveal-palette-check, blockzone-soft-check, offline-media-refresh-check; arcade-chart,
  round-max, room-extras, reveal-marker, room-settings (legacy digest re-recorded: Bomb Defusal's move changes older
  rooms' category pools), category-pool, practice-switch, room-practice-parity and sound-batch6 updated.
- **Shared screens: intro, reveal, puzzle layout** (3 Nov 2026, Joe's audit of all 92 games, `screenshots/audit-nov-2026/`;
  presentation only, no stamps, no game's play or scoring changed). *Intro*: GOAL (22 px), the demo box at about 40 %
  of the height (`.round-instructions > .intro-stage`), HOW (15 px, brighter), SCORE as a short list (`scoreParts` in
  `PuzzleInstructions.tsx`: the same text a sentence a row), Ready; Wavefront's and Jaywalk's stills drawn by the game's
  own renderer (`ArtStill`). *Reveal*: the breakdown in plain words (`src/lib/duel/revealBreakdown.ts` and
  `RevealBreakdown.tsx`: no "→", one "·" a row at most, singular for one, lower-case units, penalties and the
  at-least-1 written out so the rows add up to the score, every row keeping its stored line in `data-line`); practice
  shows it open with "Your best" and no snake chart, rooms keep the chart behind a "See breakdown" button; "Who's
  ahead" only with more than one player; "Full clear!" once and only on a real full clear (`realFullClear`: a finish
  with the core part full); Flash, Bang On, Tenfall, Bonk, Mixed Signals and Pull! say "Finished" (`FINISH_ONLY_TYPES`),
  and the last four take the puzzle reveal (`PUZZLE_REVEAL_ENGINE_TYPES`, their stored breakdown under it); near
  misses read "7 left to pot", never "from the end"; the header has one speaker button (`MuteToggle variant="speaker"`);
  the hero keeps to a reserved strip above the score (`[data-hero-spot]`, a `HeroLane` in celebrationCanvas.ts). Puzzle
  reveals: one score line from the stored parts ("150 + 20 par + 30 speed"), the board grown into spare height
  (`useRevealFit`, up to 1.8×), and a Solution / Yours switch for the twelve side-by-side reveals (`SolutionSwitch`).
  *Colours*: one hue a game (`REVEAL_ARCADE_HUES` for arcade, each puzzle its category's colour,
  `REVEAL_CATEGORY_COLOURS`), deep at the top fading to near-black, white at 7:1 (`bun scripts/reveal-palette.ts`;
  reveal-palette-check proves one hue and one gradient per category). *Puzzle layout*
  (`src/polish-layout/puzzle-shared.css`): 12 px side margins, HUD and status lines in the UI font with even digits as
  pill chips, disabled actions grey (gold only when active). reveal-fold-check proves the breakdown's words. The snake
  chart draws straight on the reveal's gradient (no panel): a translucent white track (`CHART_TRACK_COLOUR`), every
  line, leader and dot over a thin dark edge (`CHART_OUTLINE`), quiet labels at 0.8 with a soft shadow (≥ 4.5:1 on
  every game's stops, reveal-palette-check); `bun scripts/shots/chart-gradient-shots.ts [types…]` draws the 16-player
  room reveal on any game's gradient.
- **Sound levels fix-up** (3 Nov 2026; presentation only, no stamps; `docs/sound-cues/levels-nov-2026.md`): Joe's
  November files (Moon Climb, Iron Wall, Blockzone and Ringer effects, the five beds, round8–round11 and the five
  moment voice lines) re-cut from his uploads (`sounds-nov-2026`, commit f19a6876) by `scripts/sound-nov-2026/process.py`
  (measured by `measure.py`): the first wiring had cut the attack off several effects and left them 10–35 dB under the
  library, and four beds 4–7 dB over the library's. Effects now trim only digital silence (10 ms kept before the
  attack), levelled to the library median for their length (peaks ≤ -1 dBFS, a transparent fast limiter on the opening
  spike; 14 click-heavy ones stay 1.5–8 dB short rather than be squashed), loops to the library loops' median, beds to
  -18.45 LUFS (the three that end on a fade cut to loop on a matching bar), voices to -23.8 LUFS; manifest `ms` updated.
  sound-nov-2026-check (~17 s) proves the formats and lengths, plays each game's skill-band bots through its real sound
  observer (every new slot fires, counted moments match the sim's counters), the beds loop and the voices play.
  arcade-fx-check runs in thirds on CI (`--part=k/3`, shards f, b, g). `docs/demo-replay-audit.md` "Re-record list"
  lists every intro demo to record and its stamp (Strikeout's and Mixed Signals' stop rules need their constants
  updated when they are recorded).
- **Sounds for the re-themed games** (6 Nov 2026; sound only, no stamps; `docs/sound-cues/retheme-nov-2026.md`,
  `mapping-retheme-nov-2026.csv`): Joe's 24 uploads (branch `sounds-retheme-nov-2026`) cut and levelled by
  `scripts/sound-retheme-nov-2026/process.py` on levels-nov-2026.md's method. Spacewalk: `cross.hop`, `cross.lifeLost`,
  `cross.crossed`, `cross.pastBikes`, `cross.pastRoadworks`, `music_cross` and new `cross.closeCall`, `cross.streakUp`
  (`cross.streak` is a replay cue), `cross.freighter`; Rainbow Bridge's cloud bounce keeps the old footstep
  (`inkbridge.cloudBounce.mp3`). Grappler's jungle (swingRev 17 only): `swing.vineCreak`, `swing.splash`,
  `swing.pterodactyl`, new `swing.release`, `swing.land`, `swing.streak`, `swing.gate` (in place of the assault zap: a
  moment row may carry `when`, `momentCues.ts`) and loops `swing.wings`, `swing.slideVine`. Ambience beds `swing.jungle`,
  `bintoss.ambience`, `bullseye.ambience` (`ambienceCue`: effects channel, held off while the music is muted or at zero);
  `bintoss.wind`, `slice.chilli` (sliceRev 12, in place of the fuse), `symscan.eagle` (with the take-off).
  sound-retheme-check (~1 min) proves the files and every cue firing in play through the skill-band bots.
- **Audio audit fixes** (7 Nov 2026; sound files and decoding only, no stamps; `docs/audit-nov-2026/audio-fixes.md`,
  from `docs/audit-nov-2026/audio.md`): 205 files in `public/sounds/` re-made by `scripts/sound-audit-nov-2026/fix.py`
  (deterministic; `measure.py` gives the audit's measures, `table.py` the before/after table): four effect loops re-cut on
  a crossfade (`swing.lava`, `wavefront.danger`, `racing_idle_loop`, `curling_sweep_loop`; manifest `ms` updated), four
  beds' last bar crossfaded into their first, every loop and bed encoded with a frame of its own wrap-around audio either
  side under a widened LAME delay/padding (so MP3 adds no tick at the join), every changed file at -1 dBFS true peak or
  under, the 40 cut tails faded, 99 loudness outliers levelled to levels-nov-2026.md's targets (judged as the file and as
  its slots' `volume` plays it; quiet ones only as far as the transparent limiter allows; 31 remain, listed), 102 narrow
  stereo effects made mono (-11.7 MiB decoded). The app trims every MP3 by its own LAME tag (`src/lib/mp3Gapless.ts`,
  `decodeExact` in sound.ts, the one decode site), so effects start on time and loops have no gap whether or not the
  browser reads the tag; our exactly decoded files loop whole (no -60 dB edge trim). mp3-gapless-check (~1 s).
  8 Nov 2026: the 135 copied from Lovable (#310) through the same pipeline (`REENCODE_ALL=1`: every one re-encoded, 40
  untagged ones cut to what the app played and tagged; 107 loudness outliers to 3); `sources.json` keeps each download's
  SHA-256 as its source and pins the served bytes under `levelled` (sound-manifest-check). Many of those beds end on a
  fade or open from silence (listed in the doc, not re-cut). **Re-measure with measure.py after changing a file in
  `public/sounds/`.**
- **Music level and two volume sliders** (8 Nov 2026, Joe's phone test; sound and presentation only, no stamps): the
  screen beds' bus `MUSIC_BED_LEVEL` 0.35 → 0.5 and round music lifted by the same `ROUND_MUSIC_LIFT` (0.5 / 0.35,
  +3.1 dB, capped at a gain of 1; `roundMusicRamp` unchanged; Tempo's beat track unchanged), in `src/lib/sound.ts`, no
  file re-encoded. The settings sheet and the game menu draw "Sound effects" and "Music" sliders (`VolumeSliders`,
  `src/components/app/VolumeSliders.tsx`, the shared Slider) under the unchanged on/off switches, in place of the one
  Volume slider that set both; the stored per-channel values are the ones that slider wrote.
- **Retro arcade polish** (3 Nov 2026, Joe's audit; display, sound and room grouping only, no stamps;
  `docs/retro-polish-nov-2026.md`): *one Retro HUD* (`retroHud` in `src/lib/arcade/retro.renderer.ts`: the pixel font, the
  main count top left at 14 px, one or two counts top right at 10 px, at most two rows, sizes stepping down to fit, no
  "1UP" and no "·" chains; `retroReadout` is gone) on Hover, Breaker, Rally, Tempo, Meteor, Fission ("WAVE 2 OF 5" over
  the lives, "ATOMS LEFT n"), Wavefront ("WAVE 1 OF 5"), Blockzone (MULTI-CLEARS), Pinball and Spacewalk. Look only:
  Hover's craft fills more of its disc and its HUD is two rows; Pinball's table labels larger and brighter; Blockzone's
  seven pieces in seven of our own neon hues (`BF_COLOURS`, not the familiar falling-block mapping), a brighter ghost and
  Next; Rally a court surface with an edge glow and pads twice as deep (their 44 px scoring span unchanged); Tempo's
  fever bar the HUD strip's whole second row; Meteor's stars larger and brighter, wormholes larger, a fuller comet;
  Wavefront's hulls drawn 2 px past each side of their cell (`WAV_HULL_BLEED`, the bounds rule's limit); Fission's
  arrows slim translucent cyan (the same 76 px row). Blockzone's hard-drop spam scores 11 (pieces part 11 against a
  weak bot's 44, `bun scripts/blockzone-spam-measure.ts`), so no stamp. **Jaywalk is shown as Spacewalk** (id `cross`):
  re-themed in pixel art (`src/lib/arcade/spacewalk.renderer.ts`: ships, cargo freighters, comets on plasma lanes,
  drifting debris, station decks, a docking platform, a pixel astronaut inside crossPlayerR), every revision, the sim and
  hit boxes untouched; its effects take the Retro world; sounds from the library (`cross.traffic` → `bastion.drone.mp3`,
  `cross.pastBikes` → `orbit.shootingStar.mp3`, `cross.pastRoadworks` → `hover.slipPast.mp3`; the three road
  recordings deleted). **Orbit moved from Retro to Action** (`arcadeGroups.ts`; a saved room's picks are unchanged, as
  with High Rise): its HUD is Action's pills (`drawHudTextPillRow`, `src/lib/arcade/hudPill.renderer.ts`, two rows clear of
  SET CHECKPOINT's corner), the fuel meter further in and higher on a framed backing (`ORBIT_FUEL_METER`), and the
  orbitRev 14 still camera frames a planet that would sit cut off under the HUD or the top edge fully in view, or fully
  out of it (`clearTopEdge` in `orbitCamera.ts`, display only). Not done (each needs a new stamp, bands and a re-proved
  200): Wavefront's larger hit cells and wider formations, Fission's larger atoms.
- **Sports arcade polish** (3 Nov 2026; look and input mapping only, no stamps; `docs/polish-batches/sports-arcade-nov-2026.md`):
  the Sports pill chip (`sportsHud.renderer.ts`, Swish and Flightpath's HUD); Swish a seaside boardwalk at dusk
  (`boardwalk.renderer.ts`) in a taller 430 × 792 view (`binTossViewFor` / `binTossFrame`, binRev 7+); Flightpath inside a
  darts stall (`dartStall.renderer.ts`) with the range zoomed 1.15 in a 390 × 800 box (`flightpathPan`, bullRev 8+); Home
  Run's view a warp of the sim's world (`hvPt`, the outfield ~2× as tall, the batter at 0.59) with taps sent through its
  inverse (`homerunV4ViewToWorld`) and the call in a bottom banner (homerunRev 4); Top Bins zoomed 1.4 about the horizon
  (`freekickViewToWorld` for the stroke, freekickRev 4; the bots never see it); Apex's horizon at row 185 with the camera
  raised; Curl Champ's `CURL_VIEW_V4` (390 × 640, `CURL_TURN_ROW_TOP` derived from it); Cue Ball's and Crazy Golf's balls
  1.5 px over their hitboxes (the bounds rule's room), stripes with a white band and spots with a white spot; Crazy Golf's
  fixed per-hole camera in a 390 × 720 view (`minigolfCamera`); Ringer's GOLD CUP 150 label and larger cup numbers.
- **Cards & Board and Strategy polish** (3–4 Nov 2026, `docs/cards-strategy-polish-nov-2026.md`, Joe's audit; shots
  `screenshots/cards-strategy-nov-2026/`, `bun scripts/shots/cards-strategy-shots.ts`, court sheet
  `bun scripts/shots/court-cards-sheet.ts`). HUDs are pill chips (`src/lib/arcade/hudPill.renderer.ts`: `drawHudPill`,
  `drawHudPillRow`; the card games' felt keeps `drawChip`). Display only, no stamps: court cards are one shared set of
  double-ended portraits (`drawCourtPortrait` in cards.renderer.ts; four tiles re-exported); Free Cell's free cells and
  home piles share one outlined top row over larger 48 × 76 cards; Five Hands' discards one row, "No hand", "TAP"
  column targets; Mahjong's world 356 wide and blocked tiles dimmed; Minefield's world 380 wide; Summit "Run 0 (best
  2)"; Thirteen's rules line and "13 / TAP TWO" gone ("One pass" in How to play); Ball Tracker's turnable tubes raised
  gold and a pill strip above the arena (`btDrawHud`, `ABOVE_PX` 36); Gemstone (matchupRev 12) "Score" on 0–200
  (`matchupStdScore`), labelled panel, `SIX_ZOOM` 1.055 with taps through `matchupCellAtShown`; Coral Pop pills.
  **Tilt `tiltRev 12`** (`TILT_REV_BIG`): tiltRev 11 with bigger marbles (41 % of a cell, 45 % in maze 4), keys and cups,
  walnut and brass, "Over par" only past par (`tiltOverParT`), dealt from `tiltDealV12.server.ts` (347 of 389 bank
  seeds at 200; `bun scripts/tilt-deal.ts [--check [--full]]`), tilt-rev12-check. **Rainbow Bridge `inkRev 14`**
  (`INK_REV_BIG`): inkRev 13 with coin radius 10, clovers 12, birds 10 px (`ballR` / `cloverR` on each level,
  `withSizes`), dealt from `inkBigDeal.server.ts` (100 seeds at 200; `bun scripts/ink-big-deal.ts [--check]`),
  `pinInkPreBig(true)` deals 13, Drop again only mid-drop, ink-v14-check. Self-replay `tilt/big`, `ink/big` appended.
  Both intro demos stay stopped until recorded on the new stamps.
- **Action arcade polish** (3 Nov 2026, Joe's audit; `docs/arcade-standard/slice.md` "sliceRev 12", `flip.md` "flipRev
  12", `bastion.md` "The view", `swing.md` "The jungle canopy"). *One Action HUD*: Slice, Roofbound, Grappler, Moon Climb,
  Iron Wall and High Rise draw their readouts as the same dark pill chips, label and value, at most two rows, the main
  count top left, at most one "·" a chip (`src/lib/arcade/actionHud.renderer.ts`, `drawActionHud`; the pixel arcade font
  is Retro's). *Grappler* (display only, swingRev 17): a prehistoric jungle canopy (`swingJungle.renderer.ts`): vine grab
  points with a glow (swinging vines for the sliding hooks), tree platforms, trunk-and-rock squeezes, a river for the
  lava, the canopy's deep shade for the dark runs, a pterodactyl for the dragon, a layered backdrop, the hero filling its
  10 px radius on a thicker vine; help, intro still and tile reworded; sounds `swing.vineCreak` / `splash` /
  `pterodactyl` / `pteroCatch` on library files and a silent `swing.jungle` bed (`docs/sound-cues/action-polish-nov-2026.md`
  lists the slots wanting recordings). *Slice* `sliceRev 12` (`SLICE_REV_FOOD`): bread, watermelon, orange, apple and a
  golden apple drawn on bigger hit circles (30/26/23/25/18 px), a bright red 24 px chilli; the core from 480 ‰ of the
  food, the combo from 40 to 110 foods; the deal re-draws a seed with fewer than 5 chillies (`sliceFoodSeedOk`), so every
  dealt seed reaches 200; slice-food-check. *Roofbound* `flipRev 12` (`FLIP_REV_DEAL`): flipRev 11's game exactly, dealt only
  on the 256 courses whose witness scores 200 (`flipDeal.server.ts`, `bun scripts/flip-deal.ts [--check]`; `DEAL_REVS` maps
  12 to 11's play); flip-deal-check; display on flipRev 11/12: the cave drawn 5/4 as tall (collision is along x), taller
  spikes, a warm light round the runner (its body already fills the 24 × 28 box). *Iron Wall* (display and input mapping
  only, every tank revision): less sky (the horizon 60 px higher, `bastionView.ts`: the field drawn at depth scale s^P, far
  tanks 1.27×), the stage sending the view's exact inverse; no standing hint line; iron-wall-view-check. *Moon Climb*: the
  hero bolder inside its 26 × 52 box (stick 4.6, head 8, a brighter backing). *High Rise*: a larger NEXT panel (the block
  1.6×). Shots `bun scripts/shots/action-polish-shots.ts --url=<origin> [--tag=before|after] [--sizes=…]`
  (`screenshots/action-polish-nov-2026/`). The Slice intro demo needs recording on sliceRev 12 (a flipRev 11 demo plays on 12).
- **Puzzle polish** (3 Nov 2026, Joe's audit of the six puzzle categories; `docs/puzzle-polish-nov-2026.md`): status
  lines in every game touched are separate label-and-value pills (`HudPills`, `src/components/puzzles/HudPills.tsx`; a
  limit counter passes `limit` so `data-move-limit` stays). **Operator** `gapsRev 1` (`operatorGaps.ts`, builder
  `operatorGaps.server.ts`, screen `src/puzzles/equationGaps.tsx`): equation 1 signs, 2 numbers from a tray of five (two
  decoys, each used once), 3 and 4 mixed (gold circles take a sign, teal squares a number; 4 keeps × and ÷); any true fill
  counts (worked out left to right, whole steps), each built with one to three answers (equation 1 exactly one), answers
  `gapAnswers` server-side; `pinPreOperatorGaps(true)` deals the signs-only stamp; the intro demo stays stopped until
  recorded on gapsRev 1. **Labyrinth** `mazeRev 5`, **Topsy-Turvy** `gravityRev 7`, **Skid** `slideRev 4` (`parMoves.ts`):
  the puzzle batch's boards with `par` stored and shown ("Moves" / "Par" pills, `shownPar`), speed full by 32 / 32 / 30 s,
  par points 0 at 1.5× par; `pinPreParStrict(true)` deals the batch's stamps. Skid, Chroma Lines and Tessellate's
  "150 at par" in the audit was the dev intro example dealt without live stamps (now the live deal at the example seed,
  `practice.functions.ts`), not a live scoring bug. puzzle-polish-nov-check (~4 min; legacy
  `scripts/fixtures/puzzle-polish-nov-legacy.json.gz`, `scripts/puzzle-polish-nov-record.ts`); bands
  `bun scripts/puzzle-polish-bands.ts --seeds=60`.
- **Word scoring fix** (7 Nov 2026, `docs/word-scoring-nov-2026.md`, Code audit 5 issues 10 and 17; `wordNov7.ts`,
  `dealWordNov7` last in `generatePuzzle`): Interlock `tileGridRev 4` (big words scaled to the deal's own maximum, so
  the dealt solution scores 200; unfinished tiles: in a real word or placed as in the answer grid, shifted or turned,
  less tiles off it), Slider `wordSlideRev 5` (unfinished credit 120 × slides closer to the dealt words ÷ the start's
  distance, `wordSlideDistance.server.ts`, or 24 a row made into another real word; no early extras), Lookout
  `wordSearchRev 5` (max(0, words + bonus − penalty)). Checks written for the older stamps pin `pinPreWordNov7(true)`.
  word-nov7-check (~16 s; legacy `scripts/fixtures/word-nov7-legacy.json.gz`, `scripts/word-nov7-record.ts`); report
  `bun scripts/word-nov7-bands.ts [--pin]`.
- **Speed and Pipeline scoring fix** (7 Nov 2026, `docs/speed-pipes-scoring-nov-2026.md`, Code audit 5 issues 9, 18
  and 23h; `speedPipesNov7.ts`): Flash and Bang On `tapRev 7` (each flash or watch scored on tapRev 6's curve on its
  own, a miss 0, the curve part their average, `extra.depth.each`; Ascend keeps its stamp), Pipeline `pipesRev 4`
  (`dealPipesPlaced`; unfinished credit counts tiles turned into their solved orientation anywhere, out of those wrong
  at the deal, less a tile turned out of place, so random turning averages 0). The standard-bands kit now sends
  Pipeline's tap log (`asPhoneSends`). Checks for the older stamps pin `pinPreNov7(true)`. speed-pipes-nov7-check
  (~5 s; legacy `scripts/fixtures/speed-pipes-nov7-legacy.json.gz`, `scripts/speed-pipes-nov7-record.ts`); report
  `bun scripts/speed-pipes-nov7-bands.ts [--old]`.
- **Card games' share fix** (7 Nov 2026, Code audit 5 issues 6 and 22; `docs/arcade-standard/pyramid.md`,
  `tripeaks.md`, `freecell.md`, each a new top section): about half of each speed part moved onto the cards, so a run
  that misses the clear keeps most of what it earned: Thirteen `pyramidRev 2` (cards 140, cleared 15, speed 25,
  pyramid pairs 20), Summit `tripeaksRev 3` (cards 105, peak tops 30, longest run 10, clear 10, stock par 20, speed 25),
  Free Cell `freecellRev 5` (cards 105 full at all 40 home, par 50, speed 45); the poorest clear never below the best
  non-clear. Speed and par lines on the new stamps use `stdSpeedInt` (integer floor(max × (v − z) ÷ (f − z)));
  `stdSpeed` is unchanged for older stamps. `pinCardsPreShare(true)` (arcade.server.ts) deals the older stamps.
  cards-nov7-check (~3 s; legacy `scripts/fixtures/cards-nov7-legacy.json`, `scripts/cards-nov7-legacy-record.ts`;
  every bank line and witness at 200 through the server replay); self-replay `freecell/v5`, `tripeaks/v3`, `pyramid/v2`.
- **Practice receipt bound** (7 Nov 2026, Code audit 5 issue 16e; `src/lib/duel/practiceReceipt.ts`): live practice
  deals are sealed with the server's deal time (`__dealtAt`, dropped by every unseal); the phone asks for a sealed start
  token (`practiceStartFn`) as the round's clock starts and sends it with the answer; practiceGradeFn holds the claim
  with the room's rule (trustedMsRemaining, 1.5 s) against the token's start (held to the deal + INTRO_MS + 5 s) or,
  with none, the intro's own start (deal + INTRO_MS); tap and action logs are held to the same receipt. Older seals keep
  the length clamp; queued offline runs keep it by design. practice-receipt-check (~1 min).
- **Text pass: score text in plain words** (4 Nov 2026; text, the audit tools and checks only, no game's play or scoring
  changed, no stamps): every active game's intro SCORE line is one plain sentence of at most 90 characters (what scores,
  the bonuses by name, "Up to 200."), and its "?" help SCORE a list drawn a row a sentence (`scoreSentences` in
  `src/lib/duel/scoreList.ts`, `PuzzleInstructions` overlay `data-help-score-parts`): one line a part, "Part: how you earn
  it, up to N." (`scoreList`, `puzzleScoreList` for the finish puzzles; `stdHelp` / `stdHelpLines` in arcadeStandard.ts
  from each live spec part's plain `how`), then penalties, then "Total 200." No player text says "core", "features",
  "full at N", "units", "in thousandths", "A good run (100 points)" or history words (`SCORE_JARGON`, intro-score-text-check
  for every active game; checks read a part with `hasScorePart`). At most four intro HOW lines. The reveal reads stored
  lines in plain words at display time (`plainText` drops "(120 at 28)"-style targets and "full at N"; the folded room line
  is "142 points · distance 110 + bonuses 32", `revealSummary`); stat lines keep one "·" at most. The screenshot audit
  plays each arcade game with its skill-band bot's log at the Near-perfect level (`scripts/audit/botLog.ts` through the
  dev-only hook `src/lib/arcade/auditInput.ts`, dropped from production builds), ends puzzles on a solved reveal (the
  driver's solve, or a driver's full answer graded at the buzzer) and waits for "Stage n of" (Integer Pyramid, Brimful):
  `screenshots/audit-nov-2026-final/`, `docs/audit/intro-reveal-text-final.md`.
- **Design audit fixes** (7 Nov 2026, `docs/design-audit/INVENTORY.md`; presentation and room codes only, no stamps):
  *reduced motion*: every animated element ends visible with prefers-reduced-motion on; since the design
  foundation F1 merged (Joe's choice, 6 Nov 2026) the global rule also zeroes delays and leaves out four calm
  sequences, each with its own reduced-motion rule: the room moments' fades, practice's "New best" and the arcade
  results' headline (calm fades that end as their full versions do, at the same time) and Logic's solve glow.
  reduced-motion-end-check (~1 s, static CSS) proves the global rule, that exact excluded list, the calm fades'
  end state and time, and fails on any other animation that ends hidden unless it is a listed pure effect
  (`EFFECTS`, with reasons).
  *Room codes*: new rooms take four characters from the challenge codes' alphabet (`src/lib/duel/roomCode.ts`,
  no I, L, O, 0 or 1); everything that reads a code accepts four letters or digits, so older codes (JULZ
  included) keep working; `supabase/migrations/20261107120000_room_code_digits.sql` (**applied**) widens share_events' room-code check; without it the beta share event from a room with a digit in its
  code is refused by the old check (fire-and-forget, so play is unaffected). room-code-check (~1 s).
- **Design foundation F1: tokens and enforcement** (6 Nov 2026; presentation only, no stamps; `DESIGN.md`): every colour,
  shape, space and motion value lives in `src/design/tokens.css` as `--jz-*` (plus the category accents, arcade group
  colours and the 32 player colours as `--jz-player-N`, values unchanged), imported once at the top of `styles.css` with
  `src/design/utilities.css` (`.jz-cut-lg`, `.jz-cut-sm`, `.jz-stripes`, the type roles `.jz-title`, `.jz-section`,
  `.jz-score-m`…). The `--th-*` (theme.css) and `--ap-*` (app-pages.css) colours and fonts are aliases of the tokens (the
  F1 PR lists every nearest-token mapping); one font, Archivo (Saira, Manrope and "Duelz Mono" gone). Reduced motion
  (styles.css): every animation and transition jumps to its end, delays included, except the calm sequences with their
  own reduced-motion timing (room moments, practice's and the arcade results' fades, Logic's solve glow).
  **design-lint-check** (fast, ~1 s, `scripts/design-lint.ts`) fails on new hex/rgb()/hsl() colours outside tokens.css,
  Tailwind arbitrary values, non-Archivo font families, `--jz-*` defined elsewhere and new `@keyframes` ending hidden with
  no reduced-motion rule, in a change's added lines under `src/`; existing ones are printed as warnings with counts; game
  art (src/lib/arcade, canvas code) is excluded and puzzle boards' own art is warned, never failed; a deliberate exception
  takes `design-lint-ignore` on the line. It also proves `--jz-player-N` matches `PLAYER_COLOURS`. theme-check checks the
  token contrast pairs from tokens.css and the skinned screens on the new values.
- **Design foundation F2: shared components** (6 Nov 2026; presentation only, no stamps; `DESIGN.md` section 5):
  `src/design/components/` (import from `@/design/components`; look in `src/design/components.css`, tokens only):
  Button / ButtonLink (gold: the metal face on a solid 4 px `--jz-gold-ledge` inside the cut, drawn on `::before` so the
  focus ring shows; secondary; quiet; icon; `size` = the height), Panel / Row (`.jz-panel` / `.jz-row`, the old
  `.ap-panel` / `.ap-row` renamed), SectionHeader, Chip, Segmented, SwitchKnob, Input / CodeInput (wells, `--jz-well`),
  Sheet (vaul: drag to dismiss; the settings, room settings and chat sheets), Toast, Skeleton / SkeletonPage, LiveTag,
  GameTile, Nameplate, Medal and TabBar (one `TABS` list for AppTabBar and AppRail). Each has hover, pressed (0.97),
  focus-visible and a 44 px target; `/dev-design` (development only) shows every one in every state. **The old
  `.th-btn-*`, `.ap-btn-*`, `.rs-btn*`, `.th-input`, `.ap-input`, `.th-chip`, `.ap-chip`, `.rs-cat`, `.ap-switch`, `.rs-seg`
  and `.rs-switch` classes are deleted: use the components.** The shadcn files in `src/components/ui` are down to
  button, popover and slider (still used by puzzles and the sound popover). Focus rings show on any device with a
  keyboard, iPad included (touch-highlight-check: a tap leaves none, Tab shows one); `--screen-edge` stays #070709
  (not `--jz-bg`; the bottom, fill and play-screen checks compare against it). Checks find buttons by `data-variant`
  (share-check, theme-check's Ready). Happy-dom checks that draw a sheet need `MutationObserver` and `CustomEvent`
  on the global (Radix's focus scope under vaul).
- **Design foundation F3: game chrome** (6 Nov 2026; presentation only, no stamps; `DESIGN.md` sections 3 and 9):
  `--font-display`, `--font-body` and `--font-mono` (styles.css) are Archivo (`--jz-font`; `.font-mono` keeps
  `tabular-nums`); the Google Fonts load is Press Start 2P only (`GOOGLE_FONTS_CSS`, Retro game art). It uses F2's
  components (Button; Chip's non-interactive `status` variant, a 22 px label-and-value `<span>`, for every HUD pill). The intro (title, Goal / How / Score `.intro-label`
  and friends, the 3-2-1 `.intro-countdown-number`, Ready as the gold Button in its 52 px row), the frame header, timer
  ring, HUD pills (`HudPills` renders `Chip variant="status"`) and the answer and arcade reveals (Back / Play again / See breakdown as
  Buttons, `.reveal-*` type classes, `--reveal-text-2` for secondary text on the gradient) take `--jz-*` tokens; the
  backdrops' base is `--jz-bg` under the unchanged category tint, and the reveal palette is unchanged. Game art inside
  the play area is untouched; canvas art that names JetBrains Mono keeps it through a self-hosted `@font-face` for game
  art only (`src/lib/arcade/gameArtFonts.css`, asked for by `preloadGameArt`; DESIGN.md section 9's exception). Shots:
  `screenshots/design-f3-nov-2026/`.
- **Design foundation F4: brand and polish** (6 Nov 2026; presentation only, no stamps; `DESIGN.md`): *one wordmark*
  (`src/components/brand/wordmark.ts`): APP_NAME in Archivo 900 at 118 %, every letter white (`--jz-white`, capitals by
  CSS), then the bolt in flat `--jz-gold` (LogoMark; both halves one path, `LOGO_PATHS.bolt`, so no seam), on the
  header, the share card (a canvas face pinned to 900 / 118 %, `loadWordmarkFace`), the link preview and the update
  overlay (`AppWordmark still`). The canvases and asset scripts read the brand colours from `logoGeometry.ts`
  (`BRAND_GOLD`, `BRAND_INK`, `BRAND_TEXT_3`, `RING_GOLD`, `cssGradientLine`), mirrors of the tokens. `bun
  scripts/brand-icons.ts` draws the app icons (the black bolt on the ring-gold metal, `--jz-gold-metal` at 165°), the
  solve burst's logo (`public/icon-512.png`: the bolt in the ring-gold metal on `--jz-bg`) and the iPhone launch
  screens (`APP_SPLASHES`, `public/splash/`, the gold bolt on `--jz-bg`, linked as `apple-touch-startup-image`, not kept
  offline); `bun scripts/og-image.ts` the link preview; the manifest's background and theme colours and the
  theme-color meta are `--jz-bg`. The share card's gold and black are the tokens (background `--jz-bg`, gold text
  `--jz-gold`, gold fills and the first-place disc the ring-gold metal, text on gold `--jz-on-gold`). Copy: player-facing
  strings use ’ “ ” (the mechanical pass from `docs/design-audit/strings.csv`; the bomb bank's stored rule text and dev
  messages left alone). Press states: `.jz-press` (`src/design/utilities.css`, on the shadcn Button) and one rule for
  every other button in app and game chrome sink to 97 % over `--jz-fast` with the `scale` property (never in game
  art: `data-skin-off`, `data-game-arena`, `data-game-stage`); `.press` and its skin overrides match. brand-assets-check
  (~1 s) proves the mirrors, the wordmark's sources and every image's size; review images
  `bun scripts/shots/brand-f4-shots.ts` (`screenshots/brand-f4-nov-2026/`).
- **Design foundation F5: approved art** (6 Nov 2026; presentation only, no stamps; `docs/art/README.md`, DESIGN.md
  section 5 "Reward art"): the metals, inks and glow are tokens (`--jz-metal-*`, `--jz-ink-*`, `--jz-glow`,
  `--jz-art-*`); `src/design/art/` holds Emblem, Trophy, Badge and the medal art, ported line for line from
  `docs/art/source/gen.py` (`markup.ts`, colours through var()); `Medal` (same name and API) draws the medal art for
  1st–3rd (no numbers, "=" tag on a shared place, "1st"/"Joint 1st" labels), and the share card draws it as an image
  (`loadCardMedals`). **Captain Joulz** replaces the hero skin in `src/lib/arcade/hero.renderer.ts`: `drawCaptain` is
  hero2.py variant '4' in canvas primitives, gold on SVG's objectBoundingBox gradient; the celebrations build the
  figure from the approved ready, run and win poses (`CAPTAIN_POSES`, captain-poses.json), interpolating joints
  (victory = win, run = run with limbs trading places, dance = ready ↔ win arms); the games' HeroPose joints are
  retargeted onto the same body (shoulders and hips from the torso, elbows and knees solved near-straight, helmet by
  head radius, fists and short boots, the cape as wide as the old one), the small figure (< 40 px) flat gold without
  fine detail; Moon Climb's ninja gear stays an overlay. Hit boxes, sims, timings, seeds and scores are untouched.
  art-check (~3 s, no browser) proves the 17 reward SVGs byte for byte, the metals, the poses, the canvas captain
  against the approved SVGs (pixels), every game pose no bigger than main's figure
  (`scripts/fixtures/hero-bounds-main.json`, `--record=<main checkout>`) and the Medal. The Roofbound, Grappler and
  Moon Climb tiles are re-exported. Shots: `bun scripts/shots/captain-shots.ts [--old=<main checkout>]`,
  `bun scripts/shots/art-gallery-shots.tsx` (`screenshots/art-f5-nov-2026/`); `/dev-design` shows every piece.
- **Room scoring choice** (6 Nov 2026; room setup and standings only, no game's rules, scoring, grading or stamps
  changed; `src/lib/duel/scoringMode.ts`): the room settings sheet's Scoring control, **Total score** (the default,
  every room before it) or **Placings** (each round gives points by place: 2 players 1, 0; 3: 3, 1, 0; 4: 5, 3, 1, 0;
  5–8: 10, 7, 5, 4, 3, 2, 1, 0; 9–16: 15, 12, 10, 8, 6, 5, 4, 3, 2, 1, then 0; level round scores share the place and
  the higher points; most points wins, then the total score, then the existing tie-break time). `standings()`,
  `duelOutcome`, `podiumAwards` and Play again's saved winner take the mode; Placings rows add `points`,
  `roundPoints`, `roundPlace` (Total rows are unchanged, field for field and in markup). Stored in `duels.scoring_mode`
  from `supabase/migrations/20261108120000_room_scoring_mode.sql`, **applied**; on a database without it the row
  has no column, every room reads as Total (`roomScoringMode`), the sheet and the lobby's "Scoring:" line are hidden
  (`hasScoringColumn`) and the server refuses Placings with a message. Only `changeRoomSettings` writes it (host,
  lobby); new rooms take the host's last mode. room-scoring-check (~2 s, happy-dom); shots
  `bun scripts/shots/room-scoring-shots.ts` (`screenshots/room-scoring-nov-2026/`, 390×844).
- **Practice goals** (6 Nov 2026; device storage and presentation only, no stamps): mastery stars from the practice best
  (bronze 120, silver 160, gold 190; a star once earned is kept; "21 / 276 stars" under Practice's title, `Stars` on each
  row and the intro) and challenges (`src/lib/duel/practiceChallenges.ts`: two for each of 20 games, read only from a run's
  stored score and extra: an arcade standard part's reveal line, a standard puzzle's bonus or speed; `PracticeChallenges`
  with In progress / New / Done; rewards "Unlocks with your account"), one record under `duelz-practice-goals:v1`
  (`practiceGoals.ts`), updated by practice and the offline queue; a newly earned star rides the new-best moment as a
  short line. practice-goals-check (~1 s); shots `bun scripts/shots/practice-goals-shots.ts`.
- **Broadcast reveal: standings and podium** (7 Nov 2026; presentation only, no stamps, no scoring, timer or server
  change): with celebrations on, Standings (`useStandingsReveal`, plan and order in `src/lib/duel/standingsReveal.ts`)
  draws the rows in the order after the round before with the totals before it, then lands them from last place up to
  2nd one at a time (each counting up, sliding to its place, its medal, arrow and round points fading in, a soft
  `countTick`), holds, and lands 1st (every shared 1st together) with a gold light sweep across its row and the bigger
  hit (`countDing`); the stagger shrinks with the room so everything ends by `STANDINGS_REVEAL_END_MS` (2.3 s) for any
  size. The list stays in the server's final order in the page (screen readers, checks); rows are placed by
  transforms. A tap skips to the final state; reduced motion draws it from the first frame; nothing runs after the
  end (the sweep is a gradient band that rests off the row). Podium: the medals drop bronze, silver, gold
  (`podium-medal-drop`, room-screens.css), then the sweep crosses the gold block and medal; the Captain's moment is
  unchanged. Celebrations off: both screens exactly as before. standings-reveal-check (~30 s, happy-dom; 2, 10 and 16
  players, ties, left and inactive players, skip, reduced motion, no frames after the end); frames
  `bun scripts/shots/standings-reveal-shots.ts` (`screenshots/standings-reveal-nov-2026/`).
- **Icon swap** (7 Nov 2026; presentation only, no stamps; `DESIGN.md` section 6): the approved Joulz icons
  (`docs/icons/svg/`, `names.json`, README) drawn by `Icon` in `src/design/components/` (`name`, `size` 18 / 20 / 22 /
  24, `tone` a token, decorative unless `label`), inlined from `src/design/icons/icons.data.ts` (built by
  `bun scripts/icons-build.ts`; **re-run it after changing an SVG**), every icon on `/dev-design`. The tab bar and
  rail (outline in `--jz-text-3`, `-on` in `--jz-gold` when current), headers, the game menu (sound / music / help rows),
  sheets' ✕, chat, share, calendar, lock, back, search, settings, ticks and the expand carets use it; a 16 px slot
  keeps its footprint with `-m-px` round an 18 px icon. `lucide-react` stays where the set has no icon yet (list in
  DESIGN.md) and in game boards. icons-check (~1 s) proves the data file, the drawings, the component and that no
  replaced stock icon returns to app chrome. celebrations-off.json re-recorded (only svg markup changed). Shots
  `bun scripts/shots/icon-swap-shots.ts` (`screenshots/icon-swap-nov-2026/`).
- **Icon swap 2** (7 Nov 2026; presentation only, no stamps): the second set (`chevron-right`, `chevron-down`, `more`,
  `send`, `expand`, `collapse`, `add-home`, `challenge`, `announce`, `rejoin`, `external`, `offline`) replaces lucide's
  ChevronRight, MoreHorizontal, Send, Maximize2 / Minimize2, SquarePlus, Swords, Megaphone, DoorOpen, ExternalLink and
  CloudOff, and `timer` / `calendar` replace PendingClock's Clock3 and Tournaments' empty-state CalendarDays, in app
  chrome (icons-check's replaced list holds all 13); every icon keeps its size and position (slots outside 18–24 px
  set their old size inline; `Icon` passes `data-*` through). lucide-react stays for game boards only.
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
- **Scoring audit fixes, arcade** (Nov 2026; `docs/audit-nov-2026/scoring.md` issues 2, 5, 7 and 8; each game's page in
  `docs/arcade-standard/` has a new section): five score-only stamps, each the previous stamp's play exactly (states add a
  flag outside the checksum; `AUDIT_REVS` in `scripts/scoring-targets-revs.ts` maps each to its play). Spacewalk `crossRev 12`,
  Wavefront `wavRev 13`, Fission `burstRev 11`: the life that ends the run is not charged, and mistakes together never take
  more than half the core (`stdLivesCharged`, `stdCappedPenalty` in `arcadeStandard.ts`). Fission also charges wasted beams
  (a beam or BURST shot reaching the ceiling without a hit; `whiffs`) beyond one for each atom popped (at least 20 free),
  2 each, so firing non-stop from one spot no longer scores like aiming. High Rise `skylineRev 10`: perfect drops counted up
  to 61 (`SKYLINE_STD_SPEC_V10`), never a share, so another floor never lowers the score. Slice `sliceRev 13`: food and combo
  on straight lines from 0 (`SLICE_V13_BAND_CURVE`). scoring-audit-arcade-check (~10 s) replays 176 runs recorded on main
  (`scripts/fixtures/scoring-audit-arcade-legacy.json.gz`, `bun scripts/scoring-audit-arcade-legacy-record.ts <main
  checkout>`), proves the same play and never a lower score on the new stamps, the rules, fire-spam below an average
  player, and breakdowns that add up. Intro demos recorded on the old stamps still play (the same play).
- **Partial-credit fixes** (7 Nov 2026, `docs/partial-credit-nov-2026.md`, from `docs/audit-nov-2026/scoring.md` issues 1, 3
  and 4; `src/lib/duel/partialCredit.ts`): Blackout, Hanoi and Polypotions `depthRev 3`, Gridlock `unblockRev 3`, Turntable
  `ringsRev 4` score an unfinished round 130 × the solver-distance share (the stored minimum closed by the best board,
  net of waste; `puzzleProgress.ts` / `solverProgress.server.ts`; no early extras), which never dips along the optimal
  line; Exact `depthRev 4` 130 × the share of a solution built (`exactBuildShare`: numbers still needed, less a step for
  each step that brought it no closer) or the closeness curve, whichever is more; Gradient `tilesRev 7` a swap limit,
  1.5 × par rounded up (`swapLimit`, `gradientSwapLimit` in `jumbled.ts`, the "Left" pill; swaps past it never count),
  unfinished 130 × the swap-minimum share less half a swap per wasted one, so random swapping scores 0 (was 185).
  Finishes unchanged. `dealPartialCredit` runs last in `generatePuzzle`; checks written for the standard's stamps pin it
  off with `pinPrePartialCredit(true)`. Help, intro and the reveal's note ("45 % of the way") describe the new stamps.
  partial-credit-check (~20 s; `scripts/fixtures/partial-credit-legacy.json.gz` recorded on main by
  `scripts/partial-credit-record.ts`); bands `bun scripts/partial-credit-bands.ts [types…] [--seeds=30]`.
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
- **Captain Joulz drawn larger in Grappler and Roofbound** (8 Nov 2026; display only, no stamps; hit boxes, sims,
  timings, seeds and scoring unchanged): `HeroPose.growW` / `growH` / `growFeet` (`heroGrow`, `drawGrown` in
  `hero.renderer.ts`) spread the game's joints before retargeting, so the art grows undistorted. Grappler
  (`GRAPPLER_HERO_GROW` 1.2 across × 1.12 tall, from the soles, cave and jungle figures): jungle ±8.25 px across (was ±7)
  in its 10 px circle, 15.25 up (was 12.25), 12.75 down (unchanged, so feet on ledges and over the river sit as before).
  Roofbound flipRev 2+ (`ROOFBOUND_HERO_GROW` 1.15 × 1.25, from the soles): ±13.75 across (was ±12) inside the 32 × 36 box's
  ±16 collision edge, 24.25 up (was 17), 17 down; its clip (flipArt `runnerFrame`) opens 7 px above and below
  (`ROOFBOUND_HERO_HEADROOM_PX`; collision is along x, the clip across is unchanged); flipRev 1 and the game icons are
  unchanged. Shots `bun scripts/shots/hero-size-shots.ts [--root=<main checkout> --tag=before]`
  (`screenshots/hero-size-nov-2026/`, 390×844, crops with the hit box outlined).
- **One ranking and one deal** (9 Nov 2026, B3 and B4 of `docs/audit-nov-2026/architecture.md`; no result, ranking,
  deal, score or stamp changed). *Ranking*: `src/lib/duel/ranking.ts` (`compareRank`, `placesOf`, `outcomeOf`: placing
  points on Placings rooms, then the total, then less time; level rows share a place, 1, 2, 2, 4) is the only order:
  scoring.ts `standings` (so the podium, awards, async boards, challenges, share text and device history) and
  `duelOutcome`, and daily.ts `rankBoard` (its finish-time and id order inside a shared place passed as `within`).
  ranking-identity-check (~15 s) proves 3,000 seeded rooms and 2,000 Daily boards give main's output exactly
  (`scripts/fixtures/ranking-identity.json.gz`, `scripts/ranking-identity-record.ts`). *Deal*: `generatePuzzle`
  (generate.server.ts) is the one place a deal is decided: the base stamps, then `DEAL_LAYERS` in order. Every check
  era switch (23 named pins and the pinned puzzleScoreRev) lives in `src/lib/duel/dealEra.ts`; the old `pinX(on)`
  functions are thin wrappers with the same arguments, return values and text rebuilds, so checks keep their effect.
  New code passes `DealOptions` (`generatePuzzle(type, context, { pins: ["preStandard"] })` or `withDealOptions`),
  which pins exactly those eras for the call and always restores them; `activeDealPins()` is empty for the live deal.
  **A new era switch goes in `DEAL_PINS`, never a module-level `let`.** The dealt signature (`dealtSignature(type)`,
  `LIVE_DEAL`, `src/lib/duel/dealSignature.ts`) is PRACTICE_STAMPS, the key practice bests and later ratings use.
  deal-identity-check (~6 min, quarters on shards b–e) proves every game's deal on 6 seeds, under each pin on 2, the
  explicit options and 16 whole rooms (round order, stamps and each round re-dealt in its context) against main (`scripts/fixtures/deal-identity.json.gz`, recorded on main 318fd42
  by `scripts/deal-identity-record.ts`; Lightbender's `generationMs`, its build time, is left out of the digest).
- **The round engine** (9 Nov 2026, B6 of `docs/audit-nov-2026/architecture.md`, `docs/round-engine/plan.md`; no deal,
  timing, grade, score, ranking or screen changed): `src/lib/round/` holds what rooms, async rooms (the Daily,
  challenges) and practice share about running a round: `dealRounds` / `dealOne` (defined beside `generatePuzzle` in generate.server.ts
  and imported from there: re-exporting them through `deal.server.ts` into app code mangles the built chunk's names), the window (`window.ts`; `asyncRoundWindow` / `asyncReceipt` re-export it), the receipt
  (`receipt.ts`: a room's phase, an async round's stored start, practice's seal), the trust rule (`trust.ts`: `room`, and
  `practice`, which passes a claim with no bound through unchanged), `gradeRound` (in `roomGrade.server.ts`;
  `gradeRoomAnswer` calls it), the stored columns (`result.ts` `resultColumns`) and the ranking's names (`rank.ts`). Each
  mode keeps its own flow, guards, events and data-layer writes in its server functions. **Wave 3's rated match plugs in
  here**; the phone half (`useRoundSession`, B6b) is still to come. round-engine-parity-check (~35 s, shard `e`;
  `CHECKS_FULL=1` ~2 min) runs main da93f5d's own code (`scripts/round-engine/legacy.ts`, proved byte for byte against
  git or by stored hashes; temporary, retired at the start of wave 3 with Joe's approval) beside the engine: deals in two
  fresh processes (`scripts/round-engine/deals.ts`), every receipt shape, grades, stored rows, windows and 2,000 ranked
  rooms.
- **Accounts backend** (10 Nov 2026, wave 1 train 1, `docs/accounts/README.md`; no gameplay, scoring, stamp or room
  flow change beyond the name check): an account is a `public.profiles` row on the device's own auth user
  (`supabase/migrations/20261110120000_accounts_profiles.sql`, **applied**). Sign-up links an email
  (`updateUser` + the 6-digit code, `verifyOtp` type `email_change`; Google through `linkIdentity`) to the guest's
  anonymous user, so the id and every row stay; signing in to an existing account on a phone with guest progress leaves
  the guest's rows on the guest id (`guestProgressFn` reports them). Server: `src/lib/account/account.server.ts` /
  `account.functions.ts`; phone plumbing `src/lib/account/auth.ts` (no screens); data `src/lib/data/profiles.server.ts`,
  `profileReads.ts`. RLS: own row only, updates to `colour` and `country` only; others see `public_profiles(uuid[])`
  (username, colour, player number, founding); a trigger holds date of birth, player number, founding and creation time
  (admin functions `accounts.admin_set_date_of_birth`, `accounts.admin_assign_player_one`, dashboard only, logged in
  `accounts.admin_log`). Player numbers from 2 (`profile_player_number_seq`), founding before 2027-01-26 00:00 UK
  (`accounts.is_founding`). Under 13: refused, nothing stored (`ageGate.ts` remembers on the phone 7 days); 13–17
  `accountAgeFlags`. **Names**: one module, `src/lib/names/` (`names.server.ts` checks, `reserved.ts` the one reserved
  list, `lookalike.ts`, `energyWords.ts`); usernames 3–16 `[A-Za-z0-9_]`, unique ignoring capitals, free change within 7
  days then every 90, released names held 30 days (`accounts.username_holds`); guest room names (16 code points, the
  shared `DISPLAY_NAME_MAX`, 14 before) refused on room create and join with three suggestions (`NameRefusedError`).
  Deletion: hidden at once, signed out everywhere, `accounts.run_daily_cleanup()` (pg_cron `account-cleanup` 03:41 UTC)
  removes it after 30 days, and guests (and half-finished sign-ups: email, no profile) 13 months after their last
  activity, through `accounts.forget_user` (rows re-keyed to a random id, names "Deleted player", the account's exact
  username scrubbed from `duels.tournament_history`, chat deleted, analytics `player_id` cleared); a brake (more than
  25 accounts or 500 guests due: nothing removed, a `cleanup_braked` line; `run_daily_cleanup(true)` by hand lifts it)
  and one `accounts.admin_log` line a run (approved by Joe, 10 Nov 2026). Switches
  `GOOGLE_SIGN_IN_ENABLED` / `APPLE_SIGN_IN_ENABLED` (`src/config/accountConfig.ts`) off. Events `sign_up_started`,
  `sign_up_completed`, `sign_in`, `sign_out`, `username_changed`, `account_deletion_requested`,
  `under_thirteen_refused` (`20261110120100_analytics_account_events.sql`). The harness's GoTrue stand-in serves
  `PUT /user`, `/otp`, `/verify`, `/logout` and `/admin/users/:id` (codes in `rest.mail`). accounts-check (~6 s, shard `e`, no
  browser).
- **First impressions** (wave 1, 10 Nov 2026; presentation and device storage only, no stamps, no server change;
  `docs/mockups/wave-1/README.md`): `EmptyState` (`@/design/components`, page and card layouts) with `Captain`
  (`@/design/art`: the approved `captain-joulz-ready` / `-win` SVGs, byte-for-byte copies in `public/art/`) on every
  empty list (Profile's Recent rooms and Your challenges, Tournaments' Your results and no public games), the
  not-found screens (`ErrorState`: the 404, room not found, challenge not found and an ended challenge link,
  `error_shown` code `challenge_ended`), the offline screen (`OfflineState`, "No signal"; OnlineOnly and the banner's
  behaviour unchanged) and the error boundary (`RouteErrorScreen` in `src/components/app/AppErrorScreen.tsx`:
  "That one’s on us", Refresh, Back home, `error_shown` code `page_error` or `chunk_load`, never the error's text).
  The first-open onboarding (`src/components/app/FirstOpen.tsx`, rules `src/lib/firstOpen.ts`) is behind
  `FIRST_OPEN_ONBOARDING` in `betaConfig.ts`, **false until wave 3** (off: nothing loads or is stored); on, a phone's
  first open on a tab page shows three swipeable screens once, Skip on each (`duelz-first-open:v1`). Wave 2's Friends
  and wave 4's Tournaments reuse `EmptyState`. first-impressions-check (~2 s, happy-dom) and
  first-impressions-screens-check (headless Chromium, ~4 min: 390×844, 375×667, desktop, iPhone 11 app); the screens
  are also in theme-check and no-wrap-check (`WAVE1_SCREENS` in `scripts/theme-screens.ts`, appended last).
- **Sign-up screens** (wave 1 train 2, 10 Nov 2026; `docs/accounts/README.md` "Sign-up screens", mockups S1–S6; no
  gameplay, scoring, stamp, timing or room-flow change): `/account` (`src/routes/account.tsx`) is a guest's sign-in and
  sign-up (`SignUpFlow`: sign in, email, inbox with the 6-digit code, username and all 32 colours with a live check and
  three suggestions, birthday with no age-limit text, welcome with "Founding Player #0042" and the approved badge
  `public/art/badges/founding-player.svg`, the sign-in warning from `guestProgressFn`, the under-13 message, the
  deletion cancel offer) or an account's Settings → Account (`AccountSettings`: username and when it may change,
  email, country, sign out, delete in two steps); Settings' first row opens it. "Save your progress"
  (rules `src/lib/account/saveProgress.ts`): the sheet after the first finished room, Daily or challenge, the pop-up once
  after the third if dismissed, never again; never over a round, its intro or reveal, or any result, podium, standings or
  share screen (Joe's decision): result screens only count the game (`FinishedGameCounter`, the prompt `pending` on the
  device) and the prompt shows on the next tab page, this visit or the next open (`SaveProgressSlot` in PhoneShell's
  `tabs`, `takePendingPrompt`); its three events go through
  `recordSaveProgressFn` (these three only, fixed words, `SAVE_PROGRESS_LIMIT`) after
  `20261110130000_analytics_save_progress_events.sql` (**applied**). `AccountGate` is the reusable
  "needs an account" gate for waves 2 and 4. Names: a signed-in player is seated under their username wherever a name
  is stored (`accountNameOf`, `src/lib/names/playerName.server.ts`: `insertPlayer`, `dailyStartFn`, the challenge
  calls), so lobby, standings, results, chat and share cards show it; guest name boxes take `GUEST_NAME_MAX` (16) and a
  refused name shows its three suggestions as chips. Account emails go only through `requestSignInEmailFn` /
  `requestSignUpEmailFn` (`requestEmailCode`, `src/lib/data/authEmail.server.ts`): 10 a network every 10 minutes
  (`IP_ACCOUNT_EMAIL_LIMIT`) and 5 an address every hour (`EMAIL_CODE_LIMIT`) through take_rate_limit, hashed keys
  only. The server-fn harness's `callServerFn` takes extra request headers (`cf-connecting-ip`). The server-fn harness's GoTrue stand-in also serves anonymous
  sign-in, token refresh and CORS for a browser. Checks: account-screens-check (~10 s, no browser),
  account-flow-check (Chromium, the whole email-code flow on the dev server against the harness, ~2 min), and
  `ACCOUNT_SCREENS` in `scripts/theme-screens.ts` (theme-check, no-wrap-check).
- **Safety** (wave 1 train 2, 10 Nov 2026, `docs/moderation.md`; no gameplay, scoring, stamp or room-flow change beyond
  refusing banned players and muted chat). *Bots*: Turnstile behind `TURNSTILE_SITE_KEY` (`src/config/safetyConfig.ts`,
  empty = off): guest creation and sign-in emails through Supabase Auth's own captcha (the phone sends `captchaToken`
  only while on), account sign-up's `completeSignUpFn` verified by our server (`src/lib/safety/turnstile.server.ts`,
  Worker secret `TURNSTILE_SECRET_KEY`); new guests 200 an hour per network through `take_rate_limit` in Auth's Before
  User Created hook (`public.before_user_created_guest_limit`, key = `addressKey`'s hash, purged after the hour;
  `NEW_GUEST_LIMIT`; fails open: no address or a failing count allows the guest and writes a `guest_limit_warning` line
  with the reason only). Other players' lobby names are buttons (celebrations-off.json re-recorded for that alone). *Chat*: rooms always type through the server's filter; `chatPolicy` (`src/lib/safety/chatPolicy.ts`)
  answers quick phrases for guests and under-18s where strangers meet (waves 3–4, `quickPhrases.ts`). *Reports*: two
  taps from a lobby name or a chat message (`ReportSheet`), `reportMessageFn` (reason optional) / `reportPlayerFn`,
  stored in `room_reports` with context through `insertRoomReport` → `file_room_report`; one per reporter per reported
  player per UK day counts. *Mute*: three different players' abusive-chat / offensive-name reports within 24 h mute
  chat and reactions 24 h (server-enforced, `CHAT_MUTED_MESSAGE`). *Joe*: schema `moderation` (unreachable from the
  API, the service role included): `report_queue`, `warn`, `force_rename`, `ban`, `unban`, `unmute`, `resolve`, every
  action in `moderation.actions` and a `moderation_action` event; banned players can't make or join rooms or chat
  (Practice keeps working); notices on open (`SafetyNotices`, skipped under automation unless
  `window.__DUELZ_ALLOW_SAFETY__`). *Retention*: `moderation.run_retention` (pg_cron `chat-retention`): chat after 90
  days unless reported, reports and actions after 2 years. Migrations `20261110150000_moderation.sql`,
  `20261110150100_chat_retention.sql`, `20261110150200_new_guest_limit.sql` (**applied**). The
  harness's GoTrue stand-in serves anonymous `POST /signup` with captcha (test secrets) and the hook (`rest.auth`).
  moderation-check (~5 s, shard `e`, PostgreSQL), moderation-ui-check (~3 s, happy-dom). The chat's message menu is drawn
  beside the chat sheet, a modal that turns pointer events off outside itself: the menu sets `pointer-events: auto`
  and the sheet's `ownLayers` keeps a tap there from closing it (fix-up after Joe's iPhone test: the reasons did nothing);
  chat-report-check (headless Chromium, ~2 min, `play21`) reports a message with a touch tap and a mouse click at
  390×844 and 375×667 through to a stored `room_reports` row.
- **Coins and items** (wave 2 train A, session A1, 10 Nov 2026, `docs/economy/README.md`; no gameplay, scoring, stamp
  or room-flow change; nothing paid, nothing shown): `public.catalogue_items` seeded from `docs/art/wave-2/catalogue.json`
  verbatim (110 items; `bun scripts/economy-catalogue-sql.ts` wrote `20261110160100_economy_catalogue.sql`; the table
  enforces shop-only prices by rarity, Legendary animated, exclusive = not from the shop; `public.catalogue_shop` is the one
  shop query), `public.coin_ledger` + `coin_wallets` (append-only lines, idempotency keys, the wallet locked per change so
  spends can't race below zero), consumables (`streak_freeze`, `ticket_score_attack`, `ticket_category_cup`), inventory,
  loadouts (`src/lib/economy/slots.ts` is the one slot config: 4 reaction slots) and the avatar builder's options
  (`public.avatar_options`: only each avatar's accent and scene background exist in docs/art/avatars/; features and
  accessories await Joe's lists). Accounts only; every new profile gets the 8 free card arts and the Plain frame (a trigger;
  existing accounts backfilled). No API role writes any of it: the server goes through the service-role `economy_*`
  functions (helpers `creditCoins`, `spendCoins`, `purchaseItem`, `grantItem`… in `src/lib/economy/economy.server.ts`,
  for later sessions), the phone through `economy.functions.ts` (`getCatalogue`, `getAvatarOptions`, `getMyWallet`,
  `getMyInventory`, `getMyLoadout`, `equip`, `setAvatar`, `getPublicCard`; types `src/lib/data/economy.ts`). Joe's tools
  in the unreachable `economy` schema (`grant_coins`, `adjust_coins`, `grant_item`, `remove_item`, `grant_consumable`,
  `account_summary`, logged in `economy.admin_log`). **A new reason is an INSERT into `public.economy_reasons` in a new
  migration.** Events `coins_credited`, `coins_spent`, `item_granted`, `item_equipped`. Migrations
  `20261110160000_economy.sql`, `20261110160100_economy_catalogue.sql` (**applied**). economy-check
  (~8 s, shard `e`, PostgreSQL), economy-neutral-check (~1 s: no scoring, grading, replay, matchmaking or timing code
  reaches an economy module).
- **Navigation and identity screens** (wave 2 train A, session A2, 10 Nov 2026; presentation, device storage and
  analytics only, no gameplay, scoring, stamp or room-flow change): *Five tabs*: `TABS` (`src/design/components/TabBar.tsx`)
  is Play · Practice · Tournaments · Shop · Profile; `tabsFor(shop)` draws the Shop only where the **Shop switch** is on
  (`src/config/shopConfig.ts`: `SHOP_TAB_ENABLED` false until Season 1; meanwhile only the testers on `shop.testers`
  see it, wave 2 D1, the one list; `useShopOn` in `src/lib/identity/shopSwitch.ts`, from the cached account at first paint); everyone else keeps
  today's four tabs (app-shell-check's four-tab assertions hold). `/shop` (`src/routes/shop.tsx`): Shop · Pass · Plus, the
  Shop part's Featured · Daily · Coins, each a calm "opening soon" card (no prices, items or countdown); a device the
  switch is off for is sent to Play. The header's coin counter (`CoinCounter`, also the desktop rail) shows an account's
  getMyWallet() balance where the switch is on, a tap opening Shop > Coins; never for guests. *The player card*
  (`src/design/identity/`, `PlayerCard`): the card art, frame and name colour drawn from the approved item sources
  (`docs/art/wave-2/items`) cut by `bun scripts/player-card-art.ts [--check]` into `playerCardArt.data.ts` (with the 32
  avatars from `docs/art/avatars/svg`, their main colour a template; Silkscreen self-hosted for Electric Orange); the pill
  shows the player number (#0001) or "Guest" until wave 3's rating; guests keep colour plus initial; new accounts start as
  Captain Joulz in their colour; ids unique per card; every motion stops under prefers-reduced-motion (the sources' own
  rules, scoped `.pcard`). **Re-run player-card-art.ts after an item's source changes.** *Profile*: the card, Customise
  card and "Your Joulz Rating arrives with rated play." (`src/components/identity/ProfileCard.tsx`) above the existing
  sections; no rating, mastery stars, practice challenges, badges, titles or trophy cabinet until their waves. A guest's
  Customise opens the save-your-progress sheet (`SaveProgressOffer`, no prompt record or prompt event). *Customise*
  (`src/routes/customise.tsx`, accounts only): Avatar (32 avatars, 32 colours, builder rows with a real choice, 10 gems
  locked, owned finishes / accessory item / special edition), Card (owned card arts, frames, name colours; locked ones say where they come from, shop items hidden
  while the switch is off; rules in `src/lib/identity/customise.ts`), Badges and title (empty until C2); Save goes through
  A1's equip() / setAvatar(), a refusal shows A1's message and leaves the card as it was. **All server access goes through
  `src/lib/identity/backend.ts`** (A1's calls, `{ data }` arguments, fitted by `normalise*`; bound in `a1Binding.ts` to
  `src/lib/economy/economy.functions.ts`). The avatar builder's accent, feature, accessory and background rows draw only
  where getAvatarOptions gives an avatar more than one choice (`optionRows`; none today: one accent and background each,
  no features or accessories in docs/art/avatars). Events `profile_viewed`, `customise_opened`,
  `equip_refused` (slot, reason) through `recordIdentityEventFn` (`IDENTITY_EVENT_LIMIT`), migration
  `20261110200000_analytics_identity_events.sql` (**applied**; it adds to the list it reads from the
  table). Checks: identity-screens-check (~5 s, happy-dom, A1 stood in by `setIdentityBackend`) and identity-motion-check
  (headless Chromium: every item against its approved PNG, no animation under reduced motion).
- **Game skins and world themes** (wave 2 E1, 11 Nov 2026, `docs/skins.md`; display only, no stamps, no gameplay,
  deal or scoring change): the 20 game skins, 3 card backs and 4 world themes of `docs/art/wave-2/items/game-skin/`,
  `card-back/` and `world-theme/` in Cue Ball, Crazy Golf, Curl Champ, Apex, Top Bins and Full House (Free Cell has no
  skins: its deal is face up). `src/lib/arcade/skins/` (`look.ts`:
  `GameLook`, `NO_LOOK`, the ids, the 3:1 contrast helpers; `motion.renderer.ts`: `skinTime()`, still under Reduce
  Motion, the only Reduce Motion read; one `<game>.skins.ts`
  each, `ballArt.ts` for the round balls). Each renderer takes an optional look on its public draw calls for the length
  of the call only, so replays, reveals, demos, tiles and ghosts draw the default; scenes come from `…SceneFor(look)`.
  The live stages alone pass the player's own equipped look (`src/lib/skins/equipped.ts` `useGameLookRef`, fed by
  `src/lib/identity/gameLooks.ts` from A1's loadout through the identity backend's `gameLooks`). *Card backs* (Joe, 11
  Nov 2026): one account slot `card-back` (ids `card-back.royal-damask`, `.holo-foil`, `.neon`; `CARD_BACK_IDS`,
  `CARD_BACK_GAMES`), drawn on Full House's deck behind Next card; migration `20261112090000_card_back_slot.sql` moved
  the three Free Cell skins with their owners and loadouts (old ids in `public.catalogue_renamed`, never re-inserted).
  *Replays and ghosts*: each result stores its player's equipped look (`round_results.look`, `async_results.look`,
  filled by database triggers from the loadout, never by the phone; `20261112090100_result_looks.sql`; Play again's
  archive keeps it, `20261112090200_archive_result_look.sql`); replays draw
  the player's skin and back in the viewer's own world (`lookFromStored`, `playerLookIn`), Apex's ghosts their owners'
  paints (`roomGameLooksFn` → `room_game_looks`, `setRaceGhostSkins`). Nothing grades, scores, ranks or deals from a
  look. Checks: skins-default-check (56 frames identical to digests recorded on main before the hook,
  `scripts/fixtures/skins-default-frames.json`, never re-record), skins-check (catalogue, renders, contrast, sizes,
  Reduce Motion, ownership, Full House's deck against `scripts/fixtures/skins-deck-frames.json`, recorded on main),
  skins-replay-check (28 recorded runs in every look, identical scores; `scripts/fixtures/skins-replay-runs.json`),
  skins-db-check (the two migrations and the ghost function on a local PostgreSQL, shard `e`). **A change to one of these renderers must keep
  skins-default-check green; a new skin goes in look.ts's ids and its game's `.skins.ts`.** *Equipping* (12 Nov 2026): Customise's
  **Games** tab (card back, then each game's skin and world theme; owned items only, the default first, pictures from
  `public/looks/`, `bun scripts/look-previews.ts [--check]`; saved through A1's `equip()`, `saveSlot`'s `EquipSlot`);
  the stages' look source now reads `normaliseLoadout(…).gameLooks` (it read a field A1 never sends, so live games drew
  the default until then). customise-looks-check (happy-dom) and customise-looks-db-check (PostgreSQL, shard `e`).
- **Phone notifications** (wave 2 train B, session B2, 11 Nov 2026, `docs/push-notifications.md`; no gameplay, scoring,
  stamp, timing or room-flow change): standard web push with Joulz's own VAPID keys, no package (RFC 8291 / 8292 in
  WebCrypto, `src/lib/push/webPush.server.ts`). **Off until Joe sets `PUSH_PUBLIC_KEY`** (`src/config/pushConfig.ts`) and the
  Worker secret `VAPID_PRIVATE_KEY`: nothing asks, subscribes or sends, and no settings panel shows. Six events
  (`PUSH_EVENTS` in `src/lib/push/rules.ts`), decided and sent only in `notify.server.ts`: friend request, friend accepted,
  friend challenge and room invite from B1's `friend_events` (`dispatchFriendEvents`, each claimed once through
  `push_claim_friend_events`; run right after B1's change, `notifySoon` in friends.server.ts, and every 5 minutes),
  tournament starting (exists; nothing sends it until wave 4) and the Daily streak reminder (19:00–20:59 UK, C2's
  `dailyStreakFor` streak ≥ 1 with today's Daily not played). Schedules are the Worker's own **Cron Triggers**: nitro
  scheduled tasks in `vite.config.ts` (`src/lib/push/tasks/`, `*/5 * * * *` friend sweep, `41 * * * *` reminder), written
  into wrangler.json's `triggers.crons` by the build. A switch per event under a master switch (Settings → Notifications),
  at most 3 a day (room invites apart), none 22:00–08:00 on the device's clock (its IANA zone, sent on subscribe and each
  open) except a fresh room invite; held-back ones are dropped. The ask: never on first open, at a useful moment
  (`notePushMoment`: a friend request sent or waiting, a finished Daily), on the next tab page (`NotificationAskSlot`), 30
  days after a decline; an iPhone in Safari gets the Home Screen how-to. Accounts only (rows hang off `profiles`); sign-out
  removes the device (`forgetPushOnSignOut`), a 404/410 from the push service removes it, a deletion request removes all.
  The `push` / `notificationclick` listeners (`src/lib/push/sw.push.js`) are appended to the offline worker by swPlugin; the
  offline worker itself is unchanged. Migration `20261112060000_push_notifications.sql` (after C2's and B1's; **not applied
  until merged**). Events `notification_opt_in`, `notification_sent`, `notification_opened`. push-notifications-check (~5 s,
  shard `e`). **On for testers only since 11 Nov 2026**: `PUSH_PUBLIC_KEY` set, the secret `VAPID_PRIVATE_KEY` added;
  while `PUSH_FOR_EVERYONE` is false only player numbers in `PUSH_TESTERS` (`[1, 2]`) get the ask and the panel, the
  server refuses anyone else's subscription and sends to nobody else (`pushForPlayer`, `audience.server.ts`, from the
  player's own profile row); set `PUSH_FOR_EVERYONE` to true to open it to every account (guests never).
  push-testers-check (~5 s, shard `e`).
- **Friends** (wave 2 train B, session B1, 11 Nov 2026, `docs/friends.md`; no gameplay, scoring, stamp or room-flow
  change beyond Invite to room): accounts only (`/friends`, `src/routes/friends.tsx`, screens
  `src/components/friends/FriendsScreens.tsx`; Profile's Friends button carries the waiting-requests badge, a guest gets
  the save-your-progress sheet). Migration `20261111230000_friends.sql` (**not applied until merged**): friendships,
  requests (phones never read a status, so a decline is never told), blocks, invite links, "Show when I'm online"
  (null = on for adults, off for under-18s), presence (the app's heartbeat, `FriendsPresence` in the root, accounts
  only) and `friend_events`, the outbox B2 turns into phone notifications (`friend_request_received`,
  `friend_request_accepted`, `friend_challenge_received`, `room_invite_received`); every rule also in SQL on
  service-role functions (`friends_*`), through `src/lib/data/friends.server.ts` and `src/lib/friends/friends.server.ts`.
  Search is for adults and never returns an under-18 account; invite links work for everyone (a guest goes through
  sign-up first, the token kept as `duelz-friend-invite:v1`). Block removes the friendship and stops requests, invites,
  challenges, search, profiles and status both ways. Reports from a profile go through wave 1's `file_room_report` with
  no room (`room_reports.duel_id` now nullable). Limits: 20 requests an hour, 200 friends. Chat: `chatPolicy(context,
  player, { friends: true })` types for friends, under-18s included; strangers unchanged. Analytics `friend_request_sent`,
  `friend_added`, `friend_removed`, `friend_blocked` (`20261111230100_analytics_friend_events.sql`). The Friendly badge
  (5 friends) through C2's `awardBadge` when a friendship is made (`awardFriendly`). friends-check (~5 s,
  PostgreSQL, shard `e`), friends-ui-check (~3 s, happy-dom). Cards (11 Nov 2026, Joe's rule: a player's card, avatar and frame show wherever
  they appear): rows draw `MiniCard` (`@/design/identity`), a friend's profile their full `PlayerCard`, from the `look`
  the server adds for the whole list at once (`cardLooksFor`, 100 ids a read); blocked players and guests show no card.
  The Friends screens are in theme-check and no-wrap-check (`FRIENDS_SCREENS`), and no-wrap-check fails on a switch
  row whose text runs under its switch.
- **Badges, titles and the account rewards** (wave 2 train C, session C2, 11 Nov 2026, `docs/badges/README.md`; no
  gameplay, scoring, stamp or timing change): the 54 badges and their rules are Joe's approved catalogue,
  **`docs/badges/catalogue.md`**, in one list, `src/lib/badges/catalogue.ts` (with the 32 titles; seeded by
  `20261111220000_badges_titles.sql`, after C1a's `20261111101500` and C1b's `20261111130000`, **not applied until
  merged**). Each is `earnable` (16: a rule in
  `rules.server.ts` read from stored facts, `public.badge_facts` plus the Daily record, or Friendly, which B1 awards
  through `badge_award`; First Star, All-Rounder and Gem Hunter read C1a's stars and gems, also checked from C1a's
  `onCounted` hook; the challenge badges count C1b's completed challenges) or `waits` (38: rated play, all stars,
  Hard challenges, Daily boards, tournaments); only earnable ones can be awarded (`badge_award`, idempotent, a
  Legendary's 250 coins once, key `badge_reward:<slug>`). Practice counts only from C1a's fresh start
  (`practice_progress_start`). `settleAccountRewards` pays the 1,000-coin sign-up reward (key
  `signup_reward:<user id>`) and a Founding Player's badge, 250 and Founding frame, from `syncMyBadges` (after sign-up
  and on tab pages, retried on the next tab page after a failure, awaited by the coin counter; never inside
  `completeSignUpFn`); the migration backfills existing accounts under the same keys. One title (Rookie by default)
  and up to three earned badges on the card (`PlayerCard` `title` / `badges`); Profile's collection shows every badge
  with its rule and, locked, its progress ("4 of 7 days"); the badge-earned moment is drawn only on tab pages. The
  Daily streak is the server's (`dailyStreak.ts`, `dailyStreak.server.ts`, the device rule exactly; streak freezes used
  automatically for a covered gap, `daily_streak_freezes`), read by Profile, the Play tab, the aside and the Daily
  screens (`useDailyRecord`, the device's record until the server answers). Events `badge_earned`, `title_equipped`.
  badges-check (~15 s, shard `e`, PostgreSQL), badges-screens-check (~5 s, happy-dom). **A new badge rule**: a
  migration flipping its row, the catalogue and catalogue.md lines, a `BADGE_RULES` entry and an earn / miss test.
- **Stars and bests on accounts** (wave 2 train C, session C1a, 11 Nov 2026, `docs/practice-progress.md`; no gameplay,
  scoring, grading, stamp or timing change): every graded practice run's row in `practice_plays` also stores the
  server's own graded extra as `breakdown` (the same shape round_results.extra holds) and its `level` (NULL = Classic;
  every run is Classic until wave 3.5), written in `gradePracticeRun` through `recordPracticePlay`'s progress input
  (`insertPracticePlayWithBreakdown`), then counted once by `public.practice_record_play(play id)` into
  `public.practice_progress` (per player, game and level: the best, and the star for 175+ on Easy, Classic or Hard;
  Expert's crown is wave 3.5; a star once earned is kept). Never counted: the intro example, a run the server replay
  flagged, a play with no player and any run graded before the fresh start (`public.practice_progress_start`, the
  migration's own moment; nothing is deleted). Rules in `src/lib/practice/progressRules.ts` (`STAR_SCORE` 175,
  `STAR_TOTAL_MAX` 276, `GEM_THRESHOLDS`: Amber 10 … Diamond 250, the same in the migration). Gems: the star total
  unlocks A1's `gem_unlocks` (accounts only; a guest's stars unlock them on sign-up through the profile trigger), so
  setAvatar accepts unlocked gems and refuses locked ones; Customise's picker shows "Unlocks at N stars" on locked
  ones. The grade answers `progress` (`PracticeRunProgress`); the phone reads the player's view through
  `getMyPracticeProgressFn` (`src/lib/practice/progress.functions.ts`) into memory only (`useProgress.ts`, refetched
  when the player changes), so Practice's rows and total, the intro, the reveal's best and "Star earned", Profile's
  Mastery stars and Practice bests and the Play tab's Warm up are the same on every device; offline runs count once
  `practiceGradeQueuedFn` grades them. The device's old bests and goals record are cleared once (`deviceFreshStart.ts`,
  `duelz-practice-fresh:v1`); the old 120 / 160 / 190 module (`practiceGoals.ts`) stays, unused for stars; the
  challenge ticks stay on the device until C1b. A one-time note ("Stars and challenges have had a refresh…", once
  per player and only to players who existed before the fresh start, `practice_refresh_note_due`). Practice's footer:
  accounts "Stars and bests are saved to your account.", guests "Save your progress to keep your stars on any phone"
  (the save-your-progress sheet). A display-only copy of the server's last answer (`progressCache.ts`,
  `duelz-practice-view:v1`, under the session's auth id) shows stars and bests when Practice opens offline after a
  restart, until the server answers; never sent or trusted (progress-cache-check). Practice packs: 100 an hour per
  network (`IP_PRACTICE_PACK_LIMIT`, 20 before 11 Nov 2026). Events `star_earned`, `best_set` (game, props.level) and
  `gem_unlocked` (props.gem), no mode. No API role writes any of it, the service role included (only the functions).
  Migration `20261111101500_practice_progress.sql` (**not applied until merged**). practice-progress-check (~15 s,
  PostgreSQL, no browser); offline-check's production server runs on the server-fn harness's PostgreSQL and REST
  stand-in (each browser context its own guest and network address), proving only confirmed runs count.
- **Practice challenges** (wave 2 train C, session C1b, 11 Nov 2026; `docs/challenges/catalogue.md`, the live catalogue,
  written by `bun scripts/challenge-catalogue-doc.ts [--check]`; no gameplay, scoring, stamp, timing or deal change): 261
  challenges over the 92 active games in one data file, `src/lib/duel/practiceChallenges.data.ts` (217 Classic live;
  30 Hard and 14 Expert switched off until wave 3.5 deals levels, `LIVE_CHALLENGE_LEVELS`). The one checker,
  `evaluateChallenge` (`practiceChallenges.ts`), reads only the server's graded result (score, isCorrect, reactionAvgMs,
  the stored extra, its reveal lines and tiles); `src/lib/challenges/challenges.server.ts` runs it in practice's
  grading on each play C1a counts (`gradePracticeRun`'s `onCounted`, online and synced offline runs, read back from
  the play's stored `breakdown` and `level` by `readPracticePlayBreakdown`; never the intro example, a flagged run, a
  play before the fresh start, rooms, the Daily or friend challenges) and stores each player's best value and completion in `public.practice_challenge_progress` (guests too),
  written only by the service-role `challenge_record` / `challenge_pay_due` / `challenge_first_run`
  (`supabase/migrations/20261111130000_practice_challenges.sql`, **not applied until merged**; data layer
  `src/lib/data/practiceChallenges.server.ts`). 17 Classic pay 100 coins (13 Hard 100 and 9 Expert 250 once live)
  through A1's ledger, reason `challenge_reward`, key `challenge_reward:<id>`, once per account, and only on the player's
  first graded run of that deal (`public.practice_challenge_deals`, the sealed token's SHA-256, `challenge_first_run`;
  a retry can still complete challenges that pay nothing; no key fails closed); a guest's are paid at sign-up
  (`completeSignUpFn`), or the next graded run or list read. The other 222 show no reward; the list says "Every
  challenge counts towards your Challenger badges." (Joe, 11 Nov 2026). The list (`PracticeChallenges`, done from the server
  alone, `getMyChallengesFn`, `useServerChallenges`), Profile's section (`ProfileChallenges`) and the small completion
  moment (`ChallengeMoments`, queued on the device, drawn only on the Practice list, never over a round, reveal or
  result). Six stored facts (display data only, grade.ts): Heave `goldHome` and Spacewalk `closeCalls`, `noStop` /
  `streakPts` were already stored; added Slice `goldenSliced` / `goldenDealt` (sliceRev 11+), Meteor `goldStars` /
  `goldStarsDealt` (snakeRev 12) and Five Hands `bestColumnPoints` (fiveHandsRev 3, `fiveHandsBestColumnPoints` in
  cards.ts). Event `challenge_completed`. Checks: practice-goals-check (the catalogue, and section 7: every number in
  every goal against the live game, `scripts/practice-challenge-numbers.ts`), practice-challenges-check (~40 s, shard
  `e`: real graded runs `scripts/fixtures/practice-challenges-runs.json.gz` by `practice-challenges-record.ts`, meets
  and falls short for all 261, speed goals against the grader, the facts, coins and roles on PostgreSQL) and
  practice-challenge-fit-check (headless Chromium: every goal whole at 320 and 375 px). **A retune that moves a goal's
  number fails practice-goals-check: change the goal's text and number in the data file and re-run the doc script.**
- **Friends** (wave 2 train B, session B1, 11 Nov 2026, `docs/friends.md`; no gameplay, scoring, stamp or room-flow
  change beyond Invite to room): accounts only (`/friends`, `src/routes/friends.tsx`, screens
  `src/components/friends/FriendsScreens.tsx`; Profile's Friends button carries the waiting-requests badge, a guest gets
  the save-your-progress sheet). Migration `20261111230000_friends.sql` (**not applied until merged**): friendships,
  requests (phones never read a status, so a decline is never told), blocks, invite links, "Show when I'm online"
  (null = on for adults, off for under-18s), presence (the app's heartbeat, `FriendsPresence` in the root, accounts
  only) and `friend_events`, the outbox B2 turns into phone notifications (`friend_request_received`,
  `friend_request_accepted`, `friend_challenge_received`, `room_invite_received`); every rule also in SQL on
  service-role functions (`friends_*`), through `src/lib/data/friends.server.ts` and `src/lib/friends/friends.server.ts`.
  Search is for adults and never returns an under-18 account; invite links work for everyone (a guest goes through
  sign-up first, the token kept as `duelz-friend-invite:v1`). Block removes the friendship and stops requests, invites,
  challenges, search, profiles and status both ways. Reports from a profile go through wave 1's `file_room_report` with
  no room (`room_reports.duel_id` now nullable). Limits: 20 requests an hour, 200 friends. Chat: `chatPolicy(context,
  player, { friends: true })` types for friends, under-18s included; strangers unchanged. Analytics `friend_request_sent`,
  `friend_added`, `friend_removed`, `friend_blocked` (`20261111230100_analytics_friend_events.sql`). friends-check (~5 s,
  PostgreSQL, shard `e`), friends-ui-check (~3 s, happy-dom).
- **Leaderboards** (wave 4, session W4a, 11 Nov 2026, `docs/leaderboards.md`; no gameplay, scoring, stamp, rating or
  deal change): rating boards (`/leaderboards`: Joulz Rating, Puzzles, Arcade; global, country, friends; this season or
  all-time peak; pages of 50 to the top 500, your row pinned; "Top 500 #n" with mockup 03's emblem from W3a's tier),
  category boards ("Top Logic players", Profile) and the Daily top 100 (`/daily-board`: accounts only, each account's
  one finished attempt, accounts 24 hours old, never a flagged run; ties to the faster time, `ranking.ts`'s order;
  earlier days kept, final 30 minutes after the close). Stored snapshots refreshed every 5 minutes by pg_cron and by the
  Worker's Cron Trigger `leaderboards:refresh` (`public.leaderboard_refresh`, an advisory lock, so twice is harmless),
  never per request; nothing readable or writable by anon or authenticated. Privacy:
  under-18s "Hidden player" by default on global and country boards (ranks unchanged), always visible to friends,
  "Show me on leaderboards" (Settings → Account) both ways. Players' cards (Joe's rule, 11 Nov 2026): every visible
  row is A2's nameplate strip (`CardStrip`: card art band, frame, avatar, name colour, W3a's tier emblem, C2's badges; in
  the name area only, never behind places or scores), a tap opens the full card (`CardSheet`), the top 3 show as full
  cards above the rows (`BoardPodium`, 1st in the middle from 700 px), all carried by the board's own call (the SQL's
  `pid` and `tier` for the server alone, `20261115100400_leaderboard_cards.sql`); hidden players keep no card.
  Daily Champion (100+ players) and Daily Top 100 (500+)
  earnable (C2's rules; badges-check's counts updated with Joe's approval of 11 Nov 2026: 31 earnable, 23 waiting with
  W3a's 13). The rating boards read W3a's ratings through `leaderboards.rating_source()`, bound by
  `20261115100300_leaderboards_rating_source.sql` (`rated_profiles.joulz` / `shown_tier`, `rated_ratings`; this season =
  the current rating, peak from the stored match history). Migrations `20261115100000_leaderboards.sql`,
  `20261115100100_daily_board_badges.sql`, `20261115100200_analytics_leaderboard_events.sql`, `…100300`, `…100400`
  (**not applied until merged**). Events `leaderboard_viewed`,
  `daily_board_viewed`. leaderboards-check (~30 s, shard `e`, PostgreSQL: the real engine, the cron run twice),
  leaderboards-ui-check (~2 s, happy-dom); the screens in theme-check and no-wrap-check (`LEADERBOARD_SCREENS`). **The nameplate** (12 Nov 2026, `docs/nameplate.md`): the one way to draw a player in a row, `NameplateStrip` / `NameplateSheet` / `useNameplateSheet` / `nameplateOpens` in `@/design/identity` (a `NameplatePlayer`: `card`, `plain` colour and initial, `hidden` a plain neutral disc and "Hidden player", nothing to open), fed by `nameplatesFor` (`src/lib/identity/nameplates.server.ts`, on `publicCardsFor` and `cardBadgesFor`) in the list's own call; W4b's tournament boards and W4c's brackets use it.
- **Stage 7, leaderboards and tiers** (30 Nov – 4 Dec 2026; `docs/leaderboards.md` "Stage 7 at a glance": what each PR
  did, its checks and shots, and what's left): before the beta PRs 1–4, 6 and 7 (the entries below); PR 5, per-game
  boards, after it. Every Stage 7 screen, dark and light at 375×667 and 390×844: `screenshots/stage7-review/`. Left
  over: StageBackdrop behind the boards (a small swap; the promotion already uses it), the hill's analytics event and
  `hill.crowned` sound. **No name is ever cut with
  "…"** (Joe, 4 Dec 2026): board names shrink to fit (10 px floor), then take two lines (`useFitName`, `FitName` and
  the `fitName` prop on `NameplateStrip` / `PlayerCard` in `@/design/identity`; `docs/leaderboards.md` "Names never
  cut"); names-fit-check (Chromium, sixths on play22–play25) proves every Stage 7 screen at 375 and 390 px. Every board row of
  a visible account shows their 60 px card band (stage 6's `PlayerBand` through `RowBand` in `BoardList.tsx`): place |
  band | score, no row box; no-card and hidden rows keep the disc; names shrink to 10 px, then break once at a natural
  point (`breaks="natural"`, `nameBreakParts` in `card/FitName.tsx`), never mid-word; badges only on the opened card
  (`docs/leaderboards.md` "The card band on every row").
- **Boards open on you** (Stage 7 PR 1, 1 Dec 2026, `docs/leaderboards.md` "Opening on you"; no gameplay, scoring,
  stamp, rating or deal change): rating boards open on your row with 5 above and 5 below and the gap ("13 to pass
  8th"), a small top 3 above, slim 46 px rows (stage 6's `PlayerDisc` in `RowChip`; today's background until stage 4's
  StageBackdrop), "Top of the board" for the full-card podium and pages of 50, "Back to you". Scopes
  Friends, Country, Global (`SCOPE_ORDER`; accounts open on Friends, guests on Global, never switching on their own;
  an "Add friends" panel for three or fewer). `aroundBoardFn` → `public.leaderboard_around` (migration
  `20261201100000_leaderboard_around.sql`, read-only, service role only; **not applied until merged**); with no row of
  your own, or no such read, the board opens at the top. leaderboards-around-check (PostgreSQL, shard `e`),
  leaderboards-around-ui-check (happy-dom), screens `scripts/screens/leaderboards-s7.ts`.
- **Daily boards open on you** (Stage 7 PR 2, 3 Dec 2026, `docs/leaderboards.md` "The Daily board, opened on you"; no
  gameplay, scoring, stamp or deal change): chips Friends, Top 100, Around you (`DAILY_VIEWS`); a placed player opens
  on Around you (5 above, 5 below, the gap, the small top 3, "1,412th of 7,318 · top 20%"), otherwise the Top 100 as
  before; a headed Place / Player / Score / Time column over every Daily list (`ColumnHead`); yesterday's winner for 24
  hours after their board froze (`YesterdayStrip`; joint winners named, a hidden winner "Hidden player").
  `dailyAroundBoardFn` → `public.daily_board_around` and `public.daily_board_yesterday` (migration
  `20261203100000_daily_board_around.sql`, read-only, service role only; **not applied until merged**).
  Joint winners that don't fit read "Name and 2 others" (all their cards in `WinnersSheet` on a tap); on a tight row the
  name comes first: `CardStrip` drops its badges (last first), then its tier emblem (docs/nameplate.md).
  leaderboards-daily-around-check (PostgreSQL, shard `e`), leaderboards-daily-around-ui-check (happy-dom),
  leaderboards-daily-fit-check (Chromium, 390×844 and 375×667, dark and light), screens
  `scripts/screens/leaderboards-s7-daily.ts`.
- **Tier moments** (Stage 7 PR 3, 4 Dec 2026, `docs/leaderboards.md` "Tier moments"; display, device storage and sound
  slots only, no rating or server change): the Daily's top three drawn once (podium only, rows from 4th, `podiumCount`);
  the sealed emblem while placing (`UnplacedEmblem`, never "?"); `tierMove` (`tierDisplay.ts`) on the settle answer's
  tier before and after: a new tier gets the full-screen promotion (`TierMoment.tsx`, once per match through
  `duelz-tier-moment:v1`, the finished frame under reduced motion or Battery saver), a division up one line, a tier down
  the kind panel (no red, never "demoted", the way back and the season peak), the grace's last match named. Tier words
  only from `src/lib/words/tiers.ts`. Sound slots `rated.promote`, `.promoteSweep`, `.divisionUp`, `.demote`.
  rated-screens-check; screens `scripts/screens/rated-s7.ts`.
- **Category boards** (Stage 7 PR 4, 4 Dec 2026, `docs/leaderboards.md` "Category boards"; display only, no rating or
  server change): each category board opens with a band in its `--category-*` token fading into the page, "Logic · this
  season", and its 1st player's card with "1st in Logic · 1,912" (`CategoryLead`, BoardList.tsx; replacing the small top
  3 when opened on you, the band's title only over the top view's podium; a hidden 1st "Hidden player", no card). The
  phone's board picker sheet scrolls (`.jz-sheet .lb-options`). leaderboards-around-ui-check section 7; screens
  `scripts/screens/leaderboards-s7-category.ts`.
- **King of the Hill** (Stage 7 PR 6, 4 Dec 2026, `docs/leaderboards.md` "King of the Hill"; no gameplay, scoring,
  stamp, rating or level change): one hill per live game with an Expert level, each UK week (Monday to Monday), weekly
  only; accounts only; order highest score, then fastest finish, then earliest. Every player plays one shared hill deal
  (`weekHillDeal`, `src/lib/leaderboards/hills.server.ts`: dealt once at Expert from `hillSeed`, stored in
  `public.hill_deals`), asked for with `practiceGenerateFn({ type, hill: true })` and sealed with its hill mark
  (`__hill`, `<game>@<week>`, inside the seal only). Practice's grading records a hill run from the play's stored row
  (`public.hill_record_run`; `hillRule`: arcade games but the card games their best run, puzzles and card games the first
  try only); guests, flagged runs, the intro example and runs after the week never count. The king shows only
  on the game's page, never on the Games tiles (Joe, 4 Dec 2026): the hill at the page's bottom (`HillPanel`,
  `hillBoardFn`: the king's row leads its board with their card band and a crown, then 2nd to 5th with times, your
  best, the tie-break), and after a hill run,
  Back to the game page, which opens the hill with what the run did (`HillRunLine`; never on the reveal; a guest whose run
  would have taken it is offered Save your progress). Names in the hill's rows fit, never "…"
  (`useFitName` in `@/design/identity`: drop the emblem, shrink to 10 px, then two lines). Rows through `leaderboards.row_json` (under-18s hidden). Weeks
  older than 8 purged (pg_cron `hills-purge`). Migration `20261204100000_hills.sql` (**not applied until merged**).
  hills-check (PostgreSQL, shard `e`), hills-ui-check (happy-dom); screens `scripts/screens/leaderboards-s7-hills.ts`.
- **One identity everywhere** (13 Nov 2026, `docs/nameplate.md` "Rooms"; presentation, room data reads and device
  storage only, no gameplay, scoring, stamp, timing or deal change): rooms draw every player with the shared pieces only
  (`NameplateStrip` rows, the full `PlayerCard` on tap and on the podium and two-player final, `MiniCard` in chat, awards
  and the reveal's "who's in"), wired by `src/components/duel/RoomPlayer.tsx` (`RoomCardsHost` round the room route,
  `usePublishRoomCards`, `RoomPlayerName`, `PodiumCards`, `RoomMiniCard`). Cards come in ONE batched read per room,
  `roomCardsFn` (`src/lib/identity/roomCards.functions.ts`, seated callers only, keyed by seat, never an account id;
  `platesFor` with `audience: "room"`), again only when someone joins (`useRoomCards`); `cardIdOf(seat)` is the one place
  the cards path reads a seat's player id. Inside their own room everyone shows as usual (an under-18 with their card);
  outside it the list audience hides under-18s, opted-out adults and accounts waiting for deletion. Profile's "Your look"
  is retired (guests pick a room colour in the lobby, remembered for the next room; accounts in Customise); the old
  public Daily board is gone for the Daily top 100 (`DailyYou` keeps your own line; `dailyBoardFn` answers only the
  caller's row, `ownDailyLine`); the LiveTag's text is `--jz-bg` on its red (≥ 4.5:1). identity-everywhere-check (~10 s,
  shard `e`, PostgreSQL + happy-dom); the screens are `ROOM_IDENTITY_SCREENS` in theme-check and no-wrap-check, drawn at
  every size (`sizes: ALL_SIZES`).
- **Rated matchmaking** (wave 3 W3b, 11 Nov 2026, `docs/rated/matchmaking-interface.md`; no gameplay, scoring, stamp or
  deal change): the queue (same format and choice only; ±50 widening by 50 every 2 s to ±200, a recorded run from 8 s;
  placement players live only with placement players, else a beginner's run at 8 s), live and recorded rated matches as ordinary rooms the server makes already
  started (Classic, `dealRoomRounds` from the room picks; a recorded match copies the run's own stored puzzles), the
  opponent's score hidden for each game's final 20 % (on the server), settling once into W3a's `recordRatedMatch`
  (`ratingsAdapter.server.ts`; unbound until W3a's `ratings.server.ts` lands), rematch within 8 s, wave 1's stranger
  chat in rated rooms. Rules `src/lib/rated/matchmaking.ts`, flow `rated.server.ts`, functions `rated.functions.ts`,
  data `src/lib/data/rated.server.ts`, tables `mm_*` (`20261114200000_matchmaking.sql`). Switches: `RATED_PLAY_FOR_EVERYONE`
  (`src/config/ratedConfig.ts`, testers on `shop.testers` only while false; true opens it to everyone, guests included
  with no sign-up, seated under a generated energy name with a Guest tag, `guestName.server.ts`, never a typed name) and
  the formats / choices in
  `src/config/matchmakingConfig.ts` (only bo3 with Mixed, All puzzles, All arcade on). Recorded runs: nearest rating,
  14 days, same version, format and choice, never your own, never the same owner twice running, 5 uses a UK day;
  never a run the replay flagged; the room / Daily / Practice fallback only when no rated run is near (each counted
  Practice play's deal is kept 15 days in `mm_practice_deals`, purged by the Worker's Cron Trigger
  `rated:practice-deals-purge`; a stitched Practice run is aged by its oldest game); arcade and engine games play back on a timeline from the
  server's replay, puzzles show the score only at the game's end. Best of N stops once decided (a majority of games
  won, W3a's rule; `ratedMatchClinched` in advancePhaseFn), and such a match leaves no recorded run. Leaving (Joe, 12 Nov 2026,
  section 6b of the doc): before the first game's intro an abort (no rating, Joules or placement; the stayers searching again,
  `rated_match_aborted`); after it a 20 s grace, then a forfeit (a loss for the leaver, a win for the stayers whatever the
  score, through W3a's new `forfeit` field, `src/lib/data/ratings.ts` / `match.ts`; `rated_match_forfeited`); 4 and 8 players
  place leavers last; `reviewDepartures` on every heartbeat, phase move, Leave and rated poll (`20261114200300_rated_departures.sql`). W3a's ratings bind
  on first use (`ratingsReady`). `accounts.forget_user` removes a deleted account's runs (trigger
  `mm_forget_removed_user`). Checks: rated-matchmaking-check, rated-server-check.
- **The shop** (wave 2 train D, session D1, 11 Nov 2026, `docs/economy/shop.md`; no gameplay, scoring, stamp or timing
  change; nothing in it helps anyone win): testers only while `SHOP_TAB_ENABLED` is off, from ONE list, `shop.testers`
  (Joe's `shop.add_tester` / `remove_tester` / `list_testers`, logged in `shop.admin_log`; #0001 added by the migration
  and `shop.on_player_one`): the tab follows it (`shopStatusFn` → `knownTesters()` → `shopOnFor`) and every shop
  function refuses anyone else (`shopAccess` in `src/lib/shop/shop.server.ts`). The daily shop
  (`src/lib/shop/dailyShop.ts`, pure): four items a day chosen once at midnight UK and recorded in `public.shop_days`
  (slots Epic, Epic, Elite, Epic/Elite/Legendary; a Legendary two days a week; nothing within 7 days; shop items only;
  owners see the day's next unowned item). The Monday bundle: `src/lib/shop/bundles.ts` is the schedule as data
  (`BUNDLES`, `BUNDLE_SCHEDULE_START`: set it to Season 1's first Monday at launch; proposal
  `docs/economy/bundles-season-1.md`), recorded in `public.shop_weeks`, bought all or nothing through
  `public.shop_purchase_bundle` (one spend line per item). Items through A1's `economy_purchase_item`, each confirmation
  with a request id (the same purchase pays once). Coin prices only on cards; the £ value once, on the confirmation
  (`confirmLine` in `packs.ts`, the Starter pack's rate). Coin packs: tester "Test purchase" credits with reason
  `test_purchase` (`shop.remove_test_purchase` adds a reversing line); packs for 18+ on the web (`packAllowed`). The
  wishlist (`public.shop_wishlist`): an item hearted before and back today gets a notice (`ShopBackNotice`) and the Shop
  tab's only dot (`TabBar` `shopDot`). Item pictures `public/shop/<id>.webp` from `bun scripts/shop-previews.ts`
  (**re-run after an item's art changes**). Events `shop_viewed`, `item_bought`, `bundle_bought`, `pack_bought`,
  `wishlist_added`. Migrations `20261112120000_shop.sql`, `20261112120100_analytics_shop_events.sql` (**not applied
  until merged**). shop-check (~15 s, shard `e`, PostgreSQL); shots `bun scripts/shots/shop-shots.ts`
  (`docs/economy/shop-screenshots/`).
- **The Joules rework** (13 Nov 2026, Joe; `docs/economy/economy-design.md` "Joules and pacing", `docs/economy/pass.md`;
  no gameplay, scoring, stamp or timing change): rooms and Practice games pay no Joules (still read by `pass_activity`
  for the weekly challenges; `joulesRowsFor` sends nothing for them; old rows untouched); a Classic mastery star 150
  once (`STAR_JOULES_CLASSIC`; Easy 50 and Hard 250 provisional, not credited until confirmed in phase 3), a Practice
  challenge 100 on every level, the Dailies 200 each, weekly 750 / 1,000 / 1,500; a friend challenge's creator is paid
  for their own attempt only once another player has finished it (`20261116500000_joules_rework.sql`, which also adds
  `star` to `pass_joules.kind`); retired games (`RETIRED_TYPES`) count towards nothing (`countableActivity`). Pacing:
  `bun scripts/joules-pacing.ts`. pass-check proves it; the Pass screen is in theme-check and no-wrap-check at every size
  (`PASS_SCREENS`, `ThemeScreen.sizes`, `ALL_SIZES`).
- **The remaining cosmetics and Joulz Plus** (wave 2 train E, session E2, 13 Nov 2026, `docs/economy/plus.md`; no
  gameplay, scoring, stamp, timing or room-flow change): avatar finishes, the Neon Bolt and Neon Captain Joulz on every
  avatar drawing (`avatarMarkup` through `src/design/identity/cosmetics.ts`: the board's Captain Joulz versions split by
  `bun scripts/cosmetics-art.ts [--check]` into parts any avatar takes; `cosmeticsArt.data.ts`; **re-run it after an
  item's source changes**); reaction packs in room chat (the four reaction slots, emote code `<pack>#<n>`, the server's
  `allowReactionFn` adds only "equipped by the sender" to its rules; receivers show an emote only from a known owner,
  `src/lib/duel/roomReactions.ts`, `src/lib/cosmetics/cosmeticsStore.ts`); the winner's celebration and the top three's
  podium entrance on the final screen (`PodiumCelebrations`, a strip under the heading, 3 s then its still); tile
  styles on the player's own Practice tiles (`GameIcon` `tileStyle`). Others' choices come from
  `public.cosmetics_public` (`getPublicCosmeticsFn`); with nothing equipped every screen's markup is unchanged. Joulz
  Plus: test purchases only (testers, D1's `shop.testers`; `PLUS_FOR_EVERYONE` in `src/config/plusConfig.ts` off until
  Season 1), 200 coins and 2 streak freezes per membership month (reason `plus_monthly`; a test membership's
  `plus_test_monthly`, all taken back by `plus.remove_test_rewards`; `src/lib/plus/months.ts`, ledger keys
  `plus_monthly:` / `plus_freezes:<membership>:<month>`), the premium pass through D2's `grantPremiumTrack`
  (`src/lib/plus/passBinding.server.ts`, source `plus`), the Daily archive (`/daily-archive`, async rooms
  of kind `daily_archive`: never a board, the streak, a badge or Joules; C2's `badge_facts` and D2's `pass_activity`
  leave the kind out and, Joe 11 Nov 2026, any run the server flagged (extra.flagged: no badge, no Joules, nor the finish
  of a room or Daily holding one), copies proved against their sources by `bun scripts/plus-copies.ts`; archive plays' analytics
  carry `archive: true`), early access (`plus.mark_early_access`;
  `src/lib/plus/access.server.ts`, asked by the practice deal and packs), the PLUS chip (off by default). Joe's
  functions in the `plus` schema (`start_test`, `remove_test_purchase`, `remove_test_rewards`, `list_members`, `mark_early_access`,
  `clear_early_access`). Migrations `20261113200000_joulz_plus.sql`, `20261113200100_analytics_plus_events.sql`
  (**not applied until merged**). Events `plus_bought`, `plus_perk_granted`, `daily_archive_played`. Checks plus-check
  (PostgreSQL, shard `e`), cosmetics-art-check, cosmetics-screens-check (happy-dom), cosmetics-motion-check (Chromium).
- **The Season pass, Joules and weekly challenges** (wave 2 train D, session D2, 13 Nov 2026, `docs/economy/pass.md`; no
  gameplay, scoring, stamp, timing or room-flow change): Season 1 "Neon Circuit" for the shop's testers (`shop.testers`)
  until `PASS_FOR_EVERYONE` (`src/config/passConfig.ts`) is on; every pass function refuses guests and other accounts.
  Seasons (`public.pass_seasons`: `s1`, no dates yet, and the testers' `test`) get their dates only from Joe's `pass.*`
  functions (`set_season_dates`, `end_season`, `start_test_season`, `reset_test_season`, `end_test_season`,
  `remove_test_purchase`, all logged in `pass.admin_log`). **Joules are worked out from stored results only**: each read
  of the pass credits the stored play since the account's start in the season (`public.pass_activity`: room rounds live
  and archived, room finishes, the Dailies, friend challenges without copied room attempts, C1a's counted Practice runs,
  C1b's completions) once per source event through `public.pass_credit_joules`, which applies Practice's 200, the first
  five challenges and the 4,000 soft cap per UK day under a lock (`joules.ts` mirrors the arithmetic). 1,000 a level, 60
  levels; both tracks in `rewards.ts` (pass-check proves them against economy-design.md and catalogue.json); claims pay
  through A1's helpers under `pass:<season>:<epoch>:<track>:<level>`; the two pass titles go to
  `public.pass_title_unlocks` and are equippable once unlocked (rows of `public.titles` after the 32; badges-check counts
  34, Joe's approval of 11 Nov 2026). The testers' season pays coins and consumables as `test_pass_reward`;
  `pass.remove_test_season_rewards` takes every test-season reward back in one call. Rewards show their real pictures
  (CardPiece / NamePiece for card arts, frames and name colours; the rest `scripts/shop-previews.ts`, extended to pass
  items). Day limits and the cap count by the UK day of the play, not of the credit. Premium:
  a tester's test purchase (`source 'test'`), and `grantPremiumTrack` in `pass.server.ts` for E2's Plus. Weekly
  challenges (`weekly.ts`): three each Monday from the doc's 45 less the R and tournament ones, three categories a week,
  recorded in `public.pass_weeks`. Screens: the Shop tab's Pass part (`PassScreen`), the Play tab's `PassHomeCard`
  (last on the page), `JoulesLine` on results (renders nothing where the pass is off), `PassLevelNotice` above the tab
  bar. `window.__DUELZ_ALLOW_PASS__` only outside production builds (`overrideAllowed`). Events `pass_bought`,
  `pass_level_reached`, `reward_claimed`, `weekly_challenge_completed` (`20261113100100_analytics_pass_events.sql`).
  Migrations `20261113100000_season_pass.sql`, `20261113100100`, `20261113100200` (**not applied until merged**). pass-check
  (~25 s, shard `e`, PostgreSQL), pass-screens-check (~3 s, happy-dom); economy-neutral-check also covers the pass modules.
- **The ratings engine** (wave 3 W3a, 11 Nov 2026, `docs/rated/README.md`, the contract `docs/rated/ratings-interface.md`;
  no gameplay, scoring, stamp or deal change): Glicko-2 (`src/lib/rated/glicko2.ts`, one rating period per match,
  weighted games, an RD floor schedule and time away; **every constant in `glicko.config.ts` beside its target**,
  proved on simulated players by ratings-check) for Puzzles, Arcade and the 11 categories (the server's own
  `gamePool` / `gameCategory`; Mixed at half weight), the Joulz Rating (90 days of games), 5 placement matches with
  every rating hidden, tiers and caps (`tiers.ts`: Storm's top 3% and Top 500 from 1,000 rated players, 3 days' grace,
  hourly Cron Trigger `rated:standings` in `vite.config.ts`'s `RATED_TASKS`), recorded runs (owner exactly half, rated
  runs only, 5 uses a day) and the 4th-match rule per UK day. Guests play rated (placement included) once rated play is
  on for everyone (`guestsMayPlayRated`); their ratings sit on their player id, so sign-up keeps them (ratings-check
  proves it through wave 1's linking). The match engine calls `finishRatedMatch`
  (`rewards.server.ts`: `recordRatedMatch`, idempotent per match id, then C2's badges); the phone only reads
  (`ratings.functions.ts`). Migrations `20261114100000_ratings.sql`, `…100100_analytics_rated_events.sql`,
  `…100200_rated_badges_earnable.sql`, `…100300_rated_week_matches.sql` (**not applied until merged**); no API role writes a rated table. Rated play's 13
  badges are earnable (29 earnable, 25 waiting). Joules are credited through D2's `creditRatedMatchJoules` under the
  stored `ratedJoulesKey`; `RATED_PLAY_FOR_EVERYONE` (`src/config/ratedConfig.ts`, false) is the switch W3b and D2's
  weekly draw share (R challenges only while on, progress from `rated_week_matches`). A 1v1 stops once decided (each
  game weighted); a run the server flagged (a game's stored grade `extra.flagged`, live or recorded) moves nobody, counts for nothing, pays the flagged player no Joules and is logged in `moderation.rated_flags` (Joe: `moderation.rated_flag_queue()`); the tier floor grace keeps a tier 3 more matches below its floor
  (`shownTierFor`). ratings-check (~10 s, shard `e`, PostgreSQL).
- **Seasons** (wave 4, session W4d, 11 Nov 2026, `docs/seasons/README.md`; no gameplay, scoring, stamp, timing or deal
  change): one season clock, D2's `public.pass_seasons` (Joe's `pass.*` dates; a tester is in the test season while it
  runs). `finishRatedMatch` notes each live player's rated match in its season (`season_note_rated_match`, the tier shown
  after it) and the standings job's tier changes (`season_note_tier`, peak only). Joe's `pass.close_season(season, note)`
  / `pass.close_test_season(note)` (idempotent, logged) grant the peak-tier rewards to everyone who finished placement
  and played 10+ rated matches (the peak actually held: cap-held Storm-rated is Surge): the S1 emblem (`SeasonEmblem`),
  `frame.s1-<tier>` (seven earned items in `docs/art/wave-4/catalogue.json`, **placeholder art**
  `scripts/season-frame-placeholders.ts` until drawn), the tier card art `card-art.tier.<tier>` (once, kept forever) and
  the title "S1 [tier]" (`public.titles` kind `season`, equippable once granted), with a tab-page notice
  (`SeasonNotice`); then `public.ratings_season_reset` moves every placed player's Puzzles, Arcade and categories a third
  of the way back to the average (wider RD, `season_reset_rating` = `rules.ts`) and puts placement back to 3 matches
  (`rated_profiles.placement_from`, `placementOf(played, from)`, `of: 5 | 3`). Profile's `SeasonSection` (season peak,
  history, emblems; W4b's `TrophyCabinet` shows the emblems). Matches against recorded runs count towards the 10 for the
  live player; a flagged match counts for nobody. Both catalogue files are read through `scripts/catalogue-files.ts`. Events `season_ended`, `season_reward_granted` (from the
  database through `economy.note_event`). `window.__DUELZ_ALLOW_SEASONS__` only outside production builds. Migrations
  `20261115400000_seasons.sql`, `20261115400100_analytics_season_events.sql` (**not applied until merged**). Approved
  count changes (11 Nov 2026): economy-check 118 items over both files (with W4c's Championship frame) / 25 free or
  earned, badges-check and pass-check 41 titles, identity-screens-check 60 card arts, frames and name colours (the
  sourceless Championship frame drawing the Plain card), its "Season peak" forbidden word replaced by a real-data
  check. seasons-check (~10 s, shard `e`, PostgreSQL), seasons-screens-check (~2 s, happy-dom).
- **Tournaments: the hub, the Arena and the daily Score Attack** (wave 4 W4b, 11 Nov 2026, `docs/tournaments/README.md`,
  contract for W4c `docs/tournaments/interface.md`; no gameplay, scoring, stamp, rating or deal change): switches,
  schedule and prizes in `src/config/tournamentConfig.ts` (`TOURNAMENTS_FOR_EVERYONE` false: D1's testers only; the
  Arena at 13:00 and 20:00 UK, a 45-minute window, 4 entrants to start; Score Attack daily, 50 coins or a ticket, 5
  games of a rotating featured pick; Category Cup and Championship off). Pure rules `src/lib/tournaments/rules.ts`
  (schedule, points 2 a win and 4 from a third win in a row, standings, the prize table and the small-field
  safeguard, the server's flag), flow `tournaments.server.ts`, functions `tournaments.functions.ts`, phone
  `tournamentsApi.ts` (the check-only `window.__DUELZ_ALLOW_TOURNAMENTS__` never read in production), data
  `src/lib/data/tournaments.server.ts`, screens `src/components/tournaments/`, routes `/tournament?id=` and
  `/tournament-rules?kind=`. Arena duels are ordinary best-of-3 rooms from W3b's `createDealtMatchRoom` (a plain
  extraction of `createLiveMatch`), paired by W3b's `bestPartner` on the adapter's rating, **never rated matches**;
  Score Attack is an async room of kind `score_attack` on the Daily's engine (analytics mode `tournament`). Entry and
  refunds through A1's ledger and consumables in one transaction; prizes paid once (`tournament_prize` lines); trophies
  in Profile's cabinet (only real ones); the seven tournament badges earnable (awarded here through `badge_award`);
  Joules through D2's `creditTournamentJoules`; reminders through B2's `notifyTournamentStarting` (Cron Trigger
  `tournaments:tick`, `2-59/5 * * * *`). Flagged runs (server's `extra.flagged` only): no points, score, place, prize,
  trophy, badge or Joules, logged in `moderation.tournament_flags` beside W3a's `rated_flags`, "Your result is under
  review." Migrations `20261115200000_tournaments.sql`, `20261115200100_tournament_badges.sql`,
  `20261115200200_analytics_tournament_events.sql` (**not applied until merged**). Events `tournament_entered`,
  `tournament_finished`, `prize_paid`. Every board row draws its player's nameplate strip (Joe's rule of 11 Nov 2026,
  W4a's shared `NameplateStrip` in TournamentEvent's `PlateRow`, the plates built once per page by `platesFor` in
  `src/lib/identity/plates.server.ts` on the shared `nameplatesFor` and sent with the board; guests on colour and
  initial, hidden under-18s "Hidden player" on a plain neutral disc with no initial or colour (Joe, 12 Nov 2026), both
  opening nothing; a tap opens an account's full card in `NameplateSheet`).
  tournaments-check (~40 s, PostgreSQL, shard `e`), tournaments-screens-check (~2 s), tournament-plates-check (~10 s, shard `e`).
- **The Category Cup and the Joulz Championship** (wave 4 W4c, 11 Nov 2026, `docs/tournaments/events.md`; no gameplay,
  scoring, stamp, rating or deal change): on W4b's tournaments, **switched off at launch** (`TOURNAMENT_KINDS_ON`
  `category_cup` / `championship` in `src/config/tournamentConfig.ts`). Each event is a W4b `tournament_events` row
  (`category_cup:<Saturday>:1900`, `championship:<YYYY-MM>`, scheduled by `eventRules.ts` through W4b's `rules.ts`),
  entered, refunded, finished and paid through W4b's functions; W4b's `advanceEvent` hands them to `advanceBigEvent`
  (`eventsFlow.server.ts`). The cup: Saturdays 7 pm UK, the 11 categories in turn, 150 coins or a Category Cup ticket,
  16 entrants or called off and refunded, 5–7 best-of-3 rounds by field size, paired by score group with no rematch
  (`swiss.ts`), tie-breaks points, Buchholz, head-to-head, total score, entry order; 3,000 / 1,800 (8+) / 900 (12+) /
  300 (4th–8th). The Championship: the last Sunday, the month's top 64 Score Attack players (best 10 daily totals,
  then more days played, then the better best daily place, `monthStandings`; held only with 16+ qualifiers, else
  "Not held this month", `not_held`, nothing paid or refunded; Joe, 11 Nov 2026), a seeded bracket with byes and a
  third-place match (`knockout.ts`); 10,000 + the animated
  Championship frame (`frame.championship`, `docs/art/wave-4/catalogue.json`, placeholder art) + the hall of fame /
  5,000 / 2,500 / 1,000 / 500 (5th–8th). Swiss Champion and Knockout Champion now earnable (Joe's approval, 11 Nov 2026);
  150 Joules through D2. A run the server flags (`extra.flagged`) loses its match and earns no place or prize, logged in
  `moderation.tournament_flags`. Matches are W3b's dealt match rooms, never rated; Play again there answers "Your next match opens when the round does.". Own tables `tournament_rounds`,
  `_seeds`, `_matches`, `_awards`, `_hall_of_fame` (`20261115300000_tournament_events.sql`,
  `20261115300100_analytics_tournament_events.sql`, **not applied until merged**); events `swiss_round_paired`,
  `knockout_match_played`. Rows draw each player as W4a's shared `NameplateStrip`, a tap opening `NameplateSheet` (plates from W4b's `platesFor`, one batch a page with the page's call; cosmetics only in the name area; under-18s are "Hidden player" on a plain neutral disc on standings, the bracket and the hall of fame, shown only to their direct opponent in the your-match row and the room, and to themselves; Joe, 12 Nov 2026). Badges: 40 earnable, 14 waiting. tournament-events-check (~6 s, pure), tournament-events-server-check (~15 s, shard `e`), player-strips-check (~2 s, happy-dom).
- **Rated 4- and 8-player matches** (wave 3, session W3d, 11 Nov 2026, `docs/rated/multiplayer.md`; no gameplay, scoring,
  stamp, timing or deal change; rooms untouched): **off at launch** on W3b's switches (`RATED_FORMATS_ON.ffa4` / `.ffa8`
  in `src/config/matchmakingConfig.ts`), refused by the server while off (`joinMultiQueue` / `assertMultiOn`). Rules
  `src/lib/rated/multi/rules.ts`: 15 s for live players, then recorded runs in every empty seat, never a player twice;
  placing points 10, 7, 5, 4, 3, 2, 1, 0 (8) and 5, 3, 1, 0 (4), final placings by points then total score. Grouped in W3b's
  queue (`pollMultiQueue`) and settled on the 1v1's own path: `multiSettlement` (stored scores, stored server grades,
  placings), then W3b's `toRatingsResult` (a `placings` match with `gradeExtras`) and W3a's `finishRatedMatch` through
  `ratingsReady()` (the pairwise rule, Joules 1.5 × best of 3, badges; a flagged run moves nobody and pays its player no
  Joules). Screens `src/components/rated/multi/MultiScreens.tsx` (mockups 08–10; the podium entrance only in the
  podium's box, none under reduced motion), in W3c's format slot (`formatScreens.tsx`'s placings row: `MultiSearch`,
  `MultiBetween`, `MultiResult` in `multi/MultiFormat.tsx`, no VS) on W3c's `RatedParts` (MatchChips, JoulesLine,
  RankEmblem, RatedCard, PlayerDot); every seat read through `src/lib/rated/multi/multiView.ts` behind W3c's
  `ratedBackend()` gate. Leavers (W3b's rule, Joe 12 Nov 2026): below everyone who stayed, the latest leaver highest
  (`placeWithLeavers` inside `multiSettlement`), named as a forfeit so W3a pays them no Joules; tagged "Left" on the
  standings and final screens. Events `multiplayer_match_started` / `_finished`
  (`20261114400000_analytics_multiplayer_events.sql`, **not applied until merged**). rated-multi-check (~2 s),
  rated-multi-server-check (~15 s, shard `e`, PostgreSQL: 4 and 8 players, flagged runs on W3a's real engine).
- **The rated match screens** (wave 3, session W3c, 11 Nov 2026; docs/mockups/wave-3/; no gameplay, scoring, stamp,
  timing or deal change). Every rated screen reads through `src/lib/rated/backend.ts`, bound to W3a's and W3b's real
  server functions in `src/lib/rated/w3Binding.ts` (W3a: getMyRatingsFn, getRatingsForFn, getTierLadderFn and each
  match's RatedPlayerChange; W3b: ratedStatusFn, the queue, ratedMatchFn, ratedOpponentScoreFn, ratedProgressFn,
  ratedSettleFn, ratedRematchFn; cards from A2's getPublicCard and C2's getCardBadges). Tiers are drawn from W3a's
  TierView (`tierDisplay.ts`); the hidden finish is W3b's `opponentScoreHidden`. Home's rank panel and Play card
  (`RatedHome`, only for players W3b says rated play is open to: testers, then everyone with
  RATED_PLAY_FOR_EVERYONE), the picker (switched-on options only), `/rated` (searching, VS, then W3b's room on the room
  route; `?match=` the result and the reveal), `/tiers`, the card pill's tier and rating once placed, Profile's
  `ProfileRating`. The room route knows a rated room from this tab's note or, in any other tab, device or reload, W3b's
  `ratedRoomFn` (`useRatedRoom`, `ratedRoom.ts`): its header is `RatedRoomScore` (no other layout change; an arcade
  stage publishes its running score once a second only while it is asked, through the import-free `liveScore.ts`), and
  the finished room hands over to `/rated?match=` after W3b's winner reveal. The placement boxes are W3a's own
  per-match results (`placementBoxesOf`), the VS record W3b's `ratedHeadToHeadFn` (live opponents only), and `/rated`
  picks its screens by W3b's format (`formatScreens.tsx`; W3d fills the 4- and 8-player row): Search is given the format,
  and a rated 4- or 8-player room draws the slot's Between in place of its round result and standings (`RatedBetween`,
  with the time until the next game, `msUntilNextGame` in `between.ts`; the format noted beside the match in
  `ratedRoom.ts`). Challenge on the result only for a live opponent B1 calls a friend (`challengeAllowed`, asked again
  before it is made and sent through B1's `friendsApi.challenge`); never a recorded run, a guest or a non-friend. Leaving a
  match (W3b's rules, Joe 12 Nov 2026): an abort says "Match cancelled: Sam left before it started. No rating change." on
  `/rated` (an aborted room hands over before "Room disbanded"), then searches again for the player who stayed
  (`ABORT_NOTICE_MS`); a forfeit's result says "Sam left the match. You win." or, to the leaver, "You left the match. It
  counts as a loss." (`forfeitLine`, `abortedOf` / `endingOf` in w3Binding.ts, no rematch); in the 20 s grace a rated room's
  existing dropout banner counts down (`graceText`, `graceSecondsLeft` from the absent player's last sign of life) with no
  Finish now. Guests show under W3b's energy
  name with a Guest tag; a guest's finished rated match counts for the save-your-progress prompt ("Save your rating and
  stars", `SAVE_PROGRESS_FROM` "rated"). Under automation the real binding stays off unless a page sets
  `window.__DUELZ_ALLOW_RATED__` (ignored in production). Events play_card_tapped, vs_shown, result_viewed,
  next_match_tapped, tier_ladder_viewed (`20261114300000_analytics_rated_screen_events.sql`). rated-screens-check
  (~5 s, happy-dom); shots `bun scripts/shots/rated-shots.tsx` (after `bun run build`).
- **Withdrawn cosmetics** (13 Nov 2026, `docs/economy/withdrawn.md`; Joe's rule: every cosmetic offered must look
  premium): the review (draft #389, verdicts in `docs/cosmetics-review/verdicts.json`) kept 46 of 118 items; the rest
  are withdrawn (`catalogue_items.withdrawn_at`, `20261116800000_catalogue_withdrawn.sql`): never sold (the shop query;
  a bundle holding one isn't sold that week, no partial bundles), never given (`economy.add_item` answers `withdrawn`
  for pass, earned and starter grants; a withdrawn pass level shows "Being redrawn"), owners keep them. **Joe brings
  one back with one line**, `SELECT economy.restore_item('<id>', '<note>');` (logged; gives it to everyone owed it);
  the three card backs were restored at once (`20261116800200`). The Top 500 frame is redrawn inside the card's box
  (plaque "TOP 500") and given with the Top 500 badge (`grantTop500Frame`, dormant while withdrawn); Frost's
  snowflakes moved off the name; Card Table is Proposal A. **Card backs** also draw on Summit's, Thirteen's and Five
  Hands' face-down cards (`CARD_BACK_GAMES`, `isCardBackGame`; faces untouched; `20261116800100` stores the back with
  results). Redrawn stills: `bun scripts/art-still.ts <item.html>`. The six whole-catalogue checks (economy, shop,
  pass, badges, seasons, tournament events) make every item live in their own test database first (Joe's approval);
  cosmetics-withdrawn-check (~10 s, PostgreSQL) proves the withdrawn rules.
- **Rooms and rated play, Security A** (13 Nov 2026; no deal, stamp, grading or scoring change): a room's three
  Realtime channels are private (`private: true`; RLS on `realtime.messages` through `public.room_topic_allowed`):
  `room-chat-<room id>` read by players still in the room, `race-ghosts-<room id>:<round>` read and written by them,
  `duel-<code>` read by the room's players; nobody writes the chat topic: reactions go through `sendReactionFn`
  (chat.functions.ts: allowReactionFn's checks, then the server broadcasts with the sender from its own row,
  `public.room_send_reaction` → `realtime.send`); `acceptReaction` still filters on receipt. Public Realtime access is
  turned off by Joe in the dashboard about a week after this is live. Room chat is read only by players still in the
  room (`public.can_read_room_chat`: a row whose status isn't 'left'); a lobby removal is recorded
  (`public.duel_removed_players`, by game index) and the join refuses that player until Play again
  (`ROOM_REMOVED_MESSAGE`). Finish now: ordinary rooms offer it once every rival has been away `FINISH_NOW_AWAY_MS`
  (45 s; the banner shows from DISCONNECT_MS, still 15 s, and counts down, DropoutBanner `finishInSeconds`); the
  server refuses it in rated and tournament rooms (`finishNowRefusal`, before finishGame). Rated rooms show the dropout
  banner from `RATED_AWAY_MS` (8 s); the server's 20 s grace is unchanged. In a rated room Racing's ghosts are neither
  sent nor shown for the game's final 20 % (`setRaceGhostQuietFrom`). The rated queue's wait after set-up leaves
  (`RATED_ABORT_COOLDOWN` in `src/config/ratedConfig.ts`: over 24 h the first free, then 2, 10, 30 min from the latest;
  read from `mm_matches` leavers through `public.mm_recent_aborts`): `joinQueue` refuses with reason `cooldown` and
  `retryAtMs`, `ratedStatus` carries `cooldown`, Play and the picker count it down, the leaver's abort notice adds
  `ABORT_WAIT_LINE`, event `rated_cooldown_applied`; a stayer re-queued by reviewDepartures never waits (`requeue`).
  `src/lib/validate.ts` (uuid, text, whole, oneOf, listOf, optional, record) is the input check for server functions;
  every function this work added or touched uses it. Migrations `20261117100000_room_channels_chat_removals.sql`,
  `20261117100100_analytics_rated_cooldown.sql`. The server-fn harness's stub has Realtime's `realtime.messages`,
  `realtime.topic()` and `realtime.send()`. security-rooms-check (~40 s, shard `e`, PostgreSQL). New screens are in
  theme-check and no-wrap-check at every size (`SECURITY_A_SCREENS`, `sizes: ALL_SIZES`).
- **Trials and tidying, Security B** (13 Nov 2026; no deal, stamp, grading or scoring change): production responses
  carry `Content-Security-Policy-Report-Only` (`src/lib/security/csp.ts`: the two inline boot scripts by SHA-256, the
  Supabase project, Google Fonts, Turnstile, Sentry once set; the hydration scripts left for the trial to show) and
  `Reporting-Endpoints`; `POST /csp-report` (answered in `src/server.ts` before the app, `cspReport.server.ts`) stores
  only the directive and the blocked host in `public.csp_reports` (30 days, removed by the daily `analytics.purge_old_events()`), 120 a network every 10 minutes; the week's query is
  in `docs/security/csp-trial.md`. The arcade wall-clock trial is log only: a new room or practice arcade run that
  arrives past run length × 1.3 + 15 s (`src/lib/round/wallClock.ts`) is recorded as `arcade_run_slow`, never flagged;
  the arcade stage sends `arcade_run_timed` once a run (wall, hidden and dropped ticks, run ticks; `runTiming.ts`);
  `bun scripts/arcade-perf.ts` reports sim time against wall time (`simShare`). The Tally link carries
  `feedbackRefFn`'s HMAC of the id (Worker secret `FEEDBACK_HMAC_KEY`; none set: no reference), never the id. The
  runbook worker (`docs/runbook/unregister-sw.js`, steps in `service-worker-off.md`) is never built in;
  `STOP_WORKER_REGISTRATION` in serviceWorker.ts (false) stops the page registering /sw.js. Migrations
  `20261117200000_csp_reports.sql`, `20261117200100_analytics_arcade_timing.sql`. security-trials-check (~10 s, shard
  `e`).
- **Rooms claimed, rounds released, recorded runs, Security C1a** (14 Nov 2026; no deal, stamp, grading, scoring or timing
  change). *Claiming*: the host's Start first claims the room (`claim_room_deal`, `duels.start_claimed_at`; fresh for
  `DEAL_CLAIM_MS`, 60 s, `src/lib/duel/dealClaim.ts`), then builds the rounds from the settings as the claim saw them, then
  starts in one transaction (`start_dealt_room`, `startDealtRoom` in rooms.server.ts: the room row, the private halves and
  the held public halves, all or nothing); a second Start while it holds builds nothing; a failed build gives the claim back
  (`release_room_deal`); settings changed since the claim make the start give it back ("The room settings changed. Start
  again."). While a fresh claim holds the lobby shows "Dealing" (Start and Room settings wait) and the settings and
  categories are refused (`DEALING_MESSAGE`); joins, leaves and looks carry on; a claim older than 60 s is abandoned. Rated,
  recorded and Arena match rooms start through the same RPC (`createStartedRoom`). *Rounds released*: a room started this way
  keeps its public halves in `duel_secrets.puzzles_public` and its row's `puzzles_public` is `[]` while it plays; a trigger on
  `duels` (`release_round_puzzles`) copies each round into `duel_round_puzzles` as its intro begins (any later phase too),
  readable by the room's players for the current game only (`room_game_index`, so Play again starts hidden again; in the
  realtime publication), and at the finish (not a disband) every round lands and the row takes the full list, so a finished
  room reads as before. The phone reads released rounds in `useDuel` (load, each phase change, the realtime insert) and fills
  `duel.puzzles_public` from them; the start and title screens take the round's game from `round_order`, the title holds on
  its last frame until the puzzle arrives. The server's own reads (`readRoom`, `readRoomByCode`, `readHostRecentPuzzles`,
  `readFinishedRoomSource`) fill a playing room's list from the held copy, so every grade, reveal, replay, tie-break and
  recorded copy reads what it always did. Rooms started before this (nothing held) are untouched. *Recorded runs*: a player
  is never served a recorded run from a deal they have played (Joe, 13 Nov 2026): `duels.deal_origin_id` (the room whose deal
  a room plays: itself, or a recorded match's source room's origin; existing rooms filled with their own id) and
  `mm_seen_deal_origins` (every room a player sat in: joins, seats, Play again's archive) exclude rated and room runs, and a
  Daily attempt is excluded for a player with an attempt in that Daily (`unseenDeals` in rated.server.ts). Migrations
  `20261117500000_room_start_claim.sql`, `20261117500100_round_puzzle_release.sql`, `20261117500200_recorded_run_origins.sql`.
  room-start-check and round-release-check (~10 s each, shard `e`), rated-server-check's last section, room-e2e-check
  (headless Chromium, two phones on the real app, `play18`); the dealing lobby is in theme-check and no-wrap-check at every
  size (`SECURITY_C1A_SCREENS`). The check-only `__DUELZ_FAIL_ROOM_DEAL__` makes a deal fail part-way (never read in production).
- **Public player ids, Security C1b** (14 Nov 2026; rooms only, no deal, stamp, grading, scoring or timing change):
  room-mates know each other by a public id, never an account id. `public.player_public_ids` (server only) holds one
  per account for life (`public_id_of(account)`, made on first use; an id with no account behind it, such as a deleted
  player's stand-in, gets a fresh one kept nowhere; the mapping goes with the account, ON DELETE CASCADE). Triggers fill
  `duel_players.public_id`, `duels.host_public_id` and `room_messages.sender_public_id` whenever the account id is
  written (existing rows backfilled by the migration). Phones (anon, authenticated) read every column of those three
  tables but `user_id`, `host_user_id` and `sender_user_id` (column grants; Realtime's postgres_changes check column
  privileges per column, so live changes leave them out too), so the phone reads name their columns
  (`PHONE_DUEL_COLUMNS`, `PHONE_PLAYER_COLUMNS` in roomReads.ts, `PHONE_MESSAGE_COLUMNS` in chatReads.ts). **A column
  added to these tables later must be granted to phones in its migration and added to those lists** (public-ids-check
  fails until both are). The phone tells players apart through `src/lib/duel/seatKey.ts` (`seatKey`, `hostKey`,
  `senderKey`, `isSeat`: a row's public id, or its account id on a check's stand-in row) and finds its own seat with
  `public.my_public_id()` (`myPublicId`, asked for only when the rows carry public ids; `useDuel`'s `myKey`). The
  heartbeat's reply is keyed by public id (`seenForPhone`); the reaction broadcast names its sender `playerId` (the
  public id; `acceptReaction` answers `playerId`); `getPublicCosmeticsFn` takes `playerIds` (public ids; an account id
  names nobody; `publicCosmeticsFor` on the server is unchanged); chat's own reads moved to the service role with the
  same membership rules. Shared rules (`roomFlow.ts`) match either id (`isSeat`), so the server is unchanged. Rated
  views, friends, leaderboards and tournaments still carry account ids until C3. Migration
  `20261117500300_public_player_ids.sql`. public-ids-check (~15 s, shard `e`: grants, device reads, the ids, the
  backfill, a deleted account, and a whole room's answers, rows and broadcasts swept for account ids) and room-e2e-check's
  last part (no response to either phone holds the other player's account id); seat-key-check (~2 s, shard `c`, happy-dom: me, host, chat
  "mine", muting, reactions, absent rivals, and the account-id fallback for stand-in rows).
- **The navigation frame** (phase 2 step 1, 14 Nov 2026; `docs/design/style-guide/`, review `docs/design/nav-review/`;
  presentation only, page contents unchanged): `TABS` (`src/design/components/TabBar.tsx`) is Home · Games ·
  Tournaments · Shop (its switch) · More, the art kit's 3D icons (`src/components/nav/NavArt.tsx`, WebP 1x/2x/3x in
  `public/nav/` from `bun scripts/nav-art.ts [--check]`, ~100 KB); the ids keep their old names (`play` is Home `/`,
  `practice` is Games). No Play or Profile tab: the gold Play bar (`PlayBar`, Home and Games only, opens Home's play
  section) and the avatar top left (`AvatarButton`: Profile for an account, the save-your-progress sheet for a guest).
  More (`/more`): Profile, Friends, Leaderboards · Challenges (Games, scrolled to the list), Daily · Joulz Plus (Shop
  on), Settings, Support. Tournaments is always a tab: players without tournaments (the hub's `open`) get a
  coming-soon page that lists scheduled public games where any exist. The rail (`AppRail`) on computers and sideways
  tablets (`useNavPlacement`), compact in rooms and games on a computer; tab bar on phones and upright tablets. Back:
  one screen at a time, and from a main tab to Home before leaving (`useHomeBeneath` puts Home under a tab opened
  directly). The launch screen (`LaunchSplash`) shows only until hydration. New `--jz-*` tokens sit beside today's
  (none changed); the light theme (`<html data-theme="light">`, no setting yet) reaches only `.jz-nav`. nav-check
  (headless Chromium) proves it; the screens are `NAV_SCREENS` in theme-check and no-wrap-check at every size and the
  sideways tablet (`NAV_SIZES`).
- **Public ids beyond rooms, Security C3** (14 Nov 2026; no deal, stamp, grading, scoring or timing change): friends lists,
  player cards and badges, tournament rows and the Arena opponent, and rated views (the match view, the settle answer,
  ratings, head-to-head) name players by public id (C1b's `player_public_ids`), never by account id. The server converts at
  its edge through `src/lib/identity/publicIds.server.ts` (`toPublic` / `publicIdOf` out, `fromPublic` / `accountOf` in, on
  the new server-only `public.public_ids_of(uuid[])`); tables and stored rows (settlements, leavers, recorded keys) keep
  account ids, and the server's own settle result and W3a's engine are unchanged. Every id a phone sends to these functions
  is a public id; an account id names nobody (the function's unknown-player answer). The rated settle answer leaves out the
  recorded run's `key`. The phone's rated "me" is `myPublicId()` (w3Binding, multiView; the account id only on a stand-in).
  Phones may no longer call `public_profiles`, `economy_public_cards` or `badge_public_cards`, nor read `friendships`,
  `friend_requests` or `player_blocks`. Migration `20261117600000_public_ids_beyond_rooms.sql`. public-ids-check's "beyond
  rooms" section and seat-key-check section 7 prove it.
- **Retired games out of the app** (13 Nov 2026, Joe's rule; Retirements session): `RETIRED_TYPES` (catalogue.ts) is the
  one switch, now 23 games (Eagle Eye and Tally since 14 Dec 2026, Joe's decision with the Attention redesign; the nine of 13 Nov 2026: Mixed Signals, Gradient, Turntable, Blackout, Bang On, Slice, Ringer,
  Swish, Flightpath). A retired game is never offered, dealt, played or counted: `isPlayable(type)` is asked by Practice (no
  Retired section, search, Recently played, Warm up, `?game=`), the practice deal / grade / pack / queued-grade server
  functions (a retired game is refused: "That game isn’t available any more."; a queued run is rejected `retired`), offline
  packs, Practice challenges (`challengeLive`), recorded rated runs (`recordedRefusal` "retired"), the Plus Daily archive
  (a day that included one is hidden, `holdsRetiredGame`), friend challenges (none made from such a room; an open one
  holding one reads as closed, `retiredClosed`), the shop's daily pool and Customise (`forRetiredGame`, a retired game's
  skins and themes; owned ones stay owned; bundles are the Cosmetics session's), the star total (`STAR_TOTAL_MAX` = live
  games × 3, 249; `starCounts`), the gems (Diamond is every live star) and the badge facts. In SQL the server keeps a
  mirror, `public.game_retirement` (`20261117300000_retired_games.sql`, synced by `syncRetirement` in
  `src/lib/data/retirement.server.ts`), read by `practice_star_total`, `practice_gems_for` and `badge_facts`. Nothing is
  deleted: stars, bests, completions, owned items, results and history stay, and history still names the game (display
  only). retirement-check (~30 s, PostgreSQL) proves it all and the bring-back. Same day: Minefield moved to Logic on
  `minesRev 2` (20 mines, `arcadeRun`, Speed full by 37 s; docs/arcade-standard/minesweeper.md; minefield-logic-check) and
  Tenfall to Speed (category only).
- **The Games pages** (phase 2 step 3, 14 Nov 2026; presentation and routing only, no stamps, scoring, stars, bests or
  offline packs changed; review `docs/design/pages-review/games/GALLERY.md`): the Games tab (`/practice`,
  `src/components/games/GamesCatalogue.tsx`) is the catalogue: "Games" with the star total and a search button (names
  only) in the header, chips (All, each live puzzle category, each live arcade group, `gameMeta.ts` `catalogueShelves`)
  in place of the Puzzles | Arcade switch, a hero (the game of the day, `src/lib/duel/gameOfTheDay.ts`: worked out on the
  phone from the UK date, the same for everyone; the Daily Puzzle's own games can't be read by a phone), and a grid of
  `GameTile size="card"` tiles (2 columns on a phone, up to 5 wider) each in a `[data-practice-game]` wrapper with its
  offline mark or pending clock and its best for screen readers. No challenges on the catalogue. **A game's page** is
  `/practice?page=<id>` (`gamePageHref(id)` / `gamePageLink(id)` in `src/lib/nav/gamePage.ts`, the one helper every link
  to a game uses; `GamePage.tsx`): art, name, tag, time limit, best, stars, the intro's goal and how-to lines, that
  game's challenges (`ChallengeRows.tsx`, Joules only where the pass is on) and Play, which deals and opens RoundIntro
  already in its 3-2-1 (`load(type, true)`; Play again does the same; Joe, 14 Nov 2026; RoundIntro unchanged). A
  `/practice?game=<id>` link still opens the full intro with Ready (checks that judge the intro use it,
  `practiceGameUrl` in `scripts/practice-side-lib.ts`; `playFromCatalogue` goes tile → page → Play). **Challenges**
  (`src/routes/challenges.tsx`, More → Challenges): done count and bar, In progress | New | Done | Friends (no counts on
  the tabs), grouped by game, each game's name opening its page; Friends is `YourChallenges variant="tab"` (Profile's
  former list; with none, one line and a Challenge a friend link, `CHALLENGE_A_FRIEND`, today `/challenge` until `/rooms`
  exists). On a phone the catalogue's chips are one sideways-scrolling row (`data-scroll-x`, edge faded); tablets and
  computers wrap them. PhoneShell `railTab` draws the full rail on these pushed pages. Screens:
  `scripts/screens/games.ts` (theme-check in sixths, no-wrap-check in elevenths); shots `bun scripts/shots/games-shots.ts`.
- **Tournaments, Leaderboards and Daily pages** (phase 2 step 3, 14 Nov 2026; `docs/design/style-guide/` list mockups,
  review `docs/design/pages-review/tournaments/GALLERY.md`; presentation only, no server, scoring or stamp change): the
  hub (`TournamentHubSections`) is two views on a segmented control, Upcoming (live events as hero cards, the week as
  list rows: the event's art-kit icon, name, pick · entry · players, the time on the right, the bell for accounts) and
  Your results (entries, then public-game results); both views are in the markup, the other `hidden`. The Category Cup
  and the Championship stay hidden while their switches are off (`kindShown`). Event pages: a cut hero card, the
  boards' top three as compact cards side by side at every size (`PlatePodium`: 2nd · 1st · 3rd, 1st raised, the mini
  card, name, medal and points; a hidden player a plain disc that opens nothing; Joe, 14 Nov 2026), then the
  NameplateStrip rows from 4th (`splitPodium`, nobody twice), prizes with medals, the rules as a row; the main
  Leaderboards page keeps its full-card podium. Leaderboards: a board picker (`BoardPickerButton`: a sheet on phones and
  tablets, the `data-board-side` list beside the board on a computer) holding the Joulz Rating, Puzzles, Arcade, the
  Daily top 100 and the eleven category boards (`/leaderboards?board=<category>`); Profile's `CategoryBoards` is
  unchanged. The Daily page: a cut hero card per kind and your line (`DailyYou`); the Daily archive's rows one
  secondary button each. Art: `bun scripts/tournament-art.ts [--check]` (tournament-art-check) cuts the art kit to
  `public/tournaments-art/` (`TournamentArt`, `KIND_ART`). Styles `src/polish-layout/tournaments-pages.css`. Screens:
  `scripts/screens/tournaments.ts` (`TOURNAMENT_PAGES_SCREENS`, dark and light at every size; harness modes
  `tournament`, `tournamentrules`, `dailyarchive`); theme-check in sixths and no-wrap-check in elevenths.
- **The Word overhaul, stage 1** (phase 2 step 4, 15 Nov 2026; `docs/design/game-reviews/word.md`, gallery
  `docs/design/pages-review/word/GALLERY.md`). *Look* (display only): every Word piece is a Blender render
  (`scripts/word-art/word_art.py`, bpy from PyPI, run from a venv outside the repo; deterministic) in
  `public/word-art/` (`manifest.json`), laid under live letters through attributes: `data-wa` = tile / tile-sm / disc /
  well / key / pip with `data-wa-tone` (gold, teal, grey, red, dim, sapphire), `data-wa-btn` = gold / navy (nine-sliced),
  in `src/polish-word/word-look.css` (four attributes deep: it outranks the older tile rules) and one file a game in
  `src/polish-word/`. No glows. **Re-run word_art.py after changing a piece's material and keep its sizes under 20 KB.**
  Reveals whose markup a legacy check compares keep it: Strikeout's reveal is styled by its existing attributes, and
  Roundabout's crossword takes the art only live and on wheelRev 5 (`Crossword art`). The keyboards (`LetterKeypad`)
  are 52 px keys with a pop-up letter preview and a key cue (`strikeout.key` / `codeword.key`, `word.key.mp3` behind
  NEW_GAME_SOUNDS) and sit at the bottom. The round-end list is `WordDropList` (words drop in, the longest gold).
  *Game changes* (`src/lib/duel/wordOverhaul.ts`, layer `dealWordOverhaul` in `wordOverhaul.server.ts`, last in
  DEAL_LAYERS; `pinPreWordOverhaul(true)` deals the stamps before): Nucleus `wordsmithRev 5` (counted words and the
  missed list everyday only; obscure words score as bonus words, the verdict's `bonus`), Slider `wordSlideRev 6` (par =
  the proven fewest slides; Reset asks first), Lookout `wordSearchRev 6` (the round goes on after the sixth word, Done;
  speed measured at the sixth word), Roundabout `wheelRev 5` (`letterWheelBankRev5.server.ts`,
  `bun scripts/letter-wheel-bank.ts --rev5 [--check]`: common-answer slot words, at most two of three letters),
  Cryptogrid `codewordRev 6` (only letters shown wrong cost the clean crack; the selection jumps on). Display: Interlock
  live red runs and drag back to the tray, Forage's miss pill, Roundabout's miss vs repeat, Swapword's intro swap.
  ElevenLabs list: `docs/sound-cues/word-elevenlabs.md`. Checks: word-overhaul-check; screens `scripts/screens/word.ts`.
  Reveals (Joe's reveal brief): on the new stamps only (`overhaulReveal(puzzle)`, `REVEAL_FROM` in wordOverhaul.ts; older
  stamps draw their reveal exactly as before) each game's reveal is built from `src/components/puzzles/WordReveal.tsx`
  (the score's numbers as tiles, the board large, Solution / Yours through the shared switch, words as chips; styles
  `src/polish-word/word-reveal.css`).
  *Stage 2, the effects* (15 Nov 2026, on #422's kit): every moment through `wordFx` (`src/components/puzzles/wordFx.ts`:
  the kit's effect on the piece's own element plus the game's cue), 81 cues named in `word-elevenlabs.md`, each with a
  placeholder in `scripts/sound-review-nov-2026/make.py` behind NEW_GAME_SOUNDS and a NEW_GAME_SOUND_REPLACES entry (the
  kit or game sound it stands in for); the round end in each reveal (`RevealChips drop`: words drop in with
  `shared.wordDrop` ticks, the longest `shared.wordLongest`; `RevealNumbers countAfterMs` counts the numbers up after).
  Clips in the gallery; `bun scripts/shots/capture.ts … --video=<dir>` records a run. Stage 3 (levels) follows.
  *Intro demos* (15 Nov 2026, the merge captain's plan): every older Word demo is stopped (`WORD_OVERHAUL_PRESENTATION`
  in wordInput.ts, and `wordDemoStampOk` in `src/lib/duel/wordDemoStamps.ts`: a demo plays only on the game's own stamp as
  rooms deal it, read from the dealt signature; Strikeout's rev-4-only rule is gone); the runs to record are
  `scripts/fixtures/word-demos.json` (`bun scripts/word-demos-record.ts`: the near-perfect kit on today's intro example),
  proved by word-demos-check (each run scores exactly the server's grade). Nothing saves a demo; the manual "Save intro
  demos" workflow does after the final merge. Effect moments' own cues go through `effectCue` (wordFx.ts), the finish
  cues through `wordCue`. The workflow runs `scripts/word-demos-save.ts` (DEMOS_URL, INTRO_DEMO_KEY, DEMOS_GAMES,
  DEMOS_DRY / `--dry`; flags win; exit 0 / 1 / 2): headless Chromium plays each fixture run on the real stage in
  practice's dev mode (one step player a game, `scripts/word-demos-players.ts`), refuses unless the served deal's public
  half and the sent answer are the fixture's, then presses Save as intro demo.
  *Stage 3, levels* (15–16 Nov 2026, on #432's framework): each Word game's entry is its own file
  (`src/lib/levels/word/<game>.ts`: settings and one plain `ABOUT` line a level, read by `levelAbout` for the round
  intro, the "?" help's Levels block and the game page) and its level deal `src/lib/duel/levels/<game>.server.ts`
  (`dealWordLevel` in wordLevels.server.ts, hooked in generateUnstamped, never reached at Normal); the table of every
  game's levels is in `docs/design/game-reviews/word.md` "Stage 3". A level's clock is the puzzle's own `timeLimitMs`;
  boards that grow do so in rows (Lookout 10 × 11 / 10 × 12, Roundabout up to 9 × 12). Proofs: Strikeout, Lookout,
  Cryptogrid and Swapword prove one answer (Strikeout's and Cryptogrid's Expert by a person-like solver,
  `strikeoutSolver.server.ts`, `codewordHuman.server.ts`); Nucleus, Forage, Interlock, Slider and Roundabout are open
  by design. Banks: Roundabout `letterWheelBank{Easy,Hard,Expert}.server.ts` (`scripts/letter-wheel-bank.ts`), Lookout
  `wordSearchLevelBank.server.ts` (`scripts/word-search-level-bank.ts`), Cryptogrid's Expert list
  `codewordExpert.data.ts` (`bun scripts/codeword-expert-bank.ts [--check]`), each rebuilt byte for byte with `--check`.
  One check a game, `scripts/<game>-levels-check.ts` (helpers `word-levels-lib.ts` / `word-levels-shared.ts`): clocks,
  Normal byte for byte, the same deal for all, the rules, the proof or open reason, tuning bands and the step up.
  Cryptogrid: Easy 8 starting letters / 120 s, Hard 5 / 75 s, Expert 4 / 70 s on the 666 bank boards the person-like
  solver cracks from four letters alone. Slider: Hard 7 slides / 60 s, Expert 8 / 50 s, its step measured by a person-like
  solver that searches for the slides itself (`scripts/slider-human.ts`, runs in `scripts/fixtures/slider-human-levels.json`
  by `bun scripts/slider-human-record.ts`; the kit reads the stored line, so it scores ~200 everywhere). Shots `bun scripts/shots/word-levels-shots.ts --url=<origin> [games…]`. Cryptogrid `codewordRev 7`
  (`CODEWORD_REV_NAMES`): a full grid that isn't cracked is answered with the words on it that aren't real words
  (`CwView.nonWords`), which flash red on the live board.
- **The Action overhaul, stage 1** (15 Nov 2026, phase 2 step 4; `docs/design/game-reviews/action.md`, gallery
  `docs/design/pages-review/action/GALLERY.md`, sounds for Joe `docs/sound-cues/action-elevenlabs.md`, which the cue sheet
  skips; slots nothing fires yet are in `docs/sound-cues/action-overhaul-stage2.md`; screens `scripts/screens/action.ts`).
  Every game is edge to edge (its fill continues its own scenery beside and below the fixed world, repainted by
  `sceneKey` only when the setting's step changes) and its setting evolves through the round (display only, from the sim,
  the same for everyone). Three new stamps for grace (no run ends on the first slip at Normal):
  - *Roofbound* `flipRev 13` (`FLIP_REV_GRACE`): a crash with no save respawns on the spot, every crash costs 10 s of clean
    time; clean time full at 55 s, perfect landings at 5 of 8 (`FLIP_V13`); deal `flipDealV13.server.ts`
    (`bun scripts/flip-deal.ts --rev=13`), `pinFlipPreGrace(true)` deals 12; basalt, lava rivers, heat rising (`flipCaveHeat`);
    no "Bonuses" reveal tile. "Sweet spot" challenge now five sweet spots. flip-overhaul-check.
  - *High Rise* `skylineRev 11`: 3 lives (`SKYLINE_V11_LIVES`, a miss costs one, 30 ticks of ignored taps after), a wide
    block after 5 trims in a row (`SKYLINE_V11_TRIM_RUN`); rev 10's parts; dusk to night by floors (`skylineNightStep`),
    concept A's city, a plaza, the LIVES chip. skyline-overhaul-check.
  - *Orbit* `orbitRev 15` (`ORBIT_REV_GRACE`): a crash or empty tank with no checkpoint respawns at the planet left after
    `ORBIT_GRACE_HOLD_TICKS` (180); the same 96-course bank re-proved; `pinOrbitPreGrace(true)` deals 14; shaded turning
    planets (`orbitPlanets.renderer.ts`), the sun's warmth up the course, two rows of big pills, SET CHECKPOINT held 450 ms
    (`CheckpointHoldButton`), the capture chain counting `orbitSlips`. Bands `bun scripts/orbit-grace-bands.ts`.
    orbit-overhaul-check.
  - Display only, no stamp: *Grappler* (the jungle deepening by `swingJungleDepth`, moving river, 12 px grab loops, a
    1.35× held vine, HUD 1.3×; one stretch count, 51 a course; swing-overhaul-check), *Moon Climb* (a moonrise by height,
    `moonNight`, slate walls, sharper blades, RIDES n/6 and SCROLLS n/3 in the HUD, a hits line on the reveal from the
    stored Hits stat; ricochet-overhaul-check), *Iron Wall* (clear, dusty desert, battle smoke by wave in
    `bastionLook.ts`, S/M/H badges and outlines on far tanks past `BT_FAR_MARK_Z`, a one-time reload-swipe tip, a navy and
    gold panel; bastion-overhaul-check). Intros are `ArtStill`s from each renderer on its live stamp. The materials pass
  (Joe, 15 Nov 2026: real light on materials, no glare over panels or numbers, never flat) is drawn in code and cached per
  size, except Orbit's planets (stage 2): nine surface maps baked in Blender by `scripts/orbit-planets-blender.py`
  (procedural materials, fixed seeds, `--check` rebuilds byte for byte; Blender as a Python module from a venv outside the
  project), 363 KB in `public/orbit/planets/` (`orbitPlanetMaps.data.ts`), projected and lit by `orbitPlanets.renderer.ts`
  inside each collision circle, icy worlds taking only a cold cast (`orbitIceCast`). **Re-run the Blender script after
  changing a material.** `pinSkylinePreLives(true)` deals skylineRev 10 (deal pin `skylinePreLives`).
- **The Action overhaul, stage 2** (15 Nov 2026; display, sound and reveal only except two stamps; each game's page in
  `docs/arcade-standard/` has a stage-2 section, gallery "Stage 2" subsections). Two bigger-hero stamps with re-proved
  deals: *Grappler* `swingRev 18` (`SWING_REV_BIG`, a 14 px body set only inside `withBody`, `SWING_BIG_DEAL` from
  `bun scripts/swing-slide-deal.ts --rev=18`, `pinSwingPreBig(true)` deals 17, hero `GRAPPLER_V18_SCALE` 1.4×) and *Moon
  Climb* `ricoRev 4` (`MOON_BIG_REV`, a 34 × 68 body, `ninjaBodyFor`, towers proved in the sim, `pinRicoPreBig(true)` deals
  3); art-check holds each new figure in its own entry (Joe's approval), the old stamps exactly as main. Every game's effects
  from Joe's list are drawn by its own renderer from the sim (flipFx.ts, swingEffects.renderer.ts, orbitEffects.renderer.ts,
  bastionLook.ts, skyline.renderer.ts, ricochetNinja.renderer.ts); the six Action games draw no edge glow
  (`ACTION_EDGELESS_GAMES` in success.renderer.ts, `arcadeFxEdgeless`; a spec's optional `moment` hook draws the
  replacement); High Rise, Iron Wall, Roofbound and Grappler hold their submit briefly for the end card. The arcade reveal
  draws a game's `PuzzleDefinition.RunPicture` (`GameRunPicture`) in place of the stat tiles: each Action game's run replayed
  from the stored log through the real sim (`replaySwingRun` / `replayOrbitRun` take a no-op `observe`) and drawn as one
  picture with big numbers.
- **The Action overhaul, stage 3: Orbit's bigger planets** (15 Nov 2026; `docs/arcade-standard/orbit.md` "orbitRev 16"):
  `orbitRev 16` (`ORBIT_REV_BIG`, `initBigFrom`, the state's `big` outside the checksum) is orbitRev 15's play exactly on
  the same fuel bank; each body (`r`, collided with by nothing: a catch is the orbit ring) is 140 % where its own path
  leaves the rocket 13 px (`orbitBigPlanets`, `orbitPathClearance`), never smaller, the sun 140 %. All 96 witnesses
  re-proved at 200 (`bun scripts/orbit-fuel-bank.ts --rev=16`); orbitRev 12–15 replay exactly
  (`scripts/fixtures/orbit-big-legacy.json`, recorded on 329286de by `scripts/orbit-big-record.ts`). `pinOrbitPreBig(true)`
  deals 15 (deal pin `orbitPreBig`); `SPHERE_MAX_PX` 224. A finished run on orbitRev 12+ holds its submit
  `ORBIT_SUN_HOLD_MS` (1.5 s) for the sun moment (`orbitEndHoldMs`). Orbit's own Reveal on orbitRev 12+ is the run
  picture. Intro demos for the six Action games: `scripts/fixtures/action-demos.json` (`action-demos-record.ts`, proved by
  action-demos-check, saved by `bun scripts/action-demos-save.ts [--dry]` from `DEMOS_URL` / `INTRO_DEMO_KEY` against a dev
  server, never from a session), stop rules `ACTION_DEMO_REVS` in introDemo.functions.ts.
- **The Action overhaul, stage 3: levels** (15–16 Nov 2026; each game's `docs/arcade-standard/<game>.md` "Levels", with
  its levers, measured tables and Expert seeds for Joe; the levels framework `docs/design/difficulty/README.md`). All six
  Action games offer Easy, Normal, Hard and Expert (`GAME_LEVELS`), max 120 s and grace at every level, 200 proved at
  every level. Normal is today's game for five of them (the deal stamps `level` only off Normal; the sims read it into a
  state field folded into the checksum only when present). **Iron Wall** is Joe's approved exception (too-hard games:
  today's becomes Expert): rooms, rated and the Daily deal `bastionRev 4` Normal; Easy / Normal / Hard are rev 4
  (`BT4_LEVELS`: slower waves, wider green zone, longer and bigger weak spots, 5 / 4 / 3 base hits, fewer heavies, slower
  and bigger drones), Expert deals `bastionRev 3` stamped `level: "expert"`; `pinBastionPreLevels(true)` deals rev 3;
  bastion-levels-check. **Roofbound** (`FLIP_LEVEL_RULES`: speed, moving spikes from none / 8 s / 5 s, sweet spots,
  perfect landings full at 5 / 7 / 9, 5 / 20 / 25 s a crash; per-level proved deals `flipLevelDeals.server.ts`,
  `bun scripts/flip-level-deal.ts`; the course is built during the intro, `prepareFlipCourse`) and **High Rise**
  (`SKYLINE_LEVEL_RULES`: slide, 5 / 3 / 2 px, wind from 30 / 15 / 10, 3 lives at every level, Hard and Expert from 16 Nov 2026; oracle `scripts/skyline-oracle.ts`,
  Skyscraper possible): flip-levels-check, skyline-levels-check, bands `bun scripts/flip-skyline-levels-bands.ts`.
  **Grappler** (`SWING_LEVELS`, `withLevel`: reach, sliding vines, stall limit, pterodactyl, dark runs; per-level proved
  deals `swingLevelDeal.server.ts`, `bun scripts/swing-slide-deal.ts --rev=18 --level=…`) and **Moon Climb**
  (`MOON_LEVELS`: blades, shurikens, ice, lanterns, knock-down, full height 200 / 245 / 260 m; towers proved in the sim):
  swing-levels-check, ricochet-levels-check, bands `bun scripts/action-levels-bands.ts`. **Orbit** (`ORBIT_LEVEL_RULES`:
  tank 240 / 140 / 120, Easy's armed auto checkpoints, Expert respawn only; per-level proved banks
  `orbitFuelBank{Easy,Hard,Expert}.server.ts`, `bun scripts/orbit-fuel-bank.ts --level=…`): orbit-levels-check, bands
  `bun scripts/orbit-level-bands.ts`. Human limits in the tuning are each game's own bot constraint (documented per
  game), measured with main's `scripts/level-tune.ts` (checkpoints every 300 ticks), not #444's.
- **Orbit's slips on screen** (stage 12 N2, 3 Dec 2026; display only, every revision, no stamp;
  `docs/arcade-standard/orbit.md` "What a slip shows"): belts are drawn at the camera's x as well as its y (the expansion's
  view drew them without it since 22 Nov 2026, so the rocket crashed on a belt drawn elsewhere); grace's hold names the
  slip from `src/lib/arcade/orbitSlips.ts` (OUT OF FUEL, OUT OF REACH for orbitRev 17's lost flight, AT THE CROSSING for a
  tap at a figure-eight's crossing, else CRASHED), a lost flight's rocket drifts on and fades for half a second, and every
  figure-eight's crossing is marked faintly. orbitSlips observes the art game's step and never writes to a state.
  orbit-crash-check (~15 s); diagnosis tools `scripts/orbit-crash-causes.ts`, `scripts/orbit-crash-frames.ts`.
- **Cards & Board overhaul, stage 1** (15 Nov 2026, phase 2 step 4; `docs/design/pages-review/cards-board/GALLERY.md`;
  display, input mapping, sound and haptics only, no stamps): Free Cell, Summit, Five Hands and Thirteen draw real
  cards and Mahjong real tiles, Blender renders (`scripts/cards-board-art/`: `textures.ts` paints the faces,
  `render.py` renders them with the pip `bpy` module, `pack.py` writes `public/cards-board/*.webp`; **re-run all three
  after changing `cardFace.renderer.ts` or Mahjong's faces**), drawn by `src/lib/arcade/cards/realArt.renderer.ts`
  (`drawRealCard`, `drawRealFelt`, `drawRealTile`; the flat faces until the images load and in node). On the live stage
  cards slide and flip (`CardMotion` / `CardLayer`, held by each game's view; reveals and replays draw still; reduced
  motion places at once). Reset asks first (`confirmBoxes`, Mahjong's footer question); Free Cell's Undo and Reset are
  labelled buttons under the columns; Five Hands' POINTS is the score; a light `cardFeel()` touch on pick up, place and
  match (haptics-check counts it). The arcade reveal draws `CardsRevealPicture` for the five (final table, three key
  numbers, a run summary). The shared `drawCard` (Full House and the retired games) is unchanged.
  cards-board-overhaul-check (~1 s); skins-default-check pins the four redesigned card games to
  `scripts/fixtures/skins-default-frames-cards.json`; sound slots for Joe's recordings in
  `docs/sound-cues/cards-board-elevenlabs.md`. Stages 2 (effects, with the kit) and 3 (levels and hints) follow.
- **Cards & Board overhaul, stage 2** (15 Nov 2026; the effects, `docs/design/pages-review/cards-board/GALLERY.md`
  "Stage 2"; display and sound only, no stamps): each game's renderer starts its effects from what changed in the sim's
  state (`src/lib/arcade/cards/cardsFx.renderer.ts`: `FxTimeline` on the wall clock, held by the live stage's view, so
  reveals, replays and stills draw none; nothing starts under reduced motion). Mahjong's stage now holds a view
  (`mahjongNewView`, `mahjongArtGameFor(rev, view)`, one game object per revision and view); `mahjongBlockers` (mahjong.ts)
  names the tiles keeping a place blocked. 24 new sound slots (`overCue` in gameSounds.ts: a slot's own file once set,
  the sound that played there before until then; listed in `docs/sound-cues/cards-board-elevenlabs.md`); Free Cell's
  home chime climbs a major scale per rank (`fcHomeRate`). Clips: `bun scripts/shots/cards-board-fx-clips.ts` (the
  flawless lines through the real renderers on a virtual clock; `CardMotion.clock`). cards-board-overhaul-check section 9.
- **Cards & Board overhaul, stage 3** (16 Nov 2026; the levels, `docs/design/pages-review/cards-board/GALLERY.md`
  "Stage 3", each game's page in `docs/arcade-standard/` "Levels"): Easy, Hard and Expert for Free Cell, Mahjong, Summit,
  Five Hands and Thirteen in `GAME_LEVELS`; Normal is today's game exactly (a Normal deal carries no `level` and never
  reaches the level code). Each sim holds its rules (`FC_LEVEL_RULES`, `MAHJONG_LEVEL_RULES`, `TP_LEVEL_RULES`,
  `FH_LEVEL_RULES`, `PY_LEVEL_RULES`) and a level game (`<game>LevelGame`, `<game>GameAt(rev, level)`, read by the stage,
  the replay `replay<Game>Run(seed, raw, rev, level)`, grade.ts, the reveals and the replay steppers). Deals: Free Cell's
  level banks (`freecellDealsLevels.data.ts`, `bun scripts/freecell-level-bank.ts`), Summit's Easy subset (`TP_EASY_DEALS`)
  and Expert bank (`tripeaksExpert.data.ts`, `bun scripts/tripeaks-expert-bank.ts`), Mahjong's 56/88 layouts
  (`mahjongLayoutOf`: a board's layout is told by its length) and Thirteen's level deals (`pyBuildLevelDeal`), all built or
  proved. Hints: an input the sim counts (free on Easy, 5 points on Hard, one on Expert; none on Normal), the move shown
  display only (`fcHintMove`, `mahjongHintPair`, `tpHintMove`, `fhHintRow`, `pyHintMove`; the solvers moved into
  `src/lib/arcade/cards/`), Easy's glow by itself after 8 s idle. Five Hands' levels carry their own `timeLimitMs`
  (`puzzleRunMs` honours it). The intro and "?" help take the level (`PuzzleInstructions` / `PuzzleHelp` `level`, words in
  `src/lib/levels/cardLevelText.data.ts` from `bun scripts/cards-level-text.ts`; Normal lines that state today's numbers
  carry `normalOnly`); a level's intro shows the still, not Normal's demo. Sounds `cards.hint`, `cards.hintIdle`,
  `cards.deadEnd` (silent until set). Tuning: `bun scripts/cards-levels-tune.ts` (each part's average per level); the
  Summit and Thirteen bots model the missing glow as longer search (`NO_GLOW_SCAN`). Intro demos:
  `scripts/fixtures/cards-demos.json` (elite runs on each example deal, `bun scripts/cards-demos-record.ts`), saved by
  `scripts/cards-demos-save.ts` (DEMOS_URL, INTRO_DEMO_KEY), played only on today's stamps (`cardsDemoRules.ts`).
  cards-levels-check (~50 s) and cards-demos-check (~2 s). Second pass (16 Nov 2026, Joe): Summit's Hard and Expert deal
  from the no-wrap bank (Hard its easier deals, `TP_HARD_NOWRAP_DEALS`; Expert its 100 hardest by stock par), Five Hands'
  Hard and Expert stricter hand tables (`FH_TABLE_HARD` / `FH_TABLE_EXPERT`, a pair 10; the intro still takes the level,
  `IntroExample`'s `level` prop), Thirteen's Hard filter adds a three-removal look and Expert deals exactly three Kings
  with a four-removal filter. Measured two ways: the skill-band bots and a player held to human limits
  (`scripts/cards-human-limits.ts`, 0.25 s to react and 0.15 s to move, visible cards only; `cards-levels-tune.ts
  --bots=human`, best tenth reported); cards-levels-order-check (one game a part, `--part=k/5`, ~2–25 s each) fails unless
  every level is clearly below the one before.
- **The Strategy overhaul, stage 1: look and game changes** (phase 2 step 4, 15 Nov 2026;
  `docs/design/game-reviews/strategy.md`, concepts in PR #426; gallery `docs/design/pages-review/strategy/GALLERY.md`).
  **Coral Pop** `bubbleRev 12` (`BUB_REV_FAST`, `docs/arcade-standard/bubble.md`): an 86-bubble reef (9 rows) and the
  fast shot: the release's `c` (0–2, from the drag's length, `bubFastLevel`) runs the shot's flight `c + 1` times a tick,
  the same path only sooner; only bubbleRev 12's input range carries `c` (`bubbleInputRangesFor`); `pinBubblePreFast`.
  **Rainbow Bridge** `inkRev 15` (`INK_REV_HILLS`, `docs/arcade-standard/inkbridge.md`): the pot and hill placed level by
  level (`inkV15PotPlan`: lower, higher, further, closer), 14 px birds and no extra birds, from its own proved deal
  (`inkHillsDeal.server.ts`, `bun scripts/ink-big-deal.ts --rev=15 [--check]`); the sky turns to sunset over the ten
  levels (`inkSunset`, display); `pinInkPreHills`. Display only on every revision: Tilt's disc fills the width on
  tiltRev 12 (`tiltFixedZoom(R, big)`) on a darker shaded table whose edge colour the scene continues
  (`WALNUT_TABLE_EDGE`), champagne-gold walls; Gemstone's treasure is a bronze-banded chest with a fall trail and a
  "↓ n" chip (`drawTreasureTrail`); Ball Tracker's marbles drawn 27 px (`MARBLE_DRAW_R`) and bigger cup symbols; Coral
  Pop's candy-glass depth; a rendered cast-iron pot of gold. **No words over the boards**: `ArcadeFxSpec.textBand` /
  `textX` put every pop and banner in a strip off the board (`STRATEGY_TEXT_BAND`, `TILT_X_TEXT_Y`); Coral Pop's own
  BANK / COMBO / TREASURE beside the gun. Light success haptics (marble in Tilt's cup, a Gemstone cascade through
  `matchupCascadeFeel`, Coral Pop's reef cleared, a coin in the pot, a Ball Tracker marble home). Intro stills are real
  frames (`FrameStill`, `public/intro/<type>.webp` from `bun scripts/shots/strategy-stills.ts [--check]`, ~20–43 KB
  each; **re-run it after changing one of these games' look**). Sounds for Joe to record:
  `docs/sound-cues/strategy-elevenlabs.md`. strategy-overhaul-check (~1 min); screens `scripts/screens/strategy.ts`;
  shots `bun scripts/shots/strategy-shots.ts --url=<origin> [--reveal]`. Effects (PR #422) and difficulty levels come in
  stages 2 and 3.
- **The Strategy overhaul, stage 2: rendered materials, effects, reveals** (15 Nov 2026; display only, no stamps;
  gallery `docs/design/pages-review/strategy/GALLERY.md`). Cycles renders (`docs/design/cosmetics-redraws/blender/
  strategy_art.py`, bpy 5.3) in `public/strategy/` (25 WebPs, ~170 KB; hashes in `strategyArt.data.ts` from
  `bun scripts/strategy-art-data.ts [--check]`; **re-run it after re-rendering**): Gemstone's gems, Coral Pop's bubbles,
  Tilt's and Ball Tracker's marbles, Tilt's walnut disc and its lacquer reflection, Captain Joulz by Rainbow Bridge's pot
  (`inkbridge-captain-ready` / `-win`, cheering `INK_CAPTAIN_CHEER_TICKS` after a pot), and the reveal's coin and chest.
  `strategyImage(name)` (`src/lib/arcade/strategyArt.ts`) answers null until loaded and always in Bun, so the code art is
  drawn there and every pixel digest is unchanged; caches key on `strategyArtVersion()`; RoundIntro preloads a game's
  images. Effects (renderers, display only): Tilt's filled cup ringed in its colour, Coral Pop's shot trail, Rainbow
  Bridge's pot coin burst, Ball Tracker's red wrong cup and the cups' pulse before they move. Reveals:
  `StrategyRunSummary` under the score in ArcadeReveal (the stored reveal's axis and tiles; Tilt's times and Gemstone's
  goals from the player's own run replayed on the phone, loaded on demand), styles `polish-layout/strategy-reveal.css`.
  Tiles and intro stills redrawn with the renders (`tile-scenes` waits for them). strategy-overhaul-check sections 5c–5f.
  *Follow-up (Joe, 15 Nov 2026)*: gems re-cut (alternate light and dark facets, softbox glints), bubbles re-lit (a big
  window of light and a rim light), Tilt's walnut face painted calm (numpy, not Cycles), Ball Tracker's oak board and
  walnut grooves (tileable textures `bt-board` / `bt-walnut`, pattern fills in its board layer, keyed on the art
  version), Captain Joulz 70 px (`INK_CAPTAIN_H`, beside the pot, left of it near the right edge). Every agreed effect
  is drawn by its renderer in the #422 kit's variant (`src/lib/arcade/strategyFx.ts`: `strategyFx(kind)` →
  full / lite / reduced, `fxAmount`, `fxMemory` per canvas; pure helpers `tiltPitLip` in `tiltLip.ts` and
  `bubbleNearLine`, shared by renderers and sound observers): Tilt's rim dial, knock nudge, pit-lip wobble and maze
  spin-away; Gemstone's goal sparks and two-step ice crack; Coral Pop's stick squash, reef rumble and flashing warning
  line; Rainbow Bridge's coin wobble, birds flapping away and a miss falling away; Ball Tracker's carry arc, booster
  flash and combo beside the cups. Their 13 sound slots are in the manifest (`url: null`, silent until recorded; the
  ice crack falls back to today's crackle), on the cue sheet through `docs/sound-cues/strategy-elevenlabs.md`'s
  "Wired in stage 2" table. Ball Tracker says "Wrong cup" everywhere (a stored "Wrong tray" is shown the same).
  Effect clips: `bun scripts/shots/strategy-fx-clips.ts` (frames from the real renderer round each moment), joined by
  `python3 -I scripts/shots/strategy-gallery.py <shots dir> <fx dir>`.
- **The Strategy overhaul, stage 3: levels and intro demos** (16 Nov 2026; on #432's framework, `GAME_LEVELS` blocks
  mirroring each sim's own level table; rated play and the Daily stay Normal; Normal is each game's live stamp exactly).
  **Tilt** (`TILT_LEVELS`, `tiltDealLevels.server.ts`): Easy 3 smaller mazes, few pits, no ice; Hard and Expert tighter par
  and more pits and ice; tilt-levels-check. **Gemstone** `matchupRev 13` (`MATCHUP_REV_ICE2`): two-hit ice (2 whole, 1
  cracked, 0 broken; `iceCracked` / `iceBroken`) and `MATCHUP_V13_LEVELS` (Easy 5 colours, small goals, 5 ice, hint at
  3 s; Hard 14 ice, hint at 8 s; Expert 7 colours with a cyan heart, 18 ice, no hint); `pinMatchupPreIce2(true)` deals 12;
  gemstone-levels-check. **Coral Pop** (`BUB_LEVELS` on bubbleRev 12): colours 4 / 5 / 5 / 6 (an orange seahorse drawn
  in code), reef, shots between descents and the aim trail's reach; bubble-levels-check. **Rainbow Bridge**
  (`INK_LEVEL_SETS` on inkRev 15): ink, birds, live levels, par margin, swaying birds on Expert and the pot's width,
  each level from its own proved deal (`inkHillsDeal{Easy,Hard,Expert}.server.ts`); ink-levels-check. **Ball Tracker**
  (btRev 8): marbles, release, cup moves, gold and boosters per level from proved lists
  (`ballTrackDeal{Easy,Hard,Expert}.server.ts`); balltrack-levels-check. Each level reaches 200 through the server
  replay. Intro demos: `scripts/fixtures/strategy-demos.json` (the Elite bot on each game's intro example deal,
  `bun scripts/strategy-demos-record.ts [games…]`), strategy-demos-check (each run scores what the server's replay says,
  the deal is the example deal), `scripts/strategy-demos-save.ts` (`DEMOS_URL`, `INTRO_DEMO_KEY`, `DEMOS_GAMES`,
  `DEMOS_DRY` / `--dry`; refuses a deal that differs from the fixture; exits 0 / 1 / 2; never prints the key), and a
  version rule in `getIntroDemoFn`: a Strategy demo dealt at another level than Normal never plays. Frames:
  `bun scripts/shots/strategy-level-frames.ts`.
  Final pass (16 Nov 2026): Easy made easier (the average bot stars on about a third to a half of runs) on Coral Pop (3
  colours, core full at 50), Rainbow Bridge (a quarter of the birds, a 110 px pot, a clover on the easy line,
  `tricksFullAt` / `cloversFullAt`, speed full with 10 s left) and Ball Tracker (16 marbles every 3.2 s, the course's
  `combo` full at 10); Gemstone's cyan heart (`gem-heart`) and Coral Pop's orange bubble (`bubble-orange`) are rendered
  (`strategy_art.py gem7 bubble6`); each game's "?" help has a help-only "Levels:" line (strategy-overhaul-check).
  Tilt's Normal (elite ~144 under human limits) is noted for Joe's scoring review in docs/arcade-standard/tilt.md.
- **The games foundation** (phase 2 step 4, 15 Nov 2026; `docs/design/game-fx/README.md`, gallery
  `docs/design/pages-review/game-frame/GALLERY.md`; presentation and input mapping only, no stamps). *Effects kit*:
  `gameFx(kind, element, options)` in `src/lib/fx/kit.ts` (tap, pickUp, drop, slide, pour, match, wrong, combo, countUp,
  nearMiss, win, newBest, stars; transform and opacity only, shared sounds through playSound, haptics only through its
  one call site; reduced / lite / calm variants), React pieces in `src/components/fx/GameFx.tsx`; **family sessions use
  these, never a second kit**; fx-check. *Game timer*: the player's choice, Settings → Appearance → Game timer (Bar, the
  default: a gold bar with no seconds until the last 10 s, red then; Ring; Chip; `gameFrameConfig.ts`, `useGameTimer`;
  every look keeps the 60 px header and the timer's accessible label; game-controls-check).
  *The arena* (`src/lib/gameFrame/arena.ts`): a computer's or a sideways tablet's (≥ 1024 px) live round has no header;
  its timer, score, best, stars, the board's progress and status pills (hidden on the board, so each number shows once),
  goal, practice's next challenges, menu and Controls tab are portalled once into the side panel (`ArenaGamePanel`; the
  top of the room panel in a room); on a phone a puzzle's board and controls sit together at the bottom
  (phone-gap-check); the identical world at the largest uniform scale (arena-world-check). *Controls*:
  `src/lib/gameControls.ts` (schemes per game, chosen from the game menu, the Controls tab and Settings; input mapping
  only; game-controls-check). The reveal's verdict row is the shared result card (`reveal-result`) with practice's
  stars and new best (`RevealPayoff`).
- **The Retro overhaul** (phase 2 step 4, 15 Nov 2026, `docs/design/retro-overhaul.md`; stage 1 of 3: look and game
  changes, then the effects kit, then levels): Tempo `beatRev 12` (a missed note scores 0, not −2; beatRev 11's play),
  Rally `rallyRev 13` (two blue-ball lives, a missed ball serving again after 1.5 s; spin shots 2 each up to 10, core
  130), Fission `burstRev 12` (wave clears run out at three times the quick time; burstRev 11's play) and `burstRev 13`
  (bigger atoms, `burstRadius`), Pinball `pinRev 7` (one J-O-U-L-Z set fills its part), Meteor `snakeRev 13` (the edges
  wrap, core full at 36) and `snakeRev 14` (rocks in three sizes, `snakeRockShape`), Breaker `brkRev 12` (a 9-row
  clearable wall), Wavefront `wavRev 14` (hold and lift for a charged shot). **No Retro text below 11 px**, labels and
  pops included (`retroText`, polishA1's pops and the success layer's Retro pops floor at `RETRO_HUD_MIN_PX`;
  retro-overhaul-check renders every game's run in Node, `scripts/retro-render-lib.ts`, and fails on a smaller draw).
  Looks: lit pixel materials (balls, paddles, enamel bricks with one icon a power, glass atoms and domes, lacquered
  blocks), Hover's pixel nebula, Tempo's lane buttons, Rally's two-tone dithered court, Meteor's glowing tail,
  Spacewalk's nebula, lit ships and bigger astronaut; intro stills are real frames (`ArtStill`, which may take an
  autopilot). In-world effects go through `retroFx.renderer.ts` (an event log per canvas, aged by sim ticks) and
  `retroMoments.ts` (near-misses read from positions, shared by the renderer and the sound observer). Checks written for
  the stamps before pin `preRetro` (`pinPreRetro`); `RETRO_REVS` in `scripts/scoring-targets-revs.ts` maps the score-only
  stamps to their play; `ARCADE_STANDARD` entries may carry `specFor(rev)` (Rally's rev-12 rounds keep their three part
  names). retro-overhaul-check proves it; `scripts/screens/retro.ts` draws the ten Retro game pages;
  `bun scripts/shots/retro-frames.ts` draws the gallery's frames; Joe's sound list is
  `docs/sound-cues/retro-elevenlabs.md`. **Stage 2** (15 Nov 2026; display, sound and the reveal only, no stamps): the
  text floor is on screen (`src/lib/arcade/retroScale.ts`: no Retro text under 11 px on a 390 × 844 phone, each world's
  floor in its own pixels, `withRetroTextFloor`; retro-overhaul-check measures it at that phone's scale); every Retro
  game's in-world effects go through `retroFx.renderer.ts` and `retroMoments.ts` (near-misses shared with the sound
  observers), 32 new sound slots silent or on their old stand-in until Joe's files (arcade.md / arcade-effects.md,
  retro-elevenlabs.md); the answer reveal shows `RetroRunSummary` (key numbers, the run's timeline, the final board for
  Breaker, Meteor and Blockzone), worked out by replaying the stored run on the phone after the first paint
  (`src/lib/replay/retroSummary.ts`; retro-summary-check); the demo rules accept the new stamps (`SAME_PLAY_DEMO_REVS`
  rally, beat, blockfall); the reveals are `retro: reveal, <game>` screens in theme-check and no-wrap-check (the room
  harness's `arcadeRun`), drawn for review by `bun scripts/shots/retro-reveal-shots.ts`.
- **The Retro overhaul, stage 3: levels, payoffs, demos** (16 Nov 2026, `docs/design/retro-overhaul.md` "Stage 3: the
  levels"): every Retro game has Easy, Hard and Expert as plain data in `src/lib/arcade/retroLevels.ts` (listed in
  `GAME_LEVELS`; Normal is the dealt stamp, no `lv`, so rated play and the Daily are unchanged), carried on the run's state
  (`lv`, set at init by `withRetroLevel` or the game's own `…For(level)`); **every place that builds a Retro game from a
  stored puzzle passes `puzzleLevel(puzzle)`** (stage, `replay…Run(seed, raw, rev, level)`, grade.ts, steppers.ts, the
  bots' `RETRO_LEVEL_GAMES` in games.ts). New Normal stamps: Hover `hoverRev 11` (starts shielded), Meteor `snakeRev 15`
  (the first crash forgiven), Spacewalk `crossRev 13` (lighter traffic), Wavefront `wavRev 15` (hit boxes 3 px larger,
  `WAV_V15_HIT_PAD`; dealt only from `WAV_DEAL`, seeds with a witness at 200 through the server replay at every level,
`bun scripts/wavefront-big-deal.ts [--check]`, wavefront-deal-check), Pinball `pinRev 8` (outlane saves counted; pinRev
7's play), each pinned off by `preRetro`. Round-end
  payoffs on the presentation clock (`retroEndAge`, `retroPayoffBanner`, the stage holds the submit `RETRO_PAYOFF_MS`).
  Fission's one-thumb option (`src/lib/arcade/fissionThumb.ts`, Settings → Game controls) and Tempo's D F J K keys are input
  mapping only. Intro demos: `scripts/retro-demos.json` (bot runs on each game's intro example deal and dealt stamp,
  `bun scripts/retro-demos-record.ts`), retro-demos-check, and `scripts/retro-demos-save.ts` (DEMOS_URL, INTRO_DEMO_KEY,
  DEMOS_GAMES, DEMOS_DRY; through saveIntroDemoFn from a page of a dev server; never run against the live database by a
  session). Measure levels with `bun scripts/level-tune.ts <game> --level=all`. Shots `bun scripts/shots/retro-stage3-frames.ts`.
- **Home Run and Top Bins overhaul** (phase 2 step 4, 15 Nov 2026; `docs/arcade-standard/homerun.md` "homerunRev 5",
  `freekick.md` "freekickRev 5", gallery `docs/design/pages-review/home-run-top-bins/`): **Home Run** `homerunRev 5`
  (`src/lib/arcade/homerunInnings.ts`, its state `inn` on HomerunState): one innings, 117 s, three outs; read the pitch
  (a fixed count outside the zone), swing or take, Contact or Power (kind 2), swipe to aim (kind 5), runners and runs;
  runs 100 + home runs 40 + perfect streak 40 + good eye 20. **Top Bins** `freekickRev 5`: wind (the target solved in
  still air, `fkCalm`), three strikes from the stroke's shape (`freekickStroke.ts`, the SHOT's `d`: curler, driven,
  dipping), the keeper's lean, a jumping wall on some kicks (`fkV5WallLift`); goals 120 + targets 40 + skill shots 30 +
  five in a row 10. Both have four levels (`HR_LEVEL_SETTINGS`, `FK_LEVEL_SETTINGS`; the stored `level` field, absent for
  Normal, the difficulty framework's form; `generateHomerun(level)` / `generateFreekick(level)`), each dealt from its own
  proved deal (`homerunDealV5.server.ts`, `freekickDealV5.server.ts`, `bun scripts/homerun-innings-deal.ts` /
  `freekick-layered-deal.ts [--check]`); bands `bun scripts/homerun-innings-bands.ts` / `freekick-layered-bands.ts`.
  Captain Joulz bats (the batter in his kit) and kicks (`sportsCaptain.renderer.ts`). Reveals: each draws its own run
  picture (the field with every batted ball, the goal frame with the ten kicks) through ArcadeReveal's `summaryVisual`
  (`hasArcadeSummary`, `src/lib/duel/arcadeSummary.ts`). Sound slots wait for `docs/sound-cues/home-run-top-bins-elevenlabs.md`.
  Effects (stage 2, on #422's kit): in-game moments stay in the renderers and sound observers (the kit's rule for canvas
  games); the DOM pieces use the kit: Contact / Power presses `tap`, the reveals' marks land in turn (`useLandInTurn` in
  `SportsRevealParts.tsx`, the kit's `drop`, silent) and their stats count up (`FxCountUp`, silent); sports-overhaul-fx-check. Intro demos: bot runs on each game's intro example deal (dealt stamp, Normal) in
  `scripts/fixtures/home-run-top-bins-demos.json` (`bun scripts/home-run-top-bins-demos-record.ts`), saved by the manual
  "Save intro demos" workflow after the final merge (`scripts/home-run-top-bins-demos-save.ts`: DEMOS_URL,
  INTRO_DEMO_KEY, DEMOS_GAMES, DEMOS_DRY / --dry; the intro example deal, so the Save demo function takes it; exits 0 /
  1 / 2); only rev-5 Normal demos play (`sportsDemoRules.ts`); home-run-top-bins-demos-check.
  Levels (16 Nov 2026, Joe: a clear step up, Normal comfortable, Expert humanly possible to score well on, measured on
  the elite bot under human limits, `HUMAN_LIMITS` in `scripts/arcade-skill-bands/human.ts`, `level-tune.ts
  --human-limits`): Top Bins deals **freekickRev 6** (`FK_V6_EASE`: Easy and Normal count the hoop 1.35× and the open
  side from 0.6 m; `FK_LEVEL_SETTINGS_V6` / `fkLevelSettings(rev, level)`: Hard and Expert a quicker keeper and more
  wind; `FK_V6_CORE_FULL`: Goals full at 1,200 / 1,250 units on Hard / Expert; its own proved deal
  `freekickDealV6.server.ts`, `freekick-layered-deal.ts --rev=6`; rev 5 untouched); Home Run's Hard and Expert retuned in
  place on rev 5 (never dealt outside the branch; faster pitches, `ballOff` balls nearer the edge; Easy and Normal
  unchanged). Expert proof `bun scripts/home-run-top-bins-expert-proof.ts`.
  Checks: homerun-innings-check, freekick-layered-check; frames `bun scripts/shots/homerun-innings-frames.ts`,
  `freekick-layered-frames.ts`. Rev 1–4 of both replay and score exactly as before.
- **The effects pass** (15 Nov 2026, `docs/design/effects-pass/README.md`, gallery
  `docs/design/pages-review/effects/GALLERY.md`; presentation only, no stamps, RoundIntro's behaviour and timing unchanged):
  Prepare to Duel's players' mini cards arriving (`DuelLineup`) and a richer build-up; five round-title backdrops in turn
  (`ROUND_BACKDROPS`) with the round's numeral behind the title and a bigger final round; a small, freshly built strike on
  each of 3-2-1 (`countdownStrike`, every strike varied); one entrance for the reveal and results screens
  (`useMomentEnter`) and a page fade; the kit's moments on badges, pass level-ups and claims, season rewards, challenges,
  tournament results, new trophies and the rating count-up (`useAppMoment`). New overlay parts are `rich` (celebrations on,
  full effects) and listed in reduced-motion-end-check. Also: the phone status panel above a puzzle's board (`PhoneStatus`,
  phone-gap-check), the room's finished strip below the timer bar, the reveal heading from `revealHeading.ts` ("Your
  answer" / "The solution" / "Answer and solution") and compact shared reveal rows on short phones (`SHORT_REVEAL_QUERY`).
  app-moments-check (~1 s).
- **Logic overhaul 2** (15–16 Nov 2026, phase 2 step 4; gallery `docs/design/pages-review/logic-2/GALLERY.md`): Tents
  and Trees, Shikaku, Lamplighter, Trail, Loopline, Regions, Island Link. *Look*: Blender-rendered pieces
  (`scripts/logic-art/render2.py`, cut by `bun scripts/logic-art.ts [--check]` to `public/logic-art/`,
  `src/puzzles/logicArt.data.ts`), styles `src/polish-logic/logic-2.css`. *Game changes* (`logicOverhaul2.ts`, pin
  `preLogic2`): Trail `depthRev 3` (2.5 a undo), Regions `fillominoRev 2` (a stroke one mistake). *Reveals*
  `src/puzzles/logic2Reveal.tsx`. *Effects* on #422's kit, sound slots in `docs/sound-cues/logic-elevenlabs-2.md`
  (library stand-ins). *Intro demos*: `scripts/fixtures/logic2-demos.json` (`bun scripts/logic2-demos-record.ts`, which
  plays each intro example on the practice screen for the server's grade and measures every touch in the intro's own
  demo player), logic2-demos-check, `scripts/logic2-demos-save.ts` for the Save intro demos workflow; older demos stop
  (`LOGIC2_PRESENTATION`, and Trail / Regions before their stamps). *Levels* (stage 3; `src/lib/duel/logicOverhaul2Levels.ts`, re-exported by `logicLevels.ts`,
  spread into GAME_LEVELS): every level keeps Normal's width and grows downwards; each Easy / Hard / Expert board must
  be finished by a person-style solver (`logicHuman.server.ts`: deduction plus one-step trials, never guessing) inside
  the level's band of trials (`logicLevelDeal.server.ts`); Trail Hard / Expert and Regions Expert come from banks
  (`logicLevelBank.server.ts`, `bun scripts/logic-level-bank.ts [--part=k/n | --merge=n | --check]`). The kits'
  thinking time per move scales by level (`LEVEL_THINK`, `LEVEL_THINK_GAME` in `scripts/puzzle-fairness/kit.ts`).
  Checks: logic-overhaul-2-check, logic2-demos-check, logic-levels-check (quarters on shards a, c, f and g, `--part=k/4`, by game; `CHECKS_FULL=1`: every bank entry).
- **The Speed levels** (the Speed overhaul, stage 3, 15–16 Nov 2026; `docs/design/speed-art/README.md` "Levels"): Flash,
  Ascend, Don't Break the Chain, Bonk, Tenfall and Pull! offer Easy, Hard and Expert, each level's settings in ONE place,
  `src/lib/levels/speedLevels.ts` (listed in `GAME_LEVELS`; dealt by `src/lib/duel/speedLevels.server.ts`), each deal
  stamping what its grader reads (`flashMs`; `moveMs` / `timeLimitMs` / `descending`; `chainLevel`; `bonkLevel`; `tenLevel`
  with its stages; `pullLevel`), so a retune never changes a stored round and Normal is byte for byte today's. Level lines,
  goals and how-to lines follow the level (`speedLevelLine`, `speedLevelInstructions`, `speedLevelGoal` through
  `useGoalText`). Tuning `bun scripts/speed-levels-tune.ts` (the elite player under Joe's human limits, and the 140 ms elite);
  speed-levels-check (~13 s). Intro demos: `scripts/fixtures/speed-demos.json` (Normal), speed-demos-check,
  `scripts/speed-demos-save.ts` for the Save intro demos workflow.
- **Apex's levels** (stage 3, 16 Nov 2026, `docs/arcade-standard/racing.md` "Levels"; no stamp: Normal is racingRev 4
  byte for byte): Easy, Hard and Expert in `GAME_LEVELS.racing`, stamped on the deal as `racingLevel` (gravel keep, kerb,
  wall, Expert's tighter hairpins, a per-level par pace and spread, display aids) and carried in the sim's state (`lv`,
  in the checksum); the replay reads the stored copy (`replayRacingRun(seed, raw, rev, racingLevel)`). Each level deals
  from its own proved deal (`racingDealV4Easy/Hard/Expert.server.ts`, `bun scripts/racing-deal.ts --rev=4 --level=…`).
  Level lines for the intro and help: `src/lib/levels/levelNotes.ts`. racing-levels-check (~3 s);
  `bun scripts/racing-levels-bands.ts` measures the bots per level.
- **Curl Champ's levels** (stage 3, 16 Nov 2026, `docs/arcade-standard/curling.md` "Levels"; no stamp: Normal is curlRev 4
  byte for byte, a Normal deal carries no `level`): Easy 2 reds 60–130 cm with the whole aim path, Hard 4 reds 30–90 cm,
  Expert 5 reds 20–70 cm with no HOUSE zone or aim line, all 120 s; Easy's Stones part full at 60. Each level deals from
  its own proved bank (`curlingLevelBanks.server.ts`, witnesses `scripts/fixtures/curling-witness-levels.json`, 30 a
  level at 200 through the server replay). curling-levels-check (~10 s).
- **The Retro and Action ladders (D5)** (23–27 Nov 2026, `docs/polish-plan-final/prompts/d5-retro-action.md`; each game's
  `docs/arcade-standard/<game>.md` "Levels (D5, 23 Nov 2026)" has its table): Easy, Hard and Expert for the ten Retro and
  six Action games, one lever each (Iron Wall tanks a wave and a fourth lane from Hard; Tempo lanes 3 / 4–5 / 5 / 6;
  Blockzone gravity; Wavefront bolts a volley; Fission atoms; Hover gaps and shields; Spacewalk traffic; Meteor rocks;
  Rally paddle; Breaker rows, paddle and lives; Pinball flipper length; High Rise block width; Moon Climb blades and
  knock-down; Roofbound running speed; Orbit belts, tank and checkpoints; Grappler the pterodactyl from the first vine),
  each level's settings in the sim's table (frozen under its stamp) and mirrored in `retroLevels.ts` / `gameLevels.ts`.
  Normal plays as before on refitted scoring lines (Joe's rule of 23 Nov 2026; Tempo's Normal now deals only charts two
  thumbs can play); rated play and the Daily deal Normal. Stamps: `skylineRev` 12, `ricoRev` 5 (the 30 × 60 ninja),
  `burstRev` 14 (atoms 35 / 24 / 15 / 9), `wavRev` 16 (the wider formation), `orbitRev` 17 (the lost flight), `bastionRev`
  5, `beatRev` 13, `blockfallRev` 3 (levels only; Normal stays blockfallRev 2), `hoverRev` 12, `crossRev` 14 (levels only;
  Normal stays crossRev 13), `snakeRev` 16, `rallyRev` 14, `swingRev` 19, `brkRev` 13, `pinRev` 9 and `flipRev` 14 (levels
  only; Normal stays flipRev 13); each with its era pin at the end of `DEAL_PINS` (Spacewalk's levels need none)
  (`ricoPreMid`, `burstPreSmall`, `wavPreWide`, `skylinePreCount`, `orbitPreLost`, `swingPreLadder`, `bastionPreLadder`,
  `beatPreLanes`, `blockfallPreLevels`, `hoverPreFit`, `snakePreLadder`, `rallyPreLadder`, `breakerPreLadder`,
  `pinballPreLadder`, `flipPreLadder`). **Every level, Normal included, deals only seeds on which a player held to the
  human limits (`HUMAN_LIMITS`: 0.25 s to react, 0.15 s to move) scores 200 through the server replay**, so every deal is
  completable: per-level proved deal files (`src/lib/duel/*Deal*.server.ts`, `*LevelDeals.server.ts`, Orbit's
  `ORBIT_LADDER_BANKS`), each built by its script with `--check`; Moon Climb's towers are proved in the sim. Older stamps
  replay and score exactly as before (`scripts/fixtures/d5-levels-legacy.json.gz`, all sixteen games at every level,
  replayed by retro-levels-check, plus each game's own legacy fixture). Ladder figures (the average player and the
  realistic elite under the limits, 96 deals a level): `scripts/fixtures/d5-ladder-<game>.json.gz` by `bun
  scripts/d5-ladder-record.ts <game> --deals=96`, measured with `scripts/d5-ladder.ts` / `d5-ladder-lib.ts`. **Since 27
  Nov 2026 sessions don't decide difficulty** (Joe tunes the levels himself after playtests): the figures are reported,
  never targets; the ladder checks re-play a sample of them and prove the deals, nothing more. Lever pictures:
  `src/lib/levels/pictures/retro-action.tsx` (`LEVER_PICTURES`, one SVG per game drawn from its level's own settings,
  tokens only) for P2's level slot; each game's "?" help has a help-only "Levels:" line saying what Easy, Hard and
  Expert change (`instructions.ts`, written after P2's #471; High Rise's and Roofbound's read their sims' tables). Checks: `<game>-ladder-check` for all sixteen (shared helpers `scripts/ladder-check-lib.ts`)
  and retro-levels-check. Moon Climb's widest poses reach past its hit box on every revision (an art issue for A3).
- **Stage 4 PR 4.1: the reveal meter, LiveWord and StageBackdrop** (30 Nov 2026; display only, no stamps, no server
  change; Joe's gallery v7, stage 8's backdrop spec). *The reveal meter* (`src/components/results/ArcMeter.tsx`, rules in
  `src/lib/results/meter.ts`): a fine gold 270° arc on 0–200 drawn to the stored score round the reveal's own score
  element (the one `data-reveal-score`), faint marks at 150 and 190, the ★ at 175 and 200 in practice (plain marks in
  rooms and the Daily), the best as a cyan dashed mark (practice's best; a room's from `arcadeRoomBest`), and one line:
  "N off a star" only from 165 to 174 in practice, "N off your best" within 10 elsewhere. Arcade reveals draw the full
  arc (a room's folded reveal fits it down to 88 px so the chart keeps its height). **Puzzle answer reveals** draw it
  inline (`ArcMeter inline`, 1 Dec 2026, Joe's hard rule that nothing makes a board smaller): a small dial in the verdict
  row where the score line was, drawn out of the row's flow at its height (`data-has-meter`, the row keeping the score
  line's 30 px minimum), its `StoredScore` number small inside (the `InArcMeter` context, "points" for screen readers),
  so every answer board lays out exactly as before: answer-board-size-check (headless Chromium, ~5 min) measures every
  active puzzle's room answer board and stage at 375×667 and 390×844 against main's
  (`scripts/fixtures/answer-board-sizes-main.json`, recorded on main e295fed3 with `--record`). Static here: the charge,
  tier words and bars arrive in PR 4.3. *LiveWord* (`@/design/components`): light runs
  through the letters, then soft gold pulses, then rest (reduced motion: a fade; Battery saver: no crackle); its crackle
  is lane C's `crackle.ts`; DESIGN.md hard rule 5's one named exception to "no gradient text". *StageBackdrop*
  (`@/design/components`, `src/design/backdrop.css`, the six `--jz-stage-*` tokens): spotlight, depth and versus modes,
  one warmth 0–1 easing over 450 ms (quarters under reduced motion and Battery saver, which also drops the vignette);
  PhoneShell draws it inside `.screen-background` (so the home-bar strip stays on top): the spotlight from its `backdrop`
  prop (round results 0.25, standings 0.3, set in the room route) and the depth on every answer reveal. Stage 8 reuses
  both. results-meter-check (~1 s).
- **Stage 8's show kit** (PR 1, 1 Dec 2026; Joe's plan v5, gallery https://claude.ai/artifact/NdVpuDuF3d2quVYN5Pig3D; display
  only, no stamps, no server change): `src/components/moments/show/` (`GoldRule`, the hairline drawn from its centre;
  `CardArc`, stage 1's Arc struck once, then dimmed to a third; `CardSlot`, where a player card stands and how it arrives:
  slide left / right or drop, each settling 2 px, never a bounce, the motion on the slot's outline so stage 6's card
  carries over; `blank` for names last, `nameDrop` for a name landing on a blank), styles `src/design/show.css` (every
  arrival a fade in place under reduced motion). `src/lib/fx/showTimings.ts` is the one timings table: the versus screen
  inside today's 6.0 s Prepare to Duel, the lineup (80 ms a card), and the winner reveal and podium as one scene with names
  last and no stakes step (`scenePlan`, `winnerRevealMs`: 2 players 6.3 s, 3 8.2 s, 6 9.55 s, 16 10.0 s; a close finish,
  the photo-finish rule's 1–5 apart, +1 s). Nothing reads `winnerRevealMs` until PR 3 switches the server and the room
  to it. **Every tier word is in `src/lib/words/tiers.ts`** (combo callouts, result tiers, rating tiers; their names are
  under review): lane C's milestones and W3a's tiers read it; never type a tier word anywhere else. Uses stage 4's
  `StageBackdrop` and `LiveWord`; builds no background of its own. show-kit-check (~1 s).
- **Stage 4 PR 4.3: the reveal sequence, tiers and living words, with the puzzle reveal's opening beat** (1 Dec 2026;
  display and sound slots only, no stamps, no server change; the gallery's playable reveal and Joe's approved frames).
  ONE timeline table, `src/lib/results/timings.ts` (`sequencePlan(score, surface)`, `valueAt`, `tierAt`): arcade reveals
  charge the arc from 200 ms over min(1,400, 600 + score × 4) ms, holding 140 ms at each tier mark passed below the
  score, then settle (1.03 → 1) and glide the chip in 260 ms after the landing; puzzle answer reveals are its puzzle row
  (550 ms with 70 ms holds, the word at 550, the glide 750–1,050). Tiers in one file, `src/lib/results/tiers.ts`
  (Charged 150, Supercharged 175, Overload 190, Lightning 200); the top tier's glow from lane C's pieces only
  (`tierGlow.ts`: `edgeFlash`, `edgeHold`, the Surge motif); stings `shared.tier.*` (manifest, `url: null` until Joe's
  files). The arcade reveal plays it through `useRevealSequence` (`ArcadeReveal` `sequence`); the puzzle reveal through
  the fixed overlay `OpeningBeat.tsx` (`openingBeat.ts`), which glides into #547's dial while the board rises at its
  full size (`data-beat` on the reveal: opacity only until the glide, so the board lays out at its final size from the
  first frame; answer-board-size-check unchanged). One decision in `AnswerReveal`: celebrations on, a fresh reveal (not
  reopened), no reduced motion or Battery saver, not under automation unless the page sets
  `__DUELZ_ALLOW_REVEAL_BEAT__`, and in a room the landing (arcade) or the whole beat (puzzle) plus a second left; a tap
  skips. The Captain's run and dance give way to the tier moment on a reveal that plays it (his 200 lap stays, after it).
  `__DUELZ_REVEAL_BEAT_AT__` holds the clock for checks and frames (never in production). reveal-beat-check (headless
  Chromium, ~1 min); frames `bun scripts/shots/opening-beat-shots.ts` (`screenshots/stage4-pr43-dec-2026/`). The bars
  ticking up arrive with 4.2.
- **Stage 12 PR 1: game motifs and the identity slot** (4 Dec 2026; presentation and data only, no stamps;
  `docs/design/game-motifs/README.md`, plan `docs/stage12-game-identity/` on `claude/trusting-turing-fbuu3a`): one solid
  motif for every active game (set B, 24 grid, fills only: `docs/design/game-motifs/motifs.py` → `svg/` → `bun
  scripts/game-motifs-build.ts` → `src/design/game-motifs/motifs.data.ts`), drawn by `GameMotif` (`@/design/components`)
  in `--jz-motif-<family>` (the family colour on dark and on game screens, a deeper ink on light pages), in nine places
  (score bug, round title, intro, reveal header, standings, round results, game page, the Daily results'
  round list, Home's featured game), none growing a box; the share card keeps each game's tile picture. `GAME_IDENTITY` (`src/lib/gameIdentity/`, data in
  `games.data.ts`) is the one slot each family PR fills: motif, family, finish (a pointer to the existing payoff, or the
  gap), the perfect moment's name (`src/lib/words/moments.ts`), the feel line, the two silent sound slots
  (`<game>.signature`, `<game>.finish`, `url: null`, `docs/sound-cues/stage12-elevenlabs.md`), Overcharge and Joe's note.
  **A new game needs a motif (motifs.py, then the build), an identity entry and a moment name.** No "Game over" headline in
  any player string (the room panel says "All rounds played", Pinball's lost-every-ball line "RUN BANKED").
  game-motifs-check and game-identity-check (~2 s each, no browser). On tiles (T1) the motif goes in the name row, right
  of the name (Joe, 4 Dec 2026; `docs/design/game-motifs/tile-mockup/`).
- **Stage 12 T1: the v5 tiles and the tile frame** (4 Dec 2026; presentation only, no stamps; `docs/design/tiles-v5/`):
  the 51 games in a puzzle category redrawn to Joe's approved v5 style by one light rig in the tile pipeline
  (`scripts/shots/tile-scenes/v5.ts`, used by `bun scripts/shots/tile-scenes.ts`: the category's lit field, or the game's
  own world for Bonk, Tenfall and Pull!; a window onto each scene (Joe's choice C, 4 Dec 2026) from a whole row of pieces
  down to just above the stars (px 63), its last row of letters or numbers ending there and plain board running on,
  fading into the band (`cut` ends a scene before its next row of glyphs), clipped to the scene's width; contact shadows; a grade; a spotlight and vignette;
  per-game `hero` CSS, Gridlock's champagne car). Each v5 tile's small-crop centre is written to `TILE_V5_SPOTS`
  (`tileScenes.data.ts`); GameIcon draws a v5 tile (`data-tile="v5"`) with the fine light edge and no coloured border,
  and below 100 px its art alone, 1.3×. GameTile's card is the live v5 frame: the band (a dark gradient over the bottom 60 % the picture fades into), the stars
  above the name, the name in Archivo wdth 125 / 800 capitals with the game's motif just after its last word (bright
  family colour in either theme), fitted by `TILE_NAME_STEPS` (one line down to 80 %, then two balanced lines, then two
  a little narrower; never three, never under 10 px, never clipped or "..."), long words breaking at
  `TILE_NAME_BREAKS` (a drawn hyphen; **a new game whose name has a word of 9+ letters needs a line there**,
  tile-frame-check). The Games page's game of the day breaks the same words (`softBreaks`). Stage 12 T2 (4 Dec 2026): the 32
  arcade tiles drawn the same way on their own worlds (`ownWorld`), Breaker in its own bricks, High Rise warmly lit, Cue
  Ball at a slight angle (`rotate`); an arcade v5 tile keeps its group (`data-group`) but draws the shared frame (no group
  border or glow). tile-frame-check (~1 s); contact sheet
  `bun scripts/shots/tile-v5-sheet.ts`, app shots `bun scripts/shots/tiles-v5-shots.ts`.
  **Re-run tile-scenes.ts after changing a puzzle's look or the rig.**
- **Overcharge in the game header** (Joe, 4 Dec 2026; display only, no stamp): during the 8 s window "Double points · 6s"
  stands centred in the space the race strip leaves (the round line's slot, under the name), at the score's size
  (`--jz-size-heading`, Archivo 800, fitted down to the slot on one line) in gold (`--jz-gold-ink`) (`HeaderLine`,
  `.game-frame-line-oc`), no longer in the score's sub-line (the computer's panel keeps its sub-line; the score's line still glows). In a room's arcade round
  the race strip keeps its width but is hidden for the whole window, its dots held where they were (`useOverchargeHold` in
  `RaceStrip.tsx`, on the header and the panel alike); when it ends the strip comes back and the dots glide to their new places
  over `RACE_RETURN_MS` (600 ms), with reduced motion in place. Practice and the Daily (no strip): the text in the same centred place. The
  header stays 52 px. header-overcharge-check (~2 s, happy-dom); shots `bun scripts/shots/oc-header-shots.ts`
  (`screenshots/overcharge-header-dec-2026/`).
- **Overcharge, O1** (stage 12, 3 Dec 2026; each game's `docs/arcade-standard/<game>.md` top section): Meteor `snakeRev 17`,
  Blockzone `blockfallRev 4`, Hover `hoverRev 13`, Fission `burstRev 15` and Wavefront `wavRev 17` are the stamp before's
  game exactly at every level, on the same deals, with one seeded 8 s window a run (`ocWindow`, 25 %–65 % of the run) in
  which the core's units count twice under the core's own cap; built by the one wrapper `withOvercharge(game, units)` in
  `src/lib/arcade/overcharge.ts` (states add `oc` and `ocExtra`, folded into the checksum last). The gold edge, pill,
  sounds and haptics come from the shared feel layer, now for every game whose state has a window (`src/lib/fx/arcade.ts`).
  Pins `snakePreOvercharge`, `blockfallPreOvercharge`, `hoverPreOvercharge`, `burstPreOvercharge`, `wavPreOvercharge` deal
  the stamps before. No score-band tuning. overcharge-o1-check (~11 s).
- **Overcharge, O2** (stage 12, 4 Dec 2026; each game's `docs/arcade-standard/<game>.md` top section): Pinball `pinRev 10`,
  Rally `rallyRev 15`, Tempo `beatRev 14` and Spacewalk `crossRev 15` (crossRev 13's Normal, 14's levels) are the stamp
  before's game exactly at every level, on the same deals, with one seeded 8 s window a run in which the core's units count
  twice under the core's own cap (table points, gold-ball hits, judged notes' quarters, rows and crossings), on O1's
  `withOvercharge` (`src/lib/arcade/overcharge.ts`) and its feel layer for every game with a window. Pins
  `pinballPreOvercharge`, `rallyPreOvercharge`, `beatPreOvercharge`, `crossPreOvercharge` deal the stamps before. No
  score-band tuning. overcharge-o2-check.
- **Overcharge, O3** (stage 12, 4 Dec 2026; each game's `docs/arcade-standard/<game>.md` top section): Moon Climb
  `ricoRev 6`, Iron Wall `bastionRev 6`, Orbit `orbitRev 18`, Coral Pop `bubbleRev 13` and Ball Tracker `btRev 10` are the
  stamp before's game exactly at every level, on the same deals and courses, with one seeded 8 s window a run in which the
  core's units count twice under the core's own cap (metres, hit points, planets reached in sixteenths, bubbles popped or
  dropped, marbles home), on O1's `withOvercharge` (Orbit's window rides its start, `orbitStartForPuzzle`, from the
  puzzle's seed, and its shared step counts the extra). Pins `ricoPreOvercharge`, `bastionPreOvercharge`,
  `orbitPreOvercharge`, `bubblePreOvercharge`, `balltrackPreOvercharge` deal the stamps before. No score-band tuning.
  overcharge-o3-check.
- **Overcharge, O4** (stage 12, 4 Dec 2026; `docs/arcade-standard/mahjong.md`, `tripeaks.md`, `pyramid.md` top sections,
  `docs/stage12/overcharge-pull-bonk.md`): Mahjong `mahjongRev 4` (mahjongRev 2's play at Normal, 3's at a level), Summit
  `tripeaksRev 5`, Thirteen `pyramidRev 5`, Pull! `clayRev 12` and Bonk `whackRev 6` are the stamp before's game exactly at
  every level, with one seeded 8 s window a run in which the core's units count twice under its own cap (pairs, peak
  cards, pyramid cards, clay points, right hits). Games with Undo or Reset count the most units held (`ocHigh`,
  `withOverchargeHigh` in overcharge.ts), so a unit undone and taken again counts once. Pull! and Bonk are stamped inside
  D3's layer (`dealD3Speed`) and store the extra in `extra.depth.ocExtra` for the reveal's rows. Pins
  `mahjongPreOvercharge`, `tripeaksPreOvercharge`, `pyramidPreOvercharge`, `clayPreOvercharge`, `whackPreOvercharge`. No
  score-band tuning. overcharge-o4-check.
- **Stage 10: the tab pages** (3–6 Dec 2026; plan on `claude/great-davinci-3ua1s7`, `docs/stage10-tab-pages/README.md`,
  gallery https://claude.ai/artifact/PJUgdLRR5HpZbezvw9Tu1V; ten PRs; DESIGN.md section 8 "Tab pages" has the patterns
  and section 2 Joe's named colour exceptions). The tabs are Home, Games, Compete (id `tournaments`), Shop and You
  (Profile). No gameplay, scoring, stamp or timing change in any of them.
  - *10.1 Home's today's three* (#561): Daily Puzzle, Daily Arcade and Featured (the game of the day) as three equal
    cards, each keeping the dailies' glow, a cyan tick when done today, the streak flame on the Today line (Featured never
    lights or breaks it); rules `src/lib/home/todayThree.ts`; `featuredTodayFn` (`src/lib/home/featuredToday.functions.ts`)
    answers whether the caller has a counted play of today's game; the Daily Puzzle art is a rendered jigsaw of the logo
    (`scripts/home-jigsaw/jigsaw.py`, cut by `scripts/home-art.ts`). home-today-check; screens `scripts/screens/home-s10.ts`.
  - *10.2 Home's adaptive hero* (#565): one 244 px banner with one gold button, the first state that applies
    (`src/lib/home/heroPriority.ts`: your room playing, a friend's challenge, a live event you've entered, ranked play,
    pick up where you left off, new here), drawn from its last state from the first frame and moving only once every
    source above it has answered (6 s at most); never the game of the day (Featured has it); the shared last-room lookup
    `src/lib/home/lastRoom.ts`. home-hero-check; screens `home-s10-hero.ts`.
  - *10.3 Games' moods* (#593): Game of the week as the hero (`src/lib/games/gameOfTheWeek.ts`, the same for everyone from
    the UK week), Close to a star and Not tried yet (`personalShelves.ts`), eight mood shelves holding every active game
    once (`moods.ts`; **a new game needs a mood**), All with the Puzzles | Arcade switch by category or group; the game of
    the day skips the week's game. games-moods-check.
  - *10.4 Compete* (#603): the standing (`src/components/compete/StandingPanel.tsx`: the rated ladder where rated play is
    open, else a calm panel with today's best Daily place), the tier's wash (`compete.css`, `washTier` in
    `src/lib/compete/strip.ts`; every line in the panel at 4.5:1 or more), the Tournaments strip (`TournamentsStrip.tsx`)
    or one calm "Tournaments open soon" card, then stage 7's boards untouched. compete-strip-check.
  - *10.5 You* (#621): the card at page width with a quiet Customise, the lit trophy shelf, badges four across with the
    nearest unearned filling the row (`src/components/you/YouBadges.tsx`, rules `src/lib/you/you.ts`), stars by game by
    family (`YouStars.tsx`). you-page-check.
  - *10.6 the brain profile* (#628): Brain profile (puzzle families) and Game profile (arcade groups) as a radar and
    compare bars in family colours, unscored families faint; your scores worked out on the phone from practice progress,
    the UK medians from an hourly snapshot (`supabase/migrations/20261205120000_brain_profile.sql`, `brainMediansFn`, only
    medians with 20+ players; Worker task `you:brain-profile`). brain-profile-check.
  - *10.7 Home's rival line* (#643): one line naming a friend just ahead, else a near player, through the boards' own reads
    and privacy (never a non-friend under-18, an opted-out, blocked or deleting account, or a guest); today's Daily while
    `RATED_PLAY_FOR_EVERYONE` is off, the Joulz Rating once on; the nudge shows the friend's score
    (`20261205130000_rival_line.sql`, `src/lib/home/rival.server.ts`). rival-line-check.
  - *10.8 the Shop* (#657): this week's set (every item shown, its items' total struck through: the only struck-through
    price, shop-pages-check), Today's four, a Legendary shelf and one sideways shelf per kind holding every item on sale
    (`src/lib/shop/shelves.ts`: sellable, not withdrawn, not for a retired game), the themed sets; **every shelf item is
    buyable any day** (Joe's question 21; `buyItem` refuses anything else as `not_for_sale`); any card opens try-on first
    (`TryOn.tsx`: card art, frames, name colours and finishes on your own card, anything else large). The podium try-on
    waits for stage 8 PR 3. shop-tryon-check, shop-check's "shelves" section.
  - *10.9 the game page as a poster* (#662): the game's stage 12 scene photographed five times larger
    (`public/posters/<type>.webp`, 1,040 px, `TILE_POSTER=1 bun scripts/shots/tile-scenes.ts`, `posterArt.data.ts`;
    **re-run it after re-exporting a tile**) edge to edge at the top as the page's shared element (`PosterArt`), its motif,
    family, seconds and name over a dark fade (`data-skin-off`: dark in either theme; Back and "?" sit over it from
    outside, so they keep the pressed sink); under it a light wash of the game's family colour (`--gm-wash`), Best and
    Stars, the four levels as pips, the level line in words, How to play, Challenges, and one gold Play, sticky at the
    foot. Posters are not in the offline download (`keepPublicFile`); with no signal the tile shows. game-page-poster-check.
  - *10.10*: these docs. Each PR's frames are in `screenshots/stage10-*-dec-2026/`.
- **The 3D engine** (14 Dec 2026, Joe's agreement; display only, no stamps; `docs/three-engine.md`): one shared way to draw
  arcade games in 3D. Blender makes the models (`scripts/three-art/<game>.py` on `common.py`, bpy from PyPI in a venv
  outside the repo; `--check` rebuilds byte for byte) into `public/3d/<game>/<game>.glb` (KHR_mesh_quantization, WebP
  textures, no decoder) and `src/lib/three/games/<game>3d.data.ts` (URL with hash, bytes, each prop's bounds); three.js
  (`three` 0.187.0, the one approved bun.lock change) draws them through `src/lib/three/` (host, lighting presets,
  loader, camera rigs, `projection.ts`'s project / unproject both ways). The arcade stage's `view3d` prop
  (`useArenaThreeView`) lays the 3D canvas under its 2D one and keeps its sim loop, input log and pointer mapping
  unchanged; the 2D renderer draws instead under reduced motion, Battery saver, the low-end step-down, no WebGL, a
  lost context or a throw. Software GL (headless Chromium) draws the light tier (Lambert, 0.7 ratio). **Off by
  default**: `THREE_ENGINE_GAMES` (`src/config/threeConfig.ts`, empty), or on one device localStorage `duelz-3d:v1` =
  `tilt`, or for one visit the link flag `?3d=tilt` (development builds only; production only for
  `THREE_URL_FLAG_GAMES`, empty; Joe's phone test is `bash scripts/phone-test-3d.sh`, the laptop's dev server over
  Wi-Fi from WSL, steps in the doc). three.js loads only with a game's own 3D chunk (`THREE_VIEWS` in `gate.ts`, a dynamic import; RoundIntro
  preloads it): **never import `three` outside `src/lib/three/`**, and keep the light modules (gate, view, projection,
  rig, layouts, the stage hook) free of it (three-tilt-check). Pilot: Tilt on tiltRev 13 (`tilt3d.ts`, placement in the
  three-free `tilt3dLayout.ts`; walls and gates 2.6–3.4 world px by maze, `wallWidthFor`, for the bounds rule; Joe's
  look rounds of 14 Dec 2026: a 35° camera (Joe's pick), the board tipping up to 12°,
  taller walls and gates with real shadows, a raised brass rim, black pits with a lit brass lip, bright gold keys with a
  dark edge raised to face the camera, a lit walnut
  table with the board's shadow filling the bands, glass marbles, recessed cups, the 2D walnut image, antialiasing on
  the full tier). Checks: three-tilt-check (~10 s: projection, bounds ≤ 2 CSS px at 375 / 390 through the 35°
  camera at every tip, the marble, key and cup at least the 2D size, the .glb's bounds, 60 recorded
  runs observed with no state change and the server's scores) and three-tilt-browser-check (headless Chromium, ~4 min:
  the same run ends on the identical state 3D on and off, identical tap payloads, nothing loaded with the switch off,
  the four fallbacks); `arcade-perf.ts --3d` (`--3d-full` for the full tier) measures it. **Pictures are always of the
  full tier at a fixed sim tick**: `bun scripts/shots/three-tilt-shots.ts` (Playwright's virtual clock, one recorded
  input log, 2D beside 3D) → `screenshots/three-engine-dec-2026/`.
- **Journeys fixes** (11 Dec 2026, `docs/audit-dec-2026/journeys-and-bugs.md` B2–B17; presentation, words and device storage
  only, no game's rules, scoring, deal or stamp, no stored data): a failure is no longer told as something else.
  `LoadFailed` (`src/components/app/LoadFailed.tsx`: Captain Joulz, a title, one line, Try again, Back home; never an
  error's text) is the one "it didn't load" screen: the Daily's first call, a room link's preview, a one-game and a
  friend-challenge link's lookup (`limited` on the server's refused-lookup answer, `OneGameInfo` / `ChallengeInfo`),
  Badges (`BadgesState.failed`) and the Daily archive; a practice deal that fails with a connection says "Couldn’t get a
  {game} game" with Try again (`noticeRetry`), never "not saved for offline play". `plainFailure`
  (`src/lib/net/failureText.ts`) shows only a server's own whole sentence, so Create a room never shows "Invariant
  failed". The app's own Back is `backOrHome` (`src/lib/nav/appBack.ts`: the router's own `canGoBack`, else the page's
  fallback, replacing it) on every page that used `window.history.length`; Back during a practice round ends the round.
  The beta terms are asked at the tap (`useTermsFirst`, `TermsScreen`'s `onDecline` "Not now"), after a room or challenge
  link is known to be usable; `TermsGate` is no longer used by the link pages. A mistyped sign-in code says "That code
  didn’t work" (Supabase sends `otp_expired` for both); the sign-in warning no longer promises bests stay on the phone;
  rating boards, Compete's board link and You's "Rated wins" wait for `useRatedPlayOpen()` (rated play off: "Rated play
  isn’t open yet"); the Daily archive says "Coming with Joulz Plus" while `PLUS_FOR_EVERYONE` is off; the Daily plays a
  round in one tab (`runLease.ts`, `RunLeaseGate`: a lease in local storage renewed every 2 s, 20 s to run out, "Play
  here instead"); sign-up keeps its step, email, name, colour and birthday in the tab's session storage
  (`signUpDraft.ts`, 30 minutes, cleared on leaving; the browser's Back inside sign-up is unchanged); the worker's offline
  page reloads on `online` and Practice's own never links to itself. journeys-fixes-check (~2 s, happy-dom); screens
  `scripts/screens/journeys-fixes.ts` (the harness reads `__harnessLookupFails`, `__harnessDealFails`,
  `__harnessBadgesFail`); pictures `bun scripts/shots/journeys-fixes-shots.ts --tag=before|after`
  (`screenshots/fixes-dec-2026/journeys/`).
- **The Attention redesign** (14 Dec 2026, Joe's signed-off gallery #719, `docs/mockups/attention-galleries/`; draft
  #732): Matchmaker `pairRev 5` (a 3 s face-up preview on the round clock, `pairPreviewMs`), Labyrinth `mazeRev 7`
  (bigger mazes, seeded rhythm gates, `mazeGates.ts`; hedges on gravel, Undo beside the arrows), Double Take `spotRev 5`
  (painted lit scenes, full-width panels, 44 px tap areas), Bomb Defusal's icon clue cards (`bombClues.ts`) over the
  drawn case (`bombCase.tsx`, every wire a 44 px tap band; a 3D view from the Blender model `scripts/three-art/bomb.py`,
  off by default; the frame's header timer steps aside while the case's display shows the clock, `useOwnClock` in
  `src/lib/gameFrame/frameTimer.ts`). One layer, `attentionRedesign` (last in DEAL_LAYERS); checks for the older stamps
  pin `preAttentionRedesign`. Eagle Eye and Tally retired (`RETIRED_TYPES`; Attention keeps 4 live games until Common
  Ground and Three Cups land, `MIN_ACTIVE_EXCEPT` in category-pool-check). Mockup sheets: `bun
  scripts/shots/attention-mockup-shots.ts --mock=<dir>`, `bun scripts/shots/attention-redesign-shots.ts --midplay`, `python3
  -I scripts/shots/attention-mockup-sheet.py` (`screenshots/redesign-dec-2026/attention/`).
- **The puzzle frame** (14 Dec 2026, the game redesign's foundation, Joe's six signed-off galleries in
  `docs/mockups/*-galleries/`; presentation only, no stamps; DESIGN.md section 9): GameLayout wraps every puzzle's live
  round on a phone or tablet in `PuzzleFrameHost` (`src/components/frame/PuzzleFrame.tsx`, rules
  `src/lib/frame/puzzleFrame.ts`, look `src/polish-layout/puzzle-frame.css`), in place of the phone status panel: one
  big figure slot at the play space's top (`useFrameFigure`; the default carries the goal progress and the status
  pills, hidden where they were so no figure shows twice), the board group centred between it and the controls before
  every paint (`planCentre`, `translate` only: no board smaller; the tray follows on `duelz-board-moved`; the slot's room
  is kept wherever the board leaves it, even before a figure arrives; once placed, a new placement is applied only when a
  second frame reads it too, and PhoneShell's geometry hold waits for it), the category's gradient to the foot, and the
  finish on the board
  (`useBoardFinish`; `src/lib/frame/boardFinish.ts` `playBoardFinish`: the win from useSignatureVerdict on a finished
  puzzle, the loss from `playTimeoutFinish` before the tally; a room passes `sequence: false`, so its tally plays at
  once over the loss, the room's reveal being server-timed). **The six category sessions build on these hooks; don't
  add a second slot or finish path.** phone-gap-check now proves the centred board (Joe's rule replaces the board at the
  bottom); puzzle-frame-check (headless Chromium, ~4 min) proves centring, the slot's one place and size, no figure
  twice, the colour to the foot and the finishes with reduced motion (both read through `scripts/puzzle-frame-lib.ts`).
  `bun scripts/shots/live-board-sizes.ts` compares every live board's size with another tree's on the check harness,
  where frame-probe's real-server deal can't run (no sign-in in a cloud container). Review frames
  `bun scripts/shots/puzzle-frame-shots.ts`, sheets `scripts/shots/puzzle-frame-sheet.py`
  (`screenshots/redesign-dec-2026/puzzle-frame/`).
- `src/components/duel/` — room/round screens (PhoneShell, RoundIntro, TimerBar,
  AnswerReveal, ArcadeReveal, WinnerReveal…); `src/components/puzzles/` — shared puzzle
  widgets; `src/lib/fx/` — sound and visual feedback (presentation only).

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
    `play1`–`play5`; arcade-self-replay-check's entries over four (`@1/4`–`@4/4`, changed with Joe's approval, 29 Nov 2026; each entry on its own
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

## Rules (non-negotiable)

1. **Deterministic arcade engine.** Fixed 60-tick timestep, integer 1/256-px physics,
   seeded PRNG carried in state, no `Math.random`, no floats or wall clock in a sim. The
   phone records the input log on the sim tick it applied; the server replays that log
   and stores its own score. Art, sound, camera and effects observe the sim and never
   write to it.
2. **Version-stamp every gameplay change.** Any change to rules, generation, physics,
   timing or scoring is gated on a stamp in the stored puzzle (e.g. `speedPar`,
   `clashRev`, `inkRev`, `snipRev`, `binRev`, `orbitRev`, `crossRev`, `flipRev`, `btRev`,
   `sliceRev`, `tapRev`, `chainTimeRev`, `chainCycleRev`, `bombVersion`, `rulesVersion`, `puzzleScoreRev`, `tenRev`, `pinRev`, `scanRev`, `spotRev`, and the move-limit stamps
   `floodRev`, `tubesRev`, `gravityRev`, `balanceRev`, `equationRev`, `measureRev` 2, `countRev` 2; and Tuning F's `crossRev` 5, `sliceRev` 5, `bubbleRev` 4, `swingRev` 8, `matchupRev` 6, `snipRev` 7; and the Pattern / Logic batch's `tilesRev`, `sudokuRev`, `floodRev` 2, `bombVersion` 3; and taller worlds batch 1's `brkRev` 6, `rallyRev` 6, `wavRev` 6, `burstRev` 4; and batch 2's `beatRev` 6, `sliceRev` 6, `bubbleRev` 5, `clashRev` 5, `clayRev` 6; and batch 3's `swingRev` 9, `orbitRev` 8, `btRev` 4; and the scoring targets' (18 Oct 2026) `btRev` 5, `wavRev` 7, `flipRev` 5, `inkRev` 7, `matchupRev` 7, `bubbleRev` 6, `crossRev` 6, `rallyRev` 7, `snakeRev` 7, `binRev` 5, `snipRev` 8, `hoverRev` 6, `skylineRev` 5, `brkRev` 7, `tiltRev` 5, `orbitRev` 9, `beatRev` 7, `sliceRev` 7, `burstRev` 5, `swingRev` 10, `bullRev` 5, `pinRev` 2, `wordsmithRev` 1, `wordHuntRev` 1, `whackRev` 1; and the score bands' (19 Oct 2026) `puzzleScoreRev` 2, `btRev` 6, `wavRev` 8, `flipRev` 6, `inkRev` 8, `matchupRev` 8, `bubbleRev` 7, `crossRev` 7, `rallyRev` 8, `snakeRev` 8, `binRev` 6, `snipRev` 9, `hoverRev` 7, `skylineRev` 6, `brkRev` 8, `tiltRev` 6, `orbitRev` 10, `beatRev` 8, `sliceRev` 8, `burstRev` 6, `swingRev` 11, `bullRev` 6, `pinRev` 3, `tenRev` 2, `clashRev` 6, `whackRev` 2, `clayRev` 7, `wordfallRev` 3; and batch 1 of the scoring report's (20 Oct 2026) `puzzleScoreRev` 3, `floodRev` 3, `strikeoutRev` 4, `codewordRev` 3, `swapwordRev` 3, `wordSearchRev` 2; and the Number depth's (25 Oct 2026, `docs/depth/d2-number.md`) `depthRev` 1, `checkoutRev` 2, `tenRev` 4, with Exact, Brimful and Checkout on `depthRev` 2's gentler feature curve; and the puzzle top-up's (26 Oct 2026) `tapRev` 6, `chainDepthRev` 2, `clashRev` 9, `scanRev` 3, `countRev` 4, `wordsmithRev` 4, `tileGridRev` 2, `wordSlideRev` 2, `wordHuntRev` 4, `strikeoutRev` 6, `swapwordRev` 5, `wheelRev` 3, Logic `depthRev` 2, `blockRev` / `pipesRev` / `laserRev` / `ringsRev` / `pushRev` 2; and the x200 expansions' (26 Oct 2026) `wavRev` 10, `tiltRev` 8, `crossRev` 9, `inkRev` 10, `orbitRev` 12; and expansion E9's (26 Oct 2026) `rallyRev` 10, `burstRev` 8, `bullRev` 8; and the arcade re-measure's (26 Oct 2026) `bubbleRev` 9; and Joe's phone notes' (27 Oct 2026) `swapwordRev` 6, `balanceRev` 3, `measureRev` 3, `gravityRev` 4, `whackRev` 4, `mazeRev` 2, `pairRev` 2, `tilesRev` 4; and the arcade phone notes' (27 Oct 2026) `brkRev` 10, `rallyRev` 11, `beatRev` 10, `snakeRev` 10, `skylineRev` 8, `bubbleRev` 10, `sliceRev` 10, `binRev` 8; and Grappler's assault course (27 Oct 2026) `swingRev` 14; and the scoring standard's (27 Oct 2026, `STANDARD_STAMPS`) Word stamps `tileGridRev` 3, `wordSlideRev` 3, `wordSearchRev` 4, `wheelRev` 4, `strikeoutRev` 7, `codewordRev` 5, `swapwordRev` 7, and Speed and Attention's `tapRev` 6 (Ascend only), `chainDepthRev` 3, `clashRev` 10, `scanRev` 4, `spotRev` 3, `countRev` 5, `mazeRev` 3, `pairRev` 3, and Pattern and Logic's `unblockRev` 2, `blockRev` 3, `slideRev` 2, `gravityRev` 5, `tilesRev` 5, `ringsRev` 3, `laserRev` 3, `flowRev` 2, `pipesRev` 3, `pushRev` 3, `depthRev` 2 for Blackout, Hanoi, Polypotions, Bomb Defusal, Mosaic, Tents and Trees and Lamplighter, `depthRev` 3 for Box Six, Safe Cracker, Colour Flood (move limit par + 10) and Shikaku, and Number's `depthRev` 3 for Exact, Brimful and Checkout, `depthRev` 2 for Operator, Counterweight, Integer Pyramid, Trail and Ballpark, `tenRev` 5; and the six-game phone notes' (27 Oct 2026) `burstRev` 9, `wavRev` 11, `inkRev` 11, `matchupRev` 10, `pinRev` 5; and the six-game arcade phone notes' (27 Oct 2026) `flipRev` 9, `tiltRev` 9; and the standard's follow-up (28 Oct 2026, `StandardStamp.dealt`) Gradient `tilesRev` 6 (full speed within 30 s) and Colour Flood `depthRev` 4 (move limit par + 6); and Joe's puzzle notes' (28 Oct 2026) `wordSlideRev` 4, `countRev` 6; and the arcade scoring standard's batch A (29 Oct 2026) `sliceRev` 11, `brkRev` 11, `tiltRev` 10, `burstRev` 10, `matchupRev` 11, `snakeRev` 11, `hoverRev` 10; and batch B's `skylineRev` 9, `binRev` 9, `bullRev` 9, `pinRev` 6, `rallyRev` 12, `bubbleRev` 11, `beatRev` 11; and batch C's `crossRev` 10, `wavRev` 12, `flipRev` 10, `inkRev` 12, `orbitRev` 13, `btRev` 8; and Grappler's swinging course (29 Oct 2026) `swingRev` 15; and Cards & Board's (30 Oct 2026) `minesRev` 1, `mahjongRev` 1, `freecellRev` 1, `tripeaksRev` 1, `pokerSquaresRev` 1; and the Sports group's (30 Oct 2026) `homerunRev` 1, `freekickRev` 1, `racingRev` 1, `golfRev` 1, `poolRev` 1, `curlRev` 1; and the small tuning batch's (31 Oct 2026) `mahjongRev` 2; and the cards tuning's (31 Oct 2026) `freecellRev` 2, `pokerSquaresRev` 2, `fiveHandsRev` 1; and the Sports tuning's (31 Oct 2026) `homerunRev` 2, `freekickRev` 2, `racingRev` 2, `golfRev` 2, `poolRev` 2, `curlRev` 2; and the new grid puzzles' (1 Nov 2026) `fencesRev` 1, `fillominoRev` 1, `bridgesRev` 1, `kakuroRev` 1; and Blockfall's and Alley Roll's (1 Nov 2026) `blockfallRev` 1, `alleyRollRev` 1; and the 1 Nov 2026 tuning's `poolRev` 3, `freecellRev` 3, `fiveHandsRev` 2; and Ricochet's (1 Nov 2026) `ricoRev` 2; and the prepared shot's (1 Nov 2026) `homerunRev` 3, `freekickRev` 3, `curlRev` 3; and Bastion's (1 Nov 2026) `bastionRev` 2; and the arcade tuning's (1 Nov 2026) `orbitRev` 14, `snakeRev` 12, `swingRev` 16, `matchupRev` 12; and Cards & Board's (1 Nov 2026) `pyramidRev` 1, `golfSolRev` 1, `mugginsRev` 1; and the puzzle batch's (3 Nov 2026) `mazeRev` 4, `gravityRev` 6, `slideRev` 3; and Ringer's (3 Nov 2026) `alleyRollRev` 2; and Apex's cornering (3 Nov 2026) `racingRev` 3; and the Sports batch's (3 Nov 2026) `homerunRev` 4, `poolRev` 4; and Iron Wall's (3 Nov 2026) `bastionRev` 3; and Moon Climb's and Blockzone's (3 Nov 2026) `ricoRev` 3, `blockfallRev` 2; and the arcade batch's (3 Nov 2026) `crossRev` 11, `tiltRev` 11, `flipRev` 11; and the Grappler / Rainbow Bridge batch's (3 Nov 2026) `swingRev` 17, `inkRev` 13; and Curl Champ's and Top Bins' (3 Nov 2026) `curlRev` 4, `freekickRev` 4); and the Cards & Board batch's (3 Nov 2026) `fiveHandsRev` 3, `freecellRev` 4, `tripeaksRev` 2; and the Strategy polish's (3 Nov 2026) `tiltRev` 12, `inkRev` 14; and the Action polish's (3 Nov 2026) `sliceRev` 12, `flipRev` 12; and the puzzle polish's (3 Nov 2026) `gapsRev` 1, `mazeRev` 5, `gravityRev` 7, `slideRev` 4; and the scoring audit's arcade fixes (Nov 2026) `crossRev` 12, `wavRev` 13, `burstRev` 11, `skylineRev` 10, `sliceRev` 13; and the partial-credit fixes' (7 Nov 2026) `depthRev` 3 for Blackout, Hanoi and Polypotions, `unblockRev` 3, `ringsRev` 4, `depthRev` 4 for Exact, `tilesRev` 7; and the Word scoring fix's (7 Nov 2026) `tileGridRev` 4, `wordSlideRev` 5, `wordSearchRev` 5; and the Speed / Pipeline fix's (7 Nov 2026) `tapRev` 7 (Flash and Bang On), `pipesRev` 4; and the card games' share fix (7 Nov 2026) `pyramidRev` 2, `tripeaksRev` 3, `freecellRev` 5; and the Retro overhaul's (15 Nov 2026) `beatRev` 12, `rallyRev` 13, `burstRev` 12 and 13, `pinRev` 7, `snakeRev` 13 and 14, `brkRev` 12, `wavRev` 14; and its stage 3's (16 Nov 2026) `hoverRev` 11, `snakeRev` 15, `crossRev` 13, `wavRev` 15, `pinRev` 8 (and the Retro levels, gated on the deal's `level`); and the Strategy overhaul's (15 Nov 2026) `bubbleRev` 12, `inkRev` 15, and its stage 3's (16 Nov 2026) `matchupRev` 13; and the Home Run and Top Bins overhaul's (15 Nov 2026) `homerunRev` 5, `freekickRev` 5; and Top Bins' levels (16 Nov 2026) `freekickRev` 6; and D5's Retro and Action ladders (23 Nov 2026) `skylineRev` 12, `ricoRev` 5, `burstRev` 14, `wavRev` 16, `orbitRev` 17, `bastionRev` 5, `beatRev` 13, `blockfallRev` 3 (levels only), `hoverRev` 12, `crossRev` 14 (levels only), `snakeRev` 16, `rallyRev` 14, `swingRev` 19, `brkRev` 13, `pinRev` 9, `flipRev` 14 (levels only); and stage 12 O1's Overcharge (3 Dec 2026) `snakeRev` 17, `blockfallRev` 4, `hoverRev` 13, `burstRev` 15, `wavRev` 17. Unstamped/older rounds must replay and score exactly as before.   Arcade scoring follows the Oct 2026 score bands (`docs/arcade-score-bands-oct-2026.md`): change a curve only with a
   new band revision, re-measure with `scripts/arcade-skill-bands.ts`, and keep `arcade-score-bands-check` green.
   Prove it with the game's legacy-replay/identity check.
3. **Arcade bounds rule.** Drawn art must sit within 2 px of the sim's collision bounds,
   so what players see is what collides.
4. **Never rewrite stored data.** No migrations or scripts that change saved rounds,
   puzzles, results, input logs or demos. Never regrade old rounds.
5. **Rooms are identical for every player.** All content (puzzles, order, arcade seeds,
   schedules) is derived once from the room seed on the server and stored; nothing
   random is generated per device. Answers/solutions stay server-only.
6. **Finish rule.** `puzzleScoreRev 3` puzzles (20 Oct 2026) score a correct finish 120 + up to 30 for speed, 150 with the game's
   fast share of the clock left and no mistakes (`puzzleScoreRev3.ts`). `puzzleScoreRev 2` puzzles (the score bands, 19 Oct 2026) measure a finish on the
   whole clock, with no par plateau: the share of the clock left (half that and half the efficiency share
   on games that measure efficiency), and 150 is only for a perfect run (better than every near-perfect
   kit run; `puzzleScoreRev2.ts`). Older rounds keep the 50 % par rule: full speed bonus when finishing with
   at least half the time left, then an even fall to 0 at the buzzer (`speedPar.ts`, puzzles stamped
   `speedPar: 1`; unstamped rounds keep the old linear curve).
7. **Server is the arbiter.** Clients never send scores or correctness; the server
   grades from moves/inputs. Only AnswerReveal's stored score is ever shown.
8. Keep display names in `gameNames.ts`; `PuzzleType` ids never change.

**Pinball** (`pinball`, working title, 13 Oct 2026) is a Retro arcade game, **dealt in rooms since 14 Oct 2026**
like any active arcade game (its `PINBALL_IN_ROOMS` switch, always on, was removed on 7 Nov 2026). Its rules are
`pinRev 1`; `scripts/pinball-check.ts` (~11 s) replays stored rev-1 runs, long runs and fast shots (no tunnelling).

**Junction** (`junction`) is retired to practice since Tuning C (12 Oct 2026): rooms deal the 21
active arcade games (`ACTIVE_ARCADE_GAMES` in `arcadeFxGames.renderer.ts`); Junction keeps its world,
effects and band curve for practice and stored rounds.

**Trusted client inputs (updated 12 Oct 2026, ruling D):** Flash (`reaction`), Bang On
(`stopwatch`) and Ascend (`numhunt`) rounds stamped `tapRev: 1` send raw tap logs, and the
server works out every reaction, false start, distance, count reached and wrong tap from
them against the stored puzzle (`src/lib/duel/tapLog.ts`, proved by `tap-log-check`).
What remains client-side is the tap timing (the phone's synced clock, held to the round
and the 1.5 s receipt check) and which taps the phone chooses to send; fully server-timed
taps would need live streaming before money play. Unstamped rounds keep the old summary
grading. See `docs/duelz-scoring-reference.md` section 14.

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
