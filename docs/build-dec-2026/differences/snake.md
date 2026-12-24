# Meteor: differences from the signed pictures

Most visible first. Compared at 375x667 and 390x844 on the live app with `scripts/shots/signed-compare.ts`; the sheets are in
`docs/design/build-sheets-dec-2026/snake/`.

## Play screen

1. **The board has fewer, larger squares.** The picture was drawn on 26 by 48 squares; the game is 19 by 34. A bead is about
   21 px across (signed 16), and stars, rocks and the tail stand further apart.
2. **The comet's head is smaller against its tail.** Signed 1.4 times a bead; built 1.15 times (24 px), the most the 2 px
   bounds rule allows. Its glow is the signed size.
3. **Wormholes are 24 px across** (signed 31 px), for the same reason.
4. **The gold star is 24 px across** (signed 26 px), for the same reason.
5. **Each wormhole pair's swirl has its own number of arms** (3, 4, 2) as well as its colour, so a pair can be told without
   colour. The picture has 3 arms on both. Expert's third pair is orange; it has no picture.
6. **Groups are closer together**: stars stand in the eight squares round the gold one. The picture spaces them wider.
7. **The old board's border, grid lines, STARS/GOLD/LOOP chips and "+4" pops are gone**, as in the picture.
8. A recovery, an empty loop, an edge wrap, a landing rock and a spent shield have no picture. Built in the same look.

## Win finish

1. **Built on the signed look's art** (pixel rocks, stars, wormholes); the clip still has the older smooth rocks.
2. The loop, the crossing and the tail are the run's own. When the last point came from a single star there is no loop, so
   there are no rings left behind; gold still runs down the tail and the comet still flies up.
3. The rings in the clip are centred on one mid-screen place; here they start where the loop was.
4. A crash with 150 or more banked is a win, so it has this finish. No picture shows one: the comet comes back gold at the
   crash and flies up as in any win.

## Loss finishes (rock, tail, time)

1. Same art point as the win.
2. Rock: the cracks spread from wherever the rock is, so near an edge some run off the screen.
3. Time: the bubbles open on the single stars still on the board. In the clip they are at five fixed places. The spirals
   start at the gold star, or at the comet's head when there is none.

## Performance box

1. **Part names are the stored ones**: "Enclosed stars" where the picture says "Loop bonus".
2. **The score is Archivo italic.** The picture has a serif face; the app has one font.
3. **The result line is the reveal's own wording** ("46 stars" for "Last star captured").
4. The label under the right-hand figure no longer overlaps it, as it does in the picture.

## Every finish

1. **The header clock reads a red 0** at the end of a win, a crash or a lost ball. The pictures keep the game's icon there and
   show the 0 only when time ran out. The shared header draws it.
