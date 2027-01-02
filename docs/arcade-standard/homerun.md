# Home Run on the arcade scoring standard (homerunRev 1, 30 Oct 2026; homerunRev 2, 31 Oct 2026; homerunRev 3, 1 Nov 2026; homerunRev 4, 3 Nov 2026)

**Retired on 31 Dec 2026** (Joe, `docs/roster-moves-dec26.md` section 8), with nine others: in `RETIRED_TYPES`, so nothing new deals it. Its code, art,
sounds and this page stay for a possible return after a rework; its stored rounds replay and score as before, and its checks stay.

## homerunRev 10: three innings of 25 seconds (26 Dec 2026)

**Rooms deal homerunRev 10** at every level (`HOMERUN_REV_10`, settings `easy10` … `expert10`, clock `HOMERUN10_TIME_MS` on the
deal; `docs/gameplay/games/homerun.md`). The swing, its windows, the pitch kinds, the fielders, the shift and the lit gaps are
homerunRev 9's exactly. Rev 1 to 9 rounds replay and score exactly as before (arcade-b-legacy-check: 40 runs recorded before
the change). What changed:

| Part             |     Max | How it pays                                            |
| ---------------- | ------: | ------------------------------------------------------ |
| Runs (core)      |     110 | 10 a run, a straight line, full at 11                  |
| Hits and walks   |      45 | 3 a hit or walk, full at 15                            |
| Outs left        |      45 | 5 for each of the 3 outs still in hand at each bell    |
| **Total**        | **200** |                                                        |

- **Three innings of exactly 25 s**, an 80 s run: a 0.5 s lead-in, 1.25 s between innings and 2 s after the last bell. At
  each bell the bases, the count and the outs start again together.
- **Nine pitches an innings on fixed ticks** (`hr10Releases`): they come from the dealt pitches alone, so the whole room faces
  the same pitch at the same moment whatever anybody does. They are spread so that the last is decided at least a tick before the
  bell, however late the swing: nothing is ever in the air at a bell.
- **Nobody sits out.** The third out clears the bases, and so does every out after it, but the batting goes on to the bell.
- **Outs are paid at the bell**, and only for an innings with a swing in it. An untouched run is 0; one swing and then nothing is
  5 as a rule (13 at the most measured), because called strikes are outs.
- **Chasing is an out.** A ball outside the zone hit fair pops up to the nearest infielder. A miss and a foul are as before.
- **The run never ends early**, full marks or not: everybody's round ends on the same tick.
- **The deal** (`homerunDealV10.server.ts`, 147 to 160 seeds a level of 160): each proved at exactly 200 through the server's grade
  with smooth swipes alone and with full swipes alone, with at least 1.8 s from the plate to the next release. arcade-b-check
  (`scripts/arcade-b/homerun.ts`); oracle `scripts/homerun-v10-oracle.ts`; bots `scripts/homerun-v10-bands.ts`; the last pitch of
  an innings `scripts/homerun-v10-last-pitch.ts`.
- **Checks written for homerunRev 9** pin `arcadePreB`.

## homerunRev 9: the swipe is the swing (23 Dec 2026)

**homerunRev 9** (`arcadePreB` deals it) at every level (`HOMERUN_REV_9`, settings `easy9` … `expert9`; `docs/gameplay/games/homerun.md`):
Joe's rule that the control is the action the hand would naturally make. Innings, pitches, fielders, windows, parts (runs
150, hits and walks 50), the end and the proved deal are homerunRev 8's. Rev 1–8 rounds replay and score exactly as before
(sports-controls-legacy-check, sports-six-legacy-check, comebacks2-legacy-check). What changed:

- **No Contact or Power.** Their two windows, fall-offs and carries are the ends of one straight line, the swing's strength
  (`sp`, per mille). A smooth swipe (0) is exactly Contact and a full one (1000) exactly Power, result for result.
- **The input**: two entries a swing. k6 (a = the swipe's first direction) starts the bat on its own tick; k8 (a = the
  direction, b = the speed in px a second of the 390-wide play view) is read 3 ticks later, or as the finger lifts, and
  counts once, only before the bat reaches the plate on tick 6. A start never read is a smooth swing. The phone reads the
  finger in `src/lib/arcade/homerunSwipe.ts`. A pitch left alone logs nothing.
- **Trial values** in `HR9_TRIAL`: smooth 700, full 2,000, read after 3 ticks.
- **The deal** (`homerunDealV8.server.ts`, the same 120 seeds a level): each proved again at exactly 200 through the server
  replay with smooth swipes alone and with full swipes alone. homerun-v9-check; oracle `scripts/homerun-v9-oracle.ts`.
- **Checks written for homerunRev 8** pin `homerunPreSwipe`. The intro shows its still until a demo is recorded on rev 9.

## homerunRev 8: runs, hits and walks (22 Dec 2026, the agreed gameplay decisions)

**homerunRev 8** (`homerunPreSwipe` deals it) at every level (`HOMERUN_REV_8`, `src/lib/arcade/homerunInnings.ts` `easy8` … `expert8`;
`docs/gameplay/games/homerun.md`). Rev 1–7 rounds replay and score exactly as before (sports-six-legacy-check: 58 stored
and fresh runs recorded on main before the change; comebacks2-legacy-check; homerun-v7-check under its `homerunPreV8` pin).
Rev 7's innings, count, grown ball, lit gaps, fielders and controls carry over. What changed:

| Part                  |     Max | How it pays                                    |
| --------------------- | ------: | ---------------------------------------------- |
| Runs (core)           |     150 | 15 a run, full at 10 runs                      |
| Hits and walks        |      50 | 5 a hit or walk, full at 10                    |
| **Total**             | **200** |                                                |

- No separate home run, gap, perfect or good eye bonus. A grand slam is 4 runs and a hit: 65. A fielder's choice is an
  out, not a hit. No input scores 0. Home runs, gap hits and balls taken are still stored with the result (display data
  only: `homers`, `gapHits`, `taken`), for the three practice challenges.
- **Levels** (trial values, all in `HR_LEVEL_SETTINGS`): Easy fastballs and changeups, the lens, the timing ring. Normal
  brings in every pitch kind, the shift a batter, the low arm slot and the wall catch. Hard takes the lens away, tunnels
  the pitches and tightens the timing. Expert is quicker, with the deeper shift and the tightest timing.
- **The end**: three outs, the clock (117 s), or the play that makes it ten runs and ten hits or walks. Credit is kept.
- **Practice** can play any pitch of the finished innings again (`HomerunPitchReplay.tsx`): display only, from the stored
  input log; never shown in a room.
- **The proved deal** (`homerunDealV8.server.ts`, `scripts/homerun-v8-deal.ts`): 120 seeds a level, each taken to exactly
  200 through the server replay twice, with Power alone and with Contact alone (no home run), under human limits (the
  choice a second before the pitch, no swing sooner than 0.4 s after the release); none dropped. homerun-v8-check.

