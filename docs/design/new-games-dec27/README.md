# One Match and Tight Fit: the build beside its mockups (27 Dec 2026)

`onematch-390x844.webp`, `onematch-375x667.webp`, `tightfit-390x844.webp` and `tightfit-375x667.webp`: every screen of the build beside
the mockup Joe chose (PR 1003, PR 986). The mockups were drawn at 390 × 844 only, so the 375 × 667 sheets show the same mockup beside
the smaller build. Screens with no mockup stand alone. Made by `scripts/shots/onematch-tightfit-sheets.ts`; the rules and the scoring
are in `docs/arcade-standard/onematch.md` and `tightfit.md`.

## Every difference

Both games

1. **The setting is new.** Joe gave each new game its own place and colours on 27 Dec, after the mockups were drawn in navy and purple.
   One Match is dark wood and ember orange, like a struck match; Tight Fit is a jade and turquoise crystal cave. The layout, the pieces
   and what glows are still the mockups'.
2. The header's motif takes its category's colour (teal for Logic, purple for Pattern), as every live game's does, and so does
   the answer page behind the run; the mockups' motifs were orange and cyan.
3. Behind the boxes the picture is dimmed, not blurred: a blur over a live canvas costs a slow phone too much.
4. The figures in the boxes and headers are from the runs in the pictures, so they differ from the mockups' samples.

One Match

5. The deck is charred planks with embers in the seams, the board an inlaid tray in two woods with an ember rim, and the box a wooden
   matchbox. The mockup had steel plates, a cyan rim and a navy box.
6. The Match bar has a mark at half: Match left pays in full to there.
7. Burn lines between scorches are straighter and thinner.
8. The win's fireworks are fewer, and ember and gold.
9. The slow fuse's violet coil is a solid ring of turns; the mockup's was finer. It is the one cool colour on the board, so it stands out.
10. In a loss the board dims behind the words; the mockup kept it lit. The words are a little larger.
11. On the 375 × 667 phone the words of a finish come under the board: there is no room over it.
12. New screens with no mockup: Normal (5 × 5) and Hard (5 × 6 with one loose bomb), and the answer reveal.

Tight Fit

13. The tunnel of rails and lamps is a cave of jade rock with glowing crystals, cut stones mark the path, and daylight shows at the far
    end. The walls are polished jade in a thin gold frame. Each level has its own light, from jade to turquoise.
14. New from Normal up: some crystals go through two walls in a row. The second hole shows small, under "Then", and the second wall
    can be seen behind the first. The holes keep changing shape, never the same one twice running.
15. A swipe rolls the crystal the way the thumb goes. In the mockup's rough game it rolled the other way.
16. The crystal leans back while the wall is far off, so you can count its cubes, and squares up as it arrives.
17. "Perfect", "Crash" and "Too late" (a turn still going when the wall came) show over the wall, and a wall you hit is a red dot; the
    mockup had none of these.
18. The win comes out of the cave into a turquoise morning, and the loss leaves the cave in ember light. The mockup had a gold sky and
    red strips.
19. In the win, the crystal's faces are plain gold; the mockup's had a bright dot on each face. The crystal is smaller there.
20. The pieces of a crash are cleaner cut and more spread out.
21. The box's scoring lines are Walls 120, No wasted turns 60 and Speed 20: turns count for more now that a pair has its own par.
22. New screens with no mockup: Normal, Hard, mid turn, a pair, its second wall, the crash, the loss box and the answer reveal.

## The app's tile and poster

Each is cut from the real game by `scripts/shots/tile-photos.ts` like every other tile.
