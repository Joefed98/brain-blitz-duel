# Tents and Trees (`tents`)

Logic · 90 s clock (Hard 120 s, Expert 115 s) · Easy, Normal, Hard, Expert · written for `tentsRev` 1 and the signed December look

## 1. How to play

**Goal:** Pitch a tent by every tree, each with a way to a gate.

**Intro line:** Tap a square for a tent, again for grass.

**Controls**
- Tap a square for a tent, again for grass, a third time to clear it.
- The signs give each row's and column's tents. Tents never touch, even diagonally.
- Every tent needs open squares, side by side, all the way to a gate. Trees and tents block it.

**Score well**
- Mark squares that can't hold a tent as grass. You can still walk over it.
- A dark tent has no way out. Look for the tent that blocks it.
- A lit lantern only means there is a way out. The tent can still be in the wrong place.
- A wrong tent costs 5 points, unless your very next tap turns it to grass.

**Scoring:** Finish 150. Speed up to 30, all of it within 45 s on Normal. No wrong tents 20, less 5 for each wrong square. Not finished: up to 130 for right tents, less 10 for each wrong one standing.

**Levels**
- Easy: 8 × 6, every count shown, one gate.
- Normal: 8 × 9, a third of the counts hidden, one gate.
- Hard: 8 × 11, half the counts hidden, two gates. Either gate will do.
- Expert: 8 × 12, half the counts hidden, one gate, and hedges between squares that block the way.

**On a computer:** Click a square. Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 2. The signs are plaques on the edge of the field now, with no posts.
   - Old: "Signposts give each row’s and column’s tents. Tents never touch, even diagonally."
   - New: "The signs give each row’s and column’s tents. Tents never touch, even diagonally."
2. Out of date: help line on the counts, for the same reason.
   - Old: "A signpost turns gold when its row or column has all its tents. A ? sign hides its count."
   - New: "A sign turns gold when its row or column has all its tents. A ? sign hides its count."
3. Help line on the red ring: it also marks two tents that touch, and nothing says so.
   - Old: "A tent with no tree beside it shows a red ring; every tent needs its own tree next to it (not diagonally)."
   - New: "A red ring means the tent has no tree next to it, or touches another tent. Every tent needs its own tree, not diagonally."

**Checked against:** `src/lib/duel/logicDec22/tentsRules.ts`, `grade.server.ts` (`tentsCampGame`), `tents.ts` (`tentsLit`, `tentsLayoutValid`); the look branch's `src/puzzles/tents.tsx` and `tents-dec24.css`.

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Pitch | Two squares beside trees are tapped. A tent drops into each, and a sign turns gold as its count is met | One tent beside each tree | 4 |
| 2. No touching | A tent goes down corner to corner with another. Both get a red ring. The next tap turns it to grass | Tents never touch | 4 |
| 3. A way out | A tent closes the last open square beside an earlier one. That lantern flashes and goes dark. One tap turns the new tent to grass and the lantern lights again | Keep a way to the gate open | 5 |
| 4. Finish | Cut to the last tent. It is pitched, and light runs from the gate to every tent | Every tent lit and every count met | 4 |

Hard and Expert add: a second gate on Hard, which needs no stage of its own. Hedges on Expert need one (3 s): a dark tent beside a hedge, caption "Hedges block the way".

**Needs:** one new recording on `tentsRev` 1, played in clips (the cut skips the middle of the board). The field must have a spot where one tent can shut in another. There is no bundled demo today.

## 3. Rules page lines (`docs/gameplay/games/tents.md`)

1. Keep: the signs and trees, as signed.
   - Old: "**Agreed** · **Clues** — Keep the field, pine trees, canvas tents and wooden signposts. Each visible sign gives the required number of tents in that row or column and turns gold when met. A question mark hides a count for the player to deduce."
   - New: "**Agreed** · **Clues** — Keep the field, pine and round trees, canvas tents and wooden count plaques along the top and left edges. Each visible plaque gives the required number of tents in that row or column and turns dull gold when met. A question mark hides a count for the player to deduce."
2. Controls: missing, the ring on tents that touch.
   - Old: "**Agreed** · Tap or click an available square to pitch a tent, tap again for grass and a third time to clear it. Grass is a player note. A tent without an adjacent tree gets a red ring."
   - New: "**Agreed** · Tap or click an available square to pitch a tent, tap again for grass and a third time to clear it. Grass is a player note. A tent without an adjacent tree, or touching another tent, gets a red ring."
3. Scoring: the full speed times dealt at each level.
   - Old: "| **Agreed** | Speed | 30 | Full credit within **Trial** 45 seconds under the gallery plan. Validate across levels. |"
   - New: "| **Agreed** | Speed | 30 | Full credit within **Trial** 45 seconds on Easy and Normal, 69 on Hard and 85 on Expert. |"

## For Joe

Nothing.
