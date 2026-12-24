# Loopline (`fences`): differences left from the signed pictures

Compared at 390x844 and 375x667 on Easy and Expert, and by eye on Normal and Hard (no signed picture). Deals differ from
the picture's. Most visible first.

1. **Easy board (Joe's note).** The picture's cells are tall (72 x 137); ours are square (72.6 px at 390, 69.6 at 375) and
   the panel stands in the middle of the screen. The background it stands on (faint loops drawn from peg to peg) has no
   signed picture: it is our drawing in the board's own colours.
2. **Pair tags.** Easy's "=" and Expert's "≠" are as drawn. Normal and Hard deal two and three pairs, so their tags carry
   the game's letters (A, B, C) in the same gold ring, or nobody could tell which edge matches which.
3. **Finish, win: the settled wire** keeps a thin mint edge on its upright lines too; the picture has it on the level
   ones only.
4. **Finish, win: the raised ground.** The picture has a brighter strip, about 14 px, down its left side; ours is even.
5. **Fence sign's place** is the shared host's: ours was compared in a plain centred stand-in, about 27 px lower than drawn.
6. **Fence sign, arriving**: the two wires sag about 4 px less than the picture's.

## Decided while building

- **Count**: "19 moves", each tap, drag or Reset one move, Undo takes one back.
- **Normal and Hard** fill the signed Expert panel, so their cells are about 1.8 times as tall as wide.
- **A side ruled out** keeps its ✕ in pale steel (not in the picture). On a paired edge the arms show round the tag.
- **Touching a paired edge** fills both its tags gold. **A pair that disagrees**, a number with too many lines and a peg
  with three or more lines turn coral. None is in the picture; all were in the game.
- **The line above Undo** that explained the pairs is off the play screen (no instructions there) and kept for screen readers.
- **Loss with nothing drawn, or a loop closed on the wrong edges** has no open end to flare, so the numbers still unmet are
  ringed in gold instead.

## Box: what the server stores

- **A loss** shows "Correct edges" and "Early progress" in the picture. The server stores one part for an unfinished round (its progress), so
  unless the shared hook finds a second figure the box shows one. It was drawn with one and with two parts; both fill it.
- **A win** stores 150, the speed part and the bonus part, so three parts as drawn. The names shown are the stored ones.
