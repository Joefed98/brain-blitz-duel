# Downhill (`downhill`, `downhillRev` 6), a Sports game

## Levels that really differ (downhillRev 6, 2 Jan 2027)

The ranked review (`docs/ranked-review-jan2/README.md`) found that the level changed nothing: the same skier scored almost the same from Easy to
Expert, and a beginner did better the harder it got. A harder mountain on downhillRev 5 was steeper, which made him faster, and shorter,
which took the harder course back again. downhillRev 6 is the same race, the same skis, hut, clock, parts and scoring on four mountains that ask
for more level by level. Only the numbers of `DOWNHILL_LEVELS_V6` (`src/lib/arcade/downhillRace.ts`) are new. Rooms deal it at every level; 1 to 5
replay and score as before (`downhill-steps-legacy-check`, `downhill-race-legacy-check`, `race-levels-legacy-check`; era pin `downhillPreLevels`).

| Level | Length | Drop | Gates | Wide gates, across and half width | Slalom, apart and half width | Gates round the trees | Best runs |
|---|--:|--:|--:|--:|--:|--:|--:|
| Easy | 1,544 m | 335 m | 37 | 6.2 m, 4.8 m | 17.8 m, 2.7 m | 3 and 5 | 66.5 to 70.9 s |
| Normal | 1,629 m | 365 m | 42 | 6.8 m, 4.1 m | 16.6 m, 2.5 m | 3 and 5 | 69.9 to 74.8 s |
| Hard | 1,694 m | 385 m | 49 | 7.0 m, 3.9 m | 16.0 m, 2.4 m | 6 and 5 | 73.0 to 77.8 s |
| Expert | 1,796 m | 425 m | 54 | 7.3 m, 3.8 m | 15.9 m, 2.4 m | 7 and 6 | 77.7 to 83.2 s |

- **Longer, not slower.** Every level is a longer mountain than the one before, and a little steeper, so he is never slower on a harder one.
- **More asked on the way down**: more gates, each narrower than the level before's and standing wider across, a slalom that is closer and longer, and on
  Hard and Expert more gates on the long way round the trees (`round`), further from the middle. The rolls sharpen as on downhillRev 5.
- **Par is still a proved best run** and half a second. Its runs are in `scripts/fixtures/downhill-v6-best.json.gz`, its deal in
  `src/lib/duel/downhillDealV6.server.ts`: 60 mountains a level, each at exactly 200 through the server's replay.

**Computer players**, 20 dealt courses a level, scored as a room would, medians (`bun scripts/arcade-difficulty.ts downhill`):

| Level | Player | downhillRev 5 | Home | To spare | downhillRev 6 | Home | To spare |
|---|---|--:|--:|--:|--:|--:|--:|
| Easy | beginner | 108.5 | 0/20 | – | **123.5** | 0/20 | – |
| Easy | good | 171 | 20/20 | 8.1 s | **174.5** | 20/20 | 10.6 s |
| Easy | master | 194 | 20/20 | 16.5 s | **196** | 20/20 | 19.6 s |
| Normal | beginner | 119 | 0/20 | – | **112** | 0/20 | – |
| Normal | good | 173 | 20/20 | 10.0 s | **169** | 18/20 | 6.9 s |
| Normal | master | 190 | 20/20 | 17.1 s | **194.5** | 20/20 | 14.9 s |
| Hard | beginner | 129.5 | 0/20 | – | **102** | 0/20 | – |
| Hard | good | 169 | 20/20 | 8.0 s | **155** | 13/20 | 3.5 s |
| Hard | master | 190.5 | 20/20 | 17.3 s | **190.5** | 20/20 | 11.2 s |
| Expert | beginner | 134.5 | 1/20 | 1.2 s | **98.5** | 0/20 | – |
| Expert | good | 172 | 19/20 | 9.4 s | **141** | 1/20 | 2.4 s |
| Expert | master | 185.5 | 20/20 | 16.6 s | **177.5** | 20/20 | 4.8 s |

