# Skid (`iceslide`)

Pattern · 90 s clock, 100 s on Hard and Expert · Easy, Normal, Hard, Expert · written for `slideRev` 6 and the signed December look

## 1. How to play

**Goal:** Slide the ball to the gold exit.

**Intro line:** Swipe to slide until something stops you.

**Controls**
- Swipe to slide. The ball keeps going until a block or the edge stops it.
- Arrow tiles turn the ball. A portal sends it to the portal of the same shape and colour.
- Undo gives the last slide back and mends its ice. Reset gives them all back.

**Score well**
- Cracked ice breaks after one crossing and leaves a hole. Save it for when you need it.
- A hole sends you back to the start and mends the ice. The slide still counts unless you undo it.
- Work back from the exit: find the block that lets you stop in line with it.
- Use few slides. Par on the screen is the fewest.

**Scoring:** Finish 150. Speed up to 30, all of it by 30 s on Normal. Slides up to 20, all of it at the fewest and nothing at twice that. Not finished: up to 130 for how much closer you got.

**Levels**
- Easy: 8 × 8, only blocks to stop you.
- Normal: 12 × 12, with one square of cracked ice, a pair of portals, holes and an arrow tile.
- Hard: 12 × 12, with more cracked ice, holes and arrow tiles.
- Expert: 11 × 13, with two pairs of portals and the most cracked ice and holes.

**On a computer:** Arrows or WASD to slide, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 1: the arrow pad is gone.
   - Old: "Swipe or tap an arrow to slide until something stops you."
   - New: "Swipe to slide until something stops you."
2. Out of date: Intro line.
   - Old: "Swipe or tap arrows to slide."
   - New: "Swipe to slide until something stops you."
3. Out of date: Help line "Arrow pad or swipe": there is no pad to choose.
   - Old: "Arrow pad or swipe: choose in the game menu (⋮) or Settings → Game controls."
   - New: none
4. Out of date: Score, speed: it gives Normal's time at every level.
   - Old: "Speed: finish within 30 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 30 s for all of it, falling to 0 at the buzzer (Easy 20 s, Hard 41 s, Expert 50 s), up to 30."
5. Help line "Speed by level": the Score text now has the times. Keep only the clocks.
   - Old: "Speed by level: full within 20 s on Easy, 41 s on Hard and 50 s on Expert (both 100 s clocks)."
   - New: "The clock is 90 seconds on Easy and Normal, 100 seconds on Hard and Expert."

**Checked against:** the `slideRev` 6 rules, deals and scorer in `src/lib/duel/`; the look branch's Skid stage and `skidLook.tsx` (24 px swipe, one slide a swipe).

## 2. Intro demo

Normal deal, about 18 s, then loops. The screen shows no arrows, so the demo teaches the swipe: show a trail for each one.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Slide | A swipe sends the ball across the ice until a block stops it. A second swipe sends it down | Swipe to slide till you stop | 4 |
| 2. Tiles | Clips: the ball runs over an arrow tile and turns, then enters a portal and leaves by its twin | Arrows turn you, portals carry you | 5 |
| 3. Thin ice | The ball crosses the cracked square. It breaks behind the ball and becomes a hole | Cracked ice breaks once | 3 |
| 4. Fall | A swipe runs the ball into a hole. It is back at the start and the ice is whole again | A hole sends you to the start | 3 |
| 5. Exit | Cut to the last slide: the ball runs into the gold exit | Reach the gold exit | 3 |

Hard and Expert add: more of the same. Nothing needs a stage of its own.

**Needs:** a new recording on `slideRev` 6, played in clips, because the Normal example takes 15 slides at best. Record a separate fall for stage 4. Today's bundled demo has the right stamp, but it taps the arrow pad that is gone.

## 3. Rules page lines (`docs/gameplay/games/iceslide.md`)

1. Controls: no direction buttons are drawn.
   - Old: "**Trial** · 90 seconds on Normal. Swipe, click directions or use arrow keys. A slide continues until stopped."
   - New: "**Trial** · 90 seconds on Normal. Swipe, or use the arrow keys on a computer. No direction buttons are drawn. A slide continues until stopped."
2. Levels, Hard: missing, its longer clock.
   - Old: "| **Trial** | Hard | A forced turn and competing return routes |"
   - New: "| **Trial** | Hard | A forced turn and competing return routes, 100 s |"
3. Levels, Expert: missing, its longer clock.
   - Old: "| **Trial** | Expert | A portal and fragile corridor whose order matters |"
   - New: "| **Trial** | Expert | A portal and fragile corridor whose order matters, 100 s |"

## For Joe

Nothing.
