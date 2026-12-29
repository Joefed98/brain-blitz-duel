# Vertigo on the arcade scoring standard

Live stamp: **`vertigoRev` 3**, the race steered by dragging anywhere (23 Dec 2026, [below](#vertigorev-3-drag-from-anywhere-23-dec-2026)),
on the race's own rules ([`vertigoRev` 2](#vertigorev-2-the-race-22-dec-2026)). `vertigoRev` 1 and 2 replay and score as they
always did; rev 1's rules come first. Since 23 Dec 2026 the hero is drawn as a ball on every stamp; "the Dart" below is the same hero.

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
