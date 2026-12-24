# Swish (`bintoss`): differences from the signed picture

Read off the sheets of `bun scripts/shots/signed-compare.ts bintoss` in `docs/design/build-sheets-dec-2026/bintoss/`
(the 3D view; the same names with `-2d` are the 2D view a weak phone gets). Both sizes unless one is named. Most visible first.

1. **The bin and objects are smaller and further off.** The bin is about 84 px wide at 390x844, signed about 118. A flick is
   read through the round's own camera, so a closer one would change every throw. More window and sky show above.
2. **One floor.** Signed, the bin stands on a raised step with objects below it. The round has one floor, so the step is carpet
   and the blue rug, about 45 px deep, meets the desk.
3. **The bounce pad stands upright,** about 60 by 170 px at 390x844 in the win. Signed it lies flat on its legs. The pad in the round is a standing
   block, so it is the same pad (green ring, springs, brown bed) on its edge.
4. **Boxes** are two of one size, one on the other. Signed, a small box on a larger one. **Books** stand on a stool; no signed
   mid-play picture has them.
5. **No glass partition behind the bin.** Nothing in the round answers to the signed one. Glass that is dealt is a tilted pane
   on a brass stand, and it cracks.
6. **The fan is about 26 px wide,** signed about 88, on a tall stool.
7. **Finish and box: the room.** The signed ones have an older daylight office with strip lights. The newest look wins, so
   both play in the office at dusk, lit by its three hanging lamps.
8. **Win: the papers** leap about as high as signed, nine of them against seven, each about 25 px wide against 60.
9. **Loss "rim": the last paper** comes to rest on the desk at the right or left, by where the throw ended, 65 px wide as
   signed (74). Joe's rule makes every full round under 150 this loss, so the paper does not always come off the rim.
10. **At 375x667 the hanging lamps are above the top edge;** only their light shows, as in the signed picture.
11. **Box: the three discs.** Signed, the points of each kind of throw over its count ("100, 4 x Pair"). The server stores the
    total and two counts, so built they are "200 Baskets", "10 Called" and "3 Pairs" (pairs are among the called).
12. **Box: the result line.** "Six throws before the buzzer" is built as signed. "Both calls made on the last toss" and "Last
    toss bounced off the rim" are not stored: built, "10 in, 10 called".
13. **Box: size and place.** About 312 px wide, signed about 297 at 375x667; its top is 8 px higher there, level at 390x844.
14. **The number on a called object** stands upright and is about 26 px wide, signed tilted and about 52.
15. **A 4 px red dot** passes near the top centre as a clock loss settles. It is the app's own small result effect, shown in
    every Sports game, not part of this look.

## Polish after the 3D handoff

In both views the rug continues over the near surface to the walnut strip under the spare papers (2). The pendants have a warmer halo in 3D. Two-call numbers now lean with the printed badge and have a larger minimum size (14). Seven tumbling sheets open up at the crest of the win and shrink into the bin (8). A returned miss grows a further 14% as it rolls to rest (9). The compact performance bin scales to 297 px, with narrower Archivo figures (13).

The projection that measures the flick, one floor, standing pad, stacks, fan and dealt glass keep the round's actual geometry (1–6). No decorative breakable pane was added. The room stays at dusk (7, 10), the final paper follows the throw (9), counts and result text stay limited to stored data (11–12), badge sizes vary with the surface (14), and the shared header effect remains (15). No new image or model bytes.
