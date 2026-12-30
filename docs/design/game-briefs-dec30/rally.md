# Rally

[#20 of 119](README.md) · Retro · `rally`

Keep blue in play while using gold to set up a precise finish.

**Three pillars**  Interception · setup · conversion

**Normal · 200**  Finishes 80 · Gold returns 50 · Setups 40 · Blue returns 30.

**Estimated edge of 5–20 / 200**  Narrow adds five over wide. Missing loses up to 20. The stronger bot actually slipped from 130 to 117.5 median. I would test blue-ball safety against gold aggression before trusting this as a duel.

**In play**  Drag the paddle. The impact point gives control, but faster balls and a shrinking bat make the high pink targets hard to watch while covering blue. Preparing the next return is the best part.

**Keep out**  An attrition rally with a second distracting ball.

**Changes in order**

1. Echo armed finish direction near the bat.
2. Test whether players can deliberately choose narrow while saving blue late.

[Stage](../../../src/puzzles/rally.tsx) · [Intent](../../../docs/gameplay/games/rally.md) · [Rules](../../../docs/arcade-standard/rally.md) · [Simulation](../../../src/lib/arcade/rallyAttack.ts)

## 30 December · display only

Revision 17 keeps the signed table. Trails stay inside 24 ticks on slow draws. The answer uses its own result after seeking and when another finish is visible. On 16 Normal deals the fixed tracking profiles scored 135 and 127.5 medians. Those profiles aim at placements and do not plan the two returns. The proposed extra cue awaits a card. [Measurements and pictures](../../audit-dec30/perfect/rally.md).
