# Chroma Lines (`flow`)

Pattern · 75 s clock, 70 s on Expert · Easy, Normal, Hard, Expert · written for `flowRev` 5 and the signed December look

## 1. How to play

**Goal:** Join every colour pair and fill every square.

**Intro line:** Drag from a marble to its match.

**Controls**
- Drag from a marble to the other one of its colour. Let go and carry on from the loose end if you like.
- Cross another line only on a bridge, going straight over.
- An arrow square lets a line through one way. Draw from the plain marble to the ringed one.

**Score well**
- Fill as you go. Joining every pair is not enough if a square is empty.
- Leave bridges and arrow squares free for the colours that need them.
- Don't break a finished line. Each one costs 4 points, by drawing, Undo or Reset.
- A line you cross flashes a warning first. Move off at once and nothing is cut.

**Scoring:** Finish 150. Speed up to 30, all of it by 30 s on Normal. Clean lines 20, less 4 for each finished line you break. Not finished: up to 130 for joined pairs and the squares on their lines.

**Levels**
- Easy: 6 × 6, 5 or 6 pairs, no bridges or arrows.
- Normal: 9 × 9, one bridge and two arrow squares.
- Hard: 9 × 11, two bridges and two arrow squares.
- Expert: 9 × 13, two bridges, two arrow squares and less time.

**On a computer:** Draw with the mouse, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Help line "Each bead": the marbles carry no symbols now.
   - Old: "Each bead has its own symbol, so close colours are easy to tell apart."
   - New: none
2. Out of date: How line 4: the start is a plain marble. Only the end has a sign, its ring.
   - Old: "Arrows take a line from its bright start to its ringed end; a short line can block the only way in."
   - New: "Arrows take a line one way, from its plain marble to its ringed one; a short line can block the only way in."
3. How line 1: marbles, as on the screen.
   - Old: "Drag from a dot to its partner; hold on a finished line to cut it (it costs you)."
   - New: "Drag from a marble to its match. Hold on a finished line to cut it: that costs 4 points."
4. Intro line: the first thing to do, in the screen's words.
   - Old: "Drag between dots. Follow arrows."
   - New: "Drag from a marble to its match."

**Checked against:** `src/lib/duel/flow.ts` (`flowDrawStep`, breaks), the `flowRev` 5 levels and scorer; the look branch's `src/puzzles/flow.tsx`, `chromaLook.tsx` and `chromaArt.tsx`.

## 2. Intro demo

Normal deal, about 19 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Join | A thumb drags from one marble to the other of its colour. Then a second pair is joined | Join marbles of one colour | 4 |
| 2. Bridge | One line runs straight over the bridge, and another crosses it the other way | Lines cross only on a bridge | 4 |
| 3. Arrow | A line leaves a plain marble, follows the arrow and ends at the ringed marble | Follow the arrow to the ring | 4 |
| 4. Warning | A drag touches a finished line. It flashes, the thumb backs off and the line stays whole | Breaking a line costs points | 3 |
| 5. Fill | Cut to the last pair: its line winds through the empty squares and the board is full | Fill every square | 4 |

Hard and Expert add: more pairs and a second bridge. Neither needs a stage of its own.

**Needs:** a new recording on `flowRev` 5, played in clips. For stage 4 the thumb must back off within a quarter of a second, or the line is cut. Today's bundled demo has the right stamp and the old screen, and lasts 17 s.

## 3. Rules page lines (`docs/gameplay/games/flow.md`)

1. Keep: the plain marble is the start, and colour alone tells pairs apart.
   - Old: "**Agreed** · Keep walls, direction markers, full coverage and bridges with independent horizontal and vertical lanes. A one-way route runs from the bright start to the ringed end."
   - New: "**Agreed** · Keep walls, direction markers, full coverage and bridges with independent horizontal and vertical lanes. A one-way route runs from the plain marble to the ringed one. Colour alone tells the pairs apart: no symbols on the marbles."

## For Joe

Nothing.
