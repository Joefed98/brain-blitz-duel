# True Colours (`truecolours`)

Speed · 60 s clock · Easy, Normal, Hard, Expert · written for `trueColoursRev` 3 and the signed December look

## 1. How to play

**Goal:** Find the right object for each card.

**Intro line:** Tap the true colour. No match? Find the missing shape and colour.

**Controls**
- Read the two examples side by side. The left one matches. On the right the answer is absent in both shape and colour.
- Tap, click or press the corresponding number from left to right. You can answer as soon as the first card turns.
- An object on the card in its true colour? Tap it on the table.
- None in its true colour? Tap the object whose shape and colour are both missing from the card.

**Score well**
- Look for a true colour first. Only then look for what is missing.
- Get 18 of the 20 cards right to finish.
- A wrong tap loses the card and locks you out for a moment, so look before you grab.
- Quick, right taps earn the speed points.

**Scoring:** Finish 150 with at least 18 of 20 right. Speed up to 30. Accuracy 20, less 4 for each wrong tap or card that runs out. Not finished: up to 130 for right cards less wrong taps.

**Levels**
- Easy: 5 objects, 2 on a card, 3 s a card.
- Normal: 5 objects, 2 on a card, 2.4 s a card.
- Hard: 6 objects, 3 on a card, 2 s a card. Ignore anything upside down.
- Expert: 7 objects, 3 on a card, 1.6 s a card. Some are words: read the word as the object and its ink as the colour.

**Earlier revision 2 copy changes** (`src/lib/duel/instructions.ts`)

1. Help line "Pattern badges": take it out. The signed look has no marks on the objects.
   - Old: "Pattern badges: each colour has its own pattern, on the table and on the card."
   - New: none
2. Goal: says what to do for every card, and leaves the two cases to the controls.
   - Old: "True colour on the card? Grab it. If not, grab the odd one out."
   - New: "Grab the one right object for each card."
3. Intro line.
   - Old: "Tap the object; a wrong grab loses the card."
   - New: "True colour? Tap it. None? Tap the odd one out."

**Checked against:** `src/lib/duel/trueColours.ts` (`tcAnswers`, `TRUE_COLOURS_LEVEL_RULES`, `scoreAgreed`); the look branch's object set (gem, boot, key, lamp, shell, mug, flask).

## 2. Intro demo

Normal deal, 14.1 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. True colours | The table's five objects light up one after another, each in its own colour | Each object has a true colour | 3 |
| 2. A true one | A card flips with an object in its true colour. That object glows on the table and is tapped | Shape and colour match? Tap it | 3.3 |
| 3. None true | Two cards have no match. Dim each object shown by shape or colour. Tap the one left. | No match? Both must be missing | 3.9 |
| 4. A miss | A wrong object is tapped: the tray explains the rule, marks the right answer and turns the next card | A wrong tap loses the card | 3.8 |

**Recorded** on `trueColoursRev` 3. The table glow and dimming in stages 1 to 3 are drawn over the demo only, never in play.

## 3. Rules page lines (`docs/gameplay/games/truecolours.md`)

1. Keep: colour only, as signed.
   - Old: "**Agreed** · Keep the two-rule deduction, stable positions and rapid flips. Print the object key before play. Use matching pattern cues alongside colour."
   - New: "**Agreed** · Keep the two-rule deduction, stable positions and rapid flips. The table shows every object in its true colour throughout. Colour alone tells the objects' colours apart: no patterns or marks."
2. Open details: a test for a cue that is no longer there.
   - Old: "**Agreed** · Check every combination, including an ignored image next to a word. Compare mobile and desktop, and test colour-independent cues. Tune quotas with human results before Ranked."
   - New: "**Agreed** · Check every combination, including an ignored image next to a word. Compare mobile and desktop, and check that the seven colours are easy to tell apart. Tune quotas with human results before Ranked."
3. Levels: missing, the object set. Add under the table.
   - Old: none
   - New: "**Agreed** · The seven objects are gem (red), boot (blue), key (green), lamp (yellow), shell (white), mug (purple) and flask (orange). Words name only these."

## For Joe

Nothing.