The ranked review's one-rule skiers on 16 dealt mountains, Easy to Expert (on downhillRev 5 in brackets): push, then point at the next gate 121, 105, 102, 90
(113, 110, 107, 112); push in rhythm and never steer 97, 87, 85, 83 (89, 86, 85, 90); tucked all the way 82, 83, 78, 68 (81, 79, 74, 87); never touch it 0.

Checks: `downhill-race-check` (every dealt mountain at 200 through the server, the rules below and the steps above; `--rev=5` for the stamp before),
`downhill-steps-legacy-check` (64 downhillRev 5 rounds, tick for tick), `arcade-difficulty-check downhill`.

## The race (downhillRev 5, 31 Dec 2026)

From `docs/build-dec-2026/races-final-dec31.md`, drawn in `docs/design/mockups-dec-2026/races/downhill/`. One long mountain in parts, raced
on a 90 s clock against five other skiers. Rooms deal downhillRev 5 at every level; 1 to 4 replay and score as before
(`downhill-race-legacy-check`, era pin `downhillPreRace`). The sim is `src/lib/arcade/downhillRace.ts`; its Trial values are named in one
place at the top, and the levels are `DOWNHILL_LEVELS_V5`.

| Part | Max | How it pays |
|---|--:|---|
| Course | 150 | all of it at the finish; short of it, up to 149 by how far down you got |
| Time | 50 | full at par, falling to none on the clock's last tick |

**Par is a proved best run.** Every dealt mountain has been skied by the planner (`scripts/downhill-race-players.ts` `bestRun`); its run
is stored (`scripts/fixtures/downhill-v5-best.json.gz`), its splits and finish are in the deal (`src/lib/duel/downhillDealV5.server.ts`),
and par is that time plus half a second. The puzzle carries the splits as `parAt`.

| Level | Length | Drop | Gates | Best runs | Village run in |
|---|--:|--:|--:|--:|--:|
| Easy | 1,484 m | 280 m | 37 | 68.3 to 71.7 s | 310 m |
| Normal | 1,455 m | 320 m | 38 | 65.9 to 69.5 s | 310 m |
| Hard | 1,411 m | 330 m | 40 | 65.1 to 69.4 s | 250 m |
| Expert | 1,322 m | 325 m | 40 | 66.0 to 71.5 s | 190 m |

- **The mountain**: the start hut, then wide gates, rolls, a steep pitch and a slalom in an order dealt by the seed, then the village. The
  pitch forks round the trees: a tight, steep chute or a longer, easier way. Gates, gaps, sides, rolls and the fork are all dealt; 60
  mountains a level. Every level's mountain is the same length whatever is dealt.
- **The skis**: the lean asked for is where the edge is going, never where it is. A rolled edge carves and keeps its speed; ask for far more
  edge than he has (`DR_JERK`) and the skis are thrown, scrape and lose it. The faster he goes, the longer the same lean's bend.
- **The push**: down and lift. It pays in full from `DR_BEAT` ticks after the last one, less when slow, and nothing before the arms are back
  (`DR_ARMS`). The lift is part of the drive. It fades to nothing by 9.5 m/s.
- **The tuck**: down and held (`DR_FOLD`): little more than half the drag, and less turn.
- **The rolls**: standing over a lip he flies and lands heavily; down just before it (`DR_LIP_TICKS`) he soaks it up and stays low.
- **Gates**: boots inside the pole. Leaning over it he knocks it flat and gains 0.55 m/s; upright, he falls. Outside, the gate is missed:
  2 s on the clock on that tick (`DR_MISS_TICKS`), shown in red as it happens. Missed gates run the clock down too.
- **A fall** takes all his speed and holds him 0.5, 0.75, 1, 1.25, then 1.5 s (`DR_HOLDS`).
- **The five others** (`downhillRivals.ts`) are drawn from the seed and shown only: nothing about them reaches the sim or the score.
- **Splits**: a clock at the end of each part, against par and the others.
- **Missing a gate on purpose**: `scripts/downhill-race/shortcuts.ts` times the planner's best line with a gate and without it, on the
  gates that bend the line most. A mountain where one saves more than 1.8 s (`MISS_SAVES`) is not dealt, so against the two seconds it never
  pays; `downhill-race-check` times two dealt mountains a level.

