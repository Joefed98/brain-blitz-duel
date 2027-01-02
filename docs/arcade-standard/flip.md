# Roofbound on the arcade scoring standard

## flipRev 19 (the lava sprint, 1 Jan 2027)

Joe played the prototype and passed it: a sprint through a lava cave, seen straight down a six-sided tunnel. The brief is the Roofbound
section and "After the clips" of [`races-final-dec31.md`](../build-dec-2026/races-final-dec31.md); the prototype, its clips and its players are in
[`clips-dec31/roofbound/`](../design/mockups-dec-2026/clips-dec31/roofbound/). It is a different game under the same name. Rooms deal **`flipRev 19`**
(`FLIP_REV_RACE`) at every level from its own proved deal. Deal pin `flipPreRace`. Rounds on flipRev 18 and before replay, score and draw as they did
(`flip-race-legacy-check`: 240 runs over eighteen older stamps, recorded before the sprint was built).

Sim `src/lib/arcade/flipRace.ts`, caves `flipRaceCourse.ts`, levels `flipRaceLevels.ts`, the tunnel's geometry and the finger's surface
`flipRaceView.ts`, the cave painter `flipRaceCave.renderer.ts` (one WebGL shader; plain 2D where there is none), everything else drawn in
`flipRace.renderer.ts`, stage `src/puzzles/flipRace.tsx`, server `src/lib/duel/flipRace.ts`.

| Part     | Max | How it pays                                                                                               |
| -------- | --: | --------------------------------------------------------------------------------------------------------- |
| Distance | 150 | all of it out of the cave; short of it, the share of the way run, 149 at most                              |
| Time     |  50 | only for a run that gets home: all 50 at the cave's proved best run or faster, in a straight line to none at 90 s |

**How he runs.** Everything is in one object, `FR_RUN`, and is the same at every level. Sixty ticks a second, whole numbers.

- **The ground carries him.** Rock, rough rock and crystal each have a speed, and he is drawn to the one he is on. A vein of crystal is dull where it
  begins and at its brightest 60 m on. Every clean second lifts what the ground carries by 0.3 m/s, to 6 m/s at most. No kick takes him over 42 m/s.
- **A leap** goes to the surface touched: 14 ticks next door, 20 two round, 27 right across. He loses a little speed in the air. A touch in mid-leap, or in
  the last third of a second of a stumble, is kept and happens the moment it can. Leave up to 5 ticks after running into a danger and it still counts.
- **The late leap.** Leave with 18 ticks or fewer to the danger and it pays 6 to 16 m/s, all of it from 7 ticks.
- **The crystal charge.** About 2.5 s of running on crystal fills it. A full charge stays, through ordinary leaps and through a stumble, until he leaps at cracked
  rock: the leap is a dash, the rock breaks, and the speed of it (+10 m/s) is held for 4 s. A part charge is lost in a stumble. Run into cracked rock on foot with a
  full charge and it breaks too, for no kick.
- **The slide.** Hold his own surface. At least 18 ticks; it builds no speed. The only way under a low bar without leaving the surface.
- **A stumble** is half a second at walking pace, 0.15 s more each time to 1.5 s, and then nothing touches him for 1.1 s. Where the danger is still
  long ahead of him it throws him to the nearest clear surface. He is never out.

**The caves.** Dealt whole from the seed and the level: seven kinds of stretch (open, spikes, low bars, a vault, falling rock, a flood of lava, a narrow way), one of
each in an order of its own, then more, never the same twice running and a vault at least every third. Seven dangers: spikes, lava, a wave of fire, boulders, a
surface walled off, cracked rock and low bars. Every danger lights the surface it is on before he gets there. One surface is always left open, or has only a low bar to slide under.
The last bit of a seed is the cave in a mirror.

| Level | Length | Rock | Crystal, dull to bright | Space between rows | Surfaces a row shuts |
| --- | --: | --: | --: | --: | --: |
| Easy | 2,300 m | 15.5 m/s | 20.5 to 34.5 m/s | 118% | 2 of 6 |
| Normal | 2,420 m | 17 m/s | 23 to 38 m/s | 100% | 3 |
| Hard | 2,500 m | 18 m/s | 24.5 to 40.5 m/s | 96% | 3 |
| Expert | 2,560 m | 19 m/s | 26 to 43 m/s | 92% | 4 |

**The proved deal.** `bun scripts/flip-race-deal.ts`: 120 caves a level, each dealt either way round (`src/lib/duel/flipDealV19.server.ts`), each with the fastest run a
wide search finds through the real controls. A cave is kept only if that run is home with 12 s or more to spare and scores exactly 200, unflagged, through the
server's replay, both ways round. The runs are kept (`scripts/fixtures/flip-race-best.json.gz`), and flip-race-check replays all 960 again. The best runs take 65.3 to 77.0 s on Easy, 67.1 to 75.8 s on Normal, 67.4 to 76.1 s on Hard and 66.5 to 75.4 s on Expert.

**Computer players**, 24 caves a level that are not in the deal (`bun scripts/flip-race/players.ts 24`). They use the real controls and see only the way ahead.
They differ in how far ahead they look, how late they dare leave, how much their thumbs slip and how often they lapse.

| Level | Player | Home | Time, mean (quickest to slowest) | To spare | Way run | Stumbles | Top speed | Leaps | Late leaps | Smashes | Slides |
| --- | --- | --: | --- | --: | --: | --: | --: | --: | --: | --: | --: |
| Easy | master | 24/24 | 73.0 s (67.8 to 77.6) | 17.0 s | 2,300 m | 0.0 | 42 m/s | 42 | 30 | 5.8 | 1.7 |
| Easy | good | 23/24 | 82.1 s (71.3 to 89.1) | 7.9 s | 2,297 m | 1.0 | 41 | 42 | 16 | 4.9 | 4.2 |
| Easy | beginner | 1/24 | 87.7 s | 2.3 s | 2,018 m | 1.0 | 36 | 27 | 7 | 2.2 | 5.1 |
| Normal | master | 24/24 | 73.4 s (68.9 to 76.7) | 16.6 s | 2,420 m | 0.0 | 42 | 47 | 35 | 6.1 | 4.2 |
| Normal | good | 23/24 | 82.1 s (73.7 to 88.5) | 7.9 s | 2,408 m | 1.0 | 42 | 49 | 19 | 4.6 | 5.5 |
| Normal | beginner | 0/24 | – | – | 2,066 m | 1.3 | 38 | 33 | 11 | 2.0 | 6.4 |
| Hard | master | 24/24 | 73.6 s (69.5 to 77.8) | 16.4 s | 2,500 m | 0.0 | 43 | 49 | 38 | 6.3 | 4.5 |
| Hard | good | 21/24 | 80.2 s (73.1 to 89.7) | 9.8 s | 2,487 m | 0.8 | 42 | 50 | 21 | 5.0 | 5.9 |
| Hard | beginner | 1/24 | 89.7 s | 0.3 s | 2,126 m | 1.4 | 40 | 35 | 12 | 1.9 | 6.9 |
| Expert | master | 24/24 | 74.0 s (69.4 to 77.6) | 16.0 s | 2,560 m | 0.0 | 43 | 51 | 41 | 6.7 | 5.2 |
| Expert | good | 21/24 | 84.3 s (77.7 to 89.4) | 5.7 s | 2,551 m | 1.6 | 43 | 54 | 24 | 5.3 | 6.9 |
| Expert | beginner | 1/24 | 88.6 s | 1.4 s | 2,196 m | 1.3 | 40 | 38 | 14 | 2.1 | 7.3 |

