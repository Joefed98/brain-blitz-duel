# Meteor (`snake`): the arcade scoring standard

## snakeRev 19 (31 Dec 2026): the rush

Joe, 30 Dec 2026: the loop version felt low stakes and simple. This is the original game (snakeRev 9 to 17) made sharper, at
every level: one star at a time and the fastest way to it, speed lanes, wormholes, gold stars that soon vanish. Loops score
nothing. Rooms deal **`snakeRev 19`** (`SNAKE_REV_RUSH`), a sim of its own beside `snake.ts`: `src/lib/arcade/meteorRush.ts`.
Every number is in `src/lib/arcade/meteorRushTuning.ts`; changing one needs a new stamp and a new deal. The look is
`src/lib/arcade/meteorRush.renderer.ts`.

| Part | Max | How |
|---|---|---|
| Stars | 150 | a star is worth 400 as it appears, one less every tick, 100 at the least; a straight line to the level's full |
| Gold stars | 50 | worth 800 as one appears, falling to 80 as it goes; a straight line to 3,000 |

No streaks, and nothing for lanes, wormholes, skims, loops or surviving: they save time, and time is what a star pays for. The
run ends at 200, at a crash with no save left, or at 60 s. An untouched run is 0; a played one with no star is 1.

### The rules as built

- **The board** is 19 by 34 with all four edges joined, at every level.
- **The skim:** the head comes to a square with a rock, or its own tail 8 or more squares old, on the very next square to its
  side. The next 7 squares take half the time, and another skim starts them again. Coming out of a wormhole is never a skim.
- **Speed lanes** are three whole rows or columns, one or two of each. Along one, a square takes half the time. A lane and a
  burst do not add up. No square is ever quicker than 3 ticks.
- **Wormholes** keep the direction and hold the comet 10 ticks, so the eye can find the way out.
- **The tail** starts at 8 squares. Its own body ahead is a crash; the square the tail's end is just leaving is free, unless the
  tail is still growing. A gold star adds nothing to it.
- **Turns:** two are kept for the squares ahead, so a quick U turn is two swipes. A third changes the last.
- **A saved crash** holds the comet 1 s, halves the tail (never under 6) and gives 5 squares clear of it. The score is kept.
- **Gold stars:** eight a run, the first about 5 s in and then about every 6.5 s, on the room's clock.
- **Rocks** come in groups of 1 to 4 squares and never touch another group, so no square is ever a dead end. Later groups fall
  with a red ring first. Only the head can be hit.
- **The deal:** the start, its heading, the lanes, wormholes, rocks, stars and gold stars are all drawn from the seed. One board
  shares 2 to 4 % of its rock squares with another, on average.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Saves | 2 | 1 | 1 | 1 |
| Ticks a square, start to quickest | 10 to 7 | 8 to 5 | 8 to 5 | 7 to 4 |
| Tail a star | 2 | 3 | 4 | 4 |
| Rock groups at the start, at most | 5, 9 | 7, 14 | 10, 17 | 10, 20 |
| A rock's warning | 3 s | 2.5 s | 2 s | 1.7 s |
| Wormhole pairs | 2 | 3 | 3 | 3 |
| A gold star stays | 4.5 s | 3.8 s | 3.3 s | 2.8 s |
| Star worth for 150 | 9,500 | 12,000 | 11,000 | 9,500 |

### The 200 proof

`bun scripts/meteor-rush-deal.ts` keeps a seed only when a planner held to 0.25 s to react and 0.15 s between presses scores
exactly 200 through the server's grade, and only when a comet nobody steers has at least 2 s before it hits anything, so no run
opens on a rock in the face. meteor-rush-deal-check replays every stored run.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Seeds dealt, left out | 240, 353 | 240, 138 | 240, 261 | 240, 412 |
| 200 reached, earliest | 50.6 s | 48.2 s | 45.8 s | 38.5 s |
| half by | 58.8 s | 58.1 s | 54.5 s | 49.7 s |

### Three players

Bots, not people (`scripts/meteor-rush-bot.ts`, `bun scripts/meteor-rush-players.ts`), 40 dealt boards a level, the same boards
for each, scored by the server. The **beginner** sees late, slips and uses no lane, wormhole or skim on purpose. The **steady**
player uses lanes and wormholes. The **strong** one also skims on purpose.

| Mean (lowest to best) | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Beginner | 78 (52 to 97) | 47 (1 to 93) | 36 (3 to 80) | 41 (6 to 93) |
| Steady | 116 (84 to 140) | 109 (55 to 150) | 88 (30 to 159) | 84 (15 to 179) |
| Strong | 179 (144 to 196) | 167 (102 to 187) | 142 (76 to 194) | 151 (60 to 200) |

Skimming on purpose is worth 13 to 19 points to the strong player (30 to 40 boards a level, before the deal was chosen).

