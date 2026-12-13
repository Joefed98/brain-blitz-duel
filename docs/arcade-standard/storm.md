# The Storm (`storm`, `stormRev` 1), a Joulz game, first half

Built from Joe's prototype `prototypes/joulz-dec-2026/1-the-storm.html` (branch `claude/joulz-prototypes-dec-2026`) on
the deterministic arcade engine, born on the arcade scoring standard. **First half only**: every file is new and nothing
registers, deals, grades or shows the game in the app yet. The second half wires it in (list at the end).

Files: sim `src/lib/arcade/storm.ts`, art `src/lib/arcade/storm.renderer.ts`, round plumbing `src/lib/duel/storm.ts`
(puzzle shape, `stormDealOf`, encode / decode / `replayStormRun`), deal `src/lib/duel/stormDeal.server.ts` and
`src/lib/duel/storm.server.ts` (`generateStorm`), stage `src/puzzles/storm.tsx` (`stormPuzzleParts`), oracle and planner
`scripts/storm-oracle.ts`, deal builder `scripts/storm-deal.ts`, bots `scripts/storm-bots.ts`, bands tool
`scripts/storm-bands.ts`, check `scripts/storm-check.ts`, arcade-standard entry `scripts/arcade-standard/joulz/storm.ts`,
screenshots `scripts/shots/storm-shots.ts` + `storm-harness.tsx`.

## The rules as built

