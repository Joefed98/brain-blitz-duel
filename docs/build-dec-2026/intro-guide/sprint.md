# Hundred Metres (`sprint`)

Speed · 25 s clock · Easy, Normal, Hard, Expert · written for `sprintRev` 2 and the signed December look

## 1. How to play

**Goal:** Run 100 metres over the hurdles, fast.

**Intro line:** Tap left, right, left, right.

**Controls**
- Tap the left and right halves of the screen in turn to run.
- Swipe up on the gold strip to jump a hurdle.
- Swipe down in the last metre to dip at the line.

**Score well**
- Keep a steady beat. Mashing trips you up.
- The same thumb twice, or a broken beat, is a stumble.
- After a jump or a stumble, start again with either thumb.
- Dip once only. Too early costs you speed.

**Scoring:** Finish 150. Speed up to 30, all of it at 11 s or quicker on Normal. Clean hurdles up to 10. No stumbles 10, less 3 for each stumble or bad dip. Not finished: up to 130 for distance.

**Levels**
- Easy: 5 hurdles, long gold strips, an easy beat.
- Normal: 10 hurdles, almost evenly spaced.
- Hard: 10 hurdles, shorter strips, a stricter beat.
- Expert: 10 uneven hurdles, the shortest strips, the strictest beat.

**On a computer:** F and J or the arrows to run, Space or Up to jump, S or Down to dip.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. How line 1: the pads are gone, so the player must be told where to tap.
   - Old: "Tap left, right, left… a steady beat is faster than mashing."
   - New: "Tap the left and right halves of the screen in turn to run. A steady beat beats mashing."
2. How line 3: the zone is 3 m, but only the last metre gives the full 0.5 s.
   - Old: "Swipe down in the last 3 m to dip at the line."
   - New: "Swipe down in the last metre to dip at the line."
3. Intro line: a shorter line, as the demo now teaches the jump.
   - Old: "Tap left, right; swipe up to jump."
   - New: "Tap left, right, left, right."

**Checked against:** `src/lib/duel/sprint.ts` (steps, stumbles, jump, dip), `sprintLevels.ts`, `standard/sprintRules.ts`; the look branch's `src/puzzles/sprint.tsx` (two invisible halves, 24 px swipe).

## 2. Intro demo

Normal deal, about 17 s, then loops. This demo is the only place the controls are taught: the play screen shows no pads and no words. Show a thumb mark on each half as it taps, and a trail for each swipe.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Run | From GO, the thumb marks tap left, right, left, right on an even beat and he speeds up | Tap left, right to run | 4 |
| 2. Jump | He reaches a gold strip, a thumb swipes up, he clears the hurdle and picks the beat up again | Swipe up on gold to jump | 4 |
| 3. Stumble | The same thumb taps twice: he trips, slows, then runs on with an even beat | Same thumb twice, you trip | 4 |
| 4. Dip | Cut to the last 10 m: a thumb swipes down inside the last metre and he dips at the line | Swipe down at the line | 5 |

**Needs:** one new recording on `sprintRev` 2, played in clips (the cut to the last 10 m skips the middle of the race).

## 3. Rules page lines (`docs/gameplay/games/sprint.md`)

1. Controls: the taps need a place now that no pads are drawn.
   - Old: "**Trial** · 100 metres within 25 seconds. Alternate left and right taps, swipe up to hurdle and down to dip. Desktop uses F and J or arrows, Space or Up to jump and S or Down to dip."
   - New: "**Trial** · 100 metres within 25 seconds. Tap the left and right halves of the play area in turn, swipe up to hurdle and down to dip. No pads or instructions are drawn; the intro demo teaches the controls. Desktop uses F and J or arrows, Space or Up to jump and S or Down to dip."

## For Joe

Nothing.
