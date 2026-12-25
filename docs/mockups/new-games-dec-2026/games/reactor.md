# The Reactor (Joulz, `reactor`)

## Round 4: more machines (19 Dec 2026)

**Joe's note (19 Dec):** three gauges and their pads feel too few; it needs more machines to control. This round adds them, scaling with the level, and keeps everything signed in round 3. Mockups only: no game code, no stamp.

**Sheets (round 3 beside round 4, both sizes, all ten states):** [option A, the pick](../../../../screenshots/new-games-dec-2026/reactor-sheet.png) · [option B](../../../../screenshots/new-games-dec-2026/reactor-sheet-option-b.png) · [option C](../../../../screenshots/new-games-dec-2026/reactor-sheet-option-c.png). **Clip of the pick:** [reactor.gif](../../../../screenshots/new-games-dec-2026/clips/reactor.gif) · [reactor.mp4](../../../../screenshots/new-games-dec-2026/clips/reactor.mp4) (Hard: the grid calls for more, Steam spins the turbine up and brings pressure down with it, Coolant catches heat but drains the reserve to its low line, Refill tops it up and pulls power out of ×2). Round 3's pictures, sheet and clip are kept under `screenshots/new-games-dec-2026/round-3/reactor/`, [round-3/reactor-sheet.png](../../../../screenshots/new-games-dec-2026/round-3/reactor-sheet.png) and [clips/round-3/reactor.gif](../../../../screenshots/new-games-dec-2026/clips/round-3/reactor.gif). The page takes `?o=a|b|c` for the option (a when left out).

**Kept, exactly as signed:** the look (glass tubes, the bezel core, brushed steel, backlit keys), heat, power and pressure with Rods, Coolant and Vent, the emergency sequences on the alarm strip, Overdrive ×2, the gold win, the red meltdown and the reveal's traces. **Easy is pixel-identical to round 3 at both sizes** (checked by diffing the pictures).

### The systems, level by level

| Level | Systems | New this level | Its key |
| --- | --- | --- | --- |
| Easy | 3 | heat, power, pressure (signed) | Rods, Coolant, Vent |
| Normal | 4 | **Turbine**: its speed must follow the grid's demand, which moves | Steam |
| Hard | 5 | **Coolant reserve**: Coolant now draws from a tank that drains | Refill |
| Expert | 6 | **Backup generator**: it trips twice a run and needs a timed restart | Start |

