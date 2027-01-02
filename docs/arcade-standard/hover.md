# Hover under the arcade scoring standard: hoverRev 10

## hoverRev 18 (2 Jan 2027): the levels made real

The ranked review found that the level changed nothing in Hover: the same player scored almost the same from Easy to Expert, because every
course was picked so that the computer players finished in the same time at every level. Joe: "Each level must be a real step up in what
the course asks, with the race rule holding on Normal and harder levels leaving less time to spare."

The race is hoverRev 17's, below: the engines, the skip, the roll, the chain, the look, the 90 seconds and the 150 and 50 points
have not moved (`HOVER_REV_LEVELS`; hover-levels-check flies one log on both stamps). Four things are new.

- **The level table** (`HOVER_SKIM_LEVELS_V18`, `retroLevels.ts`). Before, Easy to Hard were one length. Now each level's course is longer
  than its quicker ship makes up for, its gates and tunnels are tighter, the heights change more, and its sections stand closer together
  (`pack`, hundredths of the room between them).
- **The deal** (`hoverDealV18.server.ts`, `bun scripts/hover-levels-deal.ts`): 120 courses a level again, each with its own best run and
  each proved at exactly 200 through the server. The computer players' windows move on with the level instead of standing still.
- **The time part's line** (`grace`): all 50 points for a finish within 8, 5, 3 or 2 seconds of the course's best run, by level, falling
  evenly to 0 at the 90 s.
- **After a crash** (the fault hunt, 2 Jan 2027). In the moment it can't be hurt, a ship that met the face of a long wall was put past the
  wall's end at once, 124 px in one tick and up to 213 px with drawn thumbs. Now it stops at the face and slides to the nearest way on that
  it can reach, 7 px a tick at most, then flies on (`slide`). Unhurt it never moves more than 12 px a tick up or down, and never more than
  18 held or at any other time. The glide after a crash goes round a long ledge, not through it. All 480 courses stayed; the 111
  whose stored best run met one of these moments had it flown again (`hover-levels-deal.ts --refly`).

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Base pace, px a second | 178 | 182 | 187 | 200 |
| Length, px | 18,000 | 20,600 | 22,100 | 25,000 |
| At the base pace, s | 101 | 113 | 118 | 125 |
| A gate's opening, px | 250 | 200 | 186 | 166 |
| A tunnel's height, px | 180 | 148 | 138 | 124 |
| How far openings move, px | 70 | 100 | 108 | 118 |
| Room between sections, hundredths | 105 | 100 | 99 | 98 |
| All the time points within | 8 s | 5 s | 3 s | 2 s |

The middle of 20 dealt courses a level, one race by each computer player (`bun scripts/arcade-difficulty.ts hover --deals=20`):

| Level | Player | Score before | Score now | Home before | Home now | To spare before | To spare now |
|---|---|---:|---:|---:|---:|---:|---:|
| Easy | Beginner | 109.5 | 120.5 | 0 of 20 | 0 of 20 | - | - |
| Easy | Good | 154 | 175 | 13 of 20 | 20 of 20 | 10.5 s | 13.7 s |
| Easy | Master | 179.5 | 188 | 19 of 20 | 20 of 20 | 18.5 s | 23.1 s |
| Normal | Beginner | 108 | 107 | 0 of 20 | 0 of 20 | - | - |
| Normal | Good | 158.5 | 152.5 | 19 of 20 | 11 of 20 | 5.6 s | 10.6 s |
| Normal | Master | 183 | 184 | 20 of 20 | 18 of 20 | 20.8 s | 15.9 s |
| Hard | Beginner | 115.5 | 100 | 0 of 20 | 0 of 20 | - | - |
| Hard | Good | 150.5 | 142.5 | 11 of 20 | 7 of 20 | 12.1 s | 3.6 s |
| Hard | Master | 182.5 | 176 | 20 of 20 | 20 of 20 | 21.6 s | 11.1 s |
| Expert | Beginner | 114 | 94.5 | 0 of 20 | 0 of 20 | - | - |
| Expert | Good | 161 | 133.5 | 16 of 20 | 1 of 20 | 8.2 s | 5.0 s |
| Expert | Master | 171 | 159 | 20 of 20 | 16 of 20 | 13.9 s | 3.7 s |

