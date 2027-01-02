# Cue Ball (`pool`, was Speed Pool; `poolRev` 10, `poolRev` 9, 8, 7, 6, 5, 4, 3, 2 and 1 for stored rounds)

The Sports group (30 Oct 2026; shown as Cue Ball since 31 Oct). A full-width table, top down, 90 s since poolRev 4
(120 s before): pot your seven, spots or stripes (the deal's set since poolRev 4; spots before), then the black. Sim `src/lib/arcade/pool.ts`, art `pool.renderer.ts`, stage `src/puzzles/pool.tsx`, plumbing
`src/lib/duel/pool.ts` on the Sports kit.

## What the balls pay (poolRev 10, 2 Jan 2027)

Every level deals **`poolRev` 10** (`POOL_REV_BUILD`): poolRev 9's table, cue, physics, layouts and rules exactly, from the same proved
banks. Only the points move. Stored rounds on 9 and older score as before (`arcade-difficulty-check pool`); checks written for 9 pin
`arcadePreDifficulty`.

**What was wrong.** A beginner who pots two or three of seven in 90 seconds lost half of it again to fouls, and on Expert three fouls in a
cleared table cost a master 45.

| | poolRev 9 | poolRev 10 |
| --- | --- | --- |
| Your balls | 140: 20 each (Easy 28) | 154: 22 each (Easy about 31) |
| Black | 30 | 16 |
| Position | 30: 6 each of five | 30: 6 each of five |
| A foul, Easy / Normal / Hard / Expert | 5 / 10 / 10 / 15 | 5 / 5 / 8 / 10 |

Live Cue Ball keeps poolRev 9's points.

## Play

- Walnut rails, mother-of-pearl sights, lamp pools on green cloth, corner pockets with chrome caps and angled jaws,
  half-round middle pockets with a chrome plate, a baulk line (no D), a blue chalk cube on the rail.
- Each seed deals a layout (no break): spots 1–7, four stripes as obstacles and the black, the cue ball on a seeded
  spot. Rooms deal layouts from a bank of layouts the shot search (`scripts/pool-oracle.ts`) cleared without a miss or
  a foul: poolRev 2 from `src/lib/duel/poolBankV2.server.ts` (`bun scripts/pool-bank.ts --rev=2`), poolRev 1's own
  bank `src/lib/duel/poolBank.server.ts` (`bun scripts/pool-bank.ts`) kept for stored rounds.
- Fouls −10: a stripe (or the black before the spots are down) hit first, or a stripe potted. Cue ball potted: 5 s off
  the clock and it comes back to a seeded spot. The black early ends the run with no black or speed points.

## poolRev 9: the one cue action (23 Dec 2026; what rooms deal)

Joe: one cue action in place of five settings. **Rooms deal poolRev 9** at every level from poolRev 8's banks. The sim, the
table, the physics, the parts, the fouls, the clock and the input log (one entry a shot: direction, power, tip, on the tick
the tip reaches the white) are poolRev 8's exactly: pool-v9-check plays every layout tick for tick on both. The pin
`poolPreCue` deals poolRev 8, which replays and scores as before (sports-controls-legacy-check).

- **The control** (`src/lib/arcade/poolCue.ts`, `src/puzzles/poolCueStage.tsx`; every figure in `POOL9_TRIAL`): drag to aim,
  0.03° a pixel slow to 0.30° fast behind the white, round the white from above; pull the cue back (90 px is full, the
  length alone is the power) and push it through. The shot goes on the tick the tip is home. A push let go on the move
  carries through; letting go otherwise, or a second finger, plays nothing. The tip's dot goes back to the middle after
  each shot.
- **The views** (display and touch mapping only, never logged): high behind the white (the final mockup's camera B, 23 Dec 2026:
  1.1 m up, `POOL9_VIEW`) with the table map at the bottom left, or above the table (`PoolCamera`,
  `pool3dCueCamera`), by the pinch, the gold button or V. The strike lifts the camera in 0.35 s; the balls at rest, it is
  back behind the white in 0.45 s, always. The view behind the white needs the game's 3D view, off for players until Joe's
  phone test: `bash scripts/phone-test-3d.sh` on the laptop, then `/practice?game=pool&3d=pool` on the phone at the address it
  prints (`?3d=off` ends it). The live site ignores the flag (`THREE_URL_FLAG_GAMES` stays empty). 3D never runs with reduced motion,
  battery saver, low-end mode or no WebGL: there the table is seen from above.
- **The balls turn** as they roll (`src/lib/arcade/poolTurn.ts`, display only; it reads the state and never writes it).
- **Proofs**: 60 layouts a level, each 200 through the server replay with 2.5 s a shot to aim, pull and push; the slowest
  ends in 42.3 s of the 90 (pool-v9-check).
- The intro shows its still until a poolRev 9 demo is recorded, after tuning.

## poolRev 8: the agreed gameplay decisions (22 Dec 2026)

**Rooms dealt poolRev 8** at every level (`docs/gameplay/games/pool.md`). The table, the ball, the cue, the spin and the
physics are poolRev 7's. poolRev 1 to 7 replay and score exactly as before (sports-six-legacy-check, pool-v7-check under the
pin `poolPreAgreed`, pool-v6-check). What changed:

