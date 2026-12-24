# Heave (`push`): what still differs from the signed pictures

From the sheets in `docs/design/build-sheets-dec-2026/push/`, made at 375x667 and 390x844 by `bun scripts/shots/signed-compare.ts push` with the ends played out (`scripts/shots/round-ends/push.ts`). Most visible first.

1. **Room shape.** Signed rooms are 7 by 8, 8 by 11 and 9 by 12. Every dealt room is 9 by 9 with an outer wall, so the built room shows its floor and one ring of wall and the brick runs on to fill the screen. At 390x844 that leaves 140 px of brick above and below the room; signed has about 70 px.
2. **Easy cells are square** (41 px; the dealt room is 7 wide inside, signed's 5) where signed's are 55 by 88 px at 390x844 and 53 by 66 px at 375x667. Joe's rule for Easy boards wins over the picture. Other levels stand up to 1.4 times as tall as wide, as signed.
3. **Count.** One line at the top centre instead of between the corner buttons at the foot, for every game (the build guide's rule, newer than this sheet). The foot holds only Undo and Reset.
4. **Crates on their marks** carry a diamond: green in play and in a loss, gold in the win. The finish picture draws those crates plain; the look picture has the diamond, and the look is newer.
5. **Pushes in the finish.** Signed keeps "12 / 12" at the foot of the win; built keeps "15 moves Par 15" at the top.
6. **Clock after an early win.** The header shows a red 0 through the finish and the box; signed keeps the ring part full. Practice sends 0 once the answer is in (`src/routes/practice.tsx`, `msRemaining={holding ? 0 : …}`), for every game. It is shared code, so it was left and reported.
7. **Box rows.** Signed: "All bays filled / Speed / Move efficiency", "5 crates in 12 pushes"; a loss "4 crates parked / Early parking", "Gold crate still on the plate". Built: "Finish / Par / Speed", "Solved in 14.8 s"; a loss "Progress / Time", "3 of 5 crates home". All stored.
8. **Loss light.** The pool stands round the shutter, so where the shutter is at the left the right side is darker. Signed's shutter is in the middle.
9. **Loose crates on a loss** also glow. Signed shows one loose crate, the gold one.

Not in a picture:

- Phones show no arrow pad, as signed; swipes and arrow keys play, and the four arrows stay for a screen reader.