What the numbers say. Every player now drops at every level. The beginner drops least from Hard to Expert (5 or 6 points): they fly at nine
tenths of the base pace whatever stands in the way, so only a longer race takes points from them, and a longer one still would leave the
master short of the line. The good player is home on about a third of Hard's courses and one in twenty to one in ten of Expert's.

- **Older rounds:** hoverRev 17 and before replay and score as they did (`race-levels-legacy-check`: 80 rounds recorded on the code before this
  was written). Era pin `hoverPreLevels` deals hoverRev 17.
- **Checks:** `hover-levels-check` (the deal, the levels, the courses, the steps after a crash, the score), `arcade-difficulty-check hover`; hoverSkim-check keeps
  hoverRev 17.
- **Intro demo:** it is the same race, so a film recorded on hoverRev 17 goes on playing.

## hoverRev 17 (31 Dec 2026): the agreed race

The brief is `docs/build-dec-2026/races-final-dec31.md` (Hover); the drawings and the working model are in
`docs/design/mockups-dec-2026/races/hover/`. Its own sim, `src/lib/arcade/hoverSkim.ts` (`HOVER_REV_SKIM`), with the course in
`hoverSkimCourse.ts`, the renderer in `hoverSkim.renderer.ts` and the stage in `src/puzzles/hoverSkim.tsx`. Every trial number is an
`HK_…` constant in one block of the sim or a field of `HOVER_SKIM_LEVELS` (`retroLevels.ts`).

| Part | Max | How |
|---|---|---|
| Distance | 150 | the share of the course flown, 149 at most until the finish line |
| Speed | 50 | level with the course's own proved best run or sooner pays it all, falling evenly to 0 at 90 s |

- **The engines:** the left half of the screen held runs the left engine, the right half the right one. One lifts and tips the ship
  away from itself; both bring it level and climb; neither, it falls. An engine takes 6 ticks to come on. Keys: ← or A, → or D, and Space, ↑ or W for both.
- **The start:** three red lights, then green. Both engines on within `HK_GO_TICKS` of green is a flying start.
- **Low is fast:** the pace is 16% up at the very bottom and 16% down at the top.
- **The skip:** come down on a lit face with the belly to it and the ship is thrown off, whatever the thumbs do, with a clear hop
  before the next touch. The hit tips the nose, so the ship must be brought level again in the hop: one short press a hop. That is the
  rhythm. It works upside down on the underside of a ledge. After a dive driven upside down the touch is a power skip.
- **The roll:** one engine held takes it right over; it hangs while it goes round and gains as it comes level. One roll in clear air
  saves about a second.
- **The chain:** skips and rolls within 110 ticks of each other are a chain, each worth more, up to the fifth.
- **The scrape:** too tipped or too steep for a skip, and it keeps 45% of the momentum and goes on. Past that it is a crash.
- **The crash:** all speed lost and the ship held 0.5, 0.75, 1, 1.25, then 1.5 s, set down level in the nearest clear air, safe for 0.9 s.
  No contact ends a run, and there is nothing to pick up.
- **The course:** a launch with a lit runway, then sections drawn, ordered and shaped from the seed (gates, ledges, tunnels, steps,
  two and three ways through), a slalom and a sprint. Sizes, heights and gaps all move.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Base pace, px a second | 178 | 182 | 193 | 208 |
| Length, px | 20,000 | 20,000 | 20,000 | 21,800 |
| A gate's opening, px | 240 | 200 | 172 | 150 |
| A tunnel's height, px | 176 | 148 | 128 | 112 |
| How far openings move, px | 75 | 100 | 112 | 125 |

- **The deal:** 120 courses a level, each with its own best run (`hoverDealV17.server.ts`, `bun scripts/hoverSkim-deal.ts`). The best run
  is a player's that sees no further ahead than a phone shows. It is kept in `scripts/fixtures/hoverSkim-proof.json.gz` and
  hoverSkim-check replays all 480 to exactly 200 through the server.
- **The clock:** `timeLimitMs` 96 s, as hoverRev 16's.
- **Older stamps:** hoverRev 1 to 14 (`hover.ts`) and 16 (`hoverRace.ts`) replay and score as before. Era pin `hoverPreSkim` deals 16.

**The computer players** (`scripts/hoverSkim-players.ts`), one flight each on every dealt course, 120 a level (`bun scripts/hoverSkim-table.ts 120`).
They see no further ahead than a phone shows, and differ in how late their thumbs are and how much they plan. The middle score is over 20
of the courses. They are not people: the numbers say the clock leaves room between them, not what a player will do.

