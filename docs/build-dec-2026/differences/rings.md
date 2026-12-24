# Turntable (`rings`): what still differs from the signed pictures

From the sheets in `docs/design/build-sheets-dec-2026/rings/`, made at 375x667 and 390x844 by `bun scripts/shots/signed-compare.ts rings` with the ends played out (`scripts/shots/round-ends/rings.ts`). Most visible first.

1. **Count.** One line at the top centre instead of between the corner buttons at the foot, for every game (the build guide's rule, newer than this sheet). The foot holds only Undo and Reset.
2. **Tallies left out.** Signed writes "4 / 4" and "2 of 4 jewels" at the foot of the finishes. The guide allows no tally in a finish, so the foot is empty.
3. **Place on the table.** The train starts about 34 px lower, under the count. Its wheels are the signed size (Normal's large wheel is 169 px across at 375x667 and 205 px at 390x844; signed 168 and 206).
4. **Turn buttons** sit where they cover no wheel, mark or x2 tag, so some are on another side than in the picture. Same size and link line.
5. **Clock after an early win.** The header shows a red 0 through the finish and the box; signed keeps the ring part full. Practice sends 0 once the answer is in (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : …}`), for every game. It is shared code, so it was left and reported.
6. **Box rows.** Signed: "Aligned / Speed / Turn par", "4 jewels on their marks"; a loss "Progress / Aligned 0", "One turn from alignment". Built: "Finish / Par / Speed", "Solved in 3.3 s"; a loss "Progress / Time", "2 of 4 jewels placed". "60 s of 60" takes two lines inside its ring.
7. **Rim reflections.** The picture's brass has a few more fine highlights on the teeth.

Not in a picture:

- The win follows the sheet's "Revised win" row, not the earlier one above it.
- Hard's five wheels are the same parts in a zigzag.
