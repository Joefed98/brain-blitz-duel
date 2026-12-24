# Forage (`wordhunt`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordhunt/`. `look-*`, `finish-*` and `box-*` are the compare tool's (a real deal or
the fixed example, every end played for real in a live round); `390x844.jpg` and `375x667.jpg` stand the build on the signed
pictures' own boards, signed left and built right in each pair. Most visible first. "Decided" lines are not work for Codex.

## Play
1. **Easy, the board** (both sizes): square tiles, 58 × 56 px at 390 × 844 where the picture stretches them to 60 × 87; 57 × 57 against
   57 × 69 at 375 × 667. The board stands in the middle of the room between the target and the plaque. Decided: the square-cells
   rule for Easy boards. Normal, Hard and Expert keep the picture's tall tiles.
2. **Bottom edge, every screen**: the app's own black foot (16 px, fading) stands over the ground.
3. **Leaf sprays**: drawn in code; the picture's leaves are a little fuller and overlap the stem more.

## Win
4. **Tiles in the air**: the picture lifts four or five tiles at once, each with a dark gold shadow and rays under it; the build
   lifts three or four, with a softer light and no rays below, and the flare washes the letter paler.
5. **The links' route**: the picture's links are the seven words of its own round; the build's are the words the player banked, so
   the route changes with the round (a C–L link in one, an R–O link in the other).
6. **Lit tiles in the finish**: the picture redraws them flatter (thin mint line, no ledge); the build keeps the play screen's tile.
7. **Star glints at the settle**: the picture's six are brighter; the build shows three.

## Loss
8. **The golden tile**: the picture dims it to olive; the build's is a browner dark gold.

## Performance box
9. **Line**: the picture says "27 of 36 tiles lit" and, on a loss, "19 tiles · 4 words banked"; the build says "Finished" on both,
   the answer reveal's own word for Forage (`FINISH_ONLY_TYPES` in `src/components/duel/AnswerReveal.tsx`, shared). It reads oddly
   on a loss. Not this game's to change.
10. **Part names** are the stored ones: "Finish / Coverage / Speed", and on a loss "Progress / Time" in two 92 px leaves (the picture
    has three of 82 px). Decided (24 Dec: only what the server stores).
11. **Opening**: the rosette opens from small to full size already carrying its leaves' colour; the picture's first frame shows the
    leaves lying flat before they fan out.

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left.

Not in any signed picture, chosen here: with nothing traced the plaque shows the last banked word in mint with its worth, or a refused
word's reason in coral; "Banked" stands in place of the worth when a word is traced twice; the finger's own line past the last tile is
a fainter link. The plaque is the Submit button (the picture has no other), so a tapped word is sent by pressing it; it is a readout of
the word, so it is not the shared Word button. "Lit", "Words" and the banked time are gone from the top, as in the pictures.
