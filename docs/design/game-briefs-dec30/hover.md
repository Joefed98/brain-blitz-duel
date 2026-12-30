# Hover

[#1 of 119](README.md) · Retro · `hover`

Fly a line that lets you hit the next gate at speed.

**Three pillars**  Pitch control · vertical momentum · route risk

## Built · revision 17

Hold to climb and release to dive. Match the arrow between the gold marks, then clear the rear lip. Enter an up gate low, turn the nose down after the crest and use that drop to take a low gate at speed. A narrow fork saves 0.8 s against the wide lane. No HUD gesture interrupts the line.

**Normal · 200**  Finish 150 · Speed 50. The fastest finish is 50.0 s on every dealt course. A clean wide line takes 53.2 s for 196. Each 0.8 s split earns a point, right up to the fastest line. [Evidence](../../audit-dec30/perfect/hover.md) · [New race](../../../src/lib/arcade/hoverPitch.ts)

## Original review · revision 16

**Normal · 200**  Distance 150 · Speed 50. Full time bonus by 58 s.

**Estimated edge of 0–1 / 200**  Three wide-route replays each took 51.4 s boosted versus 56.8 s without. Both earned 200. The faster pilot places first but adds nothing to the margin. After 58 s a second buys 1.56.

**In play**  Tap once per kick. Match the arrow at gate midpoint for one speed step or lose two. Four hits charge a two-second boost (+33% at top cruise). Swiping the bottom bar pulls eyes off the gap. At eight steps narrow forks lose their payoff.

**Keep out**  A rhythm test on the HUD or a shield shopping trip.

**Changes in order**

1. Let a second thumb boost anywhere. Show the split at the next gate.
2. Reward a proven fast time and let the narrow exit exceed cruise speed.

**Rebuild options, preferred first**

- **Keep the gates.** Tap to set pitch, release to dive. Experts enter a downhill gate high and convert the dive into a low exit under the next arch. 150 finish + 50 elapsed, with a steep final five seconds.
- **Thermal sprint.** Hold to climb in lift, glide to cool. Experts leave lift early to skip a whole climb and carry heat into the last straight. 150 finish + 50 time against a proved thermal route.

[Stage](../../../src/puzzles/hover.tsx) · [Intent](../../../docs/gameplay/games/hover.md) · [Rules](../../../docs/arcade-standard/hover.md) · [Race](../../../src/lib/arcade/hoverRace.ts)
