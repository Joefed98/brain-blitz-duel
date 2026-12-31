# Box Six

[#107 of 119](README.md) · Logic · `sudoku`

Resolve a six-digit grid by combining cage sums with box constraints.

**Three pillars**  Combinations · elimination · verification

**Normal · 200**  Finish 150 · Speed 30 · Clean grid 20. Full time bonus by 70 s.

**Estimated edge of 3–8 / 200**  Combining a two-cell sum with its box avoids a five-point digit error. The bot jump from 108 to 167 mostly measures finishing. Both perfect grids completed by 70 s pay the same.

**In play**  Cell then number works well and Pencil makes tentative deductions safe. Small cage totals are critical when switching attention from pad to board. A cage highlight helps more than another animation.

**Keep out**  A speed typing exercise.

**Changes in order**

1. Keep the selected cage sum and remaining cells together.
2. Weight generation toward deductions requiring both cage and box.

[Stage](../../../src/puzzles/miniSudoku.tsx) · [Intent](../../../docs/gameplay/games/sudoku.md) · [Scoring](../../../docs/scoring-standard.md)