| Part              |     Max | How it pays                                                                     |
| ----------------- | ------: | ------------------------------------------------------------------------------- |
| Your balls (core) |     140 | 20 each of seven; Easy needs five, 28 each                                      |
| Black             |      30 | potted once the needed balls are down                                           |
| Position          |      30 | 6 for each clean pot that leaves the cue ball a clear next pot, full at five    |
| **Total**         | **200** | less the fouls                                                                  |

- **Any clear next pot** (`poolNextPot`): from where the cue ball rests, one of your balls (the black once the needed ones
  are down) that it can hit straight and that has a straight way to a pocket, no ball in either lane, a cut of about 70° at
  most (`POOL_V8_NEXT_COS`), and a middle pocket met fairly square (`POOL_V8_NEXT_MID`). There is no zone: how the cue ball
  got there does not matter, so a setup off a cushion counts. The ball left on is ringed for 80 ticks. Nothing is paid for
  pots in a row, zones or speed.
- **Fouls** cost 5 / 10 / 10 / 15 and a scratch 5 s.
- **Levels** (Trial, all in `POOL_V8_TRIAL`): the least gap between ball centres 30 / 22 / 20 / 19 px, the balls spread over
  100 / 100 / 80 / 65 % of the upper table, the aim line long / normal / short / the ghost ball only.
- **The buzzer**: a shot already played rolls out once inside the last tick and counts; pots stay.
- **The deal**: 60 proved layouts a level (`poolBankV8.server.ts`, `scripts/pool-bank-v8.ts`), each cleared with no foul and
  five positions, a second's pause before every shot: exactly 200 through the server replay on both sets, the slowest in
  30.3 s of the 90 (pool-v8-check).
- The recorded intro demo is poolRev 7's, so the intro shows its still until a poolRev 8 run is recorded.

## poolRev 7 (19 Dec 2026, the gallery's bigger ball)

Joe's round-2 review of #764 asked for bigger balls and authorised a new stamp if the size is sim-side. It is: the
gallery's ball is 3.4 cm on its 1.27 m cloth, where poolRev 6's 8 px ball on its 326 px cloth is 3.1 cm. poolRev 7 is
poolRev 6 with **one change: the sim's ball radius is 2234 units (8.7266 px; poolRev 1–6: 2048, 8 px)**, the nearest
1/256 px to the mockup's proportion (326 × 0.034 / 1.27 = 8.7276 px). It is used everywhere the sim reads a ball's size:
ball-on-ball contacts (2R), the cushion bounce and the cue ball's return spot (`poolBallRUnits(rev)`,
`poolBallRFor(rev)` in `src/lib/arcade/pool.ts`). The table, pockets, jaws, the layouts' spots (still placed at 8 px),
input, clock, fouls by level (3 / 5 / 8 / 10), the zones and the parts (Your balls 140 + Black 10 + Pots in a row 30 +
Position 20) are poolRev 6's.

