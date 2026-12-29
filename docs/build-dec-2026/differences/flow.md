# Chroma Lines (`flow`): differences left from the signed pictures

Read off the compare tool's sheets (`docs/design/build-sheets-dec-2026/flow/`), played in the running app at 375×667 and
390×844. The signed deals are drawn by hand and the build shows real ones (Easy 5 pairs, Expert 14; signed 6 and 10): lines,
walls and counts are not listed. The signed finish and box are drawn at 390×844 only.

Second pass (claude/polish-pattern-a-dec24, 25 Dec 2026): the items struck through below were closed and the sheet made again.

## Play screen
1. ~~**The tubes** had a hard dark outline and flat bands.~~ Their sides darken to the rim in fine steps.
2. ~~**The marbles** had a hard leaf of light and a dark ring.~~ A soft highlight with its small streak, a light along the
   lower right, and a soft shadow in the hole.
3. ~~**The holes** had a hard ring; the squares' corners left dark diamonds.~~ A shaded well, and thin dark joints.
4. ~~**The held line's glow** was three bands, its loose end a large dot.~~
5. ~~**Undo and Reset** were too large and drawn another way, with a dark lip under the buttons.~~
6. **Easy's board** is 384×384 at 390×844 and 366×366 at 375×667 (signed 386×463 and 371×445, each square 1.2 times as tall as
   wide). The rule "Easy boards keep SQUARE cells" wins, and the shared `squareBoard` keeps every cell a whole pixel.
7. **Expert's board** is 386×682 at 390×844 (none) and 371×505 at 375×667 (signed 371×511).
8. **More colours on Expert:** lime, grey, tan and dark teal join the signed ten, because a real Expert deals 14 pairs.
9. **Ring ends.** On a board with one-ways every pair ends in a ring; the signed Expert rings only the pairs that cross one. The
   phone isn't told which those are, and showing it would give part of the answer away.
10. **The loose end** of a line stops at the middle of its square; signed it runs up to 12 px past it, under the finger.
11. **The last 14 px of the screen** darken to black (the app's own strip); signed the ground stays one tone.

## Win finish
12. ~~**The tubes blanched white, every pair at once, with large hard stars.**~~ The light passes over the pairs two at a time, the
    tubes keep their colour, and a small soft star sits at each bend.

## Loss finish
13. None seen.

## Box
14. ~~**Clean came before Speed; the tray, tubes and rows were there from the start; the lower marbles were cut by the tray.**~~ The
    tray opens downward, each tube runs from marble to marble, and the rows fill as the score counts. The marbles glow softly.
15. **Win names are the stored ones:** "Finish / Speed / Clean", signed "Full coverage / Speed / Route care". The result line is the
    signed one ("All 5 pairs connected").
16. **Loss:** "Progress 95 / Time 75 s of 75 / 4 of 5 pairs", signed "5 of 6 pairs 54 / 30 of 36 cells 54 / Red ends still
    apart". The split into pairs and cells, and which pair is open, are not stored.

## Answer reveal
The reveal's layout is today's. Only the board and the pair beads carry the new art.