### Computer players

24 dealt mountains a level (`bun scripts/downhill-race-players.ts --dealt`). The three see, reach and slip differently and use the same thumb.

| Level | Player | Home | To spare, middle | Range | Short of the finish |
|---|---|--:|--:|--:|--:|
| Easy | Master | 24/24 | 18.0 s | 0.3 to 19.6 s | |
| Easy | Good | 24/24 | 9.3 s | 1.9 to 11.9 s | |
| Easy | Beginner | 0/24 | | | 75% of the way |
| Normal | Master | 24/24 | 17.0 s | 8.1 to 20.9 s | |
| Normal | Good | 22/24 | 9.0 s | 2.3 to 14.8 s | |
| Normal | Beginner | 0/24 | | | 83% of the way |
| Hard | Master | 24/24 | 17.7 s | 9.2 to 20.3 s | |
| Hard | Good | 24/24 | 10.1 s | 2.4 to 14.7 s | |
| Hard | Beginner | 0/24 | | | 87% of the way |
| Expert | Master | 24/24 | 15.9 s | 2.3 to 21.8 s | |
| Expert | Good | 24/24 | 8.4 s | 3.0 to 16.1 s | |
| Expert | Beginner | 1/24 | | | 89% of the way |

The low ends of the masters' ranges are runs with a fall: it costs a master about nine seconds, most of it in getting his speed back.

Proved deal: `bun scripts/downhill-race-deal.ts --write`. Checks: `downhill-race-check` (every dealt mountain at 200 through the server, and the
rules above), `downhill-race-legacy-check` (downhillRev 1 to 4).

## The clean run (downhillRev 4, 26 Dec 2026)

From the outside review of every game ("Game changes, Arcade B"): a fast skier could miss gates and lose nothing, and 120 s
was long. Rooms dealt downhillRev 4 at every level until 31 Dec 2026; 1 to 3 replay and score as before (`arcade-b-legacy-check`, era pin
`arcadePreB`). The slope, the skis, the lean, push, tuck, tilt and cameras are downhillRev 3's. Every number below is Trial,
named in one place at the top of `src/lib/arcade/downhill.ts` (`DH4_*`) or in `DOWNHILL_LEVELS_V4`.

| Part | Max | How it pays |
|---|--:|---|
| Course | 100 | all of it at the finish; short of it, up to 99 by how far down you got |
| Clean gates | 60 | an equal share for each gate taken without touching a pole, as it is crossed; kept on an unfinished run |
| Time | 40 | full at par, 2 fewer for each second after it, none 20 s after |

| Level | Gates | Linked runs of four | Open stretches of three | Par, about |
|---|--:|--:|--:|--:|
| Easy | 25 | 0 | 2 | 56 s |
| Normal | 30 | 2 | 2 | 50 s |
| Hard | 33 | 3 | 2 | 47 s |
| Expert | 36 | 4 | 2 | 44 s |

- **The hill**: 1,050 m long and 433 m high (`DH4_LENGTH`), three pitches (23° to 35°) and three glides (15° to 17°) in turn.
  The seed deals their order and which kind it opens on. The run's clock is 75 s (`DH4_RUN_TICKS`), carried by the dealt
  puzzle (`timeLimitMs`, 78 s with the usual 3).
- **Where the choice is**: the course is dealt in stretches, in a seeded order: linked runs to stand up and turn through,
  open stretches of three gates almost in line to tuck or push down (`opens`, `openSpacing`, `openSwing`), the rest one by one,
  never three linked runs on end. An open stretch before a linked run is speed you may not want.
