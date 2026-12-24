# Roundabout (`letterwheel`)

Word · 100 s clock (Easy 120, Hard 95, Expert 90) · Easy, Normal, Hard, Expert · written for `wheelRev` 7 and the signed December look

## 1. How to play

**Goal:** Fill the crossword from the letter wheel.

**Intro line:** Drag across the letters and let go.

**Controls**
- Drag across the letters to spell a word, then let go. Use 3 or more, each wheel letter once.
- Or tap the letters, then tap the middle of the wheel to send the word. The × clears it.
- Shuffle moves the wheel's letters round. It is free.

**Score well**
- A word in the crossword turns mint and gives its letters to the words it crosses.
- Tap an empty slot to light its squares and see which letters it has.
- Always spell the whole word, even when some letters are showing.
- Do not guess: a word that isn't real costs 2 accuracy points. Other real words and repeats cost only time.

**Scoring:** Finish 150. Speed up to 30, all of it within 55 s on Normal. Accuracy 20, less 2 for each word that isn't real. Not finished: up to 130 for the share of slots filled.

**Levels**
- Easy: 6 letters, 7 to 9 words, 120 s.
- Normal: 7 letters, 11 to 14 words, 100 s.
- Hard: 7 letters, 16 to 19 words, several with the same ending, 95 s.
- Expert: 8 letters, 20 to 24 words, some made of the same letters, 90 s.

**On a computer:** type the letters, Enter to send, Backspace to take one off, Esc to clear, Space to shuffle.

**Lines that change in the app** (`src/lib/duel/wordPlay/roundabout.ts`)

1. Out of date: how line "Crossword words": solved words are mint now.
   - Old: "Crossword words fill gold and give letters to the words they cross."
   - New: "Crossword words turn mint and give letters to the words they cross."
2. Out of date: how line "Tap a slot": the count of crossed words is gone from the screen.
   - Old: "Tap a slot to see its pattern and how many unsolved words it crosses."
   - New: "Tap a slot to light its squares and see which letters it has."
3. Out of date: help line "Or tap letters": there is no Submit button.
   - Old: "Or tap letters then Submit."
   - New: "Or tap letters then tap the middle of the wheel."
4. Out of date: help line "Lift off the wheel": the × shows only for a tapped word.
   - Old: "Lift off the wheel or × to drop a trace. That costs nothing."
   - New: "Lift off the wheel to drop a word you are dragging, or tap × to clear one you are tapping. Both are free."
5. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: finish within 55 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: finish within 55 s for all of it (63 s on Hard, 74 s on Expert), falling to 0 at the buzzer, up to 30."
6. Intro line: the intro has no short line of its own and shows the whole first how line.
   - Old: none
   - New: "Drag across the letters and let go."

**Checked against:** `src/lib/duel/wordPlay/roundabout.ts` (level table, misses, filled slots), `score.ts`; the look branch's `src/puzzles/letterWheel.tsx` (drag, tapped letters, wheel's middle, ×, Shuffle, keys).

## 2. Intro demo

Normal deal, about 17 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Drag | A finger drags across the wheel, the word grows in its middle, and on letting go it fills its slot in mint | Drag across letters, then let go | 4 |
| 2. Crossing | The filled word has put a letter in a word it crosses. The finger taps that slot, its squares light blue, and drags the whole word | Filled words give you letters | 5 |
| 3. Tap | The finger taps letters one at a time, then the middle of the wheel, and the word goes in | Or tap letters, then the middle | 5 |
| 4. Not a word | The finger drags a jumble: it is refused in the wheel's middle and nothing fills | A word that isn't real costs 2 | 3 |

**Needs:** one new recording on `wheelRev` 7, in one take. No demo is bundled for Roundabout today. No "+3" jar, Submit button or crossing count may appear.

## 3. Rules page lines (`docs/gameplay/games/letterwheel.md`)

1. Add: the signed look shows no crossing count, only the lit slot.
   - Old: "**Agreed** · Show the number of other unsolved slots crossed on selection. A five-letter answer with three crossings can open three fresh clues. Show rivals’ completed slots only."
   - New: "**Agreed** · Selecting a slot lights its squares; no count of crossed slots is shown. A five-letter answer with three crossings can open three fresh clues. Show rivals’ completed slots only."
2. Controls: there is no Submit button.
   - Old: "**Trial** · 100 seconds on Normal. Trace the wheel with a finger or mouse, or select letters and submit. Cancel off the wheel."
   - New: "**Trial** · 100 seconds on Normal. Trace the wheel with a finger or mouse, or tap letters and then the middle of the wheel to send them. Lift off the wheel to cancel a trace; × clears tapped letters."

## For Joe

1. The rules page says **Agreed**: show how many unsolved slots a selected slot crosses. The signed look leaves the count out. Recommend keeping it out, as the crossings can be seen on the board.
