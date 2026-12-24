# Minefield (`minesweeper`)

Logic · 90 s clock (Expert 105 s) · Easy, Normal, Hard, Expert · written for `minesRev` 9 (Easy 8, Hard 10, Expert 11) and the signed December look

## 1. How to play

**Goal:** Reveal every safe square before time runs out.

**Intro line:** Tap to reveal; numbers count mines.

**Controls**
- Tap a square to reveal it. Its number counts the mines in the squares around it, corners too.
- Hold a square to flag a mine, or press Flag first and then tap.
- With Reveal on, tap a number whose mines are all flagged to open the rest around it.

**Score well**
- You never need to guess. Some number always proves a square safe.
- Look for a number with only as many covered squares as mines: they are all mines.
- Flag those, then tap the numbers beside them to open several squares at once.
- A mine costs points, but play goes on. Flags are optional.

**Scoring:** Finish 150. Speed up to 30, all of it within 37 s on Normal. No mines hit 20, less 5 for each. Not finished: up to 130 for the safe squares you opened, less 5 for each mine.

**Levels**
- Easy: 8 × 12, 9 mines, a big opening.
- Normal: 10 × 16, 16 mines.
- Hard: 10 × 16, 26 mines, a smaller opening.
- Expert: 10 × 16, 40 mines, a very small opening.

**On a computer:** click to reveal, F to switch between Reveal and Flag.

**Lines that change in the app** (`src/lib/duel/logicDec22/text.ts`)

1. Out of date: the Speed line gives Normal's time at every level.
   - Old: "Speed: clear the board within 37 s for all of it, falling to 0 at the buzzer, up to 30."
   - New: "Speed: clear the board within 37 s for all of it, falling to 0 at the buzzer (Easy 22 s, Hard 49 s, Expert 69 s), up to 30."
2. How line 2: Reveal and Flag are two buttons on the new screen.
   - Old: "Flag a mine with the Reveal / Flag switch, or a long press."
   - New: "Flag a mine by holding its square, or press Flag first and then tap."
3. How line 3: a tap on a number does nothing while Flag is on.
   - Old: "Tap a number whose flags are all placed to reveal the rest round it."
   - New: "With Reveal on, tap a number whose flags are all placed to reveal the rest round it."

**Checked against:** `src/lib/arcade/minesweeper.ts` (boards, openings, taps, hits, score); the look branch's `src/puzzles/minesweeper.tsx` (0.38 s hold, Reveal and Flag buttons, `minesSendsTap`) and its look sheets.

## 2. Intro demo

Normal deal (the fixed example, opened on the right-hand side), about 16 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Reveal | In the eighth row, the 1 in the ninth column lights with the one covered square it touches: that is a mine. The 1 to its left touches the same mine, so the square beside the mine is safe. A finger taps it and a 1 appears | Tap a safe square to open it | 5 |
| 2. Flag | It holds the mine's square: a red flag drops in and the count goes to "15 mines left" | Hold to flag a mine | 3 |
| 3. Open more | It taps the 1 just above and right of the flag: the two other covered squares it touches open at once | Mine flagged? Tap the number | 4 |
| 4. Hit | It taps the covered square at the left end of the same row of 1s. A mine shows, the board shakes, the count reads "1 hit", and play goes on | A mine costs points, play on | 4 |

Hard and Expert add: nothing new to do, only more mines and a smaller opening.

**Needs:** one new recording on `minesRev` 9, one take. The light on the squares in stage 1 is drawn over the demo only. No demo is bundled with the app.

## 3. Rules page lines (`docs/gameplay/games/minesweeper.md`)

None.

## For Joe

Nothing.
