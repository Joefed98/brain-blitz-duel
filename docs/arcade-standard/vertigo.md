# Vertigo on the arcade scoring standard

Live stamp: **`vertigoRev` 5**, the rolling race with its levels made real (2 Jan 2027, [below](#vertigorev-5-the-levels-made-real-2-jan-2027)).
`vertigoRev` 1 to 4 replay and score as they always did; rev 1's rules come first. Since 23 Dec 2026 the hero is drawn as a ball on every stamp; "the Dart" below is the same hero.

**Vertigo** (`vertigo`, `vertigoRev` 1, Dec 2026; Action) flies the Dart, a small light craft, down a course hung
above the clouds, built to Joe's signed round-3 mockup (#752: `docs/mockups/new-games-dec-2026/vertigo.html`,
`games/vertigo.md`, the Blender scene in `src/3d/vertigo.py`). Born on the standard: there is no older stamp. Sim
`src/lib/arcade/vertigo.ts`, course layout and chase camera `src/lib/arcade/vertigoView.ts`, 2D art (the fallback and
the overlay) `vertigo.renderer.ts`, 3D view `src/lib/three/games/vertigo3d.ts` (models `scripts/three-art/vertigo.py`),
stage `src/puzzles/vertigo.tsx`, replay `replayVertigoRun(seed, raw, rev, level)`, check `scripts/vertigo-check.ts`,
oracle `scripts/vertigo-oracle.ts`.

## Rules (vertigoRev 1)

- A 45 s run (48 s round clock), or until the Dart goes through the finish gate (a win) or over the edge (a loss). The
  sim is 2D and track-relative: `s` along the course, `u` across the deck, `h` a hop's height, in course units
  (`VG_U` = 1024 sim units to one of the mockup's units). The course's bends exist in the sim only as a sideways drift
  on turn pieces (outward, on the Dart and its steering target alike), so a turn must be steered into; the 3D view and
  the 2D art lay the same pieces out in the world (vertigoView.ts) and never write to the sim.
- **One input kind** (k1) a tick: `a` the steering change (±4 units; the thumb's slide, relative), `b` 1 to hop, `c` 1
  to spend a boost cell. The Dart chases its steering target at `VG_LAT` (96) a tick, held within ±2.6 units.
  A 40-tick launch only steers; a hop lasts 48 ticks (0.8 units high) and is taken only on the deck; a boost lasts 96
  ticks at ×1.5 and needs a cell. The speed rises a fifth over the course (`VG_RAMP`).
- **Pieces**: decks (some turning), glass (narrower, some turning), tiles (three columns in rows of 0.8 units; weak
  tiles hold `VG_WEAK_GRACE` ticks, then drop), gaps (must be hopped), sliding platforms (ride the platform, 60 % of
  the deck's half width, or hop it), the start pad and the finish deck with the gate 0.6 units in.
- **Boost cells**: riding an edge strip (amber, 62–96 % of the half width) on the ground for 36 ticks fills a cell, one
  a strip, up to three; the run starts with one.
- **Gems** (40 points on the share taken): an arc over every gap and platform (the sides at the height a centred hop
  passes them), three on the inside line of every turn (on tiles, the sound tile of that row), two on each strip.
- **The deal** (`vgDeal`, from the room seed and the level): the course's pieces (every level's own set plus menu
  draws to about 30 s at plain speed, shuffled), turns, weak tiles, platform timing, strips and gems. The course is
  drawn again (up to 40 times; 1.1 draws on average) until the oracle takes every gem and reaches the gate under the
  plain-speed time, so every deal at every level can reach 200. The oracle's finishing tick is the deal's par.
- **Controls** (`vertigoRev` 1 and 2; rev 3's are below): drag in the strip at the bottom to steer (the Dart moves as far as the thumb slides), tap it to hop,
  swipe up to boost. Computer: ← → or A D steer, Space or ↑ hop, Shift or W boost.
- **Tilt** (phone only, Joe 22 Dec 2026; `src/lib/arcade/vertigoSteer.ts`, `scripts/vertigo-tilt-check.ts`): the phone's tilt from straight sends the same `a` (2° dead zone, full at 22°, 96 a tick, all Trial), a tap anywhere hops, a swipe up boosts, and no strip is drawn.

## Levels (gameLevels.ts mirrors VG_LEVELS; vertigo-check proves they agree)

| Level | Speed (units/s) | Deck half width | Glass half width | Curvature | Drift | Weak tiles | Platform swing | Every course has |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Easy | 2.58 | 1.35 | 0.62 | 0.10 | 10 | 18 % | — | two gaps, glass, tiles |
| Normal | 2.87 | 1.00 | 0.46 | 0.14 | 16 | 34 % | 55 % | glass in a turn, a platform, tiles, a gap |
| Hard | 3.11 | 0.85 | 0.40 | 0.17 | 22 | 40 % | 60 % | glass in a turn, two platforms, tiles in a turn, a gap |
| Expert | 3.63 | 0.72 | 0.34 | 0.20 | 30 | 46 % | 62 % | tiles and glass in turns, two platforms, the longest gap |

Widths, curvature, weak tiles and swing are the mockup's LV table; the speeds follow the design page's ×1.0 / 1.1 /
1.2 / 1.4 rather than the mockup's LV speeds. Weak tiles are 25 points likelier after a tile run's first two rows.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Course (core) | 120 | `stdLine(120, reached, course)`: the distance reached, all of it at the gate |
| Gems | 40 | `stdLine(40, gems, course's gems)` |
| Pace | 40 | a finish only: `stdSpeedInt(40, endTick, par, plain)`, all of it at the par, none at the plain-speed time |

No input scores 0; any played run at least 1. The oracle scores exactly 200 through the server replay at every level
(vertigo-check: 80 seeds a level, 400 at full depth).

## The stop rule

A lazy line, holding the centre and hopping every gap and platform on time (with its boosts at the end, or spent at
once), never reaches 200 on any dealt course at any level and its median stays under 100 (vertigo-check), so the
player must read each course's turns, tiles and platforms.

## vertigoRev 2: the race (22 Dec 2026)

Joe's agreed gameplay (`docs/gameplay/games/vertigo.md`). Everything not named here is rev 1's: the speeds, widths, turns,
drift, tiles, platforms, hop, boost, strips, input kind and controls. Every trial number is in one place, `VG2` in
`src/lib/arcade/vertigo.ts`.

- **A race to the gate**, 45 s (48 s round clock). First verified crossing wins; the score is worked out from the finish,
  and a round's placing (score, then time used) uses the finish tick of the server's replay (`src/lib/duel/raceTime.ts`,
  stored as `ms_remaining`), never the submission's arrival. Equal ticks draw. Unfinished racers are placed by the furthest
  point reached.
- **Splits** (two a course, three at Expert): a wide apron, its line down the middle; the Dart takes the road on its side
  of the line. The **wide road** swings out and back and is 120 % as long (Expert 125 %); the **short road** is narrow with
  two runs of crumbling tiles and a glass stretch. Up to one split a course (40 / 50 / 60 / 70 % of courses) offers a **high
  bridge** in place of the narrow road: 0.35 units up past a gap a plain hop cannot cross, so it takes a boosted hop at the
  edge; arriving below its floor is a fall. The wide road never needs a boost.
- **Progress** is measured in a distance both roads of a split share (the wide road's own length is folded into the Dart's
  speed along it), so progress compares at every point and the longer road never inflates a position. The room's strip goes
  on it (`src/lib/live/courseProgress.ts`); no live ghosts are drawn.
- **Falls**: a 50-tick tumble, then back on the last checkpoint (each straight deck of the shared course, the aprons, the
  start), held until 120 ticks after going over; steering is allowed while held. The clock runs on, the boost burning is
  lost, stored cells stay, and a strip already paid never pays again. A checkpoint never puts the Dart further on than where
  it fell. A fall in progress at the buzzer ends the run at the furthest point; the gate reached on the last tick is a finish.
- **Gems** only mark the racing line and the short roads. They are not collected or scored.

| Part | Max | How it pays |
| --- | ---: | --- |
| Course (core) | 150 | a straight line, `floor(150 × furthest ÷ course)`: 150 at the gate, never more than 149 short of it |
| Speed | 50 | a finish only: `stdSpeedInt(50, endTick, target, 2700)`, all of it at the target, none at the buzzer |

The target is the course's plain time by the direct roads, less what four boosts save (4 × 48 ticks), plus 60 ticks of
slack. Rooms deal only proved seeds (`src/lib/duel/vertigoDealV2.server.ts`, built by `scripts/vertigo-race-deal.ts`): 260 a
level, each at exactly 200 through the server's grade by the reference racer (`src/lib/arcade/vertigoRaceLine.ts`), and each
flown clean by the wide roads with no boost.

What the page asked to be tested (`scripts/vertigo-race-check.ts`): the centre line with timed hops never reaches 200 and
its median stays under 150; a clean short road gains at least a second on the wide one; one fall half way still leaves time
to finish; the same course with no boost spent scores about 184 to 191, by the wide roads about 178 to 183.

## vertigoRev 3: drag from anywhere (23 Dec 2026)

Joe's answers of 23 Dec 2026. The sim plays rev 3 as rev 2: the input kind, the track, the speeds, the physics and the scoring
are the same, so the same log ends the same on both. What is new is how a phone's touches become the input, and the deal.

- **The reader** (`src/lib/arcade/vertigoDrag.ts`, phone only): the whole play area takes touches and no strip is drawn. The
  thumb down longest steers, the ball moving as far as it slides at the old strip's rate. A tap by either thumb hops as it
  lifts. A flick by either thumb (26 px up within 150 ms, more up than across) boosts as it happens; a thumb still down can
  flick again once it has stopped going up. A third touch is ignored. Every number is Trial, together in `VG_DRAG`
  (`src/lib/arcade/vertigoSteer.ts`, beside tilt's).
- **Tilt and the keys** are unchanged, tilt's own tap and swipe included. A phone that gives no motion falls back to the drag
  and says so on the play area. Rounds dealt on `vertigoRev` 1 or 2 keep the strip.
- **The deal** (`src/lib/duel/vertigoDealV3.server.ts`, built by `scripts/vertigo-drag-deal.ts`): rev 2's 260 seeds a level, kept
  only when the server's grade gives 200 to both of two players. The drag player's thumb moves at most 20 px a tick on a 375 px
  phone, lifting and landing again when it runs out of screen, read by the stage's own reader; the tilt player turns the phone
  at most 2° a tick, through tilt's own mapping. Each course can also be run clean by the wide roads with no boost. Dealt: 258
  Easy, 259 Normal, 253 Hard, 219 Expert. A changed Trial value needs the deal built again.
- **The ball** (`src/lib/arcade/vertigoBall.ts`, display only, on every stamp, 2D and 3D): its radius is the sim's half width
  (0.3). It rolls about an axle square to its way of travel, by the road it covers; leans into bends; is squashed for 10 ticks as
  it takes off and as it lands (shorter only, never wider; none with reduced motion); and its shadow stays on the deck while it
  is in the air, with none over a gap. It reads the sim's state and writes nothing to it. The ball has no weight or momentum of
  its own yet: that is a later stamp.
- **Check**: `scripts/vertigo-drag-check.ts` (`--full` proves every course dealt).

## vertigoRev 5: the levels made real (2 Jan 2027)

The ranked review found that the level changed nothing in Vertigo: every player scored within a few points of themselves from Easy to
Expert, because each course was picked so that the computer players finished in the same time at every level. Joe: "Each level must be a
real step up in what the course asks, with the race rule holding on Normal and harder levels leaving less time to spare."

The race is vertigoRev 4's, below: the ball, the thumbs, the spins, the kerbs, the falls, the picture, the 90 seconds and the 150 and 50
points have not moved (`VERTIGO_REV_LEVELS`; the same sim, `vertigoRoll.ts`, told its stamp). Three things are new.

- **The level table** (`VR_LEVELS_V5`, `vertigoRollCourse.ts`). Measured section by section, narrower roads and sharper corners alone
  hardly moved anybody: what parts the players is how many sections ask for a move (a wall to go under, a sharp corner for back spin,
  stepping stones, a side spin bend, a road that splits). So each level has more of those and less plain road between them, on a longer
  course. The low road of a split now bends harder with each level and, from Normal up, always has its second gap: until now a ball that was
  only kept to the middle rolled down the short way for nothing.
- **The deal** (`vertigoDealV5.server.ts`, `bun scripts/vertigo-levels-deal.ts`): 60 courses a level, each dealt as drawn and in a mirror,
  each proved at exactly 200 through the server. The computer players' windows move on with the level instead of standing still, and a
  course that the ball kept to the middle gets down quickly is refused.
- **The target** (`grace`): all 50 speed points for a finish within 5, 4, 3 or 1 seconds of the course's best run, by level, none at the buzzer.

| | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| Base speed, hundredths of a unit a second | 360 | 394 | 430 | 455 |
| Road half width, hundredths | 122 | 108 | 98 | 85 |
| Narrow road half width, hundredths | 92 | 80 | 71 | 58 |
| Slab half width, hundredths | 84 | 76 | 70 | 61 |
| Sharpest corner | 290 | 350 | 400 | 470 |
| Side corner | 400 | 480 | 520 | 580 |
| Back-spin corner | 1,140 | 1,250 | 1,340 | 1,420 |
| A gap, hundredths | 160 to 190 | 185 to 215 | 200 to 235 | 225 to 260 |
| A long leap, hundredths | 310 to 330 | 345 to 365 | 365 to 385 | 390 to 415 |
| Bend of the low road | 130 | 170 | 200 | 230 |
| Length of the stretches, hundredths of the drawn | 78 | 95 | 62 | 56 |
| Road from start to gate, units (mean) | 340 | 365 | 380 | 406 |
| Sections that ask for a move (mean) | 4.8 | 6.7 | 8.0 | 9.0 |
| All the time points within, of the best run | 5 s | 4 s | 3 s | 1 s |
| The middle best run | 61.8 s | 65.3 s | 70.9 s | 76.2 s |
| Courses dealt (60 drawn, with their mirrors) | 114 | 112 | 115 | 113 |

The middle of 20 dealt courses a level, one race by each computer player (`bun scripts/arcade-difficulty.ts vertigo --deals=20`):

| Level | Player | Score before | Score now | Home before | Home now | To spare before | To spare now |
|---|---|---:|---:|---:|---:|---:|---:|
| Easy | Beginner | 130 | 134.5 | 0 of 20 | 2 of 20 | - | 6.4 s |
| Easy | Good | 164 | 172 | 16 of 20 | 19 of 20 | 7.8 s | 8.4 s |
| Easy | Master | 188 | 200 | 20 of 20 | 20 of 20 | 19.5 s | 23.4 s |
| Normal | Beginner | 135 | 130 | 0 of 20 | 0 of 20 | - | - |
| Normal | Good | 165 | 161 | 20 of 20 | 15 of 20 | 7.2 s | 5.4 s |
| Normal | Master | 188.5 | 196 | 20 of 20 | 20 of 20 | 19.4 s | 18.3 s |
| Hard | Beginner | 128 | 114.5 | 0 of 20 | 0 of 20 | - | - |
| Hard | Good | 169 | 147.5 | 16 of 20 | 8 of 20 | 10.6 s | 4.2 s |
| Hard | Master | 189 | 187.5 | 20 of 20 | 20 of 20 | 19.6 s | 11.9 s |
| Expert | Beginner | 131 | 109.5 | 1 of 20 | 0 of 20 | 1.5 s | - |
| Expert | Good | 158 | 139 | 18 of 20 | 3 of 20 | 5.2 s | 5.7 s |
| Expert | Master | 189.5 | 177 | 20 of 20 | 18 of 20 | 18.3 s | 7.8 s |

Over all 60 drawn courses a level, one more race each: the good player is home on 56, 51, 32 and 5 of them, the master on 60, 60, 59 and
49. The ball that is only kept to the middle and hopped over the gaps scores 150, 129, 125 and 109 (the ranked review's own players, 16
deals; it was 142, 140, 140 and 136). On Normal that is 35 below the good player.

- **Older rounds**: vertigoRev 4 and before replay and score as they did (`race-levels-legacy-check`: 80 rounds recorded on the code before this was
  written). Era pin `vertigoPreLevels` deals vertigoRev 4.
- **Checks**: `vertigo-levels-check` (`--full` for every course's corners), `arcade-difficulty-check vertigo`; vertigo-roll-check keeps vertigoRev 4 and
  the sim both stamps share.

## vertigoRev 4: the rolling race (31 Dec 2026)

Joe's agreed race (`docs/build-dec-2026/races-final-dec31.md`, "Vertigo" and his view of the drawings; the drawings are in
`docs/design/mockups-dec-2026/races/vertigo/`). A new sim, `src/lib/arcade/vertigoRoll.ts`, on courses of its own,
`src/lib/arcade/vertigoRollCourse.ts`. Every feel number is in one table, `VR`, in units and seconds.

- **The ball.** A push is a sideways force, not a place to be: the ball leans into it, keeps its drift when the push stops, and turns
  less the faster it rolls (`heavy`). It comes back up to the level's own speed slowly, loses little above it, gains downhill and
  scrubs a little in a hard turn. In the air the push does nothing.
- **Kerb shot.** Under 20 degrees off a raised kerb the ball springs away with 0.8 to 1.5 units a second more, from the course's own
  speed; the gain tapers to nothing at twice that speed. 20 to 40 degrees costs a third. Squarer than that it goes over the top.
- **Spin**, one a hop. **Back** lands at about 2 units a second with three quarters more grip for 1.6 seconds, then winds back up to the
  speed it came with. **Side** hooks the ball round for 0.8 seconds. **Forward** adds a little on the flat and much more after a drop.
- **The back spin corner.** A long jump that needs speed, two units of road, then a sharp bend one way and straight back. Only back
  spin slows the ball enough to make it: the builder tries every other move at racing speed on every one of a course's
  (`scripts/vertigo-roll-sharp.ts`) and refuses the course if any makes it; `vertigo-roll-check` tries them again.
- **Over the edge.** A rounded slab with a wall across the top. At 4.3 units a second or more the ball rolls round the side and along
  the underside, past the wall; slower it drops off, and the door through the wall is the safe, slow way. The push is always along
  the surface, so one push held takes the ball over, under and up again without changing sides.
- **Speed strips** lie to one side of the road or the other, dealt, so a strip is steered for and never just rolled over.
- **Three heights.** A split has two or three roads side by side at three heights; they rejoin. The low road is the short, narrow one with no
  kerbs, the high road the long, safe one.
- **Falls** cost all speed and a hold of 30, 45, 60, 75, then 90 ticks; the ball is set down where it went over at 1 unit a
  second; past a wall, or past a gap it hopped for and fell short of, on the far side. A ball that only rolled off the end is back on the
  near side, 5.5 units before the gap, so nobody is carried round the course by falling (31 Dec 2026: before this a ball never
  touched reached 80% of the course; now it averages about a quarter).
- **Input**, one kind (k2): `a` the push, -100 to 100, `b` a hop, `c` a spin (1 forward, 2 back, 3 left, 4 right). On a phone
  (`vertigoRollThumbs.ts`) a slide from where the thumb lands pushes, the whole push at 58 px; a tap or a second thumb hops; a quick
  swipe while in the air spins. Tilt pushes with the phone and leaves the thumb the hop and the spin. Computer: ← → or A D push,
  Space hops, and in the air ↑ ↓ ← → spin.
- **Camera** (`vertigoRollView.ts`, display only): its heading is the road's own averaged over the stretch it looks at, a longer stretch
  the faster the ball goes, so it turns into a bend before the ball and swings evenly. Everything it does has weight; after a fall,
  or on another road, it goes from where it was and settles, and never cuts. Round the slab it turns with the ball, once.
- **The other roads** of a split are gone within four units of taking one and come back as the roads meet again.
- **The clock** is 90 s (5,400 ticks), carried by each puzzle (`timeLimitMs` 93,000).

| Part | Max | How it pays |
| --- | ---: | --- |
| Course (core) | 150 | a straight line over the furthest point reached: 150 at the gate, never more than 149 short of it |
| Speed | 50 | a finish only: all of it at the course's target time, none at the 90 second buzzer |

| Level | Speed (units/s) | Road half width | Short way | Slab | Back spin bend | Gaps |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Easy | 3.60 | 1.22 | 0.92 | 0.84 | 1.14 (longer: 1.90 to 2.05 round) | 1.60 to 1.90 |
| Normal | 3.94 | 1.08 | 0.80 | 0.76 | 1.25 | 1.85 to 2.15 |
| Hard | 4.20 | 0.98 | 0.71 | 0.70 | 1.34 | 2.00 to 2.35 |
| Expert | 4.55 | 0.88 | 0.62 | 0.64 | 1.42 | 2.15 to 2.50 |

**The deal** (`src/lib/duel/vertigoDealV4.server.ts`, built by `scripts/vertigo-roll-deal.ts`). A course is about a dozen sections from a
dozen kinds in a dealt order with dealt turns, lengths, gaps and strips. The seed carries the course's target time, the best run
proved on it; that run's own log is stored (`scripts/fixtures/vertigo-roll-proof.json.gz`) and scores exactly 200 through the server's
grade. Every course is dealt as drawn and in a mirror. Dealt: 105 Easy, 106 Normal, 105 Hard, 102 Expert.

A course is dealt only when four computer players (`scripts/vertigo-roll-players.ts`) say it is the race Joe asked for: eight runs by each
of a beginner (steers and hops), a good player (forward and back spin, the short way of two) and a master (everything, over the edge,
the short ways). The beginner must miss the clock in all eight, the good player and the master must get home in all eight, with 1 to 9.5
and 15 to 20 seconds left on the average. A course on which a ball nobody touches gets past 60% is refused too. They are a way to test that a course leaves room between players, never a claim about a person.

Measured again after the deal was built, three runs by each player on every course drawn (54 a level), on dice the builder never used:

| Level | Master home | Time | To spare | Good player home | Time | To spare | Beginner home | Gets to |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 162 of 162 | 71.0 s | 19.0 s | 144 of 162 | 83.1 s | 6.9 s | 7 of 162 | 89% |
| Normal | 162 of 162 | 71.4 s | 18.6 s | 143 of 162 | 82.9 s | 7.1 s | 5 of 162 | 89% |
| Hard | 162 of 162 | 71.4 s | 18.6 s | 143 of 162 | 82.1 s | 7.9 s | 8 of 162 | 88% |
| Expert | 162 of 162 | 71.5 s | 18.5 s | 141 of 162 | 82.1 s | 7.9 s | 8 of 162 | 88% |

Times are the averages of the runs that got home. One run differs from another by about 5 seconds either way, nearly all of it falls.

A changed feel number needs the deal, the proofs and the intro's still (`scripts/vertigo-roll-still.ts`) built again.
The intro film (`scripts/staged-demos-record.ts vertigo`) has to be recorded again with it.
**Check**: `scripts/vertigo-roll-check.ts` (`--full` plays more of the deal).
