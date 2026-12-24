# Trio (`trio`): what still differs from the signed pictures

From the sheets in `docs/design/build-sheets-dec-2026/trio/`, made at 375x667 and 390x844 by `bun scripts/shots/signed-compare.ts trio` with the ends played out (`scripts/shots/round-ends/trio.ts`). Most visible first.

1. **Count.** One line at the top centre instead of between the corner buttons at the foot, for every game (the build guide's rule, newer than this sheet). The foot holds only Undo and Reset, and Trio's circles are a figure ("Trios 4 / 6"), with the extras' diamonds beside it. The tiles are 5 px shorter than signed to make room (164 px at 390x844, signed 169).
2. **Loss rail.** At its peak the row of marks lies on the foot of the last row of tiles, as signed. "7 of 10 trios" is not written over it: the guide allows no tally in a finish, and the count is at the top.
3. **Tiles that turn in the win.** Signed turns six. Built turns the slots of the last two trios; when they share slots, fewer turn (four on this deal).
4. **Clock after an early win.** The header shows a red 0 through the finish and the box; signed keeps the ring part full. Practice sends 0 once the answer is in (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : …}`), for every game. It is shared code, so it was left and reported.
5. **Box rows.** Signed: "10 trios / Speed / Extras", "All 16 trios claimed"; a loss "7 trios / Extras 0", "3 trios short". Built: "Finish / Extra trios / Speed", "Solved in 2.4 s"; a loss "Progress / Time", "7 of 10 trios". "90 s of 90" takes two lines inside the triangle.
6. **Picked tile in the sheets.** The last tile tapped is whiter than the first. That is the site's own mouse hover, on for a mouse only; phones do not get it.

Not in a picture:

- A wrong claim: a red edge, a small shake, and the reason in the count's place for a second.
- Undo and Reset put back picked tiles; neither changes a claim.