**Deal.** Rooms and practice deal poolRev 7 at every level from `POOL_BANK_V7` (`src/lib/duel/poolBankV7.server.ts`,
`bun scripts/pool-bank-v6.ts --rev=7`; `--check` rebuilds it byte for byte): 59 of poolRev 6's 60 layouts, each re-proved
with the bigger ball at a person's pace, its witness (`scripts/fixtures/pool-witness-v7.json`) scoring 200 at every
level and on both sets through the server replay. Layout 1668979796 is left out: with the bigger ball the shot search
finds no clear line for its opening shot (it found one at 8 px). The era pin `poolPreBigBall` deals poolRev 6 from
`POOL_BANK_V6` exactly as before; `poolPreZones` still deals poolRev 5.

**Art.** The 3D view draws each ball 15 % bigger than its revision's sim ball (`pool3dBallR(rev)`, `pool3dDrawR(rev)`),
within 2 px of it (three-pool-check on every poolRev 6 and poolRev 7 witness); the 2D renderer, its HUD and the effects
take the ball's size from the state's revision.

**Proofs.** `pool-v7-check`: poolRev 6's 40 legacy runs (`scripts/fixtures/pool-v6-legacy.json`, recorded at
056e7ab49 in a separate worktree by `scripts/pool-v6-legacy-record.ts`) replay exactly, positions included, and differ
when read as poolRev 7; revisions 1–6 keep 2048; the radius is the nearest unit; a cue ball sent 17 px off a ball's centre hits it
on poolRev 7 and misses it on poolRev 6 (a foul); every layout is clear at the bigger ball; the deal and the pins; every witness
200 at every level and set; parts, fouls and zones are poolRev 6's; determinism. `pool-v6-check` keeps proving poolRev 6
with its pin. arcade-standard-check's entry moved to poolRev 7 (every poolRev 7 witness 200 with four positions and no foul,
every poolRev 6 witness still 200; its perfect runs are poolRev 7 witnesses);
self-replay `pool/v7`; one poolRev 7 run in `scripts/fixtures/replay-runs.json`.

## poolRev 6 (Dec 2026, the signed Sports redesign, gallery #715 round 3; dealt until 19 Dec 2026)

Build notes, sheets, differences from the mockup and decisions: `docs/sports-build-dec-2026/pool.md`. poolRev 5's
table, set, physics, input, rules, clock (90 s) and levels, with three changes. poolRev 1–5 play, score and replay
exactly as before (40 poolRev 5 runs recorded on main bf811eed, `scripts/fixtures/pool-v5-legacy.json`, replay
identically: pool-v6-check).

1. **Fouls cost less** (`POOL_V6_FOUL`): Easy 3, Normal 5, Hard 8, Expert 10 (poolRev 4 and 5: 5, 10, 10, 15). Every
   foul kind, the shot that touches no ball included. A scratch stays 5 s off the clock (no points).
2. **Position zones** (the signature). At each strike the settled table names a zone (`poolZoneFor`): the ball it sets
   up is, with two or more of yours up, the one nearest a pocket once the one nearest the cue ball (the one you are
   likely playing) is put aside; with one of yours up, the black; none up, no zone. The zone is a circle of radius
   `POOL_ZONE_R` (30 px) behind that ball on the line from its nearest pocket, 72, 58 or 44 px out (the first that keeps
   14 px inside the cushions), so a cue ball resting there has a straight-in pot. When the shot settles, **a position**
   counts if the shot potted one of yours, was clean (no foul, no scratch, not the black), the zone's ball is still up
   and the cue ball rests in the zone. Counted by the sim (`positions`, in the checkpoint), so the server's replay
   counts it.
3. **Speed cut**; its 20 go to Position.

Previews (display only, `POOL_V6_PREVIEW`): Normal, Hard and Expert draw the signed aim line to the first ball it hits,
ending in its ghost ball, nothing past it; Easy keeps its long preview. Easy still opens the black at five of seven.

