# The Storm (`storm`)

Joulz · 90 s clock · Easy, Normal, Hard, Expert · written for `stormRev` 3 and the signed December look

## 1. How to play

**Goal:** Outlast three storms and grab the gold.

**Intro line:** Drag anywhere to move your spark.

**Controls**
- Drag anywhere to move your spark. It moves the way your finger moves, so your thumb never covers it.

**Score well**
- Red is danger. Red stripes show where the next strike will land.
- Blue corners mark the safe place: a lane, a pocket or a gap. Get there before the strike.
- Gold pays as much as lasting. Most of the 30 cells lie where a strike is about to land: grab one and get out before it burns.
- Your lives are the gold bolts at the top left. After a hit you are safe for a moment.
- No lives left: you are out of this storm only. At 30 and 60 seconds everyone comes back with full lives.

**Scoring:** Survived 90, 30 for each storm. Gold cells 90, 3 each. Untouched 20, for lasting all three storms without a hit.

**Levels**
- Easy: 3 lives a storm, longer warnings.
- Normal: 2 lives a storm.
- Hard: 2 lives a storm, shorter warnings, threats closer together.
- Expert: 1 life a storm, the shortest warnings, one safe lane at a time.

**On a computer:** the arrow keys, or drag with the mouse.

**Lines that changed in the app on `stormRev` 2** (`src/lib/duel/instructions.ts`)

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

Normal deal, about 16 s, then loops. The play screen has no words, so show a thumb mark with a trail, set well below the spark.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Move | A thumb drags low on the screen and the spark above it moves the same way | Drag anywhere to move | 2 |
| 2. Wall | A wall comes down the screen, the spark slips through the gap marked with blue corners and takes a gold cell | Red strikes, blue is safe | 3 |
| 3. Gold | A red stripe shows where a bolt will land, on two gold cells. The spark takes both and is out before it does | Grab gold before the strike | 2 |
| 4. Out | The last gold bolt goes: the spark breaks, and a ring at the start place counts down | No lives left: out of this storm | 2 |
| 5. Return | At 30 s the spark is back, the bolts are full and the second bar starts to fill | Next storm: everyone comes back | 2 |
| 6. Ring | A big ring closes in and the spark waits inside the marked pocket | Get inside the pocket | 5 |

Hard and Expert add: one safe lane only, and a second strike right after the first.

**Needs:** one recording on `stormRev` 3, played in clips. The demo draws the thumb mark; play does not.

## 3. Rules page lines (`docs/gameplay/games/storm.md`)

None.

## For Joe

Nothing.
