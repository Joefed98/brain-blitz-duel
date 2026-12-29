# Slider (`wordslide`)

Word · 100 s clock · Easy, Normal, Hard, Expert · written for `wordSlideRev` 8 and the signed December look

## 1. How to play

**Goal:** Slide rows and columns until every row is a word.

**Intro line:** Swipe a row or column.

**Controls**
- Swipe a row sideways or a column up or down. Letters wrap round. Each slide is one move.
- A row that is a word turns mint. Tap its padlock to lock it, and columns slide past it.
- One row left? Tap two of its letters to swap them, for one move.

**Score well**
- The flag shows the fewest moves. Finish in that many for all the moves points.
- An unlocked word breaks when a column slides through it. Lock the one that is most in the way.
- A padlock is spent for good, even if you unlock the row.
- Reset costs one move and gives no padlocks back.

**Scoring:** Finish 150. Speed up to 30, all of it within 33 s on Normal. Moves up to 20, all of it at the fewest moves. Not finished: up to 130 for rows made or slides closer.

**Levels**
- Easy: 4 by 4, as many padlocks as you like.
- Normal: 5 by 5, 2 padlocks.
- Hard: 6 by 6, 1 padlock.
- Expert: 7 by 7, 1 padlock, two pairs of linked columns that slide together.

**On a computer:** R for Reset.

**Lines that change in the app** (`src/lib/duel/wordPlay/slider.ts`)

1. Out of date: how line "Lock a finished word": 2 padlocks is Normal's number, shown at every level.
   - Old: "Lock a finished word and columns slide past it. You have 2 padlocks."
   - New: "Lock a finished word and columns slide past it. The padlock at the top shows how many you have left."
2. Out of date: help line "Par": the word is gone from the screen, and the figure no longer turns gold.
   - Old: "Par is the fewest moves that solve the board, shown beside your moves (gold while you are within it)."
   - New: "The flag shows the fewest moves that solve the board, beside your own moves."
3. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: finish within 33 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: finish within 33 s for all of it (40 s on Hard, 45 s on Expert), falling to 0 at the buzzer, up to 30."
4. Out of date: score text, moves: the screen has no "par".
   - Old: "Moves: finish within par for all of it, less for each move over, nothing at twice par, up to 20."
   - New: "Moves: finish in the fewest moves for all of it, less for each move over, nothing at twice as many, up to 20."

**Checked against:** `src/lib/duel/wordPlay/slider.ts` (level table, padlocks, linked columns, last-row swap), `score.ts`; the look branch's `src/puzzles/wordSlide.tsx` (swipe, padlocks, Reset, top figures).

## 2. Intro demo

Normal deal, about 20 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Slide | A finger swipes a row left: the first letter wraps to the end, the row reads as a word and turns mint | Swipe a row to make a word | 4 |
| 2. A broken word | A finger swipes a column up: the finished row takes a new letter and loses its mint. A swipe back restores it | Columns can break a word | 5 |
| 3. Lock | The finger taps the row's padlock: it shuts and the padlock count drops by one. The same column slides and skips the row | Lock it and columns slide past | 5 |
| 4. Last row | Cut to one row left, ringed in blue: two of its letters are tapped, they swap, and every row is a word | One row left? Swap two letters | 6 |

**Needs:** one new recording on `wordSlideRev` 8, played in clips (the cut to the last row skips the middle). No demo is bundled for Slider today. Expert adds linked columns: joined by a bracket over the board, both slide for one move. They need a stage of their own at that level, in place of stage 2.

## 3. Rules page lines (`docs/gameplay/games/wordslide.md`)

None.

## For Joe

Nothing.