The time and the time to spare are of the runs that got home.

**What each skill is worth** to the master on Normal (73.4 s with everything): without the late leap 78.9 s, without planning for the charge 78.5 s, without the slide
79.2 s, and keeping off crystal 82.6 s.

**Beside the prototype** ([the sheet](../design/roofbound-sprint-jan-2027/beside-the-prototype.jpg), 375 × 667 and 390 × 844). The cave, its materials, the dangers and the
Captain are the prototype's. What is different:

- A full charge stays until he leaps at cracked rock (Joe's one change), and the ring round him says how full it is; the prototype had none.
- His speed stands at the top of the cave, with a small track and flag under it. The header shows the score in practice, and the strip with everyone on it in a room; the
  prototype's header had the track alone.
- "Last stride" shows the moment a late leap pays. Crystal goes from dull to bright along a vein, and is white hot under a dash.
- Cracked rock glows blue when the charge is full. Low bars have yellow arrows pointing down the tunnel.
- He is a little larger, and on the two side walls his heels can touch the screen's edge.
- Home is the day outside the cave, with his time; out of time is the cave going dark, with how far he got.

Check: `flip-race-check` (rooms and pin; 200 on every dealt cave, both ways round; whole numbers and determinism; the caves' variety; a finger anywhere gives the surface
under it; the three skills; the kept charge; stumbles; the score; the art's bounds). `flip-race-legacy-check` and the older stamps' own checks keep what came before.

## flipRev 18 (the cave stands still, 30 Dec 2026)

Rooms dealt **`flipRev 18`** until 1 Jan 2027 (`FLIP_REV_STEADY`, `CV_STEADY`, `CAVE_STEADY_LEVELS`). Joe: "the wall-to-wall move does not read well and the game is
hard to understand and play." The picture rolled a quarter or half turn with every move, and seven gates showed at once. The forty
gates, the pairs, the surfaces and the score are flipRev 17's.

- **The picture never rolls.** He is seen to run up the walls and along the roof; the view only leans towards him, and a crossing leaves a
  trail of light.
- **A swipe goes to the wall it points at** (up is the roof), and a tap still goes straight across. The four arrow keys are the four walls.
- **The way through is lit,** blue for safe and gold for the gold landing, and his own wall is red when it is about to close. Only the next
  three gates show.
- **The first four gates, and the one after a crash,** show the move: a fingertip tapping or sliding, and an arrow at the wall (no words).
- **Forgiving:** spikes crash him after 4 ticks, so a late press still saves him, and an early one is kept 14 ticks (8 before).
- **A gentler start:** the simple gates come first at every level, and Normal has no rough, crumbling or mixed rock.

**The proof.** 120 seeds a level, built by `bun scripts/flip-steady-deal.ts` with their winning logs in `scripts/fixtures/flip18-deal-witness.json.gz`; every one is replayed through the server at exactly 200 by `action-feel-check`, and rounds on the stamps before replay to the same
run string, score and end state (`action-feel-legacy-check`). The pin `actionPreFeel` deals flipRev 17 as before.

## flipRev 17 (the paired gates, 26 Dec 2026)

Rooms, practice, rated play and the Daily deal **`flipRev 17`** (`FLIP_REV_PAIRS`, `src/lib/arcade/flipCave.ts`): flipRev 16's
cave, controls, surfaces, crashes and minute, with the twelve gold landings tied to the gate behind each. The outside review
(`docs/design/roster-review-dec26/`, Joe's call: "pair gates so taking gold changes the next approach wall") found that one safe
cadence cleared all forty gates and the ten paying gold landings hardly mattered. flipRev 16 and before deal (`flipPrePairs` and
the earlier pins), replay and score exactly as they did. The new values are in `CVP` and `CAVE_LEVELS` (`pairMix`, `turnRows`).

- **The pair:** each gate with a gold landing is followed by a gate tied to it. Left alone, that gate is one long wall open from end
  to end. Touch the gold and it turns at once: the open wall shuts, another opens in each of its rows (two; three on Expert), and
  the last row opens on a second gold landing.
- **A crash** at the first gate, before he is clear of it, turns the next one back, so nobody is carried into a gate he can't read.
- **Score:** Clean gates 120 (3 each) and Gold landings 80 (4 each in a clean gate; twenty of the twenty-four pay). The safe way
  through is worth 120 and no more.

| Level | Plain gates (16): row, lava, two rows, three rows, bed, crumbling | A turned gate |
|---|---|---|
| Easy | 9, 5, 2, 0, 0, 0 | two rows |
| Normal | 3, 2, 5, 0, 3, 3 | two rows |
| Hard | 1, 2, 4, 4, 3, 2 | two rows |
| Expert | 0, 1, 3, 6, 3, 3 | three rows |

- **The deal** (`scripts/flip-pairs-deal.ts`, `src/lib/duel/flipDealV17.server.ts`, 200 seeds a level): courses a planned run clears with
  every gate clean and all twenty-four golds for exactly 200 through the server's grade, on flipRev 16's room and spacing, which
  can also be run clean leaving every gold alone, and which can still be run clean after a crash at any gate.
- **On screen:** the signed cave. The renderers read the turned gate from the state, so its spikes, ways and gold are drawn where they
  hurt and pay, on the 2D and the 3D cave.
- **Checks:** flip-pairs-check (flip-cave-check keeps flipRev 16). Bands: `bun scripts/flip-cave-bands.ts --rev=17`.

Median scores of the simulated players (24 courses a level; clean gates and gold landings in brackets):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless | Good, never gold | A tap every 0.2 s |
|---|---|---|---|---|---|---|---|---|---|
| Easy | 121 (37, 2) | 146 (38, 8) | 176 (39, 16) | 200 (40, 22) | 200 (40, 24) | 200 (40, 24) | 200 (40, 24) | 120 (40, 0) | 28 (8, 1) |
| Normal | 108 (35, 2) | 135 (36, 7) | 162 (38, 14) | 197 (40, 22) | 200 (40, 24) | 200 (40, 24) | 200 (40, 24) | 117 (39, 0) | 22 (5, 1) |
| Hard | 103 (33, 2) | 123 (35, 6) | 168 (38, 14) | 194 (39, 20) | 197 (39, 24) | 200 (40, 24) | 200 (40, 24) | 117 (39, 0) | 10 (2, 1) |
| Expert | 93 (30, 1) | 118 (33, 5) | 158 (36, 13) | 188 (38, 20) | 197 (39, 24) | 200 (40, 24) | 200 (40, 24) | 114 (38, 0) | 13 (3, 1) |

## flipRev 16 (the cave of forty gates, 22 Dec 2026)

Rooms, practice, rated play and the Daily dealt **`flipRev 16`** until 26 Dec 2026 (`FLIP_REV_CAVE`, `src/lib/arcade/flipCave.ts`), built from
`docs/gameplay/games/flip.md`. Perfect landings, double flips, the paid flow streak and clean time are gone. Older stamps
deal (`flipPreCave` and the earlier pins), replay and score exactly as before. All the trial values are in `CV` and
`CAVE_LEVELS`.

- **The course:** one steady speed, so a place along the cave is a tick and everyone meets every gate on the same one. Forty
  gates, drawn from the seed: rows of spikes, lava on the floor, two or three rows with a change of wall inside, beds of
  spikes on every wall, and crumbling stretches. Every ten gates hold three with a **gold landing**: a second, harder way
  through between two rows of spikes, beside a wall that is open all the way.
- **The controls:** a tap crosses to the opposite wall, a swipe to the next one round. A press in the last 8 ticks of a
  crossing is used on the landing.
- **The surface he jumps from** sets the crossing: stone 19 ticks, crystal 10, rough rock 38. Crumbling rock breaks on the
  46th tick underfoot. In the air everything passes under him; he touches a wall for the first and last 4 ticks of a
  crossing (2 on crystal).
- **A crash** loses that gate, breaks the streak (feedback only) and carries him for 24 ticks to a wall that is open at the
  next gate. Nobody is out. A gate settles on its last tick; the fortieth ends the run, always before the buzzer.
- **Score:** Clean gates 160 (4 each) and Gold landings 40 (4 each in a clean gate; ten of the twelve pay).

| Level | A row | Two walls clear | Plain gates: row, lava, two rows, three rows, bed, crumbling | A gold landing (stone, crystal) |
|---|---|---|---|---|
| Easy | 10 ticks | every gate | 16, 6, 6, 0, 0, 0 | 44, 32 ticks |
| Normal | 12 | 20 % | 8, 4, 8, 0, 4, 4 | 34, 24 |
| Hard | 13 | never | 3, 3, 7, 7, 4, 4 | 30, 21 |
| Expert | 14 | never | 0, 2, 6, 12, 4, 4 | 27, 19 |

- **The deal** (`scripts/flip-cave-deal.ts`, `src/lib/duel/flipDealV16.server.ts`): courses on which a planned run
  (`scripts/flip-cave-oracle.ts`) clears every gate and all twelve gold landings for exactly 200 through the server's grade,
  each crossing with at least 11, 9, 7 or 5 ticks in a row to start on (Easy to Expert) and 10 ticks or more between
  presses, and which can still be run clean after a crash on any tick of any gate.
- **On screen:** the shipped cave with the surfaces and gold painted plainly until the look is built. Three to four gates
  are in view. Other players’ ghosts are not shown on this stamp: their place on the walls would give the way through away.
- **Checks:** flip-cave-check. Bands: `scripts/flip-cave-bands.ts`.

Median scores of the simulated players (24 courses a level; clean gates and gold landings in brackets):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless | A tap every 0.2 s |
|---|---|---|---|---|---|---|---|---|
| Easy | 156 (38, 1) | 172 (39, 5) | 188 (39, 8) | 200 (40, 11) | 200 (40, 12) | 200 (40, 12) | 200 (40, 12) | 56 (13, 1) |
| Normal | 136 (34, 1) | 160 (36, 4) | 180 (37, 7) | 196 (39, 10) | 200 (40, 12) | 200 (40, 12) | 200 (40, 12) | 48 (10, 1) |
| Hard | 120 (29, 1) | 144 (33, 3) | 172 (37, 7) | 192 (39, 10) | 200 (40, 12) | 200 (40, 12) | 200 (40, 12) | 20 (5, 1) |
| Expert | 112 (27, 1) | 132 (31, 2) | 164 (35, 6) | 188 (38, 10) | 196 (39, 12) | 200 (40, 12) | 200 (40, 12) | 24 (4, 1) |

## Levels (D5, 23 Nov 2026): flipRev 14, the running speed

Normal stays **flipRev 13** exactly (no refit: the realistic elite already reaches 200 on 59 % of Normal runs). Easy, Hard
and Expert deal **`flipRev 14`** (`FLIP_REV_LADDER`) with the puzzle's `level`, from their own proved deals
(`src/lib/duel/flipLadderDeals.server.ts`). The lever is the running speed: each level builds its courses on its own start
speed, top speed and moving-spike start, its sweet spots, its crash cost and its own full lines (`FLIP_V14_LEVEL_RULES`,
frozen with the sim; `GAME_LEVELS.flip` mirrors it). States carry `lvl` and `ladder: 1` (folded into the checkpoint
checksum after `lvl`), so a flipRev 13 level round keeps `FLIP_LEVEL_RULES` and replays exactly as before
(`scripts/fixtures/flip-ladder-legacy.json.gz`, 114 runs at every level recorded before the change, and D5's levels
fixture). Grace holds at every level; the parts are flipRev 13's four (200). Checks written for flipRev 13's levels pin
`flipPreLadder` (`pinFlipPreLadder`). Code: `flipGameFor(14, level)` / `flipLadderGameAt`, `flipCourseV8(seed, level, true)`
(cached apart), `flipCrashCost` and `flipGraceSpecOf` (`flipLadderSpecOf`) read the ladder's table on a `ladder` state;
`replayFlipRun(seed, raw, 14, level)`; `prepareFlipCourse` builds a flipRev 14 course while the intro is up.

| | Easy | Normal (flipRev 13) | Hard | Expert |
| --- | --- | --- | --- | --- |
| Start → top speed (px a tick) | **3 → 7** | 4 → 10 | **5.5 → 12** | **6.25 → 13** |
| Speed step (+0.35 px) | every 4 s | every 3 s | every 3 s | every 2.5 s |
| Moving spikes from | none | 12 s | 4 s | 2 s |
| Sweet spots | 8, 10 ticks wide | 8, 1 tick | 8, 1 tick | 10, 1 tick |
| A crash costs | 5 s | 10 s | 20 s | 25 s |
| Perfect landings full at | 3 | 5 | 5 | 5 |
| Clean time / double flips / flow streak full at | 55 s / 8 / 50 | the same | the same | the same |

**Against the spec** (difficulty-spec.md "Roofbound", the ladder test decides): Easy is the spec's. Hard is the spec's but
its perfect landings fill at 5, not 7 (the realistic elite landed 7 of the 8 one-tick spots on 4 % of runs). Expert starts
at 6.25 px a tick with moving spikes from 2 s, not 7 px and 1 s (the spec's own fallback figures): at 7 px and 1 s the
course builder fits no sweet spots on 2 of every 3 courses and the average player scored 17, a near cliff; its perfect
landings fill at 5, not 9 (at 9 no realistic elite run reached 200).

**The proof** (`bun scripts/flip-ladder-deal.ts [--check]`; witnesses `scripts/fixtures/flip-ladder-witness.json.gz`):
a course is dealt only when its witness held to Joe's human limits scores exactly 200 through the server replay, never
flagged, its taps at least 0.15 s apart, with a perfect landing to spare (`FLIP_LADDER_SPARE`: one more than the part
needs, so 200 never hangs on one exact landing). The witness is the planner held to the limits: the skill-band bot's
flawless level under HUMAN_LIMITS (the ladder's `proof` player), which plans its flips exactly on the sim but only over
the stretch of cave it has seen and reacted to (0.25 s after a hazard, moving spike or sweet spot comes into view, reading
a screen 0.15 s old); `scripts/flip-x200-plan.ts`, behind flipRev 13's level deals, plans the whole minute to the exact
tick. Kept of the 260 candidates (flipRev 13's: room seeds 0–59 and 10000–10199): **Easy 259, Hard 161, Expert 66**.

**Measured** (`bun scripts/d5-ladder-record.ts flip --deals=96`, `scripts/fixtures/d5-ladder-flip.json.gz`: real deals
0–95 at each level graded by the server; the ladder's average and realistic elite under HUMAN_LIMITS). Mean / median,
best tenth's lowest, share at 200; before = flipRev 13's levels (24 deals, `bun scripts/d5-ladder.ts flip --deals=24`):

| Level | Average before → after | Elite before → after |
| --- | --- | --- |
| Easy | 136.0 / 133 → **168.4 / 176**, p90 190 | 199.9, 96 % → **199.9 / 200, 98 %** |
| Normal (unchanged) | 107.9 / 109 → **109.0 / 110** (96 deals) | 194.4, 58 % → **194.5 / 200, 59 %** |
| Hard | 60.6 / 53 → **69.6 / 81**, p90 120 | 174.6, 4 % → **188.5 / 188, 49 %** |
| Expert | 43.2 / 28 → **26.2 / 19**, p90 41 | 166.3, 0 % → **184.2 / 188, 29 %** |

Joe's ladder test passes: the average steps down 168.4 → 109.0 → 69.6 → 26.2 (none under 15) and the elite reaches 200
on 98 > 59 > 49 > 29 % of runs. On the dealt courses the flawless player at the limits scores 200 by construction (every
witness); over all 260 candidates it reached 200 on 259 / 215 / 106 (Easy, Hard, Expert) before the spare rule.

Checks: flip-ladder-check (~1 min: the legacy fixture, the stamp and pin, the rules as dealt and the registry, grace and
the clock, a sample of the dealt witnesses at 200 and re-played as the bot's run, `CHECKS_FULL=1` every witness and the
deal file rebuilt, the ladder test on the recorded table and a live re-play of it). The intro shows the level's still; no
demo needs recording (Normal's flipRev 13 demo is unchanged).

## flipRev 13 (15 Nov 2026, the Action overhaul): grace, a richer cave

Rooms deal **flipRev 13** (`FLIP_REV_GRACE`): flipRev 12's courses, hazards, sweet spots, double flips and flow streak
exactly, with two changes Joe asked for in the Action review (`docs/design/game-reviews/action.md`):

- **Grace: no crash ends the run.** A crash with a checkpoint's save in hand is saved as before; a crash with none
  respawns the runner on the spot (a second of shield, the runner blinking; the flow streak broken) and the run goes on to
  the clock. Every crash costs `FLIP_V13_CRASH_COST` (20 half seconds, 10 s) of clean time. Checkpoints are no longer
  drawn on flipRev 13 (every crash is caught, so they would mean nothing); the sim still passes them (its state and
  checksum keep flipRev 12's counters). States add `grace: 1` and `respawns`, folded into the checkpoint checksum last.
- **Normal retuned** (Joe found flipRev 12 too hard): clean time 100 is full at 55 s (`FLIP_V13_CORE_FULL` 110 half
  seconds; was the whole minute), perfect landings 60 are full at 5 of the 8 sweet spots (12 each, `FLIP_V13_SWEETS_FULL`;
  was all 8, 7.5 each); double flips 20 (full at 8) and the flow streak 20 (full at 50) are unchanged. The sweet spots
  stay (Joe: the scoring structure is reviewed with him after the overhauls).

Dealt from its own proved deal (`src/lib/duel/flipDealV13.server.ts`, `bun scripts/flip-deal.ts --rev=13 [--check]`):
all 260 stored witness routes take every flipRev 13 part's maximum and score exactly 200 through the server replay
(flipRev 12 left four out: they land 7 of the 8 sweet spots, which now is past the 5 needed). flipRev 1–12 replay and
score exactly as before; checks written for flipRev 12 pin it with `pinFlipPreGrace(true)` (deal pin `flipPreGrace`).

Medians (p10–p90) and means, paired on the first 40 dealt courses, server replay (`bun scripts/flip-rev13-bands.ts
--seeds=40`; the skill-band bots, whose elite level reacts in 145 ms, faster than the brief's 0.25 s human limit: the
difficulty framework's human-limited bot re-measures these in stage 3):

| Level | flipRev 12 median, mean | flipRev 13 median, mean | Crashes (13) |
|---|---|---|---|
| weak | 43.5, 39 | 60, 59.6 | 3.5 |
| average | 85.5, 86.4 | 110, 110.1 | 1 |
| good | 139.5, 130.1 | 140, 140.8 | 0 |
| great | 153, 139.6 | 163, 162.4 | 0 |
| near | 164, 166.2 | 180, 180.8 | 0 |
| elite | 185, 182.1 | 200, 198.1 | 0 |
| perfect | 200, 198.9 | 200, 199.8 | 0 |

**Display (flipRev 11–13, no stamp; the sim is untouched and collision stays along x; the materials pass of 15 Nov
2026, concept A):** the rock is faceted basalt from a cached tile (`paintFacetTile`, painted once per scale: each facet
lit from the upper left by its own tilt, crisp pale edges on its lit sides, dark seams on the rest), darkening into the
deep, with two channels of glossy molten lava (a charred crust, the molten body, a bright core and a sliding specular
streak; no halo); the surface the Captain runs on is a dressed basalt lip in three bevelled bands with chamfered block
joints, a crisp top edge and a molten seam under it; spikes are chunky two-faced obsidian (a hot lit face, a deep red
far face, a dark outline and a glassy streak), drawn 38 px tall inside the sim's exact x-span, with no glow; behind the
tunnel, angular rock shards in two parallax layers and a warm smoky haze (`drawTunnelShards`). The
setting evolves with the run (`flipCaveHeat`, from the tick, the same for everyone): deeper in, the rock warms, the lava
runs hotter, wider and brighter and the tunnel air takes more of its glow. Edge to edge (Joe, 15 Nov 2026): the rock
fades to the bedrock colour `FLIP_DEEP` at the world's top and bottom (48 px) and everything at its sides (14 px), and
the arena scene for flipRev 11–13 (`flipArenaSceneRich`, painted once per size) is that bedrock with faint joints and
specks, so the world meets the fill with no step or line. The intro still is the game's own art (ArtStill on flipRev 13).
The reveal no longer shows a "Bonuses" tile (the parts above it add up already); on flipRev 13 its first tile counts the
crashes.

### Stage 2: effects and reveal (15 Nov 2026, display only, no stamp)

Every effect on flipRev 11–13 is read from the sim's own state (`src/lib/arcade/flipFx.ts`: the take-off tick from the
arc timer, the landing tick from `land`, the crash from the shield), so a replay or a seek back draws what the live run
drew; the renderer draws them, `flipSounds` sounds them, nothing writes a state. A flip: a slight stretch along the arc
(`FLIP_STRETCH_Y` 0.07: at most 1.3 px past the runner's 32 × 36 box, inside the bounds rule's 2) and a two-frame trail.
A double flip: a gold ring at the runner (two on a triple). A landing: a dust puff at the landing spot, gold on a sweet
spot, with the PERFECT pop just ahead of the feet (`flipPerfectAt` on the flow revisions; earlier ones unchanged). The
flow counter rides over the runner's head ("×12"), swings round behind it in a flip, pops on each clean landing, turns
gold on every 10th and cracks and falls away when a streak of 3 or more breaks (the one per-canvas memory, the streak
before the break). A near miss (`flipNearMiss`): a flip off a surface with a spike's leading edge within 24 px of the box
ahead, or a landing with one's trailing edge within 24 px behind; never a crash; 0–7 a run on the bands' bots. A crash:
a white flash for 8 ticks, then the respawn blink. The end: BEST FLOW counting up under SURVIVED! over 800 ms; the stage
holds a survived run's answer 1.2 s (`flipEndHoldMs`). Sound slots: `flip.flipUp` / `flipDown`, `land`, `sweetGold`,
`flowTick`, `flowTen`, `flowBreak`, `nearMiss`, `respawn`, `flowCount` (docs/sound-cues/arcade-effects.md). flipRev 13's
world box is the 730 px cave (`flipWorldHFor`; until now the stage and replay boxed it at 620, shrinking the cave). No edge
glow (`ACTION_EDGELESS_GAMES`): the spec's `moment` hook `flipMoment` draws a gold rule under a banner moment and a ring at a
point one (a double flip's ring is the renderer's).

The answer reveal draws the run as a picture (`FlipRunPicture`, the definition's `RunPicture`, which ArcadeReveal draws through `GameRunPicture` in place of the stat tiles): the minute as
one strip of the cave with the best flow streak lit gold, perfect landings as gold diamonds, double flips as rings and
crashes as red marks, then clean time, perfect landings, double flips and best flow in big type. It replays the stored
log with the real sim (`flipRunTimeline`, the server replay's validated inputs); flip-overhaul-check section 9 proves its
moments are the server replay's. Earlier revisions keep their lines.

### Levels (15 Nov 2026, the difficulty framework: built)

Normal is flipRev 13 exactly (above). Easy, Hard and Expert are flipRev 13 with the puzzle's `level` (the deal stamps it;
the stamp stays 13): each deals from its own proved deal and builds its courses on its own rules
(`FLIP_LEVEL_RULES`, frozen with the sim; `GAME_LEVELS.flip` mirrors it for the phone). States carry `lvl` (1 / 3 / 4),
folded into the checkpoint checksum last. Grace holds at every level: no crash ends the run (a run with no input crashes
again and again and still lasts the minute, flip-levels-check). The parts are flipRev 13's (clean time 100, perfect
landings 60, double flips 20, flow streak 20 = 200); only perfect landings' "full at" count moves with the level.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Speed (1/256 px a tick: start, + 90 a step) | 1,024 | 1,024 | 1,280 | 1,408 |
| Speed step | every 4 s | every 3 s | every 3 s | every 2.5 s |
| Top speed | 2,048 | 2,560 | 3,072 | 3,328 |
| Moving spikes from | none | 12 s | 8 s | 5 s |
| Sweet spots | 8, 6 ticks wide | 8, 1 tick | 8, 1 tick | 10, 1 tick (between the old star seconds) |
| Perfect landings full at | 5 | 5 | 7 | 9 |
| Clean time a crash costs | 5 s | 10 s | 20 s | 25 s |

Code: `flipGameFor(rev, level)` / `flipGraceGameAt`, `flipCourseV8(seed, level)` (its own cache), `flipCrashCost`,
`flipGraceSpecOf`; every replay site passes `puzzleLevel(puzzle)` (grade.ts, the stage's `flipArtGameFor`, the reveal's
`replayFlipRun` and run picture `flipRunTimeline`, round replays). The help's "Levels:" line and the crash and sweet-spot
lines say what changes (instructions.ts).

**Proved deals** (`src/lib/duel/flipLevelDeals.server.ts`, `bun scripts/flip-level-deal.ts [--check]`; witnesses
`scripts/fixtures/flip-levels-witness.json.gz` planned on each level's course by `scripts/flip-x200-plan.ts`,
`--witness [--level=x] [--part=k/n] [--out=f]` then `--merge`): every candidate (flipRev 13's 260 tuning and fresh seeds)
whose witness takes every part's maximum on the level and scores exactly 200 through the server replay.
Kept: Easy 258, Hard 257, Expert 254 of the 260 (the rest: witnesses at 195–197, three Expert ones at 140).

**Measured** (`bun scripts/flip-skyline-levels-bands.ts flip --seeds=24`; real level deals graded by the server replay; mean /
median; every run finishes, grace). `limited` is the elite held to Joe's human limits
(`scripts/arcade-skill-bands/humanLimits.ts`: 250 ± 30 ms reactions, 150 ms finger lag, 15 ms timing, 2.5 px aim):

| Bot | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| weak | 111 / 110 | 57 / 46 | 25 / 12 | 9 / 7 |
| average | 137 / 133 | 107 / 109 | 62 / 53 | 47 / 28 |
| good | 171 / 164 | 145 / 146 | 133 / 139 | 119 / 132 |
| great | 188 / 200 | 165 / 164 | 152 / 152 | 142 / 153 |
| near-perfect | 196 / 200 | 184 / 188 | 171 / 173 | 164 / 166 |
| elite (145 ms) | 200 / 200 | 198 / 200 | 186 / 182 | 184 / 186 |
| **limited elite** | 200 / 200 | 183 / 188 | 163 / 165 | 159 / 160 |
| witness (planner) | 200 | 200 | 200 | 200 |

The shared tool, `bun scripts/level-tune.ts flip --level=all` (near-perfect / elite): Easy 196.5 / 200.0, Normal 181.1 / 197.1, Hard 170.9 / 187.1, Expert 160.8 / 184.5 (20 deals, every run finished).

Every step is harder for every bot. The human-limited elite never crashes on a planned course (it plans the windows
exactly), so above Normal its losses are perfect landings: that is why Hard and Expert ask for more of them (7 of 8, 9
of 10; a decision for Joe). Normal under human limits: 183 mean, 188 median, short of Joe's ~198 guide by its perfect
landings (3–4 of the 5); Normal is not changed here (Joe approved a Normal change for Iron Wall only). Expert boards for
Joe to play (the limited elite's best of the first 24 Expert deals; "well" on Expert here means 160+: clean time full,
double flips and flow full, 6+ of the 9 perfect landings): room seed n=1 (course 640114144) 173 (elite 186), n=10 (1208933397) 173 (200), n=12 (573075131) 173 (193), n=22 (596575428) 173 (180), n=7 (1271176014) 166 (186), n=8 (1276757712) 166 (200); its Expert mean is 159.

**For Joe's scoring review** (16 Nov 2026): Roofbound's Normal under human limits (the limited elite) scores 183 mean,
188 median, short of the ~198 guide; Normal is unchanged (High Rise's Normal, 123, is noted in skyline.md).

Build time (a course is built from the seed and proved in the sim): median about 110 ms on Normal, about 50 ms Easy,
200–250 ms Hard, 300–450 ms Expert on this machine, with a tail to several seconds where the builder re-rolls a course.
So RoundIntro builds the round's course while the intro is up (`prepareFlipCourse(seed, rev, level)`, every flipRev 13
level, rooms and practice; an async round's seed only arrives at its start, so it builds then, as Grappler's does), and
the round's own init is a cache hit. Display timing only: flip-levels-check proves the prepared course is the cached one
the init uses, that it equals a fresh build (a cache miss builds the same course and start state), that it builds
nothing for older stamps, and that the server's grade is the same warm or cold.

flip-levels-check (~50 s quick, `CHECKS_FULL=1` every dealt course and the deal file rebuilt byte for byte) proves
Normal's deals byte for byte and flipRev 10–13 runs recorded on de3bec96 (`scripts/fixtures/levels-action-legacy.json.gz`),
each level's rules and stamped settings, the 120 s rule, grace, 200 on every level's witnesses, and identical worlds.

## flipRev 12 (3 Nov 2026, the Action polish): the proved deal, a taller cave

Rooms deal **flipRev 12** (`FLIP_REV_DEAL`): flipRev 11's game exactly (the same sim, states, scoring and checksum;
`flipGameFor(12)` is `flipGameFor(11)`), dealt only on the courses whose stored witness route takes every part's maximum
and scores exactly 200 through the server replay. Joe's audit found 4 of the 260 witnesses land only 7 of the 8 sweet
spots (192), so a perfect run couldn't be proved to reach 200 there; those four courses are left out, and the deal is the
other 256 (`src/lib/duel/flipDeal.server.ts`, built by `bun scripts/flip-deal.ts [--check]`; left out: 1659033635,
1279332153, 1324153016, 1157431211). A room seed picks a course from the deal (`flipDealSeed`). flipRev 11 rounds replay as
before. `playRevOf` maps 12 to 11's play (`DEAL_REVS` in `scripts/scoring-targets-revs.ts`), so the band-era checks keep
proving the play they were written for. flip-deal-check proves the wiring, that the two stamps score and end identically
for bot runs at every level, the deal file byte for byte and every dealt course's witness at 200.

Parts, core target and play are flipRev 11's (below), so the medians are too: `bun scripts/arcade-skill-bands.ts flip
--rev=now --levels=all --seeds=60` gives 43 / 86 / 140 / 155 / 164 / 185 / 200 (weak → flawless; the tool's room seeds
include the four left-out courses, hence flawless's p10 of 198 there).

**Display (flipRev 11 and 12, no stamp: collision is along x and never reads a surface's y):** the cave is drawn 5/4 as
tall about its middle line (`FLIP_FLOW_VIEW_NUM` / `DEN` in `flipSurfaceBase`: 200 → 250, 260 → 325, 340 → 425 px of the
730 px world; 8/5 made a flip cross 47 px in a tick, over arcade-play-check's 40), the spikes and overhangs taller with it (30 and 46 px, their x-spans the sim's), a warm light round the
runner and a brighter backing in its box (the runner already fills its 24 × 28 collision box, which is unchanged, so it
is not drawn bigger), and the HUD is the Action HUD's chips (SCORE left; FLOW and, once ahead, BEST right).


Rooms deal **flipRev 11** since 3 Nov 2026 (`FLIP_REV_FLOW` in `src/lib/arcade/flip.ts`; Joe's arcade batch). flipRev 10
(29 Oct 2026, below) stays proved and replays exactly as before.

## flipRev 11 (3 Nov 2026): no star pickups, perfect landings, the flow streak

Play is flipRev 8's course, hazards, cave heights, speed zones, checkpoints and sweet spots, and its moves exactly: a
flipRev 10 log runs the same path on flipRev 11 tick for tick (side, arc, crashes, saves, double flips, sweet landings;
flip-rev11-check). Three changes, all gated on the state's `flow: 1` (states also carry `std: 1`), folded into the
checkpoint checksum last with the streak counters, so every flipRev 1–10 checksum is unchanged:

- **No star pickups.** The ten gold stars are not dealt into the state (`stars: []`; the course and its seeded stream are
  untouched, so every hazard and sweet spot sits where flipRev 10 has it). The four star trails stay as a faint guide
  (drawn at 40 %, their stars unlit) and are never taken (`trailGot` stays 0). Nothing scores for either.
- **The flow streak.** A **clean jump** is a flip that lands (its arc ends, `flipT` 1 → 0, with the run going on) with no
  crash saved between its take-off and its landing. Clean jumps in a row make the streak (`streak`); a crash a
  checkpoint saves (a stumble) sets it back to 0 and marks the flip in the air, if any, as not clean (`slip`, cleared at
  the next take-off); a crash that ends the run ends it (the jump in the air never lands). The run's longest streak is
  `bestStreak`. Everything it reads (take-off, landing, save) the sim already tracked; nothing new is seeded or placed by
  how a run goes.
- **The score** (below). The checkpoints still save one crash each (a second of shield, the run goes on).

### The parts (sum 200)

| Part | Max | How it counts |
|---|---|---|
| Clean time (core) | 100 | Half seconds lived less 40 (20 s) for each crash a checkpoint saved, never below 0, on a straight line: `stdLine(100, units, 120)`, full at the whole minute with no crash saved. |
| Perfect landings | 60 | 7.5 for each sweet landing (touching down with the runner's centre inside one of the 8 sweet spots, once per spot). |
| Double flips | 20 | 2.5 for each double flip (the sim's `combos`, as on flipRev 10), full at 8. |
| Flow streak | 20 | 0.4 for each clean jump in the run's longest streak, full at 50. |

Every part is floored (`stdLine`), so a run taking everything adds up to exactly 200. Anyone who plays scores at least 1;
a run with no input scores 0 (`stdTotal`). Earning a feature never costs core: perfect landings, double flips and the
streak are all taken on routes that last the minute with no save (256 of the 260 stored witness routes take every
part's maximum).

### Core target

Clean time has a fixed maximum (the full minute, 120 half seconds), so no near-perfect median is needed. Why the core
changed: on flipRev 10 the core was time survived and a saved crash cost nothing, so even a weak player (who lasts 48 s
on fresh seeds and has a save or two) scored 117–131. Clean time takes 20 s off for each crash saved (the flipRev 8 idea
of the survival pause, twice as long and read straight off `saves`), and the core is 100 of the 200, so the
precision features carry the top: a good player lasts the minute cleanly but lands one sweet spot in eight.

### The PERFECT pop-up (display only)

A sweet landing shows a small **PERFECT** at the runner's head (below it on the roof), bold neon orange with a
white-hot top and an ember foot, a soft orange glow and three short drips sliding off its foot, rising a few pixels and
gone in about 0.6 s (`molten` pops in the shared success layer, `ARCADE_FX_MOLTEN_MS`; `textOnly`, so no burst). The
strip itself glows orange for a moment and cools (no star of light). Reduced motion: no rise, the drips held still;
reduced effects: no glow. It is display only and applies to **every revision with sweet spots** (flipRev 8–11): until
3 Nov 2026 the moment was a "SWEET!" pop with a small burst and a white star glint. Its sound is the existing
`flip.sweetLanding` cue (`sfx_spark_chime.mp3`, the library recording), unchanged. No haptics.

### HUD

flipRev 11 shows "FLOW n" (the current streak) in the rock above the cave's top-left, with "BEST n" beside it once the
run's best is ahead of the current streak. There are no star counts (no stars are dealt; the reveal's star tile shows only
when a run has stars). The reveal's tiles: Survived / Crashed at, Perfect landings n / 8, Best streak, Features.

### The bot

`scripts/arcade-skill-bands/bots/flip.ts` on flipRev 11 (`init.flow`): no trail is chased (there is nothing to take; no
gold stars are dealt, so none is planned for either), and double flips are tried until 8 (flipRev 8–10: until 6 combo
points). Everything else (reactions, timing, sweet-spot aims by level) is unchanged.

### Skill bands (median, p10–p90; paired seeds, server replay; `bun scripts/flip-rev11-bands.ts`)

Fresh seeds n = 10000–10059:

| Level | flipRev 10 | flipRev 11 | Seconds lived | Saves | Lasted the minute | Clean half seconds | Perfect landings | Double flips | Best streak |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 131 (11–166) | 41 (8–85) | 51.25 | 1.5 | 21 / 60 | 39 | 0 | 1 | 23.5 |
| Average | 167.5 (116–174) | 90.5 (45–128) | 60 | 0.5 | 54 / 60 | 80 | 0 | 2 | 38.5 |
| Good | 175 (169–181) | 139 (110–155) | 60 | 0 | 58 / 60 | 120 | 1 | 7 | 49 |
| Great | 182 (175–187) | 153.5 (136–162) | 60 | 0 | 58 / 60 | 120 | 2 | 8 | 51.5 |
| Near-perfect | 189 (184–193) | 170 (155–185) | 60 | 0 | 60 / 60 | 120 | 4 | 8 | 53 |
| Elite | 194 (191–197) | 185 (170–192) | 60 | 0 | 60 / 60 | 120 | 6 | 10 | 55 |
| Flawless | 198 (195–200) | 200 (200–200) | 60 | 0 | 60 / 60 | 120 | 8 | 10.5 | 56 |

Tuning seeds n = 0–59:

| Level | flipRev 10 | flipRev 11 | Seconds lived | Saves | Lasted the minute | Clean half seconds | Perfect landings | Double flips | Best streak |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 117 (54–163) | 42.5 (10–76) | 44.55 | 1 | 13 / 60 | 39 | 0 | 0 | 23 |
| Average | 166 (122–171) | 86 (38–129) | 60 | 1 | 53 / 60 | 80 | 0 | 2 | 32.5 |
| Good | 175 (169–181) | 140 (100–153) | 60 | 0 | 58 / 60 | 120 | 1 | 7 | 47 |
| Great | 182 (176–188) | 154.5 (105–170) | 60 | 0 | 55 / 60 | 120 | 2 | 8 | 50 |
| Near-perfect | 189 (185–193) | 164 (153–185) | 60 | 0 | 60 / 60 | 120 | 3.5 | 8 | 52 |
| Elite | 194 (191–197) | 185 (177–199) | 60 | 0 | 60 / 60 | 120 | 6 | 10 | 55 |
| Flawless | 198 (196–200) | 200 (198–200) | 60 | 0 | 60 / 60 | 120 | 8 | 11 | 55 |

The band tool agrees (`bun scripts/arcade-skill-bands.ts flip --rev=now --levels=all --from=10000 --seeds=60`):
41 / 91 / 139 / 154 / 170 / 185 / 200. Against the targets (weak 30–60, average about 90, good 120–140, great about
160, near-perfect about 175, elite 185–195, flawless 200): weak, average, good, elite and flawless sit in their bands;
great (153.5) and near-perfect (170) sit a few points under theirs. Every gap between levels is at least 15 points.

### Decisions and assumptions

- **Clean time, not time survived, for the core** (20 s a save). A saved crash is the only stumble the sim knows; it now
  costs time again, as on flipRev 8 (10 s then, as a pause). Weak players separate (a save or two, and an earlier crash).
- **The core is 100, the features 100.** The bots good and up all last the minute cleanly, so the top levels can only be
  told apart by precision: perfect landings carry 60 (the strongest separator: 1, 2, 4, 6, 8 for good → flawless).
- **Double flips full at 8** (2.5 each): good players make 7, great and near 8, so they pay the middle; at 5 they were
  full for everyone from good up and great sat on good.
- **Flow streak = the longest streak, full at 50 clean jumps** (0.4 each): the bots' medians run 23.5 (weak) → 56
  (flawless). Counted in jumps, as the brief asks: a player can raise it by flipping more on safe stretches, which is
  real (and risky) play, and it is capped at 20 points.
- **A mid-air save spoils that jump; a save on a surface spoils none** (the next take-off starts clean). Recounted
  independently from every bot run in flip-rev11-check.
- **The PERFECT pop on every revision with sweet spots**: display only, so the old SWEET! burst goes everywhere.
- **No new seeded content**: the streak and perfect landings are counted from the player's moves; the room-identity
  module (`scripts/room-identity/flip.ts`) lists every hazard, sweet spot, trail, zone and checkpoint as it comes into
  view and proves idle, random, weak and elite logs meet the same course.
- **Intro demo**: stopped until one is recorded on flipRev 11 (the intro shows its still).

Checks: flip-rev11-check (legacy runs recorded on unmodified main 63261010, `scripts/flip-rev11-legacy.ts`; the same
moves as flipRev 10; the rules; the streak recount; perfect witnesses at 200; 14 stored flipRev 11 runs,
`--record`), arcade-standard-check (the entry `scripts/arcade-standard/flip.ts`), arcade-room-identity-check, the
self-replay entry `flip/rev11`. Shots: `bun scripts/shots/roofbound-rev11-shots.ts --url=<origin>`
(`screenshots/arcade-batch-nov-2026/roofbound-rev11-midrun.png`, `roofbound-rev11-perfect.png`).

---

## flipRev 10 (29 Oct 2026)

Rooms dealt **flipRev 10** until 3 Nov 2026 (`FLIP_REV_STD` in `src/lib/arcade/flip.ts`). Play is flipRev 9's, which is flipRev 8's
exactly: the same course, hazards, features, checkpoints and speed zones, so a flipRev 8 or 9 log replays tick for
tick to the same checkpoints (arcade-phone-notes-check replays the 12 stored flipRev 8 runs on flipRev 10). Only the
scoring changes. States carry `std: 1`, outside the checkpoint checksum, as flipRev 9's `lift` was. flipRev 8 and 9
rounds score exactly as before.

### The parts (sum 200)

| Part | Max | How it counts |
|---|---|---|
| Time survived (core) | 150 | Half seconds lived, straight line: `stdLine(150, halfSeconds, 120)`, 1.25 each, 150 at the full minute. |
| Gold stars | 15 | 1.5 each of the course's 10 gold stars (every flipRev 8 course has exactly 10; flip-x200-check). |
| Star trails | 15 | 3.75 each of the 4 trails, for a full trail (all 5 of its stars). |
| Sweet landings | 10 | 1.25 each of the 8 sweet spots (once per spot). |
| Double flips | 10 | 1 for each double flip (the sim's `combos`: every flip within 8 ticks of landing with a hazard close by, chained or not; a speed zone does not double it), up to 10. |

Lasting the minute, checkpoints and speed zones pay nothing of their own; there is no rising scale or skill pay and no
penalty. Every part is floored (`stdLine`), so a run taking everything adds up to exactly 200. Anyone who plays scores
at least 1; a run with no input scores 0 (`stdTotal`).

### Decisions where the brief left a choice

- **Core basis: half seconds** (120 in the minute), as the earlier revisions counted, so the help reads "150 at 120".
- **No pause after a save.** On flipRev 8/9 the survival count paused 10 s after a checkpoint's save. On flipRev 10 time
  survived is literal: the save still happens (a second of shield, the run goes on), and every tick lived counts. The
  sim still counts `lost` (it is in the checksum), but this revision's score never reads it. Effect: a saved crash costs
  no core points, which raises the lower levels' finish rate (average 23 of 30 runs last the minute).
- **Double flips: count, not chain points.** One point per double flip up to 10. The stored witness routes show ten or
  more double flips sit on a route that lasts the minute on 252 of 260 courses, so earning them never means giving up
  core.
- **Gold stars split over a fixed 10** (FLIP_STARS); every course carries 10.

### Core target

The core has a fixed maximum (the full minute), so no near-perfect median is needed for it. Measured anyway: the
near-perfect level's median core units on flipRev 10 are 120 half seconds (30 of 30 runs last the minute).
`FLIP_V10_BAND_CURVE = bandCurve([0, 120], [0, 150])` (LIVE_BANDS' curve; the help's good run, 100 points of core, is
80 half seconds).

### Perfect run

`scripts/arcade-standard/flip.ts` replays the stored witness routes (`scripts/fixtures/flip-x200-witness.json.gz`,
one per tuning and fresh room seed) through the server on flipRev 10. 252 of 260 take every gold star, trail and sweet
spot with at least ten double flips; each scores 200 (and one end state through the sim's own score function). The
other 8 were planned for flipRev 8, where combo points could stand in for a missed sweet spot or fewer double flips
(4 miss one sweet spot, 4 have 8–9 double flips); they score 198–199 on flipRev 10.

### Skill bands after (flipRev 10, 30 seeds, `--rev=now --levels=all --jobs=1`)

| Level | Median | p10–p90 | Runs lasting the minute |
|---|---|---|---|
| Weak | 117 | 105–164 | 9 / 30 |
| Average | 167 | 42–171 | 23 / 30 |
| Good | 175 | 153–181 | 27 / 30 |
| Great | 184 | 177–188 | 29 / 30 |
| Near-perfect | 189 | 184–193 | 30 / 30 |
| Elite | 195 | 192–197 | 30 / 30 |
| Flawless | 198 | 195–200 | 30 / 30 |

Medians rise at every level, with 5–6 point gaps between near-perfect, elite and flawless. No bot change was needed.
Scores run high below the top because the core is time survived and saved crashes no longer cost time; the brief asks
for no number targets.
