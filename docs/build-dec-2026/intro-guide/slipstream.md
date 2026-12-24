# Slipstream (`slipstream`)

Sports · 75 s clock · Easy, Normal, Hard, Expert · written for `slipstreamRev` 2 and the signed December look

## 1. How to play

**Goal:** Be first over the line after three laps.

**Intro line:** Hold low to sprint, swipe to change lane.

**Controls**
- Hold anywhere on the lower half to sprint. Let go to save energy.
- Swipe left or right to change lane.
- In a bend, swipe up to climb the banking, then swipe down as you leave it to dive with extra speed.

**Score well**
- Ride close behind a rival. It refills your energy, and sprinting there costs a third as much.
- Save enough for the end. The white mark on the bar is what a sprint from here to the line takes.
- A gold ring round an attacking rival: swipe to that side before it closes to follow their wheel.
- Dive at the gold arrows on the high boards for the biggest burst.

**Scoring:** Race 150 for finishing; not finished: up to 149 for how far you got. Finish time up to 50: all of it for beating the fastest rival, none 8 s behind.

**Levels**
- Easy: slower rivals, more help from riding behind them, more energy to start.
- Normal: five steady rivals who attack now and then.
- Hard: rivals attack more often and earlier, with less time to follow.
- Expert: the strongest rivals, the most attacks, the least time to follow.

**On a computer:** hold Space or Up to sprint, Left and Right to change lane, W to climb, S to dive.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 4: the marks are gold arrows on the high boards at the end of each bend.
   - Old: "Swipe up in a bend to climb the banking, then swipe down as you leave it to swoop: on the gold chevrons for a perfect swoop."
   - New: "Swipe up in a bend to climb the banking, then swipe down as you leave it to dive: at the gold arrows on the high boards for the biggest burst."
2. Help line "The mark on your energy": the bar has no label now, so say where it is and what its colour means.
   - Old: "The mark on your energy is what a sprint held from here to the line would take. The bell rings for the last lap."
   - New: "The bar at the bottom is your energy. The white mark is what a sprint held from here to the line would take; the bar turns amber when you have less than that. The bell rings for the last lap."
3. Intro line: "ride in a wheel" is cycling talk.
   - Old: "Ride in a wheel; hold below to sprint, swipe to move."
   - New: "Hold low to sprint, swipe to change lane."

**Checked against:** `src/lib/arcade/slipstream.ts` (`SLIPSTREAM_LEVELS`, `SLIPSTREAM_V2_TRIAL`); the look branch's `slipstream2.renderer.ts`, `slipstream2End.ts` (`slipstreamEnergyBar`) and `src/puzzles/slipstream.tsx`.

## 2. Intro demo

Normal deal, about 24 s, then loops. The screen has no words, only the energy bar, so the demo teaches the controls. Draw a thumb mark with its trail.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Follow | He rides close behind a rival in the pale stream of air and the energy bar fills | Ride close behind to refill | 4 |
| 2. Pass | A thumb swipes right, then holds low: he pulls out, sprints past and the bar drains. The thumb lifts | Swipe out, hold to sprint | 6 |
| 3. Follow an attack | A gold ring closes round a rival who jumps away. The thumb swipes to that side and he locks on behind | Gold ring: swipe that way | 5 |
| 4. Dive | In a bend the thumb swipes up and he climbs. At the gold arrows it swipes down and he dives with a burst | Up to climb, down to dive | 5 |
| 5. Finish | The bell has rung. The bar passes the white mark, the thumb holds and he sprints to the line | Past the mark, sprint home | 4 |

Hard and Expert add: more attacks and less time to follow. They need no stage of their own.

**Needs:** new clips on `slipstreamRev` 2. The thumb mark is drawn for the demo only. Record after the final 3D Captain lands. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/slipstream.md`)

None.

## For Joe

Nothing.
