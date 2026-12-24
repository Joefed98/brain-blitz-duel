# Flightpath (`bullseye`)

Sports · 60 s clock · Easy, Normal, Hard, Expert · written for `bullRev` 11 and the signed December look

## 1. How to play

**Goal:** Shoot arrows into the middle of the target.

**Intro line:** Pull down to draw, lift to shoot.

**Controls**
- Pull your finger down to draw the bow. Lift it to shoot.
- Move your finger to aim once the bow is drawn.
- Hold still at full draw: the sight steadies while the blue strip on the bow runs down.

**Score well**
- Draw fully. A short pull flies slower and lands low.
- Shoot before the blue strip runs out. After that the sight shakes more and more.
- Aim to one side for the wind. The two orange flags show which way and how strong.
- Take your time: 12 arrows in 60 seconds is 5 seconds each.

**Scoring:** Arrow total up to 180: each arrow's ring, 0 to 10, counts one and a half times. Inner tens up to 20: 2 more for each arrow in the X, the small ring in the middle. Time out: you keep what you scored.

**Levels**
- Easy: steady for 2.5 s, no wind, a still target.
- Normal: steady for 2 s. Wind, gusts and a sliding target come in one set at a time.
- Hard: steady for 1.5 s, new wind each arrow, sliding targets, the last set further away.
- Expert: steady for 1 s, gusts all through, a target that slides and bobs, two sets further away.

**On a computer:** hold Space to draw, arrows to aim, let go to shoot.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Your breath": the ring is now a blue strip on the bow.
   - Old: "Your breath: held still at full draw, the cyan ring runs and the sway drops to a third. Hold on after it runs out and the sway keeps growing, so let go inside it."
   - New: "Your breath: held still at full draw, the blue strip on the bow runs down and the sway drops to a third. Hold on after it runs out and the sway keeps growing, so let go before then."
2. Out of date: help line "Twelve arrows": no set summary is shown any more.
   - Old: "Twelve arrows in four sets of three, 60 seconds. After each set you see its rings out of 30, its X count and how close the arrows are. An arrow already shot when time runs out still counts."
   - New: "Twelve arrows in four sets of three, 60 seconds. An arrow already shot when time runs out still counts."
3. Missing: the target is drawn further off after every arrow. Add after "Twelve arrows".
   - Old: none
   - New: "The target looks smaller after each arrow as it is moved back. Your arrows fly just the same."
4. Help line "Levels": "boss" is an archery word.
   - Old: "Levels: you can hold steady for 2.5 seconds on Easy, 2 on Normal, 1.5 on Hard and 1 on Expert. Easy has no wind and a still boss. Normal adds wind on set 2, gusts on set 3 and a sliding boss on set 4. Hard has a new wind every arrow, a sliding boss on sets 2 and 4, gusts on sets 3 and 4, and set 4 from 4 m further back. Expert has gusts all through, a boss that slides and bobs from set 2, and sets 3 and 4 from further back."
   - New: "Levels: you can hold steady for 2.5 seconds on Easy, 2 on Normal, 1.5 on Hard and 1 on Expert. Easy has no wind and a still target. Normal adds wind on set 2, gusts on set 3 and a sliding target on set 4. Hard has a new wind every arrow, a sliding target on sets 2 and 4, gusts on sets 3 and 4, and set 4 from 4 m further back. Expert has gusts all through, a target that slides and bobs from set 2, and sets 3 and 4 from further back."
5. Help line "Same range": the same word.
   - Old: "Same range for everyone: the wind, the gusts and the moving boss."
   - New: "Same range for everyone: the wind, the gusts and the moving target."
6. Goal: says where before naming the X.
   - Old: "Shoot arrows into the gold X."
   - New: "Shoot arrows into the middle of the target."

**Checked against:** `src/lib/arcade/flight10.ts` (draw, breath, wind, levels), `src/lib/duel/levelClocks.data.ts` (60 s); the look branch's `flightLook.renderer.ts` and `src/puzzles/bullseye.tsx`.

## 2. Intro demo

Normal deal, about 19 s, then loops. The screen has no words, so the demo teaches the pull. Draw a thumb mark and its pull line.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Draw and shoot | A thumb pulls down, the bow bends and the gold strip fills. It lifts and the arrow lands in the rings | Pull down, lift to shoot | 4 |
| 2. Hold steady | At full draw the thumb stops: the blue strip runs down, the sight steadies, it lifts and hits the middle | Hold still to steady | 5 |
| 3. Too long | The blue strip runs out, the sight shakes hard and the arrow lands wide | Too long and it shakes | 5 |
| 4. Wind | Cut to the second set: the orange flags blow right. The thumb moves the sight left and the arrow drifts back to the middle | Aim off for the wind | 5 |

Hard and Expert add: more wind and moving, further targets. They need no stage of their own.

**Needs:** new clips on `bullRev` 11. The thumb mark is drawn for the demo only. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/bullseye.md`)

1. Add: no summary is drawn between sets on the signed screen (if Joe agrees, see below).
   - Old: "**Agreed** · Recap each set with grouping and inner hits."
   - New: "**Agreed** · No summary between sets: the arrows in the target show the grouping, and the round's result gives the totals."
2. Scoring: the same.
   - Old: "**Agreed** · Ring scores 0–10 summed and multiplied by 1.5 for 180. Inner X gives 2 extra capped at 20. Ten X and two tens achieve 200. Set recap shows grouping, score out of 30 and X count. Practice repeats identical sets. Resolve half points consistently."
   - New: "**Agreed** · Ring scores 0–10 summed and multiplied by 1.5 for 180. Inner X gives 2 extra capped at 20. Ten X and two tens achieve 200. Practice repeats identical sets. Resolve half points consistently."

## For Joe

The rules page asks for a summary after each set, and the signed screen shows none. Recommend dropping it: the clock is running and the arrows show the grouping.
