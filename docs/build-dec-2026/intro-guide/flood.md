# Colour Flood (`flood`)

Logic · 60 s clock (Expert 75 s) · Easy, Normal, Hard, Expert · written for `floodRev` 4 (two corners, with the lock from Normal) and the signed December look

## 1. How to play

**Goal:** Flood the whole board from two corners.

**Intro line:** Tap paints to spread colour from both corners.

**Controls**
- Row A paints the top left corner. Row B paints the bottom right.
- Tap a colour: that corner turns it and takes in every touching patch of the same colour.
- When the two corners touch they join, and one row paints everything.

**Score well**
- Pick the colour that touches the most, or that opens up a big patch next.
- The colour the other corner holds is locked. Change that corner to free it.
- A colour that touches nothing still uses a move. A locked one, or the one you hold, does not.
- Par is the fewest moves. You get 6 more, then the round ends.

**Scoring:** Finish 150. Speed up to 30, all of it within 30 s (Expert 40 s). Moves 20 at par, falling to 0 at 6 over. Not finished: up to 130 for how much you flooded, how few moves took nothing, and how early.

**Levels**
- Easy: 10 × 10, 4 colours, nothing locked.
- Normal: 10 × 14, 5 colours, the other corner's colour is locked.
- Hard: 10 × 17, 6 colours, small patches with narrow links.
- Expert: 10 × 24, 6 colours, stones that never flood. Touching corners join only when you tap the paint marked Join.

**On a computer:** 1 to 6 for the top row, Q to Y for the bottom row.

**Lines that change in the app** (`src/lib/duel/agreed/flood.ts`)

1. Out of date: help line "Levels:", its last sentence. The whole board always shows now, so there is nothing to drag.
   - Old: "Levels: Easy is 10 × 10 in four colours with nothing locked, 60 seconds; Normal 10 × 14 in five, 60 seconds; Hard 10 × 17 in six with narrow links, 60 seconds; Expert 10 × 24 in six with stones the paint never covers and the matching join, 75 seconds. Drag a tall board to look around it."
   - New: "Levels: Easy is 10 × 10 in four colours with nothing locked, 60 seconds; Normal 10 × 14 in five, 60 seconds; Hard 10 × 17 in six with narrow links, 60 seconds; Expert 10 × 24 in six with stones the paint never covers and the matching join, 75 seconds."
2. Out of date: the Speed line gives Normal's time at every level. Expert is 40 s.
   - Old: "Speed: finish within 30 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 30 s for all of it, falling to 0 at the buzzer (Expert 40 s), up to 30."
3. How line 1: the corners and their rows now carry the letters A and B.
   - Old: "Tap a colour in a front’s own row to repaint it; it takes in touching patches of that colour."
   - New: "Tap a colour in row A for the top left corner or row B for the bottom right. It takes in touching patches of that colour."
4. How line 2: "corner" in place of "front", and it says how to free the colour.
   - Old: "The other front’s colour is locked, so choose which corner uses it."
   - New: "The colour the other corner holds is locked. Change that corner to free it."
5. How line 3: the same word again.
   - Old: "When the fronts touch, they join, and one row paints the whole flood."
   - New: "When the corners touch, they join, and one row paints the whole flood."
6. Intro line: there is none, so the intro shows the long first how line.
   - Old: none
   - New: "Tap paints to spread colour from both corners."

**Checked against:** `src/lib/duel/agreed/flood.ts` (levels, move limit), `floodFronts.ts` (lock, join, refusals), `flood.server.ts` (`gradeFloodAgreed`); the look branch's `src/puzzles/colourFlood.tsx` (`WideStage`: rows A and B, padlock, Join, whole board shown).

## 2. Intro demo

Normal deal (the fixed example, par 11), about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Paint | A finger taps blue in row B. The bottom right corner turns blue and takes in the blue squares it touches. The count goes to 1 | Tap a colour to spread it | 3 |
| 2. Lock | In row A the padlock has moved from mint to blue. It taps blue: the pot shakes, no move is used. It taps mint: the top left corner spreads | Locked: the other corner has it | 4 |
| 3. Join | Seven more taps in row A, about one a second. On the last, magenta, the corners touch and join, and row A goes | Touching corners join | 7 |
| 4. Flood | Two taps in the one row left, orange then blue, fill the board on move 11 of 17, at par | Fill it in the fewest moves | 4 |

Hard and Expert add: Expert's join and stones need a stage of their own: the corners touch, white dots run along the shared edge, the paint marked Join is tapped and the two become one.

**Needs:** one new recording on `floodRev` 4, one take. The bundled demo (`bundledDemos/flood.json`) is this same deal on today's rules, but it was made on the old screen layout and shows a plain solve, with no locked tap.

## 3. Rules page lines (`docs/gameplay/games/flood.md`)

1. Controls: the whole board fits on the screen at every level, so there is no panning.
   - Old: "**Trial** · 60 seconds on Normal. Use one labelled row of paint pots per front. Tap or click a pot to grow that corner. Pan the large board without painting."
   - New: "**Trial** · 60 seconds on Normal. Use one labelled row of paint pots per front, A above the board and B below it. Tap or click a pot to grow that corner. The whole board shows at every level."

## For Joe

- The version to test is what is dealt: two corners, locked from Normal, matching join on Expert. Keep it or drop to the fallback without the lock? Recommend keeping it until players have tried it; this text and stage 2 change only if the lock goes.
