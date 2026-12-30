# Outpost

[#6 of 119](README.md) · Strategy · `outpost`

Build a defence at the crossing and decide when it can take another wave.

**Three pillars**  Coverage · specialisation · controlled overlap

**Normal · 200**  Enemies destroyed 120 · Hearts kept 40 · Early waves defended 40. 120 s.

**Estimated edge of 0–10 / 200**  On 12 Normal trial maps, deliberate special timing averaged 197.8 against 195.4 for firing immediately. Skipping upgrades averaged 170.3. Investing matters far more than timing a cast. A qualifying early clear pays ten.

**In play**  Normal waves come every 10.5 s. Tap a lit tower to cast, hold 300 ms from wave two to specialise. Send early sits beside purchases. The hold is easy to miss. Reference runs call waves 2–5 inside 18 s to secure all four bonuses early.

**Keep out**  A race to open menus or a permanent upgrade grind.

**Changes in order**

1. Keep the clear overhead crossing. Show upgrade paths on selection and separate the cast button.
2. Give a quiet first purchase. Reserve overlap rewards for later waves too.

**Rebuild options, preferred first**

- **Build breaks.** Pick a branch during three fixed planning windows, then aim specials during combat. Experts buy armour piercing just before a heavy lane. 120 destroyed + 40 hearts + 40 optional elite waves.
- **Mobile battery.** Drag one cannon between powered sockets while fixed towers slow enemies. Experts move during reload and intercept both roads. 130 destroyed + 40 hearts + 30 marked convoy saves.

[Stage](../../../src/puzzles/outpost.tsx) · [Intent](../../../docs/gameplay/games/outpost.md) · [Rules](../../../docs/arcade-standard/outpost.md) · [Simulation](../../../src/lib/arcade/outpost.ts)

## 30 December · display only

The held upgrade now shows its shared price without moving the choices. The saved defence holds the actual last crossing. Timed specials gained 2.42 points on average in 12 Normal trials. The proposals above about breaks, waves and separate controls await a card. [Measurements and pictures](../../audit-dec30/perfect/outpost.md).
