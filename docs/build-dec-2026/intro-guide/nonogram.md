# Mosaic (`nonogram`)

Logic · 120 s clock (Easy 90 s, Expert 100 s) · Easy, Normal, Hard, Expert · written for `mosaicRev` 1 and the signed December look

## 1. How to play

**Goal:** Fill the squares the numbers describe to reveal the picture.

**Intro line:** Tap or drag to fill squares.

**Controls**
- Each number is a run of filled squares, in order along its row or column, with a gap between runs.
- Tap or drag to fill squares. Tap a filled square again for a ×.
- Press Cross to mark empty squares with a ×. Crosses are only your notes.

**Score well**
- Start with the big runs: a 6 in a row of 8 always covers the middle four squares.
- A line’s numbers dim when it matches. Red numbers mean too much is filled.
- Cross the gaps in a finished line, then read the lines that cut through it.
- Every different wrong square costs points, even if you undo it. A × never does.

**Scoring:** Finish 150. Speed up to 30, all of it within 60 s (Expert 65 s). No wrong squares 20, less 2 for each different one. Not finished: up to 130 for the share of the picture filled, less 5 for each wrong square left.

**Levels**
- Easy: 5 × 5. A matched line crosses its own gaps.
- Normal: 8 × 8.
- Hard: 9 × 11.
- Expert: 9 × 14. You must read several lines together.

**On a computer:** arrows to move, Space to fill, cross or clear, hold Space with the arrows to paint.

**Lines that change in the app** (`src/lib/duel/logicDec22/text.ts`)

None: today's lines are right.

**Checked against:** `src/lib/duel/logicDec22/mosaicRules.ts`, `grade.server.ts` (`mosaicDrawnGame`); the look branch's `src/puzzles/nonogram.tsx` and its look sheets (Fill, Cross, Undo, Reset, dimmed and red numbers, "Lines" count).

## 2. Intro demo

Normal deal (the fixed example), about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Fill | A finger drags down the second column, marked 8. Eight tiles fill, its number dims and the count reads "Lines 1 / 16" | 8 means eight in a row | 4 |
| 2. Runs | In the top row, marked 2 1, one tile is there already. It taps the square beside it, then the last square. The numbers dim | 2 1: two, a gap, then one | 4 |
| 3. Cross | It presses Cross and drags over the row's empty squares: a × lands on each | Cross marks the gaps | 4 |
| 4. Picture | Cut to the last tile, with Fill pressed: the last line matches and the picture comes to life | Match every line to finish | 5 |

Hard and Expert add: nothing new to do, only bigger grids. On Easy, stage 3 is done for the player.

**Needs:** one new recording on `mosaicRev` 1, cut into clips. The bundled demo (`bundledDemos/nonogram.json`) is this same deal on today's rules, but it was made on the old screen layout and shows a plain solve, with no Cross.

## 3. Rules page lines (`docs/gameplay/games/nonogram.md`)

None.

## For Joe

Nothing.
