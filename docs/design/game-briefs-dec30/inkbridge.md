# Rainbow Bridge

[#14 of 119](README.md) · Strategy · `inkbridge`

Draw the least ink that turns a falling coin into a controlled bank.

**Three pillars**  Elasticity · anchoring · economy

**Normal · 200**  Coins potted 120 · Ink efficiency 48 · Completion speed 32.

**Estimated edge of 2–8 / 200**  Ink pays eight per pot at target, four at 1.5×. Both bot medians were 140. Missing a pot risks 20 and the finish-only 32. A drawing error can overwhelm thrift.

**In play**  Draw then drop. Long spans spring and an anchor stiffens the crossing. The fixed side view works for planning. With a 64 px Normal pot, movement on five and drawing in flight on six, an obscured endpoint changes the bounce drastically.

**Keep out**  A freehand art contest.

**Changes in order**

1. Offset the nib and confirm anchor engagement before drop.
2. Show the previous impact normal and rebound so retries teach elasticity.

[Stage](../../../src/puzzles/inkBridge.tsx) · [Intent](../../../docs/gameplay/games/inkbridge.md) · [Rules](../../../docs/arcade-standard/inkbridge.md) · [Simulation](../../../src/lib/arcade/inkBridge.ts)
