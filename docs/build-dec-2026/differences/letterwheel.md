# Roundabout (letterwheel): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/letterwheel/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. Most visible first. "Decided" lines are not work for Codex.

## Play
1. No "+3" counter beside the wheel. Decided (Joe, 24 Dec).
2. The Easy crossword is the code's own shape (6 columns by 9 rows in the sheet, the picture has 6 by 5), so its cells are 47 px
   wide where the picture's are 58. Easy cells are square; the picture stretches them to 1.45 times their width.
3. A word spelt by tapping needs a way to send and clear it, which the picture (drawn for a swipe) does not show: the wheel's
   middle becomes the send button, and a round × (46 px, matching Shuffle) stands at the bottom right only while tapping.
4. Easy discs are 97 px across at 390 × 844 (the picture's are 94), so the lowest one ends about 5 px lower than the picture's.
5. "Crosses n unsolved", the miss count, the words figure and the "+points" chip of the older screen are gone, as in the picture.
   Refusals show in the wheel's middle.

## Win
6. The beams run from the wheel to the first letter of each word lit at that moment, so their number and curves change with the
   deal (Expert has up to six at once, the picture three).
7. The settled frame has one star on the hub; the picture also leaves three or four small sparkles on the tiles.

## Loss
8. The light stands over the wheel as a four-pointed star; the picture's is a wide, flat flare at the peak.

## Performance box
9. Part names and the result line are the stored ones: "Finish / Speed / Accuracy" and "Solved in 1.7 s"; on a loss
   "Progress / Time" and "9 of 14 words".
   The picture has "Grid" and "Slots", and "All 11 slots filled" / "8 of 11 slots filled".
   A loss has one stored part, so the shared box adds the stored time as its second row where the picture has Speed and the
   third part at 0.
10. The number of letters on the box's rim is the wheel's own (6 to 8, the picture shows 7).

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`, `msRemaining={holding
  ? 0 : …}`). The pictures keep the time that was left.
