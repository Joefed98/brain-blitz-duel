# Free Cell (`freecell`)

Cards & Board · 120 s clock · Easy, Normal, Hard, Expert · written for `freecellRev` 8 and the signed December look

## 1. How to play

**Goal:** Get all 40 cards home in two minutes.

**Intro line:** Tap a card to move it.

**Controls**
- Tap a card and it goes to its best spot. Drag it to choose the spot yourself.
- In the columns, build down in turn red and black. At home, build up each suit from the ace.
- Undo takes back a move. Reset starts the deal again. Each one costs a move.

**Score well**
- Dig out the low cards first. Every card home scores.
- Each free cell holds one card. Keep some empty, because you need them to move several cards at once.
- Hold a run to check: the cells it needs light gold, or coral if there are too few.
- The count at the bottom is your moves and the target. Stay under it for the bonus.

**Scoring:** Cards home 130. Few moves up to 50 and speed up to 20, only if you finish. Full speed is within 32 s on Normal. Not finished: points for the cards that are home.

**Levels**
- Easy: 32 cards, 5 free cells.
- Normal: 40 cards, 4 free cells.
- Hard: 40 cards, 3 free cells.
- Expert: 48 cards, 2 free cells.

**Lines that change in the app** (`src/lib/duel/instructions.ts`)

1. Out of date: help line "Hold a run". The words are gone; the cells light up.
   - Old: "Hold a run to see how many free cells moving it needs. A run moved together is one move."
   - New: "Hold a run and the free cells it needs light gold, or coral if there are too few. A run moved together is one move."
2. Out of date: help line "Par". Say where it is: the second number of the count between the buttons.
   - Old: "Par is the fewest moves our solver found for this deal."
   - New: "The count between the buttons is your moves and par, the fewest moves we found for this deal."
3. Help line, missing: what a dead end looks like now.
   - Old: none
   - New: "When no card can move, Undo and Reset light up."

One of Expert's own lines in `src/lib/levels/cardLevelText.data.ts` (written by `scripts/cards-level-text.ts`) should lose its last part, which means nothing to a player: "48 cards (Ace to Queen), 2 free cells, only the deals solved in 38 moves or fewer." becomes "48 cards (Ace to Queen), 2 free cells."

**Checked against:** `src/lib/arcade/cards/freecell.ts` (the `freecellRev` 8 part: costs, levels, score); the look branch's `src/puzzles/freecell.tsx`, `freecell.renderer.ts` and `freecellSigned.renderer.ts` (tap, drag, count, gold and coral cells).

## 2. Intro demo

Normal deal, about 20 s, then loops. It uses the deal in the intro's still picture. Every tap below was played through in the game's own code.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Tap | A thumb taps the 4 of hearts, which goes to a free cell. The 3 of clubs under it is tapped and flies home on the 2 | Tap a card to move it | 4 |
| 2. Dig | The 3 of diamonds is tapped into a cell and the ace of hearts under it flies home by itself | Free the low cards first | 4 |
| 3. Build | The 9 of hearts goes on the 10 of spades, and the 2 and 3 of hearts go home | Red on black, black on red | 4 |
| 4. Move a run | Cut to the 7 of diamonds on the 8 of clubs. A thumb drags both: one free cell lights gold, and they land on the 9 of hearts as one move | A run needs empty cells | 5 |
| 5. Undo | Undo is tapped. The two cards go back and the count goes up by one | Undo costs a move | 3 |

**Needs:** one new recording on `freecellRev` 8, played in clips (a cut before stage 4). The saved demo (`scripts/fixtures/cards-demos.json`) is on `freecellRev` 8 but is a whole game on another deal, with no undo.

## 3. Rules page lines (`docs/gameplay/games/freecell.md`)

1. Open details: the signed look is portrait and is built.
   - Old: "**Agreed** · **Visual fix outstanding.** Restore portrait presentation. Check the surrounding frame and actual gameplay against the signed-off mockup on mobile and desktop."
   - New: "**Agreed** · The table is portrait, as signed in December 2026. Check the surrounding frame and actual gameplay against the signed pictures on mobile and desktop."

## For Joe

Nothing.