- **A clean gate** is passed with neither side of it touched (`downhillGateClean`). A missed gate and a clipped one lose the same points.
- **A missed gate still adds 2 s** (`DH4_MISS_TICKS`). Rooms place finishers by the adjusted time (`placeRule.ts`), not by the
  points, so points alone would let the first to cut a sharp gate take the place. Cutting one of the sharpest gates of three
  courses a level saves 0.8 s at the most (`downhillShortcutSaving`). In points it loses at least one on every level even
  under par.
- **On screen**: one small flag a gate along the top of the play (`src/puzzles/downhillTally.tsx`), the finish board's own: lit in its
  gate's colour when it is taken clean, blown off the tick it is missed or clipped. A gate's lamps light behind him only when it
  was clean (`downhillGateLit`). The finish board's flags count the clean gates; the reveal's map marks them.
- Splits and this phone's best are against this stamp's own par, kept apart from the older stamps' (`downhillBest.ts`).
- Proved deal: `src/lib/duel/downhillDealV4.server.ts` (`bun scripts/sports-gameplay-deal.ts downhill --set=arcade-b`); check:
  `arcade-b-check` (`scripts/arcade-b/downhill.ts`).

## The long mountain (downhillRev 3, 23 Dec 2026)

From `docs/gameplay/games/downhill.md`. Rooms dealt downhillRev 3 until 26 Dec 2026; downhillRev 1 and 2 rounds replay and score
as before (`sports-2-controls-legacy-check`, `sports-gameplay-legacy-check`, `downhill-check`). The parts are downhillRev 2's
(Course 150, Time 50). Every number below is Trial, named in one place at the top of `src/lib/arcade/downhill.ts` (`DH3_*`)
or in `DOWNHILL_LEVELS_V3`.

- **The hill**: 1,700 m long (`DH3_LENGTH`), 700 m high, 30 m wide (`DH3_W`), the same at every level. Four pitches (23° to
  35°) and four glides (15° to 17°) in turn, each list in a seeded order, rolling into one another over 40 m
  (`downhillSlopeAt`). The pull down the hill follows the slope under the skis, so a pitch runs fast and a glide slower
  (`downhillSpeedsV3`; the speed keeps its 1/64s in `vr`).
- **Gates**: 40 / 48 / 54 / 60, their spacing scaled so every course is the same length; runs of four linked gates 0 / 2 / 4
  / 6. Gates past the thirtieth are marked in the masks' second words (`downhillGatePassed`).
- **Par** is a straight, standing run down that very hill at the level's pace (`parPace`): about 85 / 75 / 70 / 66 s. Time is
  full at par and gone 25 s after it (`DH3_TIME_GAP`): 2 points a second. The run's clock is 120 s, carried by the dealt
  puzzle (`timeLimitMs`, 123 s with the usual 3).
- **A missed gate adds 2 s** (`DH3_MISS_TICKS`). At 1 s a shortcut sometimes paid: `downhillShortcutSaving`
  (`scripts/downhill-oracle.ts`) times the best planned line to the sixth gate below with and without a gate, and over the
  sharpest gates of 12 courses it saved more than 60 ticks at four of the 39 measured, 71 at the most.
- **Splits** at a third and two thirds of the gates, against par at that very gate (`parSplits`) and this phone's best, which
  is kept apart from downhillRev 2's.
- **Tilt and tuck together**: a lean up to `DH3_TUCK_LEAN` (26 of 64) keeps the tuck. With tilt on, a finger that pushes or
  holds still leaves the steering to the tilt and takes it over once it slides 18 px sideways, from the lean he has; stood
  up by a hard lean he folds again as it eases, while the finger still holds. `src/lib/arcade/downhillTilt.ts` is unchanged
  (Vertigo shares it).
- **The log**: a finger's lean goes out on the tick it moves, a tilt's at most 30 times a second; past a steady pace a long
  run's leans go out every other tick, so 120 s never fills the 6,000 entries.
- **The view**: the 2D and 3D chase cameras follow the hill's own shape (`dvHill`); the 3D world's snow, nets, lamps and gates
  lie on it, and only what is near him is drawn.
