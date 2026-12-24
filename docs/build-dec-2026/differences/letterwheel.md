# Roundabout (letterwheel): differences from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/letterwheel/` (`play.webp`, `levels.webp`, `finish.webp`,
`live.webp`, `reveal.webp`, and the compare tool's own).
Compared at 390 × 844 and 375 × 667. ~~Struck~~ lines were put right on 24 December and the sheets show them matching.
The rest are open only for the reason named. None needs painted art.

## Play
1. No "+3" counter beside the wheel. **Decided** (Joe, 24 Dec).
2. The Easy crossword is the code's own shape (6 columns by 9 rows in the sheet, the picture has 6 by 5) with square cells, so its
   cells are 47 px wide where the picture's are 58. **Deal, and the square-cell rule**.
3. A word spelt by tapping needs a way to send and clear it, which the picture (drawn for a swipe) does not show: the wheel's
   middle becomes the send button, and a round × (matching Shuffle) stands at the bottom right only while tapping. **Needed control**.
4. ~~Easy discs were 3 px too wide and the lowest ended 5 px low.~~
5. ~~Older figures and chips are gone.~~ Not a difference: the picture has none.

## Win
6. The beams run from the wheel to the first letter of each word lit at that moment, so their number and curves change with the
   deal (Expert has up to six at once, the picture three). **Deal**.
7. ~~The settled frame had one four-pointed star and no sparkles.~~ Now the eight-pointed star on the hub and small sparkles on
   five tiles; the gold itself is the picture's brighter one.

## Loss
8. ~~The light was a four-pointed star.~~ Now the wide, flat flare, with the picture's broad and fine rays, and the settled star.

## Performance box
9. ~~Part names and the result line were the app's own.~~ Now "Grid / Speed / Accuracy", "Slots", "All 11 slots filled" and
   "5 of 11 slots filled", from the stored counts.
10. The number of letters on the box's rim is the wheel's own (6 to 8, the picture shows 7). **Deal**.
11. A loss shows its one stored part and the stored time, where the picture has Speed and the third part at 0. **Decided** (Joe, 24
    December midday: only the parts the server stores).

## Shared, not this game's to change
- In Practice the header clock drops to a red 0 as soon as a finish is held, on a win too (`src/routes/practice.tsx`,
  `msRemaining={holding ? 0 : …}`). The pictures keep the time that was left. **Foundations.**
