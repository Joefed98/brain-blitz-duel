# Swerve (`swerve`) on the arcade scoring standard: swerveRev 8

## swerveRev 8, levels that really differ (2 Jan 2027)

The ranked review (`docs/ranked-review-jan2/README.md`) found that the level changed little, and swerveRev 7 still had the fault: a good player scored
least on Easy and a beginner most on Expert. Every course was seven formations, and a harder level's faster engine carried the ship through the thicker
rock in the same time. Only `SVR_LEVELS_8` (`src/lib/arcade/swerveRaceLevels.ts`) and the number of formations are new. The ship, its controls, the reading, the
hits, the 90 seconds and the scoring are swerveRev 7's. Deal pin `swervePreLevels` deals swerveRev 7, whose rounds replay as before (`swerve-sight-check`,
`race-levels-legacy-swerve.json.gz`: 80 rounds recorded before this was written).

| Level | Formations | Course, about | Engine's top speed | Half a slot | Bends | Rock along the way, every | Clear round the way |
| --- | --: | --: | --: | --: | --: | --: | --: |
| Easy | 7 | 3,930 m | 33 m/s | 4.30 m | 80% | 56 m | 9.0 m |
| Normal | 7 | 4,400 m | 39 m/s | 3.45 m | 97% | 44 m | 7.6 m |
| Hard | 8 | 4,900 m | 43 m/s | 3.05 m | 103% | 38 m | 6.5 m |
| Expert | 9 | 5,410 m | 48 m/s | 2.75 m | 114% | 29 m | 5.8 m |

- **Longer, and more in it.** Hard has an eighth formation, needles or a ridge, and Expert a ninth as well, a well or a fork. They are dealt like the rest.
- **Easy is open**: wider slots, softer bends and more room round the way than any level before it.
- **The engine is a little quicker on each level**, so the ship never feels slower on a harder one. The length more than takes it back.
- **The proved best run**: 120 courses a level (`src/lib/duel/swerveDealV8.server.ts`, runs in `scripts/fixtures/swerve-levels-best.json.gz`), each at exactly
  200 through the server's replay. A harder level's best run may leave less of the clock: 12 s at least on Easy and Normal, 7 s on Hard, 4 s on
  Expert (43.8 to 77.6 s on Easy, 52.4 to 77.8 s on Normal, 59.3 to 82.7 s on Hard, 65.3 to 85.9 s on Expert).

**Computer players**, 20 dealt courses a level, scored as a room would, medians (`bun scripts/arcade-difficulty.ts swerve`):

| Level | Player | swerveRev 7 | Home | To spare | swerveRev 8 | Home | To spare |
|---|---|--:|--:|--:|--:|--:|--:|
| Easy | beginner | 80.5 | 0/20 | – | **100** | 0/20 | – |
| Easy | good | 141.5 | 6/20 | 8.1 s | **179** | 18/20 | 18.8 s |
| Easy | master | 188 | 20/20 | 16.9 s | **192.5** | 20/20 | 29.4 s |
| Normal | beginner | 85.5 | 0/20 | – | **93** | 0/20 | – |
| Normal | good | 156.5 | 12/20 | 6.3 s | **155.5** | 13/20 | 5.9 s |
| Normal | master | 186 | 20/20 | 15.5 s | **198.5** | 20/20 | 21.6 s |
| Hard | beginner | 86 | 0/20 | – | **87.5** | 0/20 | – |
| Hard | good | 142 | 6/20 | 7.2 s | **141.5** | 7/20 | 8.3 s |
| Hard | master | 184 | 20/20 | 14.7 s | **176.5** | 20/20 | 11.3 s |
| Expert | beginner | 93.5 | 0/20 | – | **78** | 0/20 | – |
| Expert | good | 146 | 7/20 | 5.2 s | **121** | 0/20 | – |
| Expert | master | 178 | 20/20 | 12.3 s | **165.5** | 15/20 | 5.6 s |

The ranked review's one-rule players on 16 dealt courses, Easy to Expert (on swerveRev 6, as the review measured them, in brackets): the good player who
never burns 134, 130, 118, 105 (130, 138, 129, 137), the engine on and the nose on the next ring 80, 87, 82, 71 (108, 94, 110, 102), the engine held
with no steering 48, 39, 36, 30 (32, 75, 51, 32). On the same courses the good player scores 166, 163, 140, 124.