- **The camera** (23 Dec 2026, the signed drawing in sports `direction-fix/downhill`; display only, no stamp): tipped down so
  the snow line sits in the top quarter of the picture and the slope ahead fills the middle. Both views read the same
  numbers (`DV3_CAM`, `DV3_AIM` and `dv3Tip` in `downhillView.ts`; `DH3D_CAM3` for the 3D tuck and push). It stands further
  back than the drawing (8.6 m, not 6.9 m) because the built gates are about 35 m apart, not 6. Over 48 dealt courses, metre by
  metre, the snow line stays at rows 128 to 179 of 720, his boots at 418 to 528, and the camera never turns more than 0.31° in
  a metre (`three-downhill-check`, part 5). All 240 dealt courses still reach 200 seeing only what it shows. downhillRev 1
  and 2 keep their camera (below).
- Proved deal: `src/lib/duel/downhillDealV3.server.ts` (`bun scripts/sports-gameplay-deal.ts downhill --set=controls`); check:
  `sports-controls-check`.

## The agreed gameplay (downhillRev 2, 22 Dec 2026)

From `docs/gameplay/games/downhill.md`. Rooms dealt downhillRev 2 until 23 Dec 2026; downhillRev 1 rounds replay and score as
before (`sports-gameplay-legacy-check`, `downhill-check`). The same skis, lean, pole push and tuck
(`src/lib/arcade/downhill.ts`, `rev` 2).

- **A race on the adjusted time**: the time to the finish plus one second for each gate missed (`DH2_MISS_TICKS`). Clipping
  a pole costs speed as before. No gold flags. The stored time is the adjusted one, so equal scores rank by it.
- A gate missed on purpose never pays: at the fastest the skis go, leaving any dealt gate out saves less than the second it
  costs (`sports-gameplay-check`).
- **Splits** as gates 8 and 16 go by, against par and against this phone's best at the level (`downhillBest.ts`; kept as the
  gap to par, because each course has its own).
- **Linked turns**: runs of four close gates, none on Easy, one on Normal, two on Hard, three on Expert
  (`DOWNHILL_LEVELS_V2`, Trial with `parSpeed`, the time gap and the penalty).
- Proved deal: `src/lib/duel/downhillDealV2.server.ts` (`bun scripts/sports-gameplay-deal.ts downhill`).
- Not built: the optional ghost, and a retry of the same course.

| Part   | Max | How it pays                                                                                    |
| ------ | --: | ---------------------------------------------------------------------------------------------- |
| Course | 150 | all of it at the finish; short of it, the share of the way down, 149 at the most               |
| Time   |  50 | all of it at par or faster, 5 fewer for each second after, none ten seconds after               |

What follows describes downhillRev 1.

A slalom through gates down a seeded course, on the deterministic arcade engine, born on the arcade scoring standard.
**First half only**: every file is new and nothing registers, deals, grades or shows the game in the app yet. The second
half wires it in (list at the end).

