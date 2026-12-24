# Box Six

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `sudoku` | Puzzles · Logic | `depthRev=3` `puzzleScoreRev=3` `speedPar=1` `sudokuRev=2` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Solve a 6 × 6 Killer Sudoku in 120 seconds. Combine the row, column and box constraints with the totals of the outlined groups of squares, called cages. Keep the [existing Killer Sudoku rules](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/killerSudoku.ts) across all four levels. Improve the difficulty progression before considering more rules.

## Keep

**Agreed** · **Grid** — Use 1 to 6 exactly once in each row, column and 2 × 3 box. Each cage must add to its visible total without repeating a digit. The complete grid must satisfy all constraints together.

**Agreed** · **Competition** — Everyone solves the same grid independently. Every puzzle must have one solution. Keep the 120-second clock at every level.

## Cut

**Agreed** · Omit the [linked-cage proposal](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/sudoku/README.md). Keep every cage total visible. Do not add equality, difference or other arithmetic relationships between cages.

## Change

**Agreed** · Verify that higher levels require progressively more reasoning. Use the [current level settings](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/killerSudokuLevels.ts) as the starting point. The number of given digits, cage sizes and clock below are agreed. Speed thresholds remain subject to tuning.

**Agreed** · **Example** — Every row totals 21. If two cages wholly inside one row account for five squares and total 16 together, the remaining square must be 5, even if its own cage continues into another row. This is the kind of reasoning the difficulty assessment needs to capture.

## Add

**Agreed** · Increase variety in cage shapes and arrangements. Keep approachable opening deductions such as 1 + 2 for a two-square total of 3 and 5 + 6 for 11.

**Agreed** · Show rivals’ filled-square counts without revealing digits. Reveal the completed solution after the round.

## Controls

**Agreed** · **Entry and feedback** — Select a square, then enter a digit from the number pad. Keep fixed starting digits, remaining digit counters, Pencil, Clear, solid cage outlines, totals and current cage progress. A completed correct cage greys its total, with no tick. Pencil marks are free and do not count as entries.

**Agreed** · Clashing digits and broken cages show red at once on Easy, Normal and Hard. On Expert they show only for a moment after Check is pressed.

## Levels

| Status | Level | Starting digits | Squares per cage | Reasoning |
|---|---|---:|---:|---|
| **Agreed** | Easy | 8 | 2–3 | Start with small totals and direct placements. |
| **Agreed** | Normal | 3 | 2–4 | Combine cage sums with row and column exclusions. |
| **Agreed** | Hard | 1 | 2–4 | Use multiple deductions across cages and boxes. |
| **Agreed** | Expert | 0 | 2–5 | Work from cage totals alone at the start, then combine constraints across the grid. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Finish the grid correctly within 120 seconds. |
| **Agreed** | Speed | 30 | Reward an earlier finish. Reassess level-specific full-credit times. |
| **Agreed** | Accuracy | 20 | Deduct 5 per incorrect digit entered, down to zero. Pencil notes remain free. |
| **Agreed** | **Total** | **200** | Complete the grid within the full speed target without an incorrect entry. |

## At time or failure

**Agreed** · Clearing an incorrect entry does not refund its accuracy cost. Four incorrect entries exhaust the accuracy bonus. **Trial** The gallery baseline for unfinished play awards up to 120 for correct progress and up to 10 for early progress. Confirm this separately during scoring validation.

## Open details

**Trial** · **Outstanding difficulty review** — The earlier gallery test reported strong-bot averages of 177.6 on Normal, 180.5 on Hard and 182.7 on Expert. The [timing model](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/scripts/puzzle-fairness/kits-logic.ts) counted advanced steps using a classic Sudoku solver that ignores cages. Investigate how the test measures cage reasoning and how speed targets affect the result. Recheck with measured runs and human play. The figures describe earlier testing, not a fresh run.

**Agreed** · **Approval boundary** — Joe agreed to address difficulty balance. No bot formula, check change or revised full-speed threshold is approved here. Show Joe exact proposed check changes separately. Verify a unique solution, fair scoring and a human-feasible 200 on each deal. Preserve older replays and use a fresh gameplay version for changed scoring.

**Agreed** · The linked-cage illustration is superseded. Keep every cage total visible.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel cage deduction.

**Trial** · Very strong Ranked candidate, good for Rooms, excellent for Knockout and Score Attack. Ranked selection remains open.
