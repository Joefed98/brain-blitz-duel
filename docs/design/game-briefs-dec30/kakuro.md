# Kakuro

[#114 of 119](README.md) · Number · `kakuro`

Fit distinct digits into crossing sums with a limited stock of key digits.

**Three pillars**  Partitions · intersections · inventory

**Normal · 200**  Finish 150 · Speed 30 · Accuracy 20. Full time bonus by 60 s.

**Estimated edge of 3–8 / 200**  Seeing that a ringed digit is committed elsewhere saves a five-point illegal entry and a rebuild. Pencil-only solvers mostly split on time.

**In play**  Cell then digit is legible. Pencil trials spare speculative entries and finite supply adds a global decision. Looking back at the supply after each local sum interrupts scanning.

**Keep out**  A keypad speed test.

**Changes in order**

1. Echo remaining stock on the corresponding keys.
2. Prefer a scarce digit that resolves two plausible local partitions.

[Stage](../../../src/puzzles/kakuro.tsx) · [Intent](../../../docs/gameplay/games/kakuro.md) · [Scoring](../../../docs/scoring-standard.md)
