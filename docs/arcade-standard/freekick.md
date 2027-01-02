# Top Bins (`freekick`) on the arcade scoring standard (freekickRev 1, 30 Oct 2026; freekickRev 2, 31 Oct 2026; freekickRev 3, 1 Nov 2026; freekickRev 4, 3 Nov 2026; freekickRev 5, 15 Nov 2026; freekickRev 6, 16 Nov 2026; freekickRev 8, 18 Dec 2026; freekickRev 11, 30 Dec 2026)

## Draw the shot (freekickRev 11, sports feel, 30 Dec 2026)

Joe on freekickRev 10: "flicking to shoot does not work well and the shot animation is weak. I think drawing the line of the
shot would suit it better." Rooms deal freekickRev 11 at every level (`sportsPreFeel` pins 10); freekickRev 10 and older rounds
replay and score as before (`sports-feel-legacy-check`). The kicks, walls, wind, rain, corners, short pass, 90 s and scoring are
freekickRev 9's. Sim: `src/lib/arcade/freekickV11.ts` (the shot) and `freekickV8.ts` (the kick), on freekickRev 10's flight.

- **The line:** a finger on the ball, drawn to the goal. Its end is where the ball crosses the goal line, its bow is the bend, and
  how briskly it is drawn is the pace. Lifting shoots; coming back to the ball calls it off. Nothing is typed on the pitch.
- **Log:** kind 11 as it lifts: `a`, `b` where it crosses (cm from the middle, cm up), `c` the bow at half way (cm, + right), `d`
  how briskly (0 to 1000). No other input but the pass switch. The number 10 runs up in 11 ticks and strikes; on the short pass
  the lift itself is the timed strike.
- **The shot is solved, not guessed** (`fk11Shot`): the sim flies the ball itself until it crosses within 3 cm of the line's end,
  with wind, rain and drag in it, at any pace. A line over the wall is eased until it clears, so going over costs pace and
  bending round keeps it. A line ending under 45 cm is a low drive, under a wall that jumps. When nothing clears the wall it is
  struck into it.
- **What is seen is what happens** (`fk11Preview`): the path on the screen is the sim's own flight, tick for tick, with beads
  running at the ball's pace. White scores if nobody stops it, gold is a top corner, red is wide or into the wall. The keeper is
  never predicted: he is the contest.
- **Forgiveness** (input only, `freekickV11.view.ts`): the line starts from anywhere within 96 px of the ball; the sight stands
  up to 54 px over the fingertip; a corner's pull reaches 1.4 of its radius, so anywhere inside the drawn ring is a corner; a
  line up to 28 cm outside the frame is let in; a fingertip's roll as it lifts is left out; a bow under 14 cm is straight.
- **The keeper** (`FK11_LEVEL_SETTINGS`), quicker and longer because a drawn shot is true: Easy 0.40 s and 3.5 m/s, stretch 3.3 m;
  Normal 0.33 s, 4.2 m/s, 3.5 m; Hard 0.28 s, 4.5 m/s, 3.5 m; Expert 0.25 s, 4.6 m/s, 3.6 m. He leans 60 cm to the side
  he expects from Normal up.
- **The strike:** turf off the boot, a streak by pace, a burst and a ring where it hits the net, frame, gloves or wall, a deeper net,
  the woodwork heard, and the camera pushes toward the goal with a knock as it lands (none under reduced motion).
- **Keys:** arrows walk the sight, A and D bow the line, Space shoots, Tab switches the pass.
- Proved deal: `src/lib/duel/freekickDealV11.server.ts` (`bun scripts/sports-gameplay-deal.ts freekick --set=feel`): 100 seeds on Easy
  and Normal, 93 on Hard, 68 on Expert. Every line it uses still scores 14, 12, 9 or 7 cm off, any way.

A simulated hand (score of 200, mean; `bun scripts/sports-feel/freekick-hands.ts`, a measure, not a check):

| Hand | Easy | Normal | Hard | Expert |
| --- | --: | --: | --: | --: |
| Weak | 48 | 11 | 1 | 0 |
| Casual | 194 | 96 | 58 | 40 |
| Good | 200 | 186 | 122 | 84 |
| Good, brisk | 198 | 195 | 169 | 138 |
| Steady | 200 | 199 | 161 | 131 |

**Against the other ideas**, the same good hand on Easy, Normal, Hard and Expert, before the keeper was made quicker
(`--ways`): freekickRev 10's flick 103, 97, 61, 60 (under one corner a round, up to four into the wall); a slingshot pulled back from the
ball 191, 180, 167, 153, its error 2.6 times larger at the goal; stopping a moving sight scored close to the drawn line, but says
nothing of bend or pace and is a wait, not a shot; the drawn line 200, 200, 198, 194. The line says place, bend and pace in one
stroke, so it was kept and the difficulty put into the keeper.

**Retired on 31 Dec 2026** (Joe, `docs/roster-moves-dec26.md` section 8), with nine others: in `RETIRED_TYPES`, so nothing new deals it. Its code, art,
sounds and this page stay for a possible return after a rework; its stored rounds replay and score as before, and its checks stay.

## Natural controls (freekickRev 10, 23 Dec 2026)

From `docs/gameplay/games/freekick.md`. Rooms deal freekickRev 10 at every level; freekickRev 9 and older rounds replay and
score as before (`sports-2-controls-legacy-check`). The same kicks, walls, short pass, clock and scoring as freekickRev 9
(`src/lib/arcade/freekickV8.ts`), with its own flight and keeper in `freekickV10.ts` (integers, 1/256 mm a tick).

