# Pipeline

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `pipes` | Puzzles · Pattern | `pipesRev=5` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Pattern**  
**Agreed** · 22 December 2026 · delegated review adopted

## Controls · 31 December 2026

On a computer, Space turns a pipe clockwise and Shift + Space turns it back. A secondary mouse press also turns it back. The two halves of the tile still work directly.

If there is time to finish the reset, dry tiles show their starting positions as soon as you confirm Reset. You can turn them straight away. The turns take effect when the drain finishes. Another Reset still counts those turns. Wet pipes stay locked. An ordinary spill keeps the layout and dry turns take effect immediately. [Control audit](../../audit-dec30/perfect/pipes.md)

## Later decision · 26 December 2026 (`pipesRev` 7)

**Agreed** · Joe, from the roster review. Players must work outwards from the valve, so nobody can join everything first and only then let the water run. This replaces "Cut: automatic start" and the 120-second clock below; the rest stands.

**Agreed** · The water opens by itself at 35 seconds, at every level, if the player has not opened it. Opening it sooner by hand still works and still costs no turn.

**Trial** · After 35 seconds a drained board gets its water back by itself 2 seconds after the drain ends, so neither a spill nor Reset buys a dry board. Before 35 seconds a spill leaves the board dry until the valve is tapped or the 35 seconds are up.

**Trial** · Each spill counts as 4 turns against par, so leaving the first joint broken to work on a dry board costs points.

**Trial** · Full speed lies between a quick player's own opening and waiting for the water, on every board: opening early is worth points, and never touching the valve scores 170 or more but not 200.

| Status | Difficulty | Board | Water | Clock | Full speed by |
|---|---|---|---|---:|---:|
| **Trial** | Easy | 5 × 5 | 2 s a layer, 1 s drain | 75 s | 26 s |
| **Trial** | Normal | 6 × 6 | 1.5 s a layer, 3 s drain | 75 s | 42 s |
| **Trial** | Hard | 7 × 7, branches at different depths | 1.5 s a layer, 3 s drain | 90 s | 56 s |
| **Trial** | Expert | 7 × 9, short branches beside a long trunk | 1.5 s a layer, 3 s drain | 110 s | 74 s |

**Agreed** · The valve itself is the warning: its glow beats faster and the wheel trembles for the last 5 seconds. No countdown and no words are drawn. The last line of the rules below, "Draw no countdown", stands.

**Agreed** · Every board is proved (`scripts/pipeline-auto-check.ts`): one layout by reasoning alone, 200 by opening before 35 seconds with no spill, a finish for the same player who waits, and a finish inside the clock for a slower person who waits.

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
