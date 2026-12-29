# Kakuro (`kakuro`)

Number · 120 s clock · Easy, Normal, Hard, Expert · written for `kakuroRev` 4 and the signed December look

## 1. How to play

**Goal:** Make every run add up to its clue.

**Intro line:** Tap a square, then a number.

**Controls**
- Tap a square, then a number key. The next empty square is picked for you.
- Tap a green clue to see which numbers can make it.
- The pencil key turns notes on and off. The arrow key clears a square.

**Score well**
- A number can't appear twice in the same run.
- A gold count on a key is how many of that number are left to place. Use every one.
- A key with a line through it is not in the grid at all.
- If a run turns pink, a number in it breaks a rule and has cost you 5 points.

**Scoring:** Finish 150. Speed up to 30, all of it within 60 s (77 s on Expert). Accuracy 20, less 5 for each number that breaks a rule, even if you clear it. Not finished: up to 130 for squares filled right, less those filled wrong.

**Levels**
- Easy: 5 by 5. One number is missing from the grid.
- Normal: 6 by 6. One number is missing and one is used exactly once.
- Hard: 7 across, 6 down. Two numbers appear only once or twice.
- Expert: 7 by 7. Three numbers are limited, and the clue lists don't rule out the used-up ones.

**On a computer:** 1 to 9 enter, the arrows or WASD move, Backspace clears, P is the pencil.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "A broken run". It now turns pink, squares and all.
   - Old: "A broken run shows its clue in red with a thin red outline."
   - New: "A broken run turns pink, with its clue."
2. Out of date: how line 4. The key shows a pencil.
   - Old: "Use Notes to try digits without entering them."
   - New: "Use the pencil key to try digits without entering them."
3. Out of date: help line "A used-up digit". The clear key shows an arrow.
   - Old: "A used-up digit turns grey. Tap its key to see where yours went; Clear gives the copy back."
   - New: "A used-up digit turns grey. Tap its key to see where yours went; clearing a square gives the copy back."
4. Score, Speed: the "?" gives Normal's time at every level, and Expert's is 77 s.
   - Old: "Speed: finish within 60 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 60 s (77 s on Expert) for all of it, falling to 0 at the buzzer, up to 30."
5. Goal: the squares are cream now, and the short intro goal already says it better.
   - Old: "Fill the white squares so every run adds to its clue."
   - New: "Make every run add up to its clue."
6. Help line, missing: tapping a clue is not mentioned anywhere.
   - Old: none
   - New: "Tap a clue to see the sets of digits that can make it."

**Checked against:** `src/lib/duel/kakuroSupply.ts`, `src/lib/duel/kakuro.ts` (supply, mistakes, levels, score); the look branch's `src/puzzles/kakuro.tsx` and its `kakuroLook.tsx` (keys, pink run, gold counts).

## 2. Intro demo

Normal deal, about 19 s, then loops. It uses the fixed intro example, a 6 by 6 grid with no 5 and a single 8.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Fill a run | A thumb taps the first square of the top run (clue 10), then 1. The next square is picked, then 9: 1 + 9 makes 10 | Tap a square, then a number | 4 |
| 2. Clue help | A thumb taps the clue 14 (two squares): the sets that can make it show, with 5 + 9 struck out because the grid has no 5 | Tap a clue to see its sets | 4 |
| 3. Limited number | In that run it enters 8, then 6. The gold count on the 8 key drops from 1 to 0 and the key goes grey | Gold count: how many are left | 5 |
| 4. A mistake | A second clip starts from the empty grid and enters 9 in the first square. The run down from clue 7 turns pink, then the arrow key clears it | Pink means it can't work | 4 |
| 5. Notes | The pencil key turns mint and two small numbers go into a square | Pencil in a guess for free | 2 |

**Needs:** one new recording on `kakuroRev` 4 with the new look, played in clips (a cut before stage 4). Today's saved demo is on `kakuroRev` 4 but plays on the old screen and only fills the grid.

## 3. Rules page lines (`docs/gameplay/games/kakuro.md`)

1. Keep, Clues: the signed look turns the run pink.
   - Old: "**Agreed** · **Clues** — Tap a clue to view possible digit combinations. A repeated digit or a run that can no longer reach its sum marks the affected clue and run in red. Keep the green clue grid and cream entry squares."
   - New: "**Agreed** · **Clues** — Tap a clue to view possible digit combinations. A repeated digit or a run that can no longer reach its sum turns the affected clue and its squares pink. Keep the green clue grid and cream entry squares."

## For Joe

Nothing.
