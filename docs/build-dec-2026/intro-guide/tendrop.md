# Tenfall (`tendrop`)

Speed · 90 s clock · Easy, Normal, Hard, Expert · written for `tenRev` 9 and the signed December look

## 1. How to play

**Goal:** Hit all ten targets exactly.

**Intro line:** Tap falling tiles to reach the target.

**Controls**
- Tap a falling tile to use it on your total: add, take away, double or halve.
- Hold a tile to see the total it would make. Let go to use it, or slide off to leave it.
- Clear puts your total back to 0.

**Score well**
- Go over the target and your total drops to 0, so check the last tile.
- Use few tiles. Doubling a big number saves several.
- The next three tiles and the next target are on show: plan with them.
- Clear counts as a tile, and so does the tile that takes you over.

**Scoring:** Finish 150. Speed up to 30, all of it within about 70 s on Normal. Few tiles up to 20. Not finished: up to 130 for the targets you hit.

**Levels**
- Easy: 8 targets up to 60, only adding and taking away, slower tiles.
- Normal: 10 targets, with doubling and halving.
- Hard: 10 targets from 40 to 250, faster tiles, lots of doubling.
- Expert: 8 targets from 150 to 400, with dividing by three too.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: the score line says ten targets and 70 s at every level. Easy and Expert have 8 targets, and each level has its own time in the deal.
   - Old: "Finish: hit all ten targets, 150. Speed: clear the last within 70 s for all of it, falling to 0 when the 90 s run ends, up to 30."
   - New: "Finish: hit every target, 150. Speed: the sooner you hit the last one the more you get, up to 30."
2. Out of date: "par" is not explained in the same score text.
   - Old: "Fewest tiles: all of it at the round’s par, falling to 0 at twice as many; an overshoot’s tile and a Clear count too, up to 20."
   - New: "Few tiles: all of it for the fewest the round needs, none at twice as many. A tile that takes you over and a Clear count too. Up to 20."
3. Out of date: the intro's score line names ten targets at every level (`introScore.ts`).
   - Old: "Hit all ten targets; bonuses for speed and few tiles. Up to 200."
   - New: "Hit every target; bonuses for speed and few tiles. Up to 200."
4. Goal: on Easy and Expert it reads "Hit all eight targets exactly."
   - Old: "Make the running total hit each target."
   - New: "Hit all ten targets exactly."

**Checked against:** `src/lib/arcade/tenDrop.ts` (`stepStream`, `tdApply`, `tdStreamScore`), `TENFALL_LEVELS` and `TENFALL_AGREED` in `src/lib/levels/speedLevels.ts`; the look branch's `src/puzzles/tenDrop.tsx` (press, release, Clear).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Add up | The target shows. Two falling numbers are tapped and the total climbs | Tap tiles to change your total | 4 |
| 2. Hit it | A tile is held, the total it would make shows above it and equals the target. The finger lifts: target hit, the next one steps up | Hold to see where it lands | 5 |
| 3. Double | From a new 0, a number then ×2 are tapped and the total doubles | ×2 saves you tiles | 4 |
| 4. Too far | A tile takes the total over the target and it drops to 0 | Go over and you are back to 0 | 5 |

Expert adds: ÷3. It works like ÷2 and needs no stage. A division that does not come out whole is refused and costs nothing.

**Needs:** a new recording on `tenRev` 9, in clips. Show the finger holding in stage 2.

## 3. Rules page lines (`docs/gameplay/games/tendrop.md`)

1. Controls: this contradicts the page's own Add section and the code, where the release applies the tile.
   - Old: "**Trial** · 90 seconds of play. Tap or click a falling tile to apply it immediately."
   - New: "**Trial** · 90 seconds of play. Tap or click a falling tile to apply it. Pressing shows where the total would land, letting go applies it and sliding off cancels."

## For Joe

Nothing.
