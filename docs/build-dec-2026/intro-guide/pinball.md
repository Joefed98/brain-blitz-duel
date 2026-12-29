# Pinball (`pinball`)

Arcade · Retro · 90 s clock · Easy, Normal, Hard, Expert · written for `pinRev` 13 and the signed December look

## 1. How to play

**Goal:** Light every goal on the table.

**Intro line:** Pull down to launch, hold to flip.

**Controls**
- Pull down anywhere and let go to launch. A longer pull is a harder shot.
- Hold the left or right half of the screen to raise that flipper.

**Score well**
- Start your pull on the left half to light the left ramp, or on the right half for the right one.
- Make the lit ramp, then the other one before its bar runs out.
- Let go when the white line is on the flashing letter, by the ball, for a skill shot.
- Ramps also lock balls. Lock three and all three come out at once.

**Scoring:** Table 40, letters 25, orange targets 20, skill shots 15, lit ramps 30, one ramp then the other 30, three balls at once 15, jackpots 25.

**Levels**
- Easy: 4 balls, long flippers, lost balls come back for the first 10 s.
- Normal: 3 balls, lost balls come back for the first 5 s.
- Hard: 3 balls, shorter flippers, a heavier ball, none come back.
- Expert: 2 balls, the shortest flippers, the heaviest ball, none come back.

**On a computer:** left and right arrows or Z and M to flip. Down and Up set the pull, then a flipper key launches.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

None: today's lines are right.

**Checked against:** `src/lib/arcade/pinballCalls.ts`, `pinballCallTuning.ts`, `pinballInput.ts`; the look branch's `pinball.tsx`, `pinballSigned.renderer.ts` (letters Z, L, U, O, J up the launch lane, green lamp and bar under the lit ramp, row of eight goal lamps) and build sheets.

## 2. Intro demo

Normal deal, about 18 s, then loops. The play screen has no help words, so the demo teaches the pull.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Launch | A thumb lands on the left half: that half glows and the left ramp's lamp turns green. It pulls down until the white line meets the flashing letter, then lets go | Pull down, then let go | 4 |
| 2. Skill shot | The ball goes round the top and drops through the lane with that letter. The letter lights | Match the flashing letter | 3 |
| 3. Flip | The ball comes down. The thumb holds the right half, the flipper rises and sends it back up | Hold a side to flip | 3 |
| 4. Lit ramp | A shot goes up the left ramp with the green lamp. The lamp on the right ramp turns green, with a bar under it | Make the ramp with a green lamp | 4 |
| 5. The other ramp | Before the bar runs out, a left flip sends the ball up the right ramp | Then make the other in time | 4 |

Hard and Expert add: nothing new to learn. Locks, three balls at once and jackpots are on every level; the help covers them.

**Needs:** one new recording on `pinRev` 13, cut together from clips of Normal runs. There is no bundled demo today; the intro shows a still. The demo draws the thumb marks and pull trail; play does not.

## 3. Rules page lines (`docs/gameplay/games/pinball.md`)

None.

## For Joe

Nothing.