**Where the levels miss their aim.** A master scores a little more on Normal (198.5) than on Easy (192.5). On Expert the good player does not get home
on any of the 20 courses, and the master gets home on 15. On Normal the good player who never burns is 33 behind the good player, where 40 was the aim.

Checks: `swerve-levels-check` (each level asks more than the one before, and all of swerve-race-check on swerveRev 8), `arcade-difficulty-check swerve`.

## swerveRev 7, made readable and tuned again (2 Jan 2027)

An independent review marked Swerve the weakest game on the Ranked roster, 5 out of 10: a player cannot see what they are doing. Joe: “Fix the reading
first … then re-tune so that a master who plans the burn reaches 185 to 200 and a beginner sits around 60 to 100, with the race rule unchanged.” The
courses, the controls, the clock, the hits and the scoring are swerveRev 6's. What is drawn is new, and so are the numbers the ship flies to. Deal pin
`swervePreSight` deals swerveRev 6. Its rounds replay, score and look as before (`swerve-sight-legacy-check`: 120 runs recorded before this was written).

**What can be read** (`src/lib/arcade/swerveRace.sight.ts`, drawn by `swerveRace.renderer.ts` and `swerverace3d.ts`; it reads the sim and never writes to it).

- **The flight path**, a blue line with a ring on its end: where the ship will be over the next 1.6 s with the thumbs as they are. It is the sim itself
  run on, not a drawing of it. Where it runs into rock it turns red with a cross on the end.
- **The turn being bought**, a gold line: adrift, and with the nose far enough off for a burn, the sim run on with the engine pressed now. Between it and
  the blue line the turn is filled in. It is red if that burn would end in rock.
- **The nose** is a short white needle on the ship. It says where the ship points and nothing about where it goes.
- **Rock in the way** of the lines, the next gap or the ship is thinned to a tenth, rim kept, over about a quarter of a second. Rock the ship is going
  to hit never is: it turns red.
- **The next gap** has the sim's own slot drawn round it from 190 m, with a sign for the move it takes. It lights up when the path runs through it, and
  is brightest when a flick now takes it.
- **A hit**: the rock that was hit stays red and the edges of the picture with it for as long as the ship is held, and a ring round the ship counts the hold down.
- **The controls** are two different things: a round stick that says Nose, with a small ship turning in it, and a square engine button that says Engine,
  with a flame that lights and the boost filling its edge. One word stands over the button for the one move that matters now: Roll or Flip at a gap,
  Burn when the gold line is clear, Boost when it is ready.

**What the ship flies to** (`SVR_FLY_7`; everything else is `SVR_FLY`'s).

| | swerveRev 6 | swerveRev 7 |
| --- | --: | --: |
| Engine's top speed, Easy / Normal / Hard / Expert | 45 / 53 / 58 / 65 m/s | 25 / 34 / 39 / 44 m/s |
| A flip close to rock | 24 m/s | 56 m/s |
| A roll close to rock | 15 m/s | 17 m/s |
| How close counts for both | 2.8 m | 3.3 m |
| The boost, over the engine's top speed | 30 m/s, 2.8 s | 60 m/s, 3.6 s |
| A burn | costs about 5% a radian | gives about 11% a radian |
| Pulling up to speed | 92 ticks | 120 ticks |
| Sliding sideways on the engine | | costs about twice as much |

Holding the engine down got a beginner three quarters of the way on swerveRev 6. Now the engine alone is slower and the clock has to be met with what is
earned: the burn, the flip and the boost.

**The proved best run.** 120 courses a level (`src/lib/duel/swerveDealV7.server.ts`, `bun scripts/swerve-race-deal.ts`), each with a stored run that
finishes with 12 s or more to spare and scores exactly 200, unflagged, through the server's replay (51.2 to 77.8 s on Easy, 54.3 to 77.6 s on Normal, 57.0 to 77.8 s on Hard, 56.5 to 78.0 s on Expert). The search looks less
far and wide than on swerveRev 6 (24 flights kept at a time, not 56): at 56 it flies with no mistake at all, about 11 s quicker
on Normal (8 courses), and the 50 for time was out of a person's reach. A player who beats the proved run has all 50.

**Computer players**, 20 dealt courses a level, scored as a room would (`bun scripts/swerve-race/players.ts 20`). The master and the good player keep a
little more room from rock than swerveRev 6's did (2.5 and 2.2 m from the ship's middle, 1.6 and 1.9 before), as a person who can see the line would. The beginner is the same.
Given swerveRev 6's room the master on Normal scored 187 where this one scored 194 (8 courses).

