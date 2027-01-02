# Night Shift (Dec 2026)

Id `nightshift`, Arcade (Action group), the arcade scoring standard, stamp `shiftRev 1`, the deterministic engine.
Registered in the second half (18 Dec 2026, below); the first half was the rules, the floors and their proofs, the
deal, the server replay, a rough renderer, the stage, the bots, the check, the pictures and this page.

## shiftRev 3 (time that counts, 2 Jan 2027: what is dealt)

The difficulty pass (`docs/arcade-difficulty-jan2027.md`). On shiftRev 2 the whole Speed part came for a pace almost twice the quickest
way through, so a good player scored 180 to 200 on every level. **`shiftRev 3`** (`SHIFT_REV_PACE`, `NS_PACE_LEVELS`) is the same heist
on the same controls and parts (Gold and escapes 90, Speed 60, Unseen 50):

- **Speed is full near the quickest way through and gone at about twice it.** The target is a share of the deal's own proved fastest run:

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Full Speed by | 108% | 115% | 125% | 125% |
| No Speed from | 200% | 200% | 250% | 250% |
| Floors | shiftRev 2's Easy | shiftRev 2's Normal | half way between rev 2's Normal and Hard | rev 2's Hard, on the 90 s clock |

- **The deal**: 220 new seeds a level (`nightshiftDealV3.server.ts`, `bun scripts/nightshift-heist-deal.ts --rev=3`), each proved at 200
  through the server's grade (`arcade-difficulty-check nightshift --full`).
- `arcadePreDifficulty` deals shiftRev 2. Rounds on the stamps before replay and grade as before.

## The game

A top-down sneak over three floors of a building at night. Guards walk fixed routes with torch beams. Tap a tile to walk
there (the shortest way round walls and crates, one tile a beat); tap yourself to stop. Grab the floor's battery, then
reach its exit (it opens only with the battery). If a guard sees you, you go back to the floor's start, the battery goes
back to its spot and that floor no longer counts as unseen. There is no game over: the run ends when all three floors are
cleared or the clock runs out.

- **Beats.** The sim runs on beats of 8 ticks counted from each floor's start (7.5 a second). On a beat the player moves
  at most one tile, the guards step on every `guardBeats`-th beat, then the battery is picked up, the exit checked, and
  then sight. Between beats nothing moves (the art only slides the player between tiles), so the rules are exactly a grid
  game.
- **Sight.** A guard sees its own tile and a cone ahead of it: `reach` tiles forward, `floor(f × spread ÷ 4)` tiles to
  each side at `f` tiles ahead, in clear line (Bresenham; walls and crates block). Never behind. The renderer lights
  exactly those tiles (`nsLitTiles`), so what looks lit is what is seen (the bounds rule; nightshift-check proves it on
  the pixels).
