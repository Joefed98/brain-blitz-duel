# Turntable (`rings`)

Pattern · 60 s clock · Easy, Normal, Hard, Expert · written for `ringsRev` 7 (26 December 2026) and the signed December look

## 1. How to play

**Goal:** Turn the rings until every jewel meets its mark.

**Intro line:** Tap a ring. Hold an arrow to look, let go to turn.

**Controls**
- Tap a ring. Two turn arrows appear beside it. Hold one to see where every jewel it moves would land.
- Let go to turn the ring a step. Slide off the arrow to change your mind. A quick tap turns at once.
- The rings it touches turn the other way. They light up blue.
- Undo gives the last turn back. Reset gives them all back.

**Score well**
- Looking is free. An empty setting ringed in gold means that jewel would land on its mark.
- Match each jewel to the arrowhead of its colour outside the ring.
- Every turn moves the neighbours too, so plan which ring to leave till last.
- A small ring marked ×2 swings twice as far each step.
- Use few turns. Par on the screen is the fewest.

**Scoring:** Finish 150. Speed up to 30, all of it by 25 s. Turns up to 20, all of it at the fewest and nothing at twice that. Not finished: up to 130 for how many fewer turns your rings still need.

**Levels**
- Each level has three or four ways its rings can be joined, one a round.
- Easy: 3 rings, up to one of them small, 3 turns at best. The white arrows hint which way to turn.
- Normal: 4 rings, one of them small, 4 turns at best.
- Hard: 5 rings, two of them small, 6 turns at best.
- Expert: 6 rings, two small and one locked, 8 turns at best. Only the rings it touches move the locked ring.

**On a computer:** 1 to 6 pick a ring, hold the left or right arrow key to look and let go to turn, Z or Backspace undoes, R resets.

**Lines that changed for `ringsRev` 6** (`src/lib/duel/instructions.ts`)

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

The fixed example: Normal's train of a small ring with three big ones round it, 4 turns at best, about 22 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Pick | A thumb taps the red ring. It glows gold, and two turn arrows appear beside it | Tap a ring | 3 |
| 2. Look | The thumb holds an arrow: an empty setting shows where the red and orange jewels would land | Hold an arrow to see the turn | 3 |
| 3. Turn | The thumb lifts and both rings turn there | Let go to turn it | 2 |
| 4. Change | The small ring is picked, an arrow held, then the thumb slides off: nothing turns | Slide off to change your mind | 3 |
| 5. Small ring | The other arrow is held and let go. The small ring swings a quarter, its three neighbours half as far | Small rings turn twice as far | 3 |
| 6. Line up | Two more turns, each with its gold settings first, bring every jewel to its mark | Gold means it lands on its mark | 7 |

Hard and Expert add: a locked ring on Expert, with a padlock. It needs a short stage there: a tap on it does nothing, then a turn of the ring it touches moves it.

**Recorded** on `ringsRev` 7 (`scripts/staged-demos/games/rings.ts`), in one take.

## 3. Rules page lines (`docs/gameplay/games/rings.md`)

None.

## For Joe

Nothing.
