# Topsy-Turvy (`gravity`)

Pattern · 120 s clock · Easy, Normal, Hard, Expert · written for `gravityRev` 10 and the signed December look

## 1. How to play

**Goal:** Tilt the tray until every marble is in its own cup.

**Intro line:** Swipe to tilt. Every marble rolls.

**Controls**
- Swipe up, down, left or right to tilt the tray. Every loose marble rolls until something stops it.
- A marble drops into the cup of its own colour as it rolls over it, and then blocks the way.
- Undo gives the last tilt back. Reset gives back this board's tilts.

**Score well**
- Watch all the marbles, not one. Every tilt moves them all.
- The middle of a striped wall is a marble's colour. Send that marble home and the wall turns.
- Before you fill a cup, check that it won't block a marble still to come.
- Use few tilts. Par on the screen is the fewest.

**Scoring:** Finish 150. Speed up to 30, all of it by 40 s on Normal. Tilts up to 20, all of it at the fewest and nothing at one and a half times that. Not finished: up to 130 for marbles home, less for wasted tilts.

**Levels**
- Easy: 2 boards of 3 marbles. Nothing turns.
- Normal: 3 boards of 6 marbles, each with a turning wall.
- Hard: 3 boards of 7 marbles. Some marbles turn the whole tray.
- Expert: 3 boards of 8 marbles, with turning walls and turning trays.

**On a computer:** Arrows or WASD to tilt, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 1: the arrow pad is gone, and the balls are marbles.
   - Old: "Swipe or use the arrows to tilt the board. Every ball rolls until something stops it."
   - New: "Swipe to tilt the tray. Every marble rolls until something stops it."
2. Out of date: How line 3: no ring marks the cup now. The wall's middle carries the colour.
   - Old: "A dashed ring is a switch: fill it and the striped wall turns to its dashed outline."
   - New: "The striped wall’s middle is a marble’s colour: send that marble home and the wall turns to its dashed outline."
3. Out of date: Help line "A ring with a solid arrow": the sign is a plate on the tray's edge.
   - Old: "A ring with a solid arrow turns the whole tray, and the balls roll down on their own."
   - New: "A plate on the tray’s edge has an arrow in a marble’s colour: send that marble home and the whole tray turns that way. Loose marbles then roll down on their own."
4. Out of date: Help line "Several switches": the home cups are under the tray now.
   - Old: "Several switches on one roll: the wall turns first, then each tray turn in the order of the balls at the top."
   - New: "Several switches on one roll: the wall turns first, then each tray turn in the order of the cups under the tray."
5. Out of date: Help line "Arrows or a joystick": there is no pad to choose.
   - Old: "Arrows or a joystick: choose in the game menu (⋮) or Settings → Game controls."
   - New: none
6. Out of date: Intro line.
   - Old: "Swipe or use the arrows."
   - New: "Swipe to tilt. Every marble rolls."
7. How line 2: marbles and cups, as on the screen.
   - Old: "A ball drops home as it rolls over its own colour’s hole, and then blocks the others."
   - New: "A marble drops home as it rolls over its own colour’s cup, and then blocks the others."
8. Help line "If a ball is in the way": the same words.
   - Old: "If a ball is in the way, the wall pulses and turns after the first roll that leaves its path clear."
   - New: "If a marble is in the way, the wall pulses and turns after the first roll that leaves its path clear."
9. How line 4: the same words.
   - Old: "Fewest tilts (par, shown on screen) score a bonus. The balls’ own rolls aren’t counted."
   - New: "Fewest tilts (par, shown on screen) score a bonus. The marbles’ own rolls aren’t counted."
10. Help line "Levels": the same words.
   - Old: "Levels: Easy is two boards of 3 balls with no switches; Normal three of 6 with a turning wall; Hard three of 7 with tray turns; Expert three of 8 with both."
   - New: "Levels: Easy is two boards of 3 marbles with no switches; Normal three of 6 with a turning wall; Hard three of 7 with tray turns; Expert three of 8 with both."