- **Floors from the seed.** `nsBuildFloor` (in the sim, integer maths, the seed's own stream) builds each floor: walls,
  two partition walls with gaps, crates, the start (bottom row), the exit (top row), the battery (middle rows), and the
  guards' routes (back-and-forth walks of 3, 4, 5 or 7 tiles, or loops round a 1×1 or 2×2 crate block) with their phases.
  Every route's length divides 24 steps, so a floor repeats every 24 × guardBeats beats. A floor is kept only when:
  - its start is never seen at any beat of that cycle, so a player sent back can always wait at the start for the cycle
    and go again;
  - the oracle search (`nsOracleFloor`: every (tile, beat in the cycle, battery) state, with the sim's own move, pickup,
    exit and sight rules) finds an unseen way from the start at beat 0 to the exit with the battery;
  - walking straight to the battery and the exit from beat 0 is seen (the guards matter).
  Otherwise the next draw from the same stream is tried.
- **The deal.** `NIGHTSHIFT_DEALS` (`src/lib/duel/nightshiftDeal.server.ts`, built by `bun scripts/nightshift-deal.ts
  [--check]`): 200 seeds a level, each proved by the oracle (`scripts/nightshift-oracle.ts`, playing each floor's proof)
  to clear all three floors unseen and score exactly 200 **through the server's own encode and replay**. No candidate
  was dropped at any level. Rooms would deal `NIGHTSHIFT_DEALS[level][room seed % 200]` (`generateNightshift`).
- **The phone** records its taps on the sim tick it applied them (`k1`, a = column, b = row) with checkpoints every 300
  ticks; the server replays the log on the stored seed (`replayNightshiftRun`, `makeArcadeRun`) and keeps its own score.

## Score (the arcade standard, 200 in all)

| Part | Max | How |
|---|---|---|
| Floors (core) | 90 | a straight line over 9 steps: 1 for each floor's battery, 2 for each exit |
| Time | 60 | only for clearing all three floors: full when the run ends by par, 0 at the buzzer (`stdSpeedInt`) |
| Unseen | 50 | 15 for each floor cleared without being seen, 5 more for all three |

Par = the oracle's clearing time × the level's `parPct` (at most the run less 10 s). A perfect run (the oracle) scores
200 on every deal seed; a played run scores at least 1; no input scores 0.

## Levels (plain data, `NS_LEVELS` in `src/lib/arcade/nightshift.ts`)

| Level | Guards (floors 1–3) | Guard steps every | Torch reach | Spread | Crate blocks | Run | Par |
|---|---|---|---|---|---|---|---|
| Easy | 1, 2, 2 | 4 beats | 3 | 1 | 12 | 120 s | oracle × 2.5 |
| Normal | 2, 2, 3 | 3 beats | 4 | 2 | 11 | 105 s | oracle × 2.2 |
| Hard | 2, 3, 4 | 2 beats | 4 | 2 | 10 | 100 s | oracle × 2.0 |
| Expert | 3, 4, 4 | 2 beats | 5 | 3 | 9 | 90 s | oracle × 1.8 |

A Normal deal carries no `level`. The oracle clears a run in about 12–25 s.

## Figures (bots, 100 deal seeds a level; not targets)

`bun scripts/nightshift-bands.ts --seeds=100`. Bots (`scripts/nightshift-bots.ts`) plan with the sim's rules but read
the guards only `horizon` beats ahead, re-plan every `decideEvery` beats (2 beats ≈ 0.27 s, the human reaction limit)
and now and then walk straight at the goal for a while (`blunder`): weak 2 / 4 / 20 %, average 4 / 3 / 10 %, good 8 / 2 /
5 %, great 16 / 2 / 2 %, near 32 / 2 / 0.5 %. "random" taps a random tile every half second; "rush" walks straight to the
battery and the exit; "perfect" is the oracle. Median score · share clearing all three floors:

| Level | nothing | random | rush | weak | average | good | great | near | perfect |
|---|---|---|---|---|---|---|---|---|---|
| Easy | 0 | 1 · 0 % | 30 · 20 % | 165 · 75 % | 180 · 84 % | 200 · 93 % | 200 · 99 % | 200 · 100 % | 200 |
| Normal | 0 | 1 · 0 % | 1 · 1 % | 132 · 60 % | 180 · 75 % | 180 · 94 % | 200 · 100 % | 200 · 100 % | 200 |
| Hard | 0 | 1 · 0 % | 1 · 0 % | 60 · 25 % | 165 · 65 % | 180 · 85 % | 200 · 98 % | 200 · 100 % | 200 |
| Expert | 0 | 1 · 0 % | 1 · 0 % | 30 · 7 % | 75 · 39 % | 165 · 66 % | 200 · 92 % | 200 · 99 % | 200 |

Random's best run is 45 (Easy) and never clears; rush clears a fifth of Easy runs (seen about 60 times on the way, so
never unseen). No bot run was flagged by the replay. A few "good" runs stall on a floor (minimum 1 to 10 at most levels):
a bot planning quirk (short look-ahead walking back and forth), not a floor without a way through: every floor's proof is
checked.

### Walking straight in ("rush") against an average player (Joe's question, Dec 2026)

| Level | rush median · p75 · max · cleared | average p25 · median · cleared |
|---|---|---|
| Normal | 1 · 30 · 146 · 1 % | 137 · 180 · 75 % |
| Hard | 1 · 30 · 60 · 0 % | 75 · 165 · 65 % |
| Expert | 1 · 1 · 30 · 0 % | 30 · 75 · 39 % |

Rush is clearly below an average player at all three levels: its median is 1 everywhere and its p75 is under the
average player's p25. Its one outlier is a single Normal seed at 146 (the one rush run in 100 that cleared, seen on
the way, so no Unseen part), above Normal's average p25 of 137. Reported, not tuned (Joe).

