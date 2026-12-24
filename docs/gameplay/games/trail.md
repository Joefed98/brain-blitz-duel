# Trail

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `trail` | Puzzles · Logic | `depthRev=3` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Draw one continuous numbered path from 1 through every square exactly once within 120 seconds. Reach each fixed number on its own step and cross each region’s boundary exactly as many times as required. Plan which areas to finish before spending the last crossing. Joe’s two-point correction rule replaces the five-point deduction in the [crossing-count gallery](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/trail/README.md).

## Keep

**Agreed** · **Presentation** — Matte tiles in a colour for each region, cream stones for the fixed numbers and a glowing gold path with its step number at the end. On completion a pulse of light runs back along the path.

## Cut

**Agreed** · Reduce Normal from ten fixed clues to seven. Remove any all-or-nothing clean-path award from the revised design. Retain graduated credit after corrections.

## Change

**Agreed** · **Regions** — Separate tinted areas with bold dashed lines. A step between regions uses one crossing for the region left and one for the region entered. Diagonals count exactly the same way. A step within a region uses none.

**Agreed** · **Live counts** — Above the board, show crossings used against crossings required for each region. A count turns green when exact and red when exceeded. Mark each crossing with a white dot on the path. Recompute counts when backtracking. Only a path with the correct totals can finish.

## Add

**Agreed** · **Drag preview** — Before a drag crosses a boundary, briefly preview the effect on both affected counters. A preview alone commits no square and costs nothing. Keep the hidden Expert requirement concealed.

**Agreed** · **Competition** — Everyone gets the same board. Show the number of squares on a rival’s current path, such as 18 of 36, without revealing route choices. After play, replay the solution with crossing dots and the completed totals.

**Agreed** · **Example** — You start outside blue. Blue contains the final square and allows one crossing. Entering it at step 6 would use that crossing. Leaving to finish another region would take the count to 2 of 1. Stay outside blue until all the other squares are complete, then enter it once and finish inside.

## Controls

**Agreed** · **Movement** — Tap or click a neighbour of the path’s end or drag from the end. Each step may travel one square horizontally, vertically or diagonally. Keep fixed numbers visible and reach them in sequence.

**Agreed** · **Recovery** — Keep the [existing controls](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/puzzles/trail.tsx). Undo removes the last player square. Tapping the path end or dragging back also undoes. Reset clears the player’s path and preserves fixed clues. Desktop shortcuts are Z or Backspace for Undo and R for Reset.

## Levels

| Status | Difficulty | Grid | Regions and clues |
|---|---|---|---|
| **Agreed** | Easy | 5 × 5 | Two regions and nine fixed numbers. |
| **Agreed** | Normal | 6 × 6 | Three regions and seven fixed numbers. One region requires a single crossing and must be completed in one visit. |
| **Agreed** | Hard | 7 × 7 | Four regions and approximately twelve fixed numbers. |
| **Agreed** | Expert | 7 × 7 | Four irregular regions, including L shapes, with fewer fixed clues. Hide one required crossing count behind a question mark. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Finish the path with every clue and crossing count satisfied. |
| **Agreed** | Speed | 30 | Full credit within **Trial** 60 seconds on Easy and Normal, 79 on Hard and 103 on Expert. |
| **Agreed** | Clean path | 20 | Deduct 2 per committed player square removed, down to zero. |
| **Agreed** | **Total** | **200** | Finish within the full speed target without removing a committed square. |

## At time or failure

**Agreed** · Charge by squares removed, including those removed in one continuous backtrack. Removing three costs 6 points and leaves 14. Ten removals exhaust only this bonus. Apply the same accounting to player squares cleared by Reset so it cannot erase earlier penalties. At expiry an unfinished board earns up to 120 for verified progress plus up to 10 for early progress, capped at 130.

## Open details

**Agreed** · **Generation and validation** — Use trailRev 1. Preserve depthRev 3 and older replays and scoring. Require exactly one solution using the visible clues and more than one if crossing requirements are removed. On Expert, prove the hidden requirement follows from the visible puzzle. Retain the planned Normal bank of 300 proved boards. Verify tap and drag parity, corner-to-corner crossings, corrections, Reset and preview cancellation on the server and client. Test phone readability and prove a human-feasible 200 for each deal.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel numbered routes.

**Trial** · Excellent candidate for Ranked, Knockout and Score Attack. Very good for Rooms. Ranked selection remains open.
