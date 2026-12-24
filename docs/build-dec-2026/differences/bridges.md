# Island Link (`bridges`): differences left from the signed pictures

Compared at 390x844 and 375x667, Easy and Expert (Normal and Hard have no signed picture and use the same drawing). The
deals differ from the picture's, so positions were checked on the grid (columns, rows, island size), not island by island.
Most visible first.

1. **Islands' rims.** The picture's brass rim is darker at the right and foot with a brighter glint at the top left; ours is
   an even gradient with one lit arc, about 15 % lighter down the right side.
2. **Planks' boards' ends.** The picture has tiny triangles down both edges of a span; ours are 2.4 x 1.4 px dashes in the
   same colour and spacing.
3. **Finish, win: the lit islands' column.** The picture draws five stacked coins under a sprung island; ours is one column
   with four rings on it. Same height (half the island's radius) and colour.
4. **Finish, win: sunbeams.** Same five beams from the top left; ours are up to 8 px narrower at mid-screen.
5. **Finish, loss: moonlight.** Five beams from the top right as drawn; their exact angles are by eye.
6. **Notice board, wood.** The grain and knots are our own fine lines; the picture's planks are about 10 levels greyer.
   The Continue plate's screws are flatter than the picture's.
7. **The sea's small waves** are our own tile: same shape, size and weight, not in the same places.

## Decided while building

- **Moves** counts the changes that still stand: each span laid, doubled or taken away and each Reset adds one, Undo takes
  one back. The round 9 count shows "14 moves" on a board of 14 planks, which this gives for a board built without changes.
- **Rows are further apart than columns** on a phone, as every signed picture has them (Easy too). No cell is drawn, so
  there is no tall cell to see; on a desktop the spacing is square.
- **An unfinished island shows the spans it still needs**, a finished one its own number, as the pictures show. An island
  over its number (no picture) turns coral and shows how many too many.
- **A reef down the screen** (no picture) has its count at the top of its line and stops with the last row's islands.
- **A loss with no missing pair free to build** has no rings: the boat's own rings and the moonlight carry it.

## Box: what the server stores

- **A loss** shows "Correct bridges" and "Early progress" in the picture. The server stores one part for an unfinished round (its progress), so
  unless the shared hook finds a second figure the box shows one. It was drawn with one and with two parts; both fill it.
- **A win** stores 150, the speed part and the bonus part, so three parts as drawn. The names shown are the stored ones.
