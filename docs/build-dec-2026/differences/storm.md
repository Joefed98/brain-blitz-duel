# The Storm: what is left

Sheets: `docs/design/build-sheets-dec-2026/storm/`. Most visible first.

1. **The box has the score but not the three stored parts, and the shared result line** ("Solved in 93.0 s" or "Round played") instead of the signed one. The server stores the parts; `src/components/roundEnd/boxValues.ts` only reads them for games with an `ARCADE_REVEAL_RENDERERS` entry. Foundations code, so not changed here. `docs/build-dec-2026/differences/joulz-box-parts.patch` fixes it (tried on real rounds: every figure then lands in its place). Until then the left dial says "Time" in words and the other two are empty.
2. **The box's words, once the patch is in.** "Survived" (the stored name) against the signed "Survival"; no "(90 s)" and "(19)" third line under Survival and Gold cells (the hook gives no detail to show); the line is "Solved in 93.0 s", not "90 seconds without a hit." or "Live column hit at 72 s.".
3. **The field.** The finish and box pictures show the older screen (cloud bank along the top, paving, no teal and blue light). The build keeps the signed play screen's field right through the finish, as the brief asks (the look wins). So there is no cloud behind the star or the arcs.
4. **Lane, column and row bands stop 16 px above the bottom of the screen**; the signed ones run to the edge. The arena's box ends there on every arcade screen.
5. **The closing ring** is a full circle of light with its safe pocket in cyan. The signed pictures show it only as a loss.
6. **375x667 only:** the world is fitted to the shorter slot, so the spark's dealt place and the bands are about 7% shorter than they are wide. The blast rings are drawn round.
7. The box sits 7 px higher than signed at 375x667 (the shared host centres it in the play area, not in the screen).

Lengths: win 3,600 ms, losses 3,200 ms. Reduced motion shows the settled last frame.
