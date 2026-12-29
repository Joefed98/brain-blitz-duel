# Untangle

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `untangle` | Puzzles · Pattern | `puzzleScoreRev=3` `speedPar=1` `untangleRev=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Pattern**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Move beads until no threads cross. Identify one bead that resolves several knots.

## Keep

**Agreed** · Keep visible crossing dots, red crossed threads, pinned beads, free Undo and Reset and immediate completion on a valid release.

## Cut

**Agreed** · Skip cutting threads, random movement, special tools and precision scoring by drag length.

## Change

**Agreed** · Count one legal relocation on release. Crossing a valid shape midway through a drag cannot end the round. Refuse stacked beads, overlapping thread segments and threads passing through an unrelated bead.

**Agreed** · Keep exact par. Find the minimum set of beads touching every initial crossing, then require a legal solution in that many drags. Recheck the proof after any placement change. Undo restores position and refunds the drag. Reset restores the deal count.

## Add

**Agreed** · Show a live crossing count. Fixed beads are steel with a dark middle. A move that temporarily adds a crossing can free a central bead. Show only the reduction in knots to rivals.

## Controls

**Trial** · 75 seconds on Normal. Drag with touch or mouse. Undo with Z and reset with R. Offer tap bead then destination as an alternative.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Six beads, no pins, 60 s |
| **Trial** | Normal | Nine beads and one pin, 75 s |
| **Trial** | Hard | Twelve beads and two pins, 90 s |
| **Trial** | Expert | Sixteen beads and three pins, 120 s |

## Scoring

**Trial** · 150 for zero crossings, 30 for time and 20 for finishing at or below exact par in surviving drags. Undo restores a move and Reset restores the deal. Test full speed by 20, 30, 40 and 55 seconds.

## At time or failure

**Agreed** · Use the proportion of starting crossings removed in the final legal layout. Count segment pairs, not the number of visible dots at a coincident intersection.

## Open details

**Agreed** · Check edge contacts and accidental tiny drags identically on every device. Reject boards without a legal solution matching the lower bound.

**Agreed** · [Exact par proof](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/untangle.server.ts#L264-L292) · reviewed source.

## Mode fit

**Trial** · **Ranked** · Candidate  /  **Best fit** · Rooms  /  Parallel knot count.
