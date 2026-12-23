# Cue Ball: the signed Sports redesign (gallery #715 round 3), built Dec 2026

Branch `claude/affectionate-davinci-bqok2k` (after Curl Champ and Crazy Golf). Rules, parts and proofs in full:
`docs/arcade-standard/pool.md` "poolRev 7" and "poolRev 6". Check lines (all applied with Joe's approval):
`docs/sports-build-dec-2026/check-lines.md` "Cue Ball (poolRev 6)" and "Cue Ball poolRev 7". Since 19 Dec 2026 rooms
deal **poolRev 7**, poolRev 6 with the gallery's bigger ball ("poolRev 7" below); everything else here holds for both.

## What was built

- **Sim stamp poolRev 6** (`src/lib/arcade/pool.ts`): poolRev 5's table, set, physics, input, rules, 90 s clock and
  levels, with fouls cheaper (`POOL_V6_FOUL`: Easy 3, Normal 5, Hard 8, Expert 10), **position zones** (the signature:
  `poolZoneFor` names a zone on the settled table at each strike, behind the ball it sets up on the line from its
  nearest pocket; a clean pot of yours that leaves the cue ball resting in it, its ball still up, counts a position,
  `positions` in the state and the checkpoint) and Speed cut, its 20 points to Position. Integer, seeded, fixed-tick as
  before. poolRev 1–5 replay and score exactly as before (40 poolRev 5 runs, 16 at Normal and 8 at each other level,
  recorded on main bf811eed by `scripts/pool-v5-legacy-record.ts`: `scripts/fixtures/pool-v5-legacy.json`).
- **Deal**: rooms and practice deal poolRev 6 at every level from `src/lib/duel/poolBankV6.server.ts` (all 60 poolRev 3
  layouts), each re-proved by `scripts/pool-bank-v6.ts` with a witness played at a person's pace (each shot 24 ticks
  after the balls stop) that clears the rack with four positions and no foul (`scripts/fixtures/pool-witness-v6.json`).
  A new era pin `poolPreZones` deals poolRev 5 exactly as before.
