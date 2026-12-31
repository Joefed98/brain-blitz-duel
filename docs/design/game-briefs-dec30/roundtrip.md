# Round Trip

[#116 of 119](README.md) · Logic · `roundtrip`

Draw a short closed tour while pricing the return before committing.

**Three pillars**  Route ordering · tolls · revision

**Normal · 200**  Loop closed 150 · Length 25 · Speed 25. Full time bonus by 30 s.

**Estimated edge of 2–7 / 200**  Avoiding a costly final edge preserves part of the 25 distance points. Hunting for it too long spends the other 25 for time.

**In play**  The offset pen keeps towns visible. Return prices the closing leg and Finish leaves room to optimise. Undoing half a tour to exchange two neighbours discourages the best late insight.

**Map**  A price stays with its leg when the next town joins. A short line connects a crowded sign to the leg. Keep town numbers, the ferry and the toll clear.

**Keep out**  A freehand tracing race.

**Changes in order**

1. Let players reverse a segment of a closed tour.
2. Keep the change in toll-inclusive cost visible until the next edit.

[Stage](../../../src/puzzles/roundTrip.tsx) · [Intent](../../../docs/gameplay/games/roundtrip.md) · [Scoring](../../../docs/scoring-standard.md)
