# Mahjong Solitaire: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/mahjong/`. Most visible first. Positions are CSS px at 390 x 844 unless said.

## Left to close
1. **Box, label words.** Signed "40 pairs removed" and "Speed". Built: the stored names "Pairs removed" and "Speed" (the box may only show what the server stores).
2. **Box, result line.** Signed "The west winds cleared the board." and "Eight tiles left. No free pair.". Built: whatever `usePerformanceBox().line` carries (the reveal's own words).
3. **Box, score numerals.** Signed: thin carved figures with a notch at the top of each 0. Built: Archivo, narrowed and outlined dark red (the app has one font); the strokes are about 3 px thicker.
4. **Box, height on the screen.** Signed: centred on the whole screen. Built: centred in the play area under the header, 26 px lower (28 px at 375 x 667). The shared host places it.
5. **Blocked tiles.** The dark at the foot of a blocked tile in the middle of the stack is up to 10 levels in 255 lighter than the picture, and some middle tiles shade more evenly than theirs.
6. **Table cloth.** The dark at the bottom left corner is about 7 levels in 255 deeper than the picture.
7. **Rays in the win.** The soft outer end of each ray stops about 15 px further out than the picture.

## Different on purpose (a note or rule beats the picture)
1. **Both finishes.** No "40 / 40" or "36 / 40" ring (no rings, bars or tallies in a scene). The win holds on the last pair in its rays; the loss holds on the turned stack.
2. **Win finish, faces.** The picture always ends on two West winds. Built: the pair the player really took last.
3. **Undo and Reset before the first move** are drawn greyed, as they do nothing yet; the opening picture shows them lit.
4. **Easy practice only:** a Hint button between Undo and Reset, each 112 px wide. The signed picture is a room round.

## Not in any signed picture, built to match
- Hard and Expert: the second and third gold bridges, each with its own mark (dot, square, cross) on its clasps and its gold-capped tiles.
- Holding a match: the pair and every tile it frees go bright with a gold edge.
- Reset's question: "The clock keeps running." on the same dark green panel as Free Cell, with two wooden buttons.
- A tile that cannot go: a small shake, and the tiles in its way flash.
