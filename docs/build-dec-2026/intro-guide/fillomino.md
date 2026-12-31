# Regions (`fillomino`)

Logic · 90 s clock (Hard and Expert 120 s) · Easy, Normal, Hard, Expert · `fillominoRev` 5 and the signed December look

## 1. How to play

**Goal:** Fill the grid so each number is the size of its region.

**Intro line:** Pick a number, then tap or drag through squares.

**Controls**
- Pick a number at the bottom, then tap or drag through squares. Four joined squares of 4 make a region.
- Squares with the same badge hold the same number, but in different regions.
- Two regions of the same size never share an edge. Touching at a corner is fine.

**Score well**
- Start with numbers that have only one way to grow.
- Use the badges: once one square is known, its partner is too.
- A gold line means the size is right. The place may still be wrong.
- A stroke that turns anything red costs five points. Undo keeps the charge. Restoring a stroke after Reset is free.

**Scoring:** Finish 150. Speed up to 30, all of it within 45 s on Easy and Normal, 78 s on Hard, 88 s on Expert. Clean fill 20, less 5 for each stroke that turns something red. Not finished: up to 130 for right squares less wrong ones.

**Levels**
- Easy: 6 × 6, one pair of badges, with one of its numbers given.
- Normal: 7 × 7, two pairs.
- Hard: 8 × 8, three pairs with no number given in them.
- Expert: 8 × 8, fewer starting numbers, two pairs and one set of three.

**On a computer:** arrows to move, 1 to 9 to pick a number, Space or Enter to place it, Backspace for the eraser.

**Lines that change in the app** (`src/lib/duel/agreed/regions.ts`)

1. Out of date: how line 2. One link shows an "=" badge; only boards with more links use shapes.
   - Old: "Squares with the same shape hold the same number, in different regions."
   - New: "Squares with the same badge hold the same number, in different regions."
2. Out of date: the Speed line gives Normal's time at every level. Hard is 78 s and Expert 88 s.
   - Old: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer (Hard 78 s, Expert 88 s), up to 30."
3. Help line "Gold": gold is now a line round the region.
   - Old: "Gold means a region is the right size, not that it is in the right place."
   - New: "A gold line means a region is the right size, not that it is in the right place."
4. Goal: says the same with no letter N to work out.
   - Old: "A region of N squares holds the number N in every square."
   - New: "Fill the grid so each number is the size of its region."
5. Intro goal: the same words as the goal.
   - Old: "A region of N squares holds the number N."
   - New: "Fill the grid so each number is the size of its region."
6. Intro line: dragging is the quick way.
   - Old: "Pick a number, then tap squares."
   - New: "Pick a number, then tap or drag through squares."

**Checked against:** `src/lib/duel/agreed/regions.ts` (levels, red strokes), `regions.server.ts` (`gradeRegionsAgreed`), `regionLinks.ts`; the look branch's `src/puzzles/fillomino.tsx`, `RegionBoard.tsx` and `regionLinkMarks.tsx` (badges, gold line).

## 2. Intro demo

Normal deal (the fixed example), about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Fill | A finger picks 3, then drags along the top row through the given 3 and the blank on each side. The three squares get a gold line | A 3 fills three squares | 4 |
| 2. Too big | It taps the blank square below the right-hand one with 3 still picked: four squares of 3 turn red. Undo puts it back | Too big turns red | 4 |
| 3. Badges | The circle on the bottom right 6 and the circle on a blank near the top left pulse. It picks 6 and taps the blank | Same badge, same number | 4 |
| 4. Finish | Cut to the last few squares: one drag fills them, the last gold line closes and the board wins | Fill every square to win | 5 |

Hard and Expert add: nothing new to do. Expert's set of three badges works like a pair and needs no stage of its own.

**Needs:** one new recording on `fillominoRev` 4, cut into clips (the middle of the solve is skipped). The badges' pulse in stage 3 is drawn over the demo only. No demo is bundled with the app.

## 3. Rules page lines (`docs/gameplay/games/fillomino.md`)

1. Add, feedback: the look shows matching badges, with "=" when there is one link and shapes when there are several. No "4 = ?" line is on the play screen.
   - Old: "**Agreed** · Show matching symbols, a visible equality and a red conflict when equality or separation becomes impossible. Gold means the local size fits. Rivals see completed region counts only."
   - New: "**Agreed** · Show a matching badge on linked squares, "=" with one link and a shape for each link with several, and turn it red when equality or separation becomes impossible. A gold line means the local size fits. Rivals see completed region counts only."

## For Joe

Nothing.