- **The arena**: a portrait world of 390 × 720 px; the top 60 px are the HUD band (score and close calls, seconds
  survived and the storm's stage, hits left as gold bolts, a progress bar), the arena below.
- **The spark** (radius 9, drawn and collided alike) is dragged with a **relative drag**: wherever the finger goes down,
  the target moves by the finger's movement × 1.35 from where it was, so the thumb never covers the spark. The phone sends
  the target (kind 7, `a` = x, `b` = y, whole world px) only on ticks where it changes; the sim moves the spark toward it
  at **13 px a tick** at most, so no teleport and an exact replay. Arrow keys move the target on a computer.
- **90 s run** (5,400 ticks). The storm rises every 18 s (STORM 1 → 5): shorter gaps, shorter warnings, faster threats,
  wider bolts, doubled bolts, twin lane patterns, single safe lanes, several sparks at once.
- **Seven threats, each telegraphed** (all drawn on exactly the shape they collide with). Three are **big** and cover most
  of the arena, so you are always moving and reading the storm (Joe's direction of 13 Dec 2026: the hunted feel with
  nothing aimed at you); at most one big threat is on at a time, and a big one comes about every few seconds:
  - *Lane pattern*: the arena splits into six lanes (columns across, or rows down) and all but one or two light up: the lit
    lanes flicker gold, faster as the strike nears, and the safe lanes are outlined in cyan with chevrons; then every lit
    lane strikes at once for 20 ticks. Rows always leave two safe lanes (a row can be up to 600 px away); columns leave
    one from a level's stage (`laneOneFrom`). From `laneTwinFrom` half the patterns come **twice running**: the second's
    warning starts as the first strikes, and its safe lanes are never the same as the first's.
  - *Closing ring*: a huge dashed red circle (out to 74–88 % of the distance to the arena's far corner, so it covers
    most of the arena), a faint red wash over the doomed ground, arrows pointing in and a gold **SAFE** pocket; then the
    ring closes in on the pocket at a fixed speed, stops at its edge, holds 0.4 s and fades. Get into the pocket, or
    stay outside the circle (the corners).
  - *Sweep*: a wall with one gap crosses the whole arena: down from the top (the gap marked along the top edge), or
    across from either side (a red edge strip with the gap marked in gold and arrows pointing the way it will come).
  - *Lightning column*: a gold strip with dashed edges flickers faster and faster, then the bolt strikes the whole strip
    for 16 ticks (a jagged white-cyan bolt inside the strip).
  - *Orange spark*: an arrow flashes just inside the edge where it will come in, then it crosses in a straight line.
  - *Shock ring*: a pulsing red dot plus a faint dashed circle at the ring's **reach**, then the ring expands to that
    reach. (Changed from the prototype: the reach is drawn and is 90–190 px, so the answer is "get out of the circle".)
  While a lane pattern or a closing ring is telegraphed or striking, no bolt or shock ring is dealt (it starts after the
  last one has gone); only orange sparks join it.
- **Hits**: contact with a live threat is a hit unless you are under **1.3 s of cover** from the last one; an orange spark
  that hits is spent. Three hits (Normal) and the storm **strikes you down** (the run ends early, score kept). Last the
  90 s and you **outlast it**.
- **Gold cells**: 20 a run on a seeded schedule (one roughly every 4.4 s, each alive 4.5 s on Normal); touch to take.
- **Close calls**: coming within the level's margin of a threat's edge (12 px on Normal) without ever touching it counts
  **once per threat, as it goes past** (a bolt's strike ends, a spark flies away from you, a ring sweeps beyond you or a
  closing ring closes past you, a sweep passes you; a lane pattern or a closing ring held in its pocket at its last
  tick). Drawn big: a cyan shock ring round the spark, "CLOSE!" large and a cyan edge flash.

## The same storm for everyone

The whole run is dealt at init from the seed and the level (`stormPlan`): every threat's kind, tick, place, speed, width,
gap and reach, and every gold cell. Every threat's position is a pure function of the tick (`stormThreatAt`), so a still,
a replay and every player in a room see the same storm. **Nothing is aimed at the player** (the prototype fired sparks
at you and dropped bolts and rings near you; not allowed in rooms): sparks fly toward seeded points in the busy middle of
the arena from seeded edges, 40 % of the first bolts of an event walk a sweeping lane (a triangle wave across the arena,
phased by the seed), the rest fall at seeded places, and rings sit at seeded centres. storm-check proves two players
playing differently face the identical plan.

## Scoring (stormRev 1, the arcade standard, 200)

| Part | Max | How |
|---|---|---|
| Survived (core) | 100 | a straight line of ticks survived, full at the whole 90 s |
| Gold cells | 40 | 2 for each of the 20 dealt |
| Close calls | 40 | 4 each, up to 10 |
| Untouched | 20 | outlast the storm with no hit |

No input scores 0; any run that played at least 1 (`stdFinal`).

## Levels (plain data, `STORM_LEVELS` in the sim; pairs are STORM 1 → STORM 5)

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Hits | 4 | 3 | 3 | 2 |
| Event gap (ticks) | 96 → 48 | 80 → 34 | 66 → 27 | 56 → 23 |
| Bolt warning (ticks) | 78 → 54 | 66 → 42 | 56 → 36 | 48 → 32 |
| Bolt width (px, ± 8) | 30 → 46 | 32 → 54 | 36 → 60 | 40 → 64 |
| Doubled bolts from | STORM 5 | STORM 3 | STORM 2 | STORM 2 |
| Spark speed (px/tick) | 1.75 → 3 | 2 → 3.75 | 2.25 → 4.25 | 2.5 → 4.75 |
| Spark warning (ticks) | 40 | 32 | 26 | 22 |
| Several sparks from | STORM 3 | STORM 2 | STORM 2 | STORM 1 |
| Rings from | 10 s | 8 s | 6 s | 4 s |
| Ring warning (ticks) | 72 → 54 | 60 → 42 | 52 → 36 | 46 → 32 |
| Ring reach (px, + 0–30) | 90 → 120 | 100 → 140 | 110 → 150 | 120 → 160 |
| Lane patterns from | 6 s | 4 s | 3 s | 2 s |
| Lane warning (ticks; rows + 16) | 84 → 62 | 72 → 50 | 62 → 44 | 54 → 40 |
| One safe column from | never | STORM 3 | STORM 2 | STORM 1 |
| Twin patterns from | STORM 4 | STORM 3 | STORM 2 | STORM 2 |
| Closing rings from | 15 s | 10 s | 7 s | 4 s |
| Closing ring warning (ticks) | 80 → 60 | 66 → 48 | 58 → 42 | 50 → 38 |
| Closing speed (px/tick) | 1.75 → 2.5 | 2 → 3 | 2.25 → 3.5 | 2.5 → 3.75 |
| Pocket radius (px) | 76 → 64 | 66 → 54 | 60 → 50 | 56 → 46 |
| Walls down from | 24 s | 18 s | 12 s | 8 s |
| Sweeps across from | 30 s | 24 s | 16 s | 10 s |
| Sweep and wall gap (px) | 150 → 120 | 130 → 96 | 118 → 86 | 108 → 80 |
| Close-call margin (px) | 16 | 12 | 10 | 8 |
| Gold cell life (ticks) | 330 | 270 | 240 | 210 |
| Threats dealt (seed 2024) | fewest | | | most |

Spark speed (13 px a tick) and cover (1.3 s) are the same at every level. A level's run carries its level in the state;
a deal stores `level` only off Normal.

## The deal, the oracle and the drop rate

`scripts/storm-oracle.ts` is a receding-horizon planner: every 2 ticks it tries a fan of 12 directions × 7 distances
round the spark, every live gold cell, graze points beside the next bolts, and the big threats' safe places (each
safe lane's middle and edges, a closing ring's pocket, a sweep's or wall's gap), rolls the spark toward each for 54 ticks
through the sim's own geometry, and keeps the best (no touch first, then gold, then close calls until the part is full,
then room to spare and the middle). When every straight line touches something it tries dog-legs (a short first leg, then
a second target). It sees the whole dealt storm. Its inputs are phone inputs: a target only when it changes, one a tick.