| Part | Max | Server count |
| --- | --- | --- |
| Your balls (core) | 140 | 28 a ball of your set potted, full at five (as poolRev 4 and 5) |
| Black | 10 | the black potted legally after your seven (Easy: five) |
| Pots in a row | 30 | 5 for each pot straight after another pot |
| Position | 20 | 5 for each clean pot that leaves the cue ball in its zone, full at four |

Less the level's foul cost a foul (`stdFinal`: a played run never under 1, no input 0). Together 200.

**Deal.** Rooms and practice deal poolRev 6 at every level from `POOL_BANK_V6` (`src/lib/duel/poolBankV6.server.ts`):
all 60 poolRev 3 bank layouts, each re-proved by `scripts/pool-bank-v6.ts` with a witness played at a person's pace
(each shot `POOL_HUMAN_WAIT` 24 ticks after the balls stop) that pots all seven and the black with no foul and four
positions (`scripts/fixtures/pool-witness-v6.json`). The era pin `poolPreZones` deals poolRev 5 exactly as before
(`poolPreFifth` still deals poolRev 4).

**Proofs.** `pool-v6-check`: the legacy fixture replays identically; rooms deal poolRev 6 from the bank and the pins
deal as before; **every bank layout × every level × both sets scores exactly 200 through the server replay** (so every
dealt deal reaches 200); the parts sum to 200 with the fouls taken off; each level's foul cost; the zone rule (each
condition that stops a position); determinism. `three-pool-check`: the 3D view's balls, drawn 15 % bigger, within 2 px
of the sim's ball at the play camera at 375×667 and 390×844 over every witness frame, pockets and zone at their sim
circles, observe-only, no `three` outside `src/lib/three`. arcade-standard-check's poolRev 6 entry (60 perfect runs);
self-replay `pool/v6`; one poolRev 6 run in `scripts/fixtures/replay-runs.json`.

### Keep / cut / change (every poolRev 5 extra)

