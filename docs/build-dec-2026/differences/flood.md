# Colour Flood (`flood`): differences left from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert, and by eye on Normal and Hard (no signed picture). Deals differ from
the picture's: ours deal par 14 and 20 moves on Expert where the picture has 19 and 25. Most visible first.

1. **Easy board: square squares.** The picture stretches Easy's 10 x 10 board to fill the screen (squares 38 x 62). The rule
   for every puzzle ("Easy boards keep SQUARE cells and sit on a proper game background; never stretch a small board")
   wins, so ours is 376 x 376 (361 on 375), standing between the two rows of paints on a background of faint paint patches.
   The game's own note in `puzzle-finals.md` does not mention it. To fill the screen as drawn instead: `SQUARE_ROWS = 0` in
   `src/puzzles/colourFlood.tsx`. The background has no signed picture. Normal, Hard and Expert fill the screen as drawn.
2. **Finish on Easy**: the rings, band of light and ripples are the signed ones drawn on the square board, so the ripples
   stand closer together (10 px where the tall board has 18).
3. **Expert's join**: once the fronts touch, the paint that joins them is marked "Join" and the shared edge carries small
   white dots. Neither is in the picture; both were in the game and its how-to-play page names the mark.
4. **Pool's place** is the shared host's: ours was compared in a plain centred stand-in, about 26 px lower than drawn.
5. **Inner corners** of a patch are plain square turns; the picture shows a one-pixel notch there (its tiles overlap).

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

- **A loss** shows "New territory" and "Early progress" in the picture. The server stores one part for an unfinished round (its progress), so
  unless the shared hook finds a second figure the box shows one. It was drawn with one and with two parts; both fill it.
- **A win** stores 150, the speed part and the bonus part, so three parts as drawn. The names shown are the stored ones.
