# Trail (`trail`)

Logic · 75 s clock (Easy 60 s, Hard 90 s, Expert 110 s) · Easy, Normal, Hard, Expert · written for `trailRev` 2 (26 December 2026) and the signed December look

## 1. How to play

**Goal:** Draw one path through every square and match each count.

**Intro line:** Tap next to the path’s end, or drag from it.

**Controls**
- Start at 1. Tap a square next to the path's end, or drag from the end. Diagonals count.
- Reach every fixed number on its own step: 8 must be your 8th square.
- Crossing a dashed line adds 1 to the count of the region you leave and the one you enter.

**Score well**
- Every count above the board must be green at the end. Red means one crossing too many.
- Spend crossings carefully from the first step: early on, two ways can look fine and only the counts tell them apart.
- A region that needs 1 crossing holds the start or the end of the path. Fill it in one visit.
- Drag just over a dashed line to see both counts change. Lift there and nothing is spent.
- Turning back costs 4 points once, however far you go. Take back every square you doubt in one go.

**Scoring:** Finish 150. Speed up to 30, all of it within 40 s on Normal. Clean path 20, less 4 each time you turn back. Not finished: up to 130 for squares right, less wrong ones.

**Levels**
- Easy: 5 × 5, 2 regions, 7 fixed numbers.
- Normal: 5 × 5, 3 regions, 6 fixed numbers. One region needs a single crossing.
- Hard: 6 × 6, 4 regions, 9 fixed numbers.
- Expert: 6 × 6, 4 uneven regions, 8 fixed numbers, one count shown as ?.

**On a computer:** Click or drag. Z or Backspace to undo, R to reset.

**Lines that changed for `trailRev` 1** (`src/lib/duel/instructions.ts`; the words now are `src/lib/duel/puzzlesB/trail.ts`)

1. Out of date: the short intro goal. It leaves out the counts, and only Normal ends at 36.
   - Old: "One path from 1 to 36 through every square."
   - New: "Draw one path through every square and match each count."
2. Goal: the same words, short enough for one glance.
   - Old: "Draw one path from 1 through every square, crossing each region’s line exactly as often as its count."
   - New: "Draw one path through every square and match each count."
3. Intro line: dragging is the quicker way and was left out.
   - Old: "Tap next to the path’s end."
   - New: "Tap next to the path’s end, or drag from it."

**Checked against:** `src/lib/duel/trail.ts` (`trTapPath`, `trSquaresTakenBack`, `trComplete`), `logicDec22/trailRules.ts`, `grade.server.ts` (`trailCrossingsGame`); the look branch's `src/puzzles/trail.tsx` and `logicC/TrailBoard.tsx`.

## 2. Intro demo

Normal deal, about 21 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Draw | A finger drags from 1 through the first region, one step slanting, and lands on fixed numbers on their own step | Drag from 1, slants count too | 4 |
| 2. Cross | The finger holds just over a dashed line: both counts show what they would be. It goes on, and a white dot marks the crossing | A crossing counts for both regions | 4 |
| 3. Too many | The path steps back into the region it left, which allows one crossing, and its count turns red | Red: one crossing too many | 3 |
| 4. Go back | Undo is tapped twice: the red goes, and the two squares are one charge | Going back costs once, however far | 3 |
| 5. Finish | Cut to the last squares. The path fills them and ends on 25, every count green, and light runs back along it | Fill it all, every count green | 5 |

Hard and Expert add: a bigger grid, more regions, and a count shown as ? on Expert. None needs a stage of its own.

**Needs:** one recording on `trailRev` 2, played in clips (the cut skips the middle of the path). There is no bundled demo.

## 3. Rules page lines (`docs/gameplay/games/trail.md`; `trailRev` 1, kept as the record)

1. Keep: the path is gold from the first step in the signed look.
   - Old: "**Agreed** · **Presentation** — Retain the stone tiles, distinctive fixed numbers, glowing path and ring at its end. The completed path turns gold."
   - New: "**Agreed** · **Presentation** — Matte tiles in a colour for each region, cream stones for the fixed numbers and a glowing gold path with its step number at the end. On completion a pulse of light runs back along the path."
2. Scoring: the full speed times dealt at each level.
   - Old: "| **Agreed** | Speed | 30 | Full credit within **Trial** 60 seconds under the gallery plan. |"
   - New: "| **Agreed** | Speed | 30 | Full credit within **Trial** 60 seconds on Easy and Normal, 79 on Hard and 103 on Expert. |"

## For Joe

Nothing.
