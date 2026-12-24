# Checkout (`checkout`)

Number · 90 s clock · Easy, Normal, Hard, Expert · written for `checkoutRev` 5 and the signed December look

## 1. How to play

**Goal:** Check out every target in order on one board.

**Intro line:** Hold to aim, then release to throw a dart.

**Controls**
- Hold on the board to aim, slide to adjust, let go to throw. Let go off the board to cancel.
- The curved arrow takes back your last dart at this target.
- The round arrow reopens the whole board and starts again from the first target.

**Score well**
- Get to exactly zero with the darts shown as dots. The last dart must land in the green glowing ring.
- The number you finish on closes for the rest of the round. Save the ones later targets need.
- Going below zero, or leaving 1, is a bust: that target starts again.
- If a later target can't be finished, use the round arrow early. Your time and darts still count.

**Scoring:** Finish 150. Speed up to 30, all of it within 60 s. Fewest darts up to 15. No busts 5, less 2½ for each. Not finished: up to 104 (52 on Easy), 24 for each target and a little more for early ones.

**Levels**
- Easy: three targets with three darts each. Any dart can finish.
- Normal: five targets with one to three darts. Finish on a double or the inner bull.
- Hard: uneven numbers. A treble that scores closes that number's treble ring.
- Expert: some numbers are minus. Use every dart shown, and every number you score on closes.

**On a computer:** Z or Backspace takes back a dart.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: how line 2. On Easy any dart can finish, and the ring to finish on now glows green on the other levels.
   - Old: "Hit zero exactly within the darts shown as dots, ending on a double or the inner bull."
   - New: "Hit zero exactly within the darts shown as dots. If a ring glows green, the last dart must land in it or in the inner bull."
2. Out of date: how line 4. The two keys show arrows and no words.
   - Old: "Stuck? Reset round reopens the board at the first target. Your time and darts still count."
   - New: "Stuck? The round arrow reopens the board at the first target. Your time and darts still count."
3. Out of date: help line "Undo dart", for the same reason.
   - Old: "Undo dart takes back a dart at this target, and it no longer counts. A target checked out is final."
   - New: "The curved arrow takes back a dart at this target, and it no longer counts. A target checked out is final."
4. Out of date: help line "Bust". Easy has no double rule, and Expert has one more way to bust.
   - Old: "Bust: below zero, zero without a double, or 1 left. That target starts again; the darts still count."
   - New: "Bust: below zero; from Normal up, also zero without a double, or 1 left; on Expert, also zero with darts to spare. That target starts again; the darts still count."
5. Help line, missing: what a closed number looks like.
   - Old: none
   - New: "A closed number is hatched and its number is grey. A dart there scores nothing but is used up."

**Checked against:** `src/lib/duel/checkoutWedges.ts` (closing, busts, levels, score); the look branch's `src/puzzles/checkoutWedges.tsx` and `src/components/puzzles/number/checkoutLook.tsx` (aim, two icon keys, green ring).

## 2. Intro demo

Normal deal, about 20 s, then loops. It uses the fixed intro example: an ordinary dartboard and the targets 30, 129, 36, 41 and 22.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Throw | Target 30, one dot. A thumb holds on the board, slides to double 15 until the reading says "D15 = 30", and lets go | Hold, slide, let go to throw | 5 |
| 2. Closed | 30 turns mint in the strip. The 15 is hatched and its number goes grey | Your finishing number closes | 3 |
| 3. Three darts | Target 129, three dots: double 20 leaves 89, treble 13 leaves 50, and the inner bull takes it to zero | Reach zero with the darts shown | 5 |
| 4. A trap | Cut to target 41: single 19, then double 11. The 11 closes. Target 22 comes up with one dart, and the aim over double 11 reads "D11 closed = 0" | 22 needed the 11 | 4 |
| 5. Reset | A thumb taps the round arrow: every number opens and target 30 is up again | Stuck? Start the board again | 3 |

**Needs:** one new recording on `checkoutRev` 5 with the new look, played in clips (a cut before stage 4). The throws in stage 3 run at about 1.5 s each. Today's saved demo is on `checkoutRev` 5 but plays on the old screen, and never shows the trap or the reset.

## 3. Rules page lines (`docs/gameplay/games/checkout.md`)

1. Change, Closing wedges: Joe's decision, the number goes grey and has no line through it.
   - Old: "**Agreed** · **Closing wedges** — A finishing double closes that whole numbered wedge for the attempt, including the single and treble. Hatch it and strike through the number. A throw into a closed wedge scores zero and uses a dart without causing a bust. Setup throws leave the board open on Easy and Normal. See the harder levels below."
   - New: "**Agreed** · **Closing wedges** — A finishing double closes that whole numbered wedge for the attempt, including the single and treble. Hatch it and turn its number grey, with no line through it. A throw into a closed wedge scores zero and uses a dart without causing a bust. Setup throws leave the board open on Easy and Normal. See the harder levels below."

## For Joe

Nothing.