| Level | Player | Score, mean (range) | Home | Time, mean (quickest to slowest) | To spare | Way flown | Hits | Burns | Rolls | Flips | Boosts |
| --- | --- | --: | --: | --- | --: | --: | --: | --: | --: | --: | --: |
| Easy | master | **183** (145 to 200) | 19/20 | 71.3 s (56.0 to 89.8) | 18.7 s | 100% | 2.5 | 27.1 | 11.7 | 7.9 | 8.5 |
| Easy | good | **159** (114 to 200) | 13/20 | 80.6 s (72.5 to 88.5) | 9.4 s | 98% | 4.0 | 24.5 | 9.8 | 9.7 | 6.4 |
| Easy | beginner | **80** (69 to 97) | 0/20 | – | – | 54% | 7.6 | 9.6 | 11.7 | 0.0 | 3.1 |
| Normal | master | **187** (166 to 200) | 20/20 | 72.9 s (57.4 to 82.0) | 17.1 s | 100% | 3.2 | 28.8 | 13.5 | 9.2 | 10.2 |
| Normal | good | **151** (125 to 182) | 8/20 | 81.7 s (70.4 to 89.9) | 8.3 s | 97% | 4.8 | 27.1 | 12.1 | 11.6 | 8.0 |
| Normal | beginner | **83** (69 to 102) | 0/20 | – | – | 56% | 9.6 | 8.9 | 12.4 | 0.0 | 4.0 |
| Hard | master | **184** (142 to 200) | 19/20 | 74.0 s (56.8 to 82.5) | 16.0 s | 100% | 4.1 | 29.6 | 13.8 | 9.3 | 10.8 |
| Hard | good | **152** (113 to 192) | 10/20 | 80.9 s (69.6 to 89.7) | 9.1 s | 96% | 5.0 | 27.0 | 12.6 | 10.2 | 8.1 |
| Hard | beginner | **92** (70 to 108) | 0/20 | – | – | 62% | 10.6 | 10.6 | 12.8 | 0.0 | 4.8 |
| Expert | master | **181** (158 to 200) | 20/20 | 75.8 s (61.6 to 86.0) | 14.2 s | 100% | 4.1 | 29.9 | 14.2 | 9.6 | 11.2 |
| Expert | good | **147** (117 to 200) | 8/20 | 82.2 s (67.8 to 89.5) | 7.8 s | 94% | 6.0 | 25.7 | 12.1 | 10.8 | 8.3 |
| Expert | beginner | **91** (71 to 108) | 0/20 | – | – | 61% | 11.9 | 10.3 | 15.5 | 0.0 | 5.4 |

The time and the time to spare are of the runs that finished.

**What each skill is worth.** The master on Normal with one skill taken away (`bun scripts/swerve-race/players.ts 10 normal
master,master-burn,master-tricks,master-boost`).

| The master on Normal, 10 courses | Score | Home | Whole course at that pace | Costs |
| --- | --: | --: | --: | --: |
| with everything | 190 | 10/10 | 72.3 s | |
| never burns | 123 | 0/10 | 109.9 s | 37.6 s |
| never rolls or flips | 133 | 1/10 | 102.0 s | 29.7 s |
| never boosts | 156 | 7/10 | 88.7 s | 16.4 s |

