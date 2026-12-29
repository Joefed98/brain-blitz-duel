# Forage (`wordhunt`)

Word · 100 s clock (Easy 120, Hard 80, Expert 75) · Easy, Normal, Hard, Expert · written for `wordHuntRev` 7 and the signed December look

## 1. How to play

**Goal:** Reach the target, then light the tiles.

**Intro line:** Drag or tap through touching letters.

**Controls**
- Drag through touching letters, slants too, and let go to enter the word.
- Or tap the letters, then tap the word under the board to enter it.
- Tap the last letter again to take it off.

**Score well**
- Letters are worth the number in their corner. The gold tile doubles the word.
- Six letters pay half as much again. Seven or more pay double.
- Reach the target quickly: your time is kept, and you play on.
- Then use dark tiles. Each one a word uses lights up. A repeated word lights nothing.

**Scoring:** Finish 150 for reaching the target. Speed up to 30, all of it within 45 s on Normal. Tiles lit up to 20, all of it at 27 of the 36 on Normal. Not finished: up to 130 for your word value against the target.

**Levels**
- Easy: words of 3 or more letters, 120 s.
- Normal: words of 4 or more letters, 100 s.
- Hard: words of 5 or more letters, rare letters round the edge, 80 s.
- Expert: words of 5 or more letters, fewer words through the rare letters, 75 s.

**On a computer:** type the letters, Enter to send, Backspace to take one off.

**Lines that change in the app** (`src/lib/duel/wordPlay/forage.ts`)

1. Out of date: how line "Drag or tap": 4 letters is Normal's number, shown at every level.
   - Old: "Drag or tap through touching letters. Words are 4+ letters; plurals count."
   - New: "Drag or tap through touching letters. Words are 4+ letters (3+ on Easy, 5+ on Hard and Expert); plurals count."
2. Out of date: help line "Let go": there is no Submit button.
   - Old: "Let go or tap Submit to enter a word. Its worth shows first."
   - New: "Let go to enter a word, or tap the word under the board. Its worth shows there first."
3. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: reach it within 45 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: reach it within 45 s for all of it (50 s on Easy), falling to 0 at the buzzer, up to 30."
4. Out of date: score text, coverage: gives Normal's number at every level.
   - Old: "Coverage: all of it for 27 of the 36 tiles lit by the end, less in proportion below that, up to 20."
   - New: "Coverage: all of it for 27 of the 36 tiles lit by the end (25 on Hard, 24 on Expert), less in proportion below that, up to 20."
5. Goal: the short intro's goal says it in fewer words.
   - Old: "Reach the target with word values, then light as many tiles as you can."
   - New: "Reach the target, then light the tiles."

**Checked against:** `src/lib/duel/wordPlay/forage.ts` (level table, word values, target, coverage), `score.ts`; the look branch's `src/puzzles/wordHunt.tsx` (drag, tap, word under the board, keys).

## 2. Intro demo

Normal deal, about 18 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Drag | A finger drags through four touching letters. The word and its worth show under the board; on letting go its tiles light and the bar moves | Drag through touching letters | 4 |
| 2. Tap | The finger taps four letters one by one, one step on a slant, then taps the word under the board | Or tap them, then tap the word | 5 |
| 3. Gold | The finger drags a word through the gold tile and its worth doubles before it lets go | The gold tile doubles a word | 4 |
| 4. Play on | Cut to just short of the target: a word fills the bar, then another word lights dark tiles at the edge | Target met? Light dark tiles | 5 |

**Needs:** one new recording on `wordHuntRev` 7, played in clips (the cut to just short of the target skips the middle). No demo is bundled for Forage today. Hard and Expert add nothing to teach, but need example words of five letters.

## 3. Rules page lines (`docs/gameplay/games/wordhunt.md`)

1. Scoring: missing, the tiles for full coverage at the other levels. Add under the paragraph.
   - Old: none
   - New: "**Trial** · All 20 coverage points need 27 of 36 tiles on Easy, 25 on Hard and 24 on Expert."

## For Joe

Nothing.
