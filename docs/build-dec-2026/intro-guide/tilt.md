# Tilt (`tilt`)

Strategy · 90 s clock · Easy, Normal, Hard, Expert · written for `tiltRev` 15 and the signed December look

## 1. How to play

**Goal:** Roll each marble into the cup of its colour.

**Intro line:** Drag the dial to lean the table.

**Controls**
- Drag on the round dial under the table. The table leans that way and the marbles roll.
- Drag further to lean more. Let go and the table goes level.
- Roll over the purple key to open the purple gate.

**Score well**
- Lean a little and often. A hard lean is difficult to stop.
- Ease off before a hole or a turn, and more so on ice.
- A marble that falls in a hole goes back to its start, so go wide where you can.
- Get every marble home before the time on the table's top edge runs out.

**Scoring:** Mazes up to 170, an equal share for each maze and part of one for the maze you are on. Times up to 30, an equal share for each maze done before the time on the table runs out.

**Levels**
- Easy: 3 mazes, one marble, keys and gates, no holes or ice.
- Normal: 3 mazes with ice and holes. An amber marble joins on the third.
- Hard: 4 tighter mazes, two with a green plate. Rest a marble on it to hold the green gate open.
- Expert: 4 bigger mazes, two marbles in each, a key gate and a plate gate, ice and more holes.

**On a computer:** hold the arrows or WASD, two at once for a diagonal. Short taps lean gently.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: the maze's time is on the table's top edge now.
   - Old: "Par: every maze has a par time, the same for everyone. The seconds left to it show top right; get every marble home before it runs out."
   - New: "Maze time: every maze has its own time, the same for everyone. It counts down on the top edge of the table; get every marble home before it runs out."
2. Out of date: how line 2 is Normal's figure at every level. Hard and Expert have 4 mazes.
   - Old: "Keys open gates; 3 mazes in 90 seconds."
   - New: "Keys open gates; do every maze in 90 seconds."
3. Out of date: how line 3 is wrong on Easy, which has one marble throughout.
   - Old: "Two marbles roll at once, each to its cup."
   - New: "Two marbles, on some mazes, roll at once: blue to the blue cup, amber to the amber cup."
4. How line 1: the pad looks like a round dial now.
   - Old: "Drag the pad to lean the table."
   - New: "Drag the dial to lean the table. Further leans it more."
5. Score text: no "par" on the screen.
   - Old: "Par times: an equal share for each maze finished within its par time, up to 30."
   - New: "Maze times: an equal share for each maze finished before its own time runs out, up to 30."

**Checked against:** `src/lib/arcade/tilt.ts`, `src/puzzles/tilt.tsx`; the look branch's `tiltTable.ts` and `tiltTable.renderer.ts` (dial, time on the frame, purple gate, green plate).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Lean | A thumb drags the dial to the right. The table leans and the blue marble rolls. The thumb lets go and the table levels | Drag the dial to lean the table | 4 |
| 2. Key | The marble rolls over the purple key and the purple gate opens | A key opens its gate | 4 |
| 3. Hole | A small lean takes the marble slowly past a hole, over ice, and it is eased off before the turn | Lean gently near a hole | 5 |
| 4. Home | On the third maze both marbles roll at once, blue into the blue cup and amber into the amber cup | Each marble to its own cup | 5 |

Hard and Expert add: the green plate. It needs its own stage of 5 s at those levels: one marble rests on the plate, the green gate opens and the other goes through. Caption: "Rest a marble to hold the gate".

**Needs:** a new recording on `tiltRev` 15, in clips from mazes 1, 2 and 3, and one Hard clip. Show a thumb mark on the dial.

## 3. Rules page lines (`docs/gameplay/games/tilt.md`)

None.

## For Joe

Nothing.
