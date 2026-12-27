# Three Cups (`cups`)

Attention · 120 s clock (Easy 115 s) · Easy, Normal, Hard, Expert · written for `cupsRev` 2 and the signed December look

## 1. How to play

**Goal:** Follow the charge. Get 10 of 12 shuffles right.

**Intro line:** Watch the charge, then tap its cup.

**Controls**
- See which cup the charge goes under, then keep your eyes on that cup.
- When the cups stop, tap the cup it is under. You have 5 seconds.
- Taps before the cups stop do nothing.

**Score well**
- Watch your cup only and let the others blur.
- In a fake, two cups start to swap and then go back. Stay with your cup.
- Pick as soon as the cups stop: about 0.8 s earns every speed point.
- A miss costs that shuffle only. Look back at the table: the next one starts at once.

**Scoring:** Finish 150 with at least 10 of the 12 right. Speed up to 30 for quick picks once the cups stop. Accuracy 20, less 8 for each wrong or late pick. Not finished: up to 130 for right picks less wrong ones, as a share of 12.

**Levels**
- Easy: 2 to 6 swaps, a 4th cup from shuffle 7, 1 fake.
- Normal: 3 to 9 swaps, a 4th cup from shuffle 5 and a 5th from 9, 3 fakes.
- Hard: 4 to 10 swaps, a 4th cup from shuffle 4 and a 5th from 8, 4 fakes.
- Expert: 5 to 11 swaps, a 4th cup from shuffle 3 and a 5th from 7, 6 fakes. You need 11 right.

**On a computer:** click a cup, or press 1 to 5, counting from the left.

**Lines that change in the app** (`src/lib/duel/attentionPlay/`)

None: today's lines are right.

**Checked against:** the Three Cups rules and scorer in `src/lib/duel/attentionPlay/`; the look branch's play sheets (table, lamps, 5 s dial).

## 2. Intro demo

Normal deal, about 16 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Watch | The charge glows under a raised cup. The cup comes down over it | See which cup hides the charge | 2 |
| 2. Follow | The cups swap three times. A soft ring stays under the right cup | Keep your eyes on that cup | 3 |
| 3. Pick | The cups stop and the dial starts. The right cup is tapped, the charge shows and a lamp turns gold | Tap it when they stop | 3 |
| 4. A fake | In a later shuffle two cups start to swap, then both go back. The swaps go on and the right cup is tapped | Fake swap: both go back | 5 |
| 5. A miss | A wrong cup is tapped. The right cup lifts to show the charge and a lamp turns red | A miss costs that shuffle only | 3 |

Hard and Expert add: more swaps, more fakes and extra cups sooner. They need no stage of their own.

**Needs:** a new recording on `cupsRev` 2, in clips from shuffle 1 and from a shuffle with a fake. The ring under the cup in stage 2 is drawn over the demo only, never in play.

### On `cupsRev 3` (26 Dec 2026)

This replaces the table above; recorded in `scripts/staged-demos/games/cups.ts`.

| What the demo does | Caption |
|---|---|
| The charge glows under a raised cup, which comes down over it | See which cup hides the charge |
| The cups swap; a soft ring stays under the right one | Keep your eyes on that cup |
| The right cup is tapped | Tap it when they stop |
| The second heat's swaps | Eight heats: get seven right |
| A wrong cup is tapped; the right one lifts and a lamp turns red | A miss costs that heat only |

## 3. Rules page lines (`docs/gameplay/games/cups.md`)

1. Levels, Normal: the number of fakes is missing.
   - Old: "| **Trial** | Normal | Three to nine swaps, fourth cup from round 5 and fifth from 9 |"
   - New: "| **Trial** | Normal | Three to nine swaps, fourth cup from round 5 and fifth from 9, three fakes |"

## For Joe

Nothing.
