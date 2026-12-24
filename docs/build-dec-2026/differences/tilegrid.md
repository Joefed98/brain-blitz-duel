# Interlock (`tilegrid`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/tilegrid/`. `look-*`, `finish-*` and `box-*` are the compare tool's (a real deal or
the fixed example, every end played for real in a live round); `390x844.jpg` and `375x667.jpg` stand the build on the signed
pictures' own boards, signed left and built right in each pair. Most visible first. "Decided" lines are not work for Codex.

## Play
1. **Easy, the board** (both sizes): square cells, 62 × 62 px at 390 × 844 (board 382 px high) where the picture stretches them to
   62 × 94 (578 px); 60 × 60 against 60 × 68 at 375 × 667. The board stands in the middle of the room above the rack. Decided:
   the square-cells rule for Easy boards. Normal, Hard and Expert keep the picture's tall cells.
2. **Bottom edge, every screen**: the app's own black foot (16 px, fading) stands over the plank, where the picture runs pale to
   the bottom. It is most visible in this game.
3. **Tiles in a real word**: the picture keeps their ledge brown; the build turns the 6 px ledge mint, and a filled cross mint, by
   the word games' colour rule (mint = solved). A run that is no word is coral, which no picture shows.
4. **Wood**: the grain is drawn in code; the picture's rack grain is a little stronger and its groove edges rougher.
5. **Clear and Done**: the shared Word button's plain lip; the picture's have a lighter 1 px outline. At 86% strength while they
   can't be pressed (Done until every tile is placed); the picture draws them full. Decided (the shared button). They stand 3 px higher than
   the picture, to keep the app's 12 px clear of the foot of the screen.

## Win
6. **Tiles in the air**: the picture carries four at once, leaning further (about 35°, squashed to 60% width), with a white spark
   on the first; the build carries three, leaning up to 30°.
7. **Neighbours**: the picture nudges the tiles either side of the word in the air by 3 to 4 px; the build's stay still.
8. **Counters**: at the picture's peak eight are lit, at the build's six (they light as each tile lands).

## Loss
9. **The dark squares**: the picture darkens the exact column PIRATE would have filled. The phone never holds the answer (it is
   server-only), so the build darkens every open square a little instead. Decided (the answer rule).

## Performance box
10. **Part names** are the stored ones: "Finish / Accuracy / Speed", and on a loss "Progress / Time" (the time in a long counter, 16
    px); the picture has "Linked grid / Speed / First try" and "Linked tiles / Crossings / Speed". The lines are the signed ones, win
    and loss ("15 tiles · Both crossings", "10 tiles · 1 of 2 crossings"). Decided (24 Dec: only what the server stores).
11. **Arriving**: the domino tips up from the rack already open, its six pips fading as the panel arrives; the picture shows it
    shut first.

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left.

Not in any signed picture, chosen here: Normal (7 × 7) and Hard (8 × 8) use the same frame; the letter Hard asks for stands faint
in its square; two rows of tiles in the rack when more than eight are left. "Fail: −5" is gone from Done, as in the pictures.
