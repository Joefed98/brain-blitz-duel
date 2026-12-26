# Kakuro

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `kakuro` | Puzzles · Number | `kakuroRev=3` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Number**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Fill every cream square within 120 seconds. Each horizontal and vertical run must reach its clue total without repeating a digit. A small number of digits have an exact supply across the grid, so the player must decide which runs need those digits most. The [limited-digit gallery](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/kakuro/README.md) builds on the [existing Kakuro rules](https://github.com/Joefed98/brain-blitz-duel/blob/8b4fba8aa63985c8c986169c7b3a31e3671ec3ab/src/lib/duel/kakuro.ts).

## Keep

**Agreed** · **Clues** — Tap a clue to view possible digit combinations. A repeated digit or a run that can no longer reach its sum turns the affected clue and its squares pink. Keep the green clue grid and cream entry squares.

## Cut

**Agreed** · Keep the arithmetic and distinct-digit rules. Leave unrestricted keys free of counters so players can focus on the scarce digits.

## Change

**Agreed** · **Exact supply** — Each restricted digit has a required total across all cream squares. A digit at an intersection counts once towards its supply while contributing to both sums. Use every required copy to finish. An unavailable digit cannot appear.

**Agreed** · **Counters** — Ring only restricted keys and show how many uses remain. Distinguish a digit excluded from the outset from one whose last copy has been placed. Entering a restricted digit spends one copy. Clearing or replacing it restores that copy.

**Agreed** · **Exhausted keys** — At zero, grey out the key and prevent further entry. Keep it tappable for inspection. Blocked input is not an entered mistake.

## Add

**Agreed** · **Find a used digit** — Tap an exhausted key to highlight all squares where that digit is currently placed. Keep the board and score unchanged. Highlight only the player’s own entries, without revealing which are correct or suggesting a destination.

**Agreed** · **Competition and reveal** — Every player receives the same grid and supply, solved independently. Show rivals’ filled-square counts without exposing entries. After the round, show the solution with the restricted digits ringed.

**Agreed** · **Example** — A grid excludes 2 and contains only one 6. A two-square sum of 7 allows 6 + 1 or 4 + 3. In the gallery example, the intersection of the 33 column and the 25 row needs the only 6. Use 4 + 3 for the 7. If the player already spent the 6, tapping its key reveals where it went. The gallery reports 12 solutions before applying the inventory and one afterwards.

## Controls

**Agreed** · **Entry** — Tap or click a cream square and enter a digit from 1 to 9. Keep the number pad, automatic selection of the next empty square in the run, Notes and Clear. Pencil notes neither consume a digit nor affect accuracy.

## Levels

| Status | Difficulty | Grid | Supply and deduction |
|---|---|---|---|
| **Agreed** | Easy | 5 × 5 | One digit is unavailable. |
| **Agreed** | Normal | 6 × 6 | One digit is unavailable and one may be used exactly once. |
| **Agreed** | Hard | 7 × 6 | Two restricted digits with one or two copies each. Fewer runs have an immediately forced combination. |
| **Agreed** | Expert | 7 × 7 | Three restricted digits. Clue combinations ignore remaining supply. Players eliminate unavailable combinations themselves. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Meet every sum, repetition and supply constraint. |
| **Agreed** | Speed | 30 | The gallery awards full credit by **Trial** 60 seconds, or **Trial** 77 seconds on Expert. |
| **Agreed** | Accuracy | 20 | Deduct 5 per rule-breaking digit entered, down to zero. |
| **Agreed** | **Total** | **200** | Finish within the full speed target without a rule-breaking entry. |

## At time or failure

**Agreed** · A repeated digit or one that makes its run’s sum impossible costs accuracy even if corrected later. A locally legal choice that later proves wrong costs only time. Notes and digit inspection stay free. At expiry, use 120 times the difference between correct and incorrect entries divided by the number of cream squares, plus up to 10 for early progress. Cap at 130.

## Open details

**Agreed** · **Generation and validation** — Use kakuroRev 4 and preserve versions 1–3 for earlier replays. Require a unique answer with the supply and at least two without it. Verify that the player can solve by logical deductions about the limited digits. Replay entries on the server. Test clearing, replacement, notes, inspection of exhausted keys, Expert clue behaviour and a human-feasible 200 for each deal.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Ranked  /  Parallel deduction with limited digits.

**Trial** · Very strong Ranked candidate, good for Rooms, excellent for Knockout and Score Attack. Ranked selection remains open.
