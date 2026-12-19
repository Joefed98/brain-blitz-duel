# The Reactor (`reactor`) on the arcade scoring standard (reactorRev 1, 19 Dec 2026)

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
| Emergencies | 25 | an equal share for each alarm cleared first try inside its time |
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
