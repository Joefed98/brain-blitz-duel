# Tilt (`tilt`): differences left

Compared with `docs/design/signed-dec-2026/tilt/` at 390x844 and 375x667, second pass, 24 Dec 2026.
Sheets: `docs/design/build-sheets-dec-2026/tilt/` (`look-*.jpg`, `finish-*.jpg`, `box-*.jpg` made by
`bun scripts/shots/signed-compare.ts tilt` on a played run; `3d-view-390x844.jpg` is the 3D view). Drawing code:
`src/lib/arcade/tiltTable.ts` (layout and motion), `tiltTable.renderer.ts` (2D), `src/lib/three/games/tiltTable3d.ts` (3D),
`src/puzzles/tiltBox.tsx`. New look for `tiltRev` 15 only; older rounds keep their disc.

## Left, already decided

1. **The mazes are the game's, not the picture's** (Joe, 24 Dec: keep the dealt mazes, drawn in the signed style). Signed: a
   9 by 13 maze that fills the table. Build: the dealt mazes, 11 to 15 cells across and cut to a round, with plain floor
   above and below. Because of that:
   - marbles are 20 to 27 px, signed about 31 (the same share of a cell);
   - holes and the green plate are about half a cell, signed nearly a whole one. That is where the sim catches a marble, so a
     bigger drawn hole would show a marble rolling over it.
2. **3D or 2D.** The 3D table is built from the mockup's own scene and models. Joe switched 3D on across the app on 24 Dec;
   the foundations session flips it (`src/config/threeConfig.ts`), and until then players see the 2D table.

## Left, because the game or a shared rule sets it

3. **375x667: the pad sits 8 px higher.** The app keeps every control 16 px clear of the screen's foot. At 390x844 the pad
   measures the same as the signed one, to the pixel.
4. **Finish threads start from the dealt cups.** Two cups close together now send their threads out to opposite sides.
5. **Loss line in the box** says "3 of 4 mazes cleared.", signed "3 mazes cleared. Amber home.": which marble was home is not
   stored.
6. **Box name.** "Maze progress" shows the stored part "Mazes" (Joe, 24 Dec: boxes show only the parts the server stores).
7. **Box dial.** One ball for each maze dealt: three on Easy and Normal, four on Hard and Expert (signed: four).
8. **No signed picture for:** a loss with both marbles out (each gets its own cold line, one down each side), and desktop.
9. **Slow phones.** When the app steps its effects down, the table's shadow stays where the level table's falls and the
   floor is laid a little more coarsely. The dip, the walls and the marbles are the same.

Nothing here needs painted art.

## Struck on this pass (the sheets show they match)

- ~~The table levels and the pad's ball goes back to the middle in the finishes.~~ Both stay leaned, as signed.
- ~~2D table: no reflection on the brass, softer shadow, larger corner straps.~~
- ~~Finish beats earlier or later than the signed clip; threads gathered up instead of held.~~
- ~~375x667: table narrower than signed.~~ Measured again on the sheet: the same width.
- ~~Performance box line.~~ "All 4 mazes cleared.", from the stored count.
- ~~Table behind the box not dimmed.~~
- ~~A faint line across the bench under the pad~~, where two layers met.
- ~~375x667: a bright strip along the foot in the loss finish and the boxes~~, where the dimming stopped short.
- ~~390x844: the pad too low.~~

Also fixed: in the 3D view the pad did not answer a touch, because only the 2D view recorded the stage's size.

Not checked here: a live room, and any phone.
