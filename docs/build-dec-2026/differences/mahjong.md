# Mahjong Solitaire: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/mahjong/`. Most visible first. Positions are CSS px at 390 x 844 unless said. Written from the sheets `bun scripts/shots/signed-compare.ts mahjong` made on 24 December 2026: the built side is a real round, played to its end in the app.

## Left to close
1. **Box, height on the screen.** Signed: centred on the whole screen (y 422, and y 334 at 375 x 667). Built: centred in the play area under the header, 26 px lower (28 px at 375 x 667). The shared host places it (README: "The host centres it in the play area").
2. **Box, label words.** Signed "40 pairs removed" on two lines and "Speed". Built: the stored names, "Pairs" on one line and "Speed". Joe, 24 December: boxes show only the parts the server stores.
3. **Box, result line.** Signed "The west winds cleared the board." and "Eight tiles left. No free pair.". Built: the reveal's "36 of 36 pairs" and "29 of 36 pairs". The server stores neither the last pair's face, nor the tiles left, nor whether a pair was free.
4. **Box, score numerals.** Signed: thin carved figures with a notch at the top of each 0. Built: Archivo, narrowed and outlined dark red (the app has one font); the strokes are about 3 px thicker.
5. **First 0.4 s of a finish.** Twelve 4 px red dots spread 12 to 32 px from a point near the top centre (x 195, y 101) and fade. The app's shared effects layer draws them on the submit cue (`src/components/duel/FxLayer.tsx`).
6. **Win, the rays.** Half way through, the signed rays are a brighter gold than the built ones, which have already begun to settle. When settled, the built cloth beside the rays is 7 to 13 levels in 255 lighter.
7. **Win at 375 x 667, the pair.** Built: two 81 x 108 tiles. Signed: 74 x 79, as its tiles are squashed there; the brief says the faces are not squashed.
8. **Blocked tiles.** The dark at the foot of a blocked tile in the middle of the stack is up to 10 levels in 255 lighter than the picture, and some middle tiles shade more evenly than theirs.
9. **Table cloth.** Within 3 levels in 255 of the signed mid-play cloth; 5 to 7 lighter than the finish pictures' cloth, which is darker than their own mid-play one.

## Different on purpose (a note or rule beats the picture)
1. **Both finishes.** No "40 / 40" or "36 / 40" ring (no rings, bars or tallies in a scene). The win holds on the last pair in its rays; the loss holds on the turned stack.
2. **Win finish, faces.** The picture always ends on two West winds. Built: the pair the player really took last.
3. **Undo and Reset before the first move** are drawn greyed, as they do nothing yet; the opening picture shows them lit.
4. **Easy practice only:** a Hint button between Undo and Reset, each 112 px wide. The signed picture is a room round.
5. **Undo and Reset** stand 4 px higher at both sizes (16 px from the foot, signed 12), and the stack gives up the same 4 px. Joe, 24 December: the felt runs to the bottom edge, and nothing a player taps sits in its last 16 px.

## Not in any signed picture, built to match
- Hard and Expert: the second and third gold bridges, each with its own mark (dot, square, cross) on its clasps and its gold-capped tiles.
- Holding a match: the pair and every tile it frees go bright with a gold edge.
- Reset's question: "The clock keeps running." on the same dark green panel as Free Cell, with two wooden buttons.
- A tile that cannot go: a small shake, and the tiles in its way flash.
