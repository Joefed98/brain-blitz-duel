# Night Shift

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `nightshift` | Arcade · Action | `puzzleScoreRev=3` `shiftRev=1` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).

> **Changed 2 Jan 2027** (the difficulty pass, `shiftRev` 3): Speed is now full only near the quickest way through the three floors and gone
> at about twice it, so sneaking well and fast beats sneaking well. Hard's floors are a step easier than before and Expert has what were
> Hard's, on its 90 second clock. Gold and escapes 90, Speed 60, Unseen 50, as before. **Trial.** Where it differs from the record below,
> this is what rooms deal. [The page](../../arcade-standard/nightshift.md) has the proofs.

**Arcade · Action**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Keep the name **Night Shift**. Play as a masked Captain Joulz sneaking through a bank at night. Steal a gold bar from each of three vaults and reach the getaway van before time runs out. Each escape gets harder. Retain the stealth controls, patrols, route planning and scoring. Gold replaces the original battery objective.

## Keep

**Agreed** · **Security.** Patrol guards follow fixed routes. Stationary sentries sweep their torches between directions. Long-range rotating security cameras cover larger areas. Keep movements predictable, without random turns or pursuit. Walls and crates block sight. The lit tiles must match the detection area.

## Cut

**Agreed** · **Scope.** Keep the focus on reading patrols, timing movement and using cover. Leave out weapons, invisibility, distractions and other power-ups.

## Change

**Agreed** · On each floor, read the guards’ movements and use walls and crates for cover. Wait beside the gold on its pressure-sensitive pedestal until the right moment. Stepping onto the bar takes it automatically, unlocks the escape route and activates the second security pattern. No additional collection stop or lock-picking controls. Preview the changes before the theft so the player can plan both entry and escape.

## Add

**Agreed** · **Presentation** — Show a masked Captain Joulz carrying a bag that grows as the haul increases. Use oversized vault doors, sweeping torch beams and a waiting getaway van to make the objective clear. This is the visual direction for the later polish pass.

| Status | Feature | Effect on the route |
|---|---|---|
| **Agreed** | Security shutters | Open shortcuts or close routes when the gold is taken. |
| **Agreed** | Rotating security lights | Additional searchlights sweep corridors that were safe before the theft. |
| **Agreed** | Automatic doors | Open and close on predictable cycles. |
| **Agreed** | Conveyor walkways | Carry the player quickly through exposed areas. |

**Agreed** · **Example** — Taking the gold opens a shortcut to the exit. A rotating security light now sweeps that corridor. Time the crossing for a quick escape or follow a longer path behind cover. Show or signal each change before the pickup. Give players enough information to choose when to trigger it.

## Controls

**Agreed** · Tap a visible tile to walk there by the shortest available path around obstacles. Tap yourself to stop or tap another destination to redirect. Show the intended path with a subtle dotted line. On desktop use the mouse or step one tile at a time with the arrow keys or WASD.

## Levels

| Status | Floor | Setting | Objective |
|---|---|---|---|
| **Agreed** | 1 | Bank lobby and offices | Take the first bar and escape the floor. |
| **Agreed** | 2 | Underground security facility | Infiltrate the second vault and get past tighter security with the gold. |
| **Agreed** | 3 | Central treasury | Rob the main vault and reach the getaway van to complete the heist. |
| **Agreed** | Level | Clock | Challenge |
| **Agreed** |---|---|---|
| **Agreed** | Easy | 120 seconds | Simple patrols, generous cover and introductory shutters. |
| **Agreed** | Normal | 105 seconds | All security mechanics and alternative routes. |
| **Agreed** | Hard | 100 seconds | Overlapping patrols and fewer safe waiting positions. |
| **Agreed** | Expert | 90 seconds | Complex timing sequences and coordinated security coverage. |

## Scoring

| Status | Component | Award | Maximum |
|---|---|---|---|
| **Agreed** | Gold collected | 10 per bar, counted once while held or secured | 30 |
| **Agreed** | Successful escapes | 20 per floor escaped with its gold | 60 |
| **Agreed** | Completion speed | Only after clearing all three floors. Full credit at or before the deal’s target time, falling to zero at the buzzer. | 60 |
| **Agreed** | Unseen floor | 15 per floor cleared without detection | 45 |
| **Agreed** | Perfect heist | 5 extra for clearing all three unseen | 5 |

## At time or failure

**Agreed** · **Spotted.** Return to the entrance of the current floor. Return that floor’s gold to its vault, remove any provisional pickup points and reset the triggered security. Lose that floor’s unseen award. Keep the gold and points secured on earlier floors. Guards continue their patrols and the clock keeps running. **Trial** The existing recovery pause is 0.4 seconds. **Agreed** No elimination. End at the getaway van with all three bars or when time expires.

**Agreed** · **Maximum 200.** Repeated pickups after a reset cannot earn extra points. A single spotted floor costs its 15 points and the 5-point perfect heist bonus, leaving at most 180. A timeout preserves earned progress and unseen-floor points.

## Open details

**Trial** · **Validation needed** — The [prototype report](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/docs/arcade-standard/nightshift.md) recorded median scores of 200 for its strongest bots on every difficulty. Human timing and the revised layouts still need testing. Verify an attainable unseen route to 200 on every deal. Check that the player can anticipate off-screen hazards, that a pickup cannot cause unavoidable detection and that the route preview responds to moving doors and conveyors. Test security resets with continuing patrols and settle the order of simultaneous escape, detection and expiry events. The existing simulation checks the exit before sight.

## Mode fit

**Trial** · **Ranked** · Strong candidate  /  **Best fit** · Knockout  /  Parallel heists with independent patrol progress.

**Agreed** · **Fairness** — Parallel play on identical seeded floors, with identical guard routes, initial phases and security rules. The existing prototype starts each floor’s patrol clock when that floor begins. Players choose when to trigger the environmental change. No physical opponent ghosts because they would reveal routes. The events feed can report vault thefts, detections and successful escapes.

**Trial** · Strong Ranked candidate and strong fit for Score Attack. Excellent for Weekend Cup, Knockout and Rooms. Final roster selection remains open.