Files: sim `src/lib/arcade/downhill.ts`, art `src/lib/arcade/downhill.renderer.ts`, the chase view
`src/lib/arcade/downhillView.ts` and the camera maths `src/lib/arcade/chaseCam.ts` (shared, identical with Slipstream's), tilt (phone only)
`src/lib/arcade/downhillTilt.ts`, round plumbing `src/lib/duel/downhill.ts` (puzzle shape, `downhillDealOf`, encode /
decode / `replayDownhillRun`), deal `src/lib/duel/downhillDeal.server.ts` and `src/lib/duel/downhill.server.ts`
(`generateDownhill`), stage `src/puzzles/downhill.tsx` (`downhillPuzzleParts`), oracle and planner
`scripts/downhill-oracle.ts`, deal builder `scripts/downhill-deal.ts`, bots `scripts/downhill-bots.ts`, bands tool
`scripts/downhill-bands.ts`, check `scripts/downhill-check.ts`, arcade-standard entry
`scripts/arcade-standard/new-dec-2026/downhill.ts`, screenshots `scripts/shots/downhill-shots.ts` +
`downhill-harness.tsx` + `downhill-harness-server.ts`, tilt test page `scripts/dev/downhill-tilt.ts` +
`downhill-tilt-page.tsx`.

## The rules as built

- **The view** (13 Dec 2026, Joe: a 3D chase camera, "the camera just behind and above Captain Joulz"): a portrait
  world of 390 × 720 px under one slim 46 px HUD strip (score, gates with the missed count, gold, speed in km/h). See
  "The chase camera" below. The sim is unchanged: it still plays on its flat 390 px course (its own `DH_TOP` and
  `DH_CAM` stay as they were and only place the course in the sim's numbers).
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

## The chase camera (display only; 13 Dec 2026)

The renderer draws the course in true 3D from behind and above the skier, the way Apex draws its chase view (canvas, no
package): `chaseCam.ts` is a pinhole camera with a look-at point and a roll, near-plane clipping and the projection of
a world point; `downhillView.ts` puts the sim's course in metres (20 world px a metre; the slope falls 0.3 m a metre,
about 17°) and sets the camera from the state alone: 7 m behind the skier and 10 m up, looking at a point 9 m ahead
(a steep look down the slope, about 50°, as Apex's, so the course ahead spreads down the picture instead of bunching at
the horizon), following 70 % of the skier's place across, turned a little toward where the skis head and leaning
slightly with the carve. Nothing in it feeds the sim or the server replay.

What it draws: a night sky with stars and two ridges, the groomed piste in 3 m bands falling away between orange fence
nets on posts (the fence lines the sim stops the skier at), off-piste snow and hashed pines beyond them, fogged into
the night 22–70 m ahead; each gate's two 1.8 m poles with slalom panels toward the gate's middle and its dashed pass
line on the snow (green when passed, red when missed) with its number; the gold flags as pennants with a glow on the
snow; the chequered finish and its FINISH arch; Captain Joulz from behind (skis drawn in 3D along the heading, the gold
cape flying with speed, leaning with the drag and tucking as speed builds), snow spray off the skis and speed streaks at
the picture's sides near top speed. Everything stands where the sim has it (a pole's foot on the pole's place, a flag's
foot on the flag's place, the skier's feet on the skier's place). The play screen draws the same view on past the
world's edges (`downhillAmbient`, as Apex's and Slipstream's), so the mountain fills the whole play screen with no
strip or seam; the stills, reveal and intro draw the world alone (`downhillArtGame`).

### Can a player see far enough? (the readability check)

A person needs 0.25 s to react and 0.15 s to move (`HUMAN_LIMITS`), then the time to carve across to the next gate.
The worst case is a gate at the far end of the swing while the skier is at the other: across at the level's full
sideways speed plus the turn's build-up, at the level's top speed down the hill (`downhillReachPx`, the camera's reach
along the line to the gate, at every start and target place across, the skier at full sideways speed either way):

| Level | Camera's shortest reach | At top speed | Needed (react + move + crossing) |
| --- | --- | --- | --- |
| Easy | 1,190 px | 4.4 s | 455 px (0.40 + 1.28 s) |
| Normal | 1,200 px | 4.0 s | 621 px (0.40 + 1.67 s) |
| Hard | 1,200 px | 3.6 s | 663 px (0.40 + 1.61 s) |
| Expert | 1,200 px | 3.6 s | 664 px (0.40 + 1.57 s) |

The camera shows about twice what the hardest crossing needs, on every level. The bots and the oracle now see only
what the camera shows (`cameraSeen` in `scripts/downhill-oracle.ts`, through `downhillSees`, remembering an objective
once it has been on screen; `DH_SEE_ALL=1` for the whole course as before). **It changes no figure**: the deal rebuilt
byte for byte with the camera-limited oracle (the same 120 seeds a level, the same drops), and every bot band, with and
without the human limits, is identical to the all-seeing run, because the farthest any bot looks (Elite, 480 px) is
well inside the picture.

## The same course for everyone

The whole course is dealt at init from the seed and the level (`downhillPlan`): every gate's place, every gold flag's
place, the finish and the par time. Nothing in the run depends on the player but the player's own skier; downhill-check
proves two different players on one seed face the identical plan.

## Scoring (downhillRev 1, the arcade standard, 200)

| Part | Max | How |
|---|---|---|
| Gates (core) | 130 | a straight line of the 24 gates passed |
| Gold flags | 30 | 3 for each of the 10 |
| Speed | 40 | finished runs only: full at the course's par time or better, 0 three seconds after par (`DH_SPEED_GAP`, 180 ticks), a straight line between (`stdSpeedInt`) |

Speed was full at par and 0 at the 60 s buzzer until 13 Dec 2026 (Joe: match Slipstream's, full at par and 0 a few
seconds after). Three seconds was chosen from where the bots finish against par under the human limits (Normal deal
seeds, medians: Weak +0.8 s, Average −0.8 s, Good −1.5 s, Great −3.0 s, Elite −1.3 s; Hard Average +0.4 s, Expert
Average +1.3 s), so the Average bot gets a little where it runs late and Weak gets some.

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
| Normal | 120 | 121 | 1 | 1 % |
| Hard | 120 | 153 | 33 | 22 % |
| Expert | 120 | 172 | 52 | 30 % |

(Rebuilt for the second half, Dec 2026: the oracle now pole-pushes on the beat and tucks on the straights, the poles are
their drawn 0.05 m and each gate's panel is solid; downhillRev 1 was never dealt, so the rules stay on rev 1. The first
half's deal kept 120 of 120 / 129 / 222 / 283.)

A dropped seed is one the oracle didn't take to exactly 200 (most often one gold flag it couldn't reach without missing
the next gate, or a par it missed by a few ticks); the oracle is a planner, not a solver, so some dropped seeds may be
possible for a person. Rooms only deal proved ones.

## The bots' figures (figures only; nothing was tuned toward them)

### Second half (Dec 2026): with the pole push and the tuck

The bots now push: each skill times its push on the ring's beat with a spread (Average 8 ticks, Good 6, Great 4.5,
Near-perfect 3.5, Elite 2.5; Weak never pushes), and Near-perfect and Elite tuck when their planner says the line runs
straight. Medians of `bun scripts/downhill-bands.ts --seeds=12`, on the rebuilt deal:

