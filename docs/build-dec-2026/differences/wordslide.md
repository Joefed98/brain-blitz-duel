# Slider (`wordslide`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/wordslide/`. `look-*`, `finish-*` and `box-*` are the compare tool's (a real deal or
the fixed example, every end played for real in a live round); `390x844.jpg` and `375x667.jpg` stand the build on the signed
pictures' own boards, signed left and built right in each pair. Most visible first. "Decided" lines are not work for Codex.

## Play
1. **Easy, the whole drum** (both sizes): square reels, 72 × 72 px at 390 × 844 (drum 335 px high) where the picture stretches
   them to 72 × 138 (603 px); 68 × 68 against 67 × 104 at 375 × 667. The drum stands in the middle of the room between the
   count and Reset. Decided: the square-cells rule for Easy boards. Normal, Hard and Expert keep the picture's tall reels.
2. **Reset**: the shared Word button (one lip, no ring); the picture has a second, lighter ring inside its edge. Decided
   (the shared button).
3. **Bottom edge, every screen**: the app's own black foot (16 px, fading) stands under the ground; the picture runs its teal
   to the edge.
4. **Frame posts** (x 0 to 14 and 332 to 346): the picture's bamboo grain and collars are a rendered texture; the build's are
   drawn in code and read smoother.
5. **Tiles**: the picture's keycaps have a bright 2 px corner highlight at the top left; the build has a plain top bevel.
6. **Padlocks left, Easy**: the ∞ is bold (the count's own weight); the picture's is thin and about 2 px smaller.

## Win
7. **Half way**: the first two or three reels have already stopped on their words; the picture's peak has all five blurred.
   The build's all-blurred moment is earlier, from 0.4 to 1.2 s of 3.6 s.
8. **The smear**: the picture's spinning letters are blurred about 10 px more than the build's streaks.

## Loss
9. **The dark strip between two lit rows** (y 261 to 277 at 390 × 844): the picture draws a dark band across the frame there;
   the build lights the drum evenly from the top to the last lit row.
10. **The count row** stands at the look sheet's height (y 78), not the finish sheet's (y 94). Decided: the look wins.

## Performance box
11. **Part names** are the stored ones: "Finish / Par moves / Speed", and on a loss "Progress / Time" (the picture has "Completion /
    Speed / Move efficiency"). The win's line is the signed one ("5 words in 7 moves · On par"); the loss keeps the reveal's "1 of 5
    rows", as "3 slides short" is not a stored figure. Decided (24 Dec: only what the server stores).
12. **Loss**: two rows, so the token's third line is empty (24 px of plain brass).

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left.

Not in any signed picture, chosen here: while the last row can be swapped its tiles carry a thin cyan ring and the picked tile is
cyan; 5×5 and 6×6 boards are placed straight between the Easy and Expert pictures.
