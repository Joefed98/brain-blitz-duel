# Ballpark (`numline`)

Number · 90 s clock (75 s on Expert) · Easy, Normal, Hard, Expert · written for `ballparkRev` 2 and the signed December look

## 1. How to play

**Goal:** Place each number on the line.

**Intro line:** Drag the marker, then tap Place.

**Controls**
- Drag up or down the ruler. The orange line shows where your mark will land.
- Tap Place to lock it in. A placed mark can't be moved.

**Score well**
- Read both ends first: the scale changes on each of the three lines.
- The longer dash is halfway. Work out from there.
- A good estimate is enough. You don't need the exact answer.
- Being close matters most. Speed points shrink when your marks are far out.

**Scoring:** Accuracy 150. Speed up to 30, all of it within 60 s (45 s on Expert), scaled by your accuracy. Consistency up to 20 for how many marks land close enough for full points. Not finished: up to 130.

**Levels**
- Easy: easy numbers, and every tenth of the line is numbered.
- Normal: the same dashes with no numbers on them.
- Hard: three dashes, harder numbers and a line from minus 100 to 100.
- Expert: one dash at halfway, a line up to 10,000 and only 75 s.

**On a computer:** Up and Down move the marker, with Shift for small steps. Enter places it.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "The gold line". It is orange in the new look.
   - Old: "The gold line shows where the mark will land."
   - New: "The orange line shows where the mark will land."
2. Score, Speed: the "?" gives Normal's time at every level, and Expert's is 45 s.
   - Old: "Speed: place them all within 60 s for all of it, falling to 0 at the buzzer, times your accuracy, up to 30."
   - New: "Speed: place them all within 60 s (45 s on Expert) for all of it, falling to 0 at the buzzer, times your accuracy, up to 30."

**Checked against:** `src/lib/duel/ballparkLines.ts` (lines, dashes, tolerance, score); the look branch's `numlineRuler.tsx` and `ballparkLook.tsx` (upright ruler, orange line, Place).

## 2. Intro demo

Normal deal, about 16 s, then loops. It uses the fixed intro example: a first line from 0 to 1.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Place | The number is 4/5. A thumb drags the orange line up to the eighth dash and taps Place. A numbered blue pin stays there | Drag to the spot, tap Place | 5 |
| 2. Use the middle | The number is 53%. The line stops on the longer middle dash, moves up a touch, and Place is tapped | The long dash is halfway | 4 |
| 3. See how close | Cut to the fifth mark. After Place, the true spots open beside the five pins with how far out each one was | See how close you were | 4 |
| 4. New line | The ruler changes to 0 to 100 and the first number is 2² + 2 | New line, new scale | 3 |

**Needs:** one new recording on `ballparkRev` 2 with the new look, played in clips (a cut before stage 3). The true spots show for 1.5 s in play, so stage 3 holds that picture longer. Today's saved demo is on `ballparkRev` 2 but plays on the old screen.

### On `ballparkRev 3` (26 Dec 2026)

This replaces the table above; recorded in `scripts/staged-demos/games/numline.ts`.

| What the demo does | Caption |
|---|---|
| 4/5 is placed | Drag to the spot, tap Place |
| The mark at 0.73 is named and stays on the ruler with its value | Then name the marked spot |
| The last number is placed and the true spots open | See how close you were |
| The ruler changes to 0 to 100 | New line, new scale |

## 3. Rules page lines (`docs/gameplay/games/numline.md`)

1. Scoring: missing, the clock and the full speed times. Add under the table.
   - Old: none
   - New: "**Trial** · 90 seconds, or 75 on Expert. Full speed credit within 60 seconds, or 45 on Expert."

## For Joe

Nothing.