`scripts/storm-deal.ts` keeps only seeds on which the oracle's log, encoded as the phone encodes it (checkpoints
included), scores exactly 200 through `replayStormRun`: 120 seeds a level, salted per level, rebuilt byte for byte with
`--check` (about 22 minutes on 4 cores; it builds the four levels in parallel).

| Level | Seeds kept | Candidates tried | Dropped | Drop rate |
| --- | --- | --- | --- | --- |
| Easy | 120 | 122 | 2 | 1.6 % |
| Normal | 120 | 139 | 19 | 14 % |
| Hard | 120 | 171 | 51 | 30 % |
| Expert | 120 | 225 | 105 | 47 % |

A dropped seed is one the oracle didn't take to exactly 200 (a missed gold cell, or a touch when a lane pattern, a
closing ring and sparks land together on a dense Storm 4 or 5; the oracle is a look-ahead planner, not a solver, so
some dropped seeds are survivable); nothing about a dropped seed is unfair to a person, but rooms only deal proved ones.

## The bots' figures (figures only; nothing was tuned toward them)

`bun scripts/storm-bands.ts --seeds=12`: the bots of `scripts/storm-bots.ts` on each level's first 12 deal seeds,
scored through the server replay. A bot sees a threat only once its warning is on screen and it has reacted (a reaction
drawn per threat), replans after a think time, looks a shorter way ahead the weaker it is, aims with error and lags; only
great players and better seek close calls; Flawless is the oracle.

**Easy (12 deal seeds)**

| Skill | min | p25 | median | p75 | max | outlasted |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 31 | 40 | 44 | 49 | 52 | 0/12 |
| Average | 28 | 45 | 61 | 68 | 87 | 0/12 |
| Good | 53 | 77 | 83 | 121 | 158 | 0/12 |
| Great | 52 | 80 | 89 | 108 | 170 | 0/12 |
| Near-perfect | 46 | 125 | 180 | 180 | 180 | 6/12 |
| Elite | 163 | 180 | 180 | 180 | 200 | 10/12 |
| Flawless | 200 | 200 | 200 | 200 | 200 | 12/12 |

**Normal (12 deal seeds)**

| Skill | min | p25 | median | p75 | max | outlasted |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 13 | 20 | 31 | 38 | 69 | 0/12 |
| Average | 14 | 30 | 35 | 47 | 63 | 0/12 |
| Good | 32 | 45 | 63 | 87 | 100 | 0/12 |
| Great | 13 | 30 | 45 | 64 | 107 | 0/12 |
| Near-perfect | 27 | 67 | 82 | 119 | 178 | 0/12 |
| Elite | 68 | 115 | 150 | 165 | 200 | 2/12 |
| Flawless | 200 | 200 | 200 | 200 | 200 | 12/12 |

**Hard (12 deal seeds)**

| Skill | min | p25 | median | p75 | max | outlasted |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 11 | 17 | 23 | 25 | 35 | 0/12 |
| Average | 15 | 23 | 25 | 51 | 66 | 0/12 |
| Good | 15 | 41 | 68 | 100 | 114 | 0/12 |
| Great | 25 | 29 | 44 | 47 | 54 | 0/12 |
| Near-perfect | 28 | 33 | 52 | 62 | 92 | 0/12 |
| Elite | 27 | 95 | 173 | 180 | 180 | 5/12 |
| Flawless | 200 | 200 | 200 | 200 | 200 | 12/12 |

**Expert (12 deal seeds)**

| Skill | min | p25 | median | p75 | max | outlasted |
| --- | --- | --- | --- | --- | --- | --- |
| Weak | 8 | 11 | 13 | 15 | 25 | 0/12 |
| Average | 8 | 14 | 26 | 29 | 43 | 0/12 |
| Good | 8 | 17 | 30 | 33 | 43 | 0/12 |
| Great | 5 | 7 | 11 | 19 | 50 | 0/12 |
| Near-perfect | 6 | 21 | 35 | 38 | 51 | 0/12 |
| Elite | 6 | 32 | 51 | 74 | 166 | 0/12 |
| Flawless | 200 | 200 | 200 | 200 | 200 | 12/12 |

