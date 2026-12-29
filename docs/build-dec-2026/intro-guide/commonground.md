# Common Ground (`commonground`)

Attention · 60 s clock · Easy, Normal, Hard, Expert · written for `commonGroundRev` 2 and the signed December look

## 1. How to play

**Goal:** Find the one picture both cards share, 22 times.

**Intro line:** Tap the picture that is on both cards.

**Controls**
- One picture is on both cards. Tap it on either card.
- The bottom card moves up and a new one comes in below.
- A wrong tap locks the cards for a moment.

**Score well**
- Pick one picture on the top card and look for it below. No match? Try the next one.
- It may be bigger, smaller, turned or facing the other way. Look at the shape.
- Do not guess: a wrong tap costs 4 points and 0.8 s.

**Scoring:** Finish 150 at 22 pairs. Speed up to 30, all of it within 36 s. Accuracy 20, less 4 for each wrong tap. Not finished: up to 130 for pairs less wrong taps, as a share of the goal.

**Levels**
- Easy: 6 pictures a card, 24 pairs.
- Normal: 8 pictures a card, 22 pairs.
- Hard: 9 pictures a card, more varied in size, 20 pairs.
- Expert: 10 pictures a card, many alike in outline, 18 pairs.

**Lines that change in the app** (`src/lib/duel/attentionPlay/`)

None: today's lines are right. If Joe picks 0.5 s for the lock, "A wrong tap locks the cards for 0.8 s." changes with it.

**Checked against:** the Common Ground rules and scorer in `src/lib/duel/attentionPlay/`; the look branch's play sheets and `docs/build-dec-2026/differences/`.

## 2. Intro demo

Normal deal, about 14 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Find it | Two cards show. The shared picture is tapped and gets a gold ring | Tap the picture on both cards | 4 |
| 2. New card | The bottom card moves up and a new one comes in. The next shared picture is tapped | A new card comes each time | 3 |
| 3. Turned | The shared picture is small on one card, large and turned on the other. A ring shows on both, then it is tapped | It may be turned or resized | 4 |
| 4. A miss | A picture on one card only is tapped. It gets a red ring and the lock counts down | A wrong tap locks the cards | 3 |

Hard and Expert add: more pictures and pictures that look alike. They need no stage of their own.

**Needs:** a new recording on `commonGroundRev` 2, in clips so that stage 3 lands on a turned pair. The ring on both cards before the tap in stage 3 is drawn over the demo only.

## 3. Rules page lines (`docs/gameplay/games/commonground.md`)

None.

## For Joe

1. The lock after a wrong tap: the signed picture says 0.5 s, the rules page and the game say 0.8 s. Recommend 0.8 s, as built.
