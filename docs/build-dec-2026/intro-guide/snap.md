# Snap (`snap`)

Speed · 70 s clock · Easy, Normal, Hard, Expert · written for `snapRev` 2 and the signed December look

## 1. How to play

**Goal:** Tap when the new card matches the one before.

**Intro line:** Number, then colour, then two that make ten.

**Controls**
- Read the rule at the top: Number, Colour or Sum to 10.
- Tap the table when the new card and the one before it fit the rule.
- No match? Do nothing and wait for the next card.

**Score well**
- The rule changes during the round. Forget the old one: cards that fit it are there to catch you out.
- Tap fast. An average of 0.45 s earns all the speed points.
- A wrong tap costs 7 points, so do not guess.
- You can miss 2 matches and make 3 wrong taps and still finish.

**Scoring:** Finish 150. Speed up to 30. Clean taps 20, less 7 for each wrong tap. Not finished: up to 130 for the matches you caught, less one match for each wrong tap.

**Levels**
- Easy: 40 cards, two rules (Number, then Colour), slower cards.
- Normal: 60 cards, three rules, 20 cards each.
- Hard: 60 cards, three rules, more cards that fit the old rule.
- Expert: 60 quicker cards, and the rule changes every 10.

**On a computer:** Space or Enter to tap.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line. The strip has moved to the foot of the table.
   - Old: "The bar over the cards shows the run: gold for a match you caught, red for one you missed."
   - New: "The strip under the cards shows each match: gold for one you caught, red for one you missed."

**Checked against:** `src/lib/duel/snap.ts`, `snapLevels.ts`, `standard/snapRules.ts`; the look branch's `src/puzzles/snap.tsx` and `snapLook.tsx` (rule names, tap on the table, strip).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Match | The rule reads Number. Two cards go by with no tap, then a second 7 lands on a 7 and the table is tapped: gold | Same number? Tap | 5 |
| 2. New rule | The rule turns to Colour. Two reds with different numbers land and are tapped | New rule: match the colour | 4 |
| 3. Trap | Still Colour: two 5s in different colours land. No tap | Old rule? Do not tap | 4 |
| 4. Ten | The rule turns to Sum to 10. A 4 lands on a 6 and is tapped | Two that make ten? Tap | 5 |

**Needs:** a new recording on `snapRev` 2, in clips from each rule. The card values here are examples: use the intro example's own.

## 3. Rules page lines (`docs/gameplay/games/snap.md`)

None.

## For Joe

Nothing.
