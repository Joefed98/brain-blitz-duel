# Interlock (`tilegrid`)

Word · 100 s clock (Easy 120, Hard 90, Expert 70) · Easy, Normal, Hard, Expert · written for `tileGridRev` 6 and the signed December look

## 1. How to play

**Goal:** Build one crossword with every tile and fill each cross.

**Intro line:** Tap a tile, then a square.

**Controls**
- Tap a tile in the rack, then a square. Or drag it there.
- Each hollow cross needs a word across and a word down through it. It fills when both are real.
- Tap Done when every tile is down. All must join up, in words of 3 or more letters.

**Score well**
- Start at a cross, with a letter that suits two words.
- Mint edges mean a real word. Coral means that row or column is not a word.
- Moving tiles is free. Double-tap one to send it back to the rack.
- Check for two-letter words and loose tiles first: a Done that fails costs 5 accuracy points.

**Scoring:** Finish 150. Speed up to 30, all of it within 50 s on Normal. Accuracy 20, less 5 for each Done that fails. Not finished: up to 130 for your largest joined group of real words and the crosses it fills.

**Levels**
- Easy: 10 tiles, 6 by 6, one cross, 120 s.
- Normal: 15 tiles, 7 by 7, two crosses, 100 s.
- Hard: 19 tiles, 8 by 8, one cross that needs the letter shown in it, 90 s.
- Expert: 23 tiles, 8 by 8, three linked crosses, words checked only on Done, 70 s.

**On a computer:** type a letter to pick up its tile, click a square to place it, Enter for Done.

**Lines that change in the app** (`src/lib/duel/wordPlay/interlock.ts`)

1. Out of date: help line "After Done": wrong tiles are coral, and a run that is not a word shows before Done.
   - Old: "After Done, wrong or loose tiles flash red. A Done that fails costs 5 accuracy points; fix it and tap Done again."
   - New: "Tiles in a real word have mint edges; a run that isn’t a word turns coral (on Expert, only after Done). A Done that fails costs 5 accuracy points; fix it and tap Done again."
2. Out of date: help line "Moving tiles is free": the tiles sit in a rack.
   - Old: "Moving tiles is free. Drag a placed tile back to the tray, or double-tap it, to take it back. Clear empties the grid."
   - New: "Moving tiles is free. Drag a placed tile back to the rack, or double-tap it, to take it back. Clear empties the grid."
3. Out of date: score text, speed: gives Normal's time at every level.
   - Old: "Speed: finish within 50 s for all of it, falling to 0 at the buzzer (on Normal), up to 30."
   - New: "Speed: finish within 50 s for all of it (45 s on Easy), falling to 0 at the buzzer, up to 30."
4. Goal: shorter, and it fits one line.
   - Old: "Build one crossword from all your tiles, with two words meeting on every cross."
   - New: "Build one crossword with every tile and fill each cross."
5. Intro line: the help calls them squares.
   - Old: "Tap a tile, then a cell."
   - New: "Tap a tile, then a square."

**Checked against:** `src/lib/duel/wordPlay/interlock.ts` (level table, crosses, Done, unfinished share), `score.ts`; the look branch's `src/puzzles/tileGrid.tsx` (tap, drag, double-tap, colours, keys).

## 2. Intro demo

Normal deal, about 19 s, then loops.

| Stage | What the demo does | What the player learns (caption) | Seconds |
|---|---|---|---|
| 1. Place | A finger taps a tile in the rack, then a square, three times. The three tiles make a word and their edges turn mint | Tap a tile, then a square | 5 |
| 2. Cross | The word runs over a hollow cross. Two dragged tiles make a second word down through it and the cross fills mint | Two words meet on each cross | 5 |
| 3. Not a word | A dragged tile lands beside a word and the run turns coral. The finger double-taps it and it returns to the rack | Coral is not a word. Move it | 4 |
| 4. Done | Cut to the last tile: it is placed, everything joins up, and the finger taps Done | All down and joined? Tap Done | 5 |

**Needs:** one new recording on `tileGridRev` 6, played in clips. No demo is bundled for Interlock today. Hard and Expert add: a letter shown faint in the cross on Hard, which needs that letter there; no coral before Done on Expert, so stage 3 is replaced there by a Done that fails.

## 3. Rules page lines (`docs/gameplay/games/tilegrid.md`)

None.

## For Joe

Nothing.
