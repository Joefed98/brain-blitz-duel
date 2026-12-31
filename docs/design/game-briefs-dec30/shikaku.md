# Shikaku

[#90 of 119](README.md) · Logic · `shikaku`

Partition a grid into single-clue rectangles of the indicated areas.

**Three pillars**  Factor pairs · space reservation · accuracy

**Normal · 200**  Finish 150 · Speed 30 · Clean cuts 20. Full time bonus by 45 s.

**Estimated edge of 3–8 / 200**  Seeing that a legal six must be tall to leave its neighbour room avoids losing five for a wrong rectangle.

**In play**  Corner drags and area feedback are direct. A thin rectangle’s end sits precisely under the thumb. Local size confirmation can be mistaken for global correctness.

**Keep out**  A hunt for green outlines.

**Changes in order**

1. Float dimensions beyond the held corner.
2. Favour deals with alternate factorizations ruled out by a distant leftover cell.

[Stage](../../../src/puzzles/shikaku.tsx) · [Intent](../../../docs/gameplay/games/shikaku.md) · [Scoring](../../../docs/scoring-standard.md)
