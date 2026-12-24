# Chroma Lines (`flow`): differences left from the signed pictures

Read off the compare tool's sheets (`docs/design/build-sheets-dec-2026/flow/`), played in the running app at 375×667 and
390×844. The signed deals are drawn by hand and the build shows real ones (Easy 5 pairs, Expert 14; signed 6 and 10): lines,
walls and counts are not listed. The signed finish and box are drawn at 390×844 only.

## Play screen
1. **Easy's board** is 384×384 at 390×844 and 366×366 at 375×667 (signed 386×463 and 371×445, each square 1.2 times as tall as
   wide). The rule "Easy boards keep SQUARE cells" wins, and the shared `squareBoard` keeps every cell a whole pixel.
2. **Expert's board** is 386×682 at 390×844 (none) and 371×505 at 375×667 (signed 371×511).
3. **More colours on Expert:** lime, grey, tan and dark teal join the signed ten, because a real Expert deals 14 pairs.
4. **Ring ends.** On a board with one-ways every pair ends in a ring; the signed Expert rings only the pairs that cross one. The
   phone isn't told which those are, and showing it would give part of the answer away.
5. **The loose end** of a line stops at the middle of its square; signed it runs up to 12 px past it, under the finger.
6. **The last 14 px of the screen** darken to black (the app's own strip); signed the ground stays one tone.

## Win finish
7. **The sparkles** at the bends have a short upright arm; the signed ones are flat.

## Loss finish
8. None seen.

## Box
9. **Win:** "Finish 150 / Clean 20 / Speed 30", signed "Full coverage / Speed / Route care". The names are the stored
   ones. The result line is the signed one ("All 5 pairs connected").
10. **Loss:** "Progress 95 / Time 75 s of 75 / 4 of 5 pairs", signed "5 of 6 pairs 54 / 30 of 36 cells 54 / Red ends still
    apart". The split into pairs and cells, and which pair is open, are not stored.

## Answer reveal
The reveal's layout is today's. Only the board and the pair beads carry the new art.
