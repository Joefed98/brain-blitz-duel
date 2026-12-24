# Downhill (`downhill`)

Sports · 120 s clock · Easy, Normal, Hard, Expert · written for `downhillRev` 3 and the signed December look

## 1. How to play

**Goal:** Ski through the gates to the finish, fast.

**Intro line:** Drag to lean, swipe down to push, hold to tuck.

**Controls**
- Drag left or right to lean and steer. Bring your finger back to run straight.
- Swipe down for a push, as the two blue rings meet round your boots.
- Hold your finger still to tuck down and go faster.

**Score well**
- Pass between both poles of every gate. Each one you miss adds 2 seconds.
- Lean early and gently. Hard turns cost speed.
- Tuck on the straight parts. A gentle lean keeps the tuck; a hard one stands you up.
- Push only when running straight. It does nothing in a turn.

**Scoring:** Course 150 for reaching the finish; not finished: up to 149 for how far down you got. Time up to 50: all of it at the target time, then 2 less for each second.

**Levels**
- Easy: 40 wide gates, evenly spaced.
- Normal: 48 narrower gates, some close together, on faster skis.
- Hard: 54 narrower gates, with more close runs.
- Expert: 60 of the narrowest gates, on the fastest skis.

**On a computer:** Left and Right to lean, Up or Space to push, hold Down to tuck.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Tilt": the button is a round phone icon now, with no word.
   - Old: "Tilt: tap TILT to steer by tilting the phone; your finger still pushes and tucks."
   - New: "Tilt: tap the round phone icon, top right, to steer by tilting the phone; your finger still pushes and tucks."
2. Out of date: help line "Splits": the arch shows one gap, against your own best if you have one and the target time if not.
   - Old: "Splits: a third and two thirds of the way down you see how far you are ahead of or behind par, and your own best."
   - New: "Splits: two arches on the way down show your time and how far ahead or behind you are: against your best run on this phone, or against the target time if you have none."
3. How line 2: says which rings and where.
   - Old: "Swipe down as the rings meet to push."
   - New: "Swipe down as the two blue rings meet round your boots to push."
4. Intro line: shorter.
   - Old: "Drag to lean; swipe down to push, hold still to tuck."
   - New: "Drag to lean, swipe down to push, hold to tuck."

**Checked against:** `src/lib/arcade/downhill.ts` (`DOWNHILL_LEVELS_V3`, `DH3_TUCK_LEAN`), `downhillBest.ts`; the look branch's `downhill3.renderer.ts` and `src/puzzles/downhill.tsx`.

## 2. Intro demo

Normal deal, about 18 s, then loops. The screen has no words, so the demo teaches all three moves. Draw a thumb mark with its trail.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Lean | A thumb drags left, then right: he carves through two gates and snow flies | Drag to lean through gates | 5 |
| 2. Push | The skis run flat and the blue rings close. As they meet the thumb swipes down and he shoots forward | Swipe down as the rings meet | 4 |
| 3. Tuck | On a steep straight the thumb rests: he folds down and speeds up, then a gentle lean keeps him tucked through a gate | Hold still to go faster | 5 |
| 4. A miss | He leans too late and slides past a gate | A missed gate adds 2 seconds | 4 |

Hard and Expert add: more close gates only. They need no stage of their own.

**Needs:** new clips on `downhillRev` 3. The thumb mark is drawn for the demo only. Record after the final 3D Captain lands, or the clips will show the old one. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/downhill.md`)

None.

## For Joe

Nothing.
