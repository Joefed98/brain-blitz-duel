# Minefield

[#78 of 119](README.md) · Logic · `minesweeper`

Open every provably safe cell without mining your own assumptions.

**Three pillars**  Counting · inference · chord discipline

**Normal · 200**  Safe squares 150 · Accuracy 20 · Speed 30. Full time bonus by 37 s.

**Estimated edge of 5–12 / 200**  A well-supported chord clears several taps. One mistaken flag can turn that speed advantage into a mine penalty.

**In play**  The revealed opening skips first-tap luck. Hold to flag or switch mode, then tap a satisfied number to open neighbours. A persistent mode makes the same gesture radically different after marking.

**Keep out**  A forced blind guess.

**Changes in order**

1. Signal current mode directly at the finger.
2. Verify an unbroken deduction path including the last pair of cells.

[Stage](../../../src/puzzles/minesweeper.tsx) · [Intent](../../../docs/gameplay/games/minesweeper.md) · [Rules](../../../docs/arcade-standard/minesweeper.md) · [Scoring](../../../docs/scoring-standard.md)