Kept: your set (spots or stripes), the core (28 a ball, full at five), the black last (10), Pots in a row (30), spin,
the 90 s clock, the scratch's 5 s, the levels' black rule (Easy at five), Easy's long preview. Changed: fouls cost less
and still rise by level (3 / 5 / 8 / 10); the aim line ends at the first ball in a ghost ball at Normal, Hard and
Expert (Hard's short line and Expert's ghost-only are now one look, so Hard and Expert differ by the foul cost). Added
(the signature): position zones and the Position part. Cut: Speed (poolRev 5's fifth-pot clock), the NOW THE BLACK
banner and the big banners over play (small juice words only).

## poolRev 4 (3 Nov 2026)

poolRev 3's table, input, physics and fouls, with:

- **Your set.** Each round's seed decides whether the player's seven are spots or stripes (`poolSetFor(seed, 4)`, a
  fixed hash of the seed, so everyone in a room has the same set; about half the seeds each). The sim keeps its ids
  (1–7 are always the player's seven, 9–15 the other set's four), so poolRev 3's physics and rules carry over exactly;
  on a stripes deal the art swaps them (`poolShownId`): your seven are drawn as stripes 9–15 and the other four as spots
  1–7. Fouls follow the set: the other set hit first (or the black while any of yours remain), one of theirs potted, or
  no ball touched, −10 each as before. The state carries `set` (outside the checksum: it comes from the seed).
- **Shown clearly:** a YOU'RE STRIPES (or SPOTS) banner over the table with your seven, from the start until the first
  shot (at most 4 s, `POOL_SET_BANNER_TICKS`), and the HUD's rack pill named STRIPES / SPOTS in gold with your seven
  (drawn upright on the desktop rotate mode's strip; the banner is not drawn on the turned table). The help, the intro,
  the reveal (“3 of 7 stripes”) and the core's label (“Your balls”) name the set.
- **90 s** (`POOL_RUN_S_V4`, `poolRunTicksFor`; the definition's clock 93 s). poolRev 3 and older rounds replay on the
  server at their own 120 s.
- **The fit to 90 s:** Speed is full by **69 s** (`POOL_FULL_BY_S_V4`, the near-perfect median finish on the poolRev 4
  bank in 90 s, 69.2 s over 30 layouts) and the core is full at **five** of your seven (`POOL_CORE_FULL_V4`, 28 a ball;
  140 at 5, 6 or 7): in 90 s the middle levels pot fewer, and the 6th and 7th still open the black, its speed and the run
  of pots. Black 10 and pots in a row 30 as before; 200 in all.
- **The bank:** poolRev 3's, `src/lib/duel/poolBankV3.server.ts`, all 60 layouts (28 dealt as spots, 32 as stripes; the
  separate, identical `poolBankV4.server.ts` was removed on 7 Nov 2026): poolRev 4 rolls the balls exactly as poolRev 3,
  so each layout's poolRev 3 witness shots are played again in 90 s and must score exactly 200 through the server's replay on the seed's own set **and** with the other set dealt
  (`poolGameFor(4, set)`; the same final state) (`bun scripts/pool-bank.ts --rev=4 [--check]`, witnesses
  `scripts/fixtures/pool-witness-v4.json`; the witnesses finish in 16–24 s).
- poolRev 3 runs replay unchanged: 16 bot runs recorded on main 6326101 (`scripts/fixtures/sports-nov3-legacy.json`)
  replay to the same score and final state, and every poolRev 3 witness still scores 200 (pool-check).

Measured (`bun scripts/arcade-skill-bands.ts pool --rev=now --levels=all --seeds=30`, the poolRev 4 bank):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Target | 30–60 | about 90 | 120–140 | about 160 | about 175 | 185–195 | 200 |
| poolRev 3 median (120 s) | 30 | 73 | 113 | 138 | 163 | 170 | 200 |
| poolRev 4 at 90 s, before the fit (7 balls, full by 60 s) | 20 | 58 | 95 | 125 | 154 | 170 | 200 |
| **poolRev 4 median (p10–p90)** | **28** (1–87) | **84** (17–140) | **130** (73–146) | **135** (118–160) | **160** (130–180) | **170** (150–190) | **200** (199–200) |
| Cleared / 30, median finish | 0 | 0 | 2, 83 s | 10, 80 s | 25, 69 s | 29, 54 s | 30, 24 s |
| Balls potted, fouls (medians) | 2, 1 | 3.5, 1 | 5, 1 | 7, 2 | 7, 1.5 | 7, 1 | 7, 0 |

Weak, average and good land in or next to their targets; great, near-perfect and elite stay 15–25 under. What holds
them down is not the clock but fouls (one or two a run at −10 each, which the brief keeps) and the run of pots (30,
broken by every miss): those levels already clear the table, so neither the core nor the speed part can lift them
further without changing a rule. Decisions for Joe below.

### Decisions for Joe (poolRev 4)

- **Core full at 5 of 7.** Full at 7 (as before) gives 20 / 58 / 95 / 125 / 154 / 170 / 200 at 90 s; full at 6 about
  23 / 69 / 111 / 130 / 157 / 170 / 200 (modelled from the same runs).
- **The top levels** need fewer fouls or a smaller penalty to reach their targets (e.g. a miss foul −5): not done,
  since the brief keeps −10.
- **The set's hash** gives a table both sets equally often; nothing else about the deal depends on it.



poolRev 2's input encoding, table, rules and parts, with:

- **Power:** the hardest pull leaves at 20 px a tick (`POOL_MAX_V_V3`, +25 % on poolRev 2's 16; the softest is
  unchanged), so a full-power shot rolls about a quarter further (a lone cue ball: 1,251 px against 1,006 px).
- **Spin, 1.75×:** follow / draw at the safe edge 91/256 of the cue ball's pre-impact speed (`POOL_V3_FOLLOW_MAX`; 52
  on poolRev 2) and side 77 (`POOL_V3_SIDE_MAX`; 44). Measured in pool-check: a straight hit with full draw pulls the cue
  ball back 61 px (21 on poolRev 2), full follow runs on 80 px (35), full side turns the angle off a cushion 16.7°
  (9.7°). The aim preview's cue-ball line bends 1.75× as far on poolRev 3 (display).
- **Fouls:** checked; a ball that isn't the player's hit first (a stripe, or the black while spots remain) and a stripe
  potted were already fouls. A shot whose cue ball touches **no ball at all** was not: on poolRev 3 it is a foul too,
  −10 like the others and breaking the run of pots. Nothing else about fouls changed. poolRev 2 and 1 keep a miss
  foul-free (stored rounds score as before).
- **Aiming** (the stage, every revision): the cue's angle was already a continuous float turned by the finger's own
  turn round the cue ball, one-for-one within 110 world px and finer further out (110 ÷ distance, never under 0.3),
  drawn every animation frame by ArcadeCanvasStage's loop. Two fixes: a drag now turns the cue from its first pixel (it
  used to wait for 6 px of movement, so the start of a slow drag was lost and the cue jumped into motion), and the shot
  is sent at the input's full ±4096 reach (was ±4000; about 0.014° a step, finer than any line drawn). The mouse takes
  the same pointer path, through the desktop rotate mode's turn. Frame strip: `bun scripts/shots/pool-aim-strip.ts`
  (`screenshots/cue-ball-aim-nov-2026/aim-full-circle.png`, 24 frames 15° apart, and `aim-fine-steps.png`, 0.25° steps).
