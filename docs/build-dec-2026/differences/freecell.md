# Free Cell: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/freecell/`. Most visible first. Positions are CSS px at 390 x 844 unless said.

## Left to close
1. **Box, label words.** Signed "40 cards home", "Move efficiency", "Speed". Built: the stored names "Cards home", "Efficiency", "Speed" (the box may only show what the server stores).
2. **Box, result line.** Signed "All four suits home in 19 moves." and "Three foundations started.". Built: whatever `usePerformanceBox().line` carries (the reveal's own words).
3. **Box, numerals.** Signed: a slab serif. Built: Archivo 900, widened (the app has one font).
4. **Box, height on the screen.** Signed: centred on the whole screen (y 422). Built: centred in the play area under the header (y 448), 26 px lower. The shared host places it.
5. **Box, leather grain.** Signed has a light speckle on the blue leather and the score card. Built: smooth.
6. **Baize at 390 x 844.** Within about 4 levels in 255 of the signed cloth; the grain is a little crisper.
7. **Desktop.** The table's left and right edges can be seen against the fill beside it (about 3 levels in 255).

## Different on purpose (a note or rule beats the picture)
1. **Count.** The picture has "12 / 19" in a dark pill 92 x 27. Built: the same count, bold white, 18 px, no pill.
2. **Both finishes.** No "40 / 40" ring and no suit bars (no rings, bars or tallies in a scene). The win holds on the four lit home piles on warmer cloth; the loss holds on the turned table with the home cards lit mint.
3. **Finish and box backgrounds** show the older top row (80 px tall cards that overlap). Built with the final top row (each card inside its slot).
4. **Practice only:** a Hint button, 86 px wide, beside Undo, and both others 86 px instead of 112. The signed picture is a room round, which has no Hint; the game page keeps hints in Practice.

## Not in any signed picture, built to match
- Easy (5 cells): nine 40.5 px slots edge to edge. Hard (3) and Expert (2): cells left and homes right at the signed size, with the gap between them.
- An empty column: a 44 px well.
- Reset's question: the same words as before, on a dark green panel with two wooden buttons.
- The sentences the old table wrote ("3 cards need 2 free cells", "Need a free cell to move 2 cards", "No moves: Undo or Reset") are gone from the play screen (no instructions there). A held run lights the free cells it needs gold, or coral if there are not enough; a refused run slides back as the cells flash coral; a dead end lights Undo and Reset.
