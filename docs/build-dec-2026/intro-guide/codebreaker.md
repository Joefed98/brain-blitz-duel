# Codebreaker (`codebreaker`)

Logic · 75 s clock (Easy 60 s, Hard 90 s, Expert 110 s) · Easy, Normal, Hard, Expert · written for `codebreakerRev` 3 (26 December 2026) and the signed December look

## 1. How to play

**Goal:** Crack the hidden colour code in as few tries as you can.

**Intro:** Two rows are marked for you. Crack the code. Fill a row, then press Check.

**Controls**
- Two Free rows are already marked and use no tries. Read them together first.
- Tap colours to fill the gold row, then press Check. Tap a peg to lift it out.
- A red pin: a right colour in the right place. A yellow ring: a right colour in the wrong place.

**Score well**
- Pick each row so it could be the code, given every mark so far.
- The pins and rings never say which pegs they mean, so compare rows to work it out.
- Tap the key under a colour to cross it out, again to tick it. Only you see these notes.
- Reach the Target number of tries, or fewer, for all the tries points. The marks alone are always enough for it.

**Scoring:** Finish 150. Speed up to 30, all of it within 30 s on Normal. Tries 20 at the target, falling to 0 on the last try. Not cracked: up to 130 for how far your tries narrowed the code down after the Free rows.

**Levels**
- Easy: 3 pegs, 6 colours, no colour twice, 5 tries, target 3.
- Normal: 4 pegs, 6 colours, colours can repeat, 6 tries, target 3.
- Hard: 5 pegs, 7 colours, 7 tries, target 4.
- Expert: 6 pegs, 8 colours, 8 tries, target 5.

**On a computer:** 1 to 8 pick colours, Backspace lifts the last peg, Escape clears the row, Enter checks.

**Lines that changed for `codebreakerRev` 2** (`src/lib/duel/agreed/codebreaker.ts`; the words now are `src/lib/duel/puzzlesB/codebreaker.ts`)

1. Out of date: how line 3. The marks are red pins and yellow rings now.
   - Old: "A gold bead is a right colour in the right place; a gold ring a right colour in the wrong place."
   - New: "A red pin is a right colour in the right place; a yellow ring a right colour in the wrong place."
2. Out of date: how line 1. The row is labelled Free on the board, with no 0.
   - Old: "Row 0 is free: one try already marked, the same for everyone. Start from what it tells you."
   - New: "The Free row is already marked, the same for everyone, and uses no try. Start from what it tells you."
3. Out of date: help line "Every peg has a shape": take it out. The pegs are told apart by colour alone.
   - Old: "Every peg has a shape etched in the glass, so colour is never the only clue."
   - New: none
4. Out of date: help line "The marks never say which pegs", for the new marks.
   - Old: "The marks never say which pegs. The code AABC against a try of AAAA shows two beads and no rings."
   - New: "The marks never say which pegs. If the code is red, red, blue, green, a row of four reds shows two red pins and no rings."
5. Out of date: help line "Long-press a colour". Each colour has its own note key now.
   - Old: "Long-press a colour in the tray to strike it out, again to tick it as in the code. Notes are yours alone."
   - New: "Tap the key under a colour to cross it out, again to tick it, again to clear. Notes are yours alone."
6. Out of date: help line "A row you have tried", for the Free row's name.
   - Old: "A row you have tried can’t be played again, and row 0 is never the code."
   - New: "A row you have tried can’t be played again, and the Free row is never the code."
7. Out of date: the Tries line gives Normal's figures at every level, and names row 0.
   - Old: "Tries: crack it in 5 tries or fewer for all of it, falling to 0 on try 8; row 0 never counts, up to 20."
   - New: "Tries: crack it by the Target for all of it, falling to 0 on the last try; the Free row never counts, up to 20."
8. Out of date: the Not cracked line names row 0.
   - Old: "Not cracked: how far your tries narrowed the code down after row 0, up to 130."
   - New: "Not cracked: how far your tries narrowed the code down after the Free row, up to 130."
9. Speed line: missing, the time that earns it all.
   - Old: "Speed: crack it sooner for more, falling to 0 at the buzzer, up to 30."
   - New: "Speed: crack it within 40 s for all of it, falling to 0 at the buzzer (Easy 30 s, Hard 50 s, Expert 60 s), up to 30."
10. How line 2: "lit" is now gold.
    - Old: "Tap colours from the tray to fill the lit row, then press Check."
    - New: "Tap colours to fill the gold row, then press Check."
11. Intro line.
    - Old: "Fill a row from the tray, then Check."
    - New: "Fill a row with colours, then press Check."

**Checked against:** `src/lib/duel/agreed/codebreaker.ts` and `codebreaker.server.ts` (Free row, grade), `codebreakerLevels.ts`, `codebreaker.ts` (marks); the look branch's `src/puzzles/codebreaker.tsx` and `CodeBoard.tsx` (red pins, yellow rings, note keys, no shapes).

## 2. Intro demo

Normal deal (the fixed example), about 20 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Free rows | Both teal Free rows light, one after the other | Two rows are already marked | 3 |
| 2. No marks | The first Free row (blue, red, blue, red) has a dash: the finger crosses out red, then blue | No marks: cross both colours out | 4 |
| 3. Fill | A finger taps green, green, yellow, yellow. The gold row fills from the left, then it presses Check | Fill the row, press Check | 4 |
| 4. Marks | Two red pins and two yellow rings drop in. A pin and the peg it means glow, then a ring and its peg | Red: right place. Yellow: wrong | 4 |
| 5. Crack | It fills yellow, green, green, yellow and presses Check: four red pins, and the board wins | All red pins: cracked | 5 |

Hard and Expert add: nothing new, only longer rows and more colours. Easy never repeats a colour.

**Needs:** one recording on `codebreakerRev` 3, cut into clips. The glow on the pegs in stage 4 is drawn over the demo only: in play the marks never say which peg, so the caption must be read as an explanation. No demo is bundled with the app.

## 3. Rules page lines (`docs/gameplay/games/codebreaker.md`; `codebreakerRev` 2, kept as the record)

1. Controls: the colour-only line. Joe's decision takes the symbols off the pegs, and each colour has a note key.
   - Old: "**Trial** · 120 seconds on Normal. Select coloured, symbol-marked pegs or use number keys. Lift, clear, make private notes and submit a complete row with Check."
   - New: "**Trial** · 120 seconds on Normal. Select coloured pegs or use number keys. Colour alone tells the pegs apart: no symbols or marks on them. Lift, clear, make private notes with the key under each colour and submit a complete row with Check."
2. Keep: the marks as signed.
   - Old: "**Agreed** · Keep exact-position beads and misplaced rings with no position labels. Score exact matches first, then match each remaining occurrence at most once. Preserve the whole attempt history."
   - New: "**Agreed** · Keep a red pin for each peg in the right place and a yellow ring for each right colour in the wrong place, with no position labels. Score exact matches first, then match each remaining occurrence at most once. Preserve the whole attempt history."

## For Joe

Nothing.
