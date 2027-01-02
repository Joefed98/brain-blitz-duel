# Charge & Bank (`chargebank`)

Joulz · 60 s clock · Easy, Normal, Hard, Expert · written for `bankRev` 4 (1 Jan 2027), the beat and the catch

## 1. How to play

**Goal:** Bank as much charge as you can in 60 seconds.

**Intro line:** Tap Charge on the beat.

**Controls**
- Tap the round Charge pad on every beat.
- Tap the square Bank key to keep what is on the dial.

**Score well**
- Two good beats raise the multiplier a step, up to ×6, and the beat quickens with it. A missed beat costs one step.
- Chevrons pointing in: a real surge. After the third light two bolts run round the dial. Bank before they meet, for 5 % extra, or lose the lot.
- The catch: tap Charge just as the bolts meet and the dial doubles. Miss it and you lose everything on the dial.
- Chevrons pointing out: a false alarm. Keep to the beat.

**Scoring:** Energy secured 200, all of it at the run’s own target, when the bar on the vault is full. Nothing without a deposit.

**Levels:** each level up has a faster beat, less room round it, a shorter catch and more warnings. Easy names each warning in words.

**On a computer:** Space or J to charge, B or Enter to bank.

**Checked against:** `src/lib/arcade/chargebank4.ts`, `chargebankLevels.ts`, `src/puzzles/chargebank.tsx`, `src/lib/duel/instructions.ts`.

## 2. Intro demo

Normal deal, then loops. One recording on `bankRev` 4, played in clips. The demo draws the thumb marks; play does not.

| Stage | What the demo does | What the player learns (caption) |
|---|---|---|
| 1. The beat | A ring closes on the dial and a thumb taps Charge on every beat; the multiplier climbs | Tap Charge on every beat |
| 2. A miss | One beat goes by untapped and the multiplier drops a step | Miss a beat, lose a step |
| 3. False alarm | Three lights with the chevrons pointing out; the thumb keeps the beat | Arrows out: a false alarm |
| 4. Real surge | Chevrons pointing in, the bolts run, a tap on Bank | Arrows in: bank in time |
| 5. The catch | The bolts meet as the thumb taps Charge: the dial doubles, then a bank | Or tap as the bolts meet: doubled |
| 6. Missed | The same again, tapped too soon: the dial empties | Miss the catch, and it is gone |

## For Joe

Nothing.