## Decisions for Joe

1. **Being seen sends you back to the floor's start** (battery back in place, a 0.4 s freeze); there is no game over,
   and the guards keep walking. The floor then can't count as unseen.
2. **Score split, settled (Joe, Dec 2026):** Floors 90 (progress, so an unfinished run still scores), Time 60 (only
   for clearing all three) and Unseen 50.
3. **Par is the oracle's time × 2.5 / 2.2 / 2.0 / 1.8: guesses, for Joe's tuning** (Joe, Dec 2026: they stay as
   guesses at human pace, not measured on people; `parPct` in `NS_LEVELS`).
4. **Random play scores 1** under the arcade standard's "any played run scores at least 1", never more than 45 and never
   clears. Rushing scores up to 150 on Easy.
5. **Tap-to-walk** (with an in-sim shortest path) rather than a joystick, so a phone and the server agree on every
   tile. Arrow keys or WASD step one tile on a computer.
6. **Floors are built in the sim** (no stored map), so the seed alone deals a run; the proved deal list sits on top of
   that, as Charge & Bank does.
7. Rough art (tiles, circles, a light overlay), no sounds, no intro demo.

## shiftRev 2: the bank heist (22 Dec 2026)

Joe's agreed gameplay (`docs/gameplay/games/nightshift.md`). Everything not named here is rev 1's: the grid, the beats, the
sight rule, tap to walk, the pause and the return to the entrance, the clocks and the targets. Every trial number is in
`NS2` and `NS_HEIST_LEVELS` in `src/lib/arcade/nightshift.ts`. The three floors are the bank lobby, the security level and
the treasury, whose exit is the van.

- **The gold** sits on a pedestal in the middle room; stepping on it takes it. That unlocks the exit, moves the shutters at
  once and, `NS2.warm` beats (0.8 s) later, turns on the floor's **security lights**. All of it is shown before the theft: a
  dashed shutter is one that will move (green opens, red closes), and a security light that is off already turns through its
  pattern with a dashed outline round what it points at.
- **Security.** Guards walk rev 1's routes. **Sentries** stand still and turn between two directions (4 guard steps each);
  **cameras** stand on a wall or a crate, see further and turn through every open direction (3 steps each); **security
  lights** do the same after the theft (2 steps each). Every pattern's length divides 24 guard steps, so a floor still
  repeats. A dashed outline shows where any turning light goes next. Walls, crates, shut doors and shut shutters block sight.
- **Automatic doors** open for 14 beats in every 24 (1.9 s in 3.2 s); the walk waits at a shut one. **Conveyors** (3 or 4
  tiles) carry the player one more tile a beat; tapping one rides it to its end, and both tiles of that beat must be unlit.
  Guards never stand on a door, a shutter, a conveyor, the gold, the entrance or the exit.
- **Being spotted**: back to the entrance, the gold back on its pedestal, shutters and security lights reset, the floor no
  longer unseen, a 0.4 s pause. Guards, doors, earlier floors and the clock carry on.
- **The order in a beat**: walk (then conveyor), take the gold, escape, sight, then the buzzer. So an escape on the last
  beat, or on the beat a light reaches the exit, is an escape; gold taken on a lit pedestal is spotted at once.
