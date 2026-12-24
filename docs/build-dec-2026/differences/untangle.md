# Untangle (`untangle`): what still differs from the signed pictures

From the sheets in `docs/design/build-sheets-dec-2026/untangle/`, made at 375x667 and 390x844 by `bun scripts/shots/signed-compare.ts untangle` with the ends played out (`scripts/shots/round-ends/untangle.ts`). Most visible first.

1. **Where the beads are.** The dealt web fills less of the panel than signed's: this Normal deal leaves 126 px clear at the top and 57 px at the foot at 390x844, signed about 25 px at each. The panel, beads and threads are the signed size.
2. **Count.** One line at the top centre instead of between the corner buttons at the foot, for every game (the build guide's rule, newer than this sheet). "3 crossings" is written out where signed has a small crossing sign and a figure. The foot holds only Undo and Reset.
3. **"0 crossings" and its row of dashes** are left out of the win: no tally in a finish.
4. **The panel keeps its thin edge** in the finishes, as in play. The finish picture runs the silk to the screen's sides.
5. **Which bead leads the win.** Its rings open at the bead dropped last, here near the foot; signed's is in the middle.
6. **Clock after an early win.** The header shows a red 0 through the finish and the box; signed keeps the ring part full. Practice sends 0 once the answer is in (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : …}`), for every game. It is shared code, so it was left and reported.
7. **Box rows.** Signed: "No crossings / Speed / Par drags", "All 15 threads clear"; a loss "Crossings removed / Clear layout 0", "2 crossings remain". Built: "Finish / Par / Speed", "Solved in 1.9 s"; a loss "Progress / Time", "10 of 13 crossings gone". All stored.
8. **Box threads.** Signed runs a thin thread from each top corner of the net to the nearest bead. Beads can be anywhere, so the net hangs alone.

Not in a picture:

- A refused drop: the reason takes the count's place for 1.6 s.
- With more than 14 knots left on a loss, their rings are smaller and fainter.
