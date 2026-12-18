# Top Bins (`freekick`): first gallery

Sports. Coming back in 3D with a drawn shot, a keeper who reads you and a short-pass option (Joe's decision, 18 Dec
2026). Proposed on a new stamp (`freekickRev` 8); rev 1 to 7 rounds replay and score exactly as today
(`docs/arcade-standard/freekick.md`).

[Contact sheet 390 × 844](sheet-390x844.png) · [Contact sheet 375 × 667](sheet-375x667.png) · [8 s clip](clip.mp4) ·
frames in [390x844/](390x844/) and [375x667/](375x667/)

## What exists today

rev 6 (rev 7 on level deals): ten kicks, 90 s. A drawn stroke and power bar; the stroke's shape picks curl, drive or
dip; wind on a flag; a keeper leaning one way; a wall of 3 to 5 that jumps on some kicks; a gold corner hoop. Parts:
Goals 120, Targets 40, Skill shots 30, Five in a row 10. Drawn in 2D behind the ball (night stadium, red-shirt wall,
yellow keeper). Kept: the ten kicks, the drawn stroke, the jumping wall, the wind, the hoop and the whole look. New: 3D,
the line is the whole path (no power bar), a keeper who reads your last goal, and the short pass to a runner.

## Rules

- Ten kicks, 90 s, each from a seeded spot, the same for every player in a room.
- **Draw the shot**: drag from the ball. The line you draw is the path the ball takes: its bend is the curl, its length
  the power. A short line drops before the goal; a long one flies over. The line shows white as you draw, gold in flight.