- **3D view** (`src/lib/three/games/pool3d.ts`, cameras and the sim-to-world maps `pool3dLayout.ts`, registered in
  `THREE_VIEWS`): a procedural port of the mockup's hall: the table tilted 30° from the player's end (since Joe's
  round-2 review: fov 33, the mockup's 40° lens over the arena slot, the table running down to the power bar and as
  wide as the screen allows; "Round 2 review" below), worsted cloth with a faint
  weave bump, figured mahogany rails under a clear coat with a brass inlay and pearl diamonds, cushions extruded from the
  sim's cushion and jaw segments, leather pockets with brass caps at the sim's pocket circles, two lamps with soft
  shadows, a rug and warm spill light, clear-coated numbered balls drawn 15 % bigger than the sim's (within 2 px of it at
  the play camera), a contact shadow under every ball and a soft halo under the cue ball, the cue, the aim ribbon to the
  first ball and its ghost ball, the zone on the cloth (a gold disc and ring) and a gold ring on the ball it names. Off by
  default like every 3D view (`?3d=pool` in development, `THREE_ENGINE_GAMES` to switch on). The 2D renderer
  (`poolV6.renderer.ts` over poolRev 4's table art) is the fallback with the same HUD.
- **Signed HUD in both views** (`drawPoolHudV6`): the set chip top left (SPOTS or STRIPES and your seven mini balls,
  the potted ones faded) in place of the YOU'RE STRIPES banner, SHOT n top right, the slim POWER bar with its % in the
  footer and the 58 px spin ball (red dot) beside it, the aim line only to the first ball it hits ending in a ghost ball
  (Easy keeps its long preview), small juice words only (POT!, n IN A ROW!, POSITION!), and the red "FOUL · … −5" chip
  under the top row ("THEIR BALL FIRST", "THEIR BALL DOWN", "NO BALL HIT", "BLACK TOO SOON"; a scratch reads "SCRATCH
  −5 S": its cost is the clock). A centred chip never covers a ball: when a ball sits where it goes it moves down the
  table to the first clear band (Joe's rule from the #764 review).
- **Finishes in-world** (both views): the win reads as the last shot: the play view as it is struck, then the shot again
  from a camera behind the last ball's line (in 3D; in 2D on the play view) with the cue ball's faint path and the last
  ball's gold dotted path, the drop in slow motion (a small SLOW-MO tag), "CLEARED!", the gold "RACK 7 OF 7" chip, then
  the small RUN BANKED pill ("rack cleared · no fouls"; never the score); the loss (time) dims the balls you still had to
  pot (in 3D matte too) and the rest of the table a little, the red "TIME · n LEFT" chip, then RUN BANKED ("time up").
  The RUN BANKED pill always carries its line and, on the loss, moves up clear of any ball by the near rail.
- Help text (`instructions.ts`), the game guide, the score row and practice stamps regenerated; the arcade-standard
  entry moved to poolRev 6; the skill bands deal the poolRev 6 bank; a self-replay entry `pool/v6` and one poolRev 6 run
  in `scripts/fixtures/replay-runs.json` appended.

## The stamp, parts and proofs

| Part | Max | Server count |
| --- | --- | --- |
| Your balls (core) | 140 | 28 a ball of your set potted, full at five |
| Black | 10 | the black potted legally after your seven (Easy: five) |
| Pots in a row | 30 | 5 for each pot straight after another pot |
| Position | 20 | 5 for each clean pot that leaves the cue ball in its zone, full at four |

Less the level's foul cost a foul (a played run never under 1, no input 0). Together 200.

Proofs: `pool-v6-check` (33 checks: the 40 poolRev 5 runs replay identically; rooms deal poolRev 6 from the bank and the
pins deal as before; **every bank layout at every level with both sets scores exactly 200 through the server replay**,
so every dealt deal reaches 200; the parts sum to 200 with the fouls off; each level's foul cost; each rule of the zone;
determinism), `three-pool-check` (35150 checks: every ball of every witness frame drawn within 2 px of the sim's ball
through the play camera at 375×667 and 390×844, worst 1.33 px, every ball at least 0.80 px bigger a side; the cushion
bevel, pockets and zone at their sim shapes; observe-only; the finger's round trip through the camera; the replay draws
balls at the sim's size; the gate; no `three` outside `src/lib/three`), arcade-standard-check's poolRev 6 entry,
self-replay `pool/v6`.

### Keep / cut / change (every poolRev 5 extra)

| Extra | poolRev 6 |
| --- | --- |
| Your set (spots or stripes) | kept |
| Your balls, 28 a ball, full at five | kept |
| Black 10, last (Easy at five) | kept |
| Pots in a row 30 | kept |
| Spin (top, back, side) | kept |
| 90 s clock; a scratch costs 5 s | kept |
| Fouls −10 (Easy −5, Hard −10, Expert −15) | changed: Easy 3, Normal 5, Hard 8, Expert 10 |
| Aim previews by level (Normal full, Hard short, Expert ghost) | changed: to the first ball and its ghost ball at Normal, Hard and Expert; Easy keeps its long preview |
| Speed 20 (from the fifth pot) | cut: its 20 to Position |
| Position zones | added (the signature) |
| YOU'RE STRIPES banner, rack pill, NOW THE BLACK banner, big words over play | cut: the set chip, SHOT chip and small juice words |

## Sheets (`screenshots/sports-build-dec-2026/pool/`)

Re-shot on poolRev 7 (19 Dec 2026). Each at 390×844 and 375×667, the signed mockup (`/home/user/gallery715`, #715 round 3; the foul from round 2) beside
the 3D view and the 2D fallback. Captured with `scripts/shots/pool-v6-shots.ts` (dev warp to the scene; the bursts on
Playwright's virtual clock, one 200 ms step a frame, so the 3D view's slow software GL keeps the round's timing).

- `pool-aim-<size>.png` (round 2: a shot aimed up the table, the 3D table to the power bar): aim and the HUD (set
  chip, SHOT, the line to the ghost ball, POWER 62 %, the spin ball).
- `pool-foul-<size>.png`: the foul chip (−5 at Normal).
- `pool-position-<size>.png`: the signature, the zone while aiming and POSITION! (no round-3 mockup frame).
- `pool-win-strip-<size>.png`: the mockup's slow-mo strip over the build's 3D and 2D strips, from the black's strike.
- `pool-win-<size>.png`: the win (slow-mo drop; CLEARED!, RACK 7 OF 7, RUN BANKED).
- `pool-loss-<size>.png`: the loss on time (TIME · n LEFT, the dim, RUN BANKED · time up).
- `pool-levels-<size>.png`: Easy, Normal, Hard and Expert aiming in 3D and 2D.


## Every difference from the mockup

1. **Ball size (3D)**: since poolRev 7 the sim's ball is the mockup's (3.4 cm on the 1.27 m cloth), drawn 15 % bigger,
   as signed. On screen it is still a little smaller than the mockup's, from the framing (item 2). Measured on the aim
   sheets: at 390×844, where the build's cue ball sits almost where the mockup's does (CSS (225, 528) against
   (229, 521)), the build's is about 10.2 px in radius and the mockup's about 11.0 (−7 %; poolRev 6's was about 9.5);
   at 375×667 the camera puts the mockup's cue ball spot at a ball of 8.8 px (the mockup's about 9.5, −7 %; poolRev
   6's 8.1), height-limited by the arena slot (item 2). A wider lens shrinks the far balls more than it grows the near
   ones (FOV 28°, 33° and 40° tried: 8.90 / 10.28, 8.99 / 10.16 and 9.12 / 10.00 px at 375 / 390), so the lens stays
   24°.
2. **3D framing**: the table runs down to the power bar at both sizes. At 390×844 the width limits it: the build keeps
   a ball in a near corner pocket's jaws on the screen, where the mockup lets its near pockets run half off the sides,
   so the build's cloth is about 79 % of the screen across at the side pockets (the mockup's about 84 %) and a strip of
   back wall shows between the chips and the far rail (about 35 px; the mockup's about 15 px). At 375×667 the height
   limits it: the arena slot ends above the footer (the mockup's scene runs on under its POWER bar), so the far balls
   sit just under the chips and the near rail runs off the slot's foot (cloth about 72 % across; the mockup's 73 %).
3. **Controls at the finishes**: the mockup's win and loss hide POWER and the spin ball (RUN BANKED sits on the floor
   where they were); the build keeps the footer (POWER 0 %) and puts RUN BANKED over the near rail (3D) or the near
   cushion (2D) (decision 16).
4. **Footer**: the mockup overlays POWER and the spin ball on the floor of the scene; the build's sit in the footer
   row below the arena (decision 9). The power fill is green to amber at 62 % (the mockup's runs on to red).
5. **The last shot**: the mockup's strip pots the 14 (a stripe); the build's is always the black (the rule). The
   replay's timing differs: the build strikes, rolls, holds 1.2 s at the contact while the camera moves, then drops
   the black in slow motion (the mockup: 0.4 s, 1.0 s, 2.0 s, 3.0 s, 3.9 s, 6.2 s); the push-in ends a little further
   from the cue ball than the mockup's 6.2 s frame. After the drop the black can be seen sitting in the pocket's jaw in
   the 3D and 2D views (the mockup's pocket is empty).
6. **Win words**: the build adds CLEARED! and the gold RACK 7 OF 7 chip (the brief's finish words) that the mockup's
   strip does not show; the mockup's score counts up 152 → 182 in the header, which is PR #760's.
7. **Loss dim**: the build dims the balls still to pot and the rest of the table a little (strongly in 2D); the
   mockup's loss table is undimmed.
8. **Foul chip**: the mockup's (round 2) is "FOUL · SCRATCH −5"; the build's scratch reads "SCRATCH −5 S" (the cost is
   the clock, decision 4); the other fouls read "FOUL · THEIR BALL FIRST −5" etc. at the same place.
9. **2D fallback**: poolRev 4's top-down table art with the signed HUD, not the mockup's tilted hall.
10. **Header**: today's shared header (an underline before the score, the green bar); the mockup's is PR #760's.
11. **The zone and POSITION!** have no round-3 mockup frame (the signature was signed in words): a gold disc and ring on
    the cloth and a gold ring on its ball.
12. Chips move to stay whole and off the balls (a chip moves down the table, RUN BANKED up) and juice words move in
    from the table's edge, so they are not always at the mockup's exact place. **The juice words (POT!, n IN A ROW!,
    POSITION!) do not dodge balls**: on the 390×844 position sheet (3D) POSITION! sits over a ball beside the cue ball
    for its second and a half. Seen on the poolRev 7 sheets, unchanged from poolRev 6 (the same code); not fixed here
    (the brief was the ball size): left for Joe.
13. **HUD chips at 375×667**: the set chip and SHOT chip are drawn in the world box's scale (271 px wide at 375×667),
    so they are smaller than the mockup's full-size chips there (unchanged by the round-2 fixes).
14. **The 3D cue**: drawn while aiming at the mockup's size and place (behind the cue ball along the aim, pulled back
    with the power); it is thin far off and runs off the screen's edge or under the chips when the cue ball is near the
    far end or a side cushion and the shot points away (the mockup's frame shows a shot up the table from the near half,
    as the build's aim frames now do).


## Decisions (Joe travelling; the option closest to the mockup and the brief)

1. One new stamp poolRev 6 for the fouls, the zones and the cut.
2. **Fouls by level** 3 / 5 / 8 / 10: Joe's −10 → −5 at Normal; the levels keep their order (Easy kinder, Hard and
   Expert harsher). Hard rises from Normal's because the signed aim line (to the first ball and its ghost) is now
   Normal's look at Hard and Expert too, so Hard's shorter line is gone and the foul cost is what sets Hard apart.
3. **The zone rule**: the zone is fixed from the still table at the strike (shown while aiming, so you know it before
   you shoot); credit needs a clean pot of yours (no foul, no scratch, not the black), the zone's ball still up and the
   cue ball resting in the zone. Radius 30 px; 72, 58 or 44 px behind the ball (14 px inside the cushions). Position 5
   each, full at four, so a perfect run needs four of its eight shots to finish in the zone (the witnesses prove it on
   every layout).
4. **Scratch**: stays 5 s off the clock (no points), as on every revision; its chip reads "SCRATCH −5 S" (the brief's
   "FOUL · SCRATCH −5" would read as points).
5. **Deal and bank**: all 60 poolRev 3 layouts kept, re-proved for poolRev 6; a new era pin `poolPreZones`.
6. **Win replay**: the last shot is the black (the rule), where the mockup's strip pots the 14 (a stripe). Balls are
   drawn at the sim's size during the replay (its camera is closer, so 15 % bigger would pass the 2 px bound there).
7. **The score counting up** in the win is the header's (PR #760); the finish never shows the score.
8. **The power bar** is dragged along its length (|dx|); the spin ball a 58 px ball with its red dot.
9. **Controls** stay in the footer below the arena (the mockup overlays them on the floor of the scene); the desktop
   rotate mode keeps the old HUD strip beside the turned table.
10. **Juice**: POT!, n IN A ROW! and POSITION! only; the old FX words and NOW THE BLACK are dropped on poolRev 6.
11. **A chip never covers a ball** (the #764 review): the foul, TIME and BLACK TOO SOON chips move down the table to the
    first clear band when a ball sits under their place; the loss's RUN BANKED pill moves up the same way.
12. The 3D view is a procedural port (no .glb), off by default like the other 3D views.
13. Sheets: no throwaway merge of PR #760 (the header is today's shared header).
14. **The win replay holds at the contact** (`POOL_V6_MOVE_MS`, 1.2 s) while the 3D camera moves behind the black's
    line, so the black drops in slow motion only once the camera is there (the mockup's 2.0 s → 3.0 s frames); the 2D
    fallback holds on the play view.
15. **RUN BANKED shows early enough to read**: on the win from 0.6 s into the after-part (the stage holds 2.4 s after
    it), on the loss from 1.3 s (the stage holds 3.4 s); always with its line, and moved up clear of any ball, on the
    win through the replay camera and its balls.
16. **The footer stays** at the finishes (POWER at 0 % and the spin ball), where the mockup's finish frames hide them:
    the footer is a row of the stage's layout outside the drawn world (bottom-clearance-check and
    arcade-device-bottom-check measure it), so hiding it at the finish is left for Joe to decide.

### Round 2 review (Joe, 19 Dec 2026): decisions

- **R2-1. The fill is the camera's** (look only; `pool3dLayout.ts` `pool3dPlayCamera`): the play camera keeps the
  signed 30° tilt and takes the mockup's lens (the gallery's 40° spans its whole screen; over the arena slot, about four
  fifths of it, the same lens is 33°), then comes as near as it can with every ball on the screen (a ball in a near
  corner pocket's jaws inside the sides), the top of a ball on the far cushion under the HUD's top row (no ball under a
  chip) and the near cushions' backs above the slot's foot (no ball under the controls); where the table is then
  shorter than the slot it slides down so the near rail's outer edge meets the slot's foot: no band of floor or rail
  under it. The replay camera starts from it as before (its fov eases 33° → 44°).
- **R2-2. No poolRev 7** (superseded the same day: Joe asked for the bigger ball, "poolRev 7" below): the balls are bigger through the camera only, at the signed 15 % over the sim's ball (still
  inside the 2 px bounds rule: three-pool-check, worst 1.33 px). At the middle of the table a ball is drawn about 4–5 %
  bigger than before (390×844: 8.38 → 8.75 px radius; 375×667: 7.27 → 7.63 px); near the player's end the view now
  shows the cloth wider than before. Matching the mockup's ball fully would need the sim's ball itself bigger (8 → about
  8.7 px, the mockup's 3.4 cm on the 1.27 m cloth): a gameplay change (every pot, cushion and kiss shifts; the 60-layout
  bank and its witnesses re-proved) that the mockup itself did not intend (its note: "the sim's size, unchanged"). Left
  for Joe: say the word and it becomes poolRev 7.
- **R2-3. The 3D cue** was already drawn in 3D while aiming (maple shaft, ebony butt, gold ring, blue tip; behind the
  cue ball on the aim, pulled back with the power). Round 2 eases its pull to 2–12 cm (it was 2–18 cm; the mockup's is
  6–9 cm at 62 %), so it stays close behind the ball. The round-1 aim frames showed shots played towards the far end or
  along a cushion, where the cue runs away under the chips or off the side; the aim frames
  (`scripts/shots/pool-v6-shots.ts` aim) now take the witness's first shot from the third on that the stage aims up the
  table from below the far quarter, clear of the side cushions (as the mockup's frame), so the cue comes towards the
  player.

- **R2-4. CLEARED! never behind RACK 7 OF 7** (found on the round-2 sheets at 375×667): when the replay's pocket is at
  the far end, CLEARED! now sits under the gold chip (y 92 or lower) instead of the juice words' usual floor (y 70).

### Round 2 checks (19 Dec 2026, on the final tree; three-pool-check unchanged, so not repeated 10×)

| Check | Result |
| --- | --- |
| three-pool-check | PASS 35150 (649740 ball placements through the new play camera, worst 1.33 px, every ball at least 0.90 px bigger a side) |
| pool-v6-check | PASS 33 of 33 |
| arcade-self-replay-check (pool, pool/v3, pool/v4, pool/v5, pool/v6 entries only) | PASS 40 of 40 each |
| arcade-play-check pool (`--url`, warm dev server) | PASS (frame 16.7 ms) |
| bottom-clearance-check pool (`--url`) | PASS (the same three notes: the power row ends 18 px into the 34 px home-bar zone) |
| arcade-device-bottom-check pool (`--url`) | PASS, all 6 configurations |
| arcade-fx-check | PASS 203385 |
| reveal-score-check | PASS |
| design-lint-check | PASS |
| tsc --noEmit | PASS, 0 errors |

arcade-play-check, bottom-clearance-check and arcade-device-bottom-check ran before R2-4 (a 2D overlay word's floor on
the win; they measure the play screen's layout and frame time, which it does not touch); the rest ran after it.

## poolRev 7 (19 Dec 2026, Joe's round-2 review: "the balls are bigger")

Joe: "the balls are bigger. Look only unless sizes are sim-side; if so, new poolRev stamp, every deal to 200, older
stamps replay exactly, art within 2 px of the bounds." The gap is sim-side (R2-2): the gallery's ball is 3.4 cm on its
1.27 m cloth, the sim's 8 px on its 326 px cloth is 3.1 cm. So **poolRev 7 = poolRev 6 with the sim ball at the
gallery's proportion**; fouls by level, zones, parts 140 / 10 / 30 / 20, clock, input and table unchanged.

- **The size: 2234 units = 8.7266 px** (poolRev 1–6: 2048 = 8 px). The target is 326 × 0.034 / 1.27 = 8.7276 px; the
  sim's positions and radii are integers in 1/256 px, so 2234 is the nearest value it can hold exactly (2235 would be
  8.7305). Contacts (2R), the cushion bounce and the cue ball's return spot use it (`poolBallRUnits(rev)`); the
  layouts keep their 8 px placing (the deal is not regenerated).
- **Bank: 59 layouts** (`poolBankV7.server.ts`, `bun scripts/pool-bank-v6.ts --rev=7`, `--check` rebuilds it byte for
  byte; the poolRev 6 bank also still rebuilds byte for byte). Of poolRev 6's 60 layouts, 1668979796 is left out: at the
  bigger ball the shot search finds no clear line for its opening shot (it found only one at 8 px). A wider search
  budget (30000) and an 8 px-line fallback were tried for it and failed; both were taken out again, so the poolRev 6
  output is unchanged. Every other layout's witness scores 200 at every level and on both sets through the server
  replay, with at least four positions.
- **Era pin `poolPreBigBall`** deals poolRev 6 from its bank exactly as before (`poolPreZones` still deals poolRev 5).
- **Legacy**: 40 poolRev 6 runs (16 Normal, 8 each at Easy, Hard and Expert; scores spread, positions held) recorded
  at 056e7ab49 in a separate worktree (`scripts/pool-v6-legacy-record.ts` → `scripts/fixtures/pool-v6-legacy.json`)
  replay to their stored scores and positions; read as poolRev 7 they do not.
- **Art**: each view takes the ball from the state's revision: the 3D view's ball height, drawn radius (sim × 1.15) and
  mesh scale (`pool3dBallR`, `pool3dDrawR`), the 2D renderer's ball, aim line and cushion bend, the effects' contact
  gap and jaw reach, and the HUD's clear bands. The 3D camera fit uses the poolRev 7 ball; its pose is unchanged (to 3
  decimals). The reveal's summary table (`poolSummary.renderer.ts`) keeps the 8 px ball (a still picture, not play).
- **On screen**: item 1 of the differences (390×844: 10.2 px against the mockup's 11.0; 375×667: 8.8 against 9.5).

### poolRev 7 checks (19 Dec 2026, run locally on the final tree)

| Check | Result |
| --- | --- |
| pool-v7-check (new) | PASS 34 of 34; repeat-check 10 of 10 |
| pool-v6-check | PASS 33 of 33; repeat-check 10 of 10 |
| three-pool-check | PASS 70511 (1,299,850 ball placements on every poolRev 6 and poolRev 7 witness; worst 1.45 px; every ball at least 0.90 px bigger a side); repeat-check 10 of 10 |
| pool-check | PASS 430 |
| pool-levels-check | PASS 50 |
| pool-overhaul-check | PASS 30 |
| arcade-standard-check | PASS 7368 |
| d6-normal-stamps-check | 13 of 141 fail, the same 13 as main (Free Cell, TriPeaks); pool's line passes |
| sports-demos-check | PASS 29 (pool row re-recorded) |
| arcade-self-replay-check | PASS (pool, pool/v3, v4, v5, v6 and v7 entries 40 of 40 each; 374 entries) |
| arcade-play-check pool (`--url`) | PASS (frame 16.7 ms) |
| bottom-clearance-check pool (`--url`) | PASS (the same three notes: the power row ends 18 px into the 34 px home-bar zone) |
| arcade-device-bottom-check pool (`--url`) | PASS, all 6 configurations |
| arcade-fx-check | PASS 203385 |
| reveal-score-check | PASS (1617 stored rows) |
| standard-live-check | PASS |
| arcade-score-bands-check | PASS 31821 |
| arcade-help-bands-check | PASS 380 |
| game-guide-check | PASS 366 |
| design-lint-check | PASS |
| d6-legacy-check | PASS 900 |
| replay-check | 19 of 14973 fail, the same 19 games as at 056e7ab49 (19 of 14949; none is pool) |
| ci-shards-check | PASS 3205 |
| tsc --noEmit | PASS |

## Checks run locally, round 1 (on this branch; "main" = /home/user/mainwt at bf811eed)

Each check by name; "held" = fails only on a check line held in `check-lines.md`, passes with it applied.

| Check | Result |
| --- | --- |
| pool-v6-check (new) | PASS; repeat-check 10 of 10 |
| three-pool-check (new) | PASS 35150 (worst 1.33 px); repeat-check 10 of 10; re-run after the last renderer change: PASS |
| arcade-self-replay-check (pool, pool/v3, pool/v4, pool/v5, pool/v6 entries only; the whole list timed out at 900 s on Curl Champ's run) | PASS 40 of 40 each |
| arcade-play-check pool (`--url`, warm dev server; re-run on the final tree) | PASS (frame 16.7 ms) |
| bottom-clearance-check pool (`--url`; re-run on the final tree) | PASS (note: the power row ends 18 px into the 34 px home-bar zone, inside the check's allowance) |
| arcade-device-bottom-check pool | PASS |
| arcade-fx-check | PASS 203385 (re-run after the last renderer change) |
| reveal-score-check | PASS (re-run after the last renderer change) |
| tsc --noEmit | PASS, 0 errors (final tree) |
| design-lint-check | PASS (final tree) |
| pool-levels-check, pool-overhaul-check, d6-legacy-check, score-row-check, game-guide-check, category-pool-check, empty-sports-runs-check, foul-line-check, difficulty-check, round-max-check, retirement-check, sports-sprites-check, skins-check, three-minigolf-check, three-curling-check, design-lint-check, ci-shards-check, sound-batch6-check, standard-live-check, arcade-help-bands-check, arcade-score-bands-check, level-clocks-check, results-addup-check, server-task-check, no-side-effect-imports-check, public-ids-check, cosmetic-redraws-check, sound-manifest-check, sound-retheme-check, intro-demo-check, cosmetics-withdrawn-check, customise-looks-db-check, skins-db-check, reveal-fold-check, home-today-check, desktop-fairness-check | PASS |
| pool-check | held: 1 of 430 fails (the stamp line); PASS with it |
| arcade-standard-check | held: pool's roster line; with it only Curl Champ's and Crazy Golf's held roster lines fail (2 of 7367) |
| d6-normal-stamps-check | held: 22 of 141; with pool's two lines 13, exactly main's 13 (freecell, tripeaks: fail on main too) |
| three-tilt-check | pre-approved line (follows from adding the view; the main session applies it); all PASS with it |
| sports-demos-check | held: 6 fail (3 pool, 3 Curl Champ's); 29 of 29 with the re-recorded rows |
| deal-identity-check | fails on main too (main 81 of 202; branch 87 of 206, pool adds its `poolPreZones` options line) |
| skins-replay-check, skins-default-check, d6-sports-levels-check, crazy-golf-demos-check | fail only on Curl Champ's or Crazy Golf's held lines (no pool line) |

