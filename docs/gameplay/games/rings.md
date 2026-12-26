# Turntable

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `rings` | Puzzles · Pattern | `puzzleScoreRev=3` `ringsRev=5` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Pattern**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Align every jewel with its matching mark. Predict which neighbouring rings will move with the selected one.

## Keep

**Agreed** · Keep the rebuilt gear game. Direct neighbours turn the opposite way, the small pinions turn twice as far and more distant gears stay still.

## Cut

**Agreed** · Keep the old independent rotating-ring challenge retired. Avoid new random clutch failures or points for temporary matches.

## Change

**Agreed** · Highlight only the gears affected by the selected turn. With A touching B and B touching C, turning A moves B and leaves C alone. A locked gear may move through a neighbour but cannot be selected directly.

## Add

**Agreed** · Show direction arrows and a ×2 mark for small gears. Allow free Undo and Reset. Show rivals’ aligned jewel counts, never the move sequence.

## Controls

**Trial** · 60 seconds. Tap a ring and select left or right. Desktop uses number keys, arrow keys and Z to undo.

**Agreed** · Undo restores all coupled rings and refunds the turn. Reset restores the current board and its turn count.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Three rings, no pinion, direction hint, par 3 |
| **Trial** | Normal | Four rings, one pinion, par 4 |
| **Trial** | Hard | Five rings, two pinions, par 6 |
| **Trial** | Expert | Six rings, two pinions and one locked selector, par 8 |

## Scoring

**Trial** · 150 for full alignment, 30 for speed, 20 at minimum turns. One command costs one turn regardless of the affected neighbours. Count only turns still in the solution.

## At time or failure

**Agreed** · Use net reduction in shortest remaining turns. Temporary matches cannot be farmed. Only a committed turn that leaves every mark aligned finishes.

## Open details

**Agreed** · Exhaust the reachable states for each train. Check gear ratios, wraparound, locked selection and undoing a multi-ring move.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Knockout  /  Parallel mechanical reasoning.

## Later decision: Puzzles B (26 December 2026)

**Trial** · `ringsRev` 7, for Joe to play. Where it differs from the above, this is what is dealt:

- Holding a turn arrow shows where every jewel it moves would land, gold where that is its mark. Letting go turns; sliding off takes nothing. On a computer, holding the arrow key does the same.
- Each level has three trains (Easy) or four instead of one, at the same par. Easy's two new ones have one pinion.
- The clock (60 s), the pars and the scoring are unchanged.
