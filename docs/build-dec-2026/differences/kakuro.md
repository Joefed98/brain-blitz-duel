# Kakuro (`kakuro`): differences from the signed pictures

Built for every stamp that is played (today's is `kakuroRev` 4); the rules, entries and answers are unchanged. Compared with
`scripts/shots/signed-compare.ts kakuro` at 375x667 and 390x844; both ends were played in the running app.
Sheets: `docs/design/build-sheets-dec-2026/kakuro/`. Boards, tiles and keys stand within 2 px of the pictures. Most visible first.

1. **Easy's 5x5 is square** (Joe's note; the picture draws it with tall cells). The room this leaves above and below is the
   screen's green with the clue blocks' slanted lines, faint. The size comes from the shared `squareBoard`.
2. **The box's words are the stored ones.** Win: "Finish", "Clean" and "Speed" where the picture has "Grid solved",
   "Speed" and "Accuracy", and "All runs complete" for "All 14 runs complete" (how many runs is not stored). Loss: "Progress", "Time" ("120 s of 120", 21 px) and "13 of 17
   squares" where it has "17 correct squares", "Early entries" and "4 squares left open".
3. **The deals differ.** The pictures' grids are their own. A used-up digit's key is struck through or greyed by how many are left in the
   run, as today, so which keys are lit differs too.
4. **Hard (7 by 6) has no picture.** Its tiles stop at the picture's tallest shape, 1.7 times as high as wide, so at 390x844
   the board is 45 px short of the keys and the header, on the same green lines.
5. **The loss is one beam, not two**, and the green side bars mark every filled square of an unfinished run; the picture marks most of them.
6. **The win's rays** are drawn in code, thinner and shorter than the painted ones, and the tiles that jump glow less at their edges.
7. **The win's last tile** springs up where the last digit was entered; the picture's is in the middle of the grid.
8. **Not in the pictures:** a run that breaks a rule turns its clue and tiles pink, as today; a tapped clue's digit sets lie
   over the edge of the board farther from it; the pencil key turns mint while notes are on.
