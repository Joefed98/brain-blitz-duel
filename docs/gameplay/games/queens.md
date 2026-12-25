# Crowns

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `queens` | Puzzles · Logic | `puzzleScoreRev=3` `queensRev=1` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Place the required crowns in every row, column and region without any two touching, even diagonally.

## Keep

**Agreed** · Keep irregular coloured regions, visible boundaries, local red conflicts and pencil exclusions. Preserve the one-crown rule through Hard.

## Cut

**Agreed** · Skip moving crowns, blockers, power-ups and hidden region quotas. The jump to two crowns on Expert is already substantial.

## Change

**Agreed** · Show the quota in a line above the buttons from the start and throughout play. On Expert two crowns may share a row if separated. Adjacent crowns remain illegal. Treat a correct exclusion as a note, never a scored action.

## Add

**Agreed** · Once a square is tapped, the quota line shows the counts for its row, column and region. The Pattern button switches on a high-contrast boundary pattern. A narrow region can eliminate two columns before the first crown. Rivals see placed crowns only.

## Controls

**Trial** · 90 seconds on Normal. Cycle a square through exclusion, crown and blank. Undo and Reset stay available.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | 5 × 5, one each, 60 s |
| **Trial** | Normal | 7 × 7, one each, 90 s |
| **Trial** | Hard | 9 × 9 with fewer forced starts, 120 s |
| **Agreed** | Expert | 10 × 10, two each, 120 s |

**Agreed** · Expert retains 120 seconds. Correct the conflicting help copy to this limit in the game’s next version.

## Scoring

**Trial** · 150 for legal completion, 30 for speed, 20 less 5 per crown placement creating any visible conflict. One placement, one charge. Test full speed at 20, 40, 60 and 90 seconds.

## At time or failure

**Agreed** · Use correct crowns less wrong crowns over the required crown count. Exclusions and givens do not score. A legal provisional crown that needs revision costs time only.

## Open details

**Agreed** · Prove a unique deduction-solvable layout per deal. Test separated crowns in the same line.

**Agreed** · [Expert clock](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/queens.ts#L48) · reviewed source.

**Agreed** · [Earlier help discrepancy](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/duel/instructions.ts#L2486) · reviewed source.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel placement deduction.
