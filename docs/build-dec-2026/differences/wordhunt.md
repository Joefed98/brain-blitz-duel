# Forage (`wordhunt`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordhunt/`. `look-*`, `finish-*` and `box-*` are the compare tool's (a real deal or
the fixed example, every end played for real in a live round); `390x844.jpg` and `375x667.jpg` stand the signed picture, the
build before the polish and the build after it side by side on the signed pictures' own boards. Most visible first. "Decided"
lines are not work.

## Left
1. **Easy, the board** (both sizes): square tiles, 58 × 56 px at 390 × 844 where the picture stretches them to 60 × 87; 57 × 57 against
   57 × 69 at 375 × 667. The board stands in the middle of the room between the target and the plaque. Decided: the square-cells
   rule for Easy boards. Normal, Hard and Expert keep the picture's tall tiles.
2. **Bottom edge, every screen**: the app's own black foot (16 px, fading) stands over the ground. The app's rule.
3. **Win, the links' route and the glints**: the picture's follow the seven words of its own round; the build's follow the words the
   player banked, so they change with the round.
4. **Win, the wave**: at the picture's peak instant the build has the same tiles in the air, a moment later in their flight; the
   flare stands on the next tile along, and the lit bed under a tile is fainter.
5. **Performance box, line on a loss**: "16 of 36 tiles lit", the win's signed words; the picture's loss says "19 tiles · 4 words
   banked", and the server stores the banked words as a list, with no count.
6. **Part names in the box** are the stored ones: "Finish / Coverage / Speed", and on a loss "Progress / Time" in two 92 px leaves (the
   picture has three of 82 px). Decided (24 Dec: only what the server stores).
7. **Box opening**: the rosette opens from small to full size already carrying its leaves; the picture's first frame shows them lying
   flat before they fan out.
8. **The plaque** in play stands 1 px lower than the picture's, to keep its present clearance above the foot of the screen.
9. **Header clock**: in Practice it drops to a red 0 as soon as a finish is held (`src/routes/practice.tsx`, shared).

## Closed by the polish (24 Dec)
- Ground: the picture's greens from top to foot; fuller, wider-set leaf sprays, a little fainter.
- Tiles: letters 1 px lower, dark tiles 1 px shorter on a deep shadow, warmer letters and full-strength values, the mint foot up
  against the face with the ledge below it, cyan ledges with their turned edge and pale rim.
- Target: the bar starts and ends where the picture's does, flat mint, brighter in the finish.
- Plaque: the picture's border and gradient, the word and its worth 4 px to the right.
- Finish: every tile turns to the picture's flat lit plate (cream with a thin mint line, gold with a lit rim, a gold line under the
  dark ones); tiles rise and lean further, over a lit bed with rays, one flare at a time; slimmer links in a gold light; six glints.
- Loss: the olive golden tile, the night over the leaves too, paler dark letters.
- Box: the rosette's shoulders level with the score, olive wood with a pale edge and flecks, broader leaves with a midrib, ringed
  medallions on a dark ledge, a raised button.

Not in any signed picture, chosen here: with nothing traced the plaque shows the last banked word in mint with its worth, or a refused
word's reason in coral; "Banked" stands in place of the worth when a word is traced twice; the finger's own line past the last tile is
a fainter link. The plaque is the Submit button (the picture has no other), so a tapped word is sent by pressing it; it is a readout of
the word, so it is not the shared Word button. "Lit", "Words" and the banked time are gone from the top, as in the pictures.