- **What a floor must prove** before it is kept: the entrance is never seen in any state of the security; an unseen way
  through exists from beat 0 (`nsHeistPath`); walking straight in and out is seen; from every beat at which the pedestal is
  unlit, taking the gold leaves an unseen way out (`nsPickupsSafe`); and at Normal and up the floor still clears unseen with
  the opening shutter walled off (a second way out).
- **The deal**: 220 proved seeds a level (`src/lib/duel/nightshiftDealV2.server.ts`, built by
  `scripts/nightshift-heist-deal.ts`), each at exactly 200 through the server's grade, unseen, both by the oracle and by the
  same walk with a person's hands (a tap only where the way needs one, never more than two a second over the run). Seeds
  whose floors take more than 40 draws are left out, so a phone builds a run in a fraction of a second.

| Part | Max | How it pays |
| --- | ---: | --- |
| Gold and escapes (core) | 90 | 10 a gold bar and 20 an escape: a straight line over 9 steps |
| Speed | 60 | all three escapes only: full at the target, 0 at the buzzer |
| Unseen | 50 | 15 a floor escaped without being spotted, 5 more for a perfect heist |

Each floor of the run, in order:

| Level | Guards | Sentries | Cameras | Security lights | Closing shutters | Doors | Conveyors | Camera / light reach |
|---|---|---|---|---|---|---|---|---|
| Easy | 1, 1, 1 | 0, 1, 1 | 0, 0, 1 | 0, 1, 1 | 0, 0, 1 | none | none | 5 / 4 |
| Normal | 1, 1, 2 | 1, 1, 1 | 0, 1, 1 | 1, 1, 1 | 0, 1, 1 | 1, 1, 1 | 1, 1, 1 | 6 / 5 |
| Hard | 1, 2, 3 | 1, 1, 1 | 1, 1, 1 | 1, 1, 2 | 1, 1, 1 | 1, 1, 2 | 1, 1, 1 | 6 / 5 |
| Expert | 2, 2, 3 | 1, 2, 2 | 1, 1, 1 | 1, 2, 2 | 1, 1, 1 | 1, 2, 2 | 1, 1, 1 | 7 / 6 |

Every floor has one opening shutter, the shortcut.

Bots on 30 dealt seeds a level (`bun scripts/nightshift-bands.ts --rev=2 --seeds=30 --level=<l>`; "cleared" is all three
floors escaped, "seen" the times spotted in a run):

| Level | Player | Min | P25 | Median | P75 | Max | Cleared | Unseen floors | Seen |
|---|---|---|---|---|---|---|---|---|---|
| Easy | rush | 1 | 1 | 30 | 60 | 147 | 7 % | 0.0 | 77.6 |
| Easy | weak | 1 | 60 | 150 | 165 | 200 | 67 % | 0.9 | 16.8 |
| Easy | average | 1 | 165 | 180 | 200 | 200 | 83 % | 2.0 | 4.5 |
| Easy | good | 10 | 180 | 200 | 200 | 200 | 93 % | 2.4 | 1.6 |
| Easy | great | 180 | 200 | 200 | 200 | 200 | 100 % | 2.8 | 0.2 |
| Easy | perfect | 200 | 200 | 200 | 200 | 200 | 100 % | 3.0 | 0.0 |
| Normal | rush | 1 | 1 | 1 | 30 | 60 | 0 % | 0.0 | 84.0 |
| Normal | weak | 1 | 60 | 148 | 165 | 200 | 73 % | 0.7 | 16.8 |
| Normal | average | 1 | 161 | 180 | 200 | 200 | 90 % | 1.9 | 3.7 |
| Normal | good | 1 | 180 | 180 | 200 | 200 | 93 % | 2.2 | 1.7 |
| Normal | great | 180 | 180 | 200 | 200 | 200 | 100 % | 2.7 | 0.3 |
| Normal | perfect | 200 | 200 | 200 | 200 | 200 | 100 % | 3.0 | 0.0 |
| Hard | rush | 1 | 1 | 1 | 10 | 60 | 0 % | 0.0 | 85.0 |
| Hard | weak | 1 | 30 | 45 | 90 | 180 | 20 % | 0.6 | 38.5 |
| Hard | average | 1 | 75 | 165 | 180 | 200 | 60 % | 1.5 | 10.5 |
| Hard | good | 10 | 165 | 180 | 180 | 200 | 90 % | 1.7 | 3.0 |
| Hard | great | 165 | 180 | 200 | 200 | 200 | 100 % | 2.7 | 0.3 |
| Hard | perfect | 200 | 200 | 200 | 200 | 200 | 100 % | 3.0 | 0.0 |
| Expert | rush | 1 | 1 | 1 | 1 | 30 | 0 % | 0.0 | 84.3 |
| Expert | weak | 1 | 1 | 10 | 60 | 126 | 13 % | 0.1 | 43.1 |
| Expert | average | 1 | 30 | 45 | 85 | 200 | 20 % | 0.7 | 19.7 |
| Expert | good | 1 | 55 | 163 | 180 | 200 | 60 % | 1.5 | 6.3 |
| Expert | great | 55 | 180 | 200 | 200 | 200 | 90 % | 2.4 | 1.3 |
| Expert | perfect | 200 | 200 | 200 | 200 | 200 | 100 % | 3.0 | 0.0 |

