# Charge & Bank (`chargebank`)

Joulz · 60 s clock · Easy, Normal, Hard, Expert · written for `bankRev` 2 and the signed December look

## 1. How to play

**Goal:** Bank as much charge as you can in 60 seconds.

**Intro line:** Tap Charge as the ring meets the mark.

**Controls**
- Tap the round Charge pad as the closing ring meets its mark.
- Tap the square Bank key to keep what you hold.

**Score well**
- The longer you hold, the more it is worth: up to ×6 after ten seconds.
- Arrows pointing in mean a real surge. It wipes everything you have not banked.
- Arrows pointing out mean a false alarm. Hold on and keep charging.
- Bank after the third light and before a real surge hits for 25 % extra.

**Scoring:** Energy secured 200, all of it when the vault’s bar is full. Nothing without a deposit.

**Levels**
- Easy: slow rings, more room round the mark, and each warning named in words.
- Normal: quicker rings and no words, so read the arrows.
- Hard: the pace changes more, shorter gaps between warnings.
- Expert: the quickest rings, the shortest time to bank, warnings that follow on.

**On a computer:** Space or J to charge, B or Enter to bank.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: Controls line 1: the buttons read Charge and Bank, with no capitals.
   - Old: "Tap CHARGE as the ring meets the mark. Hold what you gain and its multiplier climbs to ×6; tap BANK to keep it."
   - New: "Tap Charge as the ring meets the mark. The longer you hold what you gain, the more it is worth, up to ×6. Tap Bank to keep it."
2. Out of date: BANK: the same two names.
   - Old: "BANK locks CHARGE for half a second and starts the multiplier again. The meter leaks a little while you hold."
   - New: "Bank locks Charge for half a second and starts the multiplier again. The meter leaks a little while you hold."
3. Out of date: Intro line: the same name.
   - Old: "Tap CHARGE as the ring meets the mark."
   - New: "Tap Charge as the ring meets the mark."
4. Out of date: Score: the vault now shows the target as a bar with no number, and the figure given is Normal’s at every level.
   - Old: "Energy secured: all of it at the run’s own target, shown on the vault (about 23,000 on Normal); nothing without a deposit, up to 200."
   - New: "Energy secured: all of it at the run’s own target, when the bar on the vault is full; nothing without a deposit, up to 200."
5. Keys: missing today.
   - Old: none
   - New: "On a computer: Space or J is Charge, and B or Enter is Bank."

**Checked against:** `src/lib/arcade/chargebank2.ts` and `chargebankLevels.ts` (rings, warnings, 25 %, target), `src/puzzles/chargebank.tsx` (keys); the look branch's `chargebankLook2.renderer.ts` (button names, vault bar, arrows).

## 2. Intro demo

Normal deal, about 22 s, then loops. Both controls are on screen with their names. Show a thumb mark on each tap.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Charge | A ring closes on the Charge pad, a thumb taps as it meets the mark, and the dial fills. Three in a row | Tap as the ring meets the mark | 5 |
| 2. Hold and bank | The number on the dial grows with its multiplier, a thumb taps Bank and the vault’s bar fills | Hold for more, Bank to keep it | 5 |
| 3. False alarm | Three lights come on with the arrows pointing out. The demo keeps charging and nothing is lost | Arrows out: hold on | 5 |
| 4. Real surge | Three lights come on with the arrows pointing in, a tap on Bank after the third earns 25 % extra | Arrows in: bank in time | 4 |
| 5. Wiped | The same warning again with no tap on Bank: the surge hits and the dial empties | Too late, and it is gone | 3 |

Hard and Expert add: a ring right after the third light, when it is time to bank.

**Needs:** one new recording on `bankRev` 2, played in clips. The demo draws the thumb marks; play does not. The clip order is fixed by the demo, since the opening of a deal holds one real and one false warning in either order.

## 3. Rules page lines (`docs/gameplay/games/chargebank.md`)

None.

## For Joe

Nothing.
