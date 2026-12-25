# Island Link (`bridges`): differences left from the signed pictures

Read from the compare tool's sheets (`docs/design/build-sheets-dec-2026/bridges/`, 375x667 and 390x844) and from real rounds played to
every end in the running app, Easy and Expert. Most visible first.

1. **Expert's reef counts** are bold white with no pill, by the round 9 rule for counts; the picture has gold in a dark pill.
2. **Finish, win.** At half way an Easy board is already lit all round where the picture's last island is still up. The five
   sunbeams are up to 8 px narrower at mid-screen.
3. **Finish, loss: moonlight.** Five beams from the top right as drawn; their exact angles are by eye.
4. **Plank ends** are 2.4 x 1.4 px dashes where the picture's Easy board has tiny triangles, in the same colour and spacing.
5. **The sea's small waves** are the same shape and weight, not in the same places. The notice board's grain is our own lines.

Closed in the polish pass (25 December 2026): the islands' rims (dark copper at the right, gold at the foot), their brown side
and soft shadow; the spans' soft shadow; the reefs' heavier rope; the coins stacked under a sprung island; the lit islands'
wider light; a lit double's timber showing at its edges; the lanterns' light; the dark boat and small lamps of a loss; the
notice board's fine grain, colour, soft shadow, letter sizes and screws.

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

- **Names.** Win: Finish, Clean, Speed (picture: Completion, Speed, Accuracy). Loss: Progress and Time (picture: Correct
  bridges, Early progress).
- **Line.** Win: "All islands linked"; the picture's "All 7 islands linked" needs the number of islands, which is not stored.
  Loss: "One bridge short" when the stored count is one short with none wrong, else the reveal's own ("7 of 9 islands done").