Rushing never pays past Easy; an untouched run is 0 everywhere, and no bot run was flagged.

## Files (all new)

`src/lib/arcade/nightshift.ts` (sim, floors, sight, oracle search, scoring), `nightshift.renderer.ts` (art),
`src/lib/duel/nightshift.ts` (plumbing), `nightshiftDeal.server.ts` (the proved deal), `src/puzzles/nightshift.tsx`
(stage, reveal, intro still, `nightshiftPuzzleParts`), `scripts/nightshift-lib.ts`, `nightshift-oracle.ts`,
`nightshift-deal.ts`, `nightshift-bots.ts`, `nightshift-bands.ts`, `nightshift-check.ts`,
`scripts/arcade-standard/nightshift.ts` (the standard's entry; held in `joulz/` until registered),
`scripts/shots/nightshift-shots.ts` + `nightshift-shots-page.tsx`, and the shared helpers copied byte for byte from the
other first-half PRs (`scripts/new-games-dom.ts`, `scripts/shots/new-games-page.ts`).

Pictures (second half): `screenshots/new-games-dec-2026/nightshift-sheet-mockup-vs-build-<size>.webp` (the signed
gallery beside the build, Normal: start, sneak, spotted, battery, floor 3, the win and buzzer finishes and RUN BANKED, the
reveals) and `nightshift-sheet-levels-<size>.webp` (each level's start, mid-floor, both cards and reveal), at 375×667
and 390×844, from `bun scripts/shots/nightshift-compare.ts` (the first half's flat pictures are replaced).

## The second half (shared files)

- `src/lib/duel/types.ts`: `"nightshift"` in `PuzzleType`, `NightshiftPuzzleData` in the puzzle union.
- `src/lib/duel/registry.ts` (definition from `nightshiftPuzzleParts`, category arcade), then `bun scripts/game-catalogue.ts`.
- `gameNames.ts`: "Night Shift"; `arcadeGroups.ts`: Action.
- `generate.server.ts` / `arcade.server.ts` (deal `generateNightshift(roomSeed, level)`), `grade.ts` (replay
  `replayNightshiftRun`, stored parts), round summaries, `revealHeading.ts`.
- `scripts/arcade-standard/joulz/nightshift.ts` moves up to `scripts/arcade-standard/` (imports lose one `../`) and
  `STANDARD_ROSTER` gets its line; `LIVE_BANDS` marks it `born: true` with its `std` spec.
- `GAME_LEVELS` from `NS_LEVELS`; `desktopModes.ts` (`tall`), `desktopKeys.ts` (arrows / WASD).
- `practiceStamps.data.ts`, `roundMax.ts`, instructions / intro score text (the help's list from the spec).
- `arcadeFxGames.renderer.ts` (`ACTIVE_ARCADE_GAMES`, a world and a miss moment), arena fill and scene, `gameSounds.ts`
  observers and the sound manifest slots (`nightshift.*`), haptics `CALL_SITES`.
- Moods, game identity, motif, moment name, tile scene, poster, `revealPalette.data.ts`, intro still / demo rules.
- The arcade browser checks (arcade-play, arcade-fill, bottom-clearance, arcade-room-practice, room-identity),
  arcade-self-replay entries, count checks (category-pool, game-catalogue, practice-switch, room-settings legacy digest),
  CLAUDE.md counts.
- `.github/ci/shards.ts` only if nightshift-check grows slow (about 5 s today).
- **Joe's esports rule (every screen optimal, no dead space):** the map fills the screen at 375×667 and 390×844, with
  richer art: light cones, shadows and the guard's torch.

## The second half (18 Dec 2026, done)

Registered as an active Action game (rooms, practice, the Daily pool) on `shiftRev 1`, unchanged: no rule, deal or
score changed, so every first-half proof stands. `nightshift-check` (all four levels: every proved deal through the
server replay to 200, unseen, not flagged; `CHECKS_FULL=1` every one of the 200 deal seeds a level) is the game's proof.

- **The look is the signed gallery's last round** (`docs/mockups/nightshift-gallery/`, PR 723): six tiles across, the
  thief and guards about twice the first half's size, and the floor scrolls under a follow camera (it eases to a spotted
  tile and holds, then back; on a win it rests on the exit; at the buzzer it pans to the battery or the exit). Any tile in
  view can be tapped (no drag to look ahead: the gallery's open question, decided for the follow camera alone). Floor art
  per floor (concrete, a green office, a carpeted top floor), moonlight, the darkness with the beams cut out, the hatched
  beam edges, guards with torches, the thief, the battery and the exit sign, edge chevrons to the battery and exit, the
  canvas HUD pills (floor, battery, unseen pips or seen count).
- **Finishes in the world** (display only): seen, the ghost at the spotted tile, the lines back to the guard, "!" and
  "Spotted"; the win, the lights coming on, "?" over each guard, the thief slipping out, "Unseen ×3" or "All clear" and
  the RUN BANKED card ("CLEAN SWEEP"); the buzzer, the dawn coming up and the battery blinking, "DAWN BREAKS" banked (the gallery's "Time's up" is a headline game-identity-check bans).
  The stage holds the submit until the card has been read (`nightshiftEndHoldMs`: 5.2 s on a win; 2.7 s at the buzzer,
  the card up from 1.2 s, as the round's clock runs only 3 s past the run), and a loss claims the round's finish so the
  shared "At the buzzer" card steps aside. Being seen also fires the shared miss moment (the red edge pulse).
- **The lit-tile rule on the new art**: the beams carry a warm wash (`0.13 × torch`) so every lit tile reads warm at the
  far end of a beam; nightshift-check section 6 samples tile centres on the scrolled camera at 390×784 and 375×607 over
  40 frames of the oracle's run (the classifier and the `mismatched === 0` assertion unchanged).
- **Levels** (plain data, unchanged): `GAME_LEVELS.nightshift` from `NS_LEVELS`; round clocks 123 / 108 / 103 / 93 s.
- **Sounds**: library cues until Joe's files (`nightshift.step`, `.battery`, `.unlock`, `.spotted`, `.floor`, `.clear`,
  `.buzzer`; `nightshift.signature` and `nightshift.finish` have no file; the music borrows Ricochet's bed,
  `music_nightshift`). All of them want recordings.
- Tile and poster: the stage's own art at the first normal deal's oracle tick 396, cropped round the thief by a guard.
