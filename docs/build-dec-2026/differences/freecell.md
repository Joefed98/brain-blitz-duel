# Free Cell: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/freecell/`. Most visible first. Positions are CSS px at 390 x 844 unless said. Updated by the polish pass of 24 December 2026 (`claude/polish-cards-dec24`) from the sheets `bun scripts/shots/signed-compare.ts freecell` made then: the built side is a real round, played to its end in the app.

## Left to close
1. **Box, label words.** Signed "40 cards home" and "Move efficiency", each on two lines, and "Speed". Built: the stored names "Cards home", "Efficiency" and "Speed", each on one line. Joe, 24 December: boxes show only the parts the server stores.
2. **Box, result line.** Signed "All four suits home in 19 moves." and "Three foundations started.". Built: the win's is the signed one with the stored moves. The loss keeps the reveal's "13 of 40 home": the server stores how many cards went home, not how many suits were started.
3. **Box, numerals.** Signed: a slab serif. Built: Archivo 900, widened (the app has one font).
4. **First 0.4 s of a finish.** Twelve 4 px red dots spread 12 to 32 px from a point near the top centre (x 195, y 101) and fade. The app's shared effects layer draws them on the submit cue (`src/components/duel/FxLayer.tsx`), for every game, so it is not this branch's to change.
5. **Loss, the last card home** keeps a gold edge from play in the picture. Built: every home card is lit mint.
6. **Desktop.** The table's left and right edges can be seen against the fill beside it (about 3 levels in 255). No signed picture shows a desktop.

## Closed by the polish pass
- **Cards:** faces, pips, corner figures, courts and the white rim redrawn off the picture, with the picture's shadow and a card's own thickness under its foot. The shared back is redrawn line for line.
- **Felt:** the cloth's twill and its light, measured off the picture.
- **Win, the fan** opens at the signed clip's pace (it was already full length half way through).
- **Box, leather grain** on the blue leather and the score card.
- **Box, height on the screen.** Now centred on the whole screen, as signed.

## Different on purpose (a note or rule beats the picture)
1. **Count.** The picture has "12 / 19" in a dark pill 92 x 27. Built: the same count, bold white, at the signed size, no pill.
2. **Both finishes.** No "40 / 40" ring and no suit bars (no rings, bars or tallies in a scene). The win holds on the four lit home piles, their gold light reaching about 30 px past the cards; the loss holds on the turned table with the home cards lit mint.
3. **Finish and box backgrounds** show the older top row (80 px tall cards that overlap). Built with the final top row (each card inside its slot).
4. **Practice only:** a Hint button, 86 px wide, beside Undo, and both others 86 px instead of 112. The signed picture is a room round, which has no Hint; the game page keeps hints in Practice.
5. **Undo, Hint and Reset** stand 4 px higher at both sizes (16 px from the foot, signed 12), and the longest columns close up to match. Joe, 24 December: the felt runs to the bottom edge, and nothing a player taps sits in its last 16 px.

## Not in any signed picture, built to match
- Easy (5 cells): nine 40.5 px slots edge to edge. Hard (3) and Expert (2): cells left and homes right at the signed size, with the gap between them.
- An empty column: a 44 px well.
- Reset's question: the same words as before, on a dark green panel with two wooden buttons.
- The sentences the old table wrote ("3 cards need 2 free cells", "Need a free cell to move 2 cards", "No moves: Undo or Reset") are gone from the play screen (no instructions there). A held run lights the free cells it needs gold, or coral if there are not enough; a refused run slides back as the cells flash coral; a dead end lights Undo and Reset.
