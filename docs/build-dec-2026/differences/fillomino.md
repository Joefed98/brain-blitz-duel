# Regions (`fillomino`): differences left from the signed pictures

Read from the compare tool's sheets (`docs/design/build-sheets-dec-2026/fillomino/`, 375x667 and 390x844) and from real rounds played to
every end in the running app, Easy and Expert. Most visible first.

1. **Easy board (Joe's note).** The picture's tiles are tall (63 x 110); ours are square (63 px at 390, 61 at 375) and the
   board stands in the middle of the screen. The background it stands on (faint coloured regions of tiles) has no signed
   picture: it is our drawing in the board's own colours.
2. **Link badges.** One link (Easy) shows "=" as drawn. Normal, Hard and Expert deal two or three links, so their badges
   carry the link's shape (circle, triangle, diamond) in the same mint on navy, or nobody could tell which squares match.
3. **Finish, win: the rise** is about 24 px on Expert where the picture has 26, and 20 px on the square Easy board where the
   tall one has 34 (a third of a square's height on both).

Closed in the polish pass (25 December 2026): each tile's face stands on its ledge with its own rounded foot and a dark
seam; the cut corners' light; the player's numbers, heavier and in the picture's ink; the keys, built the same way and 1 px
lower; the winning key's gold; the sparks' size, shape and place; the haze; the box's tiles, lit from above with a bright
foot line, a violet ledge and shadow, and the score tile's range of mint.

## Decided while building

- **Count**: "18 moves" (the round 9 count sheet): each stroke or Reset one move, Undo takes one back.
- **No dashes** under given numbers; a given is told by its heavier number and slightly deeper tile, as drawn.
- **Too big**: a region past its number turns its tiles and its line coral, and a link that cannot hold turns its badge
  red. Neither is in the picture; both were in the game.
- **The line of links** ("4 = ?") above the pad is off the play screen, as signed, and kept for screen readers.
- **Loss with no square blank** (every square numbered, some wrongly): the shadow and hatch fall on the wrong-size regions.
- **The win's wave** starts from the square numbered last, wherever that is.
- Older stamps' pad (1 to 9 and the eraser) keeps its two rows of five in the same keys.

## Box: what the server stores

- **Names.** Win: Finish, Clean, Speed (picture: Regions filled, Speed, Accuracy). Loss: Progress and Time (picture: Correct
  cells, Early progress).
- **Line.** Win: "Every region complete"; the picture's "12 regions complete" needs a count the server does not store. Loss:
  "One cell left blank" when the stored count is one short with none wrong, else the reveal's own ("15 of 21 squares right").

The square Easy board is sized in CSS from the screen's own space, not by the shared `squareBoard`: the board needs no
measuring, so it stands right on the first frame. The rule is the same.
