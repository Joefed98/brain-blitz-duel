# Double Take (`spotdiff`)

Attention · 60 s clock (Hard 75 s, Expert 90 s) · Easy, Normal, Hard, Expert · written for `spotRev` 6 and the signed December look

## 1. How to play

**Goal:** Find six differences in each of two pictures.

**Intro line:** Compare the two panels. Tap what changed.

**Controls**
- Compare the top panel with the bottom one.
- Tap a difference in either panel, in any order. A gold ring marks it in both.
- Find them all and the second picture opens by itself. Next picture moves on early, with no way back.

**Score well**
- Work across the panels in strips so you miss nothing.
- Keep the wrong taps low: the red dots show how many you have used in this picture.
- One clock runs for both pictures, so save time for the second.
- Each wrong tap costs 5 accuracy points, and more than 5 in one picture means you cannot finish.

**Scoring:** Finish 150 with every difference found and no more wrong taps than allowed. Speed up to 30, all of it within 40 s. Accuracy 20, less 5 for each wrong tap. Not finished: up to 130, 10 for each difference and more for early ones, less 4 for each wrong tap.

**Levels**
- Easy: 4 a picture, larger changes, 8 wrong taps allowed in each, 60 s.
- Normal: 6 a picture, 5 wrong taps allowed, 60 s.
- Hard: 8 a picture, smaller changes, 3 wrong taps allowed, 75 s.
- Expert: 9 a picture, the smallest changes, 2 wrong taps allowed, 90 s.

**On a computer:** click a difference. Or press Tab for the picture, move with the arrows and mark with Space. Enter or N opens the next picture.

**Lines that change in the app** (`src/lib/duel/attentionPlay/`)

None: today's lines are right.

**Checked against:** the Double Take rules and scorer in `src/lib/duel/attentionPlay/`, `src/puzzles/spotTheDifference.tsx`; the look branch's play sheets.

## 2. Intro demo

Normal deal, about 15 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Compare | Both panels show the night market. A soft light rests on the awning at the top, then on the same awning below, which has changed | Compare the two panels | 4 |
| 2. Tap it | A thumb taps the awning in the bottom panel. A gold ring comes up in both and the count goes to 1 / 6 | Tap what changed, in either panel | 4 |
| 3. A miss | A tap lands where nothing changed. A red dot fills | Wrong taps cost points | 3 |
| 4. Next picture | The last difference is ringed, the count reaches 6 / 6 and the second picture opens | Find all six for the next picture | 4 |

Hard and Expert add: more and smaller changes with fewer wrong taps. They need no stage of their own.

**Needs:** a new recording on `spotRev` 6 with the intro's own market picture, in clips so that stage 4 can jump to the last find. The light in stage 1 is drawn over the demo only.

## 3. Rules page lines (`docs/gameplay/games/spotdiff.md`)

None.

## For Joe

Nothing.
