# Shikaku

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `shikaku` | Puzzles · Logic | `depthRev=3` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Cover the whole grid with non-overlapping rectangles. Each rectangle contains exactly one clue and covers that many squares. Preserve the [classic rules](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/shikaku.ts) at all four levels. The skill is seeing which shapes leave enough room for the surrounding clues.

## Keep

**Agreed** · **Board** — Retain the numbered squares, coloured rectangles and coverage counter. Adjacent rectangles remain visually distinct. A rectangle can fit its own clue yet block the overall solution.

**Agreed** · **Finish** — Complete the round when every square is covered exactly once and every rectangle satisfies its clue. Retain the current level clocks.

## Cut

**Agreed** · Drop the [chained rectangle proposal](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/shikaku/README.md) and Expert’s additional rule requiring a pair of rectangles to stay apart. No linked clues, compulsory shared edges or separation markers. The gallery example already had a unique answer using the classic rules.

## Change

**Agreed** · Increase difficulty by varying clue placement, available shapes and how much one choice constrains neighbouring rectangles. Keep clear starting moves. On harder boards, give the player more locally valid options and fewer obvious placements. Check that every board has a unique solution reachable by deduction.

**Agreed** · **Example** — A 6 could fit as a 2 × 3 or a 3 × 2 rectangle. If the wider option takes the only space a neighbouring 5 can use, choose the taller option. Both rectangles fit the 6, but only one leaves room for the rest of the board.

## Add

**Agreed** · Broaden the range of layouts and clue arrangements to reduce memorisation.

**Agreed** · Give every competitor the same board. Show each rival’s percentage covered without revealing placements. Show the completed solution after the round.

## Controls

**Agreed** · Drag corner to corner with a finger or mouse. Show the proposed rectangle as the player drags. Turn the outline green when its area matches the single clue inside. Tap or click a rectangle to remove it. Keep Undo and Reset.

## Levels

| Status | Level | Grid | Difficulty direction |
|---|---|---|---|
| **Agreed** | Easy | 10 × 7, drawn 7 across and 10 down | Plenty of immediately recognisable shapes. |
| **Agreed** | Normal | 10 × 11 | Compare alternative placements against nearby clues. |
| **Agreed** | Hard | 10 × 13 | More competing rectangles and fewer forced openings. |
| **Agreed** | Expert | 10 × 15 | Plan several placements ahead using the same area rules. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Cover the grid with valid rectangles before time expires. |
| **Agreed** | Speed | 30 | Reward an earlier finish. |
| **Agreed** | Accuracy | 20 | Reward accurate rectangle placements. |
| **Agreed** | **Total** | **200** | Finish within the full speed target with full accuracy. |

## At time or failure

**Agreed** · An incomplete cover cannot earn the finish or speed award. Leave the partial formula open for review.

## Open details

**Agreed** · **Accuracy and speed, as dealt** — Each different wrong rectangle takes 5 off the 20 accuracy points, so four empty them. Taking one off, Undo or Reset wins nothing back. Speed is full by 45 seconds on Easy and Normal, 67 on Hard and 88 on Expert. An unfinished grid scores as it did before.

**Agreed** · **Validation** — Prove uniqueness without chain constraints and verify the harder layouts increase deduction depth. Check touch and mouse placement on the full Expert grid. Validate a human-feasible 200 on every deal and preserve historical replays and scores under their original versions.

**Agreed** · The linked-rectangle illustration is superseded. Keep the classic rectangle rules.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Score Attack  /  Parallel rectangle deduction.

**Trial** · Strong Ranked candidate, very good for Rooms, excellent for Knockout and Score Attack. Ranked selection remains open.
