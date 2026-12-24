# The Storm (`storm`)

Joulz · 90 s clock · Easy, Normal, Hard, Expert · written for `stormRev` 2 and the signed December look

## 1. How to play

**Goal:** Outlast the storm for 90 seconds.

**Intro line:** Drag anywhere to move your spark.

**Controls**
- Drag anywhere to move your spark. It moves the way your finger moves, so your thumb never covers it.

**Score well**
- Red is danger. Red stripes show where the next strike will land.
- Blue corners mark the safe place: a lane, a pocket or a gap. Get there before the strike.
- Grab the gold cells when the way is clear. There are 20.
- Your lives are the gold bolts at the top left. After a hit you are safe for a moment.

**Scoring:** Survived 140, all of it at 90 s. Gold cells 40, 2 each. Untouched 20, for lasting all 90 s without a hit.

**Levels**
- Easy: 4 lives, longer warnings.
- Normal: 3 lives, every kind of threat within the first half minute.
- Hard: 3 lives, shorter warnings, threats sooner and closer together.
- Expert: 2 lives, the shortest warnings, full strikes almost at once.

**On a computer:** the arrow keys, or drag with the mouse.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Controls line 2: nothing is lit in the same colour now. Red marks the strike and blue corners mark the way out.
   - Old: "Every threat warns first: lit lanes leave a safe one, a closing ring shows its pocket, a sweep shows its gap."
   - New: "Every threat warns first: red stripes show where it will strike, and blue corners mark the safe lane, pocket or gap."
2. Lives: say where they are shown.
   - Old: "Three hits and you are struck down (four on Easy, two on Expert). Grab the gold cells as they appear."
   - New: "Three hits and you are struck down (four on Easy, two on Expert). The gold bolts at the top left are your lives. Grab the gold cells as they appear."
3. Keys: missing today.
   - Old: none
   - New: "On a computer: hold the arrow keys to move."

**Checked against:** `src/lib/arcade/storm.ts` and `stormLevels.ts` (threats, hits, gold, points), `src/puzzles/storm.tsx` (drag, keys); the look branch's `storm2.renderer.ts` (red, blue, bolts).

## 2. Intro demo

Normal deal, about 20 s, then loops. The play screen has no words, so show a thumb mark with a trail, set well below the spark.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Move | A thumb drags low on the screen and the spark above it moves the same way and takes a gold cell | Drag anywhere to move | 4 |
| 2. Lanes | Red stripes fill every lane but the ones with blue corners. The spark gets there before the lightning | Red strikes, blue is safe | 5 |
| 3. Ring | A big ring closes in and the spark waits inside the marked pocket | Get inside the pocket | 4 |
| 4. Sweep | A wall crosses the screen and the spark slips through its marked gap | Go through the gap | 4 |
| 5. Hit | The spark stays in a red lane, is struck, and one gold bolt at the top left goes out | A hit costs a life | 3 |

Hard and Expert add: one safe lane only, and a second strike right after the first.

**Needs:** one new recording on `stormRev` 2, played in clips. The demo draws the thumb mark; play does not.

## 3. Rules page lines (`docs/gameplay/games/storm.md`)

None.

## For Joe

Nothing.