Read with care: Great and better seek close calls, a risk the weaker bots don't take, so Great can fall below Good.
With the big threats (13 Dec 2026) the storm is much harder for the bots than the first version (Normal's Elite median
was 180 and Near-perfect's 161; now 150 and 82): a bot held to the human limits sees a lane pattern only after its
reaction time, and a row pattern can leave its safe lane 600 px away. Only the oracle, which sees the whole storm,
outlasts Expert. These are figures, not targets: the warnings are the first lever if Joe finds it too hard.

## What changed from the prototype, and why

- **Nothing aimed at the player** (rooms must be identical): seeded targets in the middle, a sweeping bolt lane, seeded
  ring centres (above). To keep the prototype's hunted feel without aiming (Joe, 13 Dec 2026), most of the storm is now
  big threats that cover most of the arena and force a move: lane patterns with one or two safe lanes, rings that
  close in on a pocket, and sweeps that cross the whole arena.
- **The spark has a speed cap** (13 px a tick) and the drag sets a target: the prototype moved the spark straight with
  the finger; on the engine a capped target keeps replays exact and teleports impossible. It still feels direct.
- **Honest collisions**: the prototype hit at 60–80 % of the spark's radius; here every threat collides with exactly the
  drawn shape and the spark's full drawn radius (the bounds rule), so the spark is smaller (9 px) to keep the feel.
- **Rings show their reach** and stop there (90–190 px instead of 200–300 px from a point near you): with a speed cap a
  ring's band can't be crossed, so the readable answer is to leave the circle (or stay just outside it for a close call).
- **Sparks warn** with an edge arrow (the prototype had none) and **walls warn** with a gap marker; every threat now warns.
- **Close calls are judged as the threat goes past** (once per threat, never with a touch, even under cover), and drawn
  bigger (README note 3): a cyan shock ring, large "CLOSE!", a cyan edge flash. Margins are tighter than the prototype's
  (12 px on Normal against its ~21 px band).
- **Scoring on the standard** (200) instead of seconds × 10 + cells × 50 + closes × 10 + 250.
- Not done (README "next" ideas, not requirements): ghost players / "who's left", a shrinking safe zone.

## How close it feels to the prototype (an honest note)

Nobody has played this build on a phone yet (Joe does all device testing); this is judged from the frames, the
screenshots and the bots, not from a thumb.

- **The same bones**: one spark, 90 seconds, the storm rising every 18 s, telegraphed bolts, orange sparks, shock rings,
  gold cells, and the close-call burst. The look (night sky, gold, cyan lightning, red rings) is the prototype's.
- **Where the pressure comes from has changed.** In the prototype the storm hunted *you*: sparks were fired at where you
  were and bolts and rings landed near you, so every threat was personal and you mostly reacted. Here nothing can look at
  your spark, so the pressure comes from the arena filling up instead: a lane pattern, a closing ring or a sweep is on
  screen most of the time and each one leaves only a small part of the arena safe, so you are always moving and reading
  where the safe ground is. It is busier and more readable, a little less "it's coming for me".
- **The spark is capped** at 13 px a tick (780 px a second, far faster than any threat): it should still feel direct,
  but it trails a fast flick by a frame or two where the prototype was 1:1 with the finger.
- **Collisions are exact** (the art is the hitbox); the prototype forgave touches at 60–80 % of the spark's radius, so a
  few scrapes that were near misses there are hits here.
- **Close calls are easy now**: hugging a safe lane's edge or a pocket's rim gives one per threat, so strong players fill
  the part quickly (see the open questions).

**What felt better in the prototype, and why it couldn't stay:** threats aimed at you (sparks fired at your spark, bolts
and rings dropped where you stood) made every second personal, but a room deals one storm from the seed to every player,
and anything that reads one player's spark would give each player a different storm.

## Open questions for Joe

1. Close calls are easy for strong play (the oracle banks 30–55 in a run, many from hugging a safe lane's edge; the cap
   is 10): tighter margins, a higher cap with less each, or only some threats counting?
2. Untouched (20) means a single hit costs a fifth of the features: right weight?
3. The levels' numbers are starting points (spark speed is the same everywhere; Expert has 2 hits). With the big
   threats the bots score far lower than before (Normal's Elite median 150, Near-perfect 82; Expert's Elite 51): longer
   lane and closing-ring warnings would be the first lever.
4. Should the arena show the sweeping bolt lane, or a "who's left" ghost strip in rooms (README note 1)?
5. Sounds: none wired (the manifest is shared); the slots it wants are in the list below.

## What the second half must change (shared files this PR does not touch)

Nothing below is done on this branch; each line is a shared file and what it needs for The Storm.

