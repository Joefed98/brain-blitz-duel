# Turntable (`rings`)

Pattern · 60 s clock · Easy, Normal, Hard, Expert · written for `ringsRev` 6 and the signed December look

## 1. How to play

**Goal:** Turn the rings until every jewel meets its mark.

**Intro line:** Tap a ring, then turn it left or right.

**Controls**
- Tap a ring. Two turn buttons appear beside it. Tap one to turn the ring a step.
- The rings it touches turn the other way. They light up blue.
- Undo gives the last turn back. Reset gives them all back.

**Score well**
- Match each jewel to the arrowhead of its colour outside the ring.
- Every turn moves the neighbours too, so plan which ring to leave till last.
- A small ring marked ×2 swings twice as far each step.
- Use few turns. Par on the screen is the fewest.

**Scoring:** Finish 150. Speed up to 30, all of it by 25 s. Turns up to 20, all of it at the fewest and nothing at twice that. Not finished: up to 130 for how many fewer turns your rings still need.

**Levels**
- Easy: 3 big rings, 3 turns at best. The white arrows hint which way to turn.
- Normal: 4 rings, one of them small, 4 turns at best.
- Hard: 5 rings, two of them small, 6 turns at best.
- Expert: 6 rings, two small and one locked, 8 turns at best. Only its neighbour moves the locked ring.

**On a computer:** 1 to 6 pick a ring, the left and right arrows turn it, Z or Backspace undoes, R resets.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 1: the buttons are two arrows beside the ring, without words.
   - Old: "Tap a ring, then turn it with Left or Right."
   - New: "Tap a ring, then turn it with the two arrows beside it."
2. Out of date: How line 2: nothing is dashed now. The neighbours light up blue.
   - Old: "Only the rings it touches (dashed) turn, the other way."
   - New: "Only the rings it touches (lit blue) turn, the other way."
3. Out of date: Help line "Levels": the hint is the white arrows on the neighbours, and "pinion" is not a plain word.
   - Old: "Levels: Easy is 3 big rings in a zigzag, par 3, with a hint on the picked ring; Normal 4 rings with one pinion, par 4; Hard 5 rings, branched, with two pinions, par 6; Expert 6 rings, two pinions and a locked ring only its neighbours move, par 8."
   - New: "Levels: Easy is 3 big rings, par 3, and the white arrows hint which way to turn; Normal 4 rings with one small one, par 4; Hard 5 rings with two small ones, par 6; Expert 6 rings, two small ones and a locked ring only its neighbour moves, par 8."
4. How line 3: says what the player sees.
   - Old: "A small pinion turns twice as far."
   - New: "A small ring marked ×2 turns twice as far."
5. Intro line: shorter than how line 1.
   - Old: none
   - New: "Tap a ring, then turn it left or right."

The intro picture's caption in `src/puzzles/rotatingRings.tsx` also says "(dashed)". It should say "(lit blue)".

**Checked against:** `src/lib/duel/ringsGear.ts` and its scorer; the look branch's `TurntableStage.tsx` and `TurntableBoard.tsx`.

## 2. Intro demo

A fixed example on Normal's four rings, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Pick | A thumb taps the bottom ring. It glows gold, and two turn buttons appear beside it | Tap a ring, then a turn button | 3 |
| 2. Neighbours | The ring above glows blue. A tap on a turn button turns the bottom ring a step and the blue one a step the other way. The rest stay still | Blue rings turn the other way | 5 |
| 3. Small ring | A thumb picks the small ×2 ring and turns it. It swings a quarter, its two neighbours half as far | Small rings turn twice as far | 4 |
| 4. Line up | Two more turns bring every jewel to the arrowhead of its colour, and the round is won | Every jewel to its own mark | 5 |

Hard and Expert add: a locked ring on Expert, with a padlock. It needs a short stage there: a tap on it does nothing, then a turn of the ring it touches moves it.

**Needs:** a new recording on `ringsRev` 6, in one take, on a new fixed Normal example that needs 4 turns. Today's still example uses Easy's three rings, and there is no bundled demo.

## 3. Rules page lines (`docs/gameplay/games/rings.md`)

None.

## For Joe

Nothing.
