# Downhill (`downhill`, `downhillRev` 1), a Sports game, first half

A slalom through gates down a seeded course, on the deterministic arcade engine, born on the arcade scoring standard.
**First half only**: every file is new and nothing registers, deals, grades or shows the game in the app yet. The second
half wires it in (list at the end).

Files: sim `src/lib/arcade/downhill.ts`, art `src/lib/arcade/downhill.renderer.ts`, tilt (phone only)
`src/lib/arcade/downhillTilt.ts`, round plumbing `src/lib/duel/downhill.ts` (puzzle shape, `downhillDealOf`, encode /
decode / `replayDownhillRun`), deal `src/lib/duel/downhillDeal.server.ts` and `src/lib/duel/downhill.server.ts`
(`generateDownhill`), stage `src/puzzles/downhill.tsx` (`downhillPuzzleParts`), oracle and planner
`scripts/downhill-oracle.ts`, deal builder `scripts/downhill-deal.ts`, bots `scripts/downhill-bots.ts`, bands tool
`scripts/downhill-bands.ts`, check `scripts/downhill-check.ts`, arcade-standard entry
`scripts/arcade-standard/new-dec-2026/downhill.ts`, screenshots `scripts/shots/downhill-shots.ts` +
`downhill-harness.tsx` + `downhill-harness-server.ts`, tilt test page `scripts/dev/downhill-tilt.ts` +
`downhill-tilt-page.tsx`.

## The rules as built

- **The view**: a portrait world of 390 × 720 px; the top 60 px are the HUD band (score, gates with the missed count,
  gold, speed in km/h). The course scrolls up through the view; the skier sits 170 px under the band, so most of the
  view is the hill ahead.
- **The course**: 24 gates (two red or blue poles each, numbered, a dashed line between them) down a hill between two
  orange snow fences, alternating left and right of the middle by a seeded swing, and 10 gold flags placed off the line
  between two gates (never before the second gate). The finish line is 320 px past the last gate. Courses are about
  7,400–7,900 px long at every level.
- **The skier** (radius 8, drawn and collided alike) **leans**: −64 (hard left) … 64 (hard right). The sideways speed
  moves toward the lean's target at the level's turn rate a tick; downhill speed grows with gravity, held back by drag
  (settling at the level's top speed when running straight) and by carving (the harder you carve, the more speed you
  lose), never below a floor.
- **Gates**: crossing a gate's line strictly between its poles takes it; outside is a miss. Gates are taken in order,
  once each. Clipping a pole (once a gate) halves the downhill speed and bounces the skier off sideways. A fence stops
  the sideways run and takes an eighth of the speed on the tick you reach it.
- **The run** ends at the finish line, or at the 60 s buzzer (3,600 ticks). A clean Normal run takes about 30 s;
  the par time is about 33 s at every level.

### Controls (the phone; the sim only ever sees a lean)

- **Drag** (first): put a finger anywhere and slide sideways; the lean is the finger's offset from where it went down,
  full at 70 px. Lift to run straight.
- **Keys** (a computer): ← and → lean hard while held.
- **Tilt** (an option, behind one tap): the TILT button (bottom right, 44 px and up) asks for motion once (iPhone needs
  the tap: `DeviceOrientationEvent.requestPermission`). "Straight" is how the phone is held at the first reading after
  the tap; then a 2° dead zone and full lean at 22°, read against the screen's own orientation. A finger on the screen
  wins over keys, keys over tilt.

Every control writes the same lean (kind 7, `a` = −64 … 64), sent only on ticks where it changes, so a replay never
knows which one made it and the server replays any of them exactly.

**Ghosts** come later: other players' runs would be drawn from their stored logs replayed on this same seed, display
only, never touching the sim. The note sits in `src/puzzles/downhill.tsx` (the stage) and the sim's header.

## The same course for everyone

The whole course is dealt at init from the seed and the level (`downhillPlan`): every gate's place, every gold flag's
place, the finish and the par time. Nothing in the run depends on the player but the player's own skier; downhill-check
proves two different players on one seed face the identical plan.

## Scoring (downhillRev 1, the arcade standard, 200)

| Part | Max | How |
|---|---|---|
| Gates (core) | 130 | a straight line of the 24 gates passed |
| Gold flags | 30 | 3 for each of the 10 |
| Speed | 40 | finished runs only: full at the course's par time or better, 0 at the 60 s buzzer, a straight line between (`stdSpeedInt`) |

No input scores 0; any run that played scores at least 1 (`stdFinal`).

## Levels (plain data, `DOWNHILL_LEVELS` in the sim)