- **The drum** (off: `METEOR_DRUM_ENABLED`, `src/config/meteorDrumConfig.ts`): the same run drawn as a tube,
  `src/lib/arcade/meteorDrum.renderer.ts`. The rows go round it, the columns along it. No stamp, no rule, no deal of its own:
  the stage turns each swipe a quarter (`drumTurn`) before it is queued, so the log is the flat board's. The test address has it
  on, with a Flat / Drum switch on Meteor's intro. The finishes, replays and a turned computer board stay flat. Check:
  `meteor-drum-check`.
- **The deal:** `src/lib/duel/snakeDealV19.server.ts`. Older checks pin `snakePreRush`, which deals snakeRev 18 as before.
- **Older stamps:** snakeRev 1 to 18 and unstamped rounds replay and score as before (meteor-rush-check: 332 runs recorded
  before any change).
- **Intro film:** recorded on snakeRev 19, 1 Jan 2027 (`scripts/staged-demos/games/snake.ts`, `scripts/fixtures/staged-demos/snake.json`): one
  flight, 17.8 s, six clips. Players see it once it is saved after a deploy (`docs/build-dec-2026/intro-guide/SAVE.md`);
  the still stands in until then. The tile and poster are the same board's proof run at tick 2407.

## snakeRev 18 (22 Dec 2026): the bright tail and its loops

The rules agreed in `docs/gameplay/games/snake.md`, at every level. Rooms dealt **`snakeRev 18`** until 31 Dec 2026 (`SNAKE_REV_LOOPS`), a sim
of its own beside `snake.ts`: `src/lib/arcade/snakeLoops.ts`. Every trial number is a `LOOP_…` constant or a field of
`SNAKE_LOOP_LEVELS` in `src/lib/arcade/snakeLoopsTuning.ts`. Gameplay only: the look comes later.

| Part | Max | How |
|---|---|---|
| Stars | 140 | 4 each, full at 35 (`LOOP_STARS_FULL`) |
| Gold stars | 40 | 5 each, full at 8 (`LOOP_GOLDS_FULL`) |
| Enclosed stars | 20 | 1 more for each star of either kind inside a loop |

Nothing is paid for lanes, streaks, wormholes, edges, empty loops or surviving, and nothing fades. There is no Overcharge.
The run ends at 200, at a crash with no recovery left, or at 60 s. An untouched run is 0; a played one with no star is 1.

### The rules as built

- **Order of a move:** the queued turn, the square ahead (edge, then wormhole), rock, tail, star or loop, then the tail
  moves up. A crossing is judged on the tail as it is drawn before the move, so the very last square counts as tail even
  though it is about to leave. Where a bright and an older square share a place, the older one wins: a crash.
- **A loop** is the trail from the crossed square to the head. Its squares are the only walls; everything a walk from
  outside the board cannot reach is inside. The crossed square stays the head's, and the older tail keeps its place.
- **Growth** is 2 squares a star, paid out one a move. A capture takes the loop off first, then adds the growth, so
  a loop that uses nearly the whole tail leaves a head that grows again.
- **An empty crossing** is safe and gives **3 moves** clear of the tail (`LOOP_EMPTY_SAFE_STEPS`). Every ring and coil of a
  30-square bright tail was tried (81,858 shapes, then 1.65 million random ones): the worst needs 3 moves, so 2 would be
  too few. Captures, edges and wormholes give none.
- **A recovery** holds the comet for 1 s, halves the tail (never under 6), keeps the score, then gives 6 moves clear of the
  tail. Rocks still hit in those moves; none can land on the held head.
- **Wormholes** keep the direction. The way out is a new start for the bright tail, and what stands there still hits.
- **Stars:** five singles and one group of 3 to 6 round a gold star. The next group comes when all of the last is gone.
- **Rocks** are one square, never on a star, a wormhole's three-square approach or the ring round a group.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Recoveries | 2 | 1 | 1 | 0 |
| Ticks a square, start to quickest | 10 to 8 | 9 to 7 | 8 to 6 | 7 to 5 |
| Wormhole pairs | 0 | 1, always the same two squares | 2 | 3 |
| Rocks at the start, at most | 0, 4 | 0, 8 | 6, 14 | 10, 20 |
| Rocks in the shower | 0 | 3 | 4 | 5 |
| A rock's warning | 3 s | 2.5 s | 2 s | 1.5 s |
| Room kept round a group | 3 squares | 3 | 2 | 2 |

All levels start 12 squares long and quicken by a tick every 8 standard stars.

### The 200 proof

`bun scripts/meteor-loops-deal.ts` keeps a seed only when a planner held to 0.25 s to react (the first press too) and
0.15 s between presses scores exactly 200 through the server's grade. meteor-loops-deal-check replays every stored run.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Seeds dealt, left out | 120, 0 | 120, 0 | 120, 0 | 120, 0 |
| 200 reached, earliest | 29.9 s | 27.4 s | 24.4 s | 18.6 s |
| half by | 40.5 s | 34.4 s | 30.7 s | 25.5 s |
| latest | 59.7 s | 46.8 s | 41.8 s | 36.1 s |
| Captures a run | 4 to 10 | 4 to 9 | 4 to 10 | 4 to 10 |

The bright tail at a capture is 7 to 30 squares long, 16 in the middle, so there is time to grow a new one between loops.