Without the human limits:

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 98 | 147 | 189 | 200 | 191 | 194 | 200 |
| Normal | 62 | 119 | 161 | 191 | 180 | 188 | 200 |
| Hard | 48 | 95 | 143 | 173 | 182 | 191 | 200 |
| Expert | 41 | 84 | 144 | 171 | 174 | 186 | 200 |

With the human limits (`--limits`):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 98 | 132 | 185 | 197 | 177 | 181 | 200 |
| Normal | 62 | 109 | 136 | 176 | 151 | 157 | 200 |
| Hard | 48 | 97 | 132 | 159 | 150 | 158 | 200 |
| Expert | 41 | 92 | 112 | 146 | 140 | 146 | 200 |

Every bot finished every run. Pushing moves speed into the skilled: the Weak bot, which never pushes, now finishes later
than par on every level and loses Speed, so its medians fall (Normal 97 → 62), while Great gains. The planning bots
(Near-perfect, Elite) still sit below Great under the limits, as in the first half: the bots' shape, not the game's.

### First half (13 Dec 2026)

`bun scripts/downhill-bands.ts --seeds=12 [--limits]`: the bots of `scripts/downhill-bots.ts` on each level's first 12
deal seeds, scored through the server replay. A bot looks a shorter way down the hill the weaker it is, aims its line
with error, thinks before it changes its lean, and only Good and better go for gold; Near-perfect and Elite plan with
short roll-outs; Flawless is the oracle. Every bot finished every run.

Since 13 Dec 2026 (Speed full at par, 0 three seconds after; the bots seeing only what the chase camera shows; medians):

