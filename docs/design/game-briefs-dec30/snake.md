# Meteor

[#7 of 119](README.md) · Retro · `snake`

Turn a dangerous tail into a shrinking loop around stars.

**Three pillars**  Wrapping · enclosure · escape planning

**Normal · 200**  Stars 140 · Gold stars 40 · Enclosed stars 20.

**Estimated edge of 0–6 / 200**  Both bot medians were 200. A loop adds one per star, a gold pays five. Six deliberate enclosures barely beat one easy gold. The signature move matters mostly for shortening.

**In play**  Swipe to turn and wrap the edges. The last 30 bright squares can be crossed while dark tail kills. The close view makes an imminent turn clear, less so a loop continuing off the opposite edge.

**Keep out**  A plain survival snake with bonus glitter.

**Changes in order**

1. Give compact multi-star enclosures more of the existing budget.
2. Make the wrap continuation visible at both edges before the turn.

[Stage](../../../src/puzzles/snake.tsx) · [Intent](../../../docs/gameplay/games/snake.md) · [Rules](../../../docs/arcade-standard/snake.md) · [Simulation](../../../src/lib/arcade/snake.ts)

## 30 December · display only

Keep the loop line, wrap rules and single point for each enclosed star. The four saved endings now hold their signed pictures, and the strip below the field skips rows that cannot reach it. Earlier suggestions for extra rewards and edge hints await a card. [Measurements and pictures](../../audit-dec30/perfect/snake.md).
