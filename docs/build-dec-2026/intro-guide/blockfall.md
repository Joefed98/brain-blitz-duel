# Blockzone (`blockfall`)

Arcade · Retro · 90 s clock · Easy, Normal, Hard, Expert · written for `blockfallRev` 6 and the signed December look

## 1. How to play

**Goal:** Clear rows, and make the rest fall into more.

**Intro line:** Drag to move, tap to turn.

**Controls**
- Drag sideways to move the piece. Tap to turn it.
- Drag down to make it fall faster. Flick down to drop it at once.
- Tap the Hold box to save a piece for later, once for each piece. The small arrow turns it back.

**Score well**
- Fill a row to clear it. Clearing four at once pays six times as much as one.
- Blocks with nothing under them fall together in one lump. Leave gaps below that they will fill.
- Every row filled by falling blocks pays extra.
- Use the next three pieces to plan. Reach the top and the run ends, but you keep your score.

**Scoring:** One part, up to 200: 3, 7, 12 or 18 for 1, 2, 3 or 4 rows with one piece, and 3 for each row filled by falling blocks, plus 1 for the first 15 of those.

**Levels**
- Easy: empty at the start, slower pieces, longer to slide before they lock.
- Normal: empty at the start.
- Hard: starts with steel blocks up to 4 high, faster pieces.
- Expert: starts with steel blocks up to 7 high and covered gaps, the fastest pieces.

**On a computer:** left and right to move, Up to turn, Z to turn back, Down to fall faster, Space to drop, Shift or C to hold.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Help line "Hold": the box has no word on it, and on a short phone it is at the bottom right.
   - Old: "Hold: tap the reserve, top left, to keep this piece for later. Once for each piece you place."
   - New: "Hold: tap the empty violet box to keep this piece for later. Once for each piece you place."
2. Out of date: Help line "Turn back": the arrow sits beside the Hold box now.
   - Old: "Turn back with the arrow button, top right."
   - New: "Turn back with the small arrow beside the Hold box."
3. Out of date: Help line "A ghost": on a short phone the next three are down the right side.
   - Old: "A ghost shows where the piece will land; the next three show at the top."
   - New: "An outline shows where the piece will land. The next three pieces are always in view."
4. Missing: what the grey blocks are. Add before help line "Levels".
   - Old: none
   - New: "Grey steel blocks on Hard and Expert are there from the start. They fill rows and clear like any others."

**Checked against:** `src/lib/arcade/blockfall.ts`, `retroLevels.ts`; the look branch's `blockfall.tsx`, `blockzoneNeon.renderer.ts` and build sheets at both phone sizes.

## 2. Intro demo

Normal deal, about 15 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Place a piece | A piece is dragged across, tapped once to turn, then flicked down into its outline | Drag, tap, flick down | 4 |
| 2. Clear a row | The next piece fills the last gap in a row. The row clears | Fill a row to clear it | 3 |
| 3. Falling blocks | A clear leaves a lump with nothing under it. It drops in one piece and fills another row, which clears too | Loose blocks fall into new rows | 5 |
| 4. Hold | The thumb taps the Hold box and the piece waits there. The next one comes in | Tap the box to save a piece | 3 |

Hard and Expert add: steel blocks in the well from the start.

**Needs:** new recording on `blockfallRev` 6, cut together from clips of Normal runs; stage 3 needs a stack built for it earlier in the run. There is no bundled demo today; the intro shows a still. The demo draws the thumb mark and swipe trail; play does not.

## 3. Rules page lines (`docs/gameplay/games/blockfall.md`)

None.

## For Joe

Nothing.
