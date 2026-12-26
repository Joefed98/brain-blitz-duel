# Pipeline

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `pipes` | Puzzles · Pattern | `pipesRev=5` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Pattern**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Connect every pipe without leaks. Decide when to send water through the section already prepared.

## Keep

**Agreed** · Keep the current network, turn counter, single source, Undo and Reset. Show dry connections throughout.

## Cut

**Agreed** · Drop hidden leaks, automatic start and instant elimination on Expert. Avoid a second timer for individual branches.

## Change

**Trial** · **Version to test** — Compare matched networks with and without controlled release. Give clockwise and reverse rotation equally fast controls. Check whether opening early can ever beat finishing the layout first.

**Agreed** · Water stays off until opened, then advances one connected layer at a time. Wet pieces lock. Keep rotating dry pipes ahead of the flow. When water reaches an unmatched opening, a spill shuts the valve and drains the board, preserving orientations. The clock continues. Undo affects dry turns only. Reset drains first.

**Agreed** · **Fallback** — Keep classic rotation, visible leaks and stronger branching networks. Remove moving water as a scoring constraint. Judge the sealed layout and recalibrate timing before dealing it.

## Add

**Agreed** · Show the pipes that fill next on lighter squares, and the rival wet-pipe count. Mark leaks only on the answer after the round. Draw no countdown. Opening with six safe pipes buys working time while the water travels. A late opening is safer but delays the finish.

## Controls

**Trial** · 120 seconds. Use equally quick clockwise and reverse controls. Tap the red valve to let the water in.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | 5 × 5, 2 s per layer and 1 s drain |
| **Trial** | Normal | 7 × 7, 1 s per layer and 3 s drain |
| **Trial** | Hard | 8 × 8, branches at different depths, 3 s drain |
| **Trial** | Expert | 8 × 11, several short branches beside a long trunk, 3 s drain |

## Scoring

**Trial** · 150 when every pipe is wet with all openings matched, 30 for actual fill time and 20 for minimum quarter-turns. A valve press costs no turn. Drain time is the spill penalty.

## At time or failure

**Agreed** · Use the share of properly sealed pipes connected to the source, net of the starting state. A spill cannot bank repeated fill credit. Resolve wet locks before accepting turns at that same instant.

## Open details

**Agreed** · The levels and scoring describe the version under test. If the fallback is needed, review any measures that depend on the removed mechanic.

**Trial** · Compare early and late release on the same map. Prove a human-feasible par route with enough time for the final fill. If late opening always scores 200, retune the time target.

## Mode fit

**Trial** · **Ranked** · Candidate  /  **Best fit** · Knockout  /  Parallel valve timing.
