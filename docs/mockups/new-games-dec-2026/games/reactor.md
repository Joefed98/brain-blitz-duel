# The Reactor (Joulz, `reactor`)

## Round 3: premium pass

**Clip:** [reactor.gif](../../../../screenshots/new-games-dec-2026/clips/reactor.gif) · [reactor.mp4](../../../../screenshots/new-games-dec-2026/clips/reactor.mp4). An alarm lands on pressure, Vent brings it down, four taps clear the alarm; meanwhile power drifts into the gold overdrive stripe (Output ×2) until Coolant, needed for the heat, pulls it back out.

**Look.** Control-room materials, still calm (one alarm, three pads, big gauges).
- **Glass gauge tubes.** Each tube is dark glass in a steel housing with machined end caps. The liquid is shaded as a cylinder (dark edges, a lit band), with a curved meniscus and a bright rim on its surface, small bubbles rising, a long highlight down the glass and a faint glass edge. Bands and ticks are etched on the glass.
- **The core with depth.** A machined bezel with ten bolts round a dark well; inside, five fuel rods in steel sleeves glow through a glass dome, with a rim light and a window reflection. Steel conduits with flanges run out to each side, light pulsing along them. The arcs crawl round the rim when calm and jump off it in heat and meltdown.
- **The panel.** Brushed steel plates with a seam and rivets, replacing the faint hex pattern.
- **Lit pads.** Each pad is a backlit glass key in a steel bezel: dark glass with its colour glowing at the edges (gold Rods, cyan Coolant, pale blue Vent) and an LED. Held, it lights fully, sinks 3 px and throws light round itself.
- Kept: the core's colour by mood (cyan, red, white-hot, gold), the alarm strip, the needle tags, both finishes and the reveal.

**Mechanic: overdrive. Verdict: keep.** The top eight points of the power band are a gold "×2" stripe: time with power held there counts double toward Output. The catch is built into the pads: Rods raise power and heat together, and Coolant (for heat) pulls power down, so chasing ×2 means running the core hot. Play 2 shows the cost (power in the stripe, heat away above its band, nine seconds left), and the clip shows Coolant pulling power out of the stripe. Output (120) would be full at par only with some overdrive time, so it becomes a new `reactorRev`. It adds a greed decision to a game that was otherwise only "keep everything in the middle", without a fourth pad or a second alarm, so it stays calm. The reveal marks the overdrive stints on the power trace and the info line says "×2 for 11 s".

**Controls.** Controlled by: two thumbs; one holds a pad (Rods, Coolant or Vent), the other taps the alarm's steps on the strip just above the pads.
- Pads are about 105 × 84 px (the lit key inside its bezel) at 375×667 (bigger at 390×844); the alarm strip is now 100 px tall, so step tiles are at least 49 × 49 px even at Expert's six steps (they were 43 px tall).
- Nothing you must read sits under a thumb: the gauges and core are above the strip, and the pads say what they move on the key itself. The start state shows two ghost thumbs, the left on Rods, the right over Vent and free to reach up to the steps.
- One-handed works at Easy (alarms are short and the drift slow); from Normal it is a two-thumb game.

**Does it look premium now?** Yes, for the world and the pads: lit glass, metal and depth read clearly next to round 2. What would finish it: a real 3D core (a Blender model, like the 3D games) and a little more care on the alarm strip, which is still a flat panel next to the new materials.

**Round 2: what changed** (kept short). Three pads at every level (Pump gone); one alarm at a time (Hard queues the next as a card edge); bigger gauges with one name and a glyph each, a tick or cross on the needle tag; the pads in a control band under the world; in-world win (gold calm core) and loss (white-hot cracked core, red board); the #745 B reveal as three gauge traces. Round 2 clip: [reactor.gif](../../../../screenshots/new-games-dec-2026/clips/round-2/reactor.gif).

**Goal:** keep heat, power and pressure in their safe bands, and run each emergency sequence when an alarm sounds.

**How it's played.** Three tall gauges show HEAT, POWER and PRESSURE, each with a green band. They drift on their own. Three hold-pads, the same three at every level, move them:
- **Rods**: power up, heat up.
- **Coolant**: heat down, power down a little.
- **Vent**: pressure down, power down a little.

Power in the band is what the reactor earns. Now and then an **alarm** lights: a sequence of three to six steps (for example Valve B, Pump 2, Scram) to tap in order within the alarm's time. Only one alarm is shown at a time; a wrong tap restarts it. Each alarm is about one gauge (its casing rings red with a “!” on its cap) and the pad that fixes that gauge pulses, so the link from alarm to pad is always visible. The sequence's steps are tapped on the alarm strip itself, in order. Ignore an alarm and a gauge is thrown out of its band. Let heat reach the top and the core melts down. The run is 60 s.

**Why it's skilful.** It is a juggling game: each pad fixes one gauge and nudges another, so you plan two moves ahead. The emergency sequences cut across the juggling, so you decide whether to drop what you are doing. Reading the sequence is fast; doing it cleanly while the gauges drift is the skill.

**How it reaches 200** (arcade standard, `reactorRev` 1):

| Part | Max | How |
| --- | --- | --- |
| Output (core) | 120 | a straight line over the time power sat in its band |
| Stability | 40 | the time all three gauges were in band together |
| Emergencies | 25 | the share of alarm sequences cleared on the first try, inside their time |
| No meltdown | 15 | heat never reached the red line |

**Fairness.** The drift pattern, each alarm's moment and its steps are dealt from the seed once, identical for every player (section 8: identical emergency sequences, for competition). The gauges are integers on the fixed 60-tick sim; the server replays the pad holds and taps. Nothing aims at the player. Every deal is proved to reach 200 by the oracle. Cooperative roles are for later, once live play is dependable, and are not drawn.

**Levels.**

| Level | Bands | Drift | Alarms | Steps | Extras |
| --- | --- | --- | --- | --- | --- |
| Easy | wide | slow (1 chevron) | 3 | 3 | each pad moves one gauge |
| Normal | medium | 1 chevron | 5 | 4 | each pad moves two gauges |
| Hard | narrow | faster (2 chevrons) | 7 | 5 | alarms queue back to back, one shown at a time |
| Expert | narrowest | fastest (3 chevrons) | 9 | 6 | steps hide after the first; still three pads |

**How close to a game we have.** **Circuit Duel** and **Charge & Bank** (the Joulz games) are the neighbours in look. Charge & Bank is one meter and one decision. The Reactor is three linked meters plus a sequence game on top, so the thinking is different. **Tempo** (Retro) is also tap sequences, but with music and no gauges. Keep.

**Assumption.** I put it in the Joulz group (black and gold, electricity). Section 8 doesn't say. It could be Action.

**The one question.** Does juggling three gauges stay readable with two thumbs on a phone? **Stop if** testers can't tell which gauge an alarm is about within a second, or the best bot's line is a fixed pad rhythm that ignores the gauges.

**Found while drawing.** With one alarm at a time and three pads, every level keeps the alarm's title and seconds, and each pad is about 110 px wide at 375×667. Expert's six step tiles are the tightest thing left (about 50 × 49 px each since round 3, names at 10 px), so Expert is the level to test first for readability.