| Level | Player | Middle finish | To spare | Reach the line | Course flown at 90 s | Crashes | Skips | Rolls | Middle score |
|---|---|---|---|---|---|---|---|---|---|
| Easy | Master | 72.3 s | 17.7 s | 119 of 120 | all of it | 3.4 | 38.7 | 16.5 | 180 |
| Easy | Good | 86.3 s | 3.8 s | 85 of 120 | all of it | 6.7 | 39.0 | 13.6 | 156 |
| Easy | Beginner | not in time | none | 0 of 120 | 73% | 14.7 | 4.4 | 3.2 | 108 |
| Normal | Master | 72.1 s | 17.9 s | 119 of 120 | all of it | 3.3 | 37.5 | 16.3 | 177 |
| Normal | Good | 84.4 s | 5.6 s | 90 of 120 | all of it | 6.4 | 38.2 | 13.3 | 159 |
| Normal | Beginner | not in time | none | 0 of 120 | 74% | 14.9 | 5.3 | 3.0 | 109 |
| Hard | Master | 69.8 s | 20.2 s | 120 of 120 | all of it | 3.6 | 37.6 | 15.6 | 181 |
| Hard | Good | 82.9 s | 7.1 s | 92 of 120 | all of it | 6.6 | 38.0 | 12.4 | 165 |
| Hard | Beginner | not in time | none | 0 of 120 | 78% | 12.8 | 6.0 | 3.1 | 114 |
| Expert | Master | 74.7 s | 15.3 s | 118 of 120 | all of it | 4.1 | 40.0 | 16.0 | 173 |
| Expert | Good | 85.9 s | 4.1 s | 89 of 120 | all of it | 6.9 | 39.1 | 13.2 | 154 |
| Expert | Beginner | not in time | none | 0 of 120 | 75% | 13.7 | 6.1 | 3.0 | 114 |

What each move is worth on Normal, over 20 courses (the same player told never to do it):

| | As it is | Never rolls | Never skips |
|---|---|---|---|
| Master, middle finish | 74.4 s | 83.0 s | 89.0 s |
| Good, middle finish | 84.4 s | 86.2 s | 106.1 s |

A roll done well is worth about a second each time. The good player gains little from rolling because it crashes twice as often doing it
(6.4 crashes a race against 2.9).

## hoverRev 16 (22 Dec 2026): the flight race

