# Nucleus (`wordsmith`)

Word · 100 s clock (Easy 120, Hard 80, Expert 75) · Easy, Normal, Hard, Expert · written for `wordsmithRev` 8 and the signed December look

## 1. How to play

**Goal:** Reach the target with words that use the centre letter.

**Intro line:** Tap letters, then Enter. Use the centre letter.

**Controls**
- Tap letters to spell a word, then tap Enter. Use the centre letter and each tile once.
- The beads under an outer letter are its uses left: three, then it goes dark. The centre never runs out.
- Shuffle moves the outer letters round. It is free.

**Score well**
- Longer words are worth much more for each letter used. The box shows a word's worth before you enter it.
- Save scarce letters. Using few outer letters earns the last 20 points.
- A word that uses every tile is free. The first one refills every letter.
- No plurals and no verbs ending in -s, such as FINDS.

**Scoring:** Finish 150 for reaching the target. Speed up to 30, all of it within 50 s on Normal. Letter uses up to 20 for spending few outer letters. Not finished: up to 130 for your word value against the target.

**Levels**
- Easy: words of 3 or more letters, worth more each, target 34, 120 s.
- Normal: words of 4 or more letters, target 17, 100 s.
- Hard: words of 5 or more letters, many wanting the same consonants, target 19, 80 s.
- Expert: words of 5 or more letters, most wanting one scarce vowel, target 21, 75 s.

**On a computer:** type the letters, Enter to send, Backspace to take one off, Esc to clear.

**Lines that change in the app** (`src/lib/duel/wordPlay/nucleus.ts`)

1. Out of date: how line "Tap or type letters": 4 letters is Normal's number, shown at every level.
   - Old: "Tap or type letters, then Enter. 4+ letters a word, each tile once, no plurals."
   - New: "Tap or type letters, then Enter. 4+ letters a word (3+ on Easy, 5+ on Hard and Expert), each tile once, no plurals."
2. Out of date: how line "Each outer letter": the uses are the beads under it.
   - Old: "Each outer letter has 3 uses, then goes dark. The centre never runs out."
   - New: "Each outer letter has 3 uses, the beads under it, then goes dark. The centre never runs out."
3. Out of date: how line "Longer words": the box no longer shows the uses.
   - Old: "Longer words are worth much more for each letter used. The box shows a word’s worth and its uses before you Enter."
   - New: "Longer words are worth much more for each letter used. The box shows a word’s worth, and the beads it will use turn blue."
4. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: reach it within 50 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: reach it within 50 s for all of it (55 s on Easy, 45 s on Hard), falling to 0 at the buzzer, up to 30."
5. Out of date: score text, letter uses: "par" is not on the screen or explained.
   - Old: "Letter uses: all of it at par or fewer outer uses, nothing at twice par, up to 20."
   - New: "Letter uses: each board has a low count of outer letter uses to match. All of it at that count or fewer, nothing at twice as many, up to 20."
6. Intro line: the intro has no short line of its own and shows the whole first how line.
   - Old: none
   - New: "Tap letters, then Enter. Use the centre letter."

**Checked against:** `src/lib/duel/wordPlay/nucleus.ts` (level table, uses, refill, target), `src/lib/duel/types.ts` (word values), `score.ts`; the look branch's `src/puzzles/looks/nucleus.tsx` (beads, word box, Shuffle, Clear, Bank, Enter).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Word | A finger taps five letters, the centre among them. The box shows the word and +2; Enter, and the points to go drop by 2 | Use the centre letter, then Enter | 5 |
| 2. No centre | The finger spells a word without the centre: Enter refuses it and no beads are used | No centre letter, no word | 3 |
| 3. Uses | Cut to a letter with one bead left: a word turns the bead blue, Enter spends it and the letter goes dark | Three uses, then it goes dark | 4 |
| 4. Every tile | Cut to a new start, one four-letter word banked: the finger taps every tile, then Enter, and the missing beads come back | Use every tile to refill them all | 6 |

**Needs:** two new recordings on `wordsmithRev` 8, played in clips. Stages 1 to 3 are one run, cut to skip the words that spend the first two beads. Stage 4 is its own run: a word of nine or more letters is worth 15 of Normal's 17, so with more than 1 point banked it ends the round and no refill is seen. It needs quick taps, nine or ten letters in about 4 s. No demo is bundled for Nucleus today. Hard and Expert add nothing to teach, but need example words of five letters.

## 3. Rules page lines (`docs/gameplay/games/wordsmith.md`)

1. Add: the signed look previews the uses on the beads and has no refill mark.
   - Old: "**Agreed** · Preview the charges a word would spend. Show remaining target value and one refill indicator. Rivals see banked progress only."
   - New: "**Agreed** · Preview the charges a word would spend: their beads turn blue. Show remaining target value. No refill indicator; the beads coming back show the refill. Rivals see banked progress only."

## For Joe

1. The rules page says **Agreed**: show one refill indicator. The signed look has none, so nothing says whether the one refill is still to come. Recommend leaving it out, as the demo teaches the refill.
