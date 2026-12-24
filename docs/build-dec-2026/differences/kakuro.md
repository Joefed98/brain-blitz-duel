# Kakuro (`kakuro`): differences from the signed pictures

Built for every stamp that is played (today's is `kakuroRev` 4); the rules, entries and answers are unchanged. Compared by eye at
375x667 and 390x844 (Easy, Normal, Hard, Expert, win, loss, box): `docs/design/build-sheets-dec-2026/kakuro/`. The board, tiles
and keys stand within 2 px of the pictures. Most visible first.

1. **Easy's 5x5 is square** (Joe's note; the picture draws it with tall cells). The room this leaves is a game background:
   the screen's green with the clue blocks' slanted lines, faint.
2. **The deals differ.** The pictures' grids are their own; the build shows the round it is dealt.
3. **Hard (7 by 6) has no picture.** Its tiles stop at the picture's tallest shape, 1.7 times as high as wide, so at 390x844
   the board is 45 px short of the keys and the header, on the same green lines.
4. **The box's words are the stored ones.** Picture: "Grid solved", "17 correct squares", "Early entries", "All 14 runs complete" and
   "4 squares left open". Build: "Completion", "Squares right", "Early" and the app's own result line. "Speed" and "Accuracy" match.
5. **The win's last tile** springs up where the last digit was entered; the pictures' is in the middle of the grid. Its rays
   are drawn in code, fewer and thinner than the painted ones.
6. **The loss's green side bars** mark every filled square of an unfinished run; the picture marks most of them. Its light is one beam, not two.
7. **What the pictures do not show:** a run that breaks a rule turns its clue and tiles pink, as today; a tapped clue's digit
   sets lie over the edge of the board farther from it; the pencil key turns mint while notes are on; a used-up digit's key
   rings its squares. The old line of words over the board ("Across 16, 4 squares left") is for a screen reader only.
