# Exact (`target`)

Number · 75 s clock (100 s on Hard, 120 s on Expert) · Easy, Normal, Hard, Expert · written for `exactParRev` 2 and the signed December look

## 1. How to play

**Goal:** Use the six numbers to make the target.

**Intro line:** Tap a number, a sign, then another number.

**Controls**
- Tap a number, a sign, then another number. The answer is picked, ready for your next step.
- Undo takes back one step. Clear brings all the numbers back.

**Score well**
- Use each number once at most. You don't have to use them all.
- Try to make a number that divides into the target, then multiply.
- Par beside the target is the fewest steps it takes. Match it for bonus points.
- Can't get there? Get close. Your nearest number counts when time runs out.

**Scoring:** Finish 150. Speed up to 30, all of it within 30 s (55 s on Hard, 88 s on Expert). Fewest steps up to 20. Not finished: up to 130 for how much of the sum you built, or how close you got.

**Levels**
- Easy: a two-digit target that two or three numbers make.
- Normal: a three-digit target that takes at least five of the numbers.
- Hard: two targets in a row in 100 s. The second needs all six numbers.
- Expert: three targets in a row in 120 s. The last needs all six, and they are all small.

**On a computer:** 1 to 6 pick a number, then + - * /. Z undoes, R clears, Enter ends the round with your closest number.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Lock in". The button is gone; the closest number is sent when time runs out.
   - Old: "Lock in your closest number once you have made a step; it turns gold when it can be used."
   - New: "At the buzzer the closest number you have made counts by itself."
2. Out of date: help line "Tap the chosen sign again". The button is called Clear.
   - Old: "Tap the chosen sign again to drop it. Undo takes a step back. Start again restores the rack."
   - New: "Tap the chosen sign again to drop it. Undo takes a step back. Clear brings all six numbers back."
3. Score, Speed: the "?" gives Normal's time at every level.
   - Old: "Speed: finish within 30 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 30 s (55 s on Hard, 88 s on Expert) for all of it, falling to 0 at the buzzer, up to 30."
4. How line 4: say where the par number is and what it means.
   - Old: "Par bonus: hit the target in the fewest steps it can be made in."
   - New: "Par beside the target is the fewest steps it can be made in. Match it for a bonus."

**Checked against:** `src/lib/duel/exactParRounds.ts` (targets, par, closeness, score); the look branch's `targetNumber.tsx` and `exactLook.tsx` (Undo and Clear only, answer in mint) and its notes in `docs/build-dec-2026/differences/target.md`.

## 2. Intro demo

Normal deal, about 17 s, then loops. It uses the fixed intro example: target 790, par 4, with 8, 50, 1, 2, 4 and 2.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. One step | A thumb taps 50, ×, 8. Both keys go grey and 400 appears in mint, already picked | Number, sign, number | 4 |
| 2. Carry on | It taps − and 4 for 396, then − and 1 for 395 | Keep going from your answer | 4 |
| 3. Not allowed | It taps ÷ and 2. 395 does not halve, so the step shakes and nothing is used | Whole numbers only | 4 |
| 4. Hit it | It taps 395, × and 2. The sum reads 790 and the target lights | Hit the target to finish | 5 |

**Needs:** one new recording on `exactParRev` 2 with the new look, one take. Today's saved demo is on `exactParRev` 2 but plays on the old screen, which still has Lock in. Hard and Expert add: more targets in a row, shown as dots by the target. They need no stage of their own.

## 3. Rules page lines (`docs/gameplay/games/target.md`)

None.

## For Joe

Nothing.
