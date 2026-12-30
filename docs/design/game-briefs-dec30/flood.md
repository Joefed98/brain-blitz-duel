# Colour Flood

[#106 of 119](README.md) · Logic · `flood`

Choose which frontier should spend the next colour before the two floods join.

**Three pillars**  Frontier choice · unlocking · efficiency

**Normal · 200**  Finish 150 · Speed 30 · Moves 20. Full time bonus by 30 s.

**Estimated edge of 2–6 / 200**  Alternating corners to free a locked colour saves one or two moves. The audit medians already reach 195 and 200.

**In play**  Two palette rows share the board. Holding the opposite colour out creates a real reason to play a smaller patch. The merge changes the control layout just as a fast sequence is underway.

**Keep out**  A largest-patch tapping game.

**Changes in order**

1. Preserve palette positions across the merge.
2. Reject seeds where greedy expansion stays within one move of par.

[Stage](../../../src/puzzles/colourFlood.tsx) · [Intent](../../../docs/gameplay/games/flood.md) · [Scoring](../../../docs/scoring-standard.md)
