# Tilt

[#53 of 119](README.md) · Strategy · `tilt`

Control the acceleration of every marble with one table angle.

**Three pillars**  Inertia · braking · order

**Normal · 200**  Mazes 170 · Par times 30.

**Estimated edge of 5–10 / 200**  One maze’s par earns a share of 30. Bot medians were 180 and 190. Beating the same par earlier buys nothing, but crossing its threshold by one tick changes the result.

**In play**  The dial sets lean magnitude and release levels the board. A fixed view preserves the geometry. Eyes must leave the marble to check neutral, especially when a second ball pulls toward a different hazard.

**Keep out**  A twitch maze with arbitrary holes.

**Changes in order**

1. Echo lean direction and magnitude by the board edge.
2. Replace cliff-like par credit with a short per-maze time slope.

[Stage](../../../src/puzzles/tilt.tsx) · [Intent](../../../docs/gameplay/games/tilt.md) · [Rules](../../../docs/arcade-standard/tilt.md) · [Simulation](../../../src/lib/arcade/tilt.ts)
