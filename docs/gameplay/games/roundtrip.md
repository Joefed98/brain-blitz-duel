# Round Trip

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `roundtrip` | Puzzles · Logic | `puzzleScoreRev=3` `roundTripRev=1` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Find the shortest closed tour. Leave a sensible return route instead of taking the nearest town every time.

## Keep

**Agreed** · Keep real distances in km on every leg, the offset pen, crossing warnings and Expert’s visible river charges. The map is stretched to fill the screen, so the km decide and a line's drawn length does not. Any complete tour is valid. Keep Round Trip in Logic.

**Display** · The price sits on its leg or points to it with a short line. Prices stay put as the loop grows. The same signs carry through the finish.

## Cut

**Agreed** · Remove any automatic rejection of a crossing. A warning should help planning. It must never promise that straightening a line will reduce a toll-inclusive cost.

## Change

**Agreed** · Let the player revise a closed tour with Undo until they press Finish. Price each live leg and the prospective last leg. The Expert ferry waives one crossing charge on its marked route, not one chosen by the player.

## Add

**Agreed** · Show current cost and the final return preview. A 10 km detour avoiding a 20 km crossing saves 10 km. Show only towns visited to rivals. Compare routes after all players finish.

## Controls

**Trial** · 75 seconds on Normal. Draw from Start through each town once, then close the loop. Lift and resume, Undo the last leg or Clear.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Eight towns, broad separation, 60 s |
| **Trial** | Normal | Eleven towns, 75 s |
| **Trial** | Hard | Fourteen towns and competing clusters, 90 s |
| **Trial** | Expert | Fourteen towns, 20 km per river crossing and one marked ferry, 90 s |

## Scoring

**Trial** · Keep the 150 / 25 / 25 exception. Give 150 for a complete loop, up to 25 for speed and 25 for the exact shortest loop, falling to zero at 10% over optimum. Use the time of the submitted route’s last closure, never an earlier rough loop.

## At time or failure

**Trial** · Auto-submit the current closed route. If open, use up to 120 for distinct completed legs divided by total required legs. Warn before reopening a finished route. Undo cannot preserve an old speed time for a new tour.

## Open details

**Agreed** · Compute the exact shortest loop including all river tolls. Test reversed tours, equal alternatives, multiple crossings on one leg and whether very poor fast loops beat careful near-optimal ones.

## Mode fit

**Trial** · **Ranked** · Candidate  /  **Best fit** · Daily  /  Parallel routing and post-round map comparison.