- **Speed** full by **73 s** (`POOL_FULL_BY_S_V3`, the near-perfect median finish on the poolRev 3 bank, 72.9 s; the
  harder shots and the miss foul make clean clears slower for the bots).
- **The bank:** `src/lib/duel/poolBankV3.server.ts`, 60 layouts of 60 candidates re-proved by the shot search on
  poolRev 3's physics (`bun scripts/pool-bank.ts --rev=3`, witnesses `scripts/fixtures/pool-witness-v3.json`, each
  exactly 200 through the server replay with no foul, scratch or miss).
- poolRev 2 runs replay unchanged: 16 bot runs recorded on main (`scripts/fixtures/tuning-nov1-legacy.json`) replay to
  the same score and final state, and every poolRev 2 witness still scores 200 (pool-check).

Measured (`bun scripts/arcade-skill-bands.ts pool --rev=now --levels=all --seeds=30`, the poolRev 3 bank):

| Level | Weak | Average | Good | Great | Near-perfect | Elite | Flawless |
| --- | --- | --- | --- | --- | --- | --- | --- |
| poolRev 2 median (p10–p90) | 65 (20–92) | 88 (50–136) | 113 (74–142) | 148 (115–172) | 174 (140–190) | 170 (150–195) | 200 (190–200) |
| **poolRev 3 median (p10–p90)** | **30** (1–70) | **73** (29–116) | **113** (75–158) | **138** (100–166) | **163** (147–180) | **170** (150–190) | **200** (199–200) |

Weak and average lose most: their wild shots now often touch nothing (a foul) and the harder top speed scatters the
table more. Near-perfect and elite now rise in order (poolRev 2 had elite under near-perfect).

## poolRev 2 (31 Oct 2026, Joe's notes)

**Controls** (all presentation but the spin):

- **The cue** lies behind the cue ball the whole time you aim (maple shaft, gold joint, wrapped butt, a blue chalked
  tip), with the ghost ball, the object ball's short line and the cue ball's faint path as before. Each new shot starts
  pointed at the nearest ball still to play.
- **Dragging anywhere on the table turns the cue round the ball**: the cue turns by the finger's own turn round the
  cue ball, scaled down further out (one-for-one within 110 world px, then 110 ÷ distance, never under 0.3), so a drag
  far from the ball is fine control. A quick tap (under 6 px, 300 ms) points the cue straight at the tapped spot.
- **The power meter** at the bottom (`drawPoolPowerPanel`): a framed bar of 20 segments blending green → yellow →
  orange → red, tick marks above and below (longer every fifth), the cue lying inside it. Pull the cue back (drag left
  on the meter) to set the power, let go to shoot; the segments light as the tip passes them, and the cue on the table
  draws back from the ball with the pull. A pull under 4 % cancels. The table stays full width.
- **Spin**: the cue-ball button, bottom right, opens a large cue ball (`SpinPicker`); place the red dot anywhere inside
  the dashed safe circle (tap or drag), Centre resets it, Done or a tap outside closes it. The button shows the dot.
