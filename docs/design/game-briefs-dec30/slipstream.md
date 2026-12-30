# Slipstream

[#22 of 119](README.md) · Sports · `slipstream`

Budget sprint energy inside a pack and launch the final pass at the last safe moment.

**Three pillars**  Drafting · lane choice · timing

**Normal · 200**  Race 150 · Finish time 50.

**Estimated edge of 0–6 / 200**  One second gains 6.25 points in the eight seconds behind the fastest scripted rival. Any two who beat that rival get all 50, regardless of lead.

**In play**  Hold to sprint and swipe lanes. Drafting cuts drain to a third, a real acceleration strategy. The banked chase view makes the pack tangible but hides small changes in following gap.

**Keep out**  A contest against a fixed pace cap.

**Changes in order**

1. Show energy saved and gap at the rider.
2. Set the full-time mark from an exceptional verified finish and show splits against it.

[Stage](../../../src/puzzles/slipstream.tsx) · [Intent](../../../docs/gameplay/games/slipstream.md) · [Rules](../../../docs/arcade-standard/slipstream.md) · [Simulation](../../../src/lib/arcade/slipstream.ts)

## [30 December technical review](../../audit-dec30/perfect/slipstream.md)

The 12 Normal time trials put good and great one point apart at the median. A single 100 ms press followed by coasting averaged 169.83 against 170.17 for continuously holding sprint. Keep that scoring question for the card. The technical pass preserves the chase view, holds each finish and refits the track diagram.
