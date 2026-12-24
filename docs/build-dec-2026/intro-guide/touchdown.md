# Touchdown (`touchdown`)

Arcade · Retro · 75 s clock · Easy, Normal, Hard, Expert · written for `touchdownRev` 2 and the signed December look

## 1. How to play

**Goal:** Land all five pads, slow, level and central.

**Intro line:** Left thumb turns. Hold the flame to burn.

**Controls**
- Hold a curved arrow, bottom left, to turn that way. The craft keeps its lean until you turn it back.
- Hold the flame, bottom right, to burn. It pushes the way the nose points.

**Score well**
- Land with both feet on the pad. The green middle pays the most, then yellow, then the red ends.
- Watch the three dials: fall, sideways and lean. Amber is a rough landing, red is a crash.
- Burn in short bursts. One tank has to last all five pads, with a little back after each.
- A crash sends you back to the start of that pad with the fuel you had left.

**Scoring:** Landings 100, 20 a pad. Precision up to 60, 12 a pad. Efficiency up to 20 and speed up to 20, both only with all five pads landed.

**Levels**
- Easy: broad open pads, no wind, a quarter of the tank back at each pad.
- Normal: hills and dips, light wind, at most one gust, 20% of the tank back.
- Hard: narrower pads between rock stacks, 15% back.
- Expert: pads on towers, strong gusts, 10% back.

**On a computer:** left and right arrows or A and D to turn, hold Space, Up or W to burn.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 2: the button is a flame now, with no word on it.
   - Old: "THRUST with the right thumb: hold to burn along the craft's nose."
   - New: "Hold the flame with the right thumb: it pushes the way the craft's nose points."
2. Out of date: Intro line: the same word.
   - Old: "Turn with the left thumb; hold THRUST with the right."
   - New: "Left thumb turns. Hold the flame to burn."
3. Out of date: Help line "The gauges": green now covers perfect and good; amber is rough.
   - Old: "The gauges are green for a perfect landing, amber for a good or rough one, red for a crash: fall, sideways, lean."
   - New: "The dials show fall, sideways and lean: green for a perfect or good landing, amber for a rough one, red for a crash."
4. Out of date: Help line "Wind": no countdown is drawn. The gust is seen as streaks.
   - Old: "Wind drifts you; a gust's front rolls in with a countdown. Lean into it early."
   - New: "Wind drifts you; a gust rolls in from the side as a block of streaks. Lean into it early."
5. Missing: the colours painted on the pad. Add after help line "Off the pad".
   - Old: none
   - New: "The pad's colours show where to land: the green middle is perfect, yellow is good, the red ends are rough."

**Checked against:** `src/lib/arcade/touchdown.ts`; the look branch's `touchdown.tsx`, `touchdownMoon.renderer.ts` (dial colours, gusts) and build sheets.

## 2. Intro demo

Normal deal, about 17 s, then loops. The two buttons carry no words, so the demo teaches them.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Turn | The left thumb holds one curved arrow, then the other. The craft leans, then comes level | Hold an arrow to turn | 3 |
| 2. Burn | The right thumb holds the flame. The fall slows and the fall dial goes from red to green | Hold the flame to slow down | 3 |
| 3. Land | A short lean back stops the sideways drift. Level over the green middle, small burns set both feet down and the first lamp lights | Slow, level, on the green | 5 |
| 4. Take fuel | The fuel bar steps up on the pad. The craft lifts off for the next one | Each pad puts some fuel back | 3 |
| 5. Crash | With no burn it falls with the dial red and breaks up. It starts that pad again 2 s later | Red dial means a crash | 3 |

Hard and Expert add: rock stacks and towers beside the pads, and strong gusts. The demo leaves them out.

**Needs:** one new recording on `touchdownRev` 2, cut together: a clean first pad, then a crash on the second. There is no bundled demo today; the intro shows a still. The still's caption in `src/puzzles/touchdown.tsx` also says THRUST and needs the new words. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/touchdown.md`)

None.

## For Joe

Nothing.
