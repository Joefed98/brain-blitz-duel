# Breaker (`breaker`)

Arcade · Retro · 90 s clock · Easy, Normal, Hard, Expert · written for `brkRev` 16 and the signed December look

## 1. How to play

**Goal:** Clear the wall before time runs out.

**Intro line:** Drag the paddle; tap to launch the ball.

**Controls**
- Drag to move the paddle.
- Tap to launch the ball.
- Catch falling powers. They sit on the paddle, and a tap uses the gold one next.

**Score well**
- Hold the paddle still just before the ball lands. It turns gold and the ball breaks through more.
- Where the ball lands on the paddle sets its angle: the middle sends it straight up, the ends wide.
- Cracks show how much a brick has taken. Gold bricks need 4 hits.
- Save your powers from a lost ball: losing your last one costs a life and every power you hold.

**Scoring:** Bricks up to 180, by the share of the wall's hits you take out. Whole wall cleared 10. Speed up to 10, all of it for a clear by 75 s.

**Levels**
- Easy: 7 rows, 5 lives, a wide paddle, nothing slides.
- Normal: 9 rows, 4 lives, one row slides.
- Hard: 11 rows, 3 lives, two rows slide.
- Expert: 13 rows, 2 lives, three rows slide, the narrowest paddle and the fastest ball.

**On a computer:** left and right arrows or A and D to move, Space to launch or use a power, 2, 3 or L to pick one.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Help line "Bricks": there are no dots now. The brick cracks.
   - Old: "Bricks: standard, reinforced, heavy and gold bricks take 1, 2, 3 and 4 hits. The dots on a brick count the hits it has left."
   - New: "Bricks: glass takes 1 hit, steel 2, chrome 3 and gold 4. A brick cracks more with each hit."
2. Missing: how to see what a tap will use. Add after help line "Powers".
   - Old: none
   - New: "Your powers sit on the paddle as small orbs. The gold one is used next."

**Checked against:** `src/lib/arcade/breaker.ts`, `retroLevels.ts` (`BREAKER16_LEVELS`); the look branch's `breaker.tsx`, `breakerArc.renderer.ts` and build sheets.

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Launch | The thumb drags the paddle across, then taps. The ball goes up and breaks a brick | Drag to move, tap to launch | 3 |
| 2. Aim | The ball lands near the end of the paddle and leaves at a wide angle | The paddle's ends send it wide | 3 |
| 3. Charge | The paddle stops early and turns gold. The ball lands, leaves gold and goes through three glass bricks | Hold still to charge the ball | 4 |
| 4. Powers | A power falls from a brick and is caught. It sits on the paddle. A tap uses it and a second ball appears | Catch powers, tap to use one | 4 |
| 5. Lose the ball | The last ball drops past the paddle. A heart goes and the ball waits for a tap | Losing the ball costs a life | 3 |

Hard and Expert add: more sliding rows and more bricks that take several hits. No new rules.

**Needs:** new recording on `brkRev` 16, cut together from clips of one Normal run. There is no bundled demo today; the intro shows a still. The still's caption in `src/puzzles/breaker.tsx` also mentions the dots and needs new words. The demo draws the thumb mark; play does not.

## 3. Rules page lines (`docs/gameplay/games/breaker.md`)

1. Open details: the look is signed, so this is settled.
   - Old: "**Agreed** · Joe will sign off a mockup showing what is stored and what is next. The position, form and appearance of that display remain open."
   - New: "**Agreed** · Stored powers sit on the paddle as small orbs, in the order they were caught. The one the next tap uses is gold."

## For Joe

Nothing.
