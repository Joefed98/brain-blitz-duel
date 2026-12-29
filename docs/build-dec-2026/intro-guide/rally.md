# Rally (`rally`)

Arcade · Retro · 60 s clock · Easy, Normal, Hard, Expert · written for `rallyRev` 17 and the signed December look

## 1. How to play

**Goal:** Attack with gold, keep blue alive.

**Intro line:** Drag the paddle. Keep the blue ball alive.

**Controls**
- Drag to move the paddle along the bottom.
- Where the ball meets the paddle sets its angle. Swipe as you hit to add spin.

**Score well**
- Send the gold ball onto a pink pad. A white ring round it means the next hit can finish.
- Then hit a finish: the wide blue panel pays 15, the narrow gold one pays 20.
- Missing a gold ball costs no life. Go for blue first if both come at once.
- Bounce off the side walls to reach a panel. That counts too.

**Scoring:** Finishes up to 80, 15 or 20 each. Gold returns up to 50, 5 each. Pink pads up to 40, 10 each. Blue returns up to 30, 2 each.

**Levels**
- Easy: 4 lives, a wide paddle, no bumpers.
- Normal: 3 lives, a bumper at 30 s and another at 45 s.
- Hard: 2 lives, a narrow paddle, both bumpers from the start, a second gold ball.
- Expert: 1 life, the narrowest paddle and panels, the fastest balls, two gold balls.

**On a computer:** left and right arrows or A and D.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: How line 1, which is also the intro line: "1 of 3 lives" is right for Normal only. Lives are 4, 3, 2 and 1.
   - Old: "Move the paddle. Lose blue: 1 of 3 lives."
   - New: "Drag the paddle. Keep the blue ball alive."
2. Help line "Lose blue": how line 1 no longer gives a number of lives, so say where to see them.
   - Old: "Lose blue and you lose a life and every lit chance. It serves again from mid-court after 1.5 seconds; gold and the clock carry on."
   - New: "Lose blue and you lose a life and every lit chance. The small balls at the top left show your lives. Blue serves again from mid-court after 1.5 seconds; gold and the clock carry on."
3. Out of date: Help line "From 30 seconds": those times are for Normal only.
   - Old: "From 30 seconds a bumper appears mid-court (it blinks a warning first), and a second bumper at 45 seconds."
   - New: "Bumpers in mid-court bounce the balls. On Normal one comes at 30 seconds and another at 45; a ring closes in on the place first."

**Checked against:** `src/lib/arcade/rallyAttack.ts`, `rallyAttackTuning.ts`; the look branch's `rally.tsx`, `rallyTable.renderer.ts` and build sheets.

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Return blue | The thumb drags the paddle under the blue ball and it goes back up the court | Keep the blue ball alive | 3 |
| 2. Aim | The ball meets the paddle near its edge and leaves at a wide angle | The paddle's edge sends it wide | 3 |
| 3. Hit pink | The gold ball comes down. The paddle sends it onto a pink pad and a white ring appears round it | Gold onto pink lights a finish | 4 |
| 4. Finish | The ringed ball comes back and is sent onto the narrow gold panel. The score goes up by 20 | Then hit a finish panel | 4 |
| 5. Lose blue | The blue ball gets past. A small ball goes from the top left, and blue is served again | Missing blue costs a life | 3 |

Hard and Expert add: a second gold ball, and bumpers from the start.

**Needs:** one new recording on `rallyRev` 17, cut together from clips of one Normal run after the gold ball arrives at 5 s. There is no bundled demo today; the intro shows a still. The demo draws the thumb mark; play does not.

## 3. Rules page lines (`docs/gameplay/games/rally.md`)

None.

## For Joe

Nothing.
