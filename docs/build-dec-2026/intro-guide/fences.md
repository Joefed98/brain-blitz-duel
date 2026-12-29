# Loopline (`fences`)

Logic · 90 s clock (Hard and Expert 120 s) · Easy, Normal, Hard, Expert · written for `fencesRev` 2 and the signed December look

## 1. How to play

**Goal:** Draw one closed loop along the grid lines.

**Intro line:** Tap an edge to draw a line.

**Controls**
- Tap an edge for a line, again for a ✕ (no line), again to clear it. Drag to draw several.
- Each number is how many of its sides the loop uses.
- Two edges with matching tags are both on the loop, or both off it.

**Score well**
- Start at the 0s and 3s, and put a ✕ on every edge you can rule out.
- When you settle a tagged edge, settle its partner straight away.
- Separate pieces are fine while you draw. They must all join up at the end.
- A branch, too many sides on a number or a loop closed too soon costs points, even if you undo it.

**Scoring:** Finish 150. Speed up to 30, all of it within 45 s on Easy and Normal, 48 s on Hard, 74 s on Expert. Clean strokes 20, less 5 for each that breaks a rule. Not finished: up to 130 for lines on the loop less lines off it.

**Levels**
- Easy: 5 × 5, one pair marked =.
- Normal: 6 × 6, two pairs marked A and B. One pair is on the loop, one is off.
- Hard: 7 × 7, three pairs. One has no number beside it.
- Expert: 8 × 8, one pair marked ≠. Exactly one of its two edges is on the loop.

**On a computer:** click or drag along the edges, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/agreed/loopline.ts`)

1. Out of date: how line 3. Only Normal and Hard have letters; Easy's tags are "=".
   - Old: "Two edges with the same letter are both on the loop, or both off it."
   - New: "Two edges with matching tags are both on the loop, or both off it."
2. Out of date: help line "Tap a lettered edge", for the same reason.
   - Old: "Tap a lettered edge and its partner lights up. Nothing is drawn for you."
   - New: "Tap a tagged edge and both its tags turn gold. The partner is not drawn for you."
3. Out of date: the Speed line gives Normal's time at every level. Hard is 48 s and Expert 74 s.
   - Old: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer (Hard 48 s, Expert 74 s), up to 30."

**Checked against:** `src/lib/duel/agreed/loopline.ts` (levels, charged strokes), `loopTies.ts`, `loopline.server.ts`; the look branch's `src/puzzles/fences.tsx` and `LoopBoard.tsx` (tags, tap order, a drag that starts on a line erases).

## 2. Intro demo

Normal deal (the fixed example), about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Draw | A finger taps the top, left and right edges of the 3 in the top right corner. Three lines light up and the 3 has all its sides | A number counts its lines | 4 |
| 2. Drag | From the end of the right-hand line it drags down the edge of the board: five lines in one stroke | Drag to draw several | 3 |
| 3. Rule out | It taps an edge of the 0 in the bottom left corner twice, quickly: a line, then a ✕ | Tap twice for a ✕, no line | 3 |
| 4. Pair | It taps the bottom right edge tagged A. Both A tags turn gold; it taps the other A edge as well | Same tag: both on or both off | 4 |
| 5. Close | Cut to the last gap: one line closes the loop and the board wins | Close one loop to win | 4 |

Hard and Expert add: Expert's ≠ pair needs stage 4 of its own: one edge gets a line and its partner a ✕, with the caption "≠ means only one of the two".

**Needs:** one new recording on `fencesRev` 2, cut into clips (the middle of the solve is skipped). The double tap in stage 3 must be under 1 s apart, or it could count as a stroke against the player. No demo is bundled with the app.

## 3. Rules page lines (`docs/gameplay/games/fences.md`)

None.

## For Joe

Nothing.