11. Goal: the same words. The short goal ("Tilt every ball into its own hole.") takes this line too.
   - Old: "Tilt to roll every ball into its own hole, board after board."
   - New: "Tilt the tray until every marble is in its own cup."

The Score text also says "balls" twice; change both to "marbles".

**Checked against:** `src/lib/duel/topsy.ts`, the `gravityRev` 10 deals and scorer; the look branch's `src/puzzles/gravityMaze.tsx`, `topsyLook.tsx` and `topsyPaint.ts`.

## 2. Intro demo

Normal deal, about 17 s, then loops. The screen shows no arrows, so the demo teaches the swipe: show a trail for each one.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Tilt | A swipe tilts the tray and all six marbles roll until they stop. A second swipe rolls them another way | Swipe to roll every marble | 4 |
| 2. Home | A marble rolls over a cup of another colour, then drops into its own. The next marble stops against it | Same colour, it drops in | 4 |
| 3. The wall | The marble that matches the striped wall's middle drops home, and the wall turns to its dashed outline | This marble turns the wall | 5 |
| 4. Clear | The last marbles roll home in two tilts and the next board slides in | Get them all home | 4 |

Hard and Expert add: plates that turn the whole tray. This needs its own stage at those levels, in place of stage 3 on Hard: the marble that matches the plate's arrow drops home, the tray turns, and the loose marbles roll down on their own.

**Needs:** one new recording on `gravityRev` 10, played in clips. Today's bundled demo has the right stamp, but it taps the arrow pad that is gone.

## 3. Rules page lines (`docs/gameplay/games/gravity.md`)

1. Controls: colour only, as Joe decided, and no arrows on the screen.
   - Old: "**Agreed** · **Board and controls** — Keep the 10 × 10 three-dimensional tray, stone obstacles, marked glass marbles and matching cups. Swipe or use the directional controls to tilt up, down, left or right. Every loose marble rolls until it reaches an edge, an obstacle or another marble."
   - New: "**Agreed** · **Board and controls** — Keep the 10 × 10 three-dimensional tray, stone obstacles, glass marbles and matching cups. Colour alone matches a marble to its cup: no patterns or marks on either. Swipe to tilt up, down, left or right, or use the arrow keys on a computer. No arrow pad is drawn. Every loose marble rolls until it reaches an edge, an obstacle or another marble."
2. Change, wall switches: the wall carries the sign, not the cup.
   - Old: "**Agreed** · **Wall switches** — Mark the switch cup with a dashed ring and turn arrow. Show a striped three-square wall, its central pivot and a dashed outline of its next position. Once the triggering roll settles, the wall turns 90 degrees. If a marble occupies its path, pulse the waiting wall and turn it at the end of the first roll that leaves the path clear. A filled switch stays filled."
   - New: "**Agreed** · **Wall switches** — Show a striped three-square wall and a dashed outline of its next position. Its central pivot is the colour of the marble that works it; the cup has no mark of its own. Once the triggering roll settles, the wall turns 90 degrees. If a marble occupies its path, pulse the waiting wall and turn it at the end of the first roll that leaves the path clear. A filled switch stays filled."
3. Change, gravity switches: says where the arrow is.
   - Old: "**Agreed** · **Gravity switches** — Show a clockwise or anticlockwise arrow before activation. When the matching marble fills the cup and the roll settles, rotate the entire tray 90 degrees in the indicated direction. All loose marbles then roll towards the bottom of the screen under gravity. Locked marbles stay in their cups and move with the tray. The rotation and automatic roll cost no additional tilt."
   - New: "**Agreed** · **Gravity switches** — Show a clockwise or anticlockwise arrow on a plate at the tray’s edge before activation, in the colour of the marble that works it. When the matching marble fills its cup and the roll settles, rotate the entire tray 90 degrees in the indicated direction. All loose marbles then roll towards the bottom of the screen under gravity. Locked marbles stay in their cups and move with the tray. The rotation and automatic roll cost no additional tilt."

## For Joe

Nothing.
