# Ball Tracker (`balltrack`)

Logic · 60 s clock · Easy, Normal, Hard, Expert · written for `btRev` 12 (the Logic puzzle, never the old arcade run) and the signed December look

## 1. How to play

**Goal:** Set the paddles so every marble finds its cup.

**Intro line:** Tap paddles, then press Go.

**Controls**
- Tap a paddle to change where it starts.
- Press Go: the marbles drop one at a time, in the order shown. Each belongs in the cup of its colour.
- Each paddle sends a marble its way, then flips.

**Score well**
- Follow marble 1 with your eye first, then marble 2 with the paddles it has flipped.
- Change as few paddles as you can. Par is the fewest that solves it.
- A missed Go costs time, and its changes stay counted. Undo and Reset are free before you press Go.
- After a miss, a red ring shows the first wrong cup. Fix that marble first.

**Scoring:** Finish 150. Speed up to 30, all of it within 30 s. Changes 20 at par, falling to 0 at twice par. Not finished: up to 130 for the most marbles one Go sent home, beyond those the start sends home by itself.

**Levels**
- Easy: 3 marbles, 3 paddles, 2 cups, par 1.
- Normal: 5 marbles, 5 paddles, 3 cups, par 2.
- Hard: 7 marbles, 7 paddles, 3 cups, par 3. Two paddles are linked and flip together.
- Expert: 9 marbles, 9 paddles, 4 cups, par 4. Two linked pairs, and one rail crosses another on a bridge.

**On a computer:** click the paddles, Space or Enter for Go, Z or Backspace to undo, R to reset.

**Lines that change in the app** (`src/lib/duel/agreed/ballTrack.ts`)

None: today's lines are right. The computer key list is not: `src/lib/desktopKeys.ts` still gives the old arcade run's keys, "← → ↑ ↓ move" and "Space turn tile". It should say "Click a paddle: flip it", "Space: Go", "Z: undo", "R: reset".

**Checked against:** `src/lib/duel/ballTrackLogic.ts` (boards, flips, links, changes, par), `agreed/ballTrack.ts` and `ballTrack.server.ts` (grade); the look branch's `BallTrackLogicStage.tsx` and `BallTrackBoard.tsx` (buttons, coral ring after a miss, 0.6 s a marble).

## 2. Intro demo

Normal deal (the fixed example, par 2), about 16 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Set | A finger taps the upper right paddle. Its arrow swings over, a teal ring appears and the count reads "1 change" | Tap a paddle to turn it | 3 |
| 2. Go | It presses Go. Five marbles drop one after another, and each paddle flips as a marble leaves it | Each marble flips the paddles | 4 |
| 3. Miss | Marble 1 is blue but went to the green cup: a red ring marks the cup and the chosen start comes back | A red ring: the first wrong cup | 3 |
| 4. Fix | It taps the lower right paddle ("2 changes"), presses Go, and all five marbles land in their own cups | Every marble home on one Go | 6 |

Hard and Expert add: linked paddles, which need a stage of their own on both: one tap turns two paddles joined by a dashed line, and the count goes up by one. Expert's bridge needs no stage.

**Needs:** one new recording on `btRev` 12, one take. No demo is bundled with the app. Any older demo of the arcade marble run must never play here.

## 3. Rules page lines (`docs/gameplay/games/balltrack.md`)

None.

## For Joe

Nothing.