## homerunRev 7: Home Run returns (comebacks build 2, 18 Dec 2026)

**Rooms deal homerunRev 7** at every level, Normal included (`HOMERUN_REV_7`, `src/lib/arcade/homerunInnings.ts`
`easy7` … `expert7`; Joe's signed gallery in draft #754, `docs/mockups/retired-return-dec-2026/homerun/design.md`).
Rev 1–6 rounds replay and score exactly as before (comebacks2-legacy-check, homerun-innings-check, homerun-check; checks
of the older stamps pin `homerunPreV7`). Rev 5's innings, count, swipe, Contact / Power and runners carry over; new:

- **The grown ball** (the design page's build fix): the sim's ball is `HR7_BALL_R` = 11 px at the plate (2.2 px at the
  release), and the zone is called at the ball's edge (`hr7InZone`): a pitch whose ball touches the zone is a strike.
  Balls are dealt wholly outside, the ball's edge clear of the zone by the level's margin (`ballOff`). The renderer
  draws the ball at `hr7PitchR(u)`, so the drawn and the called ball are the same (bounds rule; homerun-v7-check).
- **A shift per batter** (`plan.shift`, `plan.fielders[batter]`): Easy straight up; Normal and Hard pull, straight or
  oppo; Expert the same deeper. The radar names it. A fair ball past the infield with no outfielder within 11° of its
  line is in a **lit gap** (`hr7InGap`), drawn cyan on the grass, and runs for its full bases.
- **Levels**: Easy fastballs and changeups, the lens, a timing ring, a wide perfect window; Normal adds curveballs and
  the shift; Hard sliders and tunnelled pitches, no lens; Expert a splitter, a changing arm slot, a deeper shift and a
  centre fielder who climbs the wall (a home run within his reach clearing the wall by 50 ft or less is caught:
  `HR7_CLIMB_FT`, so a perfect Power swing straight at him is robbed).
- The first pitch is released at 5 s (`HR7_FIRST_RELEASE`), after the coach card.
- **The view** (display only): 390 × 656, the world's rows 64 down (`HR7_CROP`, `HR7_VIEW_H`, `ARCADE_PLAY_VIEWS`), so
  the park fills the play area full width to the controls: a Contact | Power switch and the "Swipe to swing" pad.

| Part            |     Max | How it pays                               |
| --------------- | ------: | ----------------------------------------- |
| Runs (core)     |     100 | straight line, full at 10 runs            |
| Home runs       |      30 | 10 a home run, up to 3                    |
| Gap hits        |      30 | 6 a hit landing in a lit gap, up to 5     |
| Good eye        |      20 | 4 a ball taken, up to 5                   |
| Perfect contact |      20 | 5 a hit off a perfect swing, up to 4      |
| **Total**       | **200** |                                           |

No input scores 0. **The proved deal** (`src/lib/duel/homerunDealV7.server.ts`, built by `scripts/homerun-v7-deal.ts`):
120 seeds a level, each taken to exactly 200 through the server replay by the flawless batter
(`scripts/homerun-v7-oracle.ts`: every ball taken, every strike met on its arrival tick, aimed by a depth-first search
for home runs away from the climbing fielder and lit gaps); none dropped. homerun-v7-check re-proves every seed at
every level.

## homerunRev 5: the innings (15 Nov 2026)

**Rooms deal homerunRev 5** (`HOMERUN_REV_5`, `src/lib/arcade/homerunInnings.ts`; the sections below describe rev 1–4,
which replay and score exactly as before). One innings of real batting with consequences, 117 s (the round's clock
120 s), against a seeded run of up to 40 pitches (`homerunInningsPlan(seed, level)`), the same for everyone in a room.

- **Each pitch**: the pitcher's wind-up shows its kind in the last 0.4 s (arm slot and glove colour; Easy adds the grip
  bubble): fastball quick and straight, curveball bending, changeup floating in slowly. A fixed count of the first 24
  pitches land outside the strike zone (Easy 6, Normal 7, Hard 8, Expert 9; seeded places), one in four after that.
- **Swing or take**: a swipe swings (kind 5, `a` the swipe's direction in tenths of a degree, + pulled to left field),
  the bat meeting the plate 6 ticks after it starts. Leaving a pitch: a strike in the zone, a ball outside. Four balls
  walk, three strikes an out (swinging or looking), a foul never the third strike. On two strikes the plate must be
  protected.
- **Contact or Power** (kind 2, locked at the release, carried on): Contact's window ±5 ticks (Normal) and at most
  340 ft; Power's ±3 and at most 450 ft. A swing within the PERFECT window (±1 tick on Easy and Normal, the exact tick
  on Hard and Expert) goes exactly where it was swiped at full carry; each tick beyond takes carry and moves it 3° (early
  pulls, late pushes). A ball outside the zone hit at all is weak contact (52 %), never PERFECT.
  The Contact / Power buttons sit below the play area, as every other arcade game's controls, in rooms and Practice
  alike (Joe, 16 Nov 2026; the view is the world, 390 × 720, with no rows below the plate).
- **The field**: seven fielders, shifting every pitch; a ball landing in a catch area is an out. Otherwise a single
  (short of 170 ft), a double, a triple (within 30 ft of the wall) or a home run over it (400 ft in centre, 330 down the
  lines); an outfielder within 11° of the ball's line holds it to one base less. Runners advance by the hit's bases, a
  runner on second scoring on a single; a short single with a runner on first near an infielder is a fielder's choice
  (the runner out at second).
- **The end**: three outs, or no pitch in the clock's last 2 s; the run holds 2 s on the innings' summary.

**Score** (`HOMERUN_STD_SPEC_V5`): Runs 100 (a straight line, full at 18), Home runs 40 (4 each), Perfect streak 40
(4 for each swing in the longest run of perfect swings), Good eye 20 (4 for each ball left alone beyond the balls
chased). The flawless batter (Power, every zone pitch met on its arrival tick, every ball left) scores 200 on every
seed of the proved deal (`homerunDealV5.server.ts`, 120 a level, `bun scripts/homerun-innings-deal.ts [--check]`).

**Levels** (`HR_LEVEL_SETTINGS`; Normal is the rated level):

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Fastball flight (ticks) | 42–47 | 36–41 | 28–31 | 27–29 |
| Balls in the first 24 | 6 | 7 | 8 | 9 |
| Contact / Power window | ±7 / ±5 | ±5 / ±3 | ±4 / ±3 | ±4 / ±2 |
| PERFECT | ±2 | ±1 | exact | exact |
| Movement | 45 % | 100 % | 130 % | 160 % |
| Catch areas | 80 % | 100 % | 110 % | 120 % |
| Balls finish outside the zone by (px) | 14–34 | 14–34 | 8–24 | 5–17 |
| Curveball / changeup flight (ticks) | 54–60 / 66–74 | 48–54 / 62–70 | 40–44 / 54–59 | 37–40 / 51–55 |

**Hard and Expert retuned** (16 Nov 2026, Joe: a clear step up from Easy to Expert, Normal comfortable for a strong
player, Expert proven humanly possible to score well on, measured on the elite bot under human limits: about 0.25 s to
react and 0.15 s to move, `HUMAN_LIMITS`, `bun scripts/level-tune.ts homerun --human-limits`). The fastball now runs
close to a person's limit (no swing lands before about 30 ticks: the reaction, the swipe, then the 6-tick swing), the
curveball and changeup are quicker, and balls finish nearer the zone's edge (`ballOff`), so the take is a closer call.
Changed in place on homerunRev 5: rev 5 has never been dealt outside this branch (it isn't on main), so no stored round
holds the old Hard or Expert; Easy and Normal are unchanged (their deal seeds rebuild byte for byte). Hard and Expert
re-proved (`homerunDealV5.server.ts`, 120 a level; dropped hard 2, expert 15).

The bot under human limits (measurement only): the swipe lands no sooner than the release plus a reaction plus the
swipe's own movement (without limits it could start 8 ticks before its reaction, reading the pitch before it was
thrown), and a pitch that moves more is harder to read (the level's bend). Without limits every bot plays as before.

**Measured, every bot under human limits** (`bun scripts/homerun-innings-bands.ts --seeds=30 --human-limits`, medians,
average in brackets):

| | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| Easy | 52 (50) | 89 (86) | 143 (141) | 184 (184) | 200 (195) | 200 (199) | 200 |
| Normal | 21 (28) | 63 (60) | 127 (121) | 170 (169) | 192 (191) | 200 (198) | 200 |
| Hard | 5 (6) | 26 (28) | 84 (78) | 136 (132) | 162 (156) | 172 (172) | 200 |
| Expert | 4 (6) | 16 (18) | 67 (59) | 102 (102) | 139 (136) | 149 (143) | 200 |

The same without limits (`--seeds=30`, the bots as before: they can read the pitch before it is thrown):

| | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| Easy | 63 (51) | 93 (89) | 150 (143) | 184 (184) | 200 (195) | 200 (199) | 200 |
| Normal | 19 (28) | 63 (60) | 134 (126) | 172 (173) | 200 (193) | 200 (198) | 200 |
| Hard | 15 (18) | 31 (38) | 85 (78) | 146 (142) | 172 (169) | 180 (180) | 200 |
| Expert | 9 (11) | 38 (34) | 78 (78) | 131 (128) | 168 (168) | 176 (175) | 200 |

**The Expert proof** (`bun scripts/home-run-top-bins-expert-proof.ts --game=homerun`): the first ten Expert innings,
each scored through the server replay. A practice round at Expert deals one of these 120 seeds at random
(`HOMERUN_DEAL_V5.expert`); a room at Expert deals `room seed % 120`.

| Seed | Near-perfect | Elite | The elite run |
|---|---|---|---|
| 2009206361 | 137 | 149 | 14 runs, 10 home runs, 1 outs |
| 1889868361 | 125 | 148 | 16 runs, 8 home runs, 0 outs |
| 2190600 | 150 | 166 | 17 runs, 11 home runs, 0 outs |
| 1235787910 | 136 | 136 | 13 runs, 9 home runs, 2 outs |
| 1200536643 | 160 | 137 | 14 runs, 8 home runs, 2 outs |
| 1184107813 | 117 | 133 | 14 runs, 7 home runs, 0 outs |
| 2076974042 | 140 | 156 | 18 runs, 8 home runs, 1 outs |
| 736148341 | 143 | 103 | 10 runs, 5 home runs, 2 outs |
| 448486709 | 143 | 137 | 14 runs, 8 home runs, 0 outs |
| 584028232 | 139 | 160 | 16 runs, 14 home runs, 0 outs |
| Average | 139 | 143 | |

**For when challenges have levels** (Joe, 16 Nov 2026; no change now): "Perfect ten" (the perfect streak's full 40)
can't be done on Hard or Expert under human limits: the elite bot under them completes it on 95 % of Easy innings and
80 % of Normal, but 0 % of Hard and Expert, since it needs the exact tick on the fastest pitches. When Practice
challenges can be set per level, its Hard and Expert version should ask for five in a row instead. The other two hold
up: Good eye 90 / 95 / 100 / 100 % and Out of the park 100 / 100 / 85 / 35 % (Easy / Normal / Hard / Expert, 20 seeds).

Checks: homerun-innings-check (the deal, the count, the runners, contact, the plan, the replay, the bands),
arcade-standard-check's entry, homerun-check (rev 1–4 unchanged).

Shown as **Home Run** since 31 Oct 2026 (was Home Run Derby; the id `homerun` is unchanged). Rooms deal
**homerunRev 4** since 3 Nov 2026 (section "homerunRev 4" at the end: a new way to bat, with its own plan and parts);
rev 3 was dealt on 1 Nov 2026 and rev 2 on 31 Oct 2026 (their sections); everything above them describes rev 1, which
rev 2 and 3 keep unless their sections say otherwise. Rev 4 shares only the park, the batter, the pitcher, the ten
pitches' timing (one about every 6 s) and the run's 60 s.

A new arcade game (`homerun`, the Sports group): ten seeded pitches in 60 s, one about every 6 s, swung at from the
hitter's eye level in a night ballpark. Rooms deal **`homerunRev 1`** (`HOMERUN_REV_STD`); it is born on the standard
(`src/lib/arcade/arcadeStandard.ts`), so there is no older revision.

Files: sim `src/lib/arcade/homerun.ts`, art `src/lib/arcade/homerun.renderer.ts`, server `src/lib/duel/homerun.ts`, deal
`src/lib/duel/homerunDeal.server.ts` (built by `scripts/homerun-deal.ts`), phone `src/puzzles/homerun.tsx`, sounds
`src/lib/fx/homerunSounds.ts`, oracle `scripts/homerun-oracle.ts`, bots `scripts/arcade-skill-bands/bots/homerun.ts`,
bands `scripts/homerun-bands.ts`, check `scripts/homerun-check.ts`, arcade-standard-check entry
`scripts/arcade-standard/homerun.ts`.

## The game

- **The plan** comes from the seed at init (`homerunPlan`, cached): three fastballs, two each of curve, drop and
  changeup, and one more of any kind, shuffled; released every 348 ticks (5.8 s) from tick 96. Each pitch has a seeded
  flight (fastball 40–47 ticks, drop 50–57, curve 52–59, changeup 60–67), a plate point inside the strike zone (one of
  three lanes, any height), a late break (curves across, drops down) and a shown speed. Four signs stand beyond the
  fence at seeded spray angles (four of −30°, −15°, 0°, 15°, 30°, each moved up to ±2°; ±6° wide) and distances
  (415–440 ft): every sign is past the deepest fence (400 ft), so **a sign hit is always a home run**.
- **The swing** (k = 1, `a` contact height in world px, `b` swipe angle in tenths of a degree): the phone records it on
  the tick the finger has moved 12 world px from where it went down, so the swing starts as the finger starts moving,
  not when it lifts. `a` is where the swipe began, `b` its direction (level = centre field, rising = pulled to left
  field, falling = right field). The bat reaches the plate 6 ticks (100 ms) later. One swing a pitch, accepted from the
  pitcher's wind-up (54 ticks before release); a pitch nobody swings at is taken 6 ticks after it reaches the plate.
- **Contact** (`homerunContact`, integer): timing quality by how many ticks the bat is early or late at the plate
  (0…6: 1000, 930, 820, 680, 520, 360, 200; 7 or more misses), height quality 1000 within 4 px of the ball, then 45
  less a pixel; quality = timing × height ÷ 1000, under 100 a miss. Carry = 120 + 350 × quality ÷ 1000 ft (470 ft at
  1000). Spray = three quarters of the swipe angle; a swipe past ±60° (spray past the ±45° foul lines) is foul. A home
  run when the carry passes the fence at that angle (330 ft down the lines, 400 ft to centre, a straight line between).
  A sign is struck when a home run's spray is inside it and its carry reaches its distance (each sign counts once).
- The run ends 150 ticks after the tenth pitch is decided (about 57 s) or at 60 s.

## The parts (200 in all)

| Part | Max | How it pays |
| --- | --- | --- |
| Distance (core) | 130 | `stdLine(130, Σ min(carry, 450), 4,500)`: 13 a pitch, a straight line in feet, full at 450 ft |
| Home runs | 50 | 5 each, up to 10 |
| Sign hits | 20 | 5 for each of the 4 signs struck |

Score = `stdScore(parts, acted > 0)`: 0 with no input, else the sum held to 1…200. Foul balls, misses and taken pitches
carry 0 ft. Features never cost the core: a sign needs a home run, and both come from a well-struck ball.

## Measured targets

The core's full mark (450 ft a pitch) is Joe's; nothing else in the shape needs a measured target (no speed part). The
timing window was widened once from the first draft (0…4 ticks) after measuring: the average level's median was 50.

## Medians, weak → flawless (`bun scripts/homerun-bands.ts`, room seeds 0–59, each run replayed through `replayHomerunRun`)

| Level | Score | Distance (130) | Home runs (50) | Signs (20) | Avg ft a pitch | HR | Signs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Random | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Weak | 46 | 43 | 5 | 0 | 149 | 1 | 0 |
| Average | 71 | 62 | 10 | 0 | 214 | 2 | 0 |
| Good | 114 | 91 | 20 | 5 | 315 | 4 | 1 |
| Great | 163 | 113 | 35 | 20 | 391 | 7 | 4 |
| Near-perfect | 190 | 124 | 45 | 20 | 430 | 9 | 4 |
| Elite | 197 | 127 | 50 | 20 | 440 | 10 | 4 |
| Flawless | 200 | 130 | 50 | 20 | 450 | 10 | 4 |

Fresh seeds (n = 10000–10099): 44 / 76 / 114 / 160 / 191 / 197 / 200.

The bot (`bots/homerun.ts`): timing on the level's sd widened by how hard the pitch is to read (fastball 1.5×, drop
1.8×, curve 2×, changeup 2.2×), never before release + a reaction; height off by the level's pointing error and part of
a curve's or drop's late break; angle off by about 0.9° per px of pointing error; slips mistime a swing by 6–10 ticks.
Weak and average hitters aim straight away, good ones go for a sign half the time, great and better for each sign still
standing. The flawless level is the oracle.

## The deal

`homerunDeal.server.ts`: 300 seeds (a fixed hash of 0, 1, 2, …), each proved by the oracle (`scripts/homerun-oracle.ts`:
every swing on time at the ball's height, four of them at the four signs) to score exactly 200 through the server
replay. **None was dropped**: by construction every pitch can be hit 470 ft and every sign is reachable.
homerun-check re-proves 24 at quick depth and all 300 with `CHECKS_FULL=1`; arcade-standard-check replays the same.

## The look

A fixed 2.5D camera at the hitter's eye: the park (night sky and a few stars, four floodlight banks with bloom and light
beams, two packed tiers of lit fans with an LED ribbon between, the padded outfield wall curving deepest in centre with
its distance markers, yellow foul poles, the seeded signs, warning track, mowed outfield, infield dirt, the mound, the
plate's dirt circle, chalk and plate) is painted once per size and seed (`deviceLayer`); per frame only the pitcher (a
shaded silhouette with a warm rim light and a wind-up), the pitch (its 1 / depth approach and late break), the bat (dark
lacquered ash with a rim light, sweeping flat through the zone at the swipe's height and tilt), the batted ball's flight,
camera flashes in the stands, the call ("HOME RUN", "SIGN HIT!", the distance) and the HUD chips (pitch n/10, HR, signs,
the pitch type and speed). A faint dashed strike-zone box. No instruction text on the play screen.

### Art that would benefit from proper artwork

- The pitcher's wind-up and delivery (a few hand-drawn silhouette frames would read better than the jointed shapes).
- The crowd (a painted crowd texture with depth rather than seeded dots), and the floodlight towers.
- The bat at contact (a motion-blurred barrel sprite), and the signs' faces.

## Decisions for Joe

- **Timing window** (the main difficulty knob): 7 ticks either side of perfect (about 115 ms) before a miss.
- **Swing start**: 12 px of finger travel; the angle is read from those first 12 px (a quick, decisive swipe aims best).
- **Signs**: worded "450 CLUB", "DEEP", "LIGHTS OUT", "JOULZ", "MOONSHOT" (no real brands).
- **Music**: no track of its own yet (borrows High Rise's).

## homerunRev 2 (31 Oct 2026, the Sports tuning batch)

Rooms deal **`homerunRev 2`** (`HOMERUN_REV_DEALT`) from its own proved deal, `src/lib/duel/homerunDealV2.server.ts`
(`bun scripts/homerun-deal.ts --rev=2`; 300 seeds, each the oracle's run scoring exactly 200 on rev 2 through the server
replay, 0 dropped). Rev-1 rounds replay and score exactly as before: `homerunGameFor(1)` is the old game and
homerun-check replays 54 rev-1 runs recorded on main b154694 (`scripts/fixtures/homerun-rev1-legacy.json`, written by
`scripts/homerun-rev2-legacy.ts`: every skill-band level, random swipes, edge swings) to the same score, final checksum
and end tick. The rev-1 deal file is unchanged byte for byte.

### What changes (gameplay, gated on the stamp)

- **Finer aim.** The spray is 9/16 of the swipe angle (rev 1 three quarters) and fair to ±80° of swipe (rev 1 ±60°):
  the same aiming error moves the ball a quarter less, and pull / centre / opposite field each take a wider band of
  swipe. A sign (±6° wide) now needs the swipe within about ±10.7° of its angle (rev 1 ±8°).
- **A longer chord.** The phone starts the swing after 18 px of finger travel (rev 1 12 px), so the swipe's angle is
  read over a longer stroke (`homerunSwingStartPx`).
- Unchanged: the plan (pitches, timing, plate points, signs), contact quality, carry, the fence, the parts and their
  maximums, the run's length.

### What changes (display only, every revision)

- **The camera** is behind the plate, just over the batter's right shoulder; the whole batter is drawn (helmet, body,
  hands and the bat) as a jointed 3-D figure through the same camera as the field. The strike zone and every pitch's
  plate point are the sim's own world px, unchanged.
- **The swing** is a full animation: load, the bat laid flat behind, the barrel whipped through the zone, follow-through
  and finish, then back to the stance. It starts on the sim's swing tick and the bat's sweet spot reaches the plate on
  the contact tick at the swipe's height (tilted out in front for a pull, deeper for the opposite field), so an early
  or late swing visibly passes before or after the ball, and a miss swings through empty air.
- **Reading the pitch:** nothing names the pitch before it is thrown (the old "DROP 85" chip is gone). The radar board
  in the upper deck lights with the pitch type and its speed once the pitch is decided, for about 3 s.
- **After every swing:** EARLY / PERFECT / LATE (with the milliseconds off) and a small timing meter under the call, and
  over the zone the bat's line at the swipe's height against a ring where the ball crossed (gold within the 4 px sweet
  band).
- **The park:** a denser, varied crowd (caps, standing fans) on two tiers with the LED ribbon, floodlight banks along the
  roof, the outfield in mowed bands, the infield's dirt arc, grass diamond, mound and base-path cut-outs, the plate's
  dirt with chalk boxes; after a home run the crowd jumps with arms up under a storm of camera flashes.
- **No dead strip, no side bars:** the static park is painted out to any extent and the play screen's scenery
  (`homerunScene`) is that same park carried on beyond the world, so the box fills edge to edge at 414×896 and 375×667
  with no seam.

### The parts (unchanged, 200 in all)

Distance 130 (straight line, full at 450 ft a pitch) + Home runs 50 (5 each) + Sign hits 20 (5 a sign) = 200
(`HOMERUN_STD_SPEC_V2`, rev 1's parts with `rev: 2`). No speed part, so there is no full-by time; the only fixed
target is the core's 450 ft a pitch.

### Medians, weak → flawless (`bun scripts/homerun-bands.ts`, rev 2's deal for room seeds 0–59, server replay)

The bots read the pitch from the hand and flight alone on rev 2 (timing spread a fifth wider on every kind, a fifth
less of the late break read) and aim through the 9/16 mapping with the same pointing error in degrees of swipe.

| Level | Score | Distance (130) | Home runs (50) | Signs (20) | Avg ft a pitch | HR | Signs |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Random | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Weak | 42 | 34 | 5 | 0 | 121 | 1 | 0 |
| Average | 65 | 55 | 5 | 0 | 191 | 1 | 0 |
| Good | 105 | 84 | 15 | 5 | 290 | 3 | 1 |
| Great | 154 | 109 | 30 | 15 | 377 | 6 | 3 |
| Near-perfect | 186 | 122 | 45 | 20 | 422 | 9 | 4 |
| Elite | 195 | 126 | 50 | 20 | 437 | 10 | 4 |
| Flawless | 200 | 130 | 50 | 20 | 450 | 10 | 4 |

Fresh seeds (n = 10000–10099, rev 2): 38 / 67 / 105 / 148 / 187 / 195 / 200. Rev 1 on the same tool (for comparison):
46 / 71 / 114 / 163 / 190 / 197 / 200. Hiding the pitch costs the middle levels 5–10 points; the finer aim gives a
little back at the top.

### Review shots

`bun scripts/shots/homerun-tuning-shots.ts --url=<dev origin>` (a near-perfect bot's run warped in at its ninth swing,
`src/lib/arcade/devWarp.ts`, development only; the grade request carries that run): `screenshots/sports-tuning-oct-2026/
homerun-<414x896|375x667>-<midrun|reveal>.png`, plus `homerun-swing-frames.png` (the swing frame by frame, drawn
offline by `scripts/shots/homerun-swing-frames.ts`).

### Decisions for Joe

- The aim ratio (9/16) and the 18 px chord: a steadier aim at the cost of a swing that starts a few milliseconds later
  in the stroke.
- The timing word calls only an exact tick PERFECT; one tick (17 ms) either side already reads EARLY / LATE.
- The radar board reads out after the pitch is decided, not as it crosses (it would otherwise tell a late swinger).

## homerunRev 3 (1 Nov 2026, "prepare the shot")

Joe scored 20–50 on rev 2: every pitch was one hard swing on a 7-tick window, read from the flight alone. Rev 3 makes
each pitch about preparing the swing before taking it. Rooms deal **`homerunRev 3`** (`HOMERUN_REV_3`,
`HOMERUN_REV_DEALT`) from its own proved deal, `src/lib/duel/homerunDealV3.server.ts` (`bun scripts/homerun-deal.ts
--rev=3`; 300 seeds, each the oracle's run scoring exactly 200 on rev 3 through the server replay, 0 dropped; the same
seed list as rev 2's, since the plan is unchanged and every seed proves). Rev-1 and rev-2 rounds replay and score exactly
as before: homerun-check replays the 54 rev-1 runs and 54 rev-2 runs recorded on main ae1efbe
(`scripts/fixtures/homerun-rev2-legacy.json`, written by `scripts/homerun-rev3-legacy.ts`: every skill-band level,
random swipes, edge swings, three of them carrying kind-2 events that rev 2 ignores and its server drops) to the same
score, final checksum and end tick. The rev-1 and rev-2 deal files are unchanged byte for byte.

### What changes (gameplay, gated on the stamp)

- **The swing choice** (`HOMERUN_INPUT_MODE`, k = 2, `a` = 0 Contact / 1 Power; rev 3's own input ranges,
  `HOMERUN_INPUT_RANGES_V3`, so rev 1 and 2 never declare it). Two 48 px buttons over the bottom of the field, below the plate
  (`data-game-controls="swing"`, the stage's arena overlay; 1 Nov 2026 follow-up: lifted by the home bar, so the row ends
  at least 12 px above `env(safe-area-inset-bottom)`, and the world reaches the bottom of the play screen), C / 1 and P / 2
  on a computer. Follow-up (2 Nov 2026, display only): the stage's view runs `HOMERUN_V3_VIEW_ROWS` (60) field rows
  below the 720-row world (`homerunViewHFor`; the park and the success layer cover them in the world's own coordinates),
  so the batter and the plate sit clear above the row: its top is 24 px below the plate's lowest drawn row at 375×667,
  54 px at 414×896 and 18 px on the iPhone 11 home-screen app (the world is drawn about 7 % smaller at 375×667 and on the
  home-screen app, 1 % at 414×896). The sim's world, the timing windows, the scoring and the inputs are unchanged: the
  view's top 720 rows are the world's own, a touch that starts in the rows below starts no swing, and a drag below them
  reads as the world's bottom row, as it did at the canvas's edge. The row fades out (150 ms) from the pitch's release
  until it is decided and comes back for the next pitch (the choice is locked on the release tick); it stays up and
  tappable through the wind-up and the tell. A choice is recorded on the sim tick it is made and stands until changed (Contact to
  start); each pitch is played with the choice standing at its release (`pmode`, locked on the release tick), so a press
  after the release waits for the next pitch. The HUD chip shows NEXT CONTACT / NEXT POWER until the release, then
  CONTACT / POWER; the lit button is the sim's own choice. A choice counts as playing (at least 1).
- **The pitcher's tell** (display only; the plan is rev 1's): for the last 24 ticks (0.4 s) of the wind-up
  (`HOMERUN_TELL_TICKS`) the pitcher holds his arm in the pitch's slot (fastball high over the top, curve and drop
  between, changeup low), his hand and glove flash the pitch's colour, and a grip bubble beside him shows the ball in his
  fingers, ringed in that colour: **fastball red**, two fingers across the top; **curve blue**, fingers hooked along a
  seam; **drop purple**, two fingers split wide; **changeup green**, a circle grip (`paintTellBubble`, 52 world px across,
  clear of the pitch's path). The radar board still reads type and speed after the pitch.
- **Each pitch kind's timing** (`homerunPerfectOffset`, `HOMERUN_V3_PERFECT`): the perfect contact tick against the
  ball's arrival is fastball −1 (meet it out front), curve +1, drop +1, changeup +2 (wait on it). Early / Perfect / Late
  is called against that tick. Timing quality falls on a straight line from 1000 at the perfect tick to 0 at the window's
  edge (`HOMERUN_V3_WINDOW`, tenths of a tick: Contact 10.0 / 12.5 / 12.0 / 13.5 ticks, Power 5.2 / 6.4 / 6.0 / 6.8 for
  fastball / curve / drop / changeup; the fastball tightest on either swing).
- **Contact vs Power** (`HOMERUN_V3_SWEET`, `HOMERUN_V3_HEIGHT_LOSS`, `HOMERUN_V3_FEET_BASE` / `_SPAN`):

  | Swing | Timing window | Height sweet band | Loss a px past it | Carry at quality q | Reaches |
  | --- | --- | --- | --- | --- | --- |
  | Contact | wide (10–13.5 ticks) | ±8 px | 20 | 124 + 290 q (≤ 414 ft) | home runs down the lines on a square hit, never a sign |
  | Power | narrow (5.2–6.8 ticks) | ±4 px | 35 | 100 + 380 q (≤ 480 ft) | home runs anywhere, every sign |

  Quality = timing × height ÷ 1000; under 100 is a miss. Aim, the fence, foul lines and signs are rev 2's.
- Unchanged: the plan (pitches, flights, plate points, breaks, signs), the aim (9/16 of the swipe, fair to ±80°), the
  18 px chord, the run's length, the parts.

### The parts (200 in all, `HOMERUN_STD_SPEC_V3`)

| Part | Max | How it pays |
| --- | --- | --- |
| Distance (core) | 130 | `stdLine(130, Σ min(carry, 460), 4,600)`: 13 a pitch, full at **460 ft** (rev 1–2: 450) |
| Home runs | 50 | 5 each, up to 10 |
| Sign hits | 20 | 5 for each of the 4 signs struck (Power only) |

A perfect run (the oracle: Power on every pitch, each met on its kind's perfect tick at the ball's height, four aimed at
the signs) carries 480 ft every pitch: 130 + 50 + 20 = 200. 460 ft needs a Power swing met within about a tick and the
sweet band, so the core's top is earned at elite precision.

### Medians, rev 2 as dealt → rev 3 (`bun scripts/homerun-bands.ts [--rev=2]`, room seeds 0–59, server replay)

| Level | Rev 2 | Rev 3 | Distance (130) | Home runs (50) | Signs (20) | Avg ft a pitch | HR | Signs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Random | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Weak | 42 | 73 | 69 | 5 | 0 | 245 | 1 | 0 |
| Average | 65 | 92 | 88 | 5 | 0 | 314 | 1 | 0 |
| Good | 105 | 128 | 99 | 28 | 0 | 353 | 6 | 0 |
| Great | 154 | 159 | 110 | 35 | 10 | 389 | 7 | 2 |
| Near-perfect | 186 | 187 | 121 | 45 | 20 | 431 | 9 | 4 |
| Elite | 195 | 193 | 123 | 50 | 20 | 439 | 10 | 4 |
| Flawless | 200 | 200 | 130 | 50 | 20 | 460 | 10 | 4 |

Fresh seeds (n = 10000–10099), rev 2 → rev 3: weak 38 → 70, average 67 → 91, good 105 → 128, great 148 → 154,
near 187 → 187, elite 195 → 193, flawless 200 → 200; random 1 on both.

The rev-3 bot (`botV3` in `bots/homerun.ts`; rev 1 and 2 measure as before): before each pitch it chooses the swing
(Power with chance weak 0, average 0.1, good 0.3, great 0.85, near-perfect and elite 1), pressing the button 30–90 ticks
before the release when the choice changes. It reads the tell with chance weak 0.55, average 0.7, good 0.85, great
0.93, near 0.97, elite 0.99: read, it times the kind's perfect tick with the level's timing sd × 1.0 (fastball) to 1.2
(changeup) and judges a little more of the break; misread, it times the arrival from the flight alone (rev 2's spread).
Height and angle errors are rev 2's. With Power it goes for the signs (great and better always, good half the time);
a good or better hitter on Contact pulls the ball 25–35° down a line, where the fence is shortest; weak and average
hitters aim straight away.

What moved: Contact's wide window and sweet band lift the lower half (weak and average by about 25–30, good by 23 into
the 120–140 band), Power is still where home runs, signs and the full core come from, so the top stays the top: great
about 160, elite 193, and only flawless play reaches 200. The near-perfect / elite / flawless gaps are about rev 2's
(the features saturate at near-perfect: 9–10 home runs and all four signs).

### Review shots

`screenshots/sports-prepare-nov-2026/`: `homerun-tells.png` (the four tells 6 ticks before the release, with 3×
close-ups, drawn offline by `bun scripts/shots/homerun-tell-frames.ts`), and the play screen at 414×896,
`homerun-414x896-<choose|tell|swing|call|reveal>.png` (`bun scripts/shots/homerun-prepare-shots.ts --url=<dev origin>
[--burst]`: an elite bot's run warped in on the practice example's seed; the reveal grades only the part played after the
warp, so its score is low).

### Decisions for Joe

- **The tell's colours and grips** (red fastball, blue curve, purple drop, green changeup) are learned from the help;
  colour alone is never the only cue (the grip shape differs on each), but it is the quickest read.
- **The perfect ticks** (fastball 17 ms early, changeup 33 ms late) are small: the windows matter more than the offsets.
- **Contact's carry** (≤ 414 ft) keeps the signs Power-only; Contact can still homer down the lines on a square hit.
- **Weak and average rise most** (73 and 92): Contact is the easy way in. If that is too generous, narrow Contact's
  window before touching Power.

## homerunRev 4 (3 Nov 2026, "pick your spot")

Joe found rev 3 too hard: timing, direction and height at once. Rev 4 splits the swing into two taps and adds a reason
to aim: fielders. Rooms deal **`homerunRev 4`** (`HOMERUN_REV_4`, `HOMERUN_REV_DEALT`) from its own proved deal,
`src/lib/duel/homerunDealV4.server.ts` (`bun scripts/homerun-deal.ts --rev=4`; 300 seeds, each the oracle's run
scoring exactly 200 on rev 4 through the server replay, 0 dropped). Rev 1, 2 and 3 rounds replay and score exactly as
before: homerun-check replays the 44 rev-3 runs recorded on main 6326101 (`scripts/fixtures/sports-nov3-legacy.json`,
written by `scripts/sports-nov3-legacy-record.ts`: every skill-band level, the random swiper and four edge logs
carrying rev 4's kinds 3 and 4, which rev 3's server drops) to the same score, final checksum and end tick, beside the
rev-1 and rev-2 fixtures. The rev-1, rev-2 and rev-3 deal files and plans are unchanged byte for byte.

### The play (gameplay, gated on the stamp)

- **Tap a spot** (`HOMERUN_INPUT_SPOT`, k = 3, `a`, `b` the tap in world px): anywhere in the fair field and stands
  (x 16–374, y 34–268: from the upper deck to the infield grass, `homerunV4SpotOk`; a tap outside is ignored but counts
  as playing). It stands until the next one (straightaway centre at 230 ft to start, `HOMERUN_V4_SPOT_START`) and each
  pitch is played to the spot standing at its release (`pspotX` / `pspotY`), so a tap after the release waits for the
  next pitch. The spot's meaning (`homerunV4Target`): its x is the spray (4 px a degree, the art's panorama); on the
  grass its y is the carry on the field's ground plane (`homerunGroundY`), in the stands the carry past the fence, 1.1
  px of height a foot (`homerunStandY`); inside a sign's box it is that sign.
- **Tap to swing** (`HOMERUN_INPUT_TAP`, k = 4, no payload): taken from 12 ticks before the release
  (`HOMERUN_V4_TAP_EARLY`) until the pitch is decided; the bat meets the plate 6 ticks after the tap, as before. On the
  phone one tap does both jobs: before the pitch is near it moves the spot, from then on it swings wherever it lands.
  On a computer: click a spot, then Space or a click to swing.
- **The ring** (display): from the release a faint ring round the ball closes in and meets it on the tick a tap meets
  the ball perfectly (6 ticks before it reaches the plate), then fades. The pitch's name rides beside the ball.
- **Contact** (`homerunContactV4`): `dt` = the bat's tick at the plate less the ball's arrival. Within the target's
  tolerance (one tick, `HOMERUN_V4_ON_SPOT`; a sign has its own) the ball lands **on the spot**. Past it, it drifts
  2.5° a tick (`HOMERUN_V4_DRIFT`; **early pulls it left, late pushes it right**) and falls 4.5 % of its carry a tick
  short (`HOMERUN_V4_FALL`); more than 7 ticks off (`HOMERUN_V4_MISS`, about 117 ms) is a miss. Past the foul lines is
  foul; past the fence a home run. **PERFECT** is the arrival tick exactly (`homerunV4Perfect`).
- **Pitches** (`homerunPlanV4`, its own plan from the seed): four fastballs (36–41 ticks, straight), three curveballs
  (48–54 ticks, a 30–44 px bend that starts early in the flight and is plain to see) and three changeups (62–70 ticks,
  floating in and sinking a little), shuffled. No tell, no Contact / Power choice: rev 3's pitcher's tell and buttons
  are gone from rev 4 (rev 3 rounds keep them).
- **Signs** (`HOMERUN_V4_SIGNS`, fixed boxes): two fence boards (450 CLUB, JOULZ; ±2 ticks), the DEEP scoreboard in the
  lower tier (±1 tick) and two upper-deck banners (MOON, LIGHTS; the exact tick): **far and high signs time tighter**,
  and the upper ones are smaller too. One sign a pitch is lit as the **bonus sign** (seeded, never the same twice
  running); a swing within the lit sign's tolerance on a spot inside it strikes it (always a home run). Another sign,
  or the lit one off its tolerance, is just where the ball lands.
- **Fielders**: six a pitch (three outfielders about 285–310 ft, third base, short stop and second base), at seeded
  places that shift a little between pitches (±2°, ±10 ft); each stands in a pale circle, his catch area (outfield ±4.5°
  and ±35 ft, infield ±4.5° and ±22 ft, `HOMERUN_V4_CATCH`). A fair ball short of the fence landing in one is
  **caught** (`OUT_CAUGHT`): it scores no distance. The spot's label turns to YOUR SPOT · FIELDER when it sits in one.
- **Perfect streak**: perfect swings in a row (`streak`, the best run `best`), shown in the HUD as PERFECT ×n.

### The parts (200 in all, `HOMERUN_STD_SPEC_V4`)

| Part | Max | How it pays |
| --- | --- | --- |
| Distance (core) | 120 | `stdLine(120, Σ min(carry, 300), 3,000)`: 12 a pitch for a ball not caught (home runs included), full at **300 ft** |
| Home runs | 40 | 4 each, up to 10 |
| Bonus signs | 20 | 2 for each pitch's lit sign struck |
| Perfect streak | 20 | 2 for each swing in the longest run of perfect swings |

Score = `stdScore(parts, acted > 0)`: 0 with no input, any spot or tap at least 1. Features never cost the core: a lit
sign and a home run are both 300 ft and more. The oracle (`oracleRunV4`: the lit sign's centre as the spot, every tap
on the perfect tick) scores 200 on every deal seed (and on 500 seeds tried).

### Medians, rev 3 as dealt → rev 4 (`bun scripts/homerun-bands.ts [--rev=3]`, room seeds 0–59, server replay)

| Level | Target | Rev 3 | **Rev 4** | Distance (120) | Home runs (40) | Bonus signs (20) | Streak (20) | Caught | Best streak |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Random | – | 1 | 15 | 14 | 0 | 0 | 0 | 0 | 0 |
| Weak | 30–60 | 73 | **52** | 50 | 0 | 0 | 2 | 0 | 1 |
| Average | about 90 | 92 | **92** | 83 | 6 | 0 | 2 | 1 | 1 |
| Good | 120–140 | 128 | **130** | 105 | 20 | 3 | 2 | 0 | 1 |
| Great | about 160 | 159 | **160** | 119 | 28 | 10 | 4 | 0 | 2 |
| Near-perfect | about 175 | 187 | **180** | 120 | 40 | 16 | 4 | 0 | 2 |
| Elite | 185–195 | 193 | **183** | 120 | 40 | 16 | 6 | 0 | 3 |
| Flawless | 200 | 200 | **200** | 120 | 40 | 20 | 20 | 0 | 10 |

Fresh seeds (n = 10000–10099, rev 4): random 14, weak 52, average 87, good 128, great 162, near 180, elite 182,
flawless 200.

The rev-4 bot (`botV4` in `bots/homerun.ts`; rev 1–3 measure as before): before each pitch it taps a spot with the
level's pointing error; weak hitters a gap in the outfield at 170–230 ft, average ones a deeper gap (230–290 ft) or, on
45 % of pitches, a home-run spot just over the wall in a gap, good ones over the wall (80 %) and the lit sign when it is
a fence board (half the time), great hitters the lit sign unless it is an upper banner, near-perfect and elite always
the lit sign; gaps are judged from the fielders with the level's judgement blur. It taps on the ring's moment with the
level's timing sd (× 1 fastball, 1.15 curveball, 1.3 changeup) and its slips (6–10 ticks).

What moved: weak drops into its band (a mistimed tap now drifts into fielders or short), average and good keep their
place, great is unchanged. The top is where the targets are not met: near-perfect and elite sit 3 apart (180 / 183), as
they did on rev 3 (187 / 193). The human model's near-perfect and elite timing (12 and 9 ms sd) both land within a tick
almost every time, so the only thing that tells them apart is the exact tick (PERFECT, the streak and the upper-deck
signs): about half of near-perfect taps and two thirds of elite ones. Calling ±1 tick PERFECT lifts both to 194 / 196
instead. Exact-tick PERFECT keeps near-perfect closest to its 175 and elite 2 under 185 (a decision for Joe below).

### The look (display only)

- The five signs painted into the park (`paintV4Sign`: fence boards, the scoreboard panel on its legs, the upper-deck
  banners); the lit one glows gold with a pulse and a BONUS tag under it.
- The fielders (`paintFielder`: small shaded figures in red with a glove, scaled by distance) in their pale catch
  circles (`paintCatchArea`), walking to the next pitch's places after the ball lands; a catcher runs under the ball and
  raises his glove; the call reads CAUGHT · FIND A GAP.
- The spot marker (`paintSpot`): a gold-centred white reticle with YOUR SPOT under it (red · FIELDER when risky).
- The ring and the pitch's name beside the ball (`paintTapRing`); the batted ball lands where the sim put it
  (`homerunV4Landing`: a sign hit on the spot itself).
- HUD: PITCH n/10, HR n, BONUS n on the left, PERFECT ×n on the right. The Early / Perfect / Late chip and meter stay;
  the contact-height marker (rev 1–3's BAT / BALL) is gone.
- No buttons over the field: the stage's view is the 720-row world again (`homerunViewHFor`), so room-practice-parity-
  check's homerunRev 3 exception was removed and Home Run follows the plain rule (no controls in the arena slot).

Sounds (`docs/sound-cues/`): a catch plays `homerun.catch` (the library's glove pop, `homerun_mitt.mp3`) as the ball
reaches the glove, with `homerun.groan` (the crowd groan) at the catch's call. Haptics unchanged (a home run's
`success` only).

### Review shots

`screenshots/sports-batch-nov-2026/`: `homerun-<414x896|375x667|1440x900>-<spot|ring|call>.png`
(`bun scripts/shots/sports-batch-shots.ts --url=<dev origin>`: the elite bot's run warped in on the practice example's
seed) and `homerun-frames.png` (four frames drawn offline by `bun scripts/shots/homerun-spot-frames.ts`).

### Decisions for Joe

- **PERFECT is the exact tick** (17 ms). ±1 tick lands on the spot anyway; only the streak and the upper banners need
  the exact tick. Calling ±1 PERFECT makes the streak easy for near-perfect and elite (194 / 196).
- **The spot's depth** on the grass is coarse on a phone (the outfield is a thin band in this camera: about 10 ft a
  pixel at 300 ft); the angle is what picks the gap. Fielders' circles are drawn to scale, so a far circle is flat.
- **Sign values** are equal (2 each): the mockup's different values per sign would make a perfect run's 200 depend on
  which signs are lit. Harder signs pay the same but are lit as often.
- **Average 92 and weak 52** come partly from the bot's choice of spot (a deep gap or a home-run try); a player who
  always swings for the lit sign with average timing scores less.

## D6 levels (27 Nov 2026)

Measured with the ladder tool (`scripts/d6-ladder.ts`: the average player, and the realistic elite held to HUMAN_LIMITS,
on 96 room deals a level). The figures are a report, not a target: a person playtests the levels and Joe tunes them in
a later scoring session (Joe, 27 Nov 2026). What the checks prove is that every deal at every level can be completed.

- **Normal stamp:** none (Normal unchanged; levels on homerunRev 6).
- **The lever:** pitch speed: a fastball 52–58 / 36–41 (Normal) / 31–34 / 27–29 ticks to the plate.
- **Average player, Easy / Normal / Hard / Expert:** 122 / 65 / 32 / 20.
- **The elite at 200:** 91 / 71 / 35 / 27 %.

Every older stamp, and every level round dealt before D6 (the era pin `d6PreLevels`), replays and scores exactly as
before. The level settings live in the sim and are mirrored in `src/lib/levels/gameLevels.ts`; D6's checks
(`d6-normal-stamps-check`, `d6-cards-levels-check`, `d6-sports-levels-check`, `d6-strategy-levels-check`) prove the
deals, the proofs and the mirror.
