# Charge & Bank

[#13 of 119](README.md) · Joulz · `chargebank`

Read real surges and bank the largest multiplier one beat before impact.

**Three pillars**  Pulse accuracy · discrimination · exposure

**Normal · 200**  Energy secured 200.

**Estimated edge of 2–10 / 200**  A clutch adds 25%. Banking a stake worth 20 points in the window earns five more. Being one tick late loses the whole stake. That dwarfs a small improvement in pulse accuracy.

**In play**  Tap Charge within ±5 ticks for 600, ±10 for 300. Only the first press counts. Inward chevrons mean danger. After light three, the Bank window shrinks from 0.6 to 0.5 s over the run. The lower pads draw eyes away from the warning. A funded Bank wins same-tick conflicts.

**Keep out**  A reflex trap at the buzzer.

**Changes in order**

1. Repeat warning direction and expiry on Bank itself.
2. Acknowledge rejected presses and show the final accepted tick after a wipe.

[Stage](../../../src/puzzles/chargebank.tsx) · [Intent](../../../docs/gameplay/games/chargebank.md) · [Rules](../../../docs/arcade-standard/chargebank.md) · [Simulation](../../../src/lib/arcade/chargebank2.ts)