The rules agreed in `docs/gameplay/games/hover.md`, at every level. Rooms deal **`hoverRev 16`** (`HOVER_REV_RACE`,
`src/lib/arcade/hoverRace.ts`, its own sim beside `hover.ts`; 15 is `hover.ts`'s undealt prototype). Every trial number is
an `HR_…` constant in one block of that file or a field of `HOVER_RACE_LEVELS` (`src/lib/arcade/retroLevels.ts`). Gameplay
only: the look comes later, and the lights, arrows, currents and energy bar are plain placeholders.

| Part | Max | How |
|---|---|---|
| Distance | 150 | the share of the course flown, 149 at most until the finish line |
| Speed | 50 | over the line by 58 s pays it all (`HR_FULL_TIME_S`), falling evenly to 0 at 90 s |

- **The start:** three red lights a second apart, then green; 90 seconds from there (`HR_RACE_TICKS`). A first tap within
  0.3 s of green (`HR_GO_TICKS`) is a flying start, a second of extra speed. A tap on red loses it; a late or idle saucer
  starts at normal speed.
- **Flight:** a tap is one kick up, no tap falls. The kick, gravity and world size are the older rounds' own.
- **Barriers** ask for rising, falling or level flight, read from the vertical speed at the barrier's middle. The right one
  adds a step of speed (8 at most) and a quarter of the energy bar; the wrong one takes 2 steps.
- **The boost:** a full bar stores one, 2 seconds of extra speed. Swipe right along the bar, or Right arrow / D. It never
  lifts the saucer. Space, Up or W taps.
- **Forks:** the wide lane gives 1 step, the narrow one 3. One narrow lane holds a spare shield.
- **Currents** add to gravity or take from it inside their band.
- **Contact:** a shield takes it and nothing slows. Without one: a 0.75 s stall while it slides to the opening's middle, then level at base speed, 0.75 s safe. The
  distance never moves in a stall and the barrier pays nothing. No contact ends a run.
- **The course:** launch, 12 momentum barriers, 4 forks among the currents, a 10-barrier slalom, a sprint to the line.
- **Not built:** rivals, overtakes and photo finishes wait for live ghosts. The finish time is stored with the result
  (`raceSeconds`), so that a results order can use it.

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Starting shields | 3 | 2 | 1 | 0 |
| Opening | 236 px | 208 | 184 | 164 |
| Narrow lane | 140 px | 128 | 118 | 110 |
| Level flight allows, 1/256 px a tick | 960 | 800 | 660 | 560 |
| Furthest an opening moves | 140 px | 170 | 200 | 230 |
| Current's pull (gravity is 90) | 30 | 40 | 50 | 60 |

- **The deal:** 120 proved seeds a level (`hoverDealV16.server.ts`, `bun scripts/hoverRace-deal.ts`; 0, 1, 10 and 113 tried
  seeds dropped). hoverRace-check replays an oracle run to exactly 200 through the server on every one; the slowest is over
  the line at 51.4 s. Crashing all the way never finishes and pays 143 at most.
- **The clock:** the deal stores `timeLimitMs` 96 s (3 s of lights, 90 s, a margin). Older rounds keep their 63 s (`puzzleTimeLimitMs`).
- **Older stamps:** hoverRev 1 to 14 replay and score as before in `hover.ts`. Era pin `hoverPreRace` deals hoverRev 14.
- **Intro demo:** stopped until one is recorded on hoverRev 16.

## hoverRev 13 (Overcharge, stage 12 O1, 3 Dec 2026)

Rooms, practice, rated play and the Daily deal **`hoverRev 13`** (`HOVER_REV_OVERCHARGE`), Joe's rule for Overcharge (a new stamp per
game, older rounds replay exactly, no score-band tuning). It is hoverRev 12's game exactly at every level (the same proved seeds, gaps, shields and fitted lines),
on exactly the seed hoverRev 12 dealt, with one **Overcharge** window a run:

- **The window:** 8 seconds (480 ticks), its start drawn once from the room seed's own Overcharge stream (`ocWindow` in
  `src/lib/arcade/overcharge.ts`), inside 25 %–65 % of the run; the same for every player and every level of the seed,
  never from how a run is going.
- **Scoring:** every barrier passed inside the window counts twice towards Barriers (`ocExtra`; the core's straight line takes barriers + those, still capped at 120, and the total at 200). Star chains, gold stars, tight gates and the centre line are hoverRev 12's. A crash before the window ends the run as before, so the window can go unused. The reveal's line reads "30 / 42 barriers (6 in Overcharge)".
- **Built** by the shared wrapper `withOvercharge(game, units)` (overcharge.ts): the game before it, plus the window on the
  state and the units won inside it counted once more.
- **On screen:** the shared game-feel layer (presentation only; since O1 for every game whose state has a window): the gold
  edge building in the last 1.5 s before it, the steady edge, the "2× OVERCHARGE" pill and `shared.overchargeStart` during
  it, three slow end pulses (three gentle steps under reduced motion), then the power-down haptic and
  `shared.overchargeEnd`. The "?" help has a help-only Overcharge line.
- **States** add `oc` and `ocExtra`, folded into the checkpoint checksum last, so every older stamp's checksums are
  unchanged. The pin `hoverPreOvercharge` deals hoverRev 12 as before.
- **Intro demo:** a demo recorded on hoverRev 11, 12 or 13 plays; re-recording comes in the final pass.
- No score simulations or tuning: Joe tunes the numbers later. overcharge-o1-check proves it.

## hoverRev 12 (D5, 23 Nov 2026): Normal's fitted lines and the gap ladder

Rooms, practice, the Daily and every level deal **`hoverRev 12`** (`HOVER_REV_FIT`; `hoverFitGame`, `hoverFitFor(level)`).
Older stamps (hoverRev 11 at every level, 10 and before) replay and score exactly as before: the 82 runs recorded before
this stamp (`scripts/fixtures/hover-rev12-legacy.json.gz`, `scripts/hover-rev12-legacy-record.ts`) regrade exactly
(hover-ladder-check section 1), and D5's levels fixture (retro-levels-check) holds hoverRev 11's levels too. Checks written
for hoverRev 11 pin the era `hoverPreFit` (deals hoverRev 11 on a random seed, as rooms did); `preRetro` still deals
hoverRev 10.

### Normal: the same play, the parts' full lines moved (Joe, 23 Nov 2026)

hoverRev 11's play exactly: the same course, the starting shield, every feature (a hoverRev 11 log replays tick for tick
on hoverRev 12 with the same checkpoints; states add `fit: 1`, outside the checksum). The five parts and their maximums
are unchanged (120 + 30 + 20 + 20 + 10 = 200); each feature's full line moves to about what the realistic elite (the D5
ladder's `elite` player: the Elite skill-band bot under the human limits) takes on three runs in four, and the core line
stays put (`HOVER_V12_FIT`):

