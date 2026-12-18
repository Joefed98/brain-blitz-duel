# The Reactor (Joulz, `reactor`)

**Round 2: what changed** (Joe's asks, Dec 2026)

- **Three pads at every level.** Rods, Coolant and Vent at Easy to Expert; Pump is gone. The levels get harder by other means: narrower bands, faster drift (shown as one, two or three chevrons by each gauge's surface), more and longer alarms (3 of 3 steps up to 9 of 6), back-to-back alarms at Hard, and steps that hide after the first at Expert.
- **One alarm sequence at a time.** Hard no longer stacks two strips: the next alarm waits as one card edge behind the current one, with no text.
- **Bigger gauges, fewer labels.** The gauges take the middle of the world (about 200 px tall at 375×667, 320 px at 390×844). Gone: the "In band / Too hot" pills, the "MELT" word, the time pill and the words on the pads. Each gauge has one name under it and a glyph on its cap (flame, bolt, dial); its needle tag shows the value with a tick or a cross (shape, not just colour). The pads show what they move with arrows and the same glyphs.
- **Pads in the control band.** The world sits centred between the header and the pads, so the thumbs never cover a gauge.
- **Round-1 soft spot fixed.** The core's sparks now stay inside its tick ring, and the gauge names sit under the tubes, so nothing crosses POWER (or any label) in Play 2 or Loss.
- **In-world finishes.** Win: the core calms to gold, every gauge ticked, the last alarm cleared green. Loss: white-hot cracked core, heat full to the top, the alarm "Missed", the board reddened.
- **New reveal (#745 B).** The whole run as three gauge traces over 60 s, the green band behind each, time out of band in red, the two excursions named, and a tick for each of the five alarms.
- **Clip:** [reactor.gif](../../../../screenshots/new-games-dec-2026/clips/reactor.gif) · [reactor.mp4](../../../../screenshots/new-games-dec-2026/clips/reactor.mp4). An alarm lands on pressure, one thumb holds Vent while pressure falls into band, the other taps the four steps, the alarm clears, then Coolant catches heat as it drifts out.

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

**Found while drawing.** With one alarm at a time and three pads, every level keeps the alarm's title and seconds, and each pad is about 110 px wide at 375×667. Expert's six step tiles are the tightest thing left (about 46 px each, names at 10 px), so Expert is the level to test first for readability.
