# The Reactor

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `reactor` | Arcade · Joulz | `puzzleScoreRev=3` `reactorRev=1` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Joulz**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Move The Reactor from Action into Joulz. Keep the 60-second round, interconnected controls, emergency sequences, meltdown and four scoring components. Prepare the whole reactor for three bursts of Peak Demand. The decision is when to push for extra electricity and when to sacrifice output to regain control.

## Keep

**Agreed** · **Core systems** — Rods raise power, Coolant reduces heat and Vent reduces pressure. On Easy each affects only its own gauge. From Normal, Rods also raise heat, and Coolant and Vent cost power. Heat reaching the top ends the run immediately, even on the last tick. Keep earned points and lose the survival award.

**Agreed** · **Turbine** — Match changing grid demand. Steam increases turbine speed and drains pressure. Below the pressure band the turbine accelerates at half rate. It slows without Steam.

**Trial** · **Reserve** — Coolant draws from the tank. An empty tank prevents cooling. Refill costs power. Current full-to-empty and empty-to-full times are about ten and four seconds respectively.

## Cut

**Agreed** · Remove the all-round gold stripe bonus. No separate boost button or extra points category.

## Change

**Changed, 26 Dec 2026 (reactorRev 3, the gold stripe as a bet; for Joe’s play test)** · This brings an all-round gold stripe back, which the Cut above had taken out: without it the comfortable middle of the range was nearly the best way to play. Power in the gold stripe makes double at any time, and four times as much in Peak Demand with every active system in range. Going over the red line at the top of the range cuts the output for three seconds. From Normal, each Peak Demand pushes one gauge up (heat, power and pressure once each, in an order the seed deals). Normal’s turbine holds steady for the first eight seconds, and the first pull on Steam lights its way to the Pressure gauge. The timing, the alarms and the four parts are as below; Production below is reactorRev 2’s.

**Agreed** · **Timing** — Three separate ten-second periods per round. Announce each five seconds in advance. The last always runs from 50 seconds to the buzzer, with its warning at 45 seconds. **Trial** The first two start at 15 and 32 seconds. Every competitor gets the same schedule and warning time.

**Agreed** · **Production** — Power outside its band produces nothing. In-band power produces at the ordinary rate. Double that rate only during Peak Demand, while power is in the gold stripe at the top of its band and every active system is in its safe range. This replaces the previous all-round gold stripe bonus. No separate boost button or extra points category.

## Add

**Trial** · **Final decision** — Nine points behind at the final warning, a player with rising heat and a low reserve could refill and cool before the surge. Waiting until the surge risks needing to cut power just as double output becomes available. The score gain depends on remaining headroom and the rival’s run.

**Trial** · **Backup generator** — Two scheduled trips on Expert halve cooling and refilling speed while the generator is down. Hold Start and release inside the green window to restore it. A miss requires another attempt. The current sweep lasts 1.6 seconds with a 13-tick window at 60 ticks per second.

**Agreed** · **Alarms** — Coolant loss, grid surge and pressure spike push the affected gauge while active. Tap the steps in order before the deadline. A wrong tap restarts the sequence and forfeits that alarm’s clean award. Finishing still resolves the emergency. A timeout knocks the gauge further out. On Hard and Expert, queue another alarm if one is active. Expert reveals one step at a time.

## Controls

**Agreed** · Hold the machine controls on the phone and tap the emergency tiles in sequence. On desktop hold A, S and D for Rods, Coolant and Vent. Q, W and E operate Steam, Refill and Start when available. Use 1–6 for emergency steps.

## Levels

| Status | Level | Active systems | Alarms | Steps per alarm | Time per alarm | Turbine target changes |
|---|---|---|---:|---:|---:|---:|
| **Agreed** | Easy | Heat, power and pressure | 3 | 3 | 8 s | — |
| **Agreed** | Normal | Add turbine | 5 | 4 | 7 s | 3 |
| **Agreed** | Hard | Add reserve | 7 | 5 | 6.5 s | 4 |
| **Agreed** | Expert | Add backup generator | 9 | 6 | 6.5 s | 5 |

**Agreed** · Keep the progressively narrower safe bands and faster drift as starting settings. The current main gauge widths are 36%, 28%, 20% and 14% of the scale. The gold stripe spans 8% of the scale. Revisit these alongside output targets after playtesting.

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Electricity generated | 100 | Scale linearly with output, including eligible double output. |
| **Agreed** | Systems maintained | 60 | Divide equally across active systems. Each earns its share in proportion to the time it stays in range, up to its target. |
| **Agreed** | Emergencies | 25 | Equal share per alarm cleared correctly first time within the deadline. |
| **Agreed** | Avoiding meltdown | 15 | Finish the full minute without reaching maximum heat. |
| **Agreed** | **Total** | **200** | Meet the output target and every system target, clear all alarms cleanly and survive to the buzzer. |

## At time or failure

**Agreed** · **Recovery** — Check eligibility continuously. If another system slips out of range, in-band power returns to ordinary output. Restore it to resume double output for the time left. Retain the output already generated. An alarm can occur during Peak Demand. The alarm itself does not cancel the bonus if all systems stay in range.

**Agreed** · Maximum heat causes meltdown. The survival award requires reaching the buzzer. Test simultaneous alarms and end-of-clock production.

## Open details

**Trial** · **Calibration** — The existing targets of 80 ordinary seconds of output and 48 seconds in range per system are starting points only. With 60 seconds of in-band power, 20 of them at double rate would produce 80. The theoretical maximum is 90 before allowing for system changes, trips and interruptions. Verify what players can actually achieve at each difficulty. Preserve zero for no input and the existing minimum of one for a played run.

**Agreed** · **Original evidence** — Across 60 deals per level, the average bot’s median was 191, 190, 188.5 and 174 from Easy to Expert. On Normal, good and great bots scored medians of 195 and 200. These bots use the reference controller’s choice of controls. The results flag possible bunching near 200 and do not predict typical human scores.

**Agreed** · **Testing** — Compare human scores before and after the change on the same deals. Check that the warning gives time to prepare, players understand lost double output and phone users can manage alarms while holding controls. Verify final-tick events, whether the last surge can still change places and whether targets separate skill levels. Use a fresh gameplay stamp, preserve historical replays and prove a human-feasible 200 for every new deal, including Expert trips.

## Mode fit

**Trial** · **Ranked tiebreak** · Very strong potential, check perfect-score ties  /  **Best fit** · Room finale  /  Identical schedules, independent controls.

**Agreed** · **Fairness** — Parallel reactors with identical drift changes, grid demand, trips, alarm types, steps, timing and Peak Demand schedule. No rival interference. Use server replay. A meltdown only ends that player’s run. As the last 15 points arrive at the buzzer, two perfect runs tie. Track the draw rate before selecting this as a Ranked decider.

**Agreed** · The Reactor also suits Score Attack, Knockout and Weekend Cup. Its approved category move and scoring changes still need implementation and testing.
