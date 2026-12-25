# Bomb Defusal (`bomb`)

Attention · 75 s clock (Easy 90 s, Hard 72 s, Expert 64 s) · Easy, Normal, Hard, Expert · written for `bombVersion` 4 and the signed December look

## 1. How to play

**Goal:** Defuse the bomb in six steps.

**Intro line:** Read the cards, then cut in the right order.

**Controls**
- Read the cards. Tap a card to light the wires, buttons or switch it means.
- Tap a wire to cut it, or A or B to press it. Each one fills the next step at the bottom.
- Tap Defuse to test your steps. The round arrow puts the panel back for free.

**Score well**
- Find what must come first or last, then fit the rest between.
- Some cuts move the switch. Do the steps that need it as it is now before that cut.
- Work out the whole order before you cut: starting again is free but takes time.
- Check every card before Defuse. A wrong try costs 5 points and 3 s.

**Scoring:** Finish 150 when the bomb is defused. Speed up to 30, all of it within 30 s. No slips 20, less 5 for each failed attempt. Not finished: up to 130 for the steps right from the start, less one for each failed attempt.

**Levels**
- Easy: 5 wires, 4 steps, 90 s.
- Normal: 7 wires, 6 steps, and one cut moves the switch, 75 s.
- Hard: the switch moves twice, 72 s.
- Expert: a cut also turns another wire a new colour, and each step is checked as you make it, 64 s.

**On a computer:** 1 to 7 cut a wire, A and B press a button, Enter is Defuse and R puts the panel back.

**Lines that change in the app** (`src/lib/duel/attentionPlay/bombDefusal.ts`)

1. Out of date: the cards are short phrases now and say "straight after".
   - Old: "Before means any earlier step. “The very next step” means nothing in between."
   - New: "Before means any earlier step. “Straight after” means nothing in between."
2. Missing: tapping a card shows what it means.
   - Old: none
   - New: "Tap a card to light the wires, buttons or switch it means."
3. How line 3: Reset has no word on it now, only a round arrow.
   - Old: "Tap Defuse to test your steps. Reset puts the panel back for free."
   - New: "Tap Defuse to test your steps. The round arrow puts the panel back for free."
4. Missing: the keys on a computer.
   - Old: none
   - New: "On a computer, 1 to 7 cut the wires, A and B press the buttons, Enter is Defuse and R puts the panel back."

**Checked against:** `src/lib/duel/attentionPlay/bombDefusal.ts`, `src/lib/duel/bomb.server.ts`; the look branch's phrase cards and bottom row.

## 2. Intro demo

Normal deal, about 20 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Read | A card is tapped. It lifts, and the wire and switch it names light up on the bomb | Tap a card to see what it means | 4 |
| 2. Cut | The wire that must go first is cut. Its number drops into the first step | Tap a wire to cut it | 4 |
| 3. Switch | A button is pressed while the switch is where its card wants it. Then a cut moves the switch | Some cuts move the switch | 6 |
| 4. Defuse | The last steps fill quickly. Defuse is tapped and the bomb goes quiet | Six steps, then Defuse | 6 |

Hard and Expert add: a second switch move, a wire that changes colour, and on Expert a check on every step. They need no stage of their own.

**Needs:** a new recording on `bombVersion` 4, in clips, with a tap mark. `src/lib/duel/introDemo.functions.ts` turns away any bomb demo that is not version 3, so that line must change too or the new demo will not play.

## 3. Rules page lines (`docs/gameplay/games/bomb.md`)

1. Controls: the clues are phrase cards, and a tap on one lights its parts.
   - Old: "**Trial** · 75 seconds on Normal. Select wires and keys in sequence, inspect the effects, then press Defuse. Reset restores the initial panel."
   - New: "**Trial** · 75 seconds on Normal. The clues are cards with a short phrase each. Tap a card to light the parts it means. Select wires and buttons in sequence, see the effects, then press Defuse. Reset restores the initial panel."

## For Joe

Nothing.
