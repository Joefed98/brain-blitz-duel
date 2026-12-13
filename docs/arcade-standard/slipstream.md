# Slipstream (`slipstream`, `slipstreamRev` 1), a Sports game, first half

Short-track cycling on the deterministic arcade engine, born on the arcade scoring standard. **First half only**: every
file is new and nothing registers, deals, grades or shows the game in the app yet. The second half wires it in (list at
the end).

Files: sim `src/lib/arcade/slipstream.ts`, art `src/lib/arcade/slipstream.renderer.ts`, round plumbing
`src/lib/duel/slipstream.ts` (puzzle shape, `slipstreamDealOf`, encode / decode / `replaySlipstreamRun`), deal
`src/lib/duel/slipstreamDeal.server.ts` and `src/lib/duel/slipstream.server.ts` (`generateSlipstream`), stage
`src/puzzles/slipstream.tsx` (`slipstreamPuzzleParts`), riders and oracle `scripts/slipstream-oracle.ts`, deal builder
`scripts/slipstream-deal.ts`, bots `scripts/slipstream-bots.ts`, bands tool `scripts/slipstream-bands.ts`, check
`scripts/slipstream-check.ts`, arcade-standard entry `scripts/arcade-standard/new-dec-2026/slipstream.ts`, screenshots
`scripts/shots/slipstream-shots.ts` + `slipstream-harness.tsx` + `slipstream-harness-server.ts`.

## The rules as built

- **The race**: three laps of a 250 m board track (750 m), two lanes, you and five rivals. 75 s clock (4,500 ticks);
  the fastest rival finishes in about 46–56 s depending on the level and the seed.
- **The start**: the rivals in a line ahead of you, 2 m apart, all in the inside lane, rolling.
- **Riding**: you cruise (58 = 13.6 m/s) or hold Sprint (84 = 19.7 m/s); speeds change by 1 a tick (2 a tick easing off).
  The outside lane is the longer way round: there your speed counts 247/256 along the track (about 3.5 % less).
  A lane change takes 16 ticks.
- **The wheel**: you can't ride through a rival in your lane. Close up behind one and you sit on their wheel (0.4 m
  back) at their speed until you swing out.
- **The slipstream**: within the level's reach (4 m on Normal) behind a rival in your lane you are in their slipstream:
  cruising there **recovers** energy (2 a tick on Normal) and lets you follow 8 faster than your cruise; sprinting there
  costs 1 a tick instead of 3.
- **Energy**: 0–1,000; you start with 600 on Normal. Sprinting in the open costs 3 a tick (a full tank is about 5.5 s
  of sprint); an empty tank can't sprint.
- **Slingshots**: passing a rival within 2 s of riding in their slipstream, once per rival.
- **The finish**: crossing the line beats every rival still out; at the buzzer you beat only those behind you.

### Controls (the phone; the sim only ever sees sprint and lane)

- **SPRINT** (right thumb, 148 × 64 px): hold to sprint.
- **SWING OUT / TUCK IN** (left thumb, 128 × 64 px): tap to change lane.
- **Keys** (a computer): hold Space or ↑ to sprint; → swings out, ← tucks in.

Both are one input (kind 10, `a` = sprint, `b` = lane), sent only on ticks where either changes.

## The rivals (the same for everyone)

