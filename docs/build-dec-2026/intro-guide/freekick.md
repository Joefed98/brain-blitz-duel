# Top Bins (`freekick`)

Sports · 90 s clock · Easy, Normal, Hard, Expert · written for `freekickRev` 10 and the signed December look

## 1. How to play

**Goal:** Score ten free kicks past the wall and keeper.

**Intro line:** Flick through the ball to shoot.

**Controls**
- Flick up through the ball. It goes the way you flick, and a faster flick hits it harder.
- Start under the ball to lift it, or on its middle to keep it low. Curve the flick to bend it.
- Tap Short pass to have the ball rolled to the side. Flick through it as the gold ring closes.

**Score well**
- Go for the gold rings in the top corners. The first four each pay 10 more.
- Lift or bend the ball over and round the wall. If the wall jumps, a low shot goes under it.
- Change sides. From Normal up the keeper leans towards your last shot.
- Two gold flags over the net mean wind. Aim into it.

**Scoring:** Goals 160: 16 for each of the ten kicks. Top corners up to 40: 10 more for each of your first four. The kicks you do not take score nothing.

**Levels**
- Easy: a wall of 3, big corners, a slow keeper who does not learn.
- Normal: a wall of 4 with a late jumper, light wind, a keeper who reads your last shot.
- Hard: a wall of 5, rain, wider kicks, a keeper who reads your last two shots and bluffs.
- Expert: the widest and longest kicks, smallest corners, quickest keeper, strongest wind.

**On a computer:** flick with the mouse, Space for a plain lifted kick, Tab to switch Direct and Short pass.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: intro line: drawing the shot has gone.
   - Old: "Draw the shot from the ball, or pass and strike."
   - New: "Flick through the ball to shoot."
2. Out of date: help line "The wall": the "Wall jumps" tag has gone, and the rings only light once it is in the air, so nothing warns you.
   - Old: "The wall jumps on some kicks (rings light under their boots): drive it low and it goes under."
   - New: "The wall jumps on some kicks as the ball is struck. A low shot goes under it."
3. Missing: the wind. Its number has gone from the screen, and no line says what the flags are. Add after "The wall".
   - Old: none
   - New: "Wind: on a windy kick two gold flags fly over the net. They point the way the ball will drift, and stand further out in a stronger wind."
4. Help line "Direct shot or Short pass": the two plates on the grass say "Direct" and "Short pass".
   - Old: "Direct shot or Short pass: choose before each kick. On a pass the ball is squared to one side; flick through it as the gold ring closes. Too early or too late and it skews wide."
   - New: "Direct or Short pass: tap a plate on the grass before each kick. On a pass the ball is rolled to one side; flick through it as the gold ring closes. Too early or too late and it skews wide."

**Checked against:** `src/lib/arcade/freekickV10.ts`, `freekickV8.ts` (`FK10_LEVEL_SETTINGS`, scoring); the look branch's `freekickV8.renderer.ts` (`drawPennants10`, `drawWall`), `freekickPlates.tsx` and `freekickV8Stage.tsx`.

## 2. Intro demo

Recorded again on `freekickRev` 11 (2 Jan 2027: the shot is a line drawn from the ball), so stages 1, 2, 3 and 5 have new words. The game was retired on 31 Dec 2026, so it was recorded from the batch's tree before that. Normal deal, about 19 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Draw | A thumb on the ball draws a line over the wall to the top corner and lifts: number 10 strikes it there | Draw from the ball to the goal | 4 |
| 2. Bend | The line bows out and back: the ball swings round the wall into the other top corner | Bow the line to bend it | 4 |
| 3. Low | The line ends at the foot of the goal: the wall jumps and the ball goes under | End it low: the ball stays low | 4 |
| 4. Saved | The same side again: the keeper leans that way and saves it | Same side twice, he saves it | 4 |
| 5. Short pass | A finger taps Short pass, the ball rolls aside, the line is drawn and the finger lifts as the gold ring closes | Lift as the gold ring closes | 4 |

Hard and Expert add: rain, stronger wind and a keeper who bluffs. They need no stage of their own.

**Needs:** new clips on `freekickRev` 10, picking kicks where the wall jumps for stage 3. Trails are drawn for the demo only. No bundled demo exists today.

## 3. Rules page lines (`docs/gameplay/games/freekick.md`)

None.

## For Joe

Nothing.
