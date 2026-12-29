# Box Six (`sudoku`)

Logic · 120 s clock · Easy, Normal, Hard, Expert · written for `sudokuRev` 3 and the signed December look

## 1. How to play

**Goal:** Fill the grid with 1 to 6 so every cage adds to its sum.

**Intro line:** Tap a square, then a number.

**Controls**
- Tap a square, then a number. Tap Clear to empty it.
- Use 1 to 6 once in each row, column and box.
- Each outlined cage adds up to the small number in its corner, with no digit twice.

**Score well**
- Start with small cages: a 3 in two squares is 1 and 2, an 11 is 5 and 6.
- Every row, column and box adds up to 21, so its cages can tell you the square left over.
- The count at the top shows the chosen cage's total so far and its sum.
- Not sure? Use Pencil. Notes are free, but each different wrong digit costs 5 points for good.

**Scoring:** Finish 150. Speed up to 30, all of it within 70 s on Normal. No wrong digits 20, less 5 for each different one. Not finished: up to 130 for squares right, less 5 for each wrong digit left.

**Levels**
- Easy: 8 digits given, cages of 2 or 3. A digit leaves the pad once all six are placed.
- Normal: 3 digits given, cages of 2 to 4.
- Hard: 1 digit given, cages of 2 to 4.
- Expert: no digits given, cages of 2 to 5. Mistakes show only when you press Check.

**On a computer:** Arrows to move, 1 to 6 to enter, Backspace to clear, P for Pencil.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 3. The cage lines are solid now, and the sum is printed in the corner with no tab.
   - Old: "Each dashed cage adds up to the sum on its tab, no digit twice."
   - New: "Each outlined cage adds up to the small number in its corner, no digit twice."
2. Out of date: help line on the chosen cage. Only the square is highlighted now, and the total is in the count at the top.
   - Old: "The square’s cage turns teal, with its running sum shown."
   - New: "The count at the top shows the chosen square’s cage: its total so far and its sum."
3. Goal: shorter, and it says what the player does.
   - Old: "1 to 6 once in every row, column and box; each cage adds to its sum."
   - New: "Fill the grid with 1 to 6 so every cage adds to its sum."

**Checked against:** `src/lib/duel/logicDec22/boxRules.ts`, `killerSudokuLevels.ts`, `grade.server.ts` (`boxVariedGame`); the look branch's `src/puzzles/killerSudoku.tsx` and `killer.css`.

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Fill | A cage of 10 already shows a 4. Its empty square is tapped, then 6. The count at the top reaches 10 / 10 | Tap a square, then a number | 4 |
| 2. Small cages | A cage of 3 in two squares takes 1 and 2. The 2 already in one row settles which goes where | 3 in two squares is 1 and 2 | 5 |
| 3. A clash | A digit already in the row is entered. Both turn red, and Clear is tapped | Once in each row, column and box | 4 |
| 4. Finish | Cut to the last square. The digit goes in and the cages light up one after another | Every cage adds to its sum | 4 |

Hard and Expert add: the Check button on Expert, which needs its own stage there (3 s): Check is tapped and a clash shows red for a moment, caption "Check shows your mistakes".

**Needs:** a new recording on `sudokuRev` 3, played in clips. The bundled demo is on this stamp, but it was recorded on the old screen, so its taps no longer land on the right squares and keys. Its board is the one described above.

## 3. Rules page lines (`docs/gameplay/games/sudoku.md`)

1. Controls: no gold tick on a finished cage, and the outlines are solid, as signed.
   - Old: "**Agreed** · **Entry and feedback** — Select a square, then enter a digit from the number pad. Keep fixed starting digits, remaining digit counters, Pencil, Clear, dashed cage outlines, totals and current cage progress. A completed correct cage gets a gold tick. Pencil marks are free and do not count as entries."
   - New: "**Agreed** · **Entry and feedback** — Select a square, then enter a digit from the number pad. Keep fixed starting digits, remaining digit counters, Pencil, Clear, solid cage outlines, totals and current cage progress. A completed correct cage greys its total, with no tick. Pencil marks are free and do not count as entries."
2. Controls: missing, Expert's Check. Add under the line above.
   - Old: none
   - New: "**Agreed** · Clashing digits and broken cages show red at once on Easy, Normal and Hard. On Expert they show only for a moment after Check is pressed."

## For Joe

Nothing.