Lengths in px, speeds in 1/256 px a tick.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Gate width (pole to pole) | 124 | 100 | 86 | 76 |
| Swing from the middle | 40–110 | 60–140 | 76–150 | 84–156 |
| Gate spacing | 300–360 | 270–330 | 250–310 | 235–295 |
| Gold offset off the line | 26–44 | 30–52 | 32–56 | 30–50 |
| Gravity | 7 | 8 | 9 | 10 |
| Top speed | 1,152 | 1,280 | 1,408 | 1,440 |
| Full sideways speed | 832 | 800 | 896 | 960 |
| Turn rate (a tick) | 89 | 76 | 83 | 89 |
| Carving drag | 20 | 22 | 24 | 24 |
| Par pace | 900 | 990 | 1,010 | 1,030 |

A level's run carries its level in the state; a deal stores `level` only off Normal.

## The deal, the oracle and the drop rate

`scripts/downhill-oracle.ts` is a receding-horizon planner: it lists the run's objectives in order (each gate's safe
middle, each gold flag on the way) and every 2 ticks tries a fan of 11 leans held for 4, 10 or 20 ticks, rolling each
through the real `downhillStep` with a pursuit line after it until three objectives are behind, and keeps the one that
misses nothing, takes the gold and arrives soonest. Its inputs are phone inputs: a lean only when it changes, one a tick.

`scripts/downhill-deal.ts` keeps only seeds on which the oracle's log, encoded as the phone encodes it (checkpoints
included), scores exactly 200 through `replayDownhillRun`: 120 seeds a level, salted per level, rebuilt byte for byte
with `--check`.

| Level | Seeds kept | Candidates tried | Dropped | Drop rate |
| --- | --- | --- | --- | --- |
| Easy | 120 | 120 | 0 | 0 % |
| Normal | 120 | 129 | 9 | 7 % |
| Hard | 120 | 222 | 102 | 46 % |
| Expert | 120 | 283 | 163 | 58 % |

A dropped seed is one the oracle didn't take to exactly 200 (most often one gold flag it couldn't reach without missing
the next gate, or a par it missed by a few ticks); the oracle is a planner, not a solver, so some dropped seeds may be
possible for a person. Rooms only deal proved ones.

## The bots' figures (figures only; nothing was tuned toward them)

`bun scripts/downhill-bands.ts --seeds=12 [--limits]`: the bots of `scripts/downhill-bots.ts` on each level's first 12
deal seeds, scored through the server replay. A bot looks a shorter way down the hill the weaker it is, aims its line
with error, thinks before it changes its lean, and only Good and better go for gold; Near-perfect and Elite plan with
short roll-outs; Flawless is the oracle. Every bot finished every run.

Without the human limits:

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 140 | 165 | 191 | 197 | 191 | 194 | 200 |
| Normal | 103 | 145 | 177 | 188 | 186 | 194 | 200 |
| Hard | 86 | 126 | 165 | 176 | 180 | 191 | 200 |
| Expert | 67 | 114 | 152 | 165 | 176 | 182 | 200 |

(medians; full spreads in the PR body)

With the human limits (`--limits`: 0.25 s to react, 0.15 s to move, `HUMAN_LIMITS`):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 140 | 165 | 188 | 197 | 185 | 182 | 200 |
| Normal | 103 | 146 | 171 | 179 | 157 | 171 | 200 |
| Hard | 86 | 126 | 154 | 162 | 154 | 166 | 200 |
| Expert | 67 | 118 | 140 | 144 | 148 | 154 | 200 |

Read with care: the planning bots (Near-perfect and Elite) plan on a state the human limits make late, so under the
limits they can fall below Great, which steers by a simple look-ahead line. That is the bots' shape, not the game's.

## Trying tilt (dev only)

`bun scripts/dev/downhill-tilt.ts` serves a small test page on the computer's network over HTTPS (a self-signed
certificate made with openssl into `node_modules/.downhill-tilt-cert`, never committed; iPhone gives motion readings
only to a secure page). It prints a URL for the phone on the same Wi-Fi; the phone shows a certificate warning once
("Show details" → "visit this website"). The page shows the raw readings (β, γ, the tilt and the lean), a lean meter,
"Ask for tilt" and "Set straight", and the real stage on Normal deal seeds ("New run"). It is not a route, not in the
app build and not a check (a route would change the generated route tree, which this half leaves alone).

## Open questions for Joe

1. **Run length**: a clean run takes about 30 s inside the 60 s clock (par about 33 s), so a good run ends early and the
   player waits for the round. Shorter clock, longer courses, or keep the slack for weaker runs?
2. **Drop rates on Hard (46 %) and Expert (58 %)**: the proved deals are fine, but the oracle's struggle says those
   courses are tight; the gate width and swing are the first levers if they feel unfair.
