# Grappler: the race through the forest (swingRev 24, since 2 Jan 2027; before it the race through the jungle: swingRev 21, 22 Dec 2026, 22, the bigger Captain, and 23, the swing that flows; swingRev 15 to 20, the swinging course, below)

## swingRev 24 (the race through the forest, 2 Jan 2027)

Joe played the prototype ([`docs/prototypes/grappler-jan1/`](../prototypes/grappler-jan1/)) and passed it with one change: more zoomed out. The
brief is “the rule for every race” and the Grappler section of [`races-final-dec31.md`](../build-dec-2026/races-final-dec31.md). Rooms,
practice, rated play and the Daily deal **`swingRev 24`** (`SWING_REV_FOREST`) at every level from its own proved deal. Deal pin `swingPreForest`.
Every older stamp replays, scores and draws as before (`grappler-race-legacy-check`: 240 runs recorded before the race was built). Sim
`src/lib/arcade/grapplerRace.ts`, courses `grapplerCourse.ts`, levels `grapplerLevels.ts`, picture `grapplerRace.renderer.ts`,
`grapplerRaceParts.renderer.ts` and `grapplerRaceEnd.renderer.ts`, stage `src/puzzles/grapplerRace.tsx`.

| Part   | Max | How it pays                                                                                                |
| ------ | --: | ---------------------------------------------------------------------------------------------------------- |
| Course | 150 | all of it at the flag; short of it, the share of the way gone, 149 at most                                   |
| Time   |  50 | only for a finish: all 50 at the course's best time or faster, in a straight line to none at 90 s            |

**One thumb**, anywhere on the picture. Hold: he throws the rope to the lit ring as soon as it is in reach, so a hold may be early. Drag down: the
rope comes in by as much as the thumb has moved; 64 px is all of it, measured from where the thumb was at the catch, with a gauge beside it.
Lift: he lets go with exactly the speed he has. Tap with his feet on a trunk, a branch or the ground: he springs off.

**How he moves.** Everything is in one object, `GR_MOVE`, and is the same at every level. The Captain is 140 units tall.

- **The pump.** A pull through the bottom of the swing turns into speed, all of it at the very bottom and less the further up he is. The same pull
  made early or late only shortens the rope. Above an easy pace speed fades, so it has to be earned again on every vine.
- **The easy pace** is set by height: 13.6 units a tick in the canopy, 9.4 in the middle and 7.9 near the ground. That is why the treetops are the fast way.
- **Over the top.** A brass wheel can be gone right round, up to three times, if the rope is pulled in hard. Part of the circle turns gold, with a
  chime and a tap in the hand. A lift anywhere in the gold throws him on at 31, 41 or 50 units a tick by the turn, against 23 at most on a vine. The gold
  lasts 0.43 s on the first turn, 0.30 on the second and 0.22 on the third. A lift just before it is kept until he comes through. An arrow shows the
  way he would go and three lamps count the turns. After the third turn he runs out of rope.
- **A kick** off a trunk is best in the first 7 of the 16 ticks his feet hold. **A leap** from the last stride of a branch adds speed; one from the soft ground hardly does.
- **The forest floor** is safe and slow: he runs it at 4.6 units a tick, and a player who never leaves it gets about half of the way in 90 seconds. Low vines
  hang every few strides to climb back up by.
- **The river** is the only thing that stops him: all his speed, and half a second held on the far bank, a quarter of a second more each time up to 1.5 s.
  Brambles and trunks knock him back. The **pterodactyl** follows from the second part of the race; its catch drops him with no speed.

**The view** is 820 units across and always the same size, so the whole forest from the leaves to the river is on screen and the camera never moves up or
down. The prototype showed 625 units: this is 31% more forest, 4 or 5 rings ahead, with the Captain about 66 px tall on a 390 px phone (80 in the
prototype). The camera's speed changes by 3.3 units (1.6 px on a phone) a tick or less, except where he is stopped dead at full speed: there it brakes by up to
6.5 so that he is never left behind.

**The courses.** Three heights run side by side the whole way. The middle is a shuffled hand of figures (vines, a climb, a drop, a long gap, sliding
vines, trunks to kick off, branches to run, gates to fly through, a wheel), never the same one twice running. Of six courses made for each place in the
deal, the one on which three learned routines do worst is kept.

| Level | Length | Gaps | Gate, half its height | River | Sliding vines | Low vine every | Pterodactyl |
| --- | --: | --: | --: | --: | --: | --: | --- |
| Easy | 48,300 | 92% | 124 to 142 | 95 to 135 | 80% | 310 to 510 | after 64% of the way, 5.4 a tick |
| Normal | 47,600 | 100% | 110 to 128 | 100 to 155 | 100% | 365 to 630 | 58%, 5.8 |
| Hard | 46,500 | 105% | 102 to 118 | 110 to 170 | 115% | 390 to 660 | 54%, 6.1 |
| Expert | 45,900 | 110% | 96 to 110 | 120 to 185 | 130% | 430 to 720 | 50%, 6.4 |

**The proved deal.** `bun scripts/grappler-race-deal.ts`: 120 courses a level (`src/lib/duel/swingDeal24.server.ts`). The best run is not a machine's
perfect one. It is the fastest of three goes by a computer master whose thumb lands early or late as a very good person's does, kept only if it takes
57 to 73 seconds and scores exactly 200, unflagged, through the server's replay. The runs are kept (`scripts/fixtures/grappler-race-best.json.gz`),
and grappler-race-check grades all 480 again. The best runs take 57 to 73 s (65 s in the middle); a machine with a perfect thumb takes about 12 s less.

**Computer players**, 24 dealt courses a level (`bun scripts/grappler/tune.ts table 24 --dealt`). They use the same one thumb and see only the way ahead. They differ in how
far out their thumb lands, how far ahead they look, whether they pump on every swing and whether they use the wheels; the beginner lets go anywhere on the way up.

| Level | Player | Home | Time, middle (quickest to slowest) | To spare | Way gone, low · middle · high | Score, low · middle · high | Falls | Kicks | Leaps | Wheel throws |
| --- | --- | --: | --- | --: | --: | --: | --: | --: | --: | --: |
| Easy | master | 24/24 | 67.5 s (63.9 to 76.6) | 20.6 s | 100 · 100 · 100 | 174 · 194 · 200 | 0.3 | 3.3 | 4 | 3.3 |
| Easy | good | 17/24 | 87.6 s (84.3 to 89.8) | 2.6 s | 91 · 100 · 100 | 135 · 152 · 160 | 1.1 | 4.6 | 8.8 | 0 |
| Easy | beginner | 0/24 | – | – | 54 · 62 · 69 | 81 · 92 · 102 | 4.4 | 0.7 | 4.6 | 0 |
| Normal | master | 24/24 | 70.7 s (60.3 to 83.6) | 19.4 s | 100 · 100 · 100 | 161 · 195 · 200 | 0.9 | 3.7 | 3.5 | 3.2 |
| Normal | good | 12/24 | 84.7 s (82.2 to 89.9) | 4.3 s | 93 · 100 · 100 | 138 · 150 · 166 | 1.2 | 6 | 8 | 0 |
| Normal | beginner | 0/24 | – | – | 56 · 59 · 67 | 83 · 88 · 99 | 5.7 | 0.9 | 5.7 | 0 |
| Hard | master | 24/24 | 69 s (56.7 to 82.4) | 21.3 s | 100 · 100 · 100 | 162 · 198 · 200 | 0.5 | 3.2 | 4.3 | 3.3 |
| Hard | good | 14/24 | 86.1 s (79 to 88.7) | 4.1 s | 92 · 100 · 100 | 137 · 153 · 173 | 1.6 | 4.8 | 8.1 | 0 |
| Hard | beginner | 0/24 | – | – | 55 · 59 · 71 | 81 · 88 · 106 | 7.3 | 1 | 4.8 | 0 |
| Expert | master | 24/24 | 69 s (58.1 to 85.9) | 20 s | 100 · 100 · 100 | 158 · 193 · 200 | 0.8 | 3.1 | 4 | 3.3 |
| Expert | good | 16/24 | 84.8 s (80 to 89.4) | 5 s | 90 · 100 · 100 | 133 · 153 · 171 | 1.8 | 5.8 | 8.4 | 0 |
| Expert | beginner | 0/24 | – | – | 53 · 59 · 70 | 79 · 88 · 105 | 7.5 | 1 | 4.9 | 0 |

The times and the time to spare are of the runs that finished. Low and high are a tenth of the way in from each end.

**What each skill is worth** to the master, in seconds over the whole course, with that one skill taken away (48 races a level, `tune.ts skills 24 --dealt`; give or take about 2 s):

| Level | The pump | When to let go | Kicks and leaps | The canopy | Over the top |
| --- | --: | --: | --: | --: | --: |
| Easy | 30.9 s | 6 s | 4.8 s | 5 s | 3.5 s |
| Normal | 32.1 s | 9.1 s | 7 s | 6.8 s | 4.1 s |
| Hard | 31 s | 8.9 s | 5.1 s | 4.1 s | 4.3 s |
| Expert | 29.6 s | 8.2 s | 5.9 s | 1.5 s | 3.3 s |

**A learned routine**, always pulling and letting go at the same point of the swing, gets home on 4 to 19 of 24 courses and at best with a couple of seconds left, so
there is nothing to gain by not looking. Running the ground alone gets 39 to 60% of the way (`scripts/grappler/walk.ts`).