- **Log:** kind 9 when the finger lands (the number 10's run-up; it changes no result), kind 10 as it lifts: `a` the direction
  (65536ths, 0 straight up), `b` the speed (1/1000 play-area widths a second), `c` where the ball was struck (low and side,
  packed), `d` the flick's curve (permille of its length). The short pass is still kind 0's switch, and the flick is its timed
  strike.
- **The flick points true:** `fk10Direction` (`freekickV8.view.ts`) turns the screen's direction into the log's, so the ball goes
  to the spot the finger points at on a screen of any shape (6 mm at worst).
- **Flight:** gravity, drag and spin, a tick at a time; the pace goes with the speed's 3/8 power. A bend starts the ball wide and
  brings it back to the aim.
- **The keeper** reacts, then throws himself on a straight line to where the ball will cross his plane, up to his level's speed and
  his stretch. A save is the ball touching the line from his gloves through his body to his boots, the same line both views draw
  (`freekickV10.pose.ts`, within 2 px).
- **Camera:** low behind the ball (`fk10CameraAt`), the ball 35 px or more across on a phone, both corners always in view.
- Levels: `FK10_LEVEL_SETTINGS`. Proved deal: `src/lib/duel/freekickDealV10.server.ts` (`bun scripts/sports-gameplay-deal.ts freekick
  --set=controls`), 80 seeds a level. Every flick the proof uses still scores 1.8° or 7% off on Easy, 1.4° or 6% on Normal,
  1.1° or 5% on Hard and 0.9° or 4% on Expert.

A simulated hand on the proof's own flicks (12 deals a level; a measure, not a check):

| Hand (typical error) | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Expert (0.8°, 4%) | 100% goals, 100% corners | 100%, 99% | 100%, 94% | 99%, 79% |
| Good (2°, 8%) | 100%, 90% | 97%, 77% | 93%, 63% | 88%, 44% |
| New (4°, 16%) | 86%, 48% | 77%, 32% | 66%, 22% | 57%, 13% |

## The agreed gameplay (freekickRev 9, 22 Dec 2026)

From `docs/gameplay/games/freekick.md`. Rooms deal freekickRev 9 at every level; freekickRev 8 and older rounds replay and
score as before (`sports-gameplay-legacy-check`, `comebacks2-legacy-check`). The same pitch, controls and flight as
freekickRev 8 (`src/lib/arcade/freekickV8.ts`, `rev` 9; the Trial figures are `FK9_*` there).

- Ten free kicks in 90 s. The single hoop, and the points for how a goal was struck and for five in a row, are gone.
- **A target in both upper corners** on every kick, drawn as a plain thin ring (the look is a later visual review).
- **The keeper reads shots, not only goals**: every shot that reached the goal line, scored, saved or wide, tells him its
  side. Easy's keeper reads nothing, Normal's the last one, Hard's and Expert's the last two.
- **Levels** (`FK9_LEVEL_SETTINGS`): Easy has a wall of three, the biggest corners, the widest pass window and the slowest
  keeper. Normal brings in the reading keeper, a light wind, one late jumper and a defender closing the runner. Hard adds
  rain, a wall of five and a keeper who feints. Expert has the strongest wind, the shortest window and the smallest corners.
  Each level takes its kicks from wider (4.5 / 5.5 / 7 / 8 m either side) and further out.
- A kick already struck when the clock runs out is played out and counts.
- Proved deal: `src/lib/duel/freekickDealV9.server.ts` (`bun scripts/sports-gameplay-deal.ts freekick`); the oracle keeps
  only lines whose neighbours a few centimetres either side score too.

| Part        | Max | How it pays                                             |
| ----------- | --: | ------------------------------------------------------- |
| Goals       | 160 | 16 for each of the ten kicks scored                     |
| Top corners |  40 | 10 more for each of the first four goals into one       |

**How often the scores saturate** (the page's open detail; noisy strikers, 40 runs each on Easy and Normal, 30 on Hard and
Expert, aim error in cm at the goal line):

| Level  | Weak (60) | Average (35) | Good (22) | Great (12) | Elite (6) |
| ------ | --------- | ------------ | --------- | ---------- | --------- |
| Easy   | 136, corners full in 21 | 168, 32 | 184, 36; 200 in 5 | 200, 39; 200 in 26 | 200, 40; 200 in 39 |
| Normal | 84, 5 | 126, 21 | 120, 26 | 168, 40; 200 in 4 | 200, 40; 200 in 32 |
| Hard   | 74, 1 | 84, 4 | 136, 19; 200 in 2 | 168, 28; 200 in 2 | 200, 30; 200 in 19 |
| Expert | 58, 0 | 84, 2 | 136, 17 | 184, 28; 200 in 11 | 200, 30; 200 in 22 |

Each cell: the median score, then the runs with all four corners, then the runs at 200.
Easy's corner part is close to a given for an average player; from Normal up the full 200 stays with the best aim.

## freekickRev 8: Top Bins returns (comebacks build 2, 18 Dec 2026)

**Rooms deal freekickRev 8** (`FREEKICK_REV_8`, `src/lib/arcade/freekickV8.ts`) from the proved deal
`src/lib/duel/freekickDealV8.server.ts` (60 seeds per level, `bun scripts/freekick-v8-deal.ts`); the `freekickPreV8`
deal pin (`dealEra.ts`) deals rev 6 / 7 as before, and every older stamp replays and scores exactly as before
(`comebacks2-legacy-check`, the fixture recorded on main first). Top Bins is out of `RETIRED_TYPES` and back in Sports.
The game is the signed gallery in draft #754 (`docs/mockups/retired-return-dec-2026/freekick/`, round 2); the build
beside it is `docs/mockups/comebacks-build-2/freekick/` (sheets and every difference).

- **The kick.** Ten free kicks, each from its own spot (18–27 m), a wall of 3–5 with jumpers, the keeper reading the
  side of your last goals. You draw the shot from the ball: the line's end is where it goes, its bend the curl, its
  length the power. Or switch to **Short pass**: the ball is squared to a runner and you draw the strike as he meets
  the gold ring (a timing window; struck off his stride it skews wide, "Mistimed"). Integer sim at 60 ticks
  (`fk8Step`): SETUP 40, AIM, FLIGHT, SETTLE 75, OVER; inputs `FK8_INPUT_MODE` (7) and `FK8_INPUT_SHOT` (8).
- **Levels** (`FK8_LEVEL_SETTINGS`): Easy a three-man wall, a big hoop (650 mm), a slow keeper who doesn't read you, a
  wide strike window; Normal four, 550 mm, the keeper reads your side; Hard five with a late jumper, 480 mm, rain
  (60 % curl); Expert adds wind, a defender closing the runner down and a keeper who feints, 420 mm, the tightest window.
- **Parts (200):** Goals 100 (full at 8), Top bins 40 (through the hoop), Under the wall 20, Pass and strike 25 (goals
  off the short pass), Five in a row 15 (`FREEKICK_V8_STD_SPEC`); each a count the server's replay makes.
  `arcade-standard-check` proves the sum and the parts; `freekick-v8-check` proves no input scores 0, the deal (every
  dealt seed at every level reaches 200 through the server replay: every 10th seed quick, all with `CHECKS_FULL`), the
  pin, the bounds rule and the runner.
- **Design-page fix:** the short pass's runner never covers the wall: proved on every short-pass kick of every dealt
  seed at every level, every tick from the pass to the window's end, their drawn boxes never overlap.
- **The view** (`freekickV8.view.ts`, `freekickV8.renderer.ts`; display only): a projected 2D pitch on the shared
  camera maths (`src/lib/three/projection.ts`), the camera fitted to the 390 × 682 world (goal 94 % of the width, bar
  near 0.24, ball near 0.86, rising up to 5 m on short kicks). Arcade 3D views stay off by default, so 2D is what phones
  show. Bounds: the wall's drawn ends within 2 px of the sim's half-width (worst 1.32 px), its top within 2 px, the
  hoop's hole exactly the sim's radius.
- **Controls:** a two-way switch (Direct shot | Short pass, 44 px) and one hint line; Tab toggles on a keyboard. Win
  edge gold, loss edge red, "Round over" after the last kick.
- **Intro demo:** the stored demo is rev 6's, so it no longer plays (`sportsDemoPlays`); a rev-8 demo is for Joe to
  record.

## freekickRev 6: Normal eased, Hard and Expert a real step (16 Nov 2026)

**Rooms deal freekickRev 6** (`FREEKICK_REV_6`; rev 5 below replays and scores exactly as before, on its own table,
hoop, skill line and deal). Joe (16 Nov 2026): a clear step up from Easy to Expert, Normal comfortable for a strong
player, Expert proven humanly possible to score well on, measured on the shared tool's elite bot under human limits
(about 0.25 s to react, 0.15 s to move; `HUMAN_LIMITS` in `scripts/arcade-skill-bands/human.ts`, `bun
scripts/level-tune.ts freekick --human-limits`).

- **Easy and Normal scoring ease** (`FK_V6_EASE`): the corner hoop counted (and drawn: the renderer reads the same
  `fkHoopRFor`) 1.35× its rev-5 size, shrinking by the same share kick by kick, and the keeper's open side counting as
  a skill shot from 0.6 m off the middle (rev 5: 1.2 m). Easy has it too, so Easy never scores below Normal. Normal
  keeps Easy's keeper (reaction 14 ticks, speed 85 %).
- **Hard and Expert harder** (`FK_LEVEL_SETTINGS_V6`, read through `fkLevelSettings(rev, level)`): the keeper quicker
  (Hard reaction 6 ticks, speed 130 %; Expert 5 / 140 %; rev 5: 8 / 112 %, 7 / 120 %) and more wind (Hard 6, Expert 7;
  rev 5: 4, 5); and Goals full at better-placed goals (`FK_V6_CORE_FULL`: Hard 1,200 units, Expert 1,250; Easy and Normal
  800, as rev 5; ten perfectly placed goals are 1,300).
- **Parts** (`FREEKICK_V6_STD_SPEC`): rev 5's exactly, Goals 120 + Targets 40 + Skill shots 30 + Five in a row 10.
- **Deal**: its own proved deal, `freekickDealV6.server.ts` (60 a level, every seed the oracle's 200 through the server
  replay; `bun scripts/freekick-layered-deal.ts --rev=6 [--check]`, ~2 min; dropped easy 0, normal 2, hard 24, expert 52).
- **The bot** (measurement only): the oracle and the bots plan on the stamp they play (the rev-6 hoop and skill line), and
  near-perfect and elite players aim with a margin (`fkRobustFullV5`: of every full shot, the one that still scores under
  small mistakes, 25 cm across, 20 cm up or down, 12 of curl), as a strong player does, instead of the first found, which
  often hangs on the post. Top Bins' bot reacts to nothing in flight (the power bar is anticipated), so its numbers are the
  same with and without the human limits.

**Measured, every bot under human limits** (`bun scripts/freekick-layered-bands.ts --seeds=30 --human-limits`, medians,
average in brackets):

| | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| Easy | 77 (81) | 131 (125) | 159 (156) | 168 (167) | 184 (183) | 190 (191) | 200 |
| Normal | 67 (69) | 108 (102) | 146 (139) | 161 (152) | 190 (189) | 197 (192) | 200 |
| Hard | 1 (13) | 31 (33) | 48 (51) | 93 (83) | 157 (144) | 168 (162) | 200 |
| Expert | 1 (8) | 15 (20) | 30 (34) | 56 (52) | 112 (113) | 128 (137) | 200 |

**The Expert proof** (`bun scripts/home-run-top-bins-expert-proof.ts --game=freekick`): the first ten Expert seeds, each
run scored through the server replay. A practice round at Expert deals one of these 60 seeds at random
(`FREEKICK_DEAL_V6.expert`); a room at Expert deals `room seed % 60`.

| Seed | Near-perfect | Elite | The elite run |
|---|---|---|---|
| 1889868361 | 138 | 128 | 7 of 10 goals, 2 targets, best 4 in a row |
| 2140485722 | 138 | 112 | 6 of 10 goals, 2 targets, best 2 in a row |
| 1200536643 | 118 | 159 | 9 of 10 goals, 1 targets, best 8 in a row |
| 1184107813 | 61 | 128 | 7 of 10 goals, 1 targets, best 6 in a row |
| 2076974042 | 148 | 169 | 9 of 10 goals, 2 targets, best 9 in a row |
| 448486709 | 73 | 77 | 5 of 10 goals, 0 targets, best 2 in a row |
| 584028232 | 91 | 186 | 9 of 10 goals, 4 targets, best 8 in a row |
| 1476251205 | 97 | 153 | 8 of 10 goals, 2 targets, best 7 in a row |
| 517770055 | 81 | 189 | 9 of 10 goals, 4 targets, best 7 in a row |
| 459326194 | 169 | 153 | 8 of 10 goals, 2 targets, best 6 in a row |
| Average | 111 | 145 | |

Checks: freekick-layered-check (the rev-6 section: rev 5 untouched, the ease, the Goals line, the deal's oracle, the level
steps), arcade-standard-check (the dealt stamp's entry), self-replay `freekick/v6`, `freekick/v6-expert`.

## freekickRev 5: the layered kick (15 Nov 2026)

Rooms dealt freekickRev 5 from 15 to 16 Nov 2026 (`FREEKICK_REV_5`; only in this branch, never live; the sections below
describe rev 1–4, which replay and score exactly as before). Rev 4's drawn shot and power bar (90 s, ten kicks) with four new layers, each read before the kick:

- **Wind**: each kick its own (`k.wind`, the level's strength either way), shown by the flag under the distance chip.
  The drawn target is solved in still air (`fkCalm`), so the player aims off or bends against it.
- **Strike type** from the stroke's shape (`src/lib/arcade/freekickStroke.ts`; the SHOT's `d`): a bent stroke curls
  (rev 4's curl), a straight one drives (30 % of the curl, 18 % faster, leaving the foot low on a flat line that drops at
  40 % of gravity), a flick at the end dips (no curl, an extra 65 % of gravity past the wall's line and a small wobble;
  the keeper reads it 6 ticks later). On a computer S steps through them.
- **The keeper's lean**: he starts 0.3 m toward one side (seeded), 20 % quicker that way and 20 % slower the other.
- **The jumping wall**: on a fixed count of kicks (Easy 3, Normal 4, Hard 5, Expert 6) the wall leaps 0.8 m, peaking
  22 ticks after the strike as a driven ball arrives; a ball under its feet goes under. Other kicks' walls stand.

**Score** (`FREEKICK_V5_STD_SPEC`): Goals 120 (100 a goal plus up to 30 for placement, full at 800), Targets 40 (10
each), Skill shots 30 (3 for each goal under a jumping wall, dipped over it, curled round it, or into the keeper's open
side, beyond 1.2 m from the centre), Five in a row 10. The oracle (`oracleRunV5`) scores 200 on every seed of the proved
deal (`freekickDealV5.server.ts`, 60 a level, `bun scripts/freekick-layered-deal.ts [--check]`, ~1 min).

**Levels** (`FK_LEVEL_SETTINGS`; Normal is the rated level):

| | Easy | Normal | Hard | Expert |
|---|---|---|---|---|
| Gold zone | 680–820 | 720–800 | 735–790 | 745–780 |
| Keeper reaction / speed | 14 ticks / 85 % | 14 / 85 % | 8 / 112 % | 7 / 120 % |
| Wall | 3 | 3–5 | 4–5 | 5 |
| Wind (at most) | 1 | 2 | 4 | 5 |
| Hoop shrinks to | 85 % | 80 % | 60 % | 50 % |
| Jumping walls | 3 | 4 | 5 | 6 |

Normal's hoop ends at 80 % (the review proposed 70 %): at 70 % near-perfect players lost most of the gap to their target
on the bar, so it was eased one step; a decision for Joe.

Normal's keeper is Easy's (16 Nov 2026, Joe: ease Normal one step so near-perfect averages about 198): reaction 10 → 14
ticks, speed 100 → 85 %. The near-perfect average rose 171 → 177; a wider gold zone gave 174, the full-size hoop 175, the keeper and the
full-size hoop together 179. What holds near-perfect play below 198 is aim, not the keeper or the bar: of the 23 points it still
drops, 13 are targets (the corner hoop) and 8 skill shots. Reaching about 198 needs a scoring change to those parts (for
example targets counted on a larger hoop on Normal), which is Joe's call.

**Measured** (`bun scripts/freekick-layered-bands.ts --seeds=30`, 16 Nov 2026 with Normal's eased keeper, medians, average in brackets):

| | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
|---|---|---|---|---|---|---|---|
| Easy | 77 (72) | 129 (120) | 152 (151) | 174 (167) | 174 (172) | 184 (183) | 200 |
| Normal | 67 (72) | 108 (101) | 142 (134) | 158 (150) | 181 (177) | 184 (183) | 200 |
| Hard | 22 (25) | 42 (38) | 99 (91) | 132 (129) | 171 (165) | 184 (173) | 200 |
| Expert | 1 (11) | 43 (45) | 64 (63) | 97 (95) | 151 (143) | 161 (161) | 200 |

Checks: freekick-layered-check (the deal, the levels, wind, strikes, the wall, the lean, the stroke's shape, the bands),
arcade-standard-check's entry, freekick-check (rev 1–4 unchanged).

Shown as **Top Bins** since 31 Oct 2026 (was Free Kick; the id `freekick` is unchanged). Rooms deal **freekickRev 4**
(the drawn shot: one stroke from the ball for the target and the curl, then the power bar; the last section,
"freekickRev 4"). The section before it describes freekickRev 3, the one before that freekickRev 2; everything from
here to those sections describes freekickRev 1. Every rev-1, rev-2 and rev-3 round still replays and scores exactly as
before.

A new arcade game (`freekick`, Sports), born on the arcade scoring standard (`src/lib/arcade/arcadeStandard.ts`).
Rooms deal **`freekickRev 1`** (`FREEKICK_REV_STD`, `freekickGame`) on a proved seed from `FREEKICK_DEAL`
(`src/lib/duel/freekickDeal.server.ts`, `freekickDealSeed(roomSeed)`).

Joe's brief: 75 s, 10 kicks. Camera behind the ball; a packed two-tier stadium under roof floodlights; a wall of 3–5;
a keeper; wind; draw the shot through the ball (direction aims, bend curls, speed is power); four targets (top
corners or the bar); core 130, targets 40, curled round the wall 20, five in a row 10.

## The run

- **Ten kicks, dealt at init from the seed** (`fkSeedPlan`): each kick's spot (17.5–25 m out, up to 0.45 × the
  distance across), the wall (3–5 players, 3–4 off-centre, shoulder to shoulder 0.55 m apart, 9.15 m from the ball,
  perpendicular to the line from the ball to the goal's centre, covering the near post plus 0.15–0.5 m outside it),
  the keeper's start (0.3–1.2 m to the far side), the wind (−5…5 across the pitch, the HUD chip), and the four
  targets (four different kicks: two in three a top corner, always the corner behind the wall's end; one in three
  the crossbar).
- **Timing**: a 0.5 s whistle, then the kick can be taken until its deadline (kick k by tick 450k + 270); a flight
  runs up to 110 ticks and the result settles for 70 ticks (~1.2 s) before the next kick. A kick not taken by its
  deadline is a miss and the next kick comes, so all ten always fit in 75 s; a prompt player finishes in ~45 s
  (the run ends after the tenth kick settles).
- **Input**: one event per kick on release (kind 1): `a` aim (−500…500 mrad of launch yaw off the line to the goal's
  centre), `b` curl (−100…100), `c` power (0…1000: launch speed 14–32 m/s and loft 12–22° rise together, so power
  sets how high the ball arrives). The phone (`freekickStrokeKick` in `src/puzzles/freekick.tsx`) measures the stroke:
  it must pass within ~30 px of the ball and go up the screen; `a` is where the stroke's first half points at the
  goal line's height (so a bowed stroke sends the ball out first), `b` the stroke's bow (its widest signed gap from
  the chord ÷ the chord, full at 0.25; the ball bends the way the finger did), `c` the stroke's speed (0.35–3.0 world
  px a ms, measured with `performance.now`). Only the integers are recorded and replayed. No aim line before the
  shot; a short trail after it.
- **Ball flight** (`fkFlightStep`, integer 1/65536 m units): gravity, drag (1/230 a tick), Magnus curl (b × the
  velocity turned a quarter ÷ 16000), wind (6 units a tick² a point), the wall (a box per player, crossing its line;
  jumping 0.18 m on a fixed schedule 6–30 ticks after the kick), the keeper, the posts and crossbar (0.12 m
  cylinders, six sub-steps near the goal, restitution 0.55), the ground (bounce, friction) and the net.
- **The keeper** reacts from the sim's state only: still until 10 ticks after the ball passes the wall's line, then
  moves toward the straight-line prediction of where the ball crosses his line (ignoring curl, wind and gravity),
  at most 5.1 m/s, accelerating 0.48 m/s a tick, within ±3.3 m. He saves anything crossing his line (0.4 m off the
  goal line) inside a reach ellipse 1.06 m across and 1.46 m up from his body centre (1.0 m high). The same flight
  always meets the same dive.

## The parts (200 in all)

| Part | Max | How it pays |
| --- | --- | --- |
| Goals (core) | 130 | per goal 100 units + 0–30 for placement; `stdLine(130, units, 1300)`. Placement: `30 × d ÷ 150` (held to 30), `d` = the distance in cm between where the ball passed the keeper's line and his body centre at that moment, **full at 150 cm** |
| Targets | 40 | 10 for each of the 4 targets: a corner target counts when the goal goes in through its hoop (0.55 m, centred 0.55 m in from the post and bar); the bar target only when the ball goes in off the bar (so a target never costs a goal) |
| Round the wall | 20 | 2 for each goal that bends round the wall (below) |
| Five in a row | 10 | 10 for five consecutive goals at any point |

**Round the wall, precisely** (`fkJudge`): as the ball crosses the wall's line its centre is beside one end of the
wall (outside the span by at least the ball's radius, at any height), and the curl's own displacement across the line
of the kick, integrated from the Magnus acceleration alone (wind excluded) up to where the ball crosses the goal, is at
least `FREEKICK_CURL_MIN` = 0.75 m back toward the wall's side: beside the left end it must have curled right, beside
the right end left. Over the top of the wall does not count.

No speed part. Score = `stdScore(parts, acted > 0)`: 0 with no input, else the sum held to 1…200 (a kick that did
nothing scores 1).

## The deal

`scripts/freekick-oracle.ts` (`oracleRun(seed)`) solves each kick independently: for a set of goal-plane points (the
hoop, the bar's underside, or the corners) and curls, a 2-D Newton search on (aim, power) finds the shot that crosses
there with no wall or keeper, and the real flight judges it; the first shot that scores everything the kick offers
is kept. `scripts/freekick-deal.ts` keeps the first 300 seeds of the roomSeed hash sequence whose oracle run replays
through `replayFreekickRun` to exactly 200: **12 dropped** of 312 (each a kick where the search found no in-off-the-bar
or through-the-hoop goal that was also curled round the wall and placed in full). freekick-check re-proves 24 spread
through the deal (all 300 with `CHECKS_FULL=1`, ~35 s, plus the file's rebuild).

## The placement target

Measured with `bun scripts/freekick-bands.ts --seeds=60` (the bots in
`scripts/arcade-skill-bands/bots/freekick.ts`): the near-perfect level's goals pass the keeper at a median 244 cm
(p25 199 cm); weak players' goals 186 cm (p25 148 cm). Joe's rule is that near-perfect play mostly earns the
placement: at 150 cm almost every near-perfect goal earns the full 3. A higher figure (180 cm) was tried: it made 37 %
of seeds unprovable (the oracle's in-off-the-bar goals pass the keeper closer), so 150 cm was kept. Distances: the
ball's centre where it crosses the keeper's line to his body centre (the reach ellipse means any goal is at least
~1.06 m away).

## Weak → flawless medians (60 dealt seeds, `bun scripts/freekick-bands.ts --seeds=60`)

| Level | Score median (p10–p90) | Goals | Core | Targets | Round the wall | Five in a row | Goal distance cm (p25 / median) | Zeros |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 23 (1–49) | 1 | 13 | 0 | 0 | 0 | 148 / 186 | 0 |
| Average | 36 (13–62) | 2 | 26 | 0 | 2 | 0 | 164 / 204 | 0 |
| Good | 66 (30–103) | 4 | 52 | 10 | 4 | 0 | 172 / 208 | 0 |
| Great | 102 (69–144) | 6 | 78 | 20 | 8 | 0 | 185 / 232 | 0 |
| Near-perfect | 148 (117–182) | 8 | 104 | 30 | 14 | 10 | 199 / 244 | 0 |
| Elite | 165 (135–199) | 9 | 117 | 30 | 16 | 10 | 203 / 250 | 0 |
| Flawless | 200 (200–200) | 10 | 130 | 40 | 20 | 10 | 205 / 246 | 0 |
| Random strokes | 1 (1–12) | 0 | 0 | 0 | 0 | 0 | 148 / 154 | 0 |

The bots know two shots per kick from the oracle's search (the full shot and the safest goal), go for the full shot
more often as they get better (5 % weak → 97 % elite) and add the level's errors in the stroke's terms: aim (3 mrad a
px of pointing error), power (the level's power error × 1000), curl, a wind misread and slips. Weak and average are
low: power (stroke speed) sets the arrival height, and an average player's 7 % speed error is about ±0.7 m at the goal.

## Assumptions and decisions

- **Placement measured at the keeper's line**, not the goal line: a ball in off the bar slows and the keeper keeps
  moving, so measuring at the goal line punished the bar targets. "The keeper at that moment" is the moment the ball
  beats him.
- **Corner targets sit behind the wall's end** (the classic free kick): a far-side corner (the keeper's side) curled
  round the wall was often impossible, which would have dropped seeds.
- Five in a row is all or nothing (10 at five consecutive goals).
- The wall jumps on a fixed schedule; the keeper reaction, speed and reach are fixed constants; nothing depends on the
  player's earlier kicks.
- The run ends after the tenth kick settles (often well before 75 s).
- **Desktop keys: skipped.** The shot is a drawn stroke whose speed is power, and there is no aim line to steer by;
  a key scheme would need an aim preview the brief rules out. Mouse strokes work on desktop.
- Sounds (`src/lib/fx/freekickSounds.ts`): `freekick.kick`, `freekick.post` (posts and bar), `freekick.save` (the
  keeper; the wall's block reuses it quieter), `freekick.goal`, `freekick.target`, `freekick.net`, falling back to
  `arc_fair_thud`, `arc_clank`, `arc_wood_knock`, `arc_fair_sting`, `arc_fair_bell`, `arc_bounce`.
- **The intro demo needs recording** on freekickRev 1.

## Art that would benefit from proper artwork

All art is drawn in code (`src/lib/arcade/freekick.renderer.ts`): the stadium panorama (roof, floodlight banks,
two-tier crowd as coloured dots, tier fascia), the LED boards, the pitch's mowing stripes and markings, the goal and
net, the referee's foam, the wall players and the keeper as shaded flat silhouettes with a rim light, the ball.
Candidates for real artwork:

- the **players**: the wall (front-facing kit, arms, faces) and especially the **keeper's dive** (a proper sprite
  sequence for set, shuffle, dive left/right, high and low; today one body rotated by his speed);
- the **crowd**: a painted crowd texture (with a few frames of movement on a goal) instead of dots;
- the **stadium roof and floodlight haze**, and the **LED boards** (real ad art, animated on a goal);
- the **ball** (a textured ball with a proper spin read) and the **net ripple** when a goal goes in (today the net is
  static; the ball simply stops at the back);
- a **kicker** (no player is shown taking the kick; the stroke itself is the strike).

## freekickRev 2 (Top Bins, 31 Oct 2026)

Joe's tuning notes. Rooms deal **`freekickRev 2`** (`FREEKICK_REV_DEALT`, `freekickGameV2`) on a proved seed from
`FREEKICK_DEAL_V2` (`src/lib/duel/freekickDealV2.server.ts`, `freekickDealSeedV2(roomSeed)`, built by
`bun scripts/freekick-deal.ts --rev=2`). Rev 1 (`freekickGame`, `FREEKICK_DEAL`) is untouched: stamped-1 and unstamped
rounds replay to the same score, state and checkpoints (freekick-check section 6: 48 runs recorded before the change,
`scripts/fixtures/freekick-rev1-legacy.json` from `scripts/freekick-legacy-record.ts`).

### What changed (gameplay, rev 2 only)

- **No wind.** Every rev-2 kick has wind 0 (the flight's wind term is then nothing); the wind chip is gone and the
  top centre chip names the spot's distance ("26 YDS").
- **Each kick's spot is seeded** (`makeKickV2`): 18–32 yards from the goal's centre (`FK_V2_DIST_MIN…MAX`) at up to
  35° either side of the centre line (`FK_V2_ANGLE_MAX` 611 mrad), placed with the sim's integer sine and cosine.
- **The wall matches the spot**: 4–5 players for a central kick (within 12°) inside 25 yards, 3 from a wide angle
  (25° or more) or beyond 30 yards, otherwise 3–4; it covers the near post as on rev 1 (0.15–0.5 m outside it).
- **The keeper matches the spot**: he starts on the bisector of the angle the posts make at the ball (where it meets
  the goal line, by the angle-bisector theorem), stepped 0.3–1.0 m toward the far post, held to ±3 m.
- The flight, the wall's jump, the keeper's reaction and dive (`fkFlightStep`), the targets and the scoring are rev 1's.
  The keeper is deterministic for the same flight (freekick-check section 8: two copies of one launch step
  identically, he stands still until his reaction tick, a kick taken on any tick flies and is saved the same).

### The parts (unchanged, 200 in all)

| Part | Max | How it pays |
| --- | --- | --- |
| Goals (core) | 130 | 10 a goal + up to 3 for placement (full at 150 cm from the keeper), a straight line on 1,300 units |
| Targets | 40 | 10 for each of the 4 targets |
| Round the wall | 20 | 2 for each goal curled round the wall's end |
| Five in a row | 10 | 10 for five goals in a row |

`FREEKICK_V2_STD_SPEC` is rev 1's spec on stamp 2. Removing the wind leaves every part meaningful (the wind was a
difficulty, not a scored feature). No speed part, so there is no "full by" time; the one measured target is the
placement's 150 cm, kept (the near-perfect level's goals pass the keeper at p25 179 cm, median 219 cm).

### The deal

The oracle (`oracleShots(seed, 2)`) searches the same goal-plane points as rev 1 plus, for rev-2 kicks only, the
tightest corners on both sides (0.2–0.27 m in from the post, 0.18–0.35 m off the ground or 2.05–2.3 m up), which
long and wide spots need for full placement (rev-1 kicks carry no `yards`, so rev 1's search, and its deal file, are
byte for byte as before: `bun scripts/freekick-deal.ts --check`). **51 of 351 seeds were dropped**: a kick the search
could not take to everything (mostly a corner target from close in at 20–35°, curled round the wall into the near
top corner, and a few bar targets from long and wide). The kept 300 still reach both ends of the range.
freekick-check re-proves 24 (all 300 with `CHECKS_FULL=1`, plus the file's rebuild); arcade-standard-check's entry
replays the same on stamp 2.

### Weak → flawless medians (freekickRev 2, `bun scripts/freekick-bands.ts --seeds=60 [--from=10000]`)

Dealt seeds n = 0–59 (tuning):

| Level | Score median (p10–p90) | Goals | Core | Targets | Round the wall | Five in a row | Goal distance cm (p25 / median) | Zeros |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 13 (1–35) | 1 | 13 | 0 | 0 | 0 | 154 / 213 | 0 |
| Average | 27 (12–63) | 2 | 26 | 0 | 0 | 0 | 157 / 200 | 0 |
| Good | 53 (28–91) | 3 | 39 | 10 | 4 | 0 | 168 / 210 | 0 |
| Great | 79 (50–111) | 5 | 64 | 10 | 6 | 0 | 167 / 218 | 0 |
| Near-perfect | 128 (95–166) | 7 | 90 | 20 | 12 | 0 | 179 / 219 | 0 |
| Elite | 157 (120–197) | 8 | 103 | 30 | 16 | 10 | 178 / 221 | 0 |
| Flawless | 200 (200–200) | 10 | 130 | 40 | 20 | 10 | 172 / 219 | 0 |
| Random strokes | 1 (1–13) | 0 | 0 | 0 | 0 | 0 | 139 / 165 | 0 |

Fresh seeds n = 10000–10059:

| Level | Score median (p10–p90) | Goals | Core | Targets | Round the wall | Five in a row | Goal distance cm (p25 / median) | Zeros |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Weak | 13 (1–38) | 1 | 13 | 0 | 0 | 0 | 164 / 217 | 0 |
| Average | 26 (1–51) | 2 | 25 | 0 | 0 | 0 | 155 / 206 | 0 |
| Good | 53 (28–76) | 3 | 39 | 10 | 4 | 0 | 166 / 206 | 0 |
| Great | 80 (36–118) | 5 | 64 | 10 | 6 | 0 | 167 / 220 | 0 |
| Near-perfect | 130 (94–167) | 7 | 90 | 20 | 12 | 0 | 174 / 221 | 0 |
| Elite | 148 (100–190) | 8 | 103 | 30 | 14 | 10 | 174 / 217 | 0 |
| Flawless | 200 (200–200) | 10 | 130 | 40 | 20 | 10 | 163 / 226 | 0 |
| Random strokes | 1 (1–1) | 0 | 0 | 0 | 0 | 0 | 165 / 166 | 0 |

Rev 2 is harder than rev 1 at every level below flawless (near-perfect 148 → 128 on rev 1's table): the spots reach
32 yards and 35°, where power (the arrival height) and placement are harder, and the keeper has longer to move. The
bots are rev 1's, without the wind misread on rev 2.

### The look (display only; most of it on every revision)

- The referee's foam line under the wall is gone (the foam arc by the ball stays).
- The keeper stands with his hands down while the kick is set, raises them as it is struck (within 12 ticks; the
  ball always takes longer to reach him), then dives from his sim speed, leaning further and stretching his leading
  arm.
- On a goal the crowd jumps (340 seeded fans springing up, arms waving), scarves held overhead and red-and-white flags
  wave, and camera flashes pop round the stands, for the 70-tick settle (`paintFans`; the goal and the pitch stay in
  front).
- **Filling the screen**: the play screen's scenery (`freekickScene`, repainted per kick through `freekickSceneKey`)
  paints the kick's own static layer (the stadium panorama at its yaw, the boards, the pitch, the net) on out to the
  arena box, so the stands and the grass run across the world's edges with no seam: no side bars at 375×667, no
  strip at the bottom at 414×896 (the grass settles a little darker below the world, from nothing at its edge). The
  pitch layer's bottom vignette was dropped so the world's bottom edge meets the scenery cleanly.
- Screenshots: `screenshots/sports-tuning-oct-2026/freekick-*.png` (414×896 and 375×667, mid-run and reveal, from the
  practice screen; `freekick-goal-crowd-render.png` is an offline render of a goal with the crowd up, the world
  plus its scenery at 470 world px wide).

### Assumptions and decisions for Joe (rev 2)

- **Distance is measured from the goal's centre**, the angle from the centre line through the goal.
- **Wall sizes by spot** (central inside 25 yards 4–5, wide or beyond 30 yards 3, else 3–4) are my reading of "set up to
  match each spot".
- **The keeper's dive is rev 1's sim** (a reaction 10 ticks after the ball passes the wall, then a lateral dive at up to
  5.1 m/s); "hands down, then raises" is display only, so the keeper's saves are unchanged for the same flight.
- **Dropped seeds bias the deal slightly** away from close, wide corner targets (see the deal).
- The scenery is repainted on each kick (its camera moves), not every frame.
- **The intro demo needs recording** on freekickRev 2.

## freekickRev 3 (Top Bins, the prepared shot, 1 Nov 2026)

Joe's note: he scored 20–50 on Top Bins; the shot should be about preparing it before taking it. Rooms deal
**`freekickRev 3`** (`FREEKICK_REV_3`, `FREEKICK_REV_DEALT`, `freekickGameV3`) on a proved seed from `FREEKICK_DEAL_V3`
(`src/lib/duel/freekickDealV3.server.ts`, `freekickDealSeedV3(roomSeed)`, built by `bun scripts/freekick-deal.ts
--rev=3`). Rev 1 and rev 2 are untouched: their states, checksums, inputs and 75 s runs are exactly as before
(freekick-check section 10 replays 80 rev-2 runs recorded on main before the change,
`scripts/fixtures/freekick-rev2-legacy.json` from `bun scripts/freekick-legacy-record.ts --rev=2`: the oracle, two
random-stroke runs and the skill-band bot at good and great on 16 deal seeds; section 6 still replays the 48 rev-1 runs).

### The shot, in three steps

1. **Aim: tap the goal.** A white target marker appears on the goal plane where the tap lands (the ray through the
   tapped pixel meets the goal plane, `freekickAimAt`; a tap more than 45 cm outside the frame is ignored). The marker is
   where a clean strike goes.
2. **Curl: drag sideways.** The further, the more bend (0.9 curl units a world px, ±100; the ball bends the way the
   finger went). Dots preview the first stretch of the shot's own flight from the ball to 2.5 m past the wall's line
   (the real solved flight, no wall or keeper), following the finger while it drags.
3. **Power: hold the bar, release in the gold.** Pressing the bar under the ball starts the meter; its needle sweeps
   0 → 1000 → 0 every 96 ticks (1.6 s), a triangle of the ticks since the press alone (`fkV3Meter`), so the replay
   recomputes it from the STRIKE's tick. The gold sweet zone is 720–800 (35–38 ticks after the press, ~0.6 s; four
   ticks, ~67 ms). Released in the zone, the ball flies exactly to the marker with that curl. Past it by e units:
   **too much** adds e × 20 to the launch's rise (`FK_V3_OVER_VY`; about 0.3 m higher at the goal a tick late), so it
   flies over the bar; **too little** scales the whole launch by (1000 − 4e)‰ (`FK_V3_UNDER_PERMILLE`), so the ball comes
   in lower and slower and the keeper has longer. The bar shows CLEAN STRIKE / TOO MUCH / TOO LITTLE with the needle
   frozen where it was released.

Aim and curl can be redone freely until the bar is pressed; after the press they (and a second press) are ignored.
A press before any aim, a release before a press, and anything outside the aim phase do nothing. A kick not struck by
its deadline is a miss, as before.

**The solver** (`fkV3Solve`, in the sim, integer and cached): the launch (rev 1's aim `a` and power `c` mapping, so the
flight physics, the wall, the keeper, the woodwork and the judging are rev 2's) that crosses the goal plane at the
target with the chosen curl, found by alternating integer bisections on a ghost flight (`fkGhostCross`: no wall, no
keeper, no woodwork, no ground, so the height at the goal plane is monotonic in power): power for the height, aim for
the side, up to eight rounds, stopping within 2 cm. ~0.4 ms a solve. A target the curl cannot reach (a huge bend from a
wide spot) gives the nearest shot the search finds; freekick-check proves the oracle's targets are met within 3 cm.
`fkFlightStep` gained a `ground` flag (default on; only the ghost turns it off), so every earlier flight is unchanged.

**Timing**: a 90 s run (`FREEKICK_V3_RUN_TICKS` 5,400; `FREEKICK_TIME_MS` 93 s with the usual 3 s of slack) of ten
540-tick slots: kick k must be struck by tick 540k + 360 (`fkDeadlineFor`), so the first kick has 5.5 s to set and the
deadlines are absolute (a quick kick banks time for the next). Rev 1 and rev 2 runs still end at 75 s.

### Input encoding (rev 3 only)

`FREEKICK_INPUT_RANGES_V3`; earlier revisions have no range for these kinds, so they are never recorded or replayed
there (and rev 3 has no range for kind 1, the old stroke):

| Kind | Name | Fields |
| --- | --- | --- |
| 2 | AIM | `a` target x on the goal plane, cm (−372…372, the posts' centres), `b` height, cm (11…250, up to the bar's centre) |
| 3 | CURL | `b` curl, −100…100 (+ bends right) |
| 4 | POWER | starts the meter on its tick |
| 5 | STRIKE | takes the kick with the meter at `fkV3Meter(tick − POWER's tick)` |

The state carries the prepared shot on rev 3 only (`aimX`, `aimY`, `aimed`, `curl`, `meterAt`, `strikeM`; reset for
each kick) and rev 3's checkpoint checksum adds them (earlier revisions' checksums unchanged).

**Controls**: phone, a tap (under 12 px of movement) on the goal aims, a drag anywhere above the bar curls, a press on
the bar (world y ≥ 626) powers and its release strikes. Mouse: the same as clicks and drags. Keys (computer layout,
`DESKTOP_KEYS`, docs/desktop-support.md): ← → ↑ ↓ move the aim 20 cm (Shift 5 cm; the first press aims at the goal's
centre, 1.2 m up), A / D bend the curl 10 left / right, Space held starts the meter and its release strikes.

### The parts (unchanged, 200 in all)

| Part | Max | How it pays |
| --- | --- | --- |
| Goals (core) | 130 | 10 a goal + up to 3 for placement (full at 150 cm from the keeper), a straight line **full at 1,100 units** (rev 2: 1,300) |
| Targets | 40 | 10 for each of the 4 targets |
| Round the wall | 20 | 2 for each goal curled round the wall's end |
| Five in a row | 10 | 10 for five goals in a row |

`FREEKICK_V3_STD_SPEC` is rev 2's parts (same keys and labels) on stamp 3 with the core's `how` naming its full figure;
`FREEKICK_V3_CORE_FULL` = 1,100: nine placed goals (or ten with some placement) fill the core, so the near-perfect and
elite levels' cores are full and the gap to 200 is the features (a missed target or curl, a broken streak). No speed
part. Score = `stdScore(parts, acted > 0)`.

### The deal

The oracle (`oracleShotsV3(seed)`, `fkPlanKickV3`) searches rev 2's goal-plane points (`aimPoints`) and curls as
prepared shots through the sim's own solver, struck clean (36 ticks after the press, meter 750), and keeps the first
that scores everything the kick offers. The deal keeps the first 300 seeds of the hash sequence whose oracle run
replays through `replayFreekickRun` to exactly 200 (every target, curl and the streak, and a full core: with the core
full at 1,100 one kick's placement may fall short): **70 of the first 370 dropped** (the prepared shot's aim is
quantised to whole cm and the solver's own launch, so a few kicks rev 2's float search could reach are not found).
freekick-check re-proves 24 (all 300 with `CHECKS_FULL=1`, plus the file's rebuild); arcade-standard-check's entry
replays the same on stamp 3.

### The skill bands (`bun scripts/freekick-bands.ts --seeds=60 [--from=10000]`)

The bots (`scripts/arcade-skill-bands/bots/freekick.ts`, `botV3`, rev 3 only; rev 1 and 2 measurements stand) know the
same two plans per kick as prepared shots (the full shot and the safest goal) and go for the full one as often as
before (5 % weak → 97 % elite). Each step gets its own error: the tap off by 0.6 × the level's pointing error at the
goal's on-screen scale (cm a px: 100 × camera distance ÷ 800; 0.6 because the marker shows where the tap landed and a
player re-taps a visible miss) plus a read of where to put it (`AIM_READ` sd: weak 30, average 22, good 14, great 9,
near 6, elite 3 cm; 0.6 of it in height); the curl off by the pointing error (0.9 units a px) plus a read of the bend
(`CURL_READ`: 24 / 17 / 12 / 8 / 4 / 3); the strike off the zone's centre by the level's timing error (65 → 9 ms sd);
slips botch one step (a mis-tap of 60–140 cm, an over-drag of 30–70, a release 3–7 ticks out). Think times before the
tap, the drag and the press are the level's.

Before (freekickRev 2 as dealt today) → after (freekickRev 3), medians (p10–p90), 60 dealt seeds:

| Level | Rev 2, n = 0–59 | **Rev 3, n = 0–59** | Rev 2, n = 10000–10059 | **Rev 3, n = 10000–10059** |
| --- | --- | --- | --- | --- |
| Weak | 13 (1–35) | **40 (15–83)** | 13 (1–38) | **45 (15–81)** |
| Average | 27 (12–63) | **69 (40–114)** | 26 (1–51) | **73 (40–116)** |
| Good | 53 (28–91) | **128 (81–168)** | 53 (28–76) | **119 (75–176)** |
| Great | 79 (50–111) | **164 (122–192)** | 80 (36–118) | **172 (125–194)** |
| Near-perfect | 128 (95–166) | **186 (154–200)** | 130 (94–167) | **186 (158–200)** |
| Elite | 157 (120–197) | **188 (168–200)** | 148 (100–190) | **188 (156–200)** |
| Flawless | 200 (200–200) | **200 (200–200)** | 200 (200–200) | **200 (200–200)** |
| Random | 1 (1–13) | **1 (1–16)** | 1 (1–1) | **1 (1–24)** |

Rev 3 parts at each level (n = 0–59): goals 2 / 4 / 6 / 8 / 9 / 9 / 10, core 30 / 61 / 92 / 122 / 130 / 130 / 130,
targets 0 / 10 / 20 / 20 / 30 / 30 / 40, round the wall 0 / 2 / 6 / 12 / 16 / 18 / 20, five in a row 0 / 0 / 0 / 10 /
10 / 10 / 10; goals pass the keeper at p25 / median 157–177 / 213–233 cm; no zeros at any level.

Tuning steps (n = 0–39 unless said): the first cut (core full at 1,300, the meter's penalties 12 / 6, the bots' full
pointing error and reads 45 → 5 cm) measured good 81, great 121, near-perfect 169, elite 175: the tap was most of the
loss (with the aim error off, good 150). With the re-tap model and smaller reads, the steeper over-power penalty (20)
and the softer under-power one (4): core full at 1,200 gave good 120, great 148, near and elite 184; at 1,100 (kept)
good 123, great 156, near-perfect 186, elite 188 on 60 seeds of the first deal; the deal rebuilt for the 1,100 core
(more seeds prove: a full core no longer needs every goal placed in full) gives the table above.

### Decisions and assumptions for Joe (rev 3)

- **The meter oscillates** (a triangle, 1.6 s a cycle) rather than filling once, so a late press is never stuck at
  full; the sweet zone is fixed (720–800) on every kick. The needle position is purely ticks since the press.
- **Over-power lifts, under-power weakens**, as specified; the strengths (0.3 m a tick late, ~8 % speed a tick early)
  were tuned so a near-miss still often scores and a big miss does not.
- **Run length 90 s** (from 75 s): three steps per kick need the time (5.5 s for the first kick, deadlines absolute).
  Rev 1 and 2 rounds still end at 75 s; the round clock (`FREEKICK_TIME_MS`) is now 93 s for every revision (a stored
  rev-2 round's time column reads on the longer clock, as Apex's did).
- **The aim marker is honest**: a clean strike goes exactly where the marker is, so skill is choosing the spot (away
  from the keeper, round the wall), the bend, and the timing. Wall, keeper and spots are rev 2's.
- The curl preview stops 2.5 m past the wall (a short preview, so it shows whether the bend clears the wall, not where
  the keeper will be beaten).
- **Five in a row and the other features unchanged**; only the core's full figure moved (1,300 → 1,100).
- **The intro demo needs recording** on freekickRev 3 (the intro shows its still, now captioned for the three steps).

### Screenshots

`screenshots/sports-prepare-nov-2026/freekick-414x896-*.png` (practice at 414×896, played through the canvas by
`bun scripts/shots/freekick-prepare-shots.ts --url=<origin> [--hold=640]`): 1 the aim marker after a tap, 2 the curl
preview mid-drag, 3 the power bar held (needle sweeping), 4 the strike's verdict in flight, 5 the reveal. The script's
scripted taps aim naively (no curl, no read of the keeper) and headless timing is loose, so its run scores little;
the shots are of the steps, not of good play.

## freekickRev 4 (Top Bins, the drawn shot, 3 Nov 2026)

Joe's sports batch: draw the shot instead of tapping a corner and dragging to curl, a Curl bonus, the gold corner
target shrinking through the round, the whistle once. Rooms deal **`freekickRev 4`** (`FREEKICK_REV_4`,
`FREEKICK_REV_DEALT`, `freekickGameV4`) on a proved seed from `FREEKICK_DEAL_V4` (`src/lib/duel/freekickDealV4.server.ts`,
`freekickDealSeedV4(roomSeed)`, built by `bun scripts/freekick-deal.ts --rev=4`). Revs 1–3 are untouched: states,
checksums, inputs and run lengths exactly as before (freekick-check section 14 replays 112 rev-3 runs recorded on main
6326101 before the change, `scripts/fixtures/freekick-rev3-legacy.json` from `bun scripts/freekick-legacy-record.ts
--rev=3`: the oracle, two random prepared-shot runs and the skill-band bot at weak, good, great and elite on 16 rev-3
deal seeds; sections 6 and 10 still replay the rev-1 and rev-2 runs). Spots, walls, the keeper, the flight, the solver
(`fkV3Solve`), the meter and its sweet zone, and the 90 s run of ten 540-tick slots are rev 3's.

### The shot, in two steps

1. **Draw the shot from the ball.** One stroke (finger or mouse) out from the ball: where it ends is the target on the
   goal plane (the ray through the end point, `freekickAimAt`; a stroke that ends short of the goal is carried on along
   the chord from the ball through its end until it meets the goal; anything off the frame is held on it), and how it
   bends is the curl: the stroke's widest signed gap from its own chord over the chord's length, a quarter of the chord
   (`FK_V4_BOW_FULL`) → ±100. A line bowed to the left (the ball goes out left and bends back) curls the ball right,
   as the real flight does. The phone sends one **SHOT** (`freekickDrawnShot` in `freekick.renderer.ts`). The line is
   drawn bright while the finger is down and stays on screen faintly (dashed) until the strike; the white target
   marker and the curl preview dots of rev 3 show where it goes. Redraw as often as you like until the bar is pressed.
2. **Hold the bar, release in the gold** (rev 3's meter exactly): in the zone the ball flies to the target with the
   drawn curl; too much rises over the bar, too little comes in low and slow, by how far off.

Removed on rev 4: the tap-a-corner aim and the drag-to-curl step (rev 4 has no range for AIM or CURL).

**Desktop** (`DESKTOP_KEYS`, docs/desktop-support.md): drag with the mouse to draw; ← → ↑ ↓ nudge the drawn shot's
target (20 cm, Shift 5 cm; with nothing drawn the first press aims at the goal's centre), A / D its curl (10 a press),
both sent as a new SHOT; Space held starts the meter, its release strikes.

**The shrinking target**: on rev 4 the gold corner hoop's radius falls evenly from 55 cm on the first kick to 70 % of
it (38.5 cm) on the last (`fkHoopRFor(rev, k)`: per mille 1000 − trunc(300 k / 9)), its centre staying tucked into the
corner (`FK_GOAL_HALF_W − r`, `FK_GOAL_H − r`). The judge (`fkJudge(kick, flight, hoopR)`) and the art use the same
radius; revs 1–3 keep the full hoop on every kick. The crossbar target is unchanged.

**The whistle** (`freekick.whistle`) plays once, before the first kick only (every revision; sound only).

### Input encoding (rev 4 only)

`FREEKICK_INPUT_RANGES_V4`; earlier revisions have no range for SHOT, and rev 4 none for AIM (2) or CURL (3):

| Kind | Name | Fields |
| --- | --- | --- |
| 6 | SHOT | `a` target x on the goal plane, cm (−372…372), `b` height, cm (11…250), `c` curl −100…100 (+ bends right) |
| 4 | POWER | starts the meter on its tick (needs a SHOT first) |
| 5 | STRIKE | takes the kick with the meter at `fkV3Meter(tick − POWER's tick)` |

A SHOT after POWER is ignored. The state adds `bent` (rev 4 only, in rev 4's checksum), and each kick's flags gain bit 4
for a goal from a bent shot.

### The parts (200)

| Part | Max | How it pays |
| --- | --- | --- |
| Goals (core) | 120 | the same units (100 a goal + up to 30 for placement, full at 150 cm from the keeper), a straight line **full at 750 units** (`FREEKICK_V4_CORE_FULL`) |
| Targets | 40 | 10 for each of the 4 targets (the corner hoops shrinking kick by kick) |
| Round the wall | 10 | 1 for each goal curled round the wall's end (rev 3: 2) |
| **Curl bonus** | 20 | 2 for each goal from a shot drawn with at least **70** of bend (`FK_V4_BENT`) |
| Five in a row | 10 | 10 for five goals in a row |

`FREEKICK_V4_STD_SPEC`; score = `stdScore(parts, acted > 0)` (no input 0, any played run at least 1). The features are
counted beside the core, never out of it, so earning one never costs core (arcade-standard-check's entry and
freekick-check section 17 prove it).

### The deal

The rev-4 oracle (`oracleShotsV4`, `fkPlanKickV4`) searches rev 3's goal-plane points (the corner search scaled to the
kick's shrunk hoop) with strong curls first (75, 80, 70, 85, 90, 100, 95) through the sim's own solver, struck clean, and
keeps the first shot that scores everything the kick offers, now including the Curl bonus. The deal keeps the first 300
seeds of the hash sequence whose oracle run replays through `replayFreekickRun(…, 4)` to exactly 200 with every part
full: **47 of the first 347 dropped**. freekick-check re-proves 24 (all 300 and the file's rebuild with `CHECKS_FULL=1`);
arcade-standard-check's entry replays the same on stamp 4.

### The skill bands (`bun scripts/freekick-bands.ts --rev=4 --seeds=60 --from=10000`)

The bots (`botV4` in `scripts/arcade-skill-bands/bots/freekick.ts`, rev 4 only; revs 1–3 measure as before) know the two
plans per kick as drawn shots (the full shot, now bent at least 70 through the shrunk hoop, and the safest goal) and go
for the full one 5 % (weak) → 97 % (elite) of the time. The stroke's end is off by 0.8 × the level's pointing error at
the goal's scale (`DRAW_END`: the drawn line and marker show where it ended, but it is a freehand stroke, not a tap) plus
rev 3's read of where to put it (`AIM_READ`); its bend off by the bulge's pointing error (`CURL_PER_PX` 1.2 units a px
over a ~330 px stroke) plus a read of the bend (`CURL_READ4`: 26 / 18 / 12 / 8 / 5 / 3); the strike as rev 3 (the
level's timing error); slips as rev 3.

Before (freekickRev 3 as dealt, its own bot) → after (freekickRev 4), medians (p10–p90), 60 fresh dealt seeds
(n = 10000–10059):

| Level | **Rev 3** | **Rev 4** | Rev 4 parts (goals · core · targets · wall · Curl bonus · five) |
| --- | --- | --- | --- |
| Weak | 45 (15–81) | **46 (20–99)** | 2 · 41 · 0 · 0 · 2 · 0 |
| Average | 73 (40–116) | **87 (44–125)** | 3 · 62 · 10 · 1 · 4 · 0 |
| Good | 119 (75–176) | **136 (102–164)** | 5 · 104 · 20 · 3 · 8 · 0 |
| Great | 172 (125–194) | **167 (143–182)** | 7 · 120 · 20 · 5 · 14 · 10 |
| Near-perfect | 186 (158–200) | **184 (162–196)** | 9 · 120 · 30 · 8 · 18 · 10 |
| Elite | 188 (156–200) | **187 (170–200)** | 9 · 120 · 30 · 9 · 18 · 10 |
| Flawless | 200 | **200** | 10 · 120 · 40 · 10 · 20 · 10 |
| Random strokes | 1 (1–24) | **1 (1–23)** | |

No zeros at any played level; every run replayed unflagged.

Fitting (the same bot runs re-scored): with the core full at 1,100 and a 60 bend threshold the medians were 40 / 66 /
121 / 160 / 185 / 190 / 200 (average far under 90); 900 gave 46 / 77 / 133 / 168; 800 51 / 86 / 140 / 168; 750 with
the threshold at 70 (the oracle and the bots aiming at 75+) gives the table above. Making the near-perfect bot's bend
and choice worse (reads 7, full shot 85 %) moved its median by under 1 point, so the near-perfect → elite gap is the
game's shape, not the fit: both levels lose mostly a late, small corner hoop.

### Decisions and assumptions for Joe (rev 4)

- **Near-perfect sits at 184, above the ~175 aimed for, and only 3 under elite (187).** Weak 46, average 87, good 136,
  great 167 and elite 187 are in or near their bands. The top two levels both miss mostly the last, smallest hoops and a
  bent goal or two; no core or feature line separates them without pushing elite out of 185–195.
- **The target marker and preview dots stay** after the stroke (rev 3's), so a player sees where the drawn shot goes
  and can redraw; the faint drawn line is shown with them. The bots model a freehand stroke as 0.8 of a tap's pointing
  error for that reason.
- **A stroke ending short of the goal** is carried on along the chord from the ball through its end (the direction sets
  the aim); one ending off the frame is held on it (a shot at the post), as rev 3's tap was.
- **Strong bend = |curl| ≥ 70** (of 100: a bow of 17.5 % of the stroke's length). Gentler curls still score goals, the
  wall and the targets; they do not earn the Curl bonus.
- **Round the wall halves** to 1 a goal (10 in all) to make room for the 20-point Curl bonus with the core at 120;
  the two often come together (a curl round the wall is usually a strong bend).
- **The whistle once** is applied on every revision (sound only, nothing scored).
- **The hoop shrinks in a straight line** by kick number (not by time), 55 cm → 38.5 cm, its centre kept in the corner.
- **The intro demo needs recording** on freekickRev 4 (the intro shows its still, now captioned for the drawn shot).

### Screenshots

`screenshots/sports-batch-nov-2026/freekick-<size>-<step>.png` at 414×896, 375×667 and 1440×900 (the computer layout),
from the practice screen (`bun scripts/shots/freekick-draw-shots.ts --url=<origin>`): 1 drawing the shot (the live
line), 2 the drawn line kept with the marker and the curl dots, 3 the power bar held, 4 the shrunken corner target on
the tenth kick, 5 the reveal.

## D6 levels (27 Nov 2026)

Measured with the ladder tool (`scripts/d6-ladder.ts`: the average player, and the realistic elite held to HUMAN_LIMITS,
on 96 room deals a level). The figures are a report, not a target: a person playtests the levels and Joe tunes them in
a later scoring session (Joe, 27 Nov 2026). What the checks prove is that every deal at every level can be completed.

- **Normal stamp:** none (Normal stays freekickRev 6; levels on freekickRev 7).
- **The lever:** players in the wall: 2 / 3–5 (Normal) / 5 / 7.
- **Average player, Easy / Normal / Hard / Expert:** 153.2 / 85.4 / 58.8 / 47.2.
- **The elite at 200:** 83 / 38 / 29 / 23 %.

Every older stamp, and every level round dealt before D6 (the era pin `d6PreLevels`), replays and scores exactly as
before. The level settings live in the sim and are mirrored in `src/lib/levels/gameLevels.ts`; D6's checks
(`d6-normal-stamps-check`, `d6-cards-levels-check`, `d6-sports-levels-check`, `d6-strategy-levels-check`) prove the
deals, the proofs and the mirror.