3. **Turn rate**: every level's turn rate was raised 1.6× while proving the deals (the first values made Hard and
   Expert courses unreachable for the oracle). It may feel twitchy or right; only a thumb can tell.
4. **Tilt numbers** (2° dead zone, full at 22°) are starting points for your phone test.
5. Sounds: none wired (the manifest is shared); the slots it wants are listed below.

## What the second half must change (shared files this PR does not touch)

- `src/lib/duel/types.ts`: `"downhill"` in `PuzzleType` and `DownhillPuzzleData` (from `src/lib/duel/downhill.ts`) in
  the puzzle-data union.
- `src/lib/duel/registry.ts`: an entry from `downhillPuzzleParts` (`src/puzzles/downhill.tsx`), `desktop: "tall"`, the
  arcade flags; then `bun scripts/game-catalogue.ts` (rewrites `catalogue.data.ts` and `gameModules.ts`).
- `src/lib/duel/gameNames.ts`: `downhill: "Downhill"`.
- `src/lib/duel/generate.server.ts`: a `downhill` branch calling `generateDownhill(gameSeed("downhill", ctx), level)`.
- `src/lib/duel/arcade.server.ts`: list `downhill` with the games whose seed comes from their own proved deal.
- `src/lib/duel/grade.ts`: a `downhill` case: `downhillDealOf(puzzle)`, `replayDownhillRun(seed, answer, level)`,
  score from `parts`, `extra` with `downhillRev`, `level`, the result's fields and `flagged` when the replay refuses it.
- `src/lib/duel/desktopModes.ts`: `downhill: "tall"`.
- `src/lib/arcade/liveBands.ts`: a `born: true` entry with `std: DOWNHILL_STD_SPEC`.
- `src/lib/arcade/standard/index.ts`: `DOWNHILL_STD_SPEC` and `downhillStdParts`.
- `scripts/arcade-standard-check.ts`: `downhill` in `STANDARD_ROSTER`; move
  `scripts/arcade-standard/new-dec-2026/downhill.ts` up into `scripts/arcade-standard/` (imports one level shallower);
  downhill-check's section 9 then drops.
- `src/lib/duel/arcadeGroups.ts`: `downhill` in the Sports group.
- `src/lib/levels/gameLevels.ts`: `downhill` with each level's plain line, and a lever picture in
  `src/lib/levels/pictures/`.
- `src/lib/duel/roundMax.ts`: `downhill` at 200.
- `src/lib/duel/instructions.ts` / `introScore.ts`: help and intro SCORE lines if not read from the definition
  (intro-score-text-check).
- `src/lib/duel/practiceStamps.data.ts`: `bun scripts/practice-stamps.ts`.
- `src/lib/gameControls.ts` and Settings: tilt as a control scheme (drag / keys / tilt), and where the permission tap
  lives outside the stage's TILT button.
- `src/lib/fx/manifest.ts` and `src/lib/fx/gameSounds.ts`: slots `downhill.gate`, `downhill.miss`, `downhill.pole`,
  `downhill.gold`, `downhill.fence`, `downhill.finish`, `downhill.carve` (loop by speed) and `music_downhill` (silent
  until recorded), an observer reading `pops`; `docs/sound-cues/` lines.
- Haptics: `impact` on a pole, `success` on a finish, through the listed call sites (haptics-check's `CALL_SITES`).
- `src/lib/gameIdentity/games.data.ts`, `src/lib/words/moments.ts`, `docs/design/game-motifs/motifs.py` then
  `bun scripts/game-motifs-build.ts`: motif, family, finish, moment name, feel line.
- Tile and poster: a scene in `scripts/shots/tile-scenes/` (drawn with `drawDownhill`), `tile-scenes.ts downhill`, the
  poster run, `bun scripts/reveal-palette.ts`.
- `src/lib/games/moods.ts`: a mood.
- `src/lib/arcade/arenaScene.renderer.ts` / `arenaFills.renderer.ts`: `downhillScene` (exported) in the fill list.
- Ghosts (later): the room's stored runs replayed on the seed and drawn by the renderer (the note in the stage).
- `.github/ci/shards.ts`: `downhill-check` in a fast shard (about 10 s quick).
- Checks that count or read every game: category-pool-check, room-settings-check (legacy digest), practice-switch-check,
  round-max-check, tile-scenes-check, tile-frame-check, game-motifs-check, game-identity-check, sound-manifest-check,
  intro-score-text-check, game-catalogue-check, arcade-play-check (baseline), and the bottom-clearance, arcade-fill and
  arcade-room-practice parts that list games.
- `CLAUDE.md`: the counts at the top and a line for Downhill.
- Intro demo: stills only until one is recorded on `downhillRev 1`.
