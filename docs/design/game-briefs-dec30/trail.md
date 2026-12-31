# Trail

[#65 of 119](README.md) · Logic · `trail`

Thread a numbered path through every square without exhausting region crossings.

**Three pillars**  Parity · path planning · budgeting

**Normal · 200**  Finish 150 · Speed 30 · Clean path 20. Full time bonus by 40 s.

**Estimated edge of 3–8 / 200**  A reversal costs four whether it undoes a square or a long section. Saving a crossing prevents a costly redraw in time. That favours one sweeping reset over two small repairs.

**In play**  Tap neighbours or drag, including diagonals. Each boundary spends from both regions. A fast diagonal near a corner can commit the wrong neighbour and consume two allowances at once.

**Keep out**  A freehand drawing exam.

**Changes in order**

1. Show both affected counters beside the endpoint.
2. Allow backing over the last square within the same uncommitted stroke.

[Stage](../../../src/puzzles/trail.tsx) · [Intent](../../../docs/gameplay/games/trail.md) · [Scoring](../../../docs/scoring-standard.md)
