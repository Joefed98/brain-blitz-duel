# Tilt (`tilt`): differences left

Compared with `docs/design/signed-dec-2026/tilt/` at 390x844 and 375x667 on 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/tilt/` (`390-play-finish.jpg`, `375-play-finish.jpg`, `box.jpg`, `play-clip.jpg`,
`3d-view-390x844.jpg`, `desktop-1280x800.jpg`). Drawing code: `src/lib/arcade/tiltTable.ts` (layout and motion),
`tiltTable.renderer.ts` (2D), `src/lib/three/games/tiltTable3d.ts` (3D), `src/puzzles/tiltBox.tsx`. New look for `tiltRev` 15
only; older rounds keep their disc.

Most visible first.

1. **The mazes are the game's, not the picture's.** Signed: a 9 by 13 maze that fills the table. Build: the dealt mazes, which
   are 11 to 15 cells across and cut to a round. They fill the table's width and leave plain floor above and below, a
   shade darker so the way through reads. Filling the table needs newly dealt mazes, so a new stamp.
2. **Marbles are smaller.** Signed about 31 px at 390 wide; build 20 to 27 px, larger on the smaller mazes. They are the same
   share of a cell as in the picture (and as the sim's marble), so they grow only with fewer cells across.
3. **Holes are smaller.** Signed: nearly a cell across. Build: half a cell, with the same pale rim, because that is where the
   sim catches a marble. A bigger drawn hole would show a marble rolling over it. Needs a stamp.
4. **The green plate is smaller** for the same reason: it is drawn at the size the sim catches a marble.
5. **2D or 3D.** The finals list Tilt as 3D. The 3D view is built from the mockup's own scene and models, and works, but the
   app's 3D switch is off for every game (`src/config/threeConfig.ts`), so players see the 2D picture. That is drawn through
   the same camera with the same table, walls, dip and marbles. It is a little flatter: no reflections on the brass, softer
   table shadow, plainer key and gates.
6. **Finish threads start from where the marbles are.** In the dealt mazes both cups are often on the same side, so the two
   threads run close together. The order and the colours are as signed.
7. **The pad's ball goes back to the middle in the finishes**, and the table levels, because the thumb has let go. Signed:
   both stay leaned.
8. **Loss with both marbles out:** each gets its own cold line, one down each side. No signed picture.
9. **Performance box line.** The words come from the shared sequence. "3 mazes cleared. Amber home." can only show if the
   shared line says it.
10. **Performance box names.** Signed "Maze progress" shows the stored part "Mazes".
11. **Performance box dial.** One ball for each maze dealt: three on Easy and Normal, four on Hard and Expert (signed: four).
12. **375x667.** The table is 336 px wide (signed 340) and the pad sits 8 px higher.
13. **Desktop.** No signed picture. The bench runs on to both sides; the table and the pad are drawn whole (the old crop is gone).

14. **Slow phones.** When the app steps its effects down, the table's shadow stays where the level table's falls and the floor
    is laid a little more coarsely. The dip, the walls and the marbles are the same.

Finishes and box: played in the real app through the shared round-end sequence, each end reached by a played run
(`scripts/shots/round-ends/tilt.ts`), and laid beside the signed pictures in `finish-*.jpg` and `box-*.jpg` by
`bun scripts/shots/signed-compare.ts tilt`. The box's line is the stored one ("3 of 3 mazes"; signed "All 4 mazes cleared.").

Not checked here: a live room, and any phone.
