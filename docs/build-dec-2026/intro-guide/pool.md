# Cue Ball (`pool`)

Sports · 90 s clock · Easy, Normal, Hard, Expert · written for `poolRev` 9 and the signed December look

## 1. How to play

**Goal:** Pot your spots or stripes, then the black.

**Intro line:** Drag to aim, pull the cue back, push it through.

**Controls**
- Drag round the white to aim. A slow drag turns the cue finely.
- Take hold of the cue, pull it back, then push it through the white. A longer pull hits harder.
- Move the red dot, bottom right, for spin: high rolls on, low draws back, left or right for side.

**Score well**
- The tray shows your balls. Pot them all before the black (five are enough on Easy).
- Stop the white with a clear, straight shot at your next ball. It pays up to five times.
- Hit your own balls first. Hitting or potting one of theirs costs points.
- Do not pot the white (5 seconds) or the black too early (the round ends).

**Scoring:** Your balls 140: 20 each, or 28 each for five on Easy. Black 30. Position up to 30: 6 for each pot that leaves a clear next one. Fouls take off 5 on Easy, 10 on Normal and Hard, 15 on Expert. When time runs out you keep what you potted.

**Levels**
- Easy: pot 5 of your 7, and the line shows where the ball goes. A foul costs 5.
- Normal: pot all 7, with a shorter line. A foul costs 10.
- Hard: the balls sit closer together and the line is shorter again. A foul costs 10.
- Expert: the balls sit closest, with only a ring where the white will hit. A foul costs 15.

**On a computer:** Left and Right to aim (Shift for fine), Up and Down for power, W, A, S, D for spin, Space to shoot.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Wrong on Easy and Expert: how line 6 gives Normal's 10 at every level.
   - Old: "Your balls first: hitting the other set first, potting one of theirs or touching no ball at all is a foul (−10)."
   - New: "Your balls first: hitting the other set first, potting one of theirs or touching no ball at all is a foul. It costs 10 points (5 on Easy, 15 on Expert)."
2. Wrong on Easy, which needs five, and a miss costs nothing: goal.
   - Old: "Pot your seven, spots or stripes, then the black, without a miss."
   - New: "Pot your spots or stripes, then the black."
3. Wrong on Easy: intro goal.
   - Old: "Pot your seven, then the black."
   - New: "Pot your spots or stripes, then the black."
4. Intro line: the same words, made to fit.
   - Old: "Drag to aim; pull the cue back and push it through."
   - New: "Drag to aim, pull the cue back, push it through."

**Checked against:** `src/lib/arcade/pool.ts` (`POOL_V8_TRIAL`), `poolCue.ts`, `src/lib/gameFrame/stageKeys.ts` (`poolKey`); the look branch's `poolCueStage.tsx`, `poolV9.renderer.ts` and `pool.renderer.ts`.

## 2. Intro demo

Normal deal, about 22 s, then loops. Players see the table from above, because the view from behind the white waits for Joe's phone test. Draw a thumb mark on the drag and on the cue.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Pull and push | The cue is lined up. A thumb takes hold, pulls it back, the power gauge fills, then pushes it through: the ball drops and its place in the tray turns to a gold dot | Pull back, push through | 5 |
| 2. Aim | A thumb drags slowly round the white: the cue and line turn until the ring sits on the next ball | Drag to aim | 4 |
| 3. Next shot | The pot goes in, the white stops with a clear line to another ball, which is ringed in gold | Leave a clear next pot | 4 |
| 4. Spin | A thumb puts the red dot low, shoots, and the white draws back after the hit | Red dot low: it comes back | 5 |
| 5. Foul | The white hits a ball from the other set first: the red word shows and the score drops | Hit your own balls first | 4 |

Hard and Expert add: a shorter line, then only the ring. They need no stage of their own.

**Needs:** new clips on `poolRev` 9, from above. If the view from behind the white is turned on, record them again. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/pool.md`)

None.

## For Joe

Nothing.
