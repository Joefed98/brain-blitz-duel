# Strikeout (`strikeout`)

Word · 100 s clock (Easy 120, Expert 70) · Easy, Normal, Hard, Expert · written for `strikeoutRev` 10 and the signed December look

## 1. How to play

**Goal:** Work out five long words before your strikes run out.

**Intro line:** Tap a word, then a letter.

**Controls**
- Tap a word, then a letter. Every copy of it in that word shows. A miss is a strike.
- Tap Share a letter, pick a consonant, then confirm. It is tried on every unfinished word, once a round.
- Know the word? Tap Solve, type the missing letters, then tap Solve again.

**Score well**
- Share a consonant that could sit in several words. Any hit counts as a hit; a miss in all is one strike.
- The dots beside a word are its vowel guesses left. Each vowel you try takes one, right or wrong.
- Solve as soon as you know the word. It still works with no vowel guesses left.
- Every strike costs 2 accuracy points, and the last strike ends the round.

**Scoring:** Finish 150 for all five words. Speed up to 30, all of it within 45 s on Normal. Accuracy 20, less 2 for each strike. Not finished: up to 130 for words solved and letters shown.

**Levels**
- Easy: 4 letters of each word showing, 4 vowel guesses a word, 14 strikes, 120 s.
- Normal: 2 or 3 letters showing, 3 vowel guesses, 12 strikes, 100 s.
- Hard: first letter only, 2 vowel guesses, words that start alike, 100 s.
- Expert: first letter only, 2 vowel guesses, words with close look-alikes, 70 s.

**On a computer:** type letters, Enter for Solve, Backspace to delete.

**Lines that change in the app** (`src/lib/duel/wordPlay/strikeout.ts`)

1. Out of date: how line "Share": the button is called Share a letter.
   - Old: "Share tries one consonant on every unfinished word, once a round."
   - New: "Share a letter tries one consonant on every unfinished word, once a round."
2. Out of date: help line "Sharing": the button's name, and how to confirm.
   - Old: "Sharing: tap Share, pick a consonant and the words it will be tried on light up; then confirm. A hit in any word is a hit; a miss in all of them is one strike."
   - New: "Sharing: tap Share a letter and pick a consonant. The words it will be tried on light up; tap the button again to confirm, or Cancel. A hit in any word is a hit; a miss in all of them is one strike."
3. Out of date: help line "Vowels": gives Normal's number at every level and does not name the dots.
   - Old: "Vowels are A E I O U. Each word allows 3 vowel guesses on Normal, right or wrong. A shared guess never uses one, and Solve stays open with none left."
   - New: "Vowels are A E I O U. The dots beside a word are its vowel guesses left, spent right or wrong. A shared guess never uses one, and Solve stays open with none left."
4. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: finish within 45 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: finish within 45 s for all of it (50 s on Hard and Expert), falling to 0 at the buzzer, up to 30."
5. Goal: the short intro's goal, which is true at every level.
   - Old: "Work out five long words before you run out of strikes (12 on Normal)."
   - New: "Work out five long words before your strikes run out."

**Checked against:** `src/lib/duel/wordPlay/strikeout.ts` (level table, strikes, vowels, share), `score.ts`; the look branch's `src/puzzles/strikeoutPlay.tsx` (Share, Solve, dots) and `src/components/puzzles/LetterKeypad.tsx` (keys).

## 2. Intro demo

Normal deal, about 20 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Guess | A finger taps a word, it lights up, then taps a consonant: every copy shows in that word | Tap a word, then a letter | 4 |
| 2. A strike | The finger taps a letter that is not there: its key is struck through in coral and a strike goes | A miss is a strike | 3 |
| 3. Vowel | The finger taps a vowel in the word: it shows, and one dot beside the word goes out | Each vowel tried uses a dot | 3 |
| 4. Share | The finger taps Share a letter, then T: the words it will be tried on light up. It taps Share T and T shows in two of them | Share tries every open word once | 5 |
| 5. Solve | The finger taps Solve, types the missing letters in blue, taps Solve again, and the word turns mint | Know it? Tap Solve and type it | 5 |

**Needs:** one new recording on `strikeoutRev` 10, played in clips (cut before stage 5 to a word with two or three letters missing). No demo is bundled for Strikeout today. The letter shared is any consonant that hits in two words of the example; T is the caption's stand-in. The still example on the intro says "One word at a time" and shows the older board, so it needs replacing too. Hard and Expert add nothing to teach.

## 3. Rules page lines (`docs/gameplay/games/strikeout.md`)

None.

## For Joe

Nothing.
