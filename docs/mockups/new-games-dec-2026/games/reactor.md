# The Reactor (Joulz, `reactor`)

**Goal:** keep heat, power and pressure in their safe bands, and run each emergency sequence when an alarm sounds.

**How it's played.** Three tall gauges show HEAT, POWER and PRESSURE, each with a green band. They drift on their own. Three hold-pads move them:
- **Rods**: power up, heat up.
- **Coolant**: heat down, power down a little.
- **Vent**: pressure down, power down a little.

Power in the band is what the reactor earns. Now and then an **alarm** lights: a sequence of three to six steps (for example Valve B, Pump 2, Scram) to tap in order within the alarm's time. A wrong tap restarts it. Each alarm is about one gauge (a “!” badge shows which) and the pad that fixes that gauge pulses, so the link from alarm to pad is always visible. The sequence's steps are tapped on the alarm strip itself, in order. Ignore an alarm and a gauge is thrown out of its band. Let heat reach the top and the core melts down. The run is 60 s.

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

| Level | Gauges | Alarms | Steps | Extras |
| --- | --- | --- | --- | --- |
| Easy | 3, wide bands | 3 | 3 | slow drift |
| Normal | 3 | 5 | 4 | each pad moves two gauges |
| Hard | 3, narrow bands | 7 | 5 | two alarms can overlap |
| Expert | 3, narrow | 9 | 6 | the sequence hides after 1 s; a fourth pad (Pump) |

**How close to a game we have.** **Circuit Duel** and **Charge & Bank** (the Joulz games) are the neighbours in look. Charge & Bank is one meter and one decision. The Reactor is three linked meters plus a sequence game on top, so the thinking is different. **Tempo** (Retro) is also tap sequences, but with music and no gauges. Keep.

**Assumption.** I put it in the Joulz group (black and gold, electricity). Section 8 doesn't say. It could be Action.

**The one question.** Does juggling three gauges stay readable with two thumbs on a phone? **Stop if** testers can't tell which gauge an alarm is about within a second, or the best bot's line is a fixed pad rhythm that ignores the gauges.

**Found while drawing.** The two-thumb layout is tight: at Hard (two overlapping alarm strips) the alarm titles and seconds had to be dropped to fit, and Expert's four pads are about 81 px wide. Hard and Expert are the levels to test first for readability.