- **Potted balls** roll on into the pocket's mouth and drop away, shrinking and darkening into the hole over 18 ticks,
  drawn from the drop tick the sim keeps on poolRev 2 (`downAt`, outside the checksum).

**Input encoding** (one event per shot, kind 1, `POOL_INPUT_RANGES_V2`): `a`, `b` the aim direction (±4096); `c` the
power alone, 1…1000; `d` the spin dot, `(x + 100) × 201 + (y + 100)` with x the side (right +) and y top (+) or back
(−), each −100…100 and held inside the safe circle x² + y² ≤ 100² in integer maths (`poolSpinClamp`, `poolSpin2Code`,
`poolSpin2Of`; any `d` in 0…40,400 decodes to a dot inside the circle). poolRev 1 keeps `c = power × 25 + spin`
(a 5 × 5 code) and `d` 0; a poolRev 1 round still in play when the stamp lands sends its nearest 5 × 5 spin.

**Spin physics** (poolRev 2 only, `PoolSpin.fine`): follow or draw at the first contact adds `y × 52 ÷ 25,600` of the
cue ball's pre-impact velocity (`POOL_V2_FOLLOW_MAX` 52/256 at the edge: poolRev 1's strongest), and side bends the cue
ball's first two cushion bounces by `x × 44 ÷ 100` 256ths (`POOL_V2_SIDE_MAX`, again poolRev 1's strongest). Both scale
continuously with the dot; a dot at y = 50 plays exactly as poolRev 1's half follow. Everything else (the table,
friction, collisions, the rules) is poolRev 1's.

**Proof**: the bank, 60 layouts of 60 candidates (no drops), each with a witness (`scripts/fixtures/pool-witness-v2.json`,
poolRev 2's input) found by the shot search sweeping the dot (centre, follow and draw at 50 and 100, and the two
diagonals ±70/±70) and scoring exactly 200 through the server replay on poolRev 2 (`replayPoolRun(seed, raw, 2)`);
`bun scripts/pool-bank.ts --rev=2 --check` rebuilds it byte for byte (`--jobs` splits the search; the result does not
depend on it).

## Parts (together 200)

| Part | Max | How |
| --- | --- | --- |
| Your balls (core) | 140 | poolRev 4 (dealt): 28 for each of your set (spots or stripes) potted, full at 5 of your 7. poolRev 1–3: Spots, 20 a spot potted |
| Black | 10 | the black after all seven of yours (every spot on poolRev 1–3; ends the run) |
| Pots in a row | 30 | 5 for each pot straight after another pot, full at 6 |
| Speed | 20 | the black potted: full by **69 s** on poolRev 4, **73 s** on poolRev 3, **58 s** on poolRev 2, **67 s** on poolRev 1, 0 at the buzzer |

Fouls cost 10 each; any played run scores at least 1, no input 0. `poolStdParts` scores both revisions;
`POOL_STD_SPEC` is the dealt revision's (`poolStdSpecFor(rev)`, Speed's full-by time `poolFullByS(rev)`).

## Measured on poolRev 2 (30 poolRev 2 bank layouts)

