# The Reactor

[#48 of 119](README.md) · Joulz · `reactor`

Run the plant near peak output without letting coupled systems escape control.

**Three pillars**  Feedback · anticipation · prioritisation

**Normal · 200**  Electricity generated 100 · Systems maintained 60 · Emergencies 25 · No meltdown 15.

**Estimated edge of 4–10 / 200**  Anticipating a cooling cycle preserves gold production while avoiding a second corrective vent. Once both players memorise a stable sequence the margin shrinks.

**In play**  Hold Rods, Coolant or Vent. Rods heat the core and the others sacrifice power. The three vertical gauges make direction readable but the delayed consequence of a hold is less clear than current fill.

**Keep out**  A fixed three-key piano roll.

**Changes in order**

1. Add small trend markers beside the levels.
2. Vary the seeded load so the optimal correction depends on the current state.

[Stage](../../../src/puzzles/reactor.tsx) · [Intent](../../../docs/gameplay/games/reactor.md) · [Rules](../../../docs/arcade-standard/reactor.md) · [Simulation](../../../src/lib/arcade/reactor.ts)
