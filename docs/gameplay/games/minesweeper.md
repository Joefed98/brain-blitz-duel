# Minefield

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `minesweeper` | Puzzles · Logic | `minesHoldRev=1` `minesRev=3` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Reveal every safe square before time expires. All competitors play the same mine layout with the same starting squares already open. Every board must be solvable from that opening by deduction alone. Reward accurate reading of overlapping clues and fast clearing of known safe areas.

## Keep

**Agreed** · **Opening** — Retain the [existing board generator and logic solver](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/arcade/minesweeper.ts). Give the player an already revealed area. The game requires no blind first tap.

**Agreed** · **Recovery** — A hit mine stays marked and play continues. The run ends when all safe squares are open or time expires. Flags alone do not clear the board.

## Cut

**Agreed** · Drop the [scanner proposal](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/minesweeper/README.md), including the Expert line scan and deliberately ambiguous areas that require a scan. Never force a guess at any difficulty.

**Agreed** · Remove the all-or-nothing no-hit bonus and separate score deduction. One hit affects the accuracy component once.

## Change

**Agreed** · Use the existing board sizes, mine counts and clocks. Make higher levels harder with more mines, smaller openings and deductions that combine neighbouring clues. The opening sizes and speed targets below are the current build values to validate with the agreed scoring.

**Agreed** · **Example** — A 1 touches only two covered squares, A and B. A neighbouring 1 touches only A, B and C. The first clue guarantees one mine among A and B. The second therefore proves C is safe even before the player knows which of A and B contains the mine.

## Add

**Agreed** · Show each rival’s safe squares revealed without exposing the positions of squares or flags. Keep the mine count and hits clear.

**Agreed** · Give immediate feedback when a mine is hit so the player can see the exposed mine and continue. After play, reveal remaining mines and highlight incorrect flags.

## Controls

**Agreed** · **Reveal and Flag** — Tap or click to reveal a square. Each number counts the surrounding mines, including diagonals. Use the Reveal / Flag switch or long press to flag a suspected mine. Flags can be removed.

**Agreed** · **Open neighbours** — Tap a revealed number when the surrounding flags and already exposed mines account for its count. This opens its remaining unflagged neighbours. A misplaced flag can expose a mine.

## Levels

| Status | Difficulty | Grid | Mines | Round time | Opening squares | Full speed by |
|---|---|---|---:|---:|---:|---:|
| **Agreed** | Easy | 8 × 12 | 9 | 90 s | 25–40 | **Trial** 22 s |
| **Agreed** | Normal | 10 × 16 | 16 | 90 s | 20–60 | **Trial** 37 s |
| **Agreed** | Hard | 10 × 16 | 26 | 90 s | 12–24 | **Trial** 49 s |
| **Agreed** | Expert | 10 × 16 | 40 | 105 s | 6–12 | **Trial** 69 s |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Open every safe square within the clock. |
| **Agreed** | Speed | 30 | Reward earlier completion using the level’s speed target. |
| **Agreed** | Accuracy | 20 | Deduct 5 per mine hit, down to zero. There is no additional mine penalty on a completed run. |
| **Agreed** | **Total** | **200** | Clear the board by the full speed target without hitting a mine. |

**Agreed** · One hit leaves 15 accuracy points and a maximum of 195. Four hits exhaust only the accuracy bonus. A player can continue to clear safe squares. A full set of flags is never required for completion.

## At time or failure

**Trial** · **Unfinished scoring to verify** — The gallery baseline awards up to 120 for the share of safe squares revealed beyond the opening, plus up to 10 for early progress, less 5 per mine hit once. Cap at 130. Do not also apply the completed-run accuracy calculation. Verify the unfinished formula separately before implementation.

## Open details

**Agreed** · **Validation** — Use a fresh scoring version and preserve earlier deals and replays. Verify every deal from its exact opening using local counts, overlapping clues and the remaining mine total. Reject any board that requires guessing. Check server replay of reveals, flags, long presses and opening neighbours, including multiple hits on a single action. Verify equal opening conditions, no credit for free opening squares in unfinished progress and a human-feasible route to 200 at each level.

**Agreed** · The scanner illustration is superseded. Preserve the classic board.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel guess-free boards.

**Trial** · Excellent candidate for Ranked, Rooms, Knockout and Score Attack. Ranked selection remains open.
