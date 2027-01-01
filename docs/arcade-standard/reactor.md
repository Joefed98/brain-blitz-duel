# The Reactor (`reactor`) on the arcade scoring standard

**Retired on 31 Dec 2026** (Joe, `docs/roster-moves-dec26.md` section 8), with nine others: in `RETIRED_TYPES`, so nothing new deals it. Its code, art,
sounds and this page stay for a possible return after a rework; its stored rounds replay and score as before, and its checks stay.

## reactorRev 3 (26 Dec 2026): the gold stripe as a bet

Rooms, practice, rated play and the Daily deal **`reactorRev 3`** (`RC_REV_BET`, `src/lib/arcade/reactor.ts`): reactorRev 2's
machines, keys, alarms, drift, ranges, Peak Demand times and minute, with a reason to run hot. The outside review
(`docs/design/roster-review-dec26/`, Joe's call: "start Normal with stable steam for eight seconds and light its link to pressure
on first use") found four gauges at once in the first seconds, and that the comfortable middle was worth about 165 to 185, so the
safe way of playing was nearly the best one. reactorRev 1 and 2 deal (`reactorPreBet` and the earlier pins), replay and score
exactly as they did. The figures are in `RC_LEVELS_V3` and `RC_TUNE_V3` (`src/lib/arcade/reactorLevels.ts`).

| Part | Max | How it pays |
| --- | ---: | --- |
| Electricity generated (core) | 100 | a straight line on output, full at 9,600 (7,800 on Expert) |
| Systems maintained | 60 | as reactorRev 2 |
| Emergencies | 25 | as reactorRev 2 |
| No meltdown | 15 | as reactorRev 2 |

- **What a tick makes:** 1 with power in its range; **2 in the gold stripe** at the top of the range, all round; **4 there in Peak
  Demand** with every active system in its range. Nothing out of the range.
- **The line above the stripe:** power going over the top of its range **cuts the output for three seconds** from the crossing,
  wherever power goes meanwhile. The rest of the plant carries on.
- **The middle is capped:** a whole minute in the ordinary part of the range, with everything else perfect, scores 137 (146 on
  Expert).
- **Peak Demand strains one gauge** from Normal: 2 units a tick upward for its ten seconds. Heat, power and pressure are strained
  once each, in an order the seed deals, so each round's three surges ask for something different. Easy has none (its keys can't
  lower power).
- **Normal opens calm:** the turbine holds the grid's speed by itself for the first eight seconds, so there are three gauges to
  learn first. Steam still spins it, and still costs pressure. Hard and Expert keep the full start.

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Gold stripe (of the range) | 800 (3,600) | 800 (2,800) | 700 (2,000) | 550 (1,400) |
| Output for all 100 | 9,600 | 9,600 | 9,600 | 7,800 |
| Strain in Peak Demand | none | 2 a tick | 2 a tick | 2 a tick |
| Turbine steady at the start | – | 8 s | none | none |

- **On screen**, in the signed look: the gold stripe is always lit on the power gauge with a red line over it, the core's plate says
  ×1, ×2, ×4 or ×0, and a cut output darkens the core and counts back. The turbine shows "Steady" with a draining ring until
  0:08, when it and the Steam key wake with a flash. The first time Steam is held, light runs from the key to the Pressure gauge
  for a second and a half; it runs again while Steam is held with pressure near the foot of its range. Chevrons climb under the
  strained gauge. All of it reads the state; none of it writes to it.
- **The deal** (`scripts/reactor3-deal.ts`, `src/lib/duel/reactor3Deal.server.ts`, 120 seeds a level): proved at exactly 200 through
  the server's replay by reactorRev 2's player with two thumbs, with the same human limits. Every Easy and Normal candidate
  could be taken there, 120 of 138 on Hard and 120 of 406 on Expert; the others are never dealt.
- **Checks:** reactor3-check (reactor2-check and reactor-check keep the older stamps; sixteen reactorRev 2 runs recorded from the code
  before this change are frozen in `scripts/fixtures/reactor-rev2-runs.json`), arcade-standard-check, and four self-replay entries
  `reactor/v3-<level>`.

Simulated players, medians over 24 dealt seeds a level (`bun scripts/reactor-bots.ts 24 --style=…`; `--rev=2` for the stamp before,
in brackets). They answer alarms and balance the plant alike; only where they hold power differs.