| Part | Max | hoverRev 11 full at | hoverRev 12 full at |
| --- | --- | --- | --- |
| Barriers | 120 | all 42 | all 42 (the core line stays put) |
| Star chains | 30 | all 30 chain points (five whole chains) | **18** chain points (three whole chains' worth) |
| Gold stars | 20 | all 10 | **2** (10 a star) |
| Tight gates | 20 | all 5 | **4** (5 a gate) |
| Centre line | 10 | every gate dead centre (1,000 ‰ of the credit) | **300** ‰ of the credit |

## Levels (D5, 23 Nov 2026)

The lever is the **height of the barrier gaps** (`HOVER_LEVELS_V12`, retroLevels.ts; the registry shows the same rows;
hoverRev 11's table, `HOVER_LEVELS`, stays for its stored rounds). A level's course is hoverRev 11's for the seed with
every gap scaled about its centre by `gapPct` (inside the world's margins; a gold star keeps its place in its gap; the
80 px tight gates are unchanged), the sliding gaps still where `slide` is 0, and the features (tight gates, star chains,
shield bubbles) then laid on that course by hoverRev 9's own rules (`hoverFitCourse`, `initFit`). The scroll is Normal's at
every level; each level scores on its own full lines.

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Gaps | 127 % (190 px narrowing to 127) | 150 px narrowing to 100 | 75 % (112 narrowing to 75 px) | 70 % (105 narrowing to 70 px) |
| Shields at the start | 3 (each forgives a crash) | 1 | 1 | none |
| Sliding gaps | none | from barrier 23 | as Normal | as Normal |
| Barriers (120) full at | all 42 | all 42 | 28 | 20 |
| Star chains (30) full at | 18 chain points | 18 | 18 | 12 |
| Gold stars (20) full at | 2 | 2 | 3 | 3 |
| Tight gates (20) full at | 4 | 4 | 3 | 3 |
| Centre line (10) full at | 300 ‰ | 300 ‰ | 300 ‰ | 400 ‰ |
| Seeds dealt (proved of candidates tried) | 100 of 128 | 100 of 171 | 79 of 140 | 81 of 140 |

**The ladder** (Joe's test; `scripts/d5-ladder-lib.ts`: the Average and Elite skill-band bots under the human limits,
graded by the server). Before: hoverRev 11 as dealt on 22 Nov 2026, 24 deals a level (`bun scripts/d5-ladder.ts hover
--deals=24`). After: hoverRev 12, 96 deals a level, recorded in `scripts/fixtures/d5-ladder-hover.json.gz`
(`bun scripts/d5-ladder-record.ts hover --deals=96`). Average player's mean; realistic elite's mean and share at 200:

| Level | Average before → after | Elite before → after | Elite at 200 before → after |
| --- | --- | --- | --- |
| Easy | 66.8 → **120.6** | 174.4 → **197.8** | 0 % → **78 %** |
| Normal | 52.2 → **57.3** | 146.6 → **182.6** | 0 % → **41 %** |
| Hard | 32.8 → **35.3** | 130.8 → **183.4** | 0 % → **33 %** |
| Expert | 38.7 → **20.0** | 139.8 → **160.1** | 0 % → **24 %** |

Today's Expert scored above its Hard for the average player (the levels only sped the scroll); now each level steps down
(by 63, 22 and 15), no level is a cliff (Expert 20), and the realistic elite reaches 200 less often each level up, on
Expert on 24 % of runs. The spec's guides for the average player (Easy 150–180, Hard 55–75, Expert 25–45) are not met
at the ends: the Average bot takes no tight gates and few stars on any level, so its score is nearly all barriers.

**The proof.** Every level, Normal included, deals only seeds on which the proof player, the flawless player held to
the human limits (`scripts/hover-proof-player.ts`: taps at least 0.15 s apart, nothing answered sooner than 0.25 s after
it scrolled into view, re-planning as soon as anything new is known), scores exactly 200 through the server replay
(`src/lib/duel/hoverLevelDeals.server.ts`, built by `bun scripts/hover-level-deal.ts campaign … / build`, `--check`
rebuilds it from the stored witnesses `scripts/fixtures/hover-level-deal-witness.json.gz`). The flawless skill-band bot
(`hoverFlawless.ts`) was not used: it taps every 0.1 s and plans through barriers still off the screen. The ladder's
players (the skill-band bot) also read the next barrier before it is on screen; the proof player does not, which is why
it misses 200 on some seeds the elite takes (a late gap 250 px from the last, seen a reaction time too late to reach).

Intro demo: the one recorded on hoverRev 11 still plays (`introDemo.functions.ts` accepts 11 or 12, the same play on
Normal); `scripts/retro-demos.json` wants re-recording on hoverRev 12 (`bun scripts/retro-demos-record.ts hover`).

Display: the saucer's shield ring shows while any shield is held (Easy's three are not counted on screen).

Checks: hover-ladder-check (the legacy fixture, the deals and the pin, the same play on Normal, the lines, the levels as
dealt, every witness at 200, the proof player re-played on a sample, Joe's ladder test on 96 deals a level).

## hoverRev 11 (the Retro overhaul, stage 3, 16 Nov 2026): starting shielded

hoverRev 10's course, rules, parts and scoring exactly, with the saucer starting shielded (hoverRev 9's shield): the first
crash breaks it and the saucer flies on, untouchable for a moment, instead of ending the run. Levels: Easy keeps the
shield and widens the gaps 15 % about their centres; Hard and Expert start without one and scroll 6 % and 12 % faster.
States add `grace: 1`. Rooms deal it (preRetro: hoverRev 10).

29 Oct 2026. Rooms, practice, the daily and challenges deal **`hoverRev 10`** (`HOVER_REV_STANDARD`). The play is
hoverRev 9's exactly: the same course, features, shields, physics and checkpoints. A hoverRev 9 log replays tick for
tick on hoverRev 10 and its checkpoints verify there. Only the scoring changes: five fixed parts that add up to 200,
each one a straight line. hoverRev 9's base curve, the flight unit, the 10 for lasting the minute and the skill pay
scale are all gone on the new stamp. Every older stamp (unstamped, 2–9) replays and scores exactly as before.

## Parts

| Part | Max | Rule |
|---|---|---|
| Core: barriers passed | 120 | ⌊120 × barriers ÷ 42⌋, one straight line (`HOVER_V10_BAND_CURVE` = 0 → 0, 42 → 120). Each barrier is worth 2 or 3 points. |
| Star chains | 30 | 6 a chain over the 5 chains. Each chain pays 4 × the share of its stars touched (5–7 stars), plus 2 when every star is touched. The shares are summed exactly and floored once. |
| Gold stars | 20 | 2 each for the 10. |
| Tight gates | 20 | 4 each for the 5, threaded cleanly (the rule is unchanged from hoverRev 9). |
| Centre line | 10 | Up to 2 a cleanly threaded tight gate. The furthest the saucer's centre strays from the gate's line across the barrier's columns is measured as on hoverRev 9. Within 6 px the gate gets its full credit, falling in a straight line to 0 at 15 px (`hoverCentreCredit`: 0 to 2,304 in 1/256 px). The part is ⌊10 × Σ credit ÷ (2,304 × 5)⌋. |
| Lasting the minute | 0 | — |
| **Total** | **200** | Sum of the parts. A run with any input scores at least 1, and a run with no input scores 0. Nothing costs points: a crash only ends the run, and shields pay nothing. |

Counts: every course holds exactly 42 reachable barriers, 10 gold stars, 5 tight gates and 5 star chains. This was
checked on 3,000 courses for this change and on 1,760 in hover-x200-check. The code still keeps each part's maximum
and splits it evenly over whatever the course holds, so a different count would not change the maxima.

Speed: Hover has no completion speed bonus, because the run is a fixed minute.

Earning a feature never costs core points. A barrier passed through its tight gate also counts as a passed barrier,
and every feature sits on the course the player is already flying.

State: hoverRev 10 states add `std: 1` and `ctrFine`, the summed centre credit, which is written only on the new
stamp. Neither is folded into the checkpoint checksum because play is unchanged, the same approach used for
Roofbound's flipRev 9 lift.

## Core target

The core has a fixed maximum: all 42 reachable barriers on every course. No core target had to be measured. A good
run (100 points of core) passes 35 barriers.

## Medians, weak → flawless

`bun scripts/arcade-skill-bands.ts hover --rev=now --levels=all --seeds=30 --jobs=4`. "Before" was measured on main
(hoverRev 9) and "after" on this branch (hoverRev 10). Figures are median (p10–p90).

| Level | Before (hoverRev 9) | After (hoverRev 10) |
|---|---|---|
| Weak | 28 (11–72) | 8 (2–27) |
| Average | 104 (35–116) | 47 (11–75) |
| Good | 104 (62–126) | 47 (21–95) |
| Great | 123 (47–151) | 94 (20–134) |
| Near-perfect | 172 (121–188) | 156 (76–177) |
| Elite | 182 (132–199) | 170 (83–184) |
| Flawless | 200 (200–200) | 197 (194–200) |

On 30 seeds the average and good medians tie, as they also did before (104 and 104). The tie is sampling noise. On 60
seeds (`--levels=average,good --seeds=60`) they separate clearly: average **36 (8–74)** and good **52 (14–102)**.
Their p10 and p90 also separate at 30 seeds. From great upwards the gaps are clear: 94 → 156 → 170 → 197.

The lower half drops a lot because hoverRev 9's base curve front-loaded points. It gave 68 for the first 8 barriers,
and the flight unit plus the minute's 10 added more. The standard's straight line pays each barrier the same. The top
spreads out instead of bunching.

The flawless bot falls short of 200 on a few seeds for two reasons:
- It plays with a limited view, as it did on hoverRev 9.
- The centre line is now graded on a continuous scale. A pass a few pixels beyond 6 px loses a fraction of its 2 points
  instead of keeping hoverRev 9's grade.

Every tuning and fresh seed has a stored witness run that scores 200 on hoverRev 10.

The bots are unchanged. The skill-band bot plays hoverRev 10 exactly as it plays hoverRev 9, because it reads `xp`.

## Gameplay changes and assumptions

- None to play. The course, features, shields, physics and checkpoints are all hoverRev 9's.
- The centre line's straight line runs from full at 6 px to none at 15 px. These are hoverRev 9's dead-centre and
  grade-1 edges. hoverRev 9's slowest gate allows a best arc of about 4.3 px, so full credit is open on every gate.
- "At least 1" means any input at all, the band rules' `acted`. A run with no input still scores 0.
- The HUD's `CENTRE` figure shows the centre part's points (0–10) on hoverRev 10, and the raw grade points on hoverRev 9.
- The reveal reads "x / 42 barriers → core", then "Star chains a · gold stars b · tight gates c · centre line d +sum",
  then the total.
- The stored detail adds `corePts`, `chainPts`, `goldPts`, `tightPts` and `centreLinePts`. `skill` is the sum of the
  four feature parts.
- The intro demo stays stopped until one is recorded on hoverRev 10.

## Checks and tools

- `scripts/hover-standard-check.ts` (~15 s) checks:
  - The legacy fixture replays identically: 54 runs recorded on main before the change, 40 on hoverRev 9 and two on
    each older stamp, in `scripts/fixtures/hover-standard-legacy.json.gz` (`bun scripts/hover-standard-record.ts`).
  - The wiring.
  - Play is unchanged against hoverRev 9.
  - Each part's rule and cap, including real centre-line flights through a tight gate.
  - The minimum of 1, with no input scoring 0.
  - The same course for every player, whatever they play.
  - All 260 witness runs score 200 with every part at its maximum, through both `gradeAnswer` and the reveal.
- `scripts/arcade-standard/hover.ts` is the standard module, and `perfect()` replays witness 0 on hoverRev 10.
- `arcade-self-replay-check` has a new `hover/std` entry, and `scripts/fixtures/replay-runs.json` has one new hoverRev
  10 run, appended with `--add=hover`.
- Older checks read hoverRev 10 as hoverRev 9's play through `LIFT_REVS` (`hover: [10, 9]`, `playRevOf`).
- hover-x200-check and arcade-tuning-e-check now assert the dealt stamp's play and the new help line.