The rivals' whole race is worked out at init from the seed and the level alone (`slipstreamRivals`, cached): each has a
strength (a speed offset), a run of cruising stretches (150–300 ticks on Normal, each a seeded speed), occasional
attacks in the outside lane (3 in 16 stretches on Normal, from 4 s in), and a final kick (a seeded speed from a seeded
distance out, 150–250 m on Normal, swinging out if someone is close ahead). They ride round each other (a rival held on
a slower rider's wheel for 0.75 s swings out and passes) but **never see the player**: slipstream-check proves two
players riding differently meet the identical rivals, untouched. Live racing (other players' bikes, drawn from their
stored runs, display only) comes later; the note is in the stage.

## Scoring (slipstreamRev 1, the arcade standard, 200)

| Part | Max | How |
|---|---|---|
| Rivals beaten (core) | 100 | 20 for each of the 5 you finish ahead of |
| Slipstream | 40 | a straight line of the seconds in a rival's slipstream, full at 20 s |
| Slingshots | 30 | 6 for each rival passed straight out of their slipstream |
| Speed | 30 | a finished race: full at the fastest rival's time, none 8 s after it |

No input scores 0; any run that played scores at least 1 (`stdFinal`).

## Levels (plain data, `SLIPSTREAM_LEVELS` in the sim; speeds in 1/256 m a tick, 60 ≈ 14 m/s)

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Your sprint | 86 | 84 | 84 | 84 |
| Slipstream bonus | 10 | 8 | 7 | 6 |
| Slipstream reach | 4 m | 4 m | 3.5 m | 3 m |
| Energy at the start | 700 | 600 | 500 | 400 |
| Recovery in a slipstream | 3 | 2 | 2 | 2 |
| Rivals' cruise | 54–59 | 56–61 | 56–62 | 57–62 |
| Rivals' strength | −3…+1 | −2…+2 | −1…+2 | 0…+2 |
| Attacks (of 16 stretches) | 2 | 3 | 4 | 5 |
| Rivals' kick | 66–72 | 70–76 | 70–76 | 71–76 |
| Kick from (m out) | 120–200 | 150–250 | 160–260 | 170–270 |

On every level your sprint in the outside lane is faster than any rival's kick, so a pass is always possible
(slipstream-check section 7). A deal stores `level` only off Normal.

## The deal, the oracle and the drop rate

`scripts/slipstream-oracle.ts` is a rider with a race plan of a few numbers (when to start moving up, the energy to jump
out of a wheel or bridge to one, the farthest gap to bridge, whether to hold a wheel that speeds up, whether to tuck in
after a pass, and how far out to go all out). It never leads mid-race (it jumps a wheel only to land in the next one).
The oracle tries a grid of 768 plans on the seed, then nudges the best one, and keeps the best; its inputs are phone
inputs.

`scripts/slipstream-deal.ts` keeps only seeds on which the oracle's log, encoded as the phone encodes it (checkpoints
included), scores exactly 200 through `replaySlipstreamRun`: 120 seeds a level, salted per level, rebuilt byte for byte
with `--check` (proved on this branch).

| Level | Seeds kept | Candidates tried | Dropped | Drop rate |
| --- | --- | --- | --- | --- |
| Easy | 120 | 124 | 4 | 3 % |
| Normal | 120 | 126 | 6 | 5 % |
| Hard | 120 | 130 | 10 | 8 % |
| Expert | 120 | 155 | 35 | 23 % |

## The bots' figures (figures only; nothing was tuned toward them)