Check: `grappler-race-check` (rooms and pin; 200 on every dealt course; whole numbers and determinism; the courses' variety; what the eye and hand are
given; the skills; the score; the art's bounds). `grappler-race-legacy-check` keeps the older stamps.

## swingRev 23 (the swing that flows, 30 Dec 2026)

Rooms dealt **`swingRev 23`** until 2 Jan 2027 (`SWING_REV_FLOW`, `SWING_FLOW`, `SWING_FLOW_LEVELS`). Joe: "the Captain is tiny beside everything else, the course
feels short, and the swing physics do not feel good." The race, the falls, the clock and the parts of the score are swingRev 22's.

- **The Captain** is drawn nearly twice as big, on a body 72 px across and high (44 before), with the rocks and trunks spaced for it.
- **The course** is about 40 % longer, with about half as many challenges again. The time for all the speed points: Easy 3700 ticks,
  Normal 3300, Hard and Expert 3200.
- **The swing keeps its speed:** a catch keeps at least 88 % of the flight's, vines swing quicker, and a release on the way on springs up.
- **Forgiving:** a press up to 14 ticks early is kept, and a release up to 9 ticks after the swing has turned still flies on.
- **When to let go:** a green ring closes on the vine a release now would reach, by the sim's own flight (picture only).

**The proof.** 120 seeds a level, built by `bun scripts/swing-flow-deal.ts` with their winning logs in `scripts/fixtures/swing23-deal-witness.json.gz`; every one is replayed through the server at exactly 200 by `action-feel-check`, and rounds on the stamps before replay to the same
run string, score and end state (`action-feel-legacy-check`). The pin `actionPreFeel` deals swingRev 22 as before.

## swingRev 22 (the bigger Captain, 24 Dec 2026)

Rooms, practice, rated play and the Daily deal **`swingRev 22`** (`SWING_REV_HERO`, `src/lib/arcade/swingRace.ts`):
swingRev 21's race with a bigger body, asked for by Joe so that the Captain can be drawn nearer his signed size.

- **The body** is a box 44 px across and high, 28 on swingRev 21 (`SWING_HERO.body`, 22 half; `raceBodyOf`).
- **What gives way to it, and nothing else:** a rock or trunk is 8 px narrower each side, a trunk's end 16 px higher (8 for
  him and 8 for the rings), and rings and falls sit 8 px higher over the same river; the pterodactyl's beak reaches 8 px less.
  Platforms, gaps, speeds, reach, targets, the clock and the score are swingRev 21's. So the same touches give the same
  race on both stamps, tick for tick (`action-hero-check`), and level bands and the curve are unchanged.
- **Why not bigger:** at 22 the narrowest rock is 8 px, the least that still reads as one, and the box is wider than
  Expert's 40 px platform.
- **The deal** (`scripts/swing-hero-deal.ts`, `src/lib/duel/swingDealV22.server.ts`): every one of swingRev 21's 779 dealt
  courses, each proved again for exactly 200 through the server's grade.
- Pinned (`swingPreHero`), rooms deal swingRev 21, which replays and scores exactly as before
  (`scripts/fixtures/action-hero-legacy.json.gz`, 96 runs recorded before the change).

## swingRev 21 (the race through the jungle, 22 Dec 2026)

Rooms, practice, rated play and the Daily dealt **`swingRev 21`** until 24 Dec 2026 (`SWING_REV_RACE`, `src/lib/arcade/swingRace.ts`), built
from `docs/gameplay/games/swing.md`. Speed gates, dark runs, stalling vines, pars and the paid streak are gone. Older
stamps deal (`swingPreRace` and the earlier pins), replay and score exactly as before. All the trial values are in `SR` and
`SWING_RACE_LEVELS`.

- **The course:** the same for everyone, 90 seconds, about 50 to 60 vines, unevenly spaced, with rocks standing in the
  river and trunks hanging from the canopy. Seven kinds of challenge, in a seeded order with an ordinary swing or two between:
  a long crossing (build speed first), a high catch over a rock (let go late), a low tunnel under a trunk (let go early), a
  rising sequence, a moving vine, a narrow landing (a platform section), and a shortcut.
- **The swing:** the speed along the swing carries through a catch and a release. Each pass through the bottom adds a
  little, so a hero hanging still can always build enough to go on. A swipe shortens or lengthens the vine by a fifth;
  a shorter one swings quicker.
- **The catch:** the nearest vine ahead in reach, or the nearest behind when none ahead is (`raceTarget`; the ring on screen
  shows it). A press up to 8 ticks early still catches if it is held. A moving vine stops where it is caught.
- **Shortcuts:** a low, safe vine waits before a long flight. A press before passing it takes it; a press past it takes the
  far one. On every dealt course the straight flight saves 4 ticks or more on the safe one, both flown as well as they can be.
- **A fall** (the river, a rock or a trunk) goes back to the last vine held, or to the platform a platform section set off
  from: 24 ticks held still, protection for 90, the clock running on. Nobody is out and nothing is deducted. The
  pterodactyl's catch is the same, and it falls back and waits. A vine flown past is never needed again.
- **The buzzer:** a flight already in the air is flown out. The line is by the front of the last platform; crossing it or
  landing there ends the run, and it counts before a fall on the same tick.
- **The camera** is part of the state and is one spring all the way: at most 16 px and never a jump through catches,
  releases, sections and landings; after a fall it pans back while he is held. The hero is about a third of the way across,
  the next vine in view.
- **Score:** Course 150 (to 149 for the furthest vine or platform held, 150 over the line) and Speed 50 (all of it at the
  target or sooner, none at 90 s). Placing uses the replay's own finish tick (`raceTime.ts`). The streak is feedback only.

| Level | Reach, px | Gaps, px | Long crossings | Moving vines | Narrow platform | Pterodactyl | Target |
|---|---|---|---|---|---|---|---|
| Easy | 165 | 180 to 215 | 250 to 270 | 0 | 80 px | none | 55 s |
| Normal | 135 | 185 to 225 | 255 to 280 | 2 | 56 | the last quarter, 1.6 px a tick | 50 s |
| Hard | 125 | 195 to 235 | 265 to 290 | 4 | 46 | from the start, 1.6 | 52 s |
| Expert | 118 | 200 to 240 | 275 to 300 | 5 | 40 | from the start, 2.0 | 55 s |

Easy has no high catches, low tunnels or moving vines; the others have every kind.

- **The deal** (`scripts/swing-race-deal.ts`, `src/lib/duel/swingDealV21.server.ts`): 200 courses a level (179 on Expert),
  kept when every vine has a way on from a standstill (a moving one wherever it was caught), every shortcut saves time, and a thumb-paced run (`scripts/swing-race-oracle.ts`)
  crosses the line 1.5 s or more inside the target with no fall for exactly 200 through the server's grade. They are
  the first 200 to pass out of 320 tried.
- **On screen:** the shipped 2D view, with plain blocks for the rocks and trunks, on their own edges.
- **Checks:** swing-race-check. Bands: `scripts/swing-race-bands.ts`.

Median scores of the simulated players (24 courses a level; how many reach the line and their median time in brackets):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| Easy | 90 (0%, –) | 111 (4%, 87 s) | 172 (83%, 72 s) | 200 (100%, 45 s) | 200 (100%, 33 s) | 200 (100%, 30 s) | 200 (100%, 26 s) |
| Normal | 78 (0%, –) | 116 (0%, –) | 150 (58%, 85 s) | 185 (100%, 61 s) | 200 (100%, 43 s) | 200 (100%, 40 s) | 200 (100%, 35 s) |
| Hard | 71 (0%, –) | 92 (0%, –) | 132 (8%, 73 s) | 167 (88%, 76 s) | 189 (100%, 60 s) | 199 (100%, 52 s) | 200 (100%, 45 s) |
| Expert | 58 (0%, –) | 79 (0%, –) | 118 (0%, –) | 159 (75%, 78 s) | 187 (100%, 64 s) | 195 (100%, 58 s) | 200 (100%, 48 s) |

## swingRev 19: the ladder (D5, 23 Nov 2026)

