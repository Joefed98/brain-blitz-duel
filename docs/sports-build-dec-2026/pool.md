# Cue Ball: the signed Sports redesign (gallery #715 round 3), built Dec 2026

Branch `claude/affectionate-davinci-bqok2k` (after Curl Champ and Crazy Golf). Rules, parts and proofs in full:
`docs/arcade-standard/pool.md` "poolRev 6". Check lines held for Joe: `docs/sports-build-dec-2026/check-lines.md`
"Cue Ball (poolRev 6)".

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
  `THREE_VIEWS`): a procedural port of the mockup's hall: the table tilted 30° from the player's end (fov 40, fitted to
  the arena slot so the far rail sits under the HUD row and the near cushion stays on screen), worsted cloth with a faint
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

Each at 390×844 and 375×667, the signed mockup (`/home/user/gallery715`, #715 round 3; the foul from round 2) beside
the 3D view and the 2D fallback. Captured with `scripts/shots/pool-v6-shots.ts` (dev warp to the scene; the bursts on
Playwright's virtual clock, one 200 ms step a frame, so the 3D view's slow software GL keeps the round's timing).

- `pool-aim-<size>.png`: aim and the HUD (set chip, SHOT, the line to the ghost ball, POWER 62 %, the spin ball).
- `pool-foul-<size>.png`: the foul chip (−5 at Normal).
- `pool-position-<size>.png`: the signature, the zone while aiming and POSITION! (no round-3 mockup frame).
- `pool-win-strip-<size>.png`: the mockup's slow-mo strip over the build's 3D and 2D strips, from the black's strike.
- `pool-win-<size>.png`: the win (slow-mo drop; CLEARED!, RACK 7 OF 7, RUN BANKED).
- `pool-loss-<size>.png`: the loss on time (TIME · n LEFT, the dim, RUN BANKED · time up).
- `pool-levels-<size>.png`: Easy, Normal, Hard and Expert aiming in 3D and 2D.


## Every difference from the mockup

1. **3D framing**: the mockup's table fills the width with the side pockets on the screen's edges; the build's 3D
   table is a little narrower and steeper (fitted so the far rail sits under the HUD row and the near cushion stays on
   screen at both sizes), so a band of rail and floor shows under the near cushion.
2. **Controls at the finishes**: the mockup's win and loss hide POWER and the spin ball (RUN BANKED sits on the floor
   where they were); the build keeps the footer (POWER 0 %) and puts RUN BANKED over the near rail (3D) or the near
   cushion (2D) (decision 16).
3. **Footer**: the mockup overlays POWER and the spin ball on the floor of the scene; the build's sit in the footer
   row below the arena (decision 9). The power fill is green to amber at 62 % (the mockup's runs on to red).
4. **The last shot**: the mockup's strip pots the 14 (a stripe); the build's is always the black (the rule). The
   replay's timing differs: the build strikes, rolls, holds 1.2 s at the contact while the camera moves, then drops
   the black in slow motion (the mockup: 0.4 s, 1.0 s, 2.0 s, 3.0 s, 3.9 s, 6.2 s); the push-in ends a little further
   from the cue ball than the mockup's 6.2 s frame. After the drop the black can be seen sitting in the pocket's jaw in
   the 3D and 2D views (the mockup's pocket is empty).
5. **Win words**: the build adds CLEARED! and the gold RACK 7 OF 7 chip (the brief's finish words) that the mockup's
   strip does not show; the mockup's score counts up 152 → 182 in the header, which is PR #760's.
6. **Loss dim**: the build dims the balls still to pot and the rest of the table a little (strongly in 2D); the
   mockup's loss table is undimmed.
7. **Foul chip**: the mockup's (round 2) is "FOUL · SCRATCH −5"; the build's scratch reads "SCRATCH −5 S" (the cost is
   the clock, decision 4); the other fouls read "FOUL · THEIR BALL FIRST −5" etc. at the same place.
8. **2D fallback**: poolRev 4's top-down table art with the signed HUD, not the mockup's tilted hall.
9. **Header**: today's shared header (an underline before the score, the green bar); the mockup's is PR #760's.
10. **The zone and POSITION!** have no round-3 mockup frame (the signature was signed in words): a gold disc and ring on
    the cloth and a gold ring on its ball.
11. Juice words and chips move to stay whole and off the balls (a chip moves down the table, RUN BANKED up, a word in
    from the edge), so they are not always at the mockup's exact place.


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

## Checks run locally (on this branch; "main" = /home/user/mainwt at bf811eed)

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

