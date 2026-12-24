# Tempo (`beat`): what still differs from the signed pictures

Sheets: `docs/design/build-sheets-dec-2026/beat/` (made by `bun scripts/shots/signed-compare.ts beat` in the running app: every finish and box is a played round). Most visible first. CSS px; "at 390" is 390x844, "at 375" is 375x667.

1. **Lanes in the finish and the box.** A Normal track ends in its Instrumental, which has five lanes; the picture has four. Lanes 5 and 6 (pink, orange) have no signed colour: ours are `#FF5CA8` and `#FF8A3C`. Easy shows 3 lanes and Expert 6 in the level pictures, against 4.
2. **Tiles and choice cards never share a full board.** The chart rests while the two cards are up, so the picture's cards over four full lanes cannot occur. The card not taken dims; the picture has both lit.
3. **City bars.** They reach the top edge of the board; in the picture they start about 20 px (375) to 60 px (390) lower.
4. **Grain.** The finishes keep the 2 px pixel grain of play; the picture's finishes are smooth neon.
5. **Win.** About a tenth whiter in the lowest 100 px, where five beams meet instead of four.
6. **Losses.** The lane, the waveform and the broken string take the colour of the lane that was really missed, not always yellow or green, and stand on that lane. After the cut hold a faint string stays. The 2 px red dot near the top of the settled sheet is a spark of the shared effects layer caught by the stopped clock; in a real round it is gone.
7. **Box, part names.** Stored names SHARED NOTES and CHOICES; signed SHARED SECTIONS and CHOSEN PHRASES.
8. **Box, a loss's line.** "50 % OF 103 NOTES" (the reveal's own). Signed FINAL NOTES MISSED and FINAL HOLD CUT SHORT: the server stores how many notes were missed, not which came last. The green readout above it is the signed one, from stored counts ("116 HITS   115 MISSES"), and the win reads EVERY NOTE PERFECT.
9. **Double notes.** Two joined tiles stand as far apart as the chart has them, about 85 px at mid height at 390, against about 45.
10. **Judgement word.** On five and six lanes "Perfect" is 12 to 16 px, so it fits its lane and two never touch; signed 19 px on four lanes, and the same here.
11. **Keys.** They end 5 to 7 px above the board's foot, signed 2 px; closer, their bright frame made a hard edge against the strip over the home bar (arcade-fill-check).
12. **Timer.** The track always runs its length, so every end shows 0: red in a dimmed ring, against white in a bright red one. Shared header, both sizes.
13. **Behind the box.** The build dims the whole board evenly; the picture leaves the board above RUN BANKED at full strength. Shared stage.
14. **Box figures' font.** The app's one font in place of the picture's monospaced one.