Joe's approved plan (23 Nov 2026, from D5's study): the pterodactyl is the levels' lever, chasing from the first vine on
Hard and Expert; Normal's pars move a few ticks later so the best humans can reach 200 on every dealt course; Easy gets
its aids; every level is dealt only on courses the proof player held to Joe's human limits takes to exactly 200.
`SWING_REV_LADDER` 19 at every level, Normal included (`SWING_V19_LEVELS` in `swing.ts`, the state's `ladder` marker,
folded into the checkpoint checksum last); every swingRev 18 round at any level replays and scores exactly as before
(`scripts/fixtures/swing-ladder-legacy.json.gz`, 100 runs on 20 deals, and `swing-ladder-legacy-catch.json.gz`, 13 runs
the pterodactyl catches, both recorded on the sim before swingRev 19; swing-ladder-check 1). The courses are swingRev
18's builder, salts and level levers (`SWING_LEVELS`: reach, sliding vines, stall, vine swing, dark runs), with the
marker and the pterodactyl's start on the state before the planned route is proved through the step, so the route is
never caught (a course whose route the chase would catch is built again further along the seed's stream).

### The rules (`SWING_V19_LEVELS`; the registry's `GAME_LEVELS.swing` repeats them for display)

### Levels (D5, 23 Nov 2026)

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| **The lever: the pterodactyl** | none | over the last quarter, 2.4 px a tick (today's) | from the first vine, 3.7 px a tick | from the first vine, 4.1 px a tick |
| Each stretch's par moved (`parLater`) | 2 s later (120 ticks) | 0.2 s later (12 ticks) | 0.1 s later (6 ticks) | as built (0) |
| Pars: each stretch counted up to (`parCap`) | 0.5 s under (30 ticks) | 0.5 s (30) | 2.5 s (150) | 2.5 s (150) |
| Pars part full at (`parFull`, ticks under par in all) | 900 (30 stretches' worth) | 1,350 (45 stretches' worth, today's) | 4,400 | 4,100 |
| Course part full at | 35 % of the way | 70 % | 70 % | 70 % |
| Gates part full at | 3 gates | 5 | 5 | 5 |
| Streak part full at (runs of eight clean grabs) | 18 | 20 | 19 | 19 |
| A miss | keeps the streak | ends it | ends it | ends it |
| swingRev 18's levers, unchanged | reach 250 px, 5 sliding vines, stall 200, vine 100 %, lit | reach 220, 18 sliding vines, stall 150, vine 100 %, 6 dark runs | reach 220, 26 sliding vines, stall 55, vine 125 %, 6 dark runs | reach 205, 30 sliding vines, stall 50, vine 145 %, 7 dark runs |
| Dealt courses (`swingLadderDeal.server.ts`) | 24 (1 of the first 25 candidates dropped) | 40 (26 of 66 dropped) | 24 (6 of 30 dropped) | 24 (11 of 35 dropped) |

The parts and their 200 (course 110, pars 40, gates 10, streak 40), the 90 s run, the body and the stretch restarts are
swingRev 18's at every level.

- **The lever: the pterodactyl.** Easy has none (as swingRev 18). Normal's comes in over the last quarter at 2.4 px a
  tick (today's). Hard's and Expert's chase from the first vine (`chaseFirst`: `chaseFrom` 0, so it is on screen, with its
  distance marker, from the first tick) for the whole course, at 3.7 and 4.1 px a tick. A catch costs what it always has:
  a restart from the stretch's restart point and the streak ended. The study's measurement (prototype, today's courses):
  the chase moves the average player (87 / 73 / 60 on Normal / Hard / Expert) and never reaches the elite, who swings
  about 6 px a tick; 4.4 px a tick is a cliff (the worst runs fell to 11).
- **Normal's par fix.** Each stretch's par is 12 ticks (0.2 s) later (`parLater`, read by `swingAssaultPar` and the HUD's
  `swingAssaultClock`, so what the HUD shows is what is scored). Measured before: the proof player held to the human
  limits fell 1 to 2 par points short on about half of the courses, almost all on the platform sections, where a human's
  reaction (0.25 s) and the press are slower than the builder's route.
- **Easy's aids.** The course part full at 35 % of the way (70 % elsewhere), a miss keeps the clean-swing streak (the
  stall still counts from after the hold), and every full line eased: each stretch's par 2 s later (`parLater` 120), the
  pars counted over 30 stretches (`parFull` 900 ticks), the gates part full at 3 gates, the streak part at 18 runs of
  eight.
- **Hard's and Expert's par lines** (Joe's supporting lever for the elite): each stretch counts its whole margin under
  par up to 2.5 s (not half a second), and the part is full only at a pace held over the whole course: 4,400 ticks
  (Hard) and 4,100 (Expert) under par in all. Why this and not a plain shift: on a swinging stretch the best players
  beat par by about 110 ticks (1.8 s), so a cap of 30 is always full there, and on the platform sections the flawless
  player and the elite are equally slow (the human reaction limit); shifting every par later or sooner moved both
  together (measured on 40 Hard candidates with the half-second cap: pars 16, 6 and −4 ticks from the built ones kept
  the proof player at 200 on 34, 33 and 12 of them, and the elite at 200 on 76, 78 and 75 % of those). What separates a top human from the flawless player is a steady loss of a few ticks a stretch (the elite takes
  about 2 s longer over the course), which only a whole-course pace line counts. Narrower speed gates were also
  measured and dropped (gates 60 px tall on Expert: the bots aim for the gate and the elite took every one, as before).

### Measured (the D5 ladder: scripts/d5-ladder-lib.ts, Joe's human limits; graded by the server)

Before (swingRev 18, 12 deals a level, the D5 study's baseline, `bun scripts/d5-ladder.ts swing --deals=12
--bots=average,elite,proof`):

| Player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Average, mean | 113.2 | 87.8 | 86.6 | 80.7 |
| Elite, mean / share at 200 | 197.6 / 33 % | 198.8 / 50 % | 199.3 / 67 % | 198.7 / 33 % |
| Proof player (flawless, held to the limits), share at 200 | 33 % | 50 % | 83 % | 75 % |

After (swingRev 19, 96 deals a level, `scripts/fixtures/d5-ladder-swing.json.gz`, recorded by
`bun scripts/swing-ladder-record.ts --deals=96`, which writes d5-ladder-record's file from the same deals, players and
grade, each course played once):

| Player | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Average, mean (median) | 154.3 (156) | 86.4 (86) | 74.3 (76) | 49.1 (48) |
| Elite, mean / share at 200 | 200.0 / 100 % | 199.4 / 73 % | 199.3 / 65 % | 198.3 / 42 % |
| Proof player, share at 200 | 100 % on every dealt course (each level's witnesses, `bun scripts/swing-ladder-deal.ts --check`) | | | |

Joe's ladder test passes on the table (swing-ladder-check 5): the average player steps down 68, 12 and 25 points, no
level is a cliff, and the elite reaches 200 less often each level up, on Expert on 42 % of runs. Bands per candidate
course (every player, each stretch's par and time, so a line can be weighed without playing again):
`bun scripts/swing-ladder-bands.ts --level=<level> --from=a --to=b --out=<file>` and `--table <files> [--cap=…]`.

### The deal

`bun scripts/swing-ladder-deal.ts --level=<level> [--reuse=<bands files>]` builds a level's list: candidates of
scripts/swing-slide-deal.ts's sequence in order, each course built at the level and played by the proof player (the
flawless skill-band level held to the human limits: no ledge press sooner than 0.25 s, no grab sooner than 0.15 s after
a release); a course is kept when the server's grade of that log is exactly 200, unflagged, else dropped and counted.
Witnesses: `scripts/fixtures/swing-ladder-<level>-witness.json.gz`. `--check` replays every witness (exactly 200) and
the list (exactly the witnessed candidates in order); `--check --live=<n>` plays n courses a level again and compares the
log byte for byte; `--check --full` rebuilds a level from candidate 0. Normal's deal replaces swingRev 18's 120-course
`SWING_BIG_DEAL` (proved by the flawless bot with no limits) with 40 courses proved under the limits.

### Checks

swing-ladder-check (about 2.5 min of CPU, most of it re-playing 16 runs of the ladder live): swingRev 18 untouched (the two legacy fixtures), the stamp, the pin `swingPreLadder`
(deals swingRev 18 at every level), the rules as dealt, the registry's rows, the deals and witnesses (a sample, all with
`CHECKS_FULL=1`), a live proof re-play, Joe's ladder test on the 96-deal table and a live re-play of a sample of it,
King of the swingers on Expert, and the lever picture (`src/lib/levels/pictures/retro-action/swing.tsx`).
The intro demo (recorded on swingRev 18) still plays on a swingRev 19 intro: Normal's play is unchanged.

## Stage 2: the bigger hero (swingRev 18) and the look pass (15 Nov 2026)

Joe's ask (15 Nov 2026), concept A: the hero and rope bigger on a new stamp with re-proved courses, better water, clearer
hooks, a calmer background. Gallery: `docs/design/pages-review/action/GALLERY.md` (Grappler, "Stage 2 look pass").

### swingRev 18 (`SWING_REV_BIG`, the state's `big`)

- **The rule.** swingRev 17's game exactly (sliding hooks, dark ledge runs, the streak, the four parts and their 200, 90 s
  on a 93 s clock, 51 stretches) with the hero's body **14 px** in radius (`SWING_V18_RADIUS`; 10 on every earlier
  revision). The sim reads the body through one module variable, `RADIUS`, set by `withBody` only for the length of a
  rev-18 build or step (synchronous, always restored), so every older revision steps exactly as before.
- **What the larger body changes.** The roof and the river are touched 4 px sooner (the river is a miss); a squeeze's
  rock is touched 4 px sooner (each rev-18 course is built on the larger body, so the squeezes keep their 14 px of
  clearance round it); a landing stands the body 14 px above the platform (4 px higher); the pterodactyl's catch line
  reaches the body 4 px sooner. **Grabs are by reach** (220 px, unchanged, a level lever not touched here) and **gates by
  the body's centre line**, so neither changes. Pickups (gems, stars) are not dealt on rev 17 or 18.
- **Re-proved.** Each course is built and proved on the 14 px body from its own salt (`V18_SHAPE`); rooms deal
  `SWING_BIG_DEAL` (`src/lib/duel/swingBigDeal.server.ts`, `bun scripts/swing-slide-deal.ts --rev=18 [--check]`): 120
  courses whose flawless oracle run replays to exactly 200 through `replaySwingRun` (witnesses
  `scripts/fixtures/swing-big-deal-witness.json.gz`); 168 of the first 288 candidates dropped (rev 17: 114 of 234).
  `pinSwingPreBig(true)` deals swingRev 17 from its own deal for the checks written for it. "King of the swingers" (the
  Course part full) holds on every witness sampled.
- **Bands** (room seeds 0–11 on each revision's deal, `bun scripts/swing-rework-bands.ts --rev=17|18`, through the
  server replay), medians weak → flawless:

  | | Weak | Average | Good | Great | Near-perfect | Elite | Flawless | Random |
  |---|---|---|---|---|---|---|---|---|
  | swingRev 17 | 63 | 97 | 123 | 166 | 191 | 198 | 200 | 6 |
  | swingRev 18 | 67 | 97 | 121 | 164 | 188 | 197 | 200 | 7 |

  flawless > great > good on 12 of 12 courses on both. The larger body costs the better levels a few points (an
  occasional extra river touch); the deal keeps only courses its flawless line clears.

### The look (display only; every jungle revision unless noted)

- **The hero** (swingRev 18): Captain Joulz drawn **1.4×** about the body's centre (`GRAPPLER_V18_SCALE`, the radius
  ratio), filling the 14 px circle as the rev-17 figure fills its 10 px one; the dark pool and warm light round him scale
  with him. art-check holds every pose to main's jungle figure plus the Grappler allowance, × 1.4 (its own entry, Joe's
  approval of 15 Nov 2026; main's recorded bounds unchanged).
- **The held vine** (swingRev 18) 1.85× (`SWING_V18_ROPE_W`, was 1.35); every hanging vine 1.2× with two leaf tufts
  instead of five, so the line from the canopy to the ring reads at speed.
- **The hooks**: concept A's target ring at **14 px** (`JUNGLE_LOOP_R`, was 12): a soft dark pad behind it whatever is
  behind (contrast, not a glow), a heavy dark rim, a thick band of enamelled cream metal with a crisp specular arc, a dark
  well with a small cream bullseye ring, a lime binding where the vine ties on; gold enamel just after a grab. The cream
  band stands at least 7:1 against its pad.
- **The water**: glossy liquid with real movement: a brighter sky band under the surface, the near trunks reflected as
  unbroken wavering columns that fade with depth, low-hanging rings reflected as a broken cream streak, a broad sheen of
  light drifting across, ripple rings opening and fading at seeded spots, the current's ripple lines and streaks, glints
  twinkling along the crests, a dark meniscus under the crisp lit edge, lily pads with a lit rim. The surface stays
  within 1.45 px of the sim's floor line; with reduced motion every motion holds still.
- **A calmer background**: a darker, quieter haze; faint light shafts only; far trunks and crowns closer to the haze; mid
  trunks low in contrast and well into the mist; near trunks dark columns with half the bark detail, one dim leaf cluster
  each and a shade at their top and foot; more mist low down. Measured on the backdrop alone (camera 3000 px): luminance
  spread 11.1 (stage 1 20.1), edge energy 2.94 (5.44), mean 47 (64). The deepening jungle and the screen fill beside the
  world use the same layers, so edge to edge and the depth veil hold.
- Frames: `bun scripts/shots/swing-overhaul-frames.ts --rev=18 [--course=0] [--tag=after] [--clip]`.
- The intro still is swingRev 18's first dealt course; **the intro demo stays stopped until recorded on swingRev 18**.

## Stage 2: effects and the reveal (15 Nov 2026; display and sound only, no stamp)

Each effect is drawn from the sim moment it observes (`swingEffects.renderer.ts`; the out-of-reach press in
`swingPress.ts`), at most 900 ms, never holding an input back, calm under reduced motion or effects: the grab's vine
flex (`swingGrabFlex`, from `grabTick`), the speed streak while flying at gate speed or faster, the streak meter under
STREAK (eight segments, `swingStreakMeter`; the burst on the grab that pays a block), the out-of-reach tint (the stage
notes each press, `noteSwingPress`; the sound observer judges it three ticks on, `observeSwingPress`), the pterodactyl's
shadow (`swingChaseAge`, from the clear tick of the stretch before `chaseFrom`; its screech and wingbeats wait
`PTERO_SHADOW_TICKS`), and the end banner with the stretches tallying (`drawSwingEnd`; the stage holds its submit
`SWING_END_HOLD_MS`, 1.6 s). Sounds: `swing.ropeSnap`, `speedWhoosh`, `streakMeter` (a pentatonic step a grab),
`streak`, `outOfReach`, `pteroShadow`, `courseCleared`, `stretchTally` (rows in `docs/sound-cues/arcade-effects.md`).
The reveal's run picture (`SwingRunPicture`, `traceSwingRun` through `replaySwingRun`'s observe, `drawSwingRunPicture`):
course %, stretches (the one count, 51), under par and gates big over the course drawn as a path of its stretches. Older
stamps draw no run picture (their reveal lines remain in `Reveal`).

## Stage 3: the canopy and a readable reveal (15 Nov 2026; display only, no stamp)

- **The canopy** (every jungle revision): four rows of lit leaf clusters packed back into the canopy mass
  (`paintCanopyLeaves`, `CANOPY_ROWS` in `swingJungleArt.renderer.ts`), seeded by world x, clipped to the mass so its
  underside is still the sim's ceiling line, darkened with the deepening jungle (`canopyShade`); the screen fill's canopy
  band beside the world draws the same rows. Each near trunk's tile carries a crown of leaves under the canopy, a spray
  part way up and five sprigs down its length in the shade's own greens (`paintLeafCluster(..., soft)`: no midrib or
  sheen); the far trunks' sides fade into the haze. The backdrop stays at most 60 % of stage 1's luminance spread and edge
  energy at every camera (swing-overhaul-check 13). Drawn in code and cached per size: no image shipped.
- **The reveal's run picture** (`swingRunLayout`): the 51 stretches fold into rows that keep each at least
  `SWING_RUN_MIN_CELL` (34) px wide on the reveal's real width (8 a row and 7 rows at 375 × 667, 9 and 6 at 390 × 844),
  `SWING_RUN_ROW_H` (46) px apart, with `SWING_RUN_MARKS` (6 px lines, 11 px drops, 12 px gate posts, a 14 px wedge, an
  18 px flag) and the fall count at `SWING_RUN_TEXT_PX` (13); the legend is text-sm (14 px). The canvas is drawn at its
  CSS size, so these are on-screen pixels; swing-overhaul-check 12 measures them at both sizes.

## The Action overhaul (15 Nov 2026, phase 2 step 4; display only, swingRev 17)

Joe's review (`docs/design/game-reviews/action.md`). No stamp: the course, rules, timings and scores are unchanged
(swing-overhaul-check replays the dealt courses' witnesses at 200 and the runs recorded for rev 17 to the same score).

- **One stretch count.** Every dealt course has **51 stretches** (`swingAssaultCounts(state).sectionTotal`; the 45 in the
  scoring table is only the pars' divisor, `SWING_V17_PAR_STRETCHES`). The HUD shows the stretch in play ("STRETCH 23 /
  51"); the reveal's course line says the share and the stretches cleared in one line ("85 % of the course, 44 of 51
  stretches cleared"); the separate "7 stretches left to clear" line is gone on swingRev 17 (`nearMiss.ts`), so the
  reveal no longer shows two counts side by side.
- **The setting deepens.** `swingJungleDepth` (0 at the start, 1 by the finish platform, from the sim's camera and the
  course's last ledge, so the same for every player and replay) darkens and cools the backdrop only (a veil over the far
  crowns and mid trunks, hanging moss curtains from a third of the way), dims the canopy's leaves a little and takes the
  river darker. Every vine, platform, gate and the hero are drawn over it at full contrast.
- **Calmer backdrop.** Softer light shafts, crowns closer to the haze with a low mist over them, mid trunks half as
  strong, so the vines and the hero stand out.
- **Better water.** Three waves (at most 1.45 px off the sim's floor line), a lit band under the surface, ripple lines
  drifting with the current at two depths, and small glints travelling along the surface that twinkle; still under
  reduced motion.
- **Hooks more obvious, less glow.** The grab loop is 12 px (was 10): a dark centre, a thick dark rim and a bright
  cream ring, a gold knot with an outline; the glow round it is smaller and fainter (`JUNGLE_LOOP_R`). A grab is by
  reach, so the loop's size changes nothing in play.
- **The hero and rope.** The held vine is 1.35× as thick (`SWING_JUNGLE_ROPE_W`). The figure is already as large as its
  10 px hit circle and art-check's approved Grappler allowance allow (its hands reach ±15.25 px, its head 19.25 px up);
  instead it gets a dark pool under the figure inside a smaller warm glow, so its gold and black read at once against
  leaves, trunks, water and the deep shade. Drawing it larger needs Joe's decision (a larger allowance, or a larger hit
  circle on a new stamp with a re-proved deal).
- **Bigger HUD.** The Action HUD's chips drawn 1.3× (`SWING_HUD_SCALE`: the 10 px label was about 8.7 px on a 390-wide
  phone, now about 11.3; values about 17); the platform's PAR label 14 px (was 11).
- **Intro.** A real still from the game's renderer: swingRev 17's first dealt course a second and a half in (`ArtStill`).
- **Sounds.** The release is pitched by its speed (0.85× to 1.25×); new slots, silent until Joe's files
  (`docs/sound-cues/action-elevenlabs.md`): `swing.ropeSnap` on every grab, `swing.speedWhoosh` on a release fast enough
  to light a gate, `swing.courseCleared` when the course is cleared (all three wired now), and `swing.streakMeter`,
  `swing.outOfReach`, `swing.pteroShadow`, `swing.stretchTally` for stage 2's effects.
- Frames: `bun scripts/shots/swing-overhaul-frames.ts [--root=<main checkout>] [--tag=before|after] [--clip]`.

### Levels (swingRev 18, 15 Nov 2026; Normal is today's game)

Joe's levels: "Easy longer reach, few sliding vines, relaxed stall limit, no pterodactyl, all stretches lit; Normal
today; Hard more sliding vines, tighter stall limit, pterodactyl last quarter faster; Expert slightly shorter reach, a
few more sliding vines than Hard, a little tighter stall limit, pterodactyl last quarter faster, 7 dark stretches." The
deal stamps the puzzle's `level` (swingRev 18 only) and deals a course from that level's own proved deal
(`SWING_LEVEL_DEAL`, `src/lib/duel/swingLevelDeal.server.ts`, `bun scripts/swing-slide-deal.ts --rev=18
--level=<level> [--check]`: 24 courses a level whose flawless oracle replays to exactly 200 through `replaySwingRun` at
the level; witnesses `scripts/fixtures/swing-level-<level>-witness.json.gz`; dropped: Easy 55 of 79, Hard 24 of 48,
Expert 20 of 44, Hard and Expert rebuilt on 16 Nov 2026 with the vine's swing below). The sim reads the level into the state's `lvl` (absent at Normal, so a Normal state, course and score
are exactly today's: swing-levels-check 1 against 6 courses and 18 runs recorded on de3bec96,
`scripts/fixtures/action-levels-legacy.json.gz`). Settings: `SWING_LEVELS` in `swing.ts` (the registry's
`GAME_LEVELS.swing` repeats them for display); a change to one needs a new stamp.

| Lever (`SWING_LEVELS`) | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Reach in play / built with | 250 / 220 px | 220 px | 220 px | 205 / 205 px |
| Sliding vines a quarter | 0, 1, 2, 2 | 0, 4, 6, 8 | 2, 6, 8, 10 | 3, 7, 9, 11 |
| Streak stall limit | 200 ticks | 150 | 55 | 50 |
| Pterodactyl (last quarter) | none | 2.4 px a tick | 3.2 px a tick | 3.4 px a tick |
| Dark ledge runs | none (all lit) | 6 | 6 | 7 (`runs` 3,2,2,3,2,3,2, a run every 5 blocks) |
| Course part full at | 50 % of the way | 70 % | 70 % | 70 % |
| Vine swing (gravity on a held vine, `swing`) | 100 % | 100 % | 125 % | 145 % |

The parts (course 110, pars 40, gates 10, streak 40 = 200), the 90 s run and the stretch restarts (no slip ends a run)
are swingRev 18's at every level; Easy's course part is full sooner (a level's "full at"). How it works in the sim:
`withLevel` sets the reach (build reach while a course is built, play reach while it is stepped) and the level for the
builder, as `withBody` sets the body, so every other revision steps exactly as before; the step reads the stall
(`swingStall`) and the pterodactyl's pace from the state; `swingDarkFrom` lights everything on Easy; the builder places
each level's sliding hooks (the first quarter too) and drops the pterodactyl on Easy. Builds: median ~0.2 / 0.2 / 0.3 /
0.7 s on a desktop core (Normal / Easy / Hard / Expert, more under load); `RoundIntro` builds the level's course while the
intro is up (`prepareSwingCourse(seed, rev, level)`).

- **The vine's swing** (16 Nov 2026, Joe: "add levers that test human timing rather than the route"): on Hard and
  Expert a held vine swings faster (`SWING_LEVELS.swing`, the gravity in `moveBody`'s rope branch read from the level
  while it is built or stepped; flight, reach and every other rule unchanged; Easy, Normal and every older revision at
  100 %, so their states step exactly as before). A faster swing turns further each tick (|ω| after a quarter second from
  the same hang: Normal 4,652, Hard 5,724, Expert 6,540 in the sim's units, swing-levels-check 2q), so a release a tick
  early or late flies a plainly different line and the hook that line reaches comes and goes sooner: a test of the
  player's timing, not of the route. The courses are built and proved on the same swing (the builder's reach test steps
  the faster vine), and the flawless oracle still hits its exact tick, so each rebuilt deal keeps exactly 200 on every
  course. Levers kept on the route (reach, stall, pterodactyl) are unchanged: tightening them broke the proof before.
- **"King of the swingers"** ("Get 70 % of the way on Expert", the Course part full) is met on every sampled Expert
  witness (swing-levels-check 7b), on the rebuilt deal as on the first.
- **Why the stall limits are where they are.** The elite bot's grab-to-grab gaps run 15–68 ticks (median 22, 95th
  percentile 42), so Joe's "about 130" changed nothing for strong players. At 40 / 32 ticks the near-perfect bot fell to
  about 166 on Expert, but the flawless oracle no longer reached 200 on any course (0 of 6), so no proved deal could be
  built; 55 / 50 is the tightest where it still does (about 1 course in 3–4).

### Measured (16 Nov 2026, with the faster vine on Hard and Expert; information only)

`bun scripts/action-levels-bands.ts swing --level=<level> --seeds=6 --each` (real deals, graded by the server; human
limits: a ledge press reacts no sooner than 0.25 s, a grab comes no sooner than 0.15 s after the release; a release on
the swing is a timed moment with the level's own timing error). Averages over 6 dealt courses a level; Joe: bots play
differently from people, and his playtest decides.

| Bot | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Weak | 88.3 | 61.8 | 67.3 | 67.2 |
| Average | 112.5 | 86.3 | 89.0 | 78.5 |
| Good | 138.8 | 114.5 | 114.7 | 111.7 |
| Great | 158.2 | 156.5 | 147.2 | 157.7 |
| Near-perfect | 196.8 | 191.7 | 198.0 | 195.2 |
| Elite | 199.0 | 198.8 | 199.5 | 198.0 |
| Flawless | 200 | 200 | 200 | 200 |

What it shows: the bots plan their releases with the sim's own look-ahead and the elite bot's timing error is about half
a tick, so the faster swing barely touches it (the deal's proof plays at an exact tick, as it must). The average player
drops on Expert (78.5 against Normal's 86.3); weak and great move by noise-sized amounts on six courses. The faster swing
is a design change for people's timing, kept without re-tuning (Joe, 16 Nov 2026).

Expert courses to play (dealt seeds, the human-limited elite's server score): 416796831 (200, the gallery clip),
519412512 (198), 527841388 (198), 1116863695 (198), 1492875028 (196). "King of the swingers" (70 % of the way on Expert) is met on
every Expert course's witness (swing-levels-check 7b; with `CHECKS_FULL=1`, all 24).

## The jungle canopy (3 Nov 2026, the Action polish; display only, swingRev 17)

Joe's audit: the hooks were tiny yellow dots on a mostly black screen, the rope and player small, and it looked like
Roofbound (both dark lava caves). swingRev 17 (the revision rooms deal) draws a prehistoric jungle canopy
(`src/lib/arcade/swingJungle.renderer.ts`, dispatched from `drawSwingArtWorld` on `state.slide`; every earlier revision keeps
its cave) with the same rules, course and timings, every shape on the sim's own geometry: the canopy is the mass above the
ceiling line, the river the floor line (a miss drops you in), grab points are knotted vine loops at the anchors hanging from
the canopy with a glow (swinging vines for the sliding hooks, drawn where the sim has the hook this tick, their travel a faint
dotted arc), ledges are tree platforms, squeezes a hanging trunk over the roof rectangle and a mossy boulder stack over the
floor one, speed gates bamboo posts, the dark ledge runs the canopy's deep shade (the same rule, in green-black), the dragon a
pterodactyl (its beak on the catch line; "PTERODACTYL n m" at the left edge). The backdrop is layered: a green haze, distant
tree crowns at slow parallax, mid trunks with lianas and light shafts. The hero fills the sim's 10 px body radius (±11 px;
it was about ±8) with a soft light round it, on a thicker vine. The HUD is the Action HUD's chips (STRETCH and STREAK; the
stretch's PAR clock with a bar, and GATES). The help, intro still and tile say vines, platforms, the river and the
pterodactyl. Sounds (Joe's recordings since 6 Nov 2026, docs/sound-cues/retheme-nov-2026.md): `swing.vineCreak` on a
grab, `swing.release`, `swing.land`, `swing.gate`, `swing.streak` (each streak block of 8), the `swing.slideVine` loop on a
sliding vine, `swing.splash`, `swing.pterodactyl` with its `swing.wings` loop, `swing.pteroCatch`, and the `swing.jungle`
ambience bed. (Until 15 Nov 2026 this page said the streak and the sliding vines had no sound and the bed was silent.)


29 Oct 2026. Joe's direction after swingRev 14: it went too far, all ledges and hooks. Grappler (`swing`) is mostly
the old swinging game again, with short stretches of the assault course mixed in, on a new stamp, **swingRev 15**
(`SWING_REV_REWORK`, one above swingRev 14). Rooms, practice, the daily and challenges deal it; every earlier
revision (no stamp, 2–14) plays and scores exactly as before (swing-rework-check replays 60 runs recorded on
unmodified main, `scripts/fixtures/swing-rework-legacy.json`, 12 of them swingRev 14). `ROUND_MAX.swing` stays 200.

## The course

- **27 blocks** (`SWING_V15_BLOCKS`): 23 swinging stretches and 4 ledge runs (in seeded bands, never first or last): 33
  stretches in all. The course is long enough that only the fastest players finish inside the minute (a flawless run
  in about 55 s), so distance still separates the best players (clearing the course itself pays nothing).
- **Swinging stretches (about 80 % of the course's length):** 3–5 hooks each, swung hook to hook through the cave
  with no ledges. Hooks are spaced at least 140 px apart (the old cave's were 110–190 px with many more in reach),
  so about one hook is in reach at a time and each grab is a choice. Hold grabs the nearest of the stretch's hooks
  (or the next stretch's first, which clears the stretch); let go to fly. A stretch before a ledge run ends by
  landing on its first ledge; the last stretch ends on the finish ledge.
- **Ledge runs (about 20 %):** swingRev 14's sections, 3, 2, 2 and 3 of them (`SWING_V15_RUNS`): a start ledge, one
  or two hooks, a landing ledge, the section's hooks only; the first and last runs each hold a **squeeze**.
- **A miss** (the lava, or a squeeze's rock): on a swinging stretch the hero is back hanging from the last of its
  hooks they held (swingRev 4's start pose; the start ledge if they have not grabbed one yet), on a ledge section back
  on its start ledge (rev 14). Held still for 0.4 s; the clock keeps running; what was picked up since that hook or
  ledge is put back (a swinging stretch banks its pickups at each new hook, a ledge section when cleared). Joe set
  the restart rule for the ledge stretches; for the swinging ones, restarting the whole stretch made an ordinary
  player replay 3–5 hooks for every miss (an average bot restarted one stretch 35 times), so the last hook is the
  restart point and every hook's hang is proved to have a fair window on to the next.
- **The dragon** only chases over the last quarter: it appears as the hero starts the first stretch beyond three
  quarters of the course's length (rev 14's pace, catch and back-off).
- **Speed gates (5)** sit on the natural line between two hooks (a well-timed release flies through at 3.5 px a tick
  or faster: the swinging course flies slower than rev 14's ledge kicks). **Gems (5)** sit on harder lines: a
  flight to the next hook that only two or three of the releases reaching it share. **Stars (5)** sit on a tighter
  swing: where the rope reeled in (swipe up) runs, well inside the plain swing, on a swing that still reaches the
  next hook. Each kind is spread over the course in its own seeded bands.
- **Par per stretch:** a swinging stretch's planned route + 15 ticks + 5 a hook; a ledge section rev 14's (its
  fastest proved route + 50). Beaten by 30 ticks or more pays the stretch's whole share.
- **Identical for every player**, built and proved from the seed alone in the sim (`initV15`, ~100 ms a course): each
  hook is placed from the planned release and grab of the swing before it, and kept only if the planned grab takes
  it with a good swing after, releases a tick either side and grabs two ticks either side do too, four or more
  release ticks reach it, the restart's hang from the hook before reaches it on four or more release ticks within a
  few swings, the hop before's near misses reach it, and every
  earlier grab of the stretch still takes its own hook. `swingReworkPlan(seed)` returns the course's witness: its
  planned route and the line each gate, gem and star was proved on.

## Scoring (`swingReworkParts`, `swingBandPartsV15`)

| Part | Points | How |
|---|---|---|
| Course (core) | 140 | 140 × the share of the course's length behind the hero: every stretch cleared, and up to nine tenths of the one in play. A straight line (`SWING_V15_BAND_CURVE`, per mille). |
| Pars | 30 | Shared evenly by the stretches; each pays its share by how far under par it was cleared (the further under, the more; full at 30 ticks under). |
| Gates, gems, stars | 30 | 2 each for the 5 gates, 5 gems and 5 stars banked (10 a kind). |
| Clearing the course | 0 | |
| **Total** | **200** | No rising scales. No input scores 0; any input at least 1. |

## Skill bands

The bots (`scripts/arcade-skill-bands/bots/swingRework.ts`) look ahead with the sim's own rope physics and grab rule
(`swingBotKit`, perception only) and play every release and grab with the Human's timing error; the better levels
chase par and pickups, reel in for stars and (near-perfect and up) pick grabs that set up the next swing's pickups.
Medians on the six stored courses (`scripts/fixtures/swing-rework-runs.json`):

| Level | Median | Range (6 courses) |
|---|---|---|
| Weak | 52 | 28–57 |
| Average | 76 | 68–88 |
| Good | 91 | 83–103 |
| Great | 132 | 116–141 |
| Near-perfect | 172 | 152–175 |
| Elite | 179 | 169–192 |
| Flawless | 188 | 162–192 |
| Random | 7 | 5–14 |

On every course flawless > great > good. Only flawless (and some elite runs) clear the course inside the minute;
an ordinary (average) player stays within 68–88. Every played run scores 1 or more; no input scores 0.

## Build time

The build proves every hop in the sim. Measured in headless Chromium on 40 courses each: about 60–130 ms a course
unthrottled (the first in a fresh page 110–170 ms), **260–550 ms at a 4× CPU throttle** (median 267, first in a fresh
page 430–545) and 390–770 ms at 6×. That would be a visible pause at round start on an iPhone 11, so RoundIntro builds
the course while the intro is up (`prepareSwingCourse`, 120 ms after the intro's first paint; rooms and practice); the
round's own init is then a cache hit (under 0.1 ms at 4×). Async rounds (the daily, challenges) only receive their seed
when the round starts (by design), so they still build then.

## Checks

swing-rework-check (old rounds, dealing and identity, the course's structure on sampled seeds, the witness played
through the real sim clearing every stretch 30+ ticks under par with every gate, gem and star taken on its line and a
restart's hang reaching the next hook, the rules, the parts summing to exactly 200, the stored skill-band runs and
their medians, text, build time). swing-assault-check now deals swingRev 14 through `pinSwingPreRework`, its live
help-text assertions moved to swing-rework-check on the new text (as swingRev 14 did with swing-x200-check's). Updated
for the new deal: arcade-batch3, arcade-tuning-a/c/f2/g3, swing-rev8, swing-x200, six-game-scoring (the dealt stamp
and the intro text); arcade-self-replay gained `swing/rework` (appended); the replay fixture a rev-15 run (appended);
the room module (`scripts/x200/swing.ts`) deals rev 15.

## Follow-ups

- The intro demo needs recording on swingRev 15 (until then the intro shows its still).
- Screenshots: `screenshots/grappler-rework-oct-2026/` (`bun scripts/shots/swing-rework-shots.ts`): a swinging
  stretch, a ledge stretch and a squeeze at 414×896 and 375×667 (renderer frames in the play-screen box; the header
  is a stand-in).

# swingRev 16: the dark ledge runs, 90 s (1 Nov 2026)

Joe's notes on the swinging course, on a new stamp, **swingRev 16** (`SWING_REV_DARK`, one above swingRev 15). Rooms,
practice, the daily and challenges deal it; swingRev 14 and 15 (and every earlier revision) play and score exactly as
before (swing-dark-check replays 24 runs recorded on unmodified main ae1efbe, `scripts/fixtures/swing-dark-legacy.json`,
12 each of swingRev 14 and 15). Every rule is gated on the state's `dark` marker.

## What changed

- **90 s** (`SWING_V16_RUN_TICKS`, 5,400 ticks; the round clock `SWING_TIME_MS` 93 s). Older swingRev rounds still end
  at their own 60 s (the sim ends them; their clock shows 30 s unused, as Gemstone's and Tempo's did).
- **A longer course to fit the 90 s**: 42 blocks (`SWING_V16_BLOCKS`, was 27) with six ledge runs (`SWING_V16_RUNS`
  3, 2, 2, 3, 2, 3; was four) and three squeezes (was two), built and proved by rev 15's builder on its own stream
  (`V16_SHAPE`: the same hooks, ledges, proofs, features and pars, about 83 % of the length swinging, 51 stretches).
  Same gates, gems and stars (5 each). Decision: the course was lengthened rather than kept, so that, as on rev 15,
  only the best players reach the end and distance still separates the top levels (the same 27 blocks over 90 s would
  have every great player finishing; the length was fitted with the skill bands, below).
- **The dragon** still appears at the first stretch past three quarters of the course's length (`chaseFrom`, 750 ‰), so
  on the longer course it still chases only over the last quarter (rev 14's pace).
- **The ledge runs go dark** (`swingDarkFrom`, `swingHookLit`):
  - on the swinging stretch that ends on a ledge run's first ledge, everything past that ledge is dark: the sign a
    ledge run has started;
  - on a ledge section, everything past its landing ledge;
  - on the run's last ledge, everything past the next swinging stretch's first hook, until that hook is grabbed;
  - landing lights the next small part (up to the next ledge, or the first hook of the swinging part after the run),
    the newly lit cave brightening over a third of a second (display only).
  A hook in the dark **cannot be grabbed** (the step's grab rule skips anchors at or past `swingDarkFrom`), and the
  renderer draws no hook there and a near-black veil over everything past it, from the same function, so a hook is
  drawn exactly when it can be grabbed. The bots' look-ahead (`swingBotKit.target`) reads the same dark: they never aim
  at a hook they cannot see.
- **The ledge-run dim** (display only, `swingLedgeDim` / `drawLedgeDim` in `swing.renderer.ts`, rev 16 states only):
  from the stretch that ends on a run's first ledge until the dark lifts at the first hook after the run (exactly while
  `swingDarkFrom` is set), the whole scene is dimmed under a soft vignette (25 % in the middle to 55 % at the corners,
  about 30 % over the view), on top of the dark past the next ledge, so a platform section reads even when the camera
  puts the dark at the screen's edge. It fades in over 20 ticks from that stretch's start and out over 20 ticks from the
  grab that lifts it (on or off with reduced motion); the HUD and the edge warnings are drawn over it. The vignette is
  built once per canvas and world size, one fill a frame.

## Scoring (unchanged parts)

| Part | Points | How |
|---|---|---|
| Course (core) | 140 | 140 × the share of the course's length behind the hero (straight line, `SWING_V16_BAND_CURVE`, per mille). |
| Pars | 30 | As rev 15. |
| Gates, gems, stars | 30 | 2 each for the 5 of each kind. |
| **Total** | **200** | No input 0; any input at least 1. |

The core's maximum is fixed (the whole course), so it is full at the course's end, not at a measured median; the
course length is what is fitted to 90 s. Measured near-perfect median: see the table below (course ‰ column).

## Skill bands (room seeds 0–11, `bun scripts/swing-rework-bands.ts --rev=16`)

Before (swingRev 15, 60 s, 27 blocks) and after (swingRev 16, 90 s, 42 blocks, the dark), the same bots
(`scripts/arcade-skill-bands/bots/swingRework.ts`; the dark is seen through `swingBotKit.target`), room seeds 0–11,
every run through the server's replay:

| Level | rev 15 median (range) | rev 16 median (range) | rev 16 core | rev 16 course ‰ |
|---|---|---|---|---|
| Weak | 54 (28–59) | 50 (23–61) | 45 | 322 |
| Average | 76 (63–88) | 66 (61–77) | 62 | 448 |
| Good | 91 (80–103) | 90 (82–100) | 79 | 571 |
| Great | 127 (116–141) | 132 (114–141) | 105 | 750 |
| Near-perfect | 170 (152–175) | 169 (153–182) | 122 | 878 |
| Elite | 179 (169–192) | 183 (159–194) | 134 | 958 |
| Flawless | 186 (162–192) | 184 (167–195) | 137 | 985 |
| Random | 7 (3–14) | 8 (1–13) | 7 | 56 |

On every course flawless > great > good (12 of 12, both revisions). The six stored courses
(`scripts/fixtures/swing-dark-runs.json`, room seeds 0–5, the ones swing-dark-check holds): weak 55 · average 66 ·
good 88 · great 132 · near 169 · elite 182 · flawless 188 · random 6, every gap at the top 6 or more.

**Fit to 90 s:** near-perfect reaches a median 878 ‰ of the course (rev 15: about 886 ‰, core 124), flawless 985 ‰
(rev 15: 986 ‰), so the 42-block course sits where rev 15's 27 blocks sat in the minute. Tried and dropped: 40 blocks
(elite median 994 ‰, elite 187 = flawless 187) and 45 blocks (flawless 913 ‰, median 171 against elite 169).

**For Joe:** over all twelve courses the elite and flawless medians are close (183 and 184): the flawless bot banks
fewer gates, gems and stars than the elite one (20 against 22) and its pick barely moves with its pickup appetite
(tried 0.3–1.0: the same runs), so at the top the gap comes from distance and pars alone. The six stored courses keep a
clear gap (182 → 188). A wider gap would need a look at the flawless bot, or a game change; neither was in scope.

## Checks

swing-dark-check (old rounds; dealing; the course's structure; each course's own planned route played through the real
sim, the dark included, clearing every stretch 30+ ticks under par with every pickup on its line; the dark's rules and a
press-by-press probe along the witnesses that a hook is grabbable exactly when it is drawn lit; the 90 s clock; the
parts and 200; the stored skill-band runs `scripts/fixtures/swing-dark-runs.json` and their medians; the texts; build
time). swing-rework-check now deals swingRev 15 through `pinSwingPreDark`. The room module (`scripts/x200/swing.ts`),
the arcade-standard entry, the self-replay list (`swing/dark`, appended) and the replay fixture (one rev-16 run,
appended) follow rev 16.

## Follow-ups

- The intro demo needs recording on swingRev 16 (until then the intro shows its still).
- Screenshots: `screenshots/arcade-tuning-nov-2026/grappler-dark-*.png` (`bun scripts/shots/swing-dark-shots.ts`): a
  ledge run coming up, a ledge section before and after its landing, the run's last ledge, at 414×896, and the computer
  layout (1366×768, `tall`). On a ledge section the camera frames the section with its landing ledge near the right
  edge, so the dark shows there as a strip at the edge; the ledge-run dim over the whole scene marks the section anyway.
  `grappler-dark-lifted-414x896.png` shows the scene once the first hook after the run is grabbed (the dim lifted).
- Build time: about 1.5× rev 15's (about 130–230 ms a course here unthrottled, so roughly 0.4–0.8 s at a 4× CPU throttle), still built while the intro is up (`prepareSwingCourse`); async rounds (the daily, challenges) build at the round's start, as on rev 15.

# swingRev 17: sliding hooks and the clean-swing streak (3 Nov 2026)

Joe's brief on Grappler, on a new stamp, **swingRev 17** (`SWING_REV_SLIDE`, one above swingRev 16). Rooms, practice,
the daily and challenges deal it; swingRev 15 and 16 (and every earlier revision) play and score exactly as before
(swing-slide-check replays 24 runs recorded on unmodified main 6326101, `scripts/fixtures/swing-slide-legacy.json`, 12
each of swingRev 15 and 16, recorded by `scripts/swing-slide-legacy.ts`). Every rule is gated on the state's `slide`
marker (rev-17 states also carry rev 16's `dark`, rev 15's `rework` and rev 14's `assault`).

## What changed

- **Kept:** 90 s, rev 16's course shape (42 blocks, six dark ledge runs, three squeezes), the dark rule, the ledge-run
  dim, the dragon over the last quarter, pars and gates. The course is built by rev 16's builder on its own stream
  (`V17_SHAPE`, salt `0x1f83d9ab`).
- **Removed:** the gems and the stars (the brief's "coins and diamonds": *assumption*, Grappler's coins are its gold
  star coins and its diamonds its cave-crystal gems). Rev-17 courses deal neither, so nothing draws or pays them.
- **Gates (5)** sit on the course's own planned line between two hooks (the witness flies through every one), near the
  middle of the hop, with a taller opening than before (`SWING_V17_GATE_HALF`, 100 px: the bots showed rev 16's 44 px
  opening on the planned line was only ever taken by the planned body itself), all inside the first 65 % of the
  course's hops (`SWING_V17_GATE_SPAN`), the part every good run reaches.
- **Sliding hooks** (`SwingSlider`, `swingSlideDx`, `swingAnchorAt`): some hooks of the swinging stretches slide back
  and forth on a short level rail, an integer triangle wave on the round's tick: half-length 20–32 px, period 120 or 180
  ticks (both divide 1800 and are multiples of 4), phase seeded. **None in the first quarter of the course, then 4, 6
  and 8** in the next three (`SWING_V17_SLIDERS`, 18 in all). Never a stretch's first hook, never two in a row, never a
  ledge section's hook. A press grabs a sliding hook where it is at that tick (drawn where the sim has it, so what you see
  is what you grab), and it **stops there for the rest of the run** (`slideStop`: the anchors are copied with that entry
  changed, so the rope's physics is a fixed hook's and nothing else moves). They follow the dark rule: a sliding hook in
  the dark can't be grabbed (`swingHookLit` reads its live place; the dark's edge allows for its rail's far end).
- **The clean-swing streak** (`slideGrab`, `swingStreakNow`): a grab of a new hook (further than any grabbed before)
  within `SWING_V17_STALL` (150 ticks, 2.5 s) of the last grab or landing extends it; a longer wait starts it again at 1;
  a miss or the dragon's catch ends it (it counts again after the 0.4 s hold); re-grabbing a hook already held adds
  nothing. Every 8 in a row (`SWING_V17_STREAK_BLOCK`) pays 2 (`SWING_V17_STREAK_EACH`), up to 40. The HUD shows
  "STREAK ×n" top right (gold from 8), "GATES n / 5" under it.

## Identical for everyone, and proved

The course is built and proved as rev 16's (every hook from the planned swing before it, restart hangs, near misses,
landings). Then `slideCourse` plays the course's **own planned route** through the step itself (`slideWitness`: each
hop's planned release and grab, each landing's planned release, each ledge's press as soon as the hero is centred; past
90 s the clock is moved back 1,800 ticks, a whole number of every rail's period), and adds the sliding hooks quarter by
quarter, one from each seeded band of candidates: a candidate's rail is phased so that it is **at home exactly when the
route grabs it** (so the route is unchanged), and it is kept only if:

- its rail clears the roof by 40 px at both ends;
- every press of the route in its stretch still takes the hook it took (with the sliding hooks where they are then);
- a restart's hang from the hook before reaches it on 3 or more release ticks **at each of 8 phases of its rail**;
- the route's swing on the hook before has a window of 3 or more releases on to it;
- a hang from it, stopped at either end of its rail or at home, reaches the next hook on 4 or more release ticks.

Finally the route is played again on the finished course and must make exactly the same input and grabs.
`swingSlidePlan(seed)` returns the witness: the planned route as input (`witness`) and the tick it grabs each sliding
hook (`slideTicks`).

## The deal: 200 proved on every dealt course (3 Nov 2026 follow-up)

Joe's follow-up: a perfect run reached 200 on only 10 of 24 courses, so 200 is now proved on every course a room deals,
as Apex's deal does. `scripts/swing-slide-deal.ts` builds each candidate course (the sim's own builder above, sliding
hooks phased to its planned route), lets the **oracle** play it (the flawless-level skill-band bot, no timing error) and
keeps the seed only when the oracle's log scores **exactly 200 through the server's replay** (`encodeSwingRun` →
`replaySwingRun`, unflagged); the rest are dropped. Rooms, practice, the daily and challenges deal through
`generateSwing` from `SWING_SLIDE_DEAL` (`src/lib/duel/swingSlideDeal.server.ts`, `swingSlideDealSeed(roomSeed)`), and
each kept course's oracle log is its witness (`scripts/fixtures/swing-slide-deal-witness.json.gz`).

- **120 courses kept of the first 234 candidates (114 dropped, 51 % kept).** Every course still builds from its seed
  in the sim (any seed plays, as before; only the deal is narrowed), and nothing about the game changed: the stamp,
  parts and rules are as above.
- Why not the planned route: the builder's planned route is a deliberately steady line (each stretch 30+ ticks under
  par); through the server replay its 90 s scores 165–181 (about 36 of 51 stretches, a streak of ~113 grabs), so it
  cannot carry 200. The oracle is the flawless bot, which flies the faster lines. A second or third look-ahead stream
  never rescued a course the first missed, so the oracle has one try. The misses are near-misses (197–198: one stalled
  grab breaking a streak block, or a stretch a few ticks short of full par).
- `bun scripts/swing-slide-deal.ts --check` replays all 120 witnesses (each exactly 200, the deal exactly those
  seeds); swing-slide-check replays every eighth (all with `CHECKS_FULL=1`), each at 200 with every part at its maximum,
  and asserts rooms deal only from the list; the arcade-standard entry's perfect runs are three dealt courses' witnesses
  through the server replay.

Medians before (swingRev 17 on any course, fresh room seeds 10000–10011, the table below) → after (the dealt courses
for fresh room seeds 10000–10023, 24 runs, 19 distinct courses), every run through the server's replay:

| Level | Before | After (range) |
|---|---|---|
| Weak | 59 | 69 (21–94) |
| Average | 90 | 95 (71–108) |
| Good | 121 | 122 (73–158) |
| Great | 161 | 165 (152–174) |
| Near-perfect | 189 | 190 (186–195) |
| Elite | 195 | 198 (193–200) |
| Flawless | 199 | **200 (200–200, 24 of 24)** |
| Random | 8 | 5 (2–15) |

Flawless > great > good on 24 of 24. The top four barely move; weak rises most (59 → 69, now above its 30–60 target):
the dealt courses are ones a flawless line clears cleanly, a little kinder on average to a weak player too.

## Scoring (`swingSlideParts`, `swingScoreV17`, `swingBandPartsV17`)

| Part | Points | How |
|---|---|---|
| Course (core) | 110 | A straight line on the share of the course behind the hero (as rev 15), **full at 700 per mille** (`SWING_V17_FULL`, about the great level's median; `SWING_V17_BAND_CURVE`). |
| Pars | 40 | Each stretch cleared pays by how far under par (full at 30 ticks under), counted over **45 stretches** (`SWING_V17_PAR_STRETCHES`; every dealt course has **51**, the HUD's STRETCH x / 51 and the reveal's "n of 51 stretches cleared", so the pars are full with 45 cleared well under par), so the pars keep paying for every stretch after the core is full. |
| Gates | 10 | 2 each for the 5 (banked as before: put back on a miss since the last hook). |
| Clean-swing streak | 40 | 2 for every 8 clean grabs in a row (summed over the run's streaks), up to 40. |
| **Total** | **200** | No input 0; any input at least 1 (`stdFinal`). Earning a feature never costs core. |

Decisions: the core is full well before the course's end and the pars carry the rest of the distance (a straight core
over the whole course paid the great level too little and the near-perfect one too much for the targets); the streak
counts every block of 8 in every streak, so one miss costs the unfinished block, not the run.

## Skill bands (`bun scripts/swing-rework-bands.ts --rev=17`; the parts above)

The bots (`scripts/arcade-skill-bands/bots/swingRework.ts`) see a sliding hook where it will be at each moment they look
ahead (`swingBotKit.target(…, tick)`, `attachAt`, `grabView`: perception only, every input through the step). The
flawless level now plans as if a tick either way could happen and plays each moment exactly (rev 17 only): without it
it picked knife-edge lines past the sliding hooks and gates and fell or missed gates the elite bot took.

Before (swingRev 16) and after (swingRev 17), the same bots (the flawless level's plan floor on rev 17 only), every
run through the server's replay. Fresh seeds are room seeds 10000–10011; the room seeds 0–11 are the ones rev 16's
table used. Targets (Joe): weak 30–60, average about 90, good 120–140, great about 160, near-perfect about 175, elite
185–195, flawless 200.

| Level | rev 16, fresh (range) | rev 17, fresh (range) | rev 16, room 0–11 | rev 17, room 0–11 | rev 17 parts (24 courses: core · par · gates · streak) | rev 17 course ‰ |
|---|---|---|---|---|---|---|
| Weak | 56 (22–67) | 59 (38–87) | 50 | 62 | 53 · 2 · 2 · 6 | 343 |
| Average | 71 (66–76) | 90 (65–108) | 66 | 97 | 74 · 6 · 2 · 12 | 475 |
| Good | 90 (77–96) | 121 (105–137) | 90 | 118 | 90 · 12 · 4 · 18 | 574 |
| Great | 125 (116–142) | 161 (146–167) | 132 | 161 | 110 · 22 · 4 · 26 | 712 |
| Near-perfect | 168 (158–174) | 189 (176–193) | 169 | 189 | 110 · 34 · 10 · 36 | 892 |
| Elite | 180 (168–194) | 195 (189–200) | 183 | 198 | 110 · 38 · 10 · 40 | 975 |
| Flawless | 182 (169–189) | 199 (195–200) | 184 | 198 | 110 · 40 · 10 · 40 | 1000 |
| Random | 7 (2–12) | 8 (2–12) | 8 | 8 | | 44 |

Met: weak, average, good, great, elite (195 fresh, 198 on room seeds 0–11, a little over), flawless (199/198; 200
on 10 of 24 courses, every one 195 or more; since the deal above, 200 on every dealt course). **Not met: near-perfect** (189 against about 175): the near-perfect bot
clears about 90 % of the course with no miss and every gate, so it earns nearly the whole par, gate and streak parts;
any shape that held it to 175 left the great level well under 160 (the great bot reaches 71 % with two misses). The top
three levels are close (189 · 196 · 198 over 24 courses), as they were on rev 16 (169 · 183 · 184); every level's
median is above the one below. The stored six (`scripts/fixtures/swing-slide-runs.json`, room seeds 0–5): weak 62 ·
average 93 · good 127 · great 165 · near 189 · elite 199 · flawless 200 · random 8.

## Checks

swing-slide-check (old rounds; dealing; the course's structure and the sliding hooks' placement; each course's own
planned route through the real sim clearing every stretch 30+ ticks under par with every gate, every sliding hook
grabbed at home and no stall, and its 90 s through the server's replay; the wave, the grab and stop, the dark, and
fairness through the real step (a restart's hang catches the sliding hook at four phases); the streak's rules; the clock;
the parts and 200; the stored skill-band runs `scripts/fixtures/swing-slide-runs.json` with a stored run at exactly 200
through the server's replay, every part at its maximum; the texts; build time). swing-dark-check now deals swingRev 16
through `pinSwingPreSlide`. The room module (`scripts/x200/swing.ts`, schedule with the rails and each sliding hook at
home), the arcade-standard entry (four parts), the self-replay list (`swing/slide`, appended) and the replay fixture
(one rev-17 run, `scripts/fixtures/pending-replay-run-swing.json`, appended by the coordinator) follow rev 17.

## Follow-ups

- The intro demo needs recording on swingRev 17 (until then the intro shows its still, since 15 Nov 2026 drawn by the game's own renderer).
- Sounds: the library only when swingRev 17 shipped (3 Nov 2026); since 6 Nov 2026 the streak (`swing.streak`) and the
  sliding vines (the `swing.slideVine` loop) have recordings of their own (docs/sound-cues/retheme-nov-2026.md).
- Screenshots: `screenshots/grappler-slide-nov-2026/` (`bun scripts/shots/swing-slide-shots.ts`): a sliding hook at
  each end of its rail, the moment it is grabbed, and the streak in the HUD, at 414×896.
