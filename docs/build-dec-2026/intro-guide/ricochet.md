# Moon Climb (`ricochet`)

Action · 60 s clock · Easy, Normal, Hard, Expert · written for `ricoRev` 9 and the signed December look

## 1. How to play

**Goal:** Climb the temple. First to the summit wins.

**Intro line:** Tap to leap to the other wall.

**Controls**
- Tap to leap to the other wall. Tap once more in the air for a second jump.
- Hold on a vine to climb it. Let go, then tap to leap.
- In a lantern, tap the left or right side to kick to that wall.

**Score well**
- Wait on the wall to crouch, then tap to spring twice as high as a quick leap.
- Once he is fully crouched, go. Waiting longer only slides you down.
- Leave ice early. Moss grips and lets you crouch soonest.
- Save the second jump for a blade. A hit knocks you down and stuns you for a second.

**Scoring:** Climb 150 at the summit. Speed up to 50, all of it at 34 s or quicker on Normal. Not finished: up to 149 for your highest point.

**Levels**
- Easy: 150 m, few blades, plenty of moss.
- Normal: 190 m, all the walls, lanterns, blades and shurikens.
- Hard: 200 m, more ice, more blades, lanterns in pairs.
- Expert: 210 m, the most blades and the fastest shurikens.

**On a computer:** Space, Up or W to jump, and to hold on a vine. Left or A, Right or D to pick a side from a lantern.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: The summit: it is a red bridge in the new look, with no gold line across the shaft.
   - Old: "The summit is the gold line. You reach it when the middle of your body crosses it, even if a blade touches you at that moment or the clock is on its last tick."
   - New: "The summit is the red bridge at the top. You reach it when the middle of your body gets there, even if a blade touches you at that moment or the clock is about to run out."
2. Goal: too long for one line.
   - Old: "Race everyone up the same moonlit temple. First to the summit wins."
   - New: "Climb the temple. First to the summit wins."
3. Intro goal: use the same goal line in both places.
   - Old: "Climb the temple as high as you can."
   - New: "Climb the temple. First to the summit wins."
4. Keys: missing today.
   - Old: none
   - New: "On a computer: Space, Up or W jumps, and holds on a vine. Left or A and Right or D pick a side from a lantern."

**Checked against:** `src/lib/arcade/moonRace.ts` (leaps, crouch, walls, lanterns, hits, levels, points), `src/puzzles/ricochet.tsx` (keys); the look branch's `ricochet9Parts.renderer.ts` (the bridge).

## 2. Intro demo

Normal deal, about 21 s, then loops. This demo is the only place the controls are taught: the play screen shows no buttons and no words. Show a thumb mark on each tap and a held mark on the vine.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Crouch and leap | He waits at the foot of the wall, sinks into a full crouch, a thumb taps and he springs over the first blade | Wait to crouch, then tap | 5 |
| 2. Quick leaps | Two quick taps, wall to wall, each leap short and flat | Tap to leap across | 4 |
| 3. Second jump | A blade blocks the leap, a second tap in the air lifts him over it | Tap in the air to jump again | 4 |
| 4. Lantern | He flies into a red lantern, rides up, and a tap on the left side kicks him to the left wall | Tap a side to kick off | 4 |
| 5. Hit | He leaps straight into a blade, drops, sits stunned for a second, then climbs on | A blade knocks you down | 4 |

Hard and Expert add: more ice, where he slides fast and cannot crouch fully.

**Needs:** one new recording on `ricoRev` 9, played in clips. On Normal the first blade stands where a quick leap from the ground would land, so the first leap must be a crouched one. The demo draws the thumb marks; play does not.

## 3. Rules page lines (`docs/gameplay/games/ricochet.md`)

None.

## For Joe

Nothing.