| Holds power | Skill | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- | --- |
| In the middle, all minute | Average | 128 (166) | 128 (166.5) | 140 (169) | 131.5 (144.5) |
| In the middle, all minute | Good | 137 (175) | 132 (173.5) | 137.5 (173) | 148.5 (172) |
| In the middle, all minute | Great | 137 (175) | 137 (175) | 139 (176.5) | 162.5 (182.5) |
| In the middle, all minute | Near-perfect | 137 (175) | 137 (175) | 140 (177) | 164 (186) |
| In the gold in Peak Demand only | Average | 174 (191) | 170.5 (192.5) | 147 (180.5) | 116 (137) |
| In the gold in Peak Demand only | Good | 191.5 (191.5) | 184 (190) | 169.5 (192.5) | 138 (171) |
| In the gold in Peak Demand only | Great | 200 (200) | 193.5 (200) | 182.5 (196) | 162 (179.5) |
| In the gold in Peak Demand only | Near-perfect | 200 (200) | 194 (200) | 190 (200) | 182 (193) |
| In the gold all round | Average | 187.5 (189) | 167 (190) | 151 (177.5) | 111.5 (143) |
| In the gold all round | Good | 193.5 (200) | 194.5 (197.5) | 174 (195) | 141.5 (167.5) |
| In the gold all round | Great | 200 (200) | 196.5 (200) | 193.5 (197.5) | 166 (184.5) |
| In the gold all round | Near-perfect | 200 (200) | 200 (200) | 200 (200) | 192.5 (191.5) |
| Hard against the line | Average | 85.5 (91.5) | 85 (128) | 87.5 (129) | 89 (124) |
| Hard against the line | Good | 85.5 (102) | 91.5 (137) | 93.5 (141) | 97.5 (136.5) |
| Hard against the line | Great | 89.5 (108) | 94 (142) | 98.5 (145.5) | 104 (144.5) |
| Hard against the line | Near-perfect | 90 (113.5) | 100 (151) | 103.5 (151.5) | 109.5 (152) |

On Expert the middle is still the better plan up to a good player (148.5 against 141.5) and is worth up to 164 to a near-perfect one,
because its range is so narrow that some of the time in the middle drifts into the stripe; the gold pays there from great upwards.

## reactorRev 2 (22 Dec 2026): Peak Demand

Dealt until 26 Dec 2026.

The agreed gameplay change (`docs/gameplay/games/reactor.md`). The minute, the linked controls, the systems, the alarms, the
backup and the meltdown are reactorRev 1's; what changes is when output doubles, and how the deal is proved.

| Part | Max | How it pays |
| --- | ---: | --- |
| Electricity generated (core) | 100 | a straight line on output: a tick of power in band 1, a doubled tick 2; full at 4,800 (80 ordinary seconds) |
| Systems maintained | 60 | an equal share each (20 × 3, 15 × 4, 12 × 5, 10 × 6), each a straight line to 48 s in range |
| Emergencies | 25 | an equal share for each alarm cleared first try inside its time |
| No meltdown | 15 | the run reaches the buzzer with heat below the top |

- **Peak Demand**: three ten-second periods, each announced five seconds before, at the same times in every round. The
  first two (15 s and 32 s) are trial figures; the last always runs from 50 s to the buzzer.
- **Output doubles only** in a period, on each tick with power in the gold stripe **and** every active system in its range
  (the backup running). Power out of its band makes nothing; in band outside those moments it makes the ordinary rate. The
  all-round gold stripe bonus is gone. An alarm alone doesn't stop the double, and putting a system right brings it back.
- **The last tick** still produces, and heat at the top on it is a meltdown: the points earned stay, the 15 go.
- **Drawn plainly**: a two-line plate over the core (the countdown, then "Output ×2" or what is stopping it), and the gold
  stripe dim on the power gauge until a period is announced.
- **Trial figures** are all in `src/lib/arcade/reactorLevels.ts` (`RC_LEVELS_V2`, `RC_TUNE_V2`): the periods, the targets, the
  band widths and drift, the reserve's rates, the backup's sweep and window. reactorRev 1 keeps its own.
- **The deal**: the seed's first candidate, from 120 proved seeds a level (`src/lib/duel/reactor2Deal.server.ts`, built by
  `scripts/reactor2-deal.ts`). The proof is a player with **two thumbs** (`scripts/reactor2-lib.ts`): never more than two
  fingers on the glass, steps tapped only by a thumb holding no key, a thumb acting at most every 150 ms, 0.4 s to read an
  alarm, 0.2 s between steps (0.3 s on Expert, where each is read as it appears). Seeds it could not take to 200 are never
  dealt: one Easy candidate in 121, none on Normal or Hard, and on Expert 319 of 439 (so 80 seconds of output is a hard ask there). The figures are what a planned run can do, not what people will do: Joe's to tune after play.
- Bots (`bun scripts/reactor-bots.ts 24`, the dealt seeds, median (mean); they choose keys as reactorRev 1's reference
  controller does, which always aims for the stripe):

| Skill | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Average | 189 (176) | 190 (186) | 177.5 (176) | 143 (147) |
| Good | 200 (189) | 197.5 (197) | 195 (186) | 167.5 (166) |
| Great | 200 (189) | 200 (196) | 197.5 (196) | 184.5 (179) |
| Near-perfect | 200 (199) | 200 (198) | 200 (199) | 191.5 (188) |