Without the human limits:

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 135 | 165 | 191 | 197 | 191 | 194 | 200 |
| Normal | 97 | 145 | 177 | 188 | 186 | 194 | 200 |
| Hard | 70 | 124 | 165 | 176 | 180 | 191 | 200 |
| Expert | 51 | 110 | 151 | 165 | 176 | 182 | 200 |

With the human limits (`--limits`: 0.25 s to react, 0.15 s to move, `HUMAN_LIMITS`):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 135 | 165 | 188 | 197 | 185 | 182 | 200 |
| Normal | 97 | 146 | 170 | 179 | 157 | 171 | 200 |
| Hard | 70 | 118 | 154 | 162 | 154 | 166 | 200 |
| Expert | 51 | 101 | 133 | 144 | 147 | 154 | 200 |

The camera alone changes no figure (the `DH_SEE_ALL=1` runs print the same tables byte for byte); every change is the
new Speed rule, and it falls on the slower bots: the Average bot finishes ahead of par on Easy and Normal (medians
−3.9 s and −0.8 s under the limits), so it keeps full Speed there, while on Hard and Expert it runs late and loses some.

Before (the first half: Speed 0 at the 60 s buzzer), without the limits:

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 140 | 165 | 191 | 197 | 191 | 194 | 200 |
| Normal | 103 | 145 | 177 | 188 | 186 | 194 | 200 |
| Hard | 86 | 126 | 165 | 176 | 180 | 191 | 200 |
| Expert | 67 | 114 | 152 | 165 | 176 | 182 | 200 |

and with them:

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
2. **Drop rates on Hard (22 %) and Expert (30 %)** (46 % and 58 % in the first half): the proved deals are fine, but the oracle's struggle says those
   courses are tight; the gate width and swing are the first levers if they feel unfair.
3. **Turn rate**: every level's turn rate was raised 1.6× while proving the deals (the first values made Hard and
   Expert courses unreachable for the oracle). It may feel twitchy or right; only a thumb can tell.
4. **Tilt numbers** (2° dead zone, full at 22°) are starting points for your phone test.
5. **Par on Easy and Normal is generous**: the Average bot beats it, so Speed only separates players on Hard and
   Expert. A tighter par (or a shorter gap) would make it bite on the easy levels; nothing was changed.
6. **The chase camera**: its height, distance and look-down (`downhillView.ts`) are display only and can be tuned on
   your phone without any stamp; the turn rate is left for your thumb as asked.
7. Sounds: library stand-ins until your recordings (`docs/sound-cues/downhill.md` lists every slot).

## The second half (Dec 2026)

Done on the second half's branch: the game is registered (types, registry, names, generate, grade, arcade.server,
desktop mode `tall`, live band, the standard roster with `scripts/arcade-standard/downhill.ts`, the Sports group, Easy /
Normal / Hard / Expert in `gameLevels.ts` with a lever picture, round max 200, instructions and intro score, practice
stamps, the catalogue); mood (game night), motif, identity, moment name ("Perfect push"); tile and poster drawn from the
2D art; the reveal (a top-down picture of the run, gates and gold, and with 3D on the finished hill from above); the win
(UNDER PAR, 3.8 s in the world) and loss (TIME, 3.0 s) finishes; the 3D chase view on the shared engine
(`src/lib/three/games/downhill3d*.ts`, `three-downhill-check`); the pole push on the beat and the tuck in the sim; the
arena scene (`ARENA_SCENE_GAMES`); replay moments (`DOWNHILL_FX`: a perfect push, all the gold, under par); a
self-replay entry; sounds as library stand-ins (`docs/sound-cues/downhill.md`; `downhill.signature`
silent until recorded; music `music_downhill`).

Left for Joe or a later PR: haptics (`impact` on a pole, `success` on a finish) change haptics-check's counted call
sites, so they wait for Joe's yes; tilt as a Settings control scheme (the stage's TILT button works today); ghosts; an
intro demo recorded on `downhillRev 1`.
