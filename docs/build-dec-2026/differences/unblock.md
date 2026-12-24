# Gridlock (`unblock`): what still differs from the signed pictures

From the sheets in `docs/design/build-sheets-dec-2026/unblock/`, made at 375x667 and 390x844 by `bun scripts/shots/signed-compare.ts unblock` with the ends played out (`scripts/shots/round-ends/unblock.ts`). Most visible first.

1. **Easy's yard is square** (386 by 386 px at 390x844) and stands in the middle, with 190 px of plain ground above it and 215 px below (the buttons stand there). Signed stretches Easy's bays to fill the screen; Joe's rule for Easy boards wins.
2. **Count.** One line at the top centre instead of between the corner buttons at the foot, for every game (the build guide's rule, newer than this sheet). The foot holds only Undo and Reset.
3. **"2 of 2 gates"** and its two dashes are left out of the win: no tally in a finish.
4. **Lane edges in the win** settle 40% dimmer than signed. They are painted on the floor under the dimmed cars; the light that runs back along the lane is above the dimming, as bright as signed.
5. **Cars standing in a lane.** Behind a car that is home the lane can still hold parked cars (three on this deal), and the running light passes over them. Signed's lanes are nearly clear.
6. **The loss's calling gate** is whichever is still shut: the yellow one here, the violet one in the picture. The car that is home keeps its open gate lit green in both.
7. **Clock after an early win.** The header shows a red 0 through the finish and the box; signed keeps the ring part full. Practice sends 0 once the answer is in (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : …}`), for every game. It is shared code, so it was left and reported.
8. **Box rows.** Signed: "Both gates / Speed / Slides", "Both lanes clear"; a loss "Route progress / Both gates 0", "Violet needs one slide". Built: "Finish / Par / Speed", "Solved in 6.2 s"; a loss "Progress / Time", "1 of 2 cars lined up". All stored.

Not in a picture:

- Hard is drawn as Normal is, on its own deal.
- The circle, triangle and square are gone from cars and gates, as signed; colour pairs them and the names are read out.
