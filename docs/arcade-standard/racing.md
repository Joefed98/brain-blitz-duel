# Apex (`racing`) on the arcade scoring standard (racingRev 1, 30 Oct 2026; racingRev 2, 31 Oct 2026; racingRev 3, 3 Nov 2026; racingRev 6, 22 Dec 2026)

Rooms deal **`racingRev 7`** since 2 Jan 2027 (below), and dealt `racingRev 6` from 22 Dec 2026: see
[racingRev 6](#racingrev-6-the-agreed-gameplay-decisions-22-dec-2026). What follows is the record of the
older stamps, in the order they were made.

**Apex** (shown as "Racing" until 31 Oct 2026; the id stays `racing`). Rooms deal **`racingRev 3`** since 3 Nov 2026
(see [racingRev 3](#racingrev-3-3-nov-2026-the-cornering) at the end) and racingRev 2 from 31 Oct 2026 (see
[racingRev 2](#racingrev-2-31-oct-2026-the-lights-start-and-the-softer-joystick)); everything up to them describes
racingRev 1, which still replays and scores exactly as before, as racingRev 2 does.

A new arcade game (`racing`): a 90-second, two-lap race on a seeded circuit, seen from a chase camera at sunset,
driven with a one-thumb joystick. Rooms deal **`racingRev 1`** (`RACING_REV_STD`); it is born on the standard
(`src/lib/arcade/arcadeStandard.ts`), so there is no older revision.

Files: sim `src/lib/arcade/racing.ts`, art `src/lib/arcade/racing.renderer.ts`, server `src/lib/duel/racing.ts`, deal
`src/lib/duel/racingDeal.server.ts` (built by `scripts/racing-deal.ts`), phone `src/puzzles/racing.tsx`, sounds
`src/lib/fx/racingSounds.ts`, oracle `scripts/racing-oracle.ts`, bots `scripts/arcade-skill-bands/bots/racing.ts`,
bands `scripts/racing-bands.ts`, check `scripts/racing-check.ts`.

## racingRev 7: clean exits, and the race rule (2 Jan 2027, the difficulty pass: what rooms deal)

Before it a master beat a good player by 7 to 10 points, came home with 7 s of the 90 in hand and scored no more than a good
player on Expert (`docs/arcade-difficulty-jan2027.md`). racingRev 6 and older rounds replay exactly as before;
`arcadePreDifficulty` deals racingRev 6.

- **Clean exits.** The sim keeps the slowest speed the car has in a corner with a speed sign. Leave it with the wheels on the
  road all the way and at least `near` % of the sign's speed kept, and the car pulls harder for `surge` ticks; `close` % gives
  a short surge; anything slower, or a touch of the gravel or the wall, gives none. So braking late, and only as much as the
  corner needs, pays again on the straight after it. Exits score nothing by themselves.
- **Running wide costs** (re-tuned the same day, before the stamp was dealt). The ranked review's driver who never brakes and
  only steers to the middle came home in 80 to 88 s on Normal, 171 to 195 points: the gravel never took a car below 105 km/h,
  the tyres pulled twice as hard after it, and a wall left three quarters of the speed. Now the stones drag the car down to
  `gravel`, 1/`drag` of its speed a tick, so the longer the slide the more it costs; back on the road the dusty tyres pull at
  `recover` sixteenths until the car is at the speed it left the road at (or at `clear`); and the first touch of the tyre wall
  leaves `wall` sixteenths of the speed. A wheel over the edge costs about 1.2 s and a long slide 7.5 s (0.8 and 3.4 s on Easy).
  The speed dial is red, and dust trails from the wheels, until the tyres are clean. In return a full surge is worth more and
  the race is a little longer.
- **A push asked for on the brake is kept** (2 Jan 2027, inside the same stamp; racingRev 6 loses it though its button is lit). It
  starts on the tick the brake is let go. Its button stays lit with a still white ring meanwhile, and goes dark, the push unspent,
  if the car leaves the pit straight first. Braking during a push still ends it.
- **One length of race.** `road` is how much of the road a tick covers on each circuit, so the three take about the same time
  (Ridge Loop took 8 to 13 s longer before), and Hard and Expert are longer.
- **The time part** is full at each circuit's own target: one to three seconds behind the best driven run.
- **On screen.** From 60 segments before a signed corner until it ends, a gold mark on the speed dial shows the speed to keep.
  During a surge the dial's ring is gold and the camera pulls back half as far as for the push button.

| Part            |     Max | How it pays                                                            |
| --------------- | ------: | ---------------------------------------------------------------------- |
| Race (core)     |     150 | up to 149 by course progress, 150 for finishing                        |
| Finish time     |      50 | all of it at the circuit's target, in a straight line to none at 90 s  |
| **Total**       | **200** | clean exits, clean sectors and the push score nothing of their own     |

`RACING_V7_LEVELS` in `src/lib/arcade/racing.ts` is the source; the road's width, the walls' places and the aids are racingRev 6's.

| Lever                                       | Easy          | Normal        | Hard          | Expert        |
| ------------------------------------------- | ------------- | ------------- | ------------- | ------------- |
| Share of the sign's speed, full / short     | 62 / 48 %     | 70 / 58 %     | 72 / 60 %     | 74 / 66 %     |
| Surge, full / short                         | 2.0 / 0.6 s   | 3.3 / 1.0 s   | 3.7 / 0.8 s   | 5.0 / 0.7 s   |
| Pull / top speed in a surge                 | 46 / 312 km/h | 70 / 352 km/h | 75 / 352 km/h | 80 / 352 km/h |
| The gravel's speed, and 1/n of speed a tick | 49 km/h, 40   | 20 km/h, 50   | 20 km/h, 50   | 20 km/h, 50   |
| Dusty tyres' pull, until at most            | 8/16, 156 km/h | 4/16, 166 km/h | 4/16, 186 km/h | 4/16, 205 km/h |
| Speed left by a first wall touch            | 8/16          | 6/16          | 6/16          | 4/16          |
| Road a tick covers (of 256), by circuit     | 264, 258, 287 | 247, 242, 269 | 240, 234, 259 | 235, 229, 251 |
| Full time at (s), by circuit                | 72.3, 69.3, 72.0 | 73.5, 70.6, 73.1 | 74.8, 71.9, 75.8 | 76.8, 74.5, 76.1 |

The deals are racingRev 4 and 5's proved lists (a seed only picks the circuit). `racing-v7-check` and
`arcade-difficulty-check racing` drive every circuit at every level to 200 and replay it on every dealt seed.

**How it plays** (`bun scripts/arcade-difficulty.ts racing`, 20 room deals a level, medians, racingRev 6 then 7):

| | Never brakes (best rule) | Beginner | Good | Master | Master's spare |
|---|---|---|---|---|---|
| Easy | 200 → 140 | 133 → 135 | 163 → 172 | 200 → 200 | 11.9 → 18.1 s |
| Normal | 200 → 96 | 133 → 125 | 162 → 159 | 200 → 195 | 11.9 → 15.4 s |
| Hard | 200 → 93 | 132 → 121 | 163 → 148 | 200 → 193 | 11.9 → 13.2 s |
| Expert | 179 → 91 | 130 → 114 | 156 → 139 | 200 → 190 | 10.0 → 11.1 s |

The first column is the best of nine rules in `scripts/arcade-difficulty/players/racing.ts` (`noSkill`), and
`arcade-difficulty-check racing` holds it at 100 or less on Normal.

## The game

- **The circuit** is built at init from the seed (`racingTrack`, cached): exactly 1,290 segments a lap
  (`RACING_LAP_SEGS`), each with an integer curvature (positive = a right-hander) and a display-only height. Every lap
  holds the same set of bends in a seeded order, lengths, tightness and directions: two hairpins (curvature 10–11), a
  chicane (7 one way, then 7 the other), three corners (4–6) and two sweepers (1–2), each eased in and out over 6
  segments, with straights between them (the start straight at least 70 segments, the others 34+, the spare shared by
  seeded weights) and gentle hills. The fixed set keeps every circuit about as quick as the others (the par is one
  number). The lap is split into 4 sectors, so the race has 8 sector passes.
- **The car**: speed `v` along the track (top speed 3,072 units a tick = 0.75 of a segment, shown as 300 km/h) and a
  lateral position `x` (±65,536 = the tarmac's edge, positive = right). The joystick is k = 7: `a` steer −100…100,
  `b` throttle (+) / brake (−) −100…100, held until the next event, (0, 0) on release (coast). The phone records an
  event only when the stick's value (steps of 5, small dead zone) changes.
- **Physics (integer)**: the throttle adds 18 × pedal% × (top − v) ÷ top a tick, the brake takes 42 × pedal% a tick,
  coasting 5. Steering moves the car sideways by 3,000 × steer% × v ÷ top a tick. A curve pushes the car outwards by
  3,000 × c × v² ÷ (4 × top²) a tick (speed² × curvature), so full lock balances a curve c at 4 × top ÷ c; past that
  speed the tyres let go and the car also slides outwards by 6 × the excess a tick. The kerb is track (to 73,728);
  once the car's outer wheel passes it (`|x| > RACING_CLEAN_X`, the car's half width 16,384) the car is on the grass
  or gravel: above 1,075 it loses 1/22 of its speed a tick (at least 18) and the throttle cannot raise it past that;
  the tyre wall's face (131,072) stops the car sideways and costs a quarter of its speed on impact, 1/32 a tick while
  scraping. Contact costs time only, never points directly.
- The race ends on the tick the second lap is completed (`finishTick`) or at the buzzer (5,400 ticks).

## The parts (200 in all)

| Part | Max | How it pays |
| --- | --- | --- |
| Distance (core) | 140 | `stdLine(140, distance, two laps)`: a straight line in distance, full at two complete laps |
| Clean sectors | 30 | `floor(30 × clean ÷ 8)`: a sector is clean when driven through with no grass or wall contact |
| Finish | 10 | for completing both laps |
| Speed | 20 | on a finish only: `stdSpeed(20, finishTick, 4,850, 5,400)`, full by 80.8 s, 0 at the buzzer |

Score = `stdScore(parts, acted > 0)`: 0 with no input, else the sum held to 1…200. A sector not reached (or not yet
completed) is not clean.

## Measured targets

`bun scripts/racing-bands.ts` (every level on room seeds 0–59, the dealt circuit `racingDealSeed(roomSeed(n))`, each
run replayed through `replayRacingRun`). **Par `RACING_PAR_TICKS` = 4,850** = the near-perfect level's median finish
tick (80.8 s). The core's full figure is fixed (two laps), so there is no other target.

### Room seeds 0–59 (score median, p10–p90; part medians)

| Level | Score | Distance | Clean sectors | Finish | Speed | Finished | Finish time (finishers) | Zeros |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 131 (123–136) | 117 | 15 | 0 | 0 | 0/60 | – | 0 |
| Average | 155 (148–160) | 132 | 22 | 0 | 0 | 2/60 | 88.0 s | 0 |
| Good | 182 (165–189) | 140 | 26 | 10 | 6 | 49/60 | 86.6 s | 0 |
| Great | 192.5 (186–197) | 140 | 30 | 10 | 13 | 60/60 | 83.7 s | 0 |
| Near-perfect | 198 (191–200) | 140 | 30 | 10 | 19.5 | 60/60 | 80.8 s | 0 |
| Elite | 200 (196–200) | 140 | 30 | 10 | 20 | 60/60 | 80.1 s | 0 |
| Flawless | 200 (200–200) | 140 | 30 | 10 | 20 | 60/60 | 77.5 s | 0 |
| Random | 18 (13–23) | 18 | 0 | 0 | 0 | 0/60 | – | 0 |

### Fresh room seeds 10000–10099

| Level | Score | Finished | Finish time |
| --- | --- | --- | --- |
| Weak | 131 (124–136) | 0/100 | – |
| Average | 154 (146–161) | 2/100 | 88.7 s |
| Good | 181 (172–190) | 91/100 | 87.3 s |
| Great | 191 (184–196) | 100/100 | 84.0 s |
| Near-perfect | 197 (192–200) | 100/100 | 81.6 s |
| Elite | 200 (196–200) | 100/100 | 80.3 s |
| Flawless | 200 (200–200) | 100/100 | 77.8 s |

Medians rise weak < average < good < great < near < elite ≤ flawless = 200. The lower levels sit fairly high because
the core is distance: even a weak driver covers most of two laps in 90 s; they are separated by clean sectors, the
finish and speed.

## The deal

`scripts/racing-deal.ts` walks a fixed candidate sequence (a hash of 0, 1, 2 …) and keeps a seed only when the oracle
(`scripts/racing-oracle.ts`: a speed profile at 99.5 % of each segment's balance speed with braking zones at 99 % of
full braking, and a lateral controller holding the centre one tick ahead) replays through the server path to exactly
200, unflagged: both laps, all 8 sectors clean, home by par. **300 kept, 4 of the first 304 dropped** (1.3 %: their
oracle finish fell just past par). `racingDealSeed(roomSeed) = RACING_DEAL[roomSeed mod 300]`.
`bun scripts/racing-deal.ts --check` proves the written list; racing-check replays 24 entries (all 300 with
`CHECKS_FULL=1`).

## Bots

`scripts/arcade-skill-bands/bots/racing.ts`: the oracle's controller driven through a Human: decisions read the car as
it was a tracking lag ago, the thumb moves every 2–7 ticks with aim error, the stick is held at the level's resolution
(5–20 units), every corner on each lap is taken at a share of its limit drawn around the level's (0.66 weak … 0.94
elite) with a spread, and a slip (the level's mistake rate × 4 per corner) takes one 6–20 % too fast, which slides the
car onto the kerb or the grass. Flawless = the oracle. `randomBot` throws the stick somewhere new about every half
second.

## Ghosts (display only)

Other players in a room appear as translucent cars with name tags (`setRacingGhosts`, fed from
`src/lib/duel/raceGhosts.ts`'s `useRaceGhosts`; the stage publishes its own car with `publishRaceGhost(s, x)` from the
sound observer's frame). Units: `s` = race distance (4,096 a segment, 0 … `RACING_TOTAL`, lap 2 continuing past one
lap), `x` = lateral (±65,536 the tarmac's edge). No collisions, no points; nothing reaches the sim.

## Look

Pseudo-3D segment projection (`racing.renderer.ts`): a chase camera 1,714 units behind and above the car, the road's
curve offsets and hills accumulated per segment and zeroed at the car's depth (the camera follows the car sideways
exactly, so the drawn car — exactly 2 × `RACING_CAR_HALF` wide at its depth — crosses the kerb's outer edge on the tick
the sim calls it off track), road surfaces batched one path per colour front to back with a crest clip, roadside
sprites back to front. Cached per size: the sunset sky, two hill layers scrolling with the heading, three tree
variants, a grandstand section with its crowd, the car (plain and braking). Per frame: the sun with rays when the car
faces it and a light lens flare, red-and-white kerbs through the bends, white track-limit lines on the straights, a
darker racing line, skid marks in the braking zones, 150/100/50 braking boards, gravel traps on the outside of every
bend, tyre walls with red and white belts, catch fencing along the grandstand, the chequered start line, the car's
LED bar and rain light (blinking on the grass), brake bloom and heat haze. HUD: LAP n/2 and the race time at the top,
speed bottom left, the 8 sector bars bottom right (gold clean, red touched), the joystick bottom centre (its base
appears under the thumb anywhere below world y 477 since 31 Oct 2026, 250 above the world's bottom; 470 before).

## Sound cues

`racingSounds()` in `src/lib/fx/gameSounds.ts` (15 Nov 2026: this section described the first wiring). Recordings
(sound batch 6, `docs/sound-cues/batch6-sports-cards.md`): `racing.light` as each start light comes on and `racing.go`
at lights out (racingRev 2+; racingRev 1: the first throttle), the engine loops `racing.idle` on the grid and
`racing.drive` pitched by speed (0.7× at rest to 1.5× flat out), the kerb and grass loops `racing.kerb` /
`racing.grassLoop`, `racing.squeal` in a hard corner (at most once in 1.5 s), `racing.wall` (with the `impact` haptic),
`racing.lap`, and `racing.finish` with the crowd's `racing.roar`. Still on the library: `racing.sector` (`arc_retro_coin`)
and `racing.grass` (`arc_bounce`, only while the grass loop has no file).

## Assumptions and decisions

- Clean sectors: the lap has 4 sectors, so the race has 8 sector passes at 3.75 each, integer `floor(30 × clean ÷ 8)`.
- "Contact" is a wheel past the kerb (grass or gravel) or the tyre wall; the kerbs count as track.
- Every circuit carries two hairpins (the brief's "a hairpin or two"), so all circuits take about as long and one par
  fits them.
- The race starts from a standstill with no lights countdown (the round intro is the countdown). racingRev 2 adds
  the F1 lights (below).
- The elevation is display only; hills do not change speed.
- Desktop keys: arrows / WASD give full-lock steer and full throttle / brake through the same payloads.
- The intro still is the tile view (`paintRacingTile`) on a fixed 200 px canvas.

## Art that would benefit from proper artwork

The car (a hand-drawn graphite GT rear view), the grandstand and crowd, the trees, the braking boards and the tyre
walls are vector drawings; a painted car sprite (with real sunset reflections and LED detail), photographic hills and
grandstand textures, and proper tree sprites would lift it most. The lens flare and heat haze are simple shapes.

## racingRev 2 (31 Oct 2026): the lights start and the softer joystick

Joe's notes after his iPhone 11 tests. The parts and their maximums are unchanged (distance 140, clean sectors 30,
finish 10, speed 20 = 200); the circuit, the physics and the scoring lines are racingRev 1's. Rooms and practice deal
`RACING_REV_DEALT` = 2 from its own proved deal (`src/lib/duel/racingDealV2.server.ts`); racingRev 1 rounds (and the
first deal, `racingDeal.server.ts`, byte-identical) replay exactly as before (racing-check's legacy section replays 36
runs recorded on main b154694: `scripts/fixtures/racing-v1-legacy.json.gz`, `scripts/racing-legacy-record.ts`).

### The start (sim, racingRev 2 only)

- The car sits on its grid box at the start line. Light k (1…5) comes on at tick 30 + 60 × (k − 1)
  (`RACING_V2_LIGHT0`, `RACING_V2_LIGHT_GAP`): one a second, with a large 5-4-3-2-1 over the scene; all five go out at
  tick 330 (`RACING_V2_GO`) and "GO" shows for a second. The sim tick runs throughout (the HUD timer and the round
  clock move), but until lights out the car cannot move whatever is held: the held stick is stored and inputs count
  as played (a run that only touched the stick during the lights scores 1), the wheels turn, and the throttle held
  through the lights leaves on the first tick after (`racingStep` returns before the physics while `tick <= GO`).
- The race clock (the HUD's time chip, the reveal's time and the speed part) runs from lights out
  (`racingRaceTicks`, `RESULT.raceTicks`); the race still lasts at most 90 s, so the whole run is 5.5 s longer
  (`RACING_V2_RUN_TICKS` = 5,730). The round's clock is 99 s (`RACING_TIME_MS`: the lights, the race and the usual
  3 s of slack; racingRev 1 runs still end at their own 90 s, as Tempo's and Gemstone's older rounds do).
- Sounds: `racing.light` as each light comes on (fallback `countdown_step`), `racing.go` on lights out
  (racingRev 1: the first throttle, as before).

### The joystick (less sensitive)

- **Sim (stamped):** the stick's steer goes through a dead zone of ±10 (`RACING_V2_DEAD`), then an expo curve
  (`racingV2SteerTarget`: u = the stick past the dead zone on 0…100, target = (u² + 100u) ÷ 200: half the gain at
  mid-stick, the same full lock at the end), and the front wheels (`state.wheel`, in the rev-2 checksum) move towards
  that target at most 8 a tick (`RACING_V2_WHEEL_RATE`: centre to full lock in about 0.2 s, lock to lock 0.4 s). The
  car steers by the wheels, not the raw stick. Full lock's authority is unchanged, so every bend balances at the same
  speed as on racingRev 1. Throttle and brake are unchanged.
- **Phone (input mapping):** full lock needs 64 world px of thumb travel across (`RACING_V2_STEER_R`; racingRev 1: 46),
  sent in steps of 5 with no dead zone of its own (the sim's applies); the throttle and brake keep 46 px and their
  small dead zone. The joystick's base is drawn wider than tall to match, with the dead zone shaded faintly.
- Keys: arrows / WASD send full lock, which the wheels reach at the smoothing rate.

### The look (display only, every revision)

- **The car turns:** as it yaws into a turn the rear face narrows and moves into the turn while the flank on the
  outside comes into view (`drawFlank`: the graphite side with the side window, the sunset along the shoulder, the
  rear tyre's wall and the front wheel at the far end turned with the steer), up to 30 % of the car's width at full
  lock and speed. The whole stays exactly the collision width (rule 3): the flank takes the width the rear face gives
  up. On racingRev 2 it follows the smoothed wheel; racingRev 1 shows the stick.
- **No dead strip, no side strips:** the world is 390 × 727 (was 720; the arena box's aspect at 414 × 896 with the
  iPhone's insets). Beyond the world's box the play screen shows the world's own view carried on: `racingAmbient` (the
  slot's moving layer, under the world canvas) draws `drawWorld` over the whole screen (sky mirrored past the edges, the
  hills, the road with its lines, kerbs and racing line, the grass, trees, tyre walls, grandstands and the start
  furniture; no car or HUD), and every world frame repaints it (`drawRacingPlay` → `repaintBeyond`), so it never lags
  the world at 60 Hz and the road runs to the screen's bottom and sides with no seam. It is the world's view, not a
  decorative fill, so it moves when the world does (also under reduced motion). `racingScene` is only the first paint
  (sky, fields, tarmac). The HUD panels keep their own light backing; nothing fades to black. The stick's touch area
  and resting place moved down with the world's bottom.
- racingRev 2 draws the grid box round the car and a five-light gantry over the road ahead (it recedes as the car
  leaves).

### The deal

`bun scripts/racing-deal.ts --rev=2` (the same candidate sequence and oracle, on racingRev 2: the oracle holds the
throttle through the lights and sends the stick whose expo target is the steer it wants, `racingV2StickFor`): **300
kept, 4 of the first 304 dropped** (the same four as racingRev 1: their oracle finish falls just past par).
`racingDealSeedV2(roomSeed) = RACING_DEAL_V2[roomSeed mod 300]`; `--rev=2 --check` proves the list. racing-check
replays 24 (all 300 with `CHECKS_FULL=1`) to exactly 200 through `replayRacingRun(…, 2)`; arcade-standard-check's
racing entry does the same.

### Measured targets (`bun scripts/racing-bands.ts`, racingRev 2)

**Par `RACING_V2_PAR_TICKS` = 4,854** race ticks from lights out (80.9 s): the near-perfect median below. The bots
steer through the same mapping (the stick for the wheel steer they want, aim error over the longer throw) and put the
throttle down a reaction time after lights out; the flawless level is the oracle.

Room seeds 0–59 (dealt seeds; score median, p10–p90; part medians; race time from lights out):

| Level | Score | Distance | Clean sectors | Finish | Speed | Finished | Race time (finishers) | Zeros |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 128 (122–134) | 116.5 | 11 | 0 | 0 | 0/60 | – | 0 |
| Average | 152 (146–157) | 131 | 20 | 0 | 0 | 2/60 | 88.1 s | 0 |
| Good | 179.5 (164–185) | 140 | 26 | 10 | 5 | 49/60 | 87.2 s | 0 |
| Great | 191.5 (185–196) | 140 | 30 | 10 | 13 | 60/60 | 83.9 s | 0 |
| Near-perfect | 198 (192–200) | 140 | 30 | 10 | 20 | 60/60 | 80.9 s | 0 |
| Elite | 200 (196–200) | 140 | 30 | 10 | 20 | 60/60 | 80.0 s | 0 |
| Flawless | 200 (200–200) | 140 | 30 | 10 | 20 | 60/60 | 77.5 s | 0 |
| Random | 19 (13–23) | 19 | 0 | 0 | 0 | 0/60 | – | 0 |

Room seeds 10000–10099 (dealt seeds):

| Level | Score | Finished | Race time |
| --- | --- | --- | --- |
| Weak | 129 (123–135) | 0/100 | – |
| Average | 150.5 (144–158) | 2/100 | 89.4 s |
| Good | 178.5 (164–185) | 87/100 | 87.6 s |
| Great | 190 (183–196) | 100/100 | 84.1 s |
| Near-perfect | 197 (192–200) | 100/100 | 81.5 s |
| Elite | 200 (196–200) | 100/100 | 80.5 s |
| Flawless | 200 (200–200) | 100/100 | 77.8 s |

The softer stick costs the lower levels a little (weak 131 → 128, average 155 → 152, good 182 → 179.5 on seeds 0–59:
the smoothing makes late corrections later, so a few more sectors are touched); great and above are unchanged, and the
par moves by 3.5 ticks.

### Decisions for Joe

- **Light timing:** the first light half a second after the run starts, one a second, out one second after the fifth
  (fixed, no random hold as in real F1: every player sees the same start). Jumping the start is impossible rather than
  penalised (the car simply cannot move).
- **Steering feel:** dead zone ±10 of 100, expo halving mid-stick gain, wheels at 8 a tick, 64 px for full lock. Each
  is one constant (sim stamped; the 64 px is the phone's).
- **The round clock** grows from 93 s to 99 s for every Apex round (rooms' timers); racingRev 1's runs keep 90 s.

## racingRev 3 (3 Nov 2026): the cornering

Joe's iPhone 11 video: on lap 2's first sharp corner he braked from 271 to about 184 km/h with the stick at full lock
and still ran wide onto the gravel, while gentler bends were fine at 170–210 at full lock; the only cue was the distance
boards; the gravel dropped him to about 100 km/h with a slow climb back; the car looked lopsided when turning; the
joystick covered the car. Rooms and practice deal `RACING_REV_DEALT` = 3 from its own proved deal
(`src/lib/duel/racingDealV3.server.ts`); racingRev 1 and 2 rounds replay and score exactly as before (racing-check
replays 36 racingRev 2 runs recorded on main 6326101, `scripts/fixtures/racing-v2-legacy.json.gz`,
`bun scripts/racing-legacy-record.ts --rev=2`, as well as racingRev 1's 36).

### Step 1: the cornering, measured (racingRev 2's physics, which racingRev 3 keeps)

- **Steering rate against speed:** full lock moves the car sideways 3,000 × v ÷ 3,072 units a tick (`racingSteerMove`):
  proportional to speed, so the heading it gives (sideways ÷ forward) is the same at every speed (0.977 at full lock:
  599 units a tick at 60 km/h, 1,500 at 150, 2,000 at 200, 3,000 at 300). Steering is **not** turned down at speed.
- **The curve's push** is 3,000 × c × v² ÷ (4 × 3,072²) a tick (`racingPush`: speed² × curvature), so full lock
  balances a bend of curvature c at 4 × top ÷ c (`racingBalanceSpeed`); past that the tyres let go and the car also
  slides out by 6 × the excess a tick. Because the push grows with speed² and the slide is steep, a corner's limit is a
  cliff: at 184 km/h a curvature-10 hairpin pushes the car out 4,917 units a tick net of full lock, so it leaves the
  tarmac from the centre line in 12 ticks (0.2 s); curvature 11 in 10 ticks.
- **Each corner's fastest full-lock speed** (`racingCornerLimit`: held at a steady speed from the centre line, steering
  just enough to hold the line and at most full lock, through the corner's real eased curvature, no wheel past the kerb;
  the same integer push and steer as the sim). Every circuit has the same set of bends; over racingRev 2's 300 dealt
  circuits:

  | Bend | Count | Full-lock balance | Fastest from the centre, median (min–max) | Length (segments) |
  | --- | --- | --- | --- | --- |
  | Hairpin, curvature 11 | 321 | 109 km/h | 119 (118–121) km/h | 30–37 |
  | Hairpin, curvature 10 | 279 | 120 km/h | 131 (129–133) km/h | 30–37 |
  | Corner, curvature 6 | 290 | 200 km/h | 212 (209–218) km/h | 34–55 |
  | Chicane, curvature 7 each way | 300 | 171 km/h | 217 (214–235) km/h | 34–41 |
  | Corner, curvature 5 | 311 | 240 km/h | 254 (251–261) km/h | 34–55 |
  | Corner, curvature 4; sweepers 1–2 | 899 | 300 km/h | flat out | 34–109 |

  The chicane's halves are short and the push swaps sides halfway, so the car drifts out and back: it goes well above
  its balance speed.
- **Verdict: by design, not a bug.** The code does what its comments and this page say (steering proportional to speed,
  the push to speed² × curvature, "so the tight corners need braking"). Joe's sharp corner fits a hairpin (110–130 km/h):
  at 184 km/h he was about 50 % over its limit, while his gentler bends (curvature 5–6, 210–260 km/h) held at 170–210.
  What was missing is a cue for how fast: the boards only say where to brake. A note for the stick: through the dead zone
  and expo (racingRev 2), three quarters of the steering throw gives a little over half the lock; full lock needs the thumb
  at the edge of the ring. So the steering is unchanged; racingRev 3 adds the signs, softens the gravel and re-fits the score.

### The changes (sim and score stamped; the look and the stick on every revision)

- **Advisory corner speed signs** (racingRev 3, display): before every corner slower than flat out (hairpins, the
  chicane, the curvature-5 and 6 corners) a round sign, white with a red ring and the speed in km/h, stands on the
  corner's outside 34 segments before its turn-in, ahead of the 150 / 100 / 50 boards (`racingCornerAdvice`, cached per
  circuit; the sign is the corner's `racingCornerLimit` rounded down to 10 km/h, `racingSignKmh`, so a car at the sign's
  speed holds the corner from the centre with full lock: racing-check drives every sign through the sim's step). On the
  rev-3 deal: hairpins 110–130, corners 200–260, chicanes 210–230.
- **Softer gravel** (racingRev 3, sim): on leaving the tarmac the car's speed is noted (`offFrom`); it slows at the same
  rate as before (1/22 a tick) but only to 65 % of that (`RACING_V3_OFF_KEEP`; never below racingRev 1's 105 km/h cap
  or the speed itself, `racingV3OffFloor`), where the throttle holds it (it cannot raise it); off the throttle the gravel
  drags as before. Back on the tarmac the throttle pulls twice as hard (`RACING_V3_RECOVER_MUL`) until the speed the car
  left at is regained (`rec`). Both fields are in the rev-3 checksum. From 271 km/h: 176 km/h on the gravel (racingRev 2:
  105).
- **The car turning** (display, every revision): the flank, side window and visible front wheel are gone; the car is one
  shape turned slightly into the turn about its centre (`RACING_CAR_TURN_MAX` 0.087 rad, about 5°, at full yaw), so it
  stays symmetrical, drawn about 5 % smaller at full yaw so the turned body is exactly the collision width
  (`racingCarTurnFit`, rule 3) and lifted so its lowest corner stays on the contact line.
- **The joystick** (display, every revision): a faint ring (no dark disc) and a 12 px knob (was 19), drawn where the thumb
  went down but never higher than 4 px clear of the car with the knob at full throttle (`RACING_STICK_DRAW_MIN_Y` 632) nor
  lower than 6 px above the world's bottom (`RACING_STICK_DRAW_MAX_Y` 675; the world ends above the home bar's strip), so
  it never covers the car or the road ahead. The thumb's mapping is unchanged (the touch area, the 64 px steering throw,
  the 46 px pedal throw): the drawn ring moves down, the thumb does not have to.

### The score (racingRev 3): pace and clean sectors

| Part | Max | How it pays |
| --- | --- | --- |
| Pace (core) | 160 | `stdLine(160, pace − 152.0 km/h, 69.5 km/h)`: the race's average speed on a straight line, 0 at 152 km/h, full at 221.5 km/h (`RACING_V3_PACE_ZERO` / `_FULL`, tenths of a km/h) |
| Clean sectors | 40 | 5 each of 8 sectors with no grass or wall contact |

The pace (`racingPace10`) is a finish's two laps over its race time from lights out, or the distance covered over the
whole 90 s. No finish or speed part: a finish is simply a higher pace. No input 0, any played run 1+.

**Core target.** The brief's targets (weak 30–60, average about 90, good 120–140, great about 160, near-perfect about 175,
elite 185–195, flawless 200) put the near-perfect level well under 200, so the core is not full at the near-perfect median
(the standard's usual rule, as the brief changes it) but at 221.5 km/h, a pace the oracle reaches on about 40 % of
candidate circuits; the deal keeps only circuits it does (`bun scripts/racing-deal.ts --rev=3`: 300 kept, 349 of the
first 649 dropped), so a perfect run is 200 on every dealt circuit through the server replay. The zero (152 km/h) and the
split (160 + 40) are the best straight-line fit to the targets over the bands below.

### Measured (`bun scripts/racing-bands.ts`, racingRev 3; dealt seeds; score median (p10–p90))

Room seeds 0–59, racingRev 2 → racingRev 3:

| Level | racingRev 2 | racingRev 3 | Pace | Clean sectors | Average km/h | Finished | Race time |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 128 | 38 (21–52) | 19 | 15 | 160.5 | 0/60 | – |
| Average | 152 | 97 (82–110) | 70.5 | 30 | 182.8 | 2/60 | 88.3 s |
| Good | 179.5 | 142 (131–154) | 109.5 | 35 | 199.7 | 58/60 | 86.0 s |
| Great | 191.5 | 165 (154–177) | 126.5 | 40 | 207.2 | 60/60 | 83.0 s |
| Near-perfect | 198 | 181.5 (176–191) | 142 | 40 | 213.9 | 60/60 | 80.4 s |
| Elite | 200 | 188.5 (181–200) | 149 | 40 | 216.9 | 60/60 | 79.3 s |
| Flawless | 200 | 200 (200–200) | 160 | 40 | 223.4 | 60/60 | 77.0 s |
| Random | 19 | 1 (1–1) | 0 | 0 | 27.5 | 0/60 | – |

Fresh room seeds 10000–10099 (racingRev 3): weak 37 (23–54), average 98.5 (85–112), good 144 (133–152), great 167
(157–176), near-perfect 183 (175–193), elite 190 (183–200), flawless 200 (200–200), random 1.

Medians rise weak < average < good < great < near < elite < flawless with gaps of 59, 45, 23, 16.5, 7 and 11.5.
**Misses against the brief:** near-perfect sits at 181.5–183 (target about 175) and good at 142–144 (target 120–140):
the near-perfect and elite bots drive within 3 km/h of each other here (corner shares 0.92 and 0.94), so no straight line
holds near-perfect at 175 and elite at 185+; the fit keeps elite in its range. The bots do not read the signs (each
level's corner judgement is its own share of the limit), so the bands measure the gravel and the score alone; a player
who uses the signs should drive nearer the top levels.

### The deal and the proofs

`bun scripts/racing-deal.ts --rev=3 [--check]`; racing-check sections 13–16 (racingRev 2's legacy runs, the rev-3 deal
and its oracle 200s, the gravel, the recovery and the signs, the parts and the replay); arcade-standard-check's racing
entry (rev 3: the pace line in tenths of a km/h, 5 a clean sector, perfect runs at 200 through the server replay);
racing-render-check draws racingRev 3 frames too; self-replay entry `racing/v3`; one racingRev 3 run appended to
`scripts/fixtures/replay-runs.json`. Screenshots: `screenshots/apex-cornering-nov-2026/`.

### Decisions for Joe

- The sign shows the corner's limit **from the centre line at a steady speed**, rounded down to 10 km/h; a driver on the
  outside line can go a little faster, one who arrives off-line slower. 300 km/h corners (flat out) get no sign.
- The gravel keeps 65 % (the brief's 60–70 %) and the recovery pulls twice as hard; both one constant.
- The score has no finish or speed part (the pace is the speed); the help says "Pace up to 160, Clean sectors up to 40".

## racingRev 4 (15 Nov 2026): three named circuits (the Sports overhaul)

A fresh layout per seed made every race a stranger; racingRev 4 races on three fixed, named circuits players can learn,
the seed picking which (`racingCircuitOf`: seed mod 3). Everything else is racingRev 3's: the car, the start, the
gravel, the signs, the score's two parts. A later level changes settings (gravel, run-off, signs), never which circuit a
seed deals.

| | Circuit | Character | Corners in lap order | Par pace (full) | Zero |
|---|---|---|---|---|---|
| 1 | Sunset Park | racingRev 3's own layout for `RACING_SUNSET_SEED` (the rev-3 deal's first seed) | 2 hairpins, a chicane, 3 corners, 2 sweepers | 221.5 km/h | 152.0 |
| 2 | Harbour Run | fast and flowing, long straights | sweeper, corner, sweeper, chicane, sweeper, hairpin, corner | 238.5 km/h | 169.0 |
| 3 | Ridge Loop | technical and hilly | hairpin, chicane, hairpin, corner, chicane, hairpin, corner, sweeper | 203.0 km/h | 133.5 |

- **Pace per circuit** (`RACING_V4_PACE`): each circuit's full pace sits just under its oracle's average (223.1, 238.9,
  203.4 km/h), with racingRev 3's 69.5 km/h spread down to the zero, so 200 is reachable on all three and a lap of each
  is worth the same. Clean sectors unchanged (5 each of 8).
- **The deal** (`racingDealV4.server.ts`, `bun scripts/racing-deal.ts --rev=4 [--check]`): 300 seeds, 100 on each
  circuit, each proved: the oracle replays through `replayRacingRun` to exactly 200 at or above its circuit's par.
- **racingRev 1–3** build their circuit from the seed exactly as before (`racingTrackFor(seed, rev)`); racing-check's
  legacy runs and deals are untouched.
- **Hills** (display only) are part of each circuit; on screen they are drawn at `HILL_K` 0.36 (was 0.5) to suit the
  lower chase camera.

Bands (`bun scripts/racing-bands.ts --seeds=30`, dealt seeds, through the server replay):

| Level | racingRev 3 | racingRev 4 |
|---|---|---|
| Weak | 36.5 | 37.5 |
| Average | 97 | 93.5 |
| Good | 141.5 | 131.5 |
| Great | 165 | 161 |
| Near-perfect | 182 | 179 |
| Elite | 188 | 184.5 |
| Flawless | 200 | 200 |

Ridge Loop pulls the middle levels down a little (its hairpins); the difficulty framework's tuning will set Normal's
elite average.

**The look** (display only, every revision): the chase camera moved closer and lower (`ZC` 1714 → 1270, `CH` 2200 →
1600), so the car is 1.35× larger, its contact line at row 563; the car is the rendered open prototype with Captain
Joulz at the wheel (`racingCar.renderer.ts`, sprites from `docs/design/game-art/sports/render_sports.py`: seven yaws,
lit, braking and a paint mask in one 466 × 329 box, 285 KB), each yaw drawn exactly the collision width (rule 3,
apex-overhaul-check); paints and ghosts tint the mask; the painted car is kept until the images arrive. The road has
an asphalt grain that flows with the car and the low sun's warm light across the ground; the lens flare is gone (no
glare). The HUD's chips are 30 px at 16 px, the speed 34 px; the circuit's name shows on the grid.

**The reveal's run summary** (`components/duel/summaries/RacingSummary.tsx`, `racingMap.ts`): the circuit from above,
its sectors green where driven clean (solid on both laps, lighter on one), red dots where the car went onto the grass
or gravel and red rings for the tyre wall; under it each lap's time, the average speed and "Clean sectors n of 8".

**The world at dusk** (second look pass, 15 Nov 2026; display only, every revision; the Neon Night unchanged, proved
pixel for pixel): the sky a deep violet through rose to a gold horizon; the low sun ahead as a soft disc with a halo
(no rays), between the far hills and the near tree line, its bearing taken against the heading smoothed over 140
segments either way, so it settles just off centre on the straights and swings through the corners; the far hills in
hazy rose, the near ridge and roadside trees as dark silhouettes with a warm rim; darker dusk grass, gravel and
asphalt; a warm sheen up the road towards the sun; the car's long soft shadow towards the camera. All painted: no
image budget used beyond the car's 285 KB.

## Levels (stage 3, 16 Nov 2026)

racingRev 4 at Easy, Hard and Expert (the difficulty framework, docs/design/difficulty/README.md). Normal is racingRev 4
byte for byte: no `level` or `racingLevel` field, the same deal draw, the same state, checksum and pixels. Each other
level's settings are in `GAME_LEVELS.racing` (src/lib/levels/gameLevels.ts) and are stamped on the dealt puzzle as
`racingLevel`; the sim carries them in its state (`lv`, in the checksum) and the server replay reads the stored copy
(`replayRacingRun(seed, raw, rev, puzzle.racingLevel)`), never the registry. Older stamps ignore the field.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Gravel keeps | 80 % | 65 % | 60 % | 50 % |
| Tarmac / kerb / wall (lateral units) | 75366 / 83558 / 140902 | 65536 / 73728 / 131072 | 65536 / 73728 / 108134 | 65536 / 73728 / 108134 |
| Hairpins | the circuit's | the circuit's | the circuit's | every peak +2 on Sunset Park and Harbour Run; Ridge Loop's own (`tightBy` [2, 2, 0]) |
| Full pace (Sunset / Harbour / Ridge, tenths of km/h) | 1920 / 2055 / 1750 | 2215 / 2385 / 2030 | 2215 / 2385 / 2030 | 2175 / 2352 / 1964 (the oracle's on the tighter hairpins) |
| Pace spread (full − zero) | 695 | 695 | 320 | 250 |
| Aids (display) | signs, boards, painted braking points | signs, boards, racing line | as Normal | signs only (no boards, racing line or skid marks) |

The pace line is the step for strong drivers: on Easy, Normal and Hard the oracle drives the same line, so the gravel and
walls only touch drivers who leave the tarmac (the elite bots hardly do). A narrower spread makes each km/h short of par
cost more, 200 still at the par pace. Easy's lower par gives an average driver a real shot at a star.

Deals: `bun scripts/racing-deal.ts --rev=4 --level=easy|hard|expert [--check]` writes `racingDealV4Easy/Hard/Expert.server.ts`,
100 seeds a circuit, each proved by the oracle on the level's sim to exactly 200 through the server replay (0 dropped on each;
a racingRev 4 seed only picks the circuit, so the lists equal Normal's). Text: the intro line and the "?" help note come from
`src/lib/levels/levelNotes.ts`. Challenges stay Normal (the framework completes them on a Normal run only). Measured with
`bun scripts/racing-levels-bands.ts` (the skill-band bots on dealt puzzles, graded through gradeAnswer; `--expert-seeds=N`
lists Expert seeds with the elite bot's score) and `bun scripts/level-tune.ts racing --level=all`. Proved by
racing-levels-check.

**Ridge Loop on Expert (Joe, 16 Nov 2026):** no bot finished Ridge Loop's tightened hairpins on Expert, so Expert keeps
Ridge Loop's own hairpins (`tightBy`, one entry per circuit, in place of `tight`; the sim reads it through
`racingTightFor`, and it is in the checksum when present). Its gravel, walls, missing aids, par pace (1964, the oracle's
on the tighter hairpins, so a little easier to reach) and spread are unchanged. The Expert deal re-proved: all 300 seeds
reach 200 through the server replay with the new settings (0 dropped).

## D6 levels (27 Nov 2026)

Measured with the ladder tool (`scripts/d6-ladder.ts`: the average player, and the realistic elite held to HUMAN_LIMITS,
on 96 room deals a level). The figures are a report, not a target: a person playtests the levels and Joe tunes them in
a later scoring session (Joe, 27 Nov 2026). What the checks prove is that every deal at every level can be completed.

- **Normal stamp:** racingRev 5 (Normal: pace and clean sectors within the realistic elite's reach).
- **The lever:** the road's width: 130 / 100 (Normal) / 85 / 72 % of Normal's.
- **Average player, Easy / Normal / Hard / Expert:** 147 / 130 / 82 / 58.
- **The elite at 200:** 73 / 40 / 31 / 27 %.
- **The level lines:** a racingRev 5 round at a level shows D6's own line on the intro and the "?" help (`RACING_D6_NOTES`
  in `src/lib/levels/levelNotes.ts`: the narrower road, the gravel keeping 80 / 50 / 35 % of your speed); a racingRev 4
  round keeps its own (`LEVEL_NOTES.racing`).

Every older stamp, and every level round dealt before D6 (the era pin `d6PreLevels`), replays and scores exactly as
before. The level settings live in the sim and are mirrored in `src/lib/levels/gameLevels.ts`; D6's checks
(`d6-normal-stamps-check`, `d6-cards-levels-check`, `d6-sports-levels-check`, `d6-strategy-levels-check`) prove the
deals, the proofs and the mirror.

## racingRev 6: the agreed gameplay decisions (22 Dec 2026)

**Rooms deal racingRev 6** at every level (`docs/gameplay/games/racing.md`), on the seeds racingRev 5 was dealt. The three
circuits, the lights, the car, the kerbs, the gravel and the signs are unchanged: off the lane and without the push the car
drives tick for tick as on racingRev 5 (racing-v6-check). racingRev 1 to 5 replay and score exactly as before
(sports-six-legacy-check); the pin `racingPreAgreed` deals racingRev 5.

| Part        |     Max | How it pays                                                                         |
| ----------- | ------: | ----------------------------------------------------------------------------------- |
| Race (core) |     150 | 0 to 149 by course progress until the flag, 150 for finishing                       |
| Finish time |      50 | full at the circuit's target time, in a straight line to none at 90 s               |
| **Total**   | **200** | clean sectors, average speed, the lane and the push score nothing of their own       |

- **Ranking.** The score never rises with a later finish, so players rank by finish time; an unfinished race ranks by
  course progress. Two players at 200 are split by the room's own tie-break. Sector times show as each sector ends and on
  the results, as feedback.
- **Push-to-pass.** Once a race, on the pit straight (from the last corner of lap 1, or of lap 2 to the flag; never on the
  launch): two seconds of extra pull and a higher top speed. The PUSH button shows only while it can be used; the space bar
  does the same. It holds the throttle down itself, so the thumb can leave the stick, and braking ends it. It is an ordinary
  logged input (`RACING_INPUT_PUSH`).
- **The lanes.** One on each circuit, on both laps: Park cut (Sunset Park), Dockside lane (Harbour Run), Mountain tunnel
  (Ridge Loop). A lane is shorter than the road beside it but narrow, between a barrier and the tyre wall, with an open
  mouth to get in by and another to get out by. Brushing its sides costs a sixteenth of the speed once; the barrier's end
  costs a quarter.
- **Levels.** The road, gravel and aids are the D6 levels'. Hard and Expert's outer walls stand further out than on
  racingRev 5, since their lane would otherwise be narrower than a driver can hold. How the levels should differ beyond that
  is still open on the decision page.
- **Trial values**: all in `RACING_V6_TRIAL` (`src/lib/arcade/racing.ts`).

**Does the lane pay for its harder entry and exit?** The oracle's race time in seconds (`racing-v6-check`):

| Circuit     | Road, Easy to Hard | Lane | Lane and push | Road, Expert |  Lane | Lane and push |
| ----------- | -----------------: | ---: | ------------: | -----------: | ----: | ------------: |
| Sunset Park |               77.1 | 76.3 |          75.7 |         78.9 |  78.0 |          77.5 |
| Harbour Run |               72.0 | 71.2 |          70.7 |         73.0 |  72.3 |          71.7 |
| Ridge Loop  |               84.5 | 83.8 |          83.6 |         84.5 |  84.2 |          84.0 |

The elite bot under the human input limits (`scripts/racing-v6-bands.ts`, medians) gains 0.4 to 0.8 s from a lane at Normal
and 0.1 to 0.8 s at Hard; at Expert it gains 0.5 to 0.7 s on two circuits and loses 0.2 s in the Mountain tunnel, so that one
does not quite pay there. An average driver gains up to half a second or loses a little. Ridge Loop runs close to the clock:
only the elite bots finish it inside 90 s.

The recorded intro demo is racingRev 5's, so the intro shows its still until a racingRev 6 race is recorded.

## The 3D view and the steering schemes (Sports redesign, Dec 2026: no stamp)

The Sports gallery's Apex (`claude/sports-gallery-dec-2026`, round 2/3) changes no rule, generation, physics, timing or
scoring, so it has **no new stamp**: racingRev 5 stays the dealt stamp. What it adds is display and input mapping only:

- **The 3D view** (`src/lib/three/games/racing3d.ts`, its three-free layout `racing3dLayout.ts`, HUD
  `src/lib/arcade/racing3dHud.renderer.ts`) draws racingRev 5 rounds on devices whose 3D switch is on; the 2D renderer
  stays the fallback and draws every older stamp. The win and loss finishes play in the view after the sim has ended.
  Its lap is a closed display layout of the sim's circuit (the corners kept, the straights bent to close it, never
  crossing itself: `racing3dCircuits.data.ts`, Joe's review of #763); the sim's track, `s` and `x` are unchanged.
- **Tilt and two-thumb steering** (`src/lib/arcade/racingSteer.ts`, `src/puzzles/racingSteerLayer.tsx`, chosen per device
  in the game menu) send the joystick's own event (`RACING_INPUT_STICK`, steer `a` / pedal `b` in steps of 5), so the
  input log and the server replay are unchanged.

`three-racing-check` proves both: recorded runs replay with the view drawing and every score, tick and state equal to
`replayRacingRun`'s, and every scheme payload is a stick event inside `RACING_INPUT_RANGES`. The build notes and the
sheet against the gallery are `docs/sports-build/racing.md` and `racing-sheet.png`.
