# Interlock (`tilegrid`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/tilegrid/`. `look-*`, `finish-*` and `box-*` are the compare tool's (a real deal or
the fixed example, every end played for real in a live round); `390x844.jpg` and `375x667.jpg` stand the signed picture, the
build before the polish and the build after it side by side on the signed pictures' own boards. Most visible first. "Decided"
lines are not work.

## Left
1. **Easy, the board** (both sizes): square cells, 62 × 62 px at 390 × 844 (board 382 px high) where the picture stretches them to
   62 × 94 (578 px); 60 × 60 against 60 × 68 at 375 × 667. The board stands in the middle of the room above the rack. Decided:
   the square-cells rule for Easy boards. Normal, Hard and Expert keep the picture's tall cells.
2. **Tiles in a real word**: the picture keeps their ledge brown; the build turns the ledge mint, and a filled cross mint, by the
   word games' colour rule (mint = solved). A run that is no word is coral, which no picture shows. Decided.
3. **Loss, the dark squares**: the picture darkens the exact column PIRATE would have filled. The phone never holds the answer (it
   is server-only), so the build darkens every open square a little instead. Decided (the answer rule).
4. **Bottom edge, every screen**: the app's own black foot (16 px, fading) stands over the plank, where the picture runs pale to
   the bottom. The app's rule; most visible in this game.
5. **Clear and Done**: the shared Word button's plain lip; the picture's have a lighter 1 px outline. Done is at 86% strength until
   every tile is placed; the picture draws it full. Both stand 3 px higher than the picture, to keep the app's 12 px clear of the
   foot of the screen. Decided (the shared button, the clearance rule).
6. **Win, the wave**: at the picture's peak instant the build's wave is about two tiles behind, and the tiles beside the word in
   the air stay still where the picture nudges them by 3 to 4 px.
7. **Wood**: the grain is drawn in code, a little crisper than the picture's. No painted art is needed.
8. **Part names in the box** are the stored ones: "Finish / Accuracy / Speed", and on a loss "Progress / Time" (the time in a long
   counter); the picture has "Linked grid / Speed / First try" and "Linked tiles / Crossings / Speed". Decided (24 Dec: only what
   the server stores).
9. **Box arriving**: the domino tips up from the rack already open, its six pips fading as the panel arrives; the picture shows it
   shut first.
10. **Header clock**: in Practice it drops to a red 0 as soon as a finish is held (`src/routes/practice.tsx`, shared).

## Closed by the polish (24 Dec)
- Board: red-brown squares with a fine grain in place of the purple one, thin lit ridges, a rosy rim, letters 10% larger.
- Rack: a real frame of golden oak round a dark recess, oval screws lower down, tiles 1 to 2 px higher, and the tile in hand
  standing up out of its lit ring.
- Plank: finer, uneven stripes.
- Win: polished gold with the picture's streaks, cream tiles without them, tiles that lean the picture's way with a dark orange
  edge (down the board they tip towards you), light joining neighbours, counters lit as each tile turns gold, wood left showing
  between the tiles.
- Box: flecked ivory, a polished edge, a larger score and counters, the hinge's brass pin, the line and button in their places.

Not in any signed picture, chosen here: Normal (7 × 7) and Hard (8 × 8) use the same frame; the letter Hard asks for stands faint
in its square; two rows of tiles in the rack when more than eight are left. "Fail: −5" is gone from Done, as in the pictures.
