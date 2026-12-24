# Counterweight (`balance`)

Number · 90 s clock (120 s on Hard and Expert) · Easy, Normal, Hard, Expert · written for `balanceRev` 6 and the signed December look

## 1. How to play

**Goal:** Balance all the scales from one shared tray.

**Intro line:** Tap a weight, then a hole on any scale.

**Controls**
- Tap a teal weight on the tray, then a hole on any scale.
- Tap a hung weight, then another hole to move it.
- Tap a hung weight twice to put it back on the tray.

**Score well**
- A weight counts more the further out it hangs: weight times the number above its hole.
- Match the two bars above each scale. They show the pull on each side.
- Every teal weight must hang, so check what each scale needs before you share them out.
- Sliding a weight along its own scale is free. Moving it to another scale uses up a hang.

**Scoring:** Finish 150. Speed up to 30, all of it within 60 s (75 s on Hard, 86 s on Expert). Fewest hangs up to 20, all of it if you hang each weight once. Not finished: up to 130 for scales standing level.

**Levels**
- Easy: two short scales and four weights.
- Normal: two scales and five weights, then a second pair.
- Hard: three long scales sharing seven weights.
- Expert: three long scales with no pull numbers, and one of the eight weights must stay on the tray.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Grey weights". They are silver now, and yours are teal.
   - Old: "Grey weights are fixed."
   - New: "Silver weights are fixed. The teal ones are yours."
2. Out of date: how line 1. The new beams have holes with a number above each.
   - Old: "Tap a weight, then a notch on any scale. Further out counts for more."
   - New: "Tap a weight, then a hole on any scale. Further out counts for more."
3. Out of date: help line "A 2 on notch 3", for the same reason.
   - Old: "A 2 on notch 3 equals a 3 on notch 2. Weight times distance must match on both sides."
   - New: "A 2 on hole 3 equals a 3 on hole 2. Weight times distance must match on both sides."
4. Out of date: help line "Levels", for the same reason.
   - Old: "Hard three 10-notch scales sharing seven weights"
   - New: "Hard three 10-hole scales sharing seven weights"
5. Score, Speed: the "?" gives Normal's time at every level.
   - Old: "Speed: finish within 60 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: finish within 60 s (75 s on Hard, 86 s on Expert) for all of it, falling to 0 at the buzzer, up to 30."
6. Help line, missing: the counts at the top.
   - Old: none
   - New: "The count at the top is hangs used and hangs allowed. Par is the number you need if you hang each weight once."

**Checked against:** `src/lib/duel/balanceShared.ts` (hangs, limit, levels, score); the look branch's `balanceShared.tsx` and `balanceLook.tsx` (holes, plates, silver and teal weights, no Confirm button).

## 2. Intro demo

Normal deal, about 19 s, then loops. It uses the first pair of the fixed intro example, with 1, 7, 6, 3 and 9 on the tray.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Hang | A thumb taps the 6 on the tray, then hole 2 on the right of scale A. It hangs, the beam tips and the right bar grows | Tap a weight, then a hole | 4 |
| 2. Slide | The 6 is tapped, then hole 3 further out. The right bar grows again and the hang count stays the same | Further out pulls harder | 4 |
| 3. Wrong scale | The 9 goes on scale A, then is picked up and hung on hole 3 on the left of scale B. The hang count goes up twice | Changing scale costs a hang | 5 |
| 4. Level | The 1 and the 3 go on hole 4 on the left and right of scale A, and the 7 on hole 1 on the left of scale B. Both scales stand level and the next pair comes | Use every weight, all level | 6 |

**Needs:** one new recording on `balanceRev` 6 with the new look, one take. Today's saved demo is on `balanceRev` 6 but plays on the old screen and shows no moves between holes or scales. Hard adds a third scale to the same tray and needs no stage. Expert adds a spare weight that must stay on the tray: give it a stage of its own there.

## 3. Rules page lines (`docs/gameplay/games/balance.md`)

1. Controls: missing, the longer clock on Hard and Expert.
   - Old: "**Trial** · 90 seconds on Normal. Tap or click a weight and then a notch. Lift to move, tap again to return."
   - New: "**Trial** · 90 seconds on Easy and Normal, 120 on Hard and Expert. Tap or click a weight and then a hole. Tap a hung weight and another hole to move it, or tap it again to return it."
2. Scoring: missing, Hard's full speed time.
   - Old: "**Trial** · 150 for all groups, 30 for speed and 20 for par hangs across groups. Par counts required weights only. Test full speed by 60 seconds on Normal and 86 on Expert."
   - New: "**Trial** · 150 for all groups, 30 for speed and 20 for par hangs across groups. Par counts required weights only. Test full speed by 60 seconds on Easy and Normal, 75 on Hard and 86 on Expert."

## For Joe

Nothing.