`bun scripts/slipstream-bands.ts --seeds=12 [--limits]`: the bots of `scripts/slipstream-bots.ts` on each level's first
12 deal seeds, scored through the server replay. They ride the oracle's rider with a plan of their own: weak and
average sit in the line and never move up mid-race (weak ones don't hold a wheel that speeds up), good ones move up from
the second lap, great and better from the first, and the final jump is judged more closely the better they are; they see
the others a reaction time late, think only every so often, and now and then let go of Sprint. Flawless is the oracle.
Every bot finished every race.

Medians (median rivals beaten in brackets), without the human limits:

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 115 (2) | 108 (2) | 167 (4) | 167 (4) | 167 (4) | 167 (4) | 200 (5) |
| Normal | 81 (1) | 103 (1) | 161 (4) | 173 (4) | 173 (4) | 173 (4) | 200 (5) |
| Hard | 111 (2) | 122 (2) | 143 (3) | 167 (4) | 173 (4) | 161 (4) | 200 (5) |
| Expert | 87 (1) | 104 (1) | 132 (2) | 122 (2) | 167 (4) | 161 (4) | 200 (5) |

With the human limits (0.25 s to react, 0.15 s to move):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 115 (2) | 109 (2) | 167 (4) | 173 (4) | 173 (4) | 173 (4) | 200 (5) |
| Normal | 89 (1) | 113 (2) | 161 (4) | 173 (4) | 173 (4) | 173 (4) | 200 (5) |
| Hard | 114 (2) | 137 (3) | 172 (4) | 149 (3) | 153 (3) | 173 (4) | 200 (5) |
| Expert | 72 (0) | 93 (1) | 122 (2) | 136 (2) | 116 (2) | 101 (1) | 200 (5) |

Read with care: the bots ride one fixed plan each (a person would adapt), so below Flawless none of them wins outright
(they top out at 4 of 5 beaten, about 173), and the levels do not step cleanly for them (Hard's weak and average bots
beat Normal's). These are the bots' figures, not the game's ceiling; see the questions.

## Open questions for Joe

1. **Winning outright**: only the oracle, which tries hundreds of plans on each race, beats all five; every bot,
   elite included, tops out at 4 of 5. Is beating the whole field meant to be that rare, or should the levers move
   (more energy, a stronger slipstream, slower kicks)? Nothing was changed for this.
2. **Levels for the bots**: Easy and Normal sit close for the strong bots, and Hard is no harder than Normal for the
   weak and average ones. The rivals' race and your energy are the levers.
3. **Speed** is full at the fastest rival's time and zero 8 s after it (zero at the buzzer would have given almost
   every finisher most of it, since the race takes about 50 s of the 75 s clock). Right window?
4. **Slingshots** count once per rival, from any pass made within 2 s of riding in that rival's slipstream (an early
   version used up a rival's slingshot when the rival dropped back past you; fixed).
5. Rivals ride round each other (a rider stuck behind a slower one for 0.75 s swings out), so the field spreads out;
   they never react to you.
6. Sounds: none wired; slots below.

## What the second half must change (shared files this PR does not touch)

- `src/lib/duel/types.ts`: `"slipstream"` in `PuzzleType` and `SlipstreamPuzzleData` (from `src/lib/duel/slipstream.ts`)
  in the puzzle-data union.
- `src/lib/duel/registry.ts`: an entry from `slipstreamPuzzleParts` (`src/puzzles/slipstream.tsx`), `desktop: "tall"`,
  the arcade flags; then `bun scripts/game-catalogue.ts`.
- `src/lib/duel/gameNames.ts`: `slipstream: "Slipstream"`.
- `src/lib/duel/generate.server.ts`: a `slipstream` branch calling
  `generateSlipstream(gameSeed("slipstream", ctx), level)`.
- `src/lib/duel/arcade.server.ts`: list `slipstream` with the games whose seed comes from their own proved deal.
- `src/lib/duel/grade.ts`: a `slipstream` case: `slipstreamDealOf(puzzle)`, `replaySlipstreamRun(seed, answer, level)`,
  score from `parts`, `extra` with `slipstreamRev`, `level`, place, rivals beaten, slipstream time, slingshots and
  `flagged` when the replay refuses it.
- `src/lib/duel/desktopModes.ts`: `slipstream: "tall"`.
- `src/lib/arcade/liveBands.ts`: a `born: true` entry with `std: SLIPSTREAM_STD_SPEC`.
- `src/lib/arcade/standard/index.ts`: `SLIPSTREAM_STD_SPEC` and `slipstreamStdParts`.
- `scripts/arcade-standard-check.ts`: `slipstream` in `STANDARD_ROSTER`; move
  `scripts/arcade-standard/new-dec-2026/slipstream.ts` up into `scripts/arcade-standard/` (imports one level
  shallower); slipstream-check's section 8 then drops.
- `src/lib/duel/arcadeGroups.ts`: `slipstream` in the Sports group.
- `src/lib/levels/gameLevels.ts`: `slipstream` with each level's plain line, and a lever picture in
  `src/lib/levels/pictures/`.
- `src/lib/duel/roundMax.ts`: `slipstream` at 200.
- `src/lib/duel/instructions.ts` / `introScore.ts`: help and intro SCORE lines if not read from the definition
  (intro-score-text-check; the intro line must fit its 90 characters).
- `src/lib/duel/practiceStamps.data.ts`: `bun scripts/practice-stamps.ts`.
- `src/lib/fx/manifest.ts` and `src/lib/fx/gameSounds.ts`: slots `slipstream.pass`, `slipstream.slingshot`,
  `slipstream.draftIn`, `slipstream.passedBy`, `slipstream.empty`, `slipstream.lap`, `slipstream.finish`,
  `slipstream.wind` (loop by speed) and `music_slipstream` (silent until recorded), an observer reading `pops`;
  `docs/sound-cues/` lines.
- Haptics: `success` on a slingshot and a win, `impact` on an empty tank, through the listed call sites (haptics-check's
  `CALL_SITES`).
- `src/lib/gameIdentity/games.data.ts`, `src/lib/words/moments.ts`, `docs/design/game-motifs/motifs.py` then
  `bun scripts/game-motifs-build.ts`: motif, family, finish, moment name, feel line.
- Tile and poster: a scene in `scripts/shots/tile-scenes/` (drawn with `drawSlipstream`), `tile-scenes.ts slipstream`,
  the poster run, `bun scripts/reveal-palette.ts`.
- `src/lib/games/moods.ts`: a mood.
- `src/lib/arcade/arenaScene.renderer.ts` / `arenaFills.renderer.ts`: `slipstreamScene` (exported) in the fill list.
- Live racing (later): other players' bikes drawn from stored runs (as Apex's `raceGhosts.ts`), display only.
- `.github/ci/shards.ts`: `slipstream-check` in a fast shard (about 15 s quick).
- Checks that count or read every game: category-pool-check, room-settings-check (legacy digest), practice-switch-check,
  round-max-check, tile-scenes-check, tile-frame-check ("Slipstream" is a 10-letter word, so it needs a
  `TILE_NAME_BREAKS` line), game-motifs-check, game-identity-check, sound-manifest-check,
  intro-score-text-check, game-catalogue-check, arcade-play-check (baseline), and the bottom-clearance, arcade-fill and
  arcade-room-practice parts that list games.
- `CLAUDE.md`: the counts at the top and a line for Slipstream.
- Intro demo: stills only until one is recorded on `slipstreamRev 1`.