### Loops against other ways to play

Bots, not people: an average and a strong player (`meteor-loops-bot.ts`), 100 runs a cell, mean score and how many of the
100 reached 200.

| | Loops round groups | Straight to stars, no loops | Many small loops | Plus empty crossings | Plus many edges |
|---|---|---|---|---|---|
| Easy, average | 194 (57) | 175 (0) | 176 (6) | 188 (25) | 190 (31) |
| Easy, strong | 200 (96) | 178 (0) | 197 (17) | 198 (83) | 199 (90) |
| Normal, average | 195 (74) | 168 (0) | 186 (14) | 192 (38) | 191 (53) |
| Normal, strong | 200 (99) | 179 (0) | 197 (23) | 199 (96) | 199 (96) |
| Hard, average | 189 (64) | 162 (0) | 176 (9) | 186 (46) | 189 (60) |
| Hard, strong | 199 (97) | 179 (0) | 197 (29) | 200 (98) | 200 (97) |
| Expert, average | 139 (25) | 105 (0) | 136 (2) | 141 (23) | 134 (18) |
| Expert, strong | 183 (68) | 133 (0) | 171 (22) | 179 (64) | 180 (59) |

- Going straight to the stars never reaches 200: without a loop the most is 180, and the tail grows to 60 to 120 squares.
- Many small loops reach 200 far less often than loops round groups at every level; at Expert the average player's mean scores are level (139 and 136).
- Empty crossings and edges earn nothing. A player who adds them to group loops ends on
  about the same score and gets to 200 one to seven seconds later.

**Bright tail of 24, 30 and 36** (24 runs a cell, three players): 24 is too short for the loop the weaker players want
about one to two and a half times a run; 30 and 36 are almost never too short and play nearly the same. Tail crashes stay at 0 to 0.5
a run for all three. The scores differ little (24 is slightly ahead, as the bots then fly tighter loops). 30 is kept.

- **The deal:** `src/lib/duel/snakeDealV18.server.ts`. Older checks pin `snakePreLoops`, which deals snakeRev 17 as before.
- **Older stamps:** snakeRev 2 to 17 and unstamped rounds replay and score as before (meteor-loops-check, 232 runs recorded
  on main 73e2e2bc before any change).

## snakeRev 17 (Overcharge, stage 12 O1, 3 Dec 2026)

Rooms, practice, rated play and the Daily dealt **`snakeRev 17`** until 22 Dec 2026 (`SNAKE_REV_OVERCHARGE`), Joe's rule for Overcharge (a new stamp per
game, older rounds replay exactly, no score-band tuning). It is snakeRev 16's game exactly at every level (the same proved deals, rocks, wormholes and full lines),
on exactly the seed snakeRev 16 dealt, with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the room seed's own Overcharge stream (`ocWindow` in
  `src/lib/arcade/overcharge.ts`), inside 25 %–65 % of the run; the same for every player and every level of the seed,
  never from how a run is going.