**Each new machine leans on the others (the trade-offs):**
- **Turbine and Steam.** Holding Steam sends steam from the loop into the turbine: the turbine speeds up and **pressure falls**. So Steam is a second way to bring pressure down, a useful one, where Vent throws the steam away. The catch: when the grid's demand is low, steam would overspin the turbine, so you must Vent (and waste it) instead; and Steam needs pressure: below the pressure band it spins the turbine at half rate, so when demand climbs you may let pressure build first. The demand (the gold notch on the dial's rim) moves at dealt moments; a gold chevron beside it shows which way it is heading.
- **Reserve and Refill.** From Hard, Coolant draws from the reserve tank: a full tank is about 10 s of Coolant. Below the red dashed line it is low; empty, Coolant does nothing (the key greys and reads **Empty**). Holding Refill fills it (empty to full in about 4 s) but **costs power** as fast as Vent does, so refilling knocks you out of the ×2 stripe or out of the power band. Refill in calm moments, not during an alarm.
- **Backup and Start.** On Expert the backup trips twice, at dealt moments. While it is down, **Coolant and Refill pump at half speed** (a pink **½** on both keys) and the strip says so. Hold Start: a sweep runs round the backup's dial; let go while it is in the green arc (about 0.2 s of a 1.6 s sweep) and it restarts. Let go outside it and the sweep starts again. It takes a thumb off Rods, Coolant or the alarm while heat climbs with half a pump, which is the decision.
- Ideas weighed and dropped: a **radiation leak to seal** (sealing is a tap sequence, which the alarms already are; no new trade-off) and a **moving power target** (folded into the turbine's demand, so the signed power band and its ×2 stripe stay still and readable).

**Readable at a glance.** Every system wears the same badge: a green tick in band, a red cross out (shape as well as colour), and its rim turns red when it is out. Each machine has its own shape (round dial, small tank, round housing with a flywheel), its own colour (violet turbine, aqua reserve, pink backup) and its own glyph, and the same colour and glyph are on its key and in the effect arrows on every other key (Coolant shows "▼ reserve" from Hard). A pipe lights in a machine's colour while you feed it (violet steam to the turbine, aqua coolant from the reserve).

### Layout: three options, one pick

| | A. Machines on the conduits (**pick**) | B. One tube and one key per system | C. Machines inside their keys |
| --- | --- | --- | --- |
| World | The core's two conduits end at the new machines: the turbine on the left, the reserve and the backup on the right. The three signed tubes stay. | All systems as tubes in one row (turbine band follows a gold demand line; reserve's band is above the low line; the backup's tube is its speed). | As signed: core, three tubes. |
| Keys | The signed three stay the bottom rank (where thumbs rest); the new keys sit in a top rank, each in a fixed column that never moves between levels: Steam left, Refill middle, Start right. | One rank, one key under each tube. | Bottom rank as signed; a top rank of instrument keys, each with its machine drawn inside it. |
| Smallest key, 375×667 | 106×52 (top rank); the signed three 106×74 | **46×84** on Expert (the floor is 44) | 106×66 (top), 106×74 |
| Tubes (glass height), 375×667 Expert | 113 px (round 3: 165) | 165 px but about 26 px wide; tags lose their numbers | 105 px |
| Field, 375×667, Normal to Expert | 445 px tall (round 3: 499) | 499 px | 431 px |
| Weakness | Tubes are shorter on the small phone from Normal up; the top rank adds a reach. | Six thin look-alike tubes: the new machines look like more of the same, names run together at 10 px, keys at the floor. | The thumb holding a key covers the very dial it needs to watch (hold Steam, lose sight of the turbine needle); the world doesn't grow, the controls do. |

**Pick: A.** It adds machines you can *see* as machines, each a different shape, right where the plant connects (the conduits already ran out of the core to nowhere), so "more to control" reads at a glance rather than as more of the same tube. It keeps the signed three tubes and keys untouched and where thumbs already rest, keeps every key at least 52 px tall and 106 px wide at 375×667, and keeps every instrument out from under a thumb. The cost is height: from Normal up the band grows by a rank (154 px at 375×667, was 100), so the tubes lose about 50 px on the small phone (still 113 px of glass, with the needle tags); at 390×844 they stay tall (231 px). B is the most regular but the least readable; C keeps the world but breaks the "nothing you must read sits under a thumb" rule from round 3.

**Controls.** Still one or two thumbs. Easy plays one-handed as before. From Normal one thumb lives on the keys (a signed key or the top rank, which is about 60 px up), the other taps the alarm's steps; on Expert the Start restart is a hold-and-release on the top rank, so it is one more reason to move a thumb, not a third hand. The start picture shows the ghost thumbs on Rods and Vent with Steam within reach above.

### Scoring change (a proposal, still exactly 200)

Round 3 proposed `reactorRev` 1 (it was never built): Output 120, Stability 40 (all three gauges in band together), Emergencies 25, No meltdown 15. Round 4 proposes, for the same first stamp:

| Part | Round 3 | Round 4 | How (round 4) |
| --- | --- | --- | --- |
| Output (core) | 120 | **100** | a straight line over the time power sat in its band, ×2 in the overdrive stripe; full at par |
| Systems | 40 (Stability) | **60** | an equal share for each system on the level: Easy 20 × 3, Normal 15 × 4, Hard 12 × 5, Expert 10 × 6; each share a straight line over that system's time in band, full at par |
| Emergencies | 25 | 25 | the share of alarm sequences cleared on the first try, inside their time |
| No meltdown | 15 | 15 | heat never reached the red line |
| **Total** | **200** | **200** | |

Why: "all systems in band together" gets close to impossible with six systems and would punish one slow restart for the whole run; a share per system makes a new machine worth exactly as much as a signed gauge, and 60 divides evenly by 3, 4, 5 and 6, so every level sums to exactly 200 in integers. Output loses 20 so the machines are worth playing, but stays the core. "In band" for the machines: the turbine within the window round the demand; the reserve above its low line; the backup running. Par per system per deal comes from the oracle, and every dealt deal must reach 200 through the server replay.

### Levels

| Level | Systems | Bands | Drift | Alarms | Steps | Turbine window | Demand moves | Reserve | Backup trips |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Easy | 3 | wide | 1 chevron | 3 | 3 | – | – | – | – |
| Normal | 4 | medium | 1 | 5 | 4 | wide (22 points) | 3 slow steps | – | – |
| Hard | 5 | narrow | 2 | 7 | 5 | 18 points | 4 steps | drains ~10 s of Coolant | – |
| Expert | 6 | narrowest | 3 | 9 | 6, hidden after the first | 14 points | 5 steps | as Hard | 2 |

### What differs from the signed round-3 mockup (375×667 and 390×844, every state)

- Easy: nothing (pixel-identical).
- Normal to Expert: the core row is a little taller (22% of the field, was 20%) and the core about 10% smaller, to fit the machines on its conduits; the conduits end at the machines instead of the field's edge.
- Normal to Expert: a second rank of keys above the signed three; the signed keys are 74 px tall at 375×667 (were 84) and 92 at 390×844 (were 106); the field is 54 px shorter at 375×667 and 58 px at 390×844, so the tubes are shorter.
- Coolant shows a third effect (▼ reserve) from Hard; keys can carry a small chip (½ or Empty).
- The strip, when no alarm is up, can name the machine that needs you (Play 2: "Backup down: pumps at half speed"). New, and pink-edged when it is a warning.
- The state pictures moved level: Play 1 and Loss are drawn on Hard, Play 2 and Win on Expert, the reveal on Hard (five lanes: the turbine lane follows the moving demand, dashed gold; the reserve lane marks its low line and each refill). Start and the clip are Normal and Hard.
- The win plaque says "All six systems stable"; the loss plaque "Reserve ran dry, heat hit the top at 0:31".

### Honest note

- **Is it more fun to control? Probably, from Hard.** The turbine is the best addition: Steam vs Vent is a real choice every few seconds. The reserve adds planning (refill in the calm). The backup is the weakest on its own, a timing tap, but it is what makes Expert hectic in a fair way.
- **Expert may be too much.** Six keys, six systems and six-step hidden alarms. The one question: can a tester keep six systems in band and still clear alarms on a phone? **Stop if** testers can't name which system is out within a second, or Expert's median falls below Hard's (then Expert drops the backup, or keeps it and drops hidden steps).
- On the small phone the tubes lose about a third of their height from Normal up. They still read (needle tags, ticks, bands), but they're the price of A.
- Nothing here is built: no sim, no stamp, no oracle. The numbers (10 s of Coolant, 4 s refill, a 0.2 s restart window) are starting points for tuning.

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
