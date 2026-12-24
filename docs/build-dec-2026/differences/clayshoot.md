# Pull! (`clayshoot`): differences from the signed pictures

Compared by eye at 390x844 and 375x667 against `docs/design/signed-dec-2026/clayshoot/` and on
`scripts/shots/signed-compare.ts`'s sheets (`docs/design/build-sheets-dec-2026/clayshoot/`). Clays, gull and marks stand where the run has them. Most visible first.

1. **Clay size.** Picture: 104, 82 and 62 px across at 390x844. Built: every orange clay 65 px (gold 52), 54 px at 375x667. That
   is the circle a tap is judged against, and drawn art stays within 2 px of it. The picture's size needs a stamp.
2. **Gull size.** Picture: 89 px across. Built: 37 px at 390x844, its own hit ellipse plus 2 px. The same rule as the clays.
3. **The range itself is a placeholder** (`public/pull/range-placeholder.webp`, painted in code). Layout, houses, fence, trees,
   hills and mowing match to a few px; the picture's trees have finer leaves, its walls more grain, its clouds more streaks.
   See `assets-needed/speed-a.md`.
4. **Gun.** Outline, bead, breech and chevrons match to 2 px. The picture's steel has a fine grain; the build's is smooth.
5. **Finishes, the next-launch mark.** The picture keeps a mark at the left edge. Built: none, because no launch is left.
6. **Win, the four pieces.** The same places to about 10 px. The picture's are longer and thinner, with a deeper notch.
7. **Win, the rays.** 20 even rays in both peak and settle; the picture's peak has fewer dark ones, unevenly spaced.
8. **Finishes, the shells.** The picture shows both spent on a win and one left on a loss. Built: what the gun really held.
9. **Loss, dusk on the grass.** The picture's lower third is a touch bluer.
10. **Performance box, result line.** Picture: "25 of 25 clays broken" and "24 hits, 1 clay flew past". Built: the shared stored
    line (`usePerformanceBox().line`), as the build guide asks.
11. **Performance box, pips.** The picture has 25. Built: one for each clay the level dealt.
12. **Header, during the finish and the box.** The pictures leave the running score out; the shared header keeps it.
13. **Normal and Hard** have no picture and take the same look. Two or three clays from one side stack their marks upward, 38 px
    apart, as in Expert's picture for one a side.

Off the screen because the picture has no words on the range (still there for a screen reader): "Clays n/25", the row of pips,
"Accuracy n/20", "n of 2", "Reloading", "Next 2: left, right". The picture has no reload state: built as the barrels tipping
open, two shells sliding in and the gun closing over the 0.6 s the reload already takes. With both shells spent the chevrons bob.