- **Scoring:** every core star eaten inside the window counts twice towards the core (a gold star, already worth 2, adds 2 more; `ocExtra`; the core's straight line takes the stars + those, still capped at 120, and the total at 200). Gold stars, combos, lane rides and warp stars are snakeRev 16's. The reveal's line reads "24 stars (5 in Overcharge)".
- **Built** by the shared wrapper `withOvercharge(game, units)` (overcharge.ts): the game before it, plus the window on the
  state and the units won inside it counted once more.
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`. The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, folded into the checkpoint checksum last, so every older stamp's checksums are
  unchanged. The pin `snakePreOvercharge` deals snakeRev 16 as before.
- **Intro demo:** a demo recorded on snakeRev 15, 16 or 17 plays (the live one replays on its own stamp with no window); re-recording comes in the final pass.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o1-check proves it.

## snakeRev 16 (D5's ladder, 23 Nov 2026): Normal's lines lowered, the levels' rocks on the field

New stamp **snakeRev 16** (`SNAKE_REV_LADDER`), dealt at Normal and every level; snakeRev 15 rounds (every level) and
every older stamp replay and score exactly as before (`scripts/fixtures/snake-ladder-legacy.json.gz`, recorded on
polish/d5 428cd79a before any change; snake-ladder-check section 1). Checks written for snakeRev 15 pin
`snakePreLadder` (`DEAL_PINS`). States add `ladder: 1`, folded into the checkpoint checksum last.

**Normal** (Joe's rule for the Normal scoring stamps, 23 Nov 2026: each feature part full at about what the realistic
elite takes on three runs in four): snakeRev 15's play exactly, scored on lower lines (`SNAKE_V16_LINES`):

| Part | Max | snakeRev 15 | snakeRev 16 |
| --- | --- | --- | --- |
| Stars (a gold star counts 2) | 120 | full at 36 | full at 36 (unchanged) |
| Gold stars | 40 | full at all 7 eaten on their first tick | full at 60 % of their whole worth (each about 9.5 eaten at once) |
| Combos | 20 | 1 a combo star (full at 20) | 2 a combo star (full at 10) |
| Lane rides | 10 | 1 a ride (full at 10) | 2 a ride (full at 5) |
| Warp stars | 10 | 2 each (full at 5) | unchanged |

The realistic elite's three-in-four figures on Normal (96 deals, the ladder's elite under the human limits): gold stars
58 % of their worth, 10 combo stars, 5 lane rides, 20 warp points (warps already full). Normal is dealt, like every level,
only from seeds a person held to the limits takes to 200 (below).

### Levels (D5, 23 Nov 2026)

The lever is **rocks on the field** (retroLevels.ts `SNAKE_LEVELS_V16`, mirrored by the level registry): on Normal rocks
only fall once the comet has grown, so no level could be told from Normal at the start; now Easy has none and Hard and
Expert start with rocks already down. Every level keeps snakeRev 15's stars, gold stars, lanes and wormholes (the seed's).

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Rocks at the start | none (no meteor shower either) | none | 8 | 16 |
| Then | none | earned as the comet grows (from length 9, one every 4 stars, 11 at most), the shower at 20 stars | one every 3 s from 10 s, whatever the comet's length, 20 at most; the shower | one every 2 s from 5 s, 32 at most; the shower |
| Edges | wrap | wrap | walls | walls |
| Lives | 3 | 2 | 2 | 1 |
| Pace (ticks a square) | 9 → 5 | 9 → 4 | 9 → 4 | 7 → 3 |
| Stars full at | 20 | 36 | 36 | 36 |
| Gold stars full at | 40 % of their worth | 60 % | 61 % | 67 % |
| Combos full at (combo stars) | 8 | 10 | 12 | 15 |
| Lane rides full at | 4 | 5 | 5 | 7 |
| Warp stars full at (points) | 8 | 10 | 10 | 10 |
| Seeds dealt (proved of tried) | 100 of 107 | 100 of 158 | 100 of 273 | 100 of 212 |

The rocks already down are single squares drawn from a stream of their own after everything snakeRev 15 draws: off the
border, never on a star, a gold star or a lane, never touching a wormhole mouth, the shower's squares or another rock,
and clear of the comet's way out (its column and the next ones from 8 squares above its head to 3 below its tail), so no
square is ever shut in. Hard's timed rocks are snakeRev 15's own rock squares (with their sizes) on an exact 3 s clock;
Expert's are those squares then single ones drawn the same way, every 2 s. A timed rock still shows its shadow 2 s ahead.
Expert keeps the spec's quickest pace (3 ticks a square): the planner held to 0.15 s between swipes proves 200 on 100 of
212 seeds, so the spec's fallback of 4 was not needed. Each level carries its own scoring lines (decision 12), set so the
realistic elite's share of runs at 200 steps down each level.

**The ladder** (`scripts/fixtures/d5-ladder-snake.json.gz`: 96 deals a level, the
ladder's average and realistic elite under the human limits, graded by the server; `bun scripts/d5-ladder-record.ts snake
--deals=96`):

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Average player, mean | 158.8 | 105.6 | 84.1 | 35.4 |
| Realistic elite, mean | 199.1 | 194.8 | 192.5 | 181.8 |
| Elite runs at 200 | 83 % | 48 % | 36 % | 28 % |

On snakeRev 15 (today's deal, 96 deals) the averages were 110.3 / 87.9 / 62.3 / 52.6 and the elite 173.6 / 172.3 /
159.9 / 163.1, with no run at 200 at any level (Expert's elite above Hard's). The spec's targets were average 150–180 / 55–75 / 25–45 and
elite 195+ / 150–175 / 120–150 (Hard's average and both elites sit above them: the elite reaches 200 on more than a fifth
of Expert runs, which Joe's ladder test asks for, so Hard and Expert stay above the guides).

**Proof**: every dealt seed at every level has a stored witness at exactly 200 through the server's replay, played by the
comet planner held to the human limits (below); snake-ladder-check replays a tenth (all with `CHECKS_FULL=1`) and checks
every witness's swipes are at least 0.15 s apart.

Checks and tools: `scripts/snake-ladder-check.ts` (~35 s; `--full`), `bun scripts/snake-level-deal.ts [--check]`,
`bun scripts/snake-oracle.ts` (a report), `bun scripts/d5-ladder.ts snake` (the table), the lever picture
`src/lib/levels/pictures/retro-action/snake.tsx`.

### The proof: a comet planner held to the human limits

`scripts/snake-oracle.ts`: the skill-band bot's flawless player (it routes to each star and each gold star it can reach in
time, rides the speed lanes on purpose, takes the wormholes, steers round rocks and shadows) made a person exactly at
Joe's limits: it acts on a new star, a gold star, a rock's shadow or its own head off the route one reaction later
(0.25 s, 15 ticks, never sooner; HUMAN_LIMITS on the flawless profile), and two swipes are always at least 0.15 s apart
(9 ticks, `snakeBotOptions.minGap`), so at speed a U-turn needs three squares between its turns. It never reads the star
queue ahead or the rock schedule. A seed is dealt at a level only when one of eight draws of its think times scores
exactly 200 through the server's replay (`scripts/snake-level-deal.ts`, `src/lib/duel/snakeLevelDeals.server.ts`, the
witnesses in `scripts/fixtures/snake-level-deal-witness.json.gz`; `--check` replays every witness and rebuilds the deal
file byte for byte).

Bot changes (`scripts/arcade-skill-bands/bots/snake.ts`): `snakeBotOptions.minGap` (0 by default: every existing use
unchanged) and, with the Oct 2026 fixes on a snakeRev 16 state only, the level's own pace (`snakeStepTicksOf`) where the
bot read Normal's; a Normal state has no level, so its pace is the same either way.

## snakeRev 15 (the Retro overhaul, stage 3, 16 Nov 2026): the first crash forgiven

snakeRev 14's world, rocks, wrap, parts and scoring exactly, with one grace at Normal (`SNAKE_V15_GRACE`): a crash that
would end the run instead leaves the comet where it was before the step (a rock landing on the head leaves the rock and
the comet under it) and holds it still for `SNAKE_V15_STUN_TICKS` (90; a turn chosen then is kept), with "SAVED!" over
the board and `snake.saved`. The second crash ends the run as before. Levels (retroLevels.ts): Easy 3 lives, Hard 2 with
walls, Expert 1 with walls; each sets its pace and the stars the core is full at. States add `grace`, `graceUsed`,
`stunTo`, folded into the checkpoint checksum last. Rooms deal it (preRetro: snakeRev 12).

29 Oct 2026. Rooms and practice dealt **snakeRev 11** (was 10) until 1 Nov 2026, when snakeRev 12 replaced it (gold stars count 2 towards the core, full at 28; see "snakeRev 12" below). snakeRev 11 plays exactly as snakeRev 10: the same
19 × 34 field, stars, rocks (2 × 2 ones too), meteor shower, lanes, three wormhole pairs and gold-star schedule, all
drawn the same way from the room seed. Only the scoring is new. Every older stamp (unstamped, 1–10) replays and scores
exactly as before.

Code: `src/lib/arcade/snake.ts` ("The arcade scoring standard (snakeRev 11)"), `snakeStdParts` / `snakeStdScore`.
Check: `scripts/snake-standard-check.ts` (~15–25 s). Standard module: `scripts/arcade-standard/snake.ts`.


## snakeRev 14: rocks in three sizes (the Retro overhaul, 15 Nov 2026)

Joe (15 Nov 2026): "varied Meteor rock sizes, with their stamps". New stamp **snakeRev 14** (`SNAKE_REV_SIZES`):
snakeRev 13's world, wrapping edges, parts and scoring, with the rocks in three sizes. After everything snakeRev 13 draws
from the room seed, `SNAKE_V14_MID_ROCKS` (4) of the single-square rock slots (from the second on, never a 2 × 2 one)
grow into a **2 × 1** or **1 × 2** rock, trying the four placements from a seeded start: none on a star, gold star,
mouth or the border, none touching the shower squares or another rock (snakeRev 10's rule for its 2 × 2 rocks). Every
one of 300 seeds tried gets all four. So a run holds small (1 × 1), middle (2 × 1, 1 × 2) and large (2 × 2) rocks, the
same for every player; each lands only for a meteor that has earned a rock, counts as one rock, shows its shadow on every
square it will cover, and the head may not enter (or be under) any of them. States add `midRocks` and `midRocksV`
(anchors), folded into the checkpoint checksum last; `snakeRockSpan` and `snakeRockShape` read them (the bot sees rocks
only through those). Rooms deal it; only an intro demo recorded on snakeRev 14 plays.

Medians (p10–p90) on 20 room seeds, `bun scripts/arcade-skill-bands.ts snake --rev=now --seeds=20 --levels=all`:
weak 60 (42–85), average 84 (59–104), good 126 (73–146), great 152 (109–167), near-perfect 174 (153–177), elite 176
(169–184), flawless 180 (174–188); snakeRev 13's were measured on the same tool in stage 1 (docs/design/retro-overhaul.md).

## Parts

| Part | Max | Rule |
| --- | --- | --- |
| Core: stars eaten | 120 | Straight line: 120 × stars ÷ 27, rounded down, full at 27 stars (nothing more after). Each star adds 4 or 5. |
| Gold stars | 40 | The run deals 7 gold stars on every seed (the gold schedule from snakeRev 9: from 8 s, about every 7 s, each on the board 5 s). Each is worth up to 40 ÷ 7 ≈ 5.7, falling in a straight line from its full worth on the first tick it can be eaten to 0 as it fades. Kept exactly as the sum of ticks left on eating (`goldLeft`); the part is 40 × ticks left ÷ (7 × 300), rounded down once on the total. |
| Combos | 20 | A star eaten within 3 s of the last raises the combo; from the third star in a row each star scores 1. |
| Lane rides | 10 | 1 point for each ride along a speed lane that reaches 10 squares in a row (counted once, on its 10th square; a longer ride is still 1). |
| Warp stars | 10 | +2 for a star eaten within 2 s of a wormhole trip. |
| **Total** | **200** | |

- A crash (wall, tail or rock with the head) ends the run, as before. There are no other mistakes.
- Any played run (at least one swipe) scores at least 1. A run with no input scores 0.
- Speed: none (the run is a fixed 60 s).
- Gameplay changes (scoring rules only, the sim's movement is unchanged): the combo window is 3 s (was 1.25 s) and the
  warp-star window 2 s (was 1 s). The old 1–3 combo points per star, the 1–5 gold worth, and the "every 4 lane squares
  from the 6th" rule are gone on snakeRev 11 (no rising scales); the old band curve (`SNAKE_V9_BAND_CURVE`) is not used.
- Everyone in a room plays the identical run: nothing new is drawn; the check proves snakeRev 11's start state is
  snakeRev 10's plus three counters (`std: 1`, `goldLeft: 0`, `laneRides: 0`), and that a bot's log plays the same on both
  stamps tick for tick. The three fields are folded into the checkpoint checksum after everything earlier stamps fold.
- The reveal: "N stars (120 at 27) → core", "Gold g/40 · combos c/20 · lanes l/10 · warps w/10 +bonus", "Total → score"
  (`bandLines` from `snakeBandParts`). Grading stores the parts as `extra.meteorParts` on snakeRev 11.
- HUD: the "COMBO ×n" readout stays up for the 3 s window; "BONUS +n" shows the four feature parts' sum.

## Core target

The first target was 22 stars, with the safeguard: if the great level reaches it easily, use the near-perfect median.
Measured with the skill-band bots on room seeds (`scripts/arcade-skill-bands.ts`, the same play on snakeRev 10 and 11):

| Level | Weak | Average | Good | Great | Near | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Stars, median (30 seeds, snakeRev 10 bots) | 9 | 13 | 18 | 22 | 27 | 34 | 35 |
| Stars, median (100 seeds, snakeRev 11 bots) | 9 | 13 | 17 | 22 | 27 | 28 | 29 |

The great level's median **is** 22, so the target is the near-perfect median: **27 stars** (`SNAKE_STD_CORE_STARS`).

## Medians before → after

`bun scripts/arcade-skill-bands.ts snake --rev=now --levels=all --seeds=30 --jobs=4` (room seeds 0–29, replayed
through the server):

| | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Before (snakeRev 10) | 50 | 73 | 115 | 139 | 175 | 186 | 191 |
| After (snakeRev 11) | 48 | 74 | 115 | 141 | 171 | 181 | 182 |
| After, fresh seeds (`--from=10000`) | 45 | 75 | 80 | 145 | 172 | 177 | 185 |

Per part, 100 room seeds (0–99), medians (the score column is the median score, not the parts' sum):

| Level | Score | Stars | Core | Golds eaten | Gold | Combo | Lane rides | Warp | Crashed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 51 | 9 | 40 | 1 | 1 | 0 | 2 | 6 | 76 % |
| Average | 74 | 13 | 57 | 2 | 5 | 2 | 3 | 8 | 74 % |
| Good | 112 | 17 | 75 | 4 | 13 | 6 | 4 | 10 | 65 % |
| Great | 144 | 22 | 97 | 5 | 18 | 10 | 5 | 10 | 42 % |
| Near-perfect | 172 | 27 | 120 | 6 | 24 | 15 | 6 | 10 | 26 % |
| Elite | 180 | 28 | 120 | 7 | 26 | 17 | 7 | 10 | 10 % |
| Flawless | 183 | 29 | 120 | 7 | 27 | 18 | 10 | 10 | 9 % |

## Bot changes (`scripts/arcade-skill-bands/bots/snake.ts`, snakeRev 11 only)

- Elite and flawless players take every gold star they can reach before it fades (a gold is worth about 5.7, a star on
  the core's line about 4.4 and nothing past 27), instead of weighing the detour against the old band curve's slope.
- The flawless player values lane squares at 0.4 of a square (others 0.6) when routing, so it takes long lane rides on
  purpose (it never mistimes a swipe). Tried for elite too: more crashes and no gain, so elite keeps 0.6.
- Every other level, and every earlier stamp, plays exactly as before (all gated on the state's `std`).

## Known limits and assumptions

- **Top bunching.** Near-perfect, elite and flawless all fill the core (27+ stars) and nearly fill combos and warp stars,
  so only gold stars (how soon each is reached) and lane rides separate them: 171 → 181 → 182 on room seeds, 172 → 177 →
  185 on fresh seeds. A core target of 30 (elite's median) was tried and leaves elite 177 / flawless 179, so the
  bunching is in the feature parts' caps (combo 20 and warp 10 fill early), not the core target.
- Warp stars fill early: good players already reach 10 (5 warp stars in a 60 s run).
- A perfect 200 needs every gold star eaten on its first tick, which no run can plan for, so the standard module builds
  the perfect run's final state (the core's 27 stars, every gold eaten with its whole life left, the other counters at
  their caps) and scores it with the sim's own scoring (`snakeStdGame.score`, `snakeStdParts`). The best bot runs reach
  about 190.
- The gold count is 7 on every seed (2,000 seeds checked; snake-standard-check proves 60); the part divides by the run's
  own `golds.length`, so a seed dealing fewer would still pay 40 in all.
- Earning a feature never takes core points away by rule (the parts are independent), but chasing a gold star or a lane
  ride costs time a player could spend on stars; past 27 stars that time is free.

## Files

- Sim and scoring: `src/lib/arcade/snake.ts`; dealt: `src/lib/duel/arcade.server.ts`; help: `src/lib/arcade/liveBands.ts`
  (`SNAKE_V11_BAND_CURVE`, the core's straight line), `src/lib/duel/instructions.ts`, `src/lib/duel/introScore.ts`;
  reveal and grading: `src/lib/duel/grade.ts` (`meteorParts`); HUD and sounds: `src/lib/arcade/snake.renderer.ts`,
  `src/puzzles/snake.tsx`; intro demo stopped until one is recorded on snakeRev 11: `src/lib/duel/introDemo.functions.ts`.
- Checks updated for the new dealt stamp: `expansion-e2-check`, `snake-rev10-check`, `arcade-tuning-e-check`,
  `arcade-tuning-f-check` (help text from the live curve), `scripts/scoring-targets-revs.ts` (`LIFT_REVS.snake = [11, 10]`:
  snakeRev 11 keeps snakeRev 10's play).
- Fixtures: `scripts/fixtures/snake-standard-legacy.json.gz` (99 runs on unstamped and snakeRev 1–10, recorded on
  unmodified main 73f6bb7), `scripts/fixtures/snake-standard-runs.json.gz` (24 snakeRev 11 runs), one snakeRev 11 run
  appended to `scripts/fixtures/replay-runs.json` (`bun scripts/replay-fixtures.ts --add=snake`), and the self-replay
  entry `snake/std` appended at the end of `scripts/arcade-self-replay-check.ts`.
- Practice stamps need regenerating (`bun scripts/practice-stamps.ts`): practice-bests-check fails until then.

## snakeRev 12: big stars count twice (1 Nov 2026)

Rooms and practice deal **snakeRev 12** (was 11). Joe found Meteor's scores low and asked for two changes to the core:

- **The bigger stars that appear now and then count as 2 stars towards the core.** These are the gold comet stars (the
  ones drawn on a gold diamond with a timer ring, 7 a run, each on the board for 5 s). They still pay their own gold-star
  part exactly as on snakeRev 11 (up to 40 ÷ 7 each), so eating one never costs core: it adds to it.
- **The core is full at 28 core stars** (snakeRev 11: 27 stars eaten; the first snakeRev 11 target was 22, which the
  great level's median reached, so snakeRev 11 shipped with the near-perfect median, 27). Joe first asked for 20; at 20
  great players filled the core on 88 % of runs, so on 2 Nov 2026, before snakeRev 12 shipped, he took the suggested 28
  (changed in place: no stamp ever dealt the 20).

Everything else is snakeRev 11 exactly: the same world, the same play (a gold star still doesn't make the meteor longer;
speed, rocks and the shower still follow the stars actually eaten), the same feature parts and caps.

| Part | Max | Rule |
| --- | --- | --- |
| Core: stars | 120 | Straight line: 120 × core stars ÷ 28, rounded down, full at 28. Core stars = stars eaten + 2 × gold stars eaten. |
| Gold stars | 40 | As snakeRev 11. |
| Combos | 20 | As snakeRev 11. |
| Lane rides | 10 | As snakeRev 11. |
| Warp stars | 10 | As snakeRev 11. |
| **Total** | **200** | Any played run at least 1, no input 0; no speed part (fixed 60 s run). |

- Code: `src/lib/arcade/snake.ts` ("Big stars count twice (snakeRev 12)"): `SNAKE_REV_12`, `SNAKE_V12_CORE_STARS`,
  `SNAKE_V12_GOLD_CORE`, `snakeCoreStars`, `snakeV12Core`, `SNAKE_V12_BAND_CURVE` (the help's line). States add `gold2: 1`,
  folded into the checkpoint checksum after snakeRev 11's fields, so every earlier checksum is unchanged.
- The reveal's first line: "13 stars + 2 gold ×2 (120 at 28) → 72" ("13 stars (120 at 28) → 55" with no gold star). The
  HUD's STARS count shows the core's stars on snakeRev 12 (the stars eaten on every earlier round).
- Help: "Each star eaten counts 1, each big gold star 2. More stars, higher score – up to 120. A good run (100 points)
  counts 24 stars. Stars are full at 28. Gold stars also add up to 40, …: 120 + 80 = 200." Intro: "Stars to 120 at 28
  (gold stars count 2); gold, combos, lanes, warps add 80. Up to 200."
- Bots unchanged: snakeRev 12 plays as snakeRev 11 for them (the elite and flawless players already take every gold star
  they can reach; snake-rev12-check proves the logs are the same on both stamps).
- The intro demo stays stopped until one is recorded on snakeRev 12.

### Measured (skill-band bots, replayed through the server)

`bun scripts/arcade-skill-bands.ts snake --rev=now --levels=all --seeds=60 [--from=10000]` before the change (snakeRev 11),
and `bun scripts/snake-rev12-bands.ts --seeds=60 [--from=10000] [--targets=…]` after (the same runs scored on both stamps;
they play identically).

| Median score | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| snakeRev 11, room seeds 0–59 | 48 | 74 | 113 | 143 | 172 | 179 | 182 |
| snakeRev 12 (full at 28), room seeds 0–59 | 54.5 | 89 | 151.5 | 165 | 174 | 179.5 | 182 |
| snakeRev 11, fresh seeds 10000–10059 | 45 | 76 | 99 | 142 | 162 | 178 | 185 |
| snakeRev 12 (full at 28), fresh seeds 10000–10059 | 52 | 96.5 | 130 | 165 | 173.5 | 179.5 | 185 |

Per part, room seeds 0–59, medians (Core full: the share of runs whose core is full at 28):

| Level | Stars | Golds | Core stars | Gold | Combo | Lane | Warp | Core full | Crashed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 8 | 0 | 10 | 0 | 0 | 2 | 5 | 0 % | 82 % |
| Average | 12.5 | 2 | 16.5 | 6 | 2 | 3 | 8 | 0 % | 75 % |
| Good | 17.5 | 4 | 27 | 12.5 | 6 | 5 | 10 | 48 % | 65 % |
| Great | 22 | 5 | 33.5 | 18 | 10 | 5 | 10 | 78 % | 38 % |
| Near-perfect | 26.5 | 6 | 39 | 23.5 | 15 | 6 | 10 | 87 % | 30 % |
| Elite | 29 | 7 | 42 | 26 | 17 | 7 | 10 | 98 % | 12 % |
| Flawless | 29 | 7 | 42.5 | 27 | 17 | 10 | 10 | 100 % | 12 % |

On fresh seeds 10000–10059 the core is full on 25 % of good runs, 72 % of great and 92 % of near-perfect.

The near-perfect level's median is **39 core stars** (26.5 stars eaten and 6 gold stars; 38 on fresh seeds). Joe's
first target, 20, was well under it; 28 is still under it, so the top levels mostly fill the core.

### Known limits

- **The core still fills often at the top.** At 28, good players fill it on 48 % of runs (25 % fresh), great on 78 %
  (72 %), near-perfect on 87 % (92 %). Above great, the feature parts decide (great 165 < near-perfect 174 < elite 179.5 <
  flawless 182); the gaps at the top are small (5–9 points), as on snakeRev 11.
- Joe's aims: good 140–150 (measured 151.5 on room seeds, 130 fresh), great about 170 (165). Great can't reach 170 by
  the core target alone: with the core full, a great run's features are worth about 43–45, so its ceiling is about 165.
  Lifting great towards 170 would need more weight on the features against the core (for example core 110 and gold 50).
- What-if medians before the choice (room seeds 0–59, the core full at T core stars, gold stars counting 2):

  | T | Weak | Average | Good | Great | Near | Elite | Flawless |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | 20 (Joe's first ask) | 72.5 | 118 | 155 | 165 | 174 | 179.5 | 182 |
  | 24 | 62.5 | 101.5 | 155 | 165 | 174 | 179.5 | 182 |
  | **28 (chosen, 2 Nov 2026)** | 54.5 | 89 | 151.5 | 165 | 174 | 179.5 | 182 |
  | 32 | 49.5 | 80.5 | 138 | 164.5 | 174 | 179.5 | 182 |
  | 39 (near-perfect median) | 42.5 | 69 | 120 | 149 | 174 | 179.5 | 182 |

### Checks and fixtures

- `scripts/snake-rev12-check.ts` (~15 s): wiring, help and intro texts, the standard module's 200, 56 legacy runs on
  unstamped and snakeRev 1–11 recorded on unmodified main ae1efbe (`scripts/fixtures/snake-rev12-legacy.json.gz`,
  `bun scripts/snake-rev12-legacy.ts <root>`) replaying to the same score, flag, state and checkpoints, the same world and
  play as snakeRev 11 tick for tick, the scripted rules and the reveal, and 18 stored snakeRev 12 runs
  (`scripts/fixtures/snake-rev12-runs.json.gz`, `--record`).
- Updated for the new dealt stamp: snake-standard-check, snake-rev10-check, expansion-e2-check, arcade-tuning-e-check (the
  help's good run, now "counts 24 stars"), arcade-tuning-f-check (label), arcade-standard-check's roster,
  `scripts/arcade-standard/snake.ts` (snakeRev 12), `scripts/scoring-targets-revs.ts` (`STD_REVS.snake = [12, 10]`).
- One snakeRev 12 run appended to `scripts/fixtures/replay-runs.json`; self-replay entry `snake/v12` appended at the end
  of `scripts/arcade-self-replay-check.ts`.
- Practice stamps need regenerating (`bun scripts/practice-stamps.ts`): practice-bests-check fails until then.
