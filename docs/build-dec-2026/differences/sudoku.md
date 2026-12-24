# Box Six (`sudoku`): what still differs from the signed pictures

Built 24 Dec 2026. Compared by eye with crops of the signed sheets at 375x667 and 390x844; pictures made with
`bun scripts/shots/looks-logic-c.ts sudoku`. Most visible first.

1. **Easy board, both sizes.** The picture draws squares 63 x 104 px at 390. The rule "Easy boards keep square cells" wins: Easy is
   379 x 379 px at 390 (125 px of the plum table above and below) and 364 x 364 at 375. Normal, Hard and Expert keep the picture's
   tall squares. One line decides it: `square` in `src/puzzles/killerSudoku.tsx`.
2. **Expert has a third button.** The picture shows Pencil and Clear only; the code's Expert also has Check (its clashes show only
   there), which is a control and stays. Three 108 px buttons, 12 px apart, in the picture's own colours.
3. **The count** has no pill (build rule 2), and before a square is picked it reads "Filled 8 / 36" (never drawn in the picture).
4. **Mistakes.** The picture has none. A clashing digit is red on pale pink and a broken cage's outline and sum are red, as today's
   rules show them (Expert: only after Check).
5. **Finish sheets' Pencil and Clear** stand at the two edges there; the look has them together in the middle and wins.
6. **Win, mid-wave.** Order: nearest cage first from the last digit's cage. The rays round a sprung coin are a little shorter than
   drawn (about 4 px), and the coin's thickness is a flat ledge.
7. **Loss.** The beam's sweep and the settled frame match; a wrong digit is lit like the others, as drawn.
8. **The box.** Stored part names and the reveal's line replace "Solved / Speed / Clean" and "All six rows filled."; a part that is
   not there leaves its socket empty (the picture always has three). The box's height on screen is the shared host's centre: my
   picture tool draws it 38 px lower than the sheet.
9. **Number keys** are 1 px higher than drawn at 390.
