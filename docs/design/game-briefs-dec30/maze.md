# Labyrinth

[#110 of 119](README.md) · Attention · `maze`

Route through timed gates by deciding when a shorter wait beats a detour.

**Three pillars**  Route length · phase reading · commitment

**Normal · 200**  Finish 150 · Speed 30 · Steps 20. Full time bonus by 34 s.

**Estimated edge of 1–5 / 200**  Reading a gate can save 1.8 s, often worth little on its own. Avoiding the longer route protects step efficiency too.

**In play**  Drag ahead to move and release to stop. Holding beyond a closed gate queues entry for the 2.2 s open phase. Good buffering, but it can make waiting so safe the detour is irrelevant.

**Keep out**  A wall-tracing dexterity test.

**Changes in order**

1. Generate forks where the best choice flips with arrival phase.
2. Keep the timer ring outside the drag path.

[Stage](../../../src/puzzles/mazeDash.tsx) · [Intent](../../../docs/gameplay/games/maze.md) · [Scoring](../../../docs/scoring-standard.md)
