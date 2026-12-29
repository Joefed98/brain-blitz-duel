# Crowns (`queens`)

Logic · 90 s clock (Easy 60 s, Hard and Expert 120 s) · Easy, Normal, Hard, Expert · written for `queensRev` 2 and the signed December look

## 1. How to play

**Goal:** Give every row, column and region its crowns.

**Intro line:** Tap twice for a crown; crowns never touch.

**Controls**
- Tap a square once for ✕, twice for a crown, again to clear.
- Each row, column and coloured region needs 1 crown, or 2 on Expert.
- No two crowns touch, not even at a corner.

**Score well**
- Start with the smallest region. It has the fewest places for a crown.
- Use ✕ to rule squares out. It is only your note and never costs points by itself.
- A crown that breaks a rule turns red and costs 5 points, even if you take it off.
- To take off your last ✕, press Undo. Tapping it again places a crown.

**Scoring:** Finish 150. Speed up to 30, all of it within 40 s on Normal. No clashes 20, less 5 for each crown placed where it clashes. Not finished: up to 130 for right crowns, less wrong ones.

**Levels**
- Easy: 5 × 5, one crown each, 60 s.
- Normal: 7 × 7, one crown each, 90 s.
- Hard: 9 × 9, one crown each, fewer easy starts, 120 s.
- Expert: 10 × 10, two crowns in every row, column and region, 120 s. Two can share a row if they don't touch.

**On a computer:** Click a square. Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Borders". The button is called Pattern now.
   - Old: "Borders draws the regions’ edges in high contrast."
   - New: "Pattern draws the regions’ edges in high contrast."
2. Out of date: the score line gives Normal's 40 s at every level. Easy is 20 s, Hard 60 s and Expert 90 s.
   - Old: "Speed: finish within 40 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 40 s for all of it, falling to 0 at the buzzer (Easy 20 s, Hard 60 s, Expert 90 s), up to 30."
3. Out of date: the short intro goal. Expert needs two crowns, so use the full goal.
   - Old: "One crown in every row, column and region."
   - New: "Give every row, column and region its crowns."
4. Help line on clearing a ✕: missing, and a second tap can cost 5 points.
   - Old: none
   - New: "To take off your last ✕, press Undo: tapping it again places a crown, and that costs 5 if it clashes."

**Checked against:** `src/lib/duel/agreed/queens.ts` (`queensConflictPlacements`), `queens.ts` (`QUEENS_LEVEL_RULES`); the look branch's `src/puzzles/queens.tsx` (`NEXT`, `quota`), and its sheets of the built screen.

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Crown | A square in a small region is tapped twice: ✕, then a crown. The line above the buttons counts its row, column and region | Tap twice for a crown | 4 |
| 2. Rule out | Squares in its row, and one at its corner, are tapped once each for a ✕ | One tap rules a square out | 4 |
| 3. A clash | A crown goes down corner to corner with the first. Both turn red, and Undo is pressed | Crowns never touch | 4 |
| 4. Finish | Cut to the last two crowns. They go in and the whole board lights up | One each: row, column, region | 5 |

Hard and Expert add: two crowns each on Expert, which needs its own stage there (3 s): two crowns stand apart in one row, caption "Expert: two each, still apart".

**Needs:** one new recording on `queensRev` 2, played in clips. The recording needs a clash in it, so it must not be used as an example of a full score. There is no bundled demo today.

## 3. Rules page lines (`docs/gameplay/games/queens.md`)

1. Change: where the quota stands, as Joe decided on 24 December.
   - Old: "**Agreed** · Show the quota beside the board before play. On Expert two crowns may share a row if separated. Adjacent crowns remain illegal. Treat a correct exclusion as a note, never a scored action."
   - New: "**Agreed** · Show the quota in a line above the buttons from the start and throughout play. On Expert two crowns may share a row if separated. Adjacent crowns remain illegal. Treat a correct exclusion as a note, never a scored action."
2. Add: the pattern has a button, and the counts share the quota's line.
   - Old: "**Agreed** · Show counts per selected row, column and region and an optional high-contrast boundary pattern. A narrow region can eliminate two columns before the first crown. Rivals see placed crowns only."
   - New: "**Agreed** · Once a square is tapped, the quota line shows the counts for its row, column and region. The Pattern button switches on a high-contrast boundary pattern. A narrow region can eliminate two columns before the first crown. Rivals see placed crowns only."

## For Joe

- Clearing a ✕ by tapping passes through a crown, and that costs 5 points if the crown clashes. Recommended: make it free when the very next tap clears the square, as Tents and Trees does for grass.
