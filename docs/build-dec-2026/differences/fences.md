# Loopline (`fences`): differences left from the signed pictures

Read from the compare tool's sheets (`docs/design/build-sheets-dec-2026/fences/`, 375x667 and 390x844) and from real rounds played to
every end in the running app, Easy and Expert. Most visible first.

1. **Easy board (Joe's note).** The picture's cells are tall (72 x 137); ours are square (72 px at 390, 69 at 375) and the
   panel stands in the middle of the screen. The background it stands on (faint loops drawn from peg to peg) has no signed
   picture: it is our drawing in the board's own colours.
2. **Pair tags.** Easy's "=" and Expert's "≠" are as drawn. Normal and Hard deal two and three pairs, so their tags carry
   the game's letters (A, B, C) in the same gold ring, or nobody could tell which edge matches which.
3. **Finish, win: the settled wire** has the same yellow-green edge on every side; the picture's is greener on some.

Closed in the polish pass (25 December 2026): the settled gold wire's thin mint edge, now a soft yellow-green glow; the lit
strip down the raised ground's left side and the warm pegs on it; the loss's cream wire core, white pegs in mint rings and wide soft pulse; the
flares' thin ring and star; the pegs' white glint and the wire's glow on the panel; the sign's shaded posts, brass straps
and small screws, enamel sheen, shadow and the button's pale end; the sag of the arriving wires.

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

- **Names.** Win: Finish, Clean, Speed (picture: Closed loop, Speed, Accuracy). Loss: Progress and Time (picture: Correct
  edges, Early progress).
- **Line.** Win as signed: "16 edges in one loop". Loss: "One edge still open" when the stored count is one short with none
  wrong, else the reveal's own ("20 of 22 lines right"); "2 edges still open" is a figure the server does not store.
