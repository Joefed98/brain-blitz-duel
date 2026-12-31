# Regions

[#108 of 119](README.md) · Logic · `fillomino`

Grow numbered territories without letting equal neighbours merge.

**Three pillars**  Area · boundaries · linked inference

**Normal · 200**  Finish 150 · Speed 30 · Clean fill 20. Full time bonus by 45 s.

**Estimated edge of 3–8 / 200**  An equality badge can settle a distant region before a stroke turns it red. Avoiding two such strokes protects ten points.

**In play**  Pick a value and sweep cells. A sweep is one undo step, and so is Reset. Undo restores a mistake without charging twice. Painting it again costs another five points. Gold boundaries give satisfying local closure, but a second region of the same size may still be illegal edge to edge.

**Keep out**  A colouring worksheet.

**Changes in order**

1. Show the region size under the active stroke.
2. Choose linked cells whose equal values force different shapes.

[Stage](../../../src/puzzles/fillomino.tsx) · [Intent](../../../docs/gameplay/games/fillomino.md) · [Scoring](../../../docs/scoring-standard.md)
