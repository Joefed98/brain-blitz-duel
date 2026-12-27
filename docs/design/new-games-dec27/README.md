# One Match and Tight Fit: the build beside its mockups (27 Dec 2026)

`onematch-390x844.webp`, `onematch-375x667.webp`, `tightfit-390x844.webp` and `tightfit-375x667.webp`: every screen of the build beside
the mockup Joe chose (PR 1003, PR 986). The mockups were drawn at 390 × 844 only, so the 375 × 667 sheets show the same mockup beside
the smaller build. Screens with no mockup stand alone. Made by `scripts/shots/onematch-tightfit-sheets.ts`; the rules and the scoring
are in `docs/arcade-standard/onematch.md` and `tightfit.md`.

## Every difference

Both games

1. The header's motif takes its category's colour (teal for Logic, purple for Pattern), as every live game's does; the mockups had
   orange and cyan.
2. Behind the boxes the picture is dimmed, not blurred: a blur over a live canvas costs a slow phone too much.
3. The figures in the boxes and headers are from the runs in the pictures, so they differ from the mockups' samples.

One Match

4. The Match bar has a mark at half: Match left pays in full to there.
5. Burn lines between scorches are straighter and thinner.
6. The win's fireworks are fewer and the warm glow on the deck is smaller.
7. The slow fuse's violet coil is a solid ring of turns; the mockup's was finer.
8. In a loss the board dims behind the words; the mockup kept it lit. The words are a little larger.
9. On the 375 × 667 phone the words of a finish come under the board: there is no room over it.
10. New screens with no mockup: Normal (5 × 5) and Hard (5 × 6 with one loose bomb), and the answer reveal.

Tight Fit

11. A swipe rolls the crystal the way the thumb goes. In the mockup's rough game it rolled the other way.
12. The crystal leans back while the wall is far off, so you can count its cubes, and squares up as it arrives.
13. "Perfect" and "Crash" come up over the wall as it goes by, and a wall you hit is a red dot; the mockup had neither.
14. In the win, the crystal's faces are plain gold; the mockup's had a bright dot on each face.
15. In the loss, the wall is lit pink from one side; the mockup had red strips at both edges and two brighter lamps.
16. The lamps on the wall are softer and the wall takes a little more of the sky's colour at a distance.
17. The tunnel's rails, floor and lamps and the crystal glow a little less than in the mockup.
18. The pieces of a crash are cleaner cut and more spread out, and the crystal in the win is smaller.
19. New screens with no mockup: Normal's teal sky and Hard's violet one, mid turn, the crash, the loss box and the answer reveal.
20. The rules under the look: the holes keep changing shape (never the same one twice running), which the pitch left open.

## The app's tile and poster

Each is cut from the real game by `scripts/shots/tile-photos.ts` like every other tile.
