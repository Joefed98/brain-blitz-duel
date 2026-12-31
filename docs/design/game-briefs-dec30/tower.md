# Hanoi

[#61 of 119](README.md) · Logic · Practice only · `tower`

Reassemble scattered rings on the gold post with the fewest lifts.

**Three pillars**  Recursion · staging · economy

**Normal · 200**  Finish 150 · Speed 30 · Moves 20. Match par in 24 seconds. The clock still runs for 90 seconds.

**Measured edge · revision 4**  Across 48 Normal seeds the gap rose from 1 to 6.15 points. One player took 640 ms per move at par, the other took 1,050 ms and reversed the first move. These are replay strategies. Human timings are still open.

**In play**  Move a ring with two taps, one drag or an upward swipe to gold. Gold can hold a small stack while you make room for the base. It often has to be emptied again. Dragging a ring back or outside cancels. A refused drop leaves it lifted.

**Keep out**  A recital of the textbook start.

**What changed**  All three plain posts start occupied. The shortest route shown in the answer offers a choice before the biggest ring goes home. Its longest forced run on Normal fell from 23 to 12. Walk the whole route and switch back to your own ending. Keep Hanoi in Practice.

[Measured starts and replay results](../../audit-dec30/perfect/tower.md) · [Stage](../../../src/puzzles/tower.tsx) · [Intent](../../../docs/gameplay/games/tower.md) · [Scoring](../../../docs/scoring-standard.md)