`bun scripts/arcade-skill-bands.ts pool --rev=now --levels=all --seeds=30` with the bot placing the dot (7 units' error
off the chosen spot below flawless) on poolRev 2's input. Speed's full-by time is the near-perfect median finish
(57.6 s; the table's figures are on the 58 s line).

| Level | Median (min–max) | Cleared | Median finish |
| --- | --- | --- | --- |
| Weak | 65 (20–115) | 0/30 | – |
| Average | 87.5 (1–169) | 1/30 | 105.8 s |
| Good | 112.5 (40–170) | 5/30 | 87.0 s |
| Great | 147.5 (65–183) | 24/30 | 93.0 s |
| Near-perfect | 173.5 (133–195) | 29/30 | 57.6 s |
| Elite | 170 (130–200) | 30/30 | 50.6 s |
| Flawless | 200 (190–200) | 30/30 | 22.4 s |

## Measured on poolRev 1 (30 bank layouts)

Speed's full-by time is the near-perfect median finish (66.6 s).

| Level | Median (min–max) | Cleared | Median finish |
| --- | --- | --- | --- |
| Weak | 42.5 (1–135) | 0/30 | – |
| Average | 90 (20–135) | 0/30 | – |
| Good | 123.5 (40–166) | 9/30 | 98.4 s |
| Great | 140.5 (90–185) | 23/30 | 96.3 s |
| Near-perfect | 171 (129–200) | 30/30 | 66.6 s |
| Elite | 175 (130–200) | 28/30 | 52.4 s |
| Flawless | 200 (175–200) | 30/30 | 22.9 s |

## Proofs

pool-check (both banks' witnesses at 200 through the server replay on their own revision, an unstamped round replays
as poolRev 1, rooms deal poolRev 2 from its bank, the spin encoding and safe circle, follow, draw and side scaling with
the dot, the rules on both revisions, drop ticks on poolRev 2 only), arcade-standard-check's entry (poolRev 2's parts,
every poolRev 2 witness 200, poolRev 1's parts and witnesses unchanged), arcade-self-replay's `pool` entries.

## Levels (stage 3 of the Sports overhaul, 15 Nov 2026)

On the difficulty framework (`docs/design/difficulty/README.md`; `GAME_LEVELS.pool` in `src/lib/levels/gameLevels.ts`),
poolRev 4, 90 s at every level. Normal is today's game byte for byte (no `level` on the puzzle or the state); rated
play, the Daily and challenges stay Normal. The level rides on the stored puzzle (`level`), read by the sim only for a
foul's cost (`POOL_LEVEL_FOUL`, `poolFoulPts`) and by the stage only for the aim preview (`POOL_LEVEL_PREVIEW`, display
only). Older stamps ignore it. The parts and their 200 are unchanged, and every proved bank witness still replays to
200 at every level (pool-levels-check).

| Level | Aim preview | A foul | The black opens |
| --- | --- | --- | --- |
| Easy | the object ball's path all the way to its first cushion, the cue ball's path full length | −5 | at 5 of your 7 |
| Normal | today's (the object ball's line 0.6 of the reach, the cue ball's path half) | −10 | after all 7 |
| Hard | the object ball's line a quarter of the reach | −10 | after all 7 |
| Expert | the ghost ball and the line to it only | −15 | after all 7 |

Bots (`scripts/arcade-skill-bands/bots/pool.ts`, `POOL_PERCEPTION`, perception only, Normal untouched): Easy's longer
line steadies the aim (×0.8), Hard adds 2.6 phone px of judgement on where to aim, Expert 3.0 and plans the leave less
well (0.8). Tuning: `bun scripts/pool-levels-tune.ts` (mean, median, clear rate, 175+ per level and player) and the
shared `bun scripts/level-tune.ts pool --level=all`.

**Easy's open black (Joe, 16 Nov 2026).** Without the black a run tops out at 170 (your balls 140 + pots in a row 30),
under a star's 175, and an average player never cleared in 90 s, so a smaller foul or a longer preview could not give
them a star. Easy now opens the black once 5 of your 7 are down (`POOL_LEVEL_BLACK_AT`, `poolBlackOpen`; at 5 the
"Your balls" part is already full): with 1 or 2 of yours still up, hitting the black first is no foul and potting it
cleanly ends the rack (Black 10 and Speed). Normal, Hard and Expert keep today's rule (all seven first). The layouts and
the proved bank are unchanged (a perfect run still pots all seven and the black for 200). Measured once, for
information (`bun scripts/pool-levels-tune.ts --levels=easy`, 30 deals): average players 117 mean, 13 % clears, 10 % of
runs at 175+ (was 112, 0 %, 0 %); elite 184.

**For Joe's scoring review: Cue Ball's Normal.** The elite bot averages 164 on Normal (stage 3's measurement, 30 deals),
well under the levels guide's 198 for a strong player. Normal is today's live poolRev 4 game and was left unchanged
on purpose (the levels may not touch it). The gap is mostly the clear: the black and Speed (30 together) need all seven
down first, inside 90 s.
