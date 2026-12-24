# Colour Flood

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `flood` | Puzzles · Logic | `depthRev=4` `floodDeadlineRev=1` `floodRev=3` `floodWideRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Flood every playable tile. Decide which opposing corner should use a colour before the two territories merge.

## Keep

**Agreed** · Keep the [agreed two-front concept](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/flood/README.md), glossy grid, orthogonal expansion, visible par and six spare moves. Top-left and bottom-right have independent colour rows until joining.

## Cut

**Agreed** · Drop the old 40-point par weighting and any extra colour ration. Keep stone cells outside the paintable total.

## Change

**Trial** · **Version to test** — Check the current ladder first. Try 2 labelled fronts without the lock, then enable it. Test the matching Expert join last, with the other colour available only for that join on contact.

**Agreed** · One legal choice repaints a whole front and absorbs adjoining cells of that colour. From Normal, lock the colour currently held by the other front. On contact through Hard, merge in the colour just chosen and switch to one row.

**Agreed** · **Fallback** — Keep 2 labelled fronts without a lock and join automatically. If the second front still confuses players, keep the single-front game pending review. Reverify par for the chosen rules.

## Add

**Agreed** · Expert needs a matching-colour join. Once the fronts touch, unlock the other colour for that joining move only so the rule is playable. Show a join marker. A large yellow gain on one front may block a more useful yellow move on the other. Show rival coverage.

## Controls

**Trial** · 60 seconds on Normal. Use one labelled row of paint pots per front, A above the board and B below it. Tap or click a pot to grow that corner. The whole board shows at every level.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | 10 × 10, four colours, two fronts without the lock |
| **Trial** | Normal | 10 × 14, five colours and the lock |
| **Trial** | Hard | 10 × 17, six colours and narrow connections |
| **Trial** | Expert | 10 × 24, six colours, stones and deliberate matching join, 75 s |

## Scoring

**Trial** · 150 for coverage and union, 30 for speed and 20 at or below par in colour changes, declining to zero at par plus six. Test full speed by 30 seconds on Normal. Blocked pots and the currently selected colour spend no move.

**Agreed** · At or below the frozen target earns all 20 efficiency points. A better route never lowers the award or changes a played deal.

## At time or failure

**Trial** · Resolve the last paint and full expansion before the cap. Use 120 × newly captured share of non-stone cells × fraction of moves that expanded or merged, plus up to 10 for how early that share was captured. Count shared cells once.

**Agreed** · At the move limit resolve the final expansion and any legal merge, then check for completion before grading the remainder. A refused colour spends no move. Keep the move limit in force.

## Open details

**Agreed** · The levels and scoring describe the version under test. If the fallback is needed, review any measures that depend on the removed mechanic.

**Agreed** · Allow **one build session for this game** to find exact par, including precomputed solutions. If the minimum is still unproved, freeze a verified best-known par for the deal. Replay the legal route before accepting it. Label the target “Par”.

**Trial** · Recompute par with both colours, territories and merge rules. Never use the gallery’s illustrative 13 as a proved minimum. Test the Expert lock exception at every possible contact edge.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel two-front planning.
