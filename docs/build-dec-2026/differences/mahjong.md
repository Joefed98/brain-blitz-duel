# Mahjong Solitaire: what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/mahjong/`. Most visible first. Positions are CSS px at 390 x 844 unless said. Updated by the polish pass of 24 December 2026 (`claude/polish-cards-dec24`) from the sheets `bun scripts/shots/signed-compare.ts mahjong` made then: the built side is a real round, played to its end in the app.

## Left to close
1. **Box, label words.** Signed "40 pairs removed" on two lines and "Speed". Built: the stored names, "Pairs" on one line and "Speed". Joe, 24 December: boxes show only the parts the server stores.
2. **Box, result line.** Signed "The west winds cleared the board." and "Eight tiles left. No free pair.". Built: the reveal's "36 of 36 pairs" and "29 of 36 pairs". The server stores neither the last pair's face, nor the tiles left, nor whether a pair was free.
3. **Box, score numerals.** Now cut into the wood like the picture's, but in Archivo (the app has one font), so the 0s have no notch at the top.
4. **First 0.4 s of a finish.** Twelve 4 px red dots spread 12 to 32 px from a point near the top centre (x 195, y 101) and fade. The app's shared effects layer draws them on the submit cue (`src/components/duel/FxLayer.tsx`), for every game, so it is not this branch's to change.
5. **Win at 375 x 667, the pair.** Built: two 81 x 108 tiles. Signed: 74 x 79, as its tiles are squashed there; the brief says the faces are not squashed.

## Closed by the polish pass
- **Tiles:** ivory, green backs, painted faces, gold caps and the blocked tiles' shade remeasured off the picture; the raised tiles throw the picture's deeper shadow.
- **Gold bridges:** bar and clasps, without the glow the picture does not have.
- **Win:** the last pair comes together, warms and opens its rays at the signed clip's pace, the rays wider and brighter, the cloth beside them darker.
- **Loss:** the tiles turn over row by row, as in the clip, under a mint light.
- **Box:** cut figures, side ticks, sizes.
- **Box, height on the screen.** Now centred on the whole screen, as signed.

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
