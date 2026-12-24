# Box Six (`sudoku`): what still differs from the signed pictures

Read off the compare sheets in `docs/design/build-sheets-dec-2026/sudoku/` (24 Dec 2026, second pass): real Easy and Expert deals
played by hand in the running app at 375x667 and 390x844. Most visible first.

1. **Easy board, both sizes.** The picture fills the height with tall cells (62 x 104 px at 390). The rule "Easy boards keep square
   cells" wins: 62 px cells at 390, so a 372 px square board with about 135 px of plain background above and below it, and 60 px
   cells at 375, with about 40 px above and below. Easy's finish and the board behind its box are the same.
2. **The box's words.** The picture: "Solved / Speed / Clean", "All six rows filled.". Built: the stored parts and the reveal's own
   line ("Finish / Clean / Speed", "Progress / Time 120 s of 120", "Solved in 4.5 s", "24 of 28 squares right"). "Time" is told in
   words, so its coin holds two small lines. A loss has two parts, so two sockets stand centred where the picture always has three.
3. **The box's height on screen, 390.** 34 px lower than drawn (its top at 290 px against 256): the shared host centres it.
4. **Pencil and Clear** stand together in the middle, as in the look picture; the finish and box pictures put them at the two edges.
5. **Check.** Expert has a third button between Pencil and Clear, which its rules need; no picture draws it.
6. **The count** has no pill (build rule); same words, same height.
7. **Coins mid-flip** are as large against their cell as drawn, so smaller on Easy's square cells.
8. **Win.** The gold runs cage by cage from the last one filled; a cage can be a few frames earlier or later than in the drawn moment.
9. **Loss, the beam** crosses from right to left at the drawn width and angle; on Easy's shorter board its foot is narrower.
