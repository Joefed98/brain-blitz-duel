# Hanoi

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `tower` | Puzzles · Logic | `depthRev=3` `puzzleScoreRev=3` `speedPar=1` `towerRev=2` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


## Current play · towerRev 4 · 30 December

Practice only. The four posts fill the board. Move a top ring onto an empty post or a larger ring. Drag across, tap two posts, or swipe up to send a ring straight to gold. On a keyboard choose posts with 1–4 and use G for gold. Tap the same post to cancel. A refused drop leaves the ring lifted. Undo and Reset take back moves while time keeps running.

Gold can be a spare post. Every deal has at least two shortest continuations at some point before the largest ring is home. The answer starts on your own ending. Choose **Par route** to see the start, step or scrub through a shortest solution, then choose **Yours** to compare.

| Level | Rings | Clock | Full speed by | Longest forced run on the route shown |
|---|---:|---:|---:|---:|
| Easy | 7 | 90 s | 16 s | 7 |
| Normal | 9 | 90 s | 24 s | 12 |
| Hard | 10 | 90 s | 29 s | 13 |
| Expert | 12 | 120 s | 47 s | 17 |

Finishing earns 150. Speed earns up to 30, falling to zero at the buzzer. Matching the proved minimum earns 20, falling to zero at twice the minimum. Only an on-time par finish earns 200. An unfinished board earns up to 130 for the fraction of the minimum distance removed. [Audit and replay proof](../../audit-dec30/perfect/tower.md).

## Original design record

**Puzzles · Logic**
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Move every ring onto the empty gold post. Identify which parts of the scattered starting stacks can stay intact.

## Keep

**Agreed** · Keep four posts, three occupied starting posts, visible ring sizes, the ban on placing a larger ring on a smaller one and a proved minimum.

## Cut

**Agreed** · Skip post capacities, alternate destinations and bonus rings. Scattered starts already prevent rehearsing one fixed sequence.

## Change

**Agreed** · Select by the structure of the optimal opening. On a harder deal the smallest tidy stack may have to be split to uncover a large ring needed early.

## Add

**Agreed** · Show the move counter and par. A refused drop leaves the ring selected. On expiry, show how many legal moves remained on a shortest route. Show rivals correctly stacked base rings only.

## Controls

**Trial** · 90 seconds on Normal. Tap or click one post to lift the top ring and another to place it. Tap the origin to cancel.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Seven rings and a clear large-ring route |
| **Trial** | Normal | Nine rings and competing temporary stacks |
| **Trial** | Hard | Ten interleaved rings and a valuable partial stack |
| **Trial** | Expert | Twelve rings and a convincing false opening, 120 s |

## Scoring

**Trial** · 150 for stacking on gold, 30 for speed and 20 for minimum moves. Each completed transfer counts once, including a reverse move. Cancelled and illegal drops cost no move.

## At time or failure

**Agreed** · Use reduction in exact minimum moves remaining relative to the deal. Count a lifted but unplaced ring on its source post. Repeating transfers cannot raise progress.

## Open details

**Agreed** · Check that search covers four posts, not a memorised three-post formula. Compare human move rates to the longest allowed solution before setting the clock.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Score Attack  /  Parallel transfer puzzle.
