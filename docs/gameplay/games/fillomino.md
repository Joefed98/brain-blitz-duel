# Regions

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `fillomino` | Puzzles · Logic | `fillominoRev=3` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Grow connected regions of N cells labelled N. Use an equality link to infer a size across the board.

## Keep

**Agreed** · Keep irregular shapes, orthogonal adjacency, fixed digits, the pad of available sizes and the ban on separate equal-sized regions sharing an edge.

**Agreed** · Every region size used on a board must have at least one starting number somewhere on that board, even on Expert. Remove duplicate givens first.

## Cut

**Agreed** · Skip extra arithmetic totals and rectangle restrictions. Keep the distinction from Shikaku.

## Change

**Agreed** · Connect two marked cells in different regions of the same size. When one becomes a four, its partner must belong to a separate four. The two cannot merge into a single region.

## Add

**Agreed** · Show a matching badge on linked squares, "=" with one link and a shape for each link with several, and turn it red when equality or separation becomes impossible. A gold line means the local size fits. Rivals see completed region counts only.

## Controls

**Trial** · 90 seconds on Normal. Choose a size, then tap or drag through cells. Erase a square or Undo a whole stroke. Reset clears your entries. One Undo immediately after Reset restores them all.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | 6 × 6, one link with one end fixed |
| **Trial** | Normal | 7 × 7, two essential links |
| **Trial** | Hard | 8 × 8, three links with two open ends, 120 s |
| **Trial** | Expert | 8 × 8, fewer givens and a three-region equality, 120 s |

## Scoring

**Trial** · 150 for filling the board legally, 30 for time and 20 less 5 per committed edit creating a visible violation. A continuous stroke counts once. Notes and erasing are free.

On `fillominoRev 5`, Undo after Reset restores the entries and keeps the original charge. Painting the same mistake again by hand costs another five points.

## At time or failure

**Agreed** · Use correctly assigned non-given cells less incorrect ones. Count a linked cell once. Do not award points for merely drawing an apparently complete shape.

## Open details

**Agreed** · Remove the links and verify ambiguity, then prove one solution with them. Reject layouts where links never affect a deduction. Test two equal areas touching only diagonally.

**Agreed** · [Starting numbers](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/instructions.ts#L2509) · reviewed source.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Daily  /  Parallel linked deduction.
