# Swapword (`swapword`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/swapword/`. `look-*`, `finish-*` and `box-*` are the compare tool's (a real deal or
the fixed example, every end played for real in a live round); `390x844.jpg` and `375x667.jpg` stand the build on the signed
pictures' own boards, signed left and built right in each pair. Most visible first. "Decided" lines are not work for Codex.
This game keeps its gold.

## Play
1. **Easy, the whole board** (both sizes): square tiles, 62 × 62 px at 390 × 844 (board 374 × 374) where the picture stretches
   them to 62 × 112 (374 × 675); 59 × 59 against 60 × 89 at 375 × 667. The board stands in the middle of its room. Decided:
   the square-cells rule for Easy boards. Normal, Hard and Expert keep the picture's tall tiles.
2. **Ground, every screen**: the picture's stripes are finer and less even, with a few brighter sandy lines.
3. **Tile foot**: the picture's ledge wraps a little further up the sides of the tile (about 6 px at 390).
4. **Bottom edge, every screen**: the app's own black foot (16 px, fading) stands under the ground.

## Win
5. **The slam's sparks**: the picture throws about twenty short sparks and a wide white star; the build has the burst's own rays,
   about 60 px long where the picture's reach 90 px.
6. **Tiles edge-on**: the picture turns them until about 25 px of face shows with a thin orange side; the build's show about
   30 px of face at the same moment, and lean less.
7. **The pair in flight**: the picture has a mint trail curving behind them and holds them apart; in the build they pass closer
   (overlapping by about 25 px) with a warm glow.
8. **Ground**: the picture turns a little greyer through the finish; the build warms it with a gold glow round the slam.

## Loss
9. **The look sheet's own Loss** shows the loose tiles tilted with a small swap badge; the later loss sheet sinks them grey into
   their sockets. The build follows the later sheet, on the look sheet's tiles (paler gold than the loss sheet's orange).
   Decided: the newest look wins.
10. **Out of swaps** has no signed picture of its own: the clock's finish, with the count at 0 in coral.

## Performance box
11. **Part names** are the stored ones: "Finish / Swaps / Speed", and on a loss "Progress / Time" (two wider tiles, the time at 21
    px); the picture has "Six words / Speed / Efficiency" and "Restored / Speed / Efficiency". The win's line is the signed one ("6
    words in 11 swaps"); the loss keeps the reveal's "2 of 6 words", as "7 of 10 letters restored" is not stored. Decided (24 Dec:
    only what the server stores).

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left.

Not in any signed picture, chosen here: Hard (8 × 8, 45 px wide squares) follows the same frame; a tile in hand leaves a faint
copy in its socket and follows the finger; the last three swaps turn the count coral; the slab shows the last two letters traded,
or two arrows when no swap was made.