- `src/lib/duel/types.ts`: `"storm"` in `PuzzleType` and `StormPuzzleData` (from `src/lib/duel/storm.ts`) in the
  puzzle-data union.
- `src/lib/duel/registry.ts`: an entry built from `stormPuzzleParts` (`src/puzzles/storm.tsx`) with its category or
  group, `desktop: "tall"`, the arcade flags the other arcade games carry; then `bun scripts/game-catalogue.ts`
  (rewrites `catalogue.data.ts` and `gameModules.ts`).
- `src/lib/duel/gameNames.ts`: `storm: "The Storm"`.
- `src/lib/duel/generate.server.ts`: a `storm` branch calling `generateStorm(gameSeed("storm", ctx), level)`
  (`src/lib/duel/storm.server.ts`; a Normal deal carries no `level`).
- `src/lib/duel/arcade.server.ts`: list `storm` with the arcade games whose seed comes from their own proved deal.
- `src/lib/duel/grade.ts`: a `storm` case: `stormDealOf(puzzle)`, `replayStormRun(seed, answer, level)`, score from
  `parts`, `extra` with `stormRev`, `level`, the result's fields and `flagged` when the replay refuses the run.
- `src/lib/duel/desktopModes.ts`: `storm: "tall"`.
- `src/lib/arcade/liveBands.ts`: a `born: true` entry with `std: STORM_STD_SPEC` (help numbers).
- `src/lib/arcade/standard/index.ts`: `STORM_STD_SPEC` and `stormStdParts`.
- `scripts/arcade-standard-check.ts`: `storm` in `STANDARD_ROSTER`, and move `scripts/arcade-standard/joulz/storm.ts`
  up into `scripts/arcade-standard/` (its imports go one level shallower); storm-check then keeps only its own sections.
- `src/lib/duel/arcadeGroups.ts`: the group (or the new Joulz category with its `--group-*` / `--category-*` token in
  `src/design/tokens.css`), so practice-switch-check and room-settings-check count it.
- `src/lib/levels/gameLevels.ts`: `storm` with Easy, Normal, Hard and Expert (each level's plain line from
  `STORM_LEVELS` in `src/lib/arcade/storm.ts`), and a lever picture beside the others in `src/lib/levels/pictures/`.
- `src/lib/duel/roundMax.ts`: `storm` at 200.
- `src/lib/duel/instructions.ts` / `introScore.ts`: the help and intro SCORE lines if they are not read from the
  definition (intro-score-text-check).
- `src/lib/duel/practiceStamps.data.ts`: `bun scripts/practice-stamps.ts` (the `stormRev` stamp).
- `src/lib/fx/manifest.ts` and `src/lib/fx/gameSounds.ts`: slots `storm.warn`, `storm.bolt`, `storm.lanes`, `storm.closingRing`, `storm.sweep`, `storm.close`,
  `storm.hit`, `storm.cell`, `storm.rise`, `storm.struck`, `storm.outlasted` and `music_storm` (silent until recorded),
  an observer reading `pops`, `hits` and the Storm number from the state; `docs/sound-cues/` lines for them.
- Haptics: `impact` on a hit, `success` on outlasting it, through the listed call sites in `gameSounds.ts`
  (haptics-check's `CALL_SITES`).
- `src/lib/gameIdentity/games.data.ts`, `src/lib/words/moments.ts`, `docs/design/game-motifs/motifs.py` then
  `bun scripts/game-motifs-build.ts`: its motif, family, finish, moment name and feel line.
- Tile and poster: a scene in `scripts/shots/tile-scenes/` (drawn with `drawStorm`), then
  `bun scripts/shots/tile-scenes.ts storm` and the poster run; `bun scripts/reveal-palette.ts`.
- `src/lib/games/moods.ts`: a mood for it.
- `src/lib/arcade/arenaScene.renderer.ts` / `arenaFills.renderer.ts`: `stormScene` (already exported) where the
  play screen's fill list is kept, so arcade-fill-check covers it.
- `.github/ci/shards.ts`: `storm-check` in a fast shard (about 20 s quick).
- Checks that count games or read every game: category-pool-check, room-settings-check (its legacy digest moves when the
  pool changes), practice-switch-check, round-max-check, tile-scenes-check, game-motifs-check, game-identity-check,
  sound-manifest-check, intro-score-text-check, game-catalogue-check, arcade-play-check (its baseline), and the
  bottom-clearance, arcade-fill and arcade-room-practice parts that list games.
- `CLAUDE.md`: the counts at the top and a line for The Storm.
- Intro demo: stills only until one is recorded on `stormRev 1`.
