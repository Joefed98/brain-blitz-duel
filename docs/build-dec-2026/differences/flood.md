# Colour Flood (`flood`): differences left from the signed pictures

Read from the compare tool's sheets (`docs/design/build-sheets-dec-2026/flood/`, 375x667 and 390x844) and from real rounds played to
every end in the running app, Easy and Expert. Most visible first.

1. **Easy board: square squares.** The picture stretches Easy's 10 x 10 board to fill the screen (squares 38 x 62). Joe
   decided on square cells (24 December), so ours is square (37 px at 390, 36 at 375), standing between the
   two rows of paints on a background of faint paint patches, which has no signed picture.  Normal, Hard and Expert fill the screen as drawn.
2. **Finish on Easy**: the rings, band of light and ripples are the signed ones on the square board, so the ripples stand
   closer together (10 px where the tall board has 18).
3. **Expert's join**: once the fronts touch, the paint that joins them is marked "Join" and the shared edge carries small
   white dots. Neither is in the picture; both were in the game and its how-to-play page names the mark.
4. **Inner corners** of a patch are plain square turns; the picture shows a one-pixel notch there (its tiles overlap).

Closed in the polish pass (25 December 2026): the paint buttons' round steel rim with its lit lower left and one line under
the paint; the loss's glass drops, which fill their rings; their soft halos; brighter ebbing ripples.

## Decided while building

- **Count**: "6 / 25   Par 19", bold white, no pill (round 9).
- **One row once joined**: the upper row goes and the board takes its space, as the finish pictures show. Easy's square board
  keeps its place.
- **The letters** A and B stand on their corners until the fronts join, then leave the shallow hollow the finish shows. The
  answer's move strips use the same letters where they had arrows.
- **The pool** takes the round's last colour ("a pool of the last colour"). Yellow and blue are as drawn; the other four are
  ours: pink and violet with white words and the yellow button, mint and orange with dark words and the navy button.
- **The whole board always shows**: the old window with its side rail is gone; no board needs it now (24 rows fit at 667).
- **Win**: the last colour runs out from the last square it reached, which is where the rings start.
- **Old deals**: the 10-wide boards before the two fronts draw on the same board with one row of paints; the 14-wide boards
  keep their own board and buttons, in play and in the answer.

## Box: what the server stores

- **Names.** Win: Finish, Par, Speed (picture: Board flooded, Speed, Move efficiency). Loss: Progress and Time (picture: New
  territory, Early progress).
- **Line.** Win as signed: "7 moves, right on par"; off par "9 moves, par 7". Loss: the reveal's own, "70% flooded"; the
  picture's "66 of 100 tiles flooded" needs the number of tiles, which is not stored.
- **Out of moves**: one part, Progress. The shared "Time" is left out for the same reason as Codebreaker's.
