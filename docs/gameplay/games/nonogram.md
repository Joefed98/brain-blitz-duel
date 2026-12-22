# Mosaic

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `nonogram` | Puzzles · Logic | `depthRev=2` `nonogramDeadlineRev=1` `notesRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Solve a classic nonogram by deducing the filled squares from the numbered row and column clues. Each number gives the length of a consecutive group of filled squares. Groups appear in clue order with at least one empty square between them. Complete every line to reveal the picture.

## Keep

**Agreed** · **Feedback** — Keep the [existing row and column rules](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/nonogram.ts). Show each line’s numbered clues along its edge. Dim the clues when the line matches. Preserve the completed-line counter and the existing level clocks.

**Agreed** · **Competition** — Give every player the same picture and clues. Players solve independently. Finish when the filled squares satisfy all the clues. Crosses are optional.

## Cut

**Agreed** · Leave out the [linked-line proposal](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/nonogram/README.md). No copied or mirrored rows, row-to-column links, hidden clue replacements or additional overlap counts. Preserve ordinary nonogram rules at every difficulty.

## Change

**Agreed** · Increase difficulty through clue combinations and deductions across multiple lines. On harder boards, reduce the number of immediately solvable lines while preserving a logical route to the finish.

**Agreed** · **Example** — In an eight-square row with a single clue of 6, even the leftmost and rightmost placements overlap in squares 3 to 6. Fill those four squares and use the intersecting column clues to decide where the remaining two belong.

## Add

**Agreed** · **Picture variety** — Expand the catalogue substantially. Include recognisable animals, food, landmarks and everyday objects. Check that each subject reads clearly at its actual grid size.

**Agreed** · **Reveal** — When the player completes a picture, bring the finished design to life with colour and a short animation. Preserve the surprise while the puzzle is in progress.

**Agreed** · **Rivals** — Show matched lines against the total, such as 10 of 16 on Normal. Keep the rival’s fills and the picture private during play.

## Controls

**Agreed** · Tap or click individual squares, or drag to mark several squares in one stroke. A drag follows the first square’s action. Retain Fill, Cross, Undo and Reset. A cross records an empty square as a working note.

## Levels

| Status | Level | Grid | Challenge |
|---|---|---|---|
| **Agreed** | Easy | 5 × 5 | Automatically cross the remaining gaps in a matched line. |
| **Agreed** | Normal | 8 × 8 | Use classic row and column deductions. |
| **Agreed** | Hard | 9 × 11 | More clue combinations have several possible placements at first. |
| **Agreed** | Expert | 9 × 14 | Combine information across several lines in successive steps. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Match every row and column within the round clock. |
| **Agreed** | Speed | 30 | Reward an earlier finish. |
| **Agreed** | Accuracy | 20 | Deduct 2 per distinct incorrectly filled square, down to zero. Crosses are free. |
| **Agreed** | **Total** | **200** | Finish within the full speed target without any incorrect fills. |

## At time or failure

**Agreed** · Count each wrong square at most once, including during a drag. Removing a wrong fill or resetting does not erase the mistake. Three different wrong squares leave 14 accuracy points. Ten exhaust the bonus. The two-point rule supersedes the gallery’s proposed five-point deduction. Retain the current note behaviour so a player marking an empty square is not penalised for the input sequence. Confirm speed thresholds and unfinished scoring during tuning. The gallery baseline allows up to 120 for correct progress plus up to 10 for early progress, capped at 130.

## Open details

**Agreed** · **Validation** — Prove exactly one solution from the ordinary clues alone and verify that every puzzle is solvable by deduction without guessing. Test touch and mouse input, crossing out squares, repeated errors, Undo, Reset and completion timing before the animation. Validate a human-feasible 200 for every board. Use a fresh scoring version and keep historical replays unchanged.

**Trial** · Count qualifying existing work first. Start with 64 recognisable pictures that can be solved by deduction, 16 per level. Target 200 distinct pictures, 50 per level. Both batches remain provisional.

**Agreed** · The linked-clue illustration is superseded. Keep independent row and column clues.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Rooms  /  Parallel picture reveal.

**Trial** · Strong Ranked candidate, excellent for Rooms, Knockout and Score Attack. Ranked selection remains open.