Check: `swerve-sight-check` (the line is where the ship really goes, to the centimetre; looking changes nothing; what is thinned and what is not; the gap;
a hit; the controls' names; and all of swerve-race-check again on swerveRev 7, 200 on every dealt course included). `swerve-sight-legacy-check` keeps
swerveRev 6.

## swerveRev 6, the space race (31 Dec 2026)

Joe: “Swerve does not work as designed. It becomes a race, and the gun goes. The mechanics and physics should carry the game.” The brief is
[`races-final-dec31.md`](../build-dec-2026/races-final-dec31.md), the drawings Joe passed are in
[`mockups-dec-2026/races/swerve/`](../design/mockups-dec-2026/races/swerve/). It is a different game under the same name: a heavy ship seen
from behind, one engine, and deep space full of rock, against a 90 second clock. Rooms deal swerveRev 6 at every level from its own proved
deal. Deal pin `swervePreRace`. Unstamped rounds and rev 2 to 5 replay, score and draw as before (`swerve-race-legacy-check`: 152 runs recorded
before the race was built). Sim `src/lib/arcade/swerveRace.ts`, courses `swerveRaceCourse.ts`, levels `swerveRaceLevels.ts`, 2D and overlay
`swerveRace.renderer.ts`, 3D `src/lib/three/games/swerverace3d.ts`, stage `src/puzzles/swerveRace.tsx`.

| Part   | Max | How it pays                                                                                                    |
| ------ | --: | -------------------------------------------------------------------------------------------------------------- |
| Course | 150 | all of it at the finish ring; short of it, the share of the way flown, 149 at most                               |
| Time   |  50 | only for a finish: all 50 at the course's proved best run or faster, in a straight line to none at 90 s          |

**How it flies.** Everything is in one object, `SVR_FLY`, and is the same at every level.

- **The nose and the course are two things.** The left thumb holds the nose away from the course, up to 40° with the engine on and 135°
  adrift. The stick is eased (7 ticks), then the nose follows it through two eases of 15 ticks (9 adrift), so nothing the thumb does arrives at once.
- **Engine on**, the course comes round to the nose at a grip of 46 m/s²: at 53 m/s a full turn of the thumb is a wide arc. Sliding sideways
  on the engine scrubs speed.
- **Engine off**, the course and the speed stay as they were and the nose swings free.
- **The flip and burn.** Adrift for a quarter of a second or more with the nose 22° or more off the course, the engine catches as a burn: the
  whole course is thrown round to the nose, easing in over 16 ticks to 3.55° a tick. It costs about 5% of the speed for every radian.
- **A roll** (54 ticks) puts the ship on its edge, thin enough for a slot; **a flip** (66 ticks) carries it 14 m over a ridge. Done within
  2.8 m of rock they pay 15 and 24 m/s, less a price of 4 every time, so one in open space loses speed. The pay is full once in 4.7 s and a share of it sooner.
- **The boost** is filled only by rock passed close (4.5 m; twice for 2 m, or in a roll or a flip). From three tenths full it can be spent: up to
  2.8 s at 30 m/s over the engine's own top speed.
- **A hit** takes all the speed and holds the ship 0.5 s, a quarter of a second more each time, to 1.5 s. It costs no points.
- **The camera** is part of the sim, because the stick is read on the picture the player sees. It turns after the ship on eases of its own: over the
  proved runs, hits and holds included, it never turns more than 1.6° in a tick, and never more than 0.3° differently from the tick before.

**The courses.** A course is nine parts drawn from twelve kinds (arc, needles, switchback, ridge, well, ways, knot, giant, hoops, pillars, and the
launch and the run home), in an order, heading, side, height and size dealt from the seed: 3.6 to 4.8 km long, over 280 m wide and 370 m tall from rock to rock. The
first way through a part is short and asks for a roll, a flip or a burn; the others go round it. About 1,100 rocks stand on it, from 4 m across to giants of 86 m. Nothing but
rock stops the ship: off every way it is only slower, in the dust.

| Level | Engine's top speed | Slot, wing to rock | Bends | Rock every | Clear space |
| --- | --: | --: | --: | --: | --: |
| Easy | 45 m/s | 3.8 m either side | 88% | 48 m | 8.2 m |
| Normal | 53 m/s | 3.3 m | 100% | 40 m | 7.0 m |
| Hard | 58 m/s | 3.05 m | 103% | 38 m | 6.5 m |
| Expert | 65 m/s | 2.85 m | 110% | 33 m | 5.75 m |

The ship is 3.15 m from its middle to a wing tip and half a metre on its edge.

**The proved deal.** `bun scripts/swerve-race-deal.ts`: 120 courses a level (`src/lib/duel/swerveDealV6.server.ts`), each with the fastest run a wide
search finds through the real controls. A course is kept only if that run finishes with 12 s or more to spare and scores exactly 200, unflagged,
through the server's replay. The runs are kept (`scripts/fixtures/swerve-race-best.json.gz`), and swerve-race-check grades all 480 again.
The best runs take 57.1 to 72.9 s on Easy, 57.7 to 73.2 on Normal, 57.3 to 70.7 on Hard and 54.6 to 69.4 on Expert.

**Computer players**, 20 courses a level that are not in the deal (`bun scripts/swerve-race/players.ts 20`). They use the real controls and see only the
way ahead. They differ in how far ahead they look, how long they commit, how much their thumbs slip and how often they lapse; the beginner does not flip.

| Level | Player | Home | Time, mean (quickest to slowest) | To spare | Way flown | Hits | Burns | Rolls | Flips | Boosts |
| --- | --- | --: | --- | --: | --: | --: | --: | --: | --: | --: |
| Easy | master | 20/20 | 74.5 s (61.8 to 85.3) | 15.5 s | 100% | 3.5 | 23.1 | 14.4 | 6.5 | 9.0 |
| Easy | good | 16/20 | 79.1 s (67.0 to 88.2) | 10.9 s | 99% | 4.4 | 20.9 | 10.7 | 8.0 | 6.2 |
| Easy | beginner | 0/20 | – | – | 78% | 10.0 | 12.0 | 10.5 | 0.0 | 4.3 |
| Normal | master | 20/20 | 73.8 s (63.7 to 79.0) | 16.2 s | 100% | 3.0 | 27.4 | 15.4 | 7.0 | 9.8 |
| Normal | good | 15/20 | 81.9 s (71.7 to 88.6) | 8.1 s | 99% | 5.2 | 25.0 | 12.2 | 8.3 | 7.2 |
| Normal | beginner | 0/20 | – | – | 75% | 10.4 | 12.8 | 11.0 | 0.0 | 4.7 |
| Hard | master | 20/20 | 72.4 s (64.6 to 79.1) | 17.6 s | 100% | 2.9 | 29.4 | 13.9 | 6.5 | 10.3 |
| Hard | good | 16/20 | 82.4 s (72.1 to 89.2) | 7.6 s | 99% | 4.8 | 26.2 | 11.5 | 7.9 | 7.5 |
| Hard | beginner | 0/20 | – | – | 72% | 11.3 | 14.3 | 12.3 | 0.0 | 5.0 |
| Expert | master | 20/20 | 72.2 s (63.3 to 78.2) | 17.8 s | 100% | 3.5 | 30.3 | 14.9 | 5.5 | 10.4 |
| Expert | good | 18/20 | 80.9 s (69.8 to 89.9) | 9.1 s | 99% | 5.7 | 27.1 | 13.4 | 7.3 | 8.2 |
| Expert | beginner | 0/20 | – | – | 74% | 12.5 | 13.9 | 12.6 | 0.0 | 5.5 |

The time and the time to spare are of the runs that finished.

**What each skill is worth.** The master on Normal with one skill taken away (`bun scripts/swerve-race/players.ts 10 normal
master,master-burn,master-tricks,master-boost`): how much longer the whole course takes at that pace.

| The master on Normal, 10 courses | Whole course | Costs |
| --- | --: | --: |
| with everything | 72.8 s | |
| never burns | 86.8 s | 14.0 s |
| never boosts | 83.9 s | 11.1 s |
| never rolls or flips | 81.1 s | 8.3 s |

Check: `swerve-race-check` (rooms and pin; 200 on every dealt course; whole numbers and determinism; the courses' variety; that nothing snaps; the
skills; hits; the score; the art's bounds). `swerve-race-legacy-check`, `swerve-auto-check`, `swerve4-check` and `swerve2-check` keep the older stamps.

## swerveRev 5, the gun fires by itself (26 Dec 2026)

From the outside review (“Dodging clicks, firing crowds it”): the second thumb had two buttons and the best use of one of them was to
hold it down for a minute, while a player who never went near a rock could still make 135 of 200. Rooms deal swerveRev 5 at every level
from its own proved deal (`src/lib/duel/swerveDealV5.server.ts`, `bun scripts/swerve5-deal.ts`: 258 of the 260 candidates on Normal, 260
on Easy, 255 on Hard and 255 on Expert reach exactly 200 through the server's grade, unflagged). Deal pin `swervePreAuto`. Rev 2 to 4
rounds replay, score and draw as before. The values are in one object, `SV5` in `src/lib/arcade/swerve2.ts`.

- **The gun fires by itself** from the first tick, one bolt every 15 ticks (four a second), straight ahead (on Easy at the rock under the
  sight, as before), 1200 u out. There is no Fire button, key or held value: the steer event's third value is still in range, so an old
  log is not flagged, and nothing reads it.
- **One button, the Lance**: 60 px across (44 before) on an 84 px touch area where the thumb held Fire. Space, Shift or L on a keyboard.
- **A beam pays for what it cuts at once**: 1, 3, 6 or 10 points for one, two, three, or four or more teal rocks. Five full beams fill
  the part; seven columns pass. With the ring full the rocks the beam would cut are lit, with a thin line out to the last of them
  (`svLanceLine`: the sim's own line, drawn only).
- **When to fire is the choice.** Every column is six rocks 60 u apart (nine at 40 u on Easy, which has no iron in front). The iron
  still crosses in front of it, and once it is clear the gun eats the column a rock at a time: about 0.4 s with four or more left, then
  three, then two. Charges come faster than columns, so a spare one on a pair is a real choice too.
- **Touching a rock empties the charge** as well as costing a shield.
- **Near misses come in pairs**: every near-miss wave has an iron rock either side of the way through (one before the storm on rev 4;
  teal on Easy, which the gun would now shoot).
- **Every fragment counts whole.** The review said fragments pay half. Nothing in the sim did: a big rock spills three shards and a small
  one or a split half two, each worth the same. What was half was the whole Shards part, 100 of 200 for the thing the gun now does by
  itself. It is 80 now, full at 100 shards.

| Part         | Max | How it pays                                                       |
| ------------ | --: | ----------------------------------------------------------------- |
| Shards       |  80 | a straight line on shards collected, full at 100                  |
| Near misses  |  50 | 1 each, full at 50                                                |
| Lance breaks |  50 | 1, 3, 6 or 10 a beam for one, two, three, four or more rocks cut  |
| Untouched    |  20 | a straight line on shields still up when you fly out the field    |

Bots: the reader (`scripts/arcade-skill-bands/bots/swerveReader.ts`) sees only what is on screen; “only dodging” is the same player keeping
clear of everything and never pressing the Lance. 40 dealt seeds a cell, `bun scripts/swerve-auto-bands.ts --rev=4|5 --seeds=40`: medians on rev 4 → rev 5
(rev 5's highest in brackets).

| Player | Easy 4 → 5 | Normal 4 → 5 | Hard 4 → 5 | Expert 4 → 5 |
| --- | --: | --: | --: | --: |
| weak | 143 → 124 (159) | 87 → 63 (115) | 77 → 51 (106) | 70 → 48 (106) |
| average | 171 → 158 (191) | 125 → 117 (173) | 115 → 95 (172) | 94 → 76 (112) |
| good | 180 → 184 (200) | 155 → 157 (196) | 144 → 145 (196) | 141 → 117 (168) |
| great | 180 → 184 (200) | 166 → 180 (200) | 157 → 157 (193) | 141 → 143 (182) |
| elite | 181 → 193 (200) | 174 → 182 (200) | 164 → 176 (200) | 165 → 162 (200) |
| weak, only dodging | 114 → 77 (104) | 73 → 51 (98) | 67 → 47 (98) | 73 → 48 (105) |
| average, only dodging | 130 → 96 (103) | 84 → 56 (107) | 90 → 75 (107) | 91 → 67 (103) |
| good, only dodging | 130 → 100 (102) | 103 → 86 (105) | 107 → 86 (105) | 120 → 94 (104) |
| elite, only dodging | 130 → 100 (101) | 127 → 100 (102) | 116 → 100 (102) | 130 → 100 (102) |
| one touch, then nothing | 6 → 18 (85) | 2 → 4 (22) | 2 → 4 (24) | 1 → 3 (28) |
| waving about, mashing | 30 → 12 (49) | 7 → 5 (17) | 7 → 5 (16) | 6 → 4 (15) |

A sure pair of hands that only dodges tops out at 100 and a few stray near misses; on rev 4 it made 130 and more. Weak players score less
than on rev 4 (the points moved to risk). A new player who presses nothing but the steering still scores.

Check: `swerve-auto-check` (rooms and pins, a sample of the proved deal and its escape paths, the gun and old Fire logs, the Lance's pay,
the lit rocks, the safe way's cap, the parts and words, and rev 2 to 4's recorded runs; every seed with `CHECKS_FULL=1`); `swerve4-check`
keeps rev 4 with the deal pin `swervePreAuto`.

## swerveRev 4, the Lance's own input and the final storm (22 Dec 2026)

The agreed gameplay changes (`docs/gameplay/games/swerve.md`). Rooms deal swerveRev 4 at every level from its own proved
deal (`src/lib/duel/swerveDealV4.server.ts`, `bun scripts/swerve4-deal.ts`: 260 of 260 candidates on Easy, Normal and
Hard and 235 on Expert reach exactly 200 through the server's grade, unflagged). Rev 2 and 3 rounds replay, score and
draw as before. Every trial value is in one object, `SV4` in `src/lib/arcade/swerve2.ts`.

- **The Lance has its own press** (input k2; a second button beside Fire, Shift or L on a keyboard). Fire never spends
  the charge. A press before the charge is full does nothing. The beam's own breaks are decided first; orange rocks it
  hits go off after it, and what they break isn't a Lance break. From Normal up an iron rock crosses in front of each
  Lance column, so the beam has to wait for it.
- **Orange rocks** (radius 14, a star mark as well as the colour) explode when shot: every teal rock within 46 u of the
  blast (132 u along the track) shatters whole and spills its shards, other orange rocks in reach go off on the same
  tick, iron and the ship are untouched. Touching one costs a shield. The blast itself pays nothing.
- **The final storm** from 45 s to the end: more decoys, more drifting rocks and longer Lance columns, harder level by
  level. The safe way through is always kept: `scripts/swerve4-escape.ts` searches every ship position a tick at a time
  for a path that never fires, on every dealt seed.
- Same four parts and weights, new targets, so the storm still has points to give: the reference run has about two
  thirds of each target at 45 s.

| Part         | Max | How it pays                                             |
| ------------ | --: | ------------------------------------------------------- |
| Shards       | 100 | a straight line on shards collected, full at 150        |
| Near misses  |  40 | a straight line, full at 30                             |
| Lance breaks |  30 | a straight line on rocks the beam itself breaks, to 24  |
| Untouched    |  30 | 10 for each shield still up when you fly out the field  |

Check: `swerve4-check` (rooms, a sample of the proved deal and its escape paths, the Lance, blasts and chains, the storm;
every seed with `CHECKS_FULL=1`); `swerve2-check` keeps rev 2 and 3 with the deal pin `swervePreLance`.

## swerveRev 3, the busy field (19 Dec 2026)

Joe's review of PR 765 (round 2): the field was too thin (one or two big rocks in view, an iron rock filling half the
screen) beside the gallery's busy belt. Rooms deal swerveRev 3 at every level from its own proved deal
(`src/lib/duel/swerveDealV3.server.ts`, `bun scripts/swerve2-deal.ts --rev=3`: 260 of 260 candidates at every level reach
exactly 200 through the server's grade). Rev 3 is rev 2's waves, line, rules and parts with a new field (`svField` in
`swerve2.ts`):

| | rev 2 | rev 3 |
|---|---|---|
| Big teal rock (u) | 26 | 16 |
| Small teal rock, split halves, Lance column, cluster (u) | 14 | 9 |
| Iron near-miss rock; decoy iron (u) | 22; 22 to 30 | 13; 13 to 17 |
| Canyon wall (u) | 30 | 20 |
| Decoys a wave (Easy / Normal / Hard / Expert) | 1 / 2 / 2 / 2 | 7 / 10 / 10 / 10 |
| Decoys that may be iron (of four) | the level's (0 Easy, 2 others) | at most 1 |

So two seconds of field (two waves) hold twenty to thirty rocks, mostly teal, instead of five or six. Decoys stay clear
of the line's near-miss band (as on rev 2), so the line and the perfect run are unchanged in kind. The art draws every
rock at its sim radius (rule 3; swerve2-check measures each rev 3 radius within 2 px at the ship, both views). Rev 2
rounds (never dealt to a room) replay, score and draw on rev 2's field exactly as before: `svInit`, `svSetup`,
`swerveGame2` and `replaySwerve2Run` take the round's stamp and default to 2; rev 2's deal file is kept and still proved.
The spec's `rev` is the dealt stamp (3) with `from` 2 on the standard's entry, so rev 2 rounds keep their part labels.

## Swerve's comeback (swerveRev 2, 18 Dec 2026)

Swerve came back to rooms on 18 Dec 2026 as a flight through a rock field (comebacks build 1, Joe's signed gallery
round 2, `docs/mockups/retired-return-dec-2026/swerve/` on draft PR 754), born on the standard. Rooms deal swerveRev 2 at
every level; unstamped rounds (the five-lane coin runner, never on the standard, 150 at most) replay, score and draw
exactly as before (`comebacks-legacy-check`). Sim `src/lib/arcade/swerve2.ts`, camera `swerveLayout.ts`, 2D art
`swerve2.renderer.ts`, 3D view `src/lib/three/games/swerve3d.ts` (behind the 3D switch), stage `Swerve2Stage`
(`src/puzzles/swerve.tsx`), replay `replaySwerve2Run(seed, raw, level)` (`src/lib/duel/swerve2.ts`), proved deal
`src/lib/duel/swerveDealV2.server.ts` (`bun scripts/swerve2-deal.ts`), oracle `scripts/swerve2-oracle.ts`, check
`swerve2-check`.

- 60 s. The ship flies itself forward at 12 u a tick through a seeded field; the player steers it inside a fixed box
  (±110 × ±70 u). One input kind (k1): the steer target `a`/`b` (u) and Fire held `c` (0 or 1), sent on the tick it
  changes. The ship moves toward its target at most 4 u a tick.
- Bolts every 15 ticks while Fire is held, straight ahead, 2400 u reach. A bolt breaks a teal rock: a big one (r 26)
  splits into two small ones (r 14) drifting apart on seeded lines (Easy: it shatters), a small one shatters. A broken
  rock leaves a cloud of shards (3 from a big, 2 from a small); the ship collects a cloud it flies through. Iron rocks
  (r 22, Hard's canyon walls r 30) never break and stop bolts and the Lance.
- Touching a rock costs a shield (3); the third ends the run. A rock passed inside the level's band round it (Easy 14 u,
  Normal 10, Hard 8, Expert 6) without touching is a near miss: it fills one of the meter's five segments. With the meter
  full, Fire fires the Lance: one beam (r 6, 720 u reach) that breaks every teal rock on its line and empties the meter.
- Easy's bolts lock onto the rock under the gold sight ring (28 u). Normal adds splits and iron; Hard turning clusters
  (iron in the ring) and iron canyons; Expert drifting rocks (arrows as they enter), a debris storm hiding the far field
  for a stretch, and the thinnest band.
- The field: 56 waves 720 u apart from 1440 u, each on a seeded waypoint line that wanders at most 30 u a wave. The
  block repeats near-miss and big-rock waves with a Lance column every tenth wave, so every dealt field holds at least 60 shards,
  20 near misses and 10 Lance breaks for a run that flies it clean.

| Part         | Max | How it pays                                            |
| ------------ | --: | ------------------------------------------------------ |
| Shards       | 100 | a straight line on shards collected, full at 60        |
| Near misses  |  40 | 2 for each rock passed close without touching, to 20   |
| Lance breaks |  30 | 3 for each teal rock a Lance breaks, to 10             |
| Untouched    |  30 | 10 for each shield still up when you fly out the field |

Untouched pays only on flying out of the field (a run whose shields go keeps none). No input scores 0; a run that
played and earned nothing scores 1.

**Proved deal**: for each level, the seeds of the 260 candidates on which the oracle (it flies the field's line, shoots
each big rock and fires the Lance at each column) scores exactly 200 through the server's grade of the dealt puzzle,
unflagged: 260 of 260 at every level (`swerve2-check` replays a sample, all of them with `CHECKS_FULL=1`).

**Skill bot** (`scripts/arcade-skill-bands/bots/swerve.ts`): the perfect tier is the oracle; the others fly the safe
line (the band plus 4 u from the near rock), move to each wave a human reaction late, fire ahead unless the big rock is
within 300 u, dodge whole rocks within 300 u, and plan a column wave without charge beside the column; a slip costs a
move or a shot. `--rev=now`, Normal, 20 seeds, median (p10 to p90): Average 132 (105 to 150), Good 174 (105 to 190),
Great 200 (175 to 200), Near-perfect 200 (200 to 200).

**Art bounds** (CLAUDE.md rule 3, `swerve2-check` section 5): the 2D rock outline swings between 0.995 and 1 of the
sim's radius (32 points; at most 1.3 px off at the ship on a 430 px phone); the 3D rock is an icosphere of detail 5
whose faces sit within ±0.4 % of the radius (about 1 px). The ship's wing tips are 9.88 u out (2D) and 9.98 u with the
bevel (3D) of the sim's 10 u ship. The rocks are squashed in depth (×0.3) in both views so a rock reads as its circle at
the ship. Display-only scenery rocks fly well outside the box (never within reach of the ship).
