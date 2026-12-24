# Shikaku (`shikaku`)

Logic · 90 s clock (Hard and Expert 120 s) · Easy, Normal, Hard, Expert · written for `shikakuRev` 1 and the signed December look

## 1. How to play

**Goal:** Cut the grid into rectangles, one number each.

**Intro line:** Drag corner to corner.

**Controls**
- Drag corner to corner to draw a rectangle.
- Each number is its rectangle's size: a 6 covers 6 squares. The outline turns green when it fits.
- Cover every square. Tap a rectangle to take it off.

**Score well**
- Start with a number that only one rectangle fits.
- Before you draw, check that the numbers next to it still have room.
- Each different wrong rectangle costs 5 points, even if you take it off.
- A rectangle that breaks the rules is refused, and costs nothing.

**Scoring:** Finish 150. Speed up to 30, all of it within 45 s on Normal. No wrong rectangles 20, less 5 for each different one. Not finished: up to 130 for the share covered correctly, less wrong rectangles.

**Levels**
- Easy: 7 × 10, plenty of clear starts.
- Normal: 10 × 11, more shapes to compare.
- Hard: 10 × 13, more shapes that fit and fewer clear starts.
- Expert: 10 × 15, planned several rectangles ahead.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Levels". Easy is drawn 7 squares across and 10 down.
   - Old: "Levels: Easy is 10 × 7 with plenty of clear starts; Normal 10 × 11; Hard 10 × 13 with more shapes that fit and fewer clear starts; Expert 10 × 15, planned several rectangles ahead."
   - New: "Levels: Easy is 7 × 10 with plenty of clear starts; Normal 10 × 11; Hard 10 × 13 with more shapes that fit and fewer clear starts; Expert 10 × 15, planned several rectangles ahead."
2. Help line on the refused rectangle: missing, and players see the red outline often.
   - Old: none
   - New: "A red outline means the rectangle was refused: wrong size, not exactly one number, or over another one. It costs nothing."

**Checked against:** `src/lib/duel/logicDec22/shikakuRules.ts`, `grade.server.ts` (`shikakuDeeperGame`), `standard/logic.server.ts` (unfinished); the look branch's `src/puzzles/shikaku.tsx` (`shikakuTurns`, `onRelease`).

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Draw | A finger drags corner to corner over a number. The outline turns green at the right size, and the tile is laid | Drag corner to corner | 4 |
| 2. Refused | A drag covers too many squares for its number. The outline stays grey, flashes red and goes | The number is the size | 3 |
| 3. Leave room | A rectangle fits its number but takes the space the next number needs. It is tapped off and drawn the other way | Leave room for the next number | 6 |
| 4. Finish | Cut to the last two rectangles. The grid is full and the tiles turn over | Cover every square | 4 |

**Needs:** one new recording on `shikakuRev` 1, played in clips (the cut skips the middle of the board). There is no bundled demo today.

## 3. Rules page lines (`docs/gameplay/games/shikaku.md`)

1. Levels: Easy is drawn the long way up.
   - Old: "| **Agreed** | Easy | 10 × 7 | Plenty of immediately recognisable shapes. |"
   - New: "| **Agreed** | Easy | 10 × 7, drawn 7 across and 10 down | Plenty of immediately recognisable shapes. |"

## For Joe

- The rules page still leaves the cost of a wrong rectangle open. The game deals 5 points for each different one, never won back. Recommended: agree it as dealt.
