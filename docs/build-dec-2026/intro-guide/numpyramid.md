# Integer Pyramid (`numpyramid`)

Number · 120 s clock · Easy, Normal, Hard, Expert · written for `depthRev` 4 and the signed December look

## 1. How to play

**Goal:** Make each brick the sum of the two below it.

**Intro line:** Drag a stone into an empty brick.

**Controls**
- Drag a stone to an empty brick: teal on top, orange below. A joined brick's dot shows which it takes.
- Drag a stone onto another to swap them, or double-tap it to put it back.
- Tap Check when every brick is filled.

**Score well**
- The two joined bricks are one stone. What fits in one pyramid must fit in the other.
- Start where only one number is missing from a sum.
- Some stones are spare, so don't expect to use them all.
- Moving stones is free. A failed Check costs 5 points.

**Scoring:** Finish 150. Speed up to 30, all of it within 75 s (90 s on Hard and Expert). Clean Checks 20, less 5 for each failed one. Not finished: up to 130 for stones in the right place.

**Levels**
- Easy: two pyramids of four rows, one joined brick, no spare stones.
- Normal: five rows and four rows, one joined brick, one spare stone in each tray.
- Hard: two joined bricks, and each pyramid gives you one of them.
- Expert: two joined bricks and one tray for both pyramids, with three spare stones.

**On a computer:** Enter is Check.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 1. Both pyramids start the same size, and the two arrows enlarge one.
   - Old: "Drag a stone from its tray into an empty brick. Tap the smaller pyramid to enlarge it."
   - New: "Drag a stone from its tray into an empty brick. Tap the arrows to enlarge a pyramid."
2. Out of date: help line "The letter on a linked brick". The letter is now a coloured dot.
   - Old: "The letter on a linked brick is the tray its stone comes from. Clearing it in either pyramid puts it back once."
   - New: "The dot on a linked brick has the colour of the tray its stone comes from. Clearing it in either pyramid puts it back once."
3. Out of date: intro goal. The screen has bricks.
   - Old: "Each cell is the sum of the two below."
   - New: "Make each brick the sum of the two below it."
4. Out of date: intro line, for the same reason.
   - Old: "Drag a tile into a cell."
   - New: "Drag a stone into an empty brick."
5. Score, Speed: the "?" gives Normal's time at every level.
   - Old: "Speed: finish within 75 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 75 s (90 s on Hard and Expert) for all of it, falling to 0 at the buzzer, up to 30."

**Checked against:** `src/lib/duel/pyramidPairs.ts` (links, trays, Check, levels, score); the look branch's `pyramidPairs.tsx` and `pyramidLook.tsx` (no Undo, arrows, dots, red edges) and its notes in `docs/build-dec-2026/differences/numpyramid.md`.

## 2. Intro demo

Normal deal, about 19 s, then loops. It uses the first pair of the fixed intro example.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Add up | In the top pyramid the bottom row shows 2 and 9 side by side. A thumb drags the teal 11 into the empty brick above them | Two bricks add to the one above | 4 |
| 2. Joined bricks | The orange 3 is dragged into the blue brick between 8 and 2. It fits under 11 and under 5, and the same 3 appears in the joined brick of the bottom pyramid | Joined bricks are one stone | 5 |
| 3. Check | Cut to all bricks filled, with the 7 and 8 in the bottom pyramid the wrong way round. Check is tapped, and the bricks of the sum that is wrong are edged in red | A failed Check costs points | 4 |
| 4. Swap | The 8 is dragged onto the 7 and they swap. Check is tapped, both pyramids pass and the second pair comes | Drag one onto another to swap | 6 |

**Needs:** one new recording on `depthRev` 4 with the new look, played in clips (a cut before stage 3). Today's saved demo is on `depthRev` 4 but plays on the old screen, which still has an Undo button. Hard and Expert add: a second joined pair (pink), and on Expert one shared tray. Neither needs a stage of its own.

### On `depthRev 5` (26 Dec 2026)

This replaces the table above; recorded in `scripts/staged-demos/games/numpyramid.ts`.

| What the demo does | Caption |
|---|---|
| 17 is dragged above 8 and 9 | Two bricks add to the one above |
| 18 is dragged to a joined brick and shows in both pyramids | Joined bricks share one stone |
| Check with 7 and 11 the wrong way round | A failed Check costs points |
| The two are swapped and Check passes | Drag one onto another to swap |

## 3. Rules page lines (`docs/gameplay/games/numpyramid.md`)

1. Controls: both pyramids now show alike and the arrows enlarge one.
   - Old: "**Trial** · 120 seconds. Play four pyramids as two pairs. Drag stones, swap two entries or double-tap to return one. Tap the smaller pyramid to enlarge it."
   - New: "**Trial** · 120 seconds. Play four pyramids as two pairs. Drag stones, swap two entries or double-tap to return one. Both pyramids show alike; tap the arrows to enlarge one, and tap the smaller one to swap them. Check is the only button; there is no Undo."

## For Joe

Nothing.