- **The wall**: 3 to 5 players 9.15 m out. On seeded kicks it jumps as the ball arrives: a low drive goes under it.
- **The keeper reads your last kick**: he starts leaning toward the side of your last goal (shown above him: "Keeper
  reads right"). Beating him means changing sides or going where he can't reach.
- **Direct shot or short pass**: before each kick choose. Direct: draw the shot from the spot. Short pass: the ball is
  squared to a runner and a gold ring closes on him; draw the strike, and it is struck first time as he meets the ring.
  The angle changes (round the wall's end), but the strike only counts if it is timed on his run.
- **Top bins**: the gold hoop in a top corner. Through the hoop and in is a top bin.

Every rule is integer and on the sim tick (CLAUDE.md rule 1): the path is sampled from the drawn line at release, the
runner's run and the ring are functions of the kick's tick.

## Controls (phone)

The controls bar holds a two-way Direct shot | Short pass switch (44 px targets) and one line of hint: "Draw from the
ball: bend it to curl, longer is harder", or on a pass "Square it, then draw the strike as he meets the ring". The coach
on the first kick (frame 01) shows the stroke. Computer: drag the same way; Tab switches Direct and Pass.

## Scoring (200)

| Part            |     Max | How it pays                                      |
| --------------- | ------: | ------------------------------------------------ |
| Goals (core)    |     100 | straight line, full at 8 goals                   |
| Top bins        |      40 | 10 a goal through the hoop, up to 4              |
| Under the wall  |      20 | 5 a goal under a jumping wall, up to 4           |
| Pass and strike |      25 | 5 a goal from a timed first-time strike, up to 5 |
| Five in a row   |      15 | 15 for five goals in a row, once                 |
| **Total**       | **200** |                                                  |

A top bin, an under-the-wall goal or a pass goal also counts in the core, so a feature never costs core. No input
scores 0. To be proved: a flawless run (eight goals, four top bins, four under the wall, five pass goals, five in a row)
reaches 200 on every dealt deal through the server replay (Joe's standing rule), before any build is approved.

## The signature mechanic

**The drawn line is the shot.** No meter: you draw where the ball goes, bending it round the wall's end and into the top
corner. The keeper reading your last goal turns ten kicks into a duel: score the same way twice and he is there.

## Levels

| Level  | What it adds                                                                                                   |
| ------ | -------------------------------------------------------------------------------------------------------------- |
| Easy   | A wall of three that never jumps late; a big hoop; a slow keeper who doesn't read; still air                   |
| Normal | A wall of four that jumps on some kicks; the keeper leans the way your last goal went                          |
| Hard   | Rain (less curl, a skidding bounce); a wall of five with one late jumper; the keeper reads your last two kicks |
| Expert | Wind on the flags; a smaller hoop; a defender closing the runner on a short pass; a keeper who feints one way  |

Each step adds a thing to read (a late jumper, a two-kick read, a defender, a feint), not only a quicker keeper.

## Joe's eight points

1. **Easy to learn, hard to master**: draw a line; mastery is curl and length against a jumping wall and a reading keeper.
2. **Mechanically distinctive**: the line is the path, and the keeper remembers you. The pass and first-time strike is a
   second way to shoot no other Joulz game has.
3. **Skill not luck**: the same line always gives the same flight; the wall's jump and the keeper's read are seeded and shown.
4. **Harder levels add complexity**: rain changes the ball, a late jumper, a defender on the runner, a feinting keeper.
5. **Satisfying to improve at**: a curler into the top bin through the hoop is the shot people will want to repeat.
6. **Replayable**: a new spot, wall and wind each kick; the keeper's read makes your own choices part of the puzzle.
7. **Visually distinctive yet Joulz**: a floodlit 3D stadium; Joulz chips for kick, goals and the read; gold only for the
   hoop, the timing ring and the score.
8. **Competitively engaging**: direct or pass is a real choice each kick; the tenth kick for five in a row is the moment.

## Risks

- A drawn path is precise to show but fiddly on a small phone: the line needs a fixed scale (finger length to metres)
  and smoothing, and Joe's device test.
- The keeper reading your last goal could feel like the game punishing success; it must be shown before the kick
  (it is: "Keeper reads right") and beatable by the other side every time.
- The pass's timing ring must be generous on Normal, or the pass becomes a trap nobody picks.
- 3D on low-end phones: the 2D renderer stays as the fallback (docs/three-engine.md).
- Score proof: Expert's defender and feint must still allow a 200 on every dealt deal.
- Looks close to any football free-kick game; the drawn path and the keeper's read have to carry its identity.

## Look

Night stadium under roof floodlights, two tiers of fans, LED boards behind the goal, a striped pitch. The wall in red
and white, the keeper in yellow, the runner in navy, the gold hoop in the top corner. Win: the tenth kick curls through
the hoop, the net bulges, sparks and the boards flash gold. Loss: the keeper reads it and holds the last kick, the
stadium dims under a red edge. The reveal is the goal mouth with every kick marked where it crossed the line.

The pictures are three.js scenes drawn live in headless Chromium (the gallery's `source/`), not the build.

## Round 2 (Joe's notes, 18 Dec 2026)

Joe: the goal was small and far, the bottom half empty grass, and it looked like any free-kick game.

What changed:

- **Camera.** Low and close behind the ball, on a long lens (2.6 m up, 10 m behind the ball, field of view 24° tall,
  19° short), framed so the goal spans the width. The goal, keeper and wall now fill the top of the world; the ball sits
  in the bottom third and the drawn line runs up from it. Round 1 was 5.4 m up and 14 m back.
- **The keeper's read is in the world.** A cyan ghost of the dive he has guessed hangs in the goal on that side, with a
  cyan arrow and a lit wedge on the turf. On Expert the feint shows as his body leaning one way and his ghost the other.
  In the loss he lands exactly on his ghost.
- **The wall's jump shows on the turf.** Each man who leaves the ground lights a cyan ring under his boots, growing with
  the jump; Hard's late jumper's ring is orange.
- **The gold hoop is a made object.** A thicker rim with studs, a faint gold veil inside, bracket arms to the post and
  the bar, and its own warm light. It flares on the win.
- **Short pass re-staged** for the closer camera: the pass spot, runner and defender moved into frame.
- **Reveal.** The goal mouth from just behind the penalty spot, so the posts span the width and the marks read.

Still open:

- The goal is 3 to 1 wide on a portrait screen. Filling the width caps how tall it can be, so the crowd still fills
  the band above the bar.
- On short-pass kicks the runner is big and close in the left foreground, and he can cover part of the wall.
- The ghost dive is a design proposal. The keeper's read already exists as a lean in the rules, but drawing his guess
  this plainly may make him too easy to beat. Joe to judge on a device.

## Signed off (Joe, 18 Dec 2026)

Joe signed off this gallery after round 2. These rules apply when the game is built (in a new session):

- **Finish edges:** gold for every win, red for every loss. The family-colour win edge is dropped.
- **Reveal strip:** the score shows "of 200" under the number (stacked), so the longest tier word ("Supercharged") fits
  beside a full-size Breakdown at 375 (`reveal-strip-proof.png` in the gallery root).
- **Build fix:** on short-pass kicks the runner must never cover the wall; place the runner and camera so every wall player stays in view.
