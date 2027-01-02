# Tilt

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `tilt` | Arcade · Strategy | `puzzleScoreRev=3` `speedPar=1` `tiltRev=14` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Arcade · Strategy**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Keep the 3D table from [revision 14](https://github.com/Joefed98/brain-blitz-duel/pull/762). One tilt moves both marbles. Add pressure plates on Hard and Expert so the player must keep one marble in place while guiding the other through a gate. The pressure plates and revised scoring need implementation and testing.

## Keep

**Agreed** · 90 seconds to clear the same sequence of mazes as every other player. Keep the whole maze visible. A maze is complete when every marble is in its matching cup.

**Agreed** · **Marbles** — Guide blue to the blue cup and amber to the amber cup. Both respond to the same table movement and can pass through each other. Either marble can collect a key to unlock its matching colour-coded gate.

**Agreed** · **Hazards** — Ice preserves momentum, so slow down before a tight turn. A black hole returns the fallen marble to its starting point. The clock keeps running. Retain the individual time target for each maze and show time to par.

## Cut

**Agreed** · Remove separate clean-run and overall speed points. A fall already costs time and can lose the maze’s par award. Keep the run clock and individual par times.

**Agreed** · No extra pickups, power-ups, independently rotating inner rings or separate controls for each marble.

## Change

**Agreed** · **Pressure plates** — A shallow dish controls a linked gate. Rest one marble in the dish to open the gate. A gentle tilt keeps it seated while the other marble moves. Too much tilt dislodges it, closing the gate if the other marble has yet to cross. Once the other marble passes completely through, the gate locks open for the rest of that maze. The player can then release the first marble and guide both to their cups.

**Agreed** · **Example** — Park blue on the plate and guide amber across an icy corridor between two pits. Ease off in time to keep blue in place. Once amber clears the gate, tilt more firmly to roll blue out of the dish. The two marbles belong to one player.

## Add

| Status | Layout | Skill |
|---|---|---|
| **Agreed** | Precision | Trace a narrow route through turns and avoid pits. |
| **Agreed** | Coordination | Move both marbles along separate paths with a single shared input. |
| **Agreed** | Cooperation | Use a key or hold a plate with one marble to release the other. |

**Agreed** · Expert combines all three. Keep the plate and linked gate easy to identify so the player can see when the marble is seated and when the gate has locked open.

## Controls

**Agreed** · **Steering** — Use the analogue pad to lean the table in any direction. The further the pad moves from centre, the stronger the pull. Release to level the table. Preserve touch and pointer steering and desktop arrows or WASD, including diagonals.

## Levels

| Status | Level | Mazes | Challenge |
|---|---|---:|---|
| **Agreed** | Easy | 3 | One marble and keys. No ice, pits or pressure plates. |
| **Agreed** | Normal | 3 | Ice and pits. The amber marble joins for the third maze. No pressure plates. |
| **Agreed** | Hard | 4 | Two-marble challenges, pressure plates and tighter routes. |
| **Agreed** | Expert | 4 | Two marbles throughout, interconnected gates, ice and multiple pits. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Marble and maze progress | 170 | Reward completed mazes and meaningful progress in the unfinished maze. Full credit requires every marble home. |
| **Agreed** | Maze par times | 30 | Reward mazes completed within their individual time targets. All required marbles must reach their cups. |
| **Agreed** | **Total** | **200** | Complete every maze within its par. |

**Agreed** · The agreed split replaces the [existing 140 / 24 / 12 / 24 scoring](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/docs/arcade-standard/tilt.md). Opening a gate or toggling a plate earns no separate award. Use identical independent tables.

**2 Jan 2027** · `tiltRev=16`. Mazes pay 130 and maze times 70. Each maze's time is tighter and pays by how quick you were: all of its share inside the time, then less with every second until it is gone. See [the scoring page](../../arcade-standard/tilt.md).

## At time or failure

**Agreed** · At expiry credit completed mazes and meaningful progress in the current maze. A fall costs time and can lose that maze’s par. The exact last crossing and partial calculation remain open.

## Open details

**Agreed** · **Validation** — Define consistent partial progress and rounding over three or four mazes. Prevent repeated travel over the same ground from earning extra credit. Tune the plate’s release threshold on touch, pointer and keyboard. Keyboard input currently applies full lean, so test whether short taps give enough control to keep a marble seated. Resolve a gate closing while a marble straddles it, simultaneous falls, crossings at expiry and plate access after a marble reaches its cup. Check that a player can always recover or restart a blocked layout. Recalibrate par times on changed mazes, issue a new stamp, preserve historical replays and prove a human-feasible 200 for every new deal.

## Mode fit

**Trial** · **Ranked** · Priority  /  **Best fit** · Knockout  /  Independent tables. Each player controls both marbles.

**Trial** · Priority Ranked candidate. Exceptional potential for Rooms and Knockout. Excellent for Score Attack and Weekend Cup. Final Ranked selection remains open.