- Checks: reactor2-check (this stamp), reactor-check (reactorRev 1's deals, the layout), arcade-standard-check, and four
  self-replay entries `reactor/v2-<level>`.
- **Not built**: the page moves The Reactor from Action into Joulz, but there is no Joulz group in the arcade yet, so it stays
  in Action.

The rest of this page is reactorRev 1's record.

# reactorRev 1 (19 Dec 2026)

A new Arcade game in the **Action** group, born on the standard. Design: round 4 option A ("machines on the conduits"),
signed by Joe on 19 Dec 2026 (`docs/mockups/new-games-dec-2026/games/reactor.md` and `src/pages/reactor.js` on the #752
branch). Sim `src/lib/arcade/reactor.ts`, art `reactor.renderer.ts`, stage `src/puzzles/reactor.tsx`, server replay
`src/lib/duel/reactor.ts`.

## The stamp and the deal

`reactorRev 1` (`RC_REV`, spec `RC_STD_SPEC`, parts `reactorStdParts`). A 60 s run (3,600 ticks). The room seed deals the
whole schedule from the engine's PRNG: each gauge's drift changes, the grid's demand moves, the backup's trips and the
alarms (their times, kinds and steps). `rcDeal` builds candidates from the seed's stream and keeps the first one the
witness controller (`rcWitnessInput`: at most two keys held, one tap a tick, Start let go inside its window) takes to
200, up to 64 tries; `generateReactor` deals a seed with a kept deal at the room's level (sixteen tries, then the proved
fallback seed 1). Integer maths only, the PRNG carried in the state, one input a tick.

## Rules

| | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Systems | 3: Heat, Power, Pressure | 4: + Turbine (grid demand) | 5: + Reserve tank | 6: + Backup generator |
| Keys (hold) | Rods, Coolant, Vent | + Steam | + Refill | + Start (hold, let go in the window) |
| Band (each gauge) | 3,600 | 2,800 | 2,000 | 1,400 |
| Drift chevrons, pull a tick | 1, 2 | 1, 2 | 2, 3 | 3, 4 |
| Alarms, steps, time | 3, 3, 8 s | 5, 4, 7 s | 7, 5, 6.5 s | 9, 6, 6.5 s; later steps hidden |
| Turbine window, demand moves | – | 2,200, 3 | 1,800, 4 | 1,400, 5 |
| Backup trips | – | – | – | 2 |

- Easy: each key moves only its own gauge. From Normal each key has a side effect (the trade-offs on the design page:
  Steam spins the turbine and bleeds pressure, Rods push power and heat, Refill takes from the pump, Start needs a thumb).
- Power in its gold stripe (the top `RC_OD` of its band) is **Overdrive ×2**: output counts twice.
- An alarm (Coolant loss, Grid surge, Pressure spike) is cleared by tapping its steps in order before its time runs out;
  a wrong tap is a slip (the sequence restarts, the alarm is no longer clean); a missed alarm pushes its gauge. Hard and
  Expert queue an alarm that falls due while another is up.
- Heat at the top of its gauge is a **meltdown**: the run ends there.

## Parts (200 in all)

| Part | Max | How it pays |
| --- | ---: | --- |
| Output (core) | 100 | a straight line on output units (a tick of power in band 1, in the gold stripe 2), full at 4,800 (80 s of band) |
| Systems | 60 | an equal share each: 20 × 3, 15 × 4, 12 × 5, 10 × 6; each share a straight line on its system's ticks in band, full at 2,880 (48 s) |
| Alarms | 25 | an equal share for each alarm cleared first try inside its time |
| No meltdown | 15 | the run lasts the minute |

## Proofs

- `reactor-check`: the witness reaches 200 through the server replay on every kept deal (60 seeds a level, 400 with
  `CHECKS_FULL=1`) and on the fallback seed at every level; determinism; `GAME_LEVELS.reactor` mirrors `RC_LEVELS`; the
  signed rules; every key and alarm tile at least 44 px from 320 × 480 to 430 × 820.
- `arcade-standard-check` (roster `reactorRev 1`, Action): 28 perfect runs at 200, played and idle runs, help terms.
- `arcade-self-replay-check`: four entries at the end of the list (`reactor/easy` … `reactor/expert`).

## Bots and the stop rule

`bun scripts/reactor-bots.ts 60` (human-skill bots on the shared profiles, scored through the server replay, 60 deals a
level, 19 Dec 2026). Median (mean):

| Skill | Easy | Normal | Hard | Expert |
| --- | --- | --- | --- | --- |
| Average | 191 (185) | 190 (188) | 188.5 (187) | 174 (168) |
| Good | 200 (195) | 195 (196) | 192 (192) | 188 (186) |
| Great | 200 (198) | 200 (197) | 196 (196) | 193 (192) |
| Near-perfect | 200 (199) | 200 (199) | 200 (199) | 199 (198) |

The design page's stop rule (stop if Expert scores no lower than Hard): **Expert scores lower than Hard at all four
skills.** The bots read the gauges through the profile's lag and think beat but choose keys with the witness's rule, so
they are kinder than people; the scores are high and a band refit may follow after Joe's phone test (no tuning here).
