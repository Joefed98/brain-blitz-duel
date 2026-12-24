# Lamplighter

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `lightup` | Puzzles · Logic | `depthRev=2` `notesRev=1` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Logic**  
**Agreed** · 21 December 2026 · gameplay decision

## Objective

**Agreed** · Illuminate every open square, satisfy every numbered wall and avoid shining light onto another lamp. Decide where to place bulbs, which brackets to leave empty and how to orient the corner lamps. The [corner-lamp rules](https://github.com/Joefed98/brain-blitz-duel/blob/6e0f8b9454ac0a0b2fa64b2839ab62542859aaa9/docs/mockups/puzzle-twists-dec-2026/lightup/README.md) apply with Joe’s clarification on penalty-free notes below.

## Keep

**Agreed** · **Ordinary bulbs** — A bulb lights its own square and shines along its row and column in all four directions up to a wall. A wall’s number is the exact count of lamps immediately above, below, left or right of it. Corner lamps count regardless of their facing.

**Agreed** · **Feedback** — Retain the raised walls, warm amber light, ticks for satisfied clues and count of squares still dark near the finish. Keep early deductions around walls marked 0 or 4 where appropriate.

## Cut

**Agreed** · Keep the core deduction rules. Leave mirrors, bouncing beams and limited shots to Lightbender. Lamplighter scores accuracy without a separate minimum-bulb bonus.

## Change

**Agreed** · **Brackets** — Mark special squares with four corner ticks. A lamp placed there lights two adjacent directions. Its hood blocks incoming light on the two dark sides. Light entering an exposed side or reaching an ordinary bulb causes a clash. A bracket can remain empty if another lamp lights it.

**Agreed** · **Six taps on a bracket** — The first lamp faces up and left. Subsequent taps cycle through up and right, down and right, down and left, dot, then empty. No long press is needed.

**Agreed** · **Free notes** — On an ordinary square, immediately changing a bulb to a dot is free. On a bracket, tapping through all four orientations to a dot without interacting with any other square is also free. Turning a lamp never costs accuracy. Evaluate its facing for the solution and at expiry.

## Add

**Agreed** · Show the two lit directions with arrows and distinguish the two covered sides. Highlight clashing lamps in red as the player turns or places them.

**Agreed** · Give all competitors the same field. Show rivals’ percentage of squares lit without disclosing lamp positions. Reveal the solution after play with each corner lamp’s direction visible.

**Agreed** · **Example** — A wall marked 2 requires a lamp to the right of a bracket in the same row. Point the corner lamp up and right and the two lamps clash. Turn it up and left so the hood blocks incoming light from the right. Both lamps can stay and the left side gains coverage.

## Controls

**Agreed** · Tap or click an ordinary open square to cycle through bulb, dot and empty. A dot is a note that the player intends to leave the square free of lamps. It admits light and scores nothing. Keep the existing level clocks.

## Levels

| Status | Difficulty | Grid | Challenge |
|---|---|---|---|
| **Agreed** | Easy | 9 × 6 | One bracket with no numbered wall beside it. Most walls have clues. |
| **Agreed** | Normal | 9 × 10 | Two brackets. A lamp required by a numbered wall in the same row or column determines each facing. |
| **Agreed** | Hard | 9 × 11 | Three brackets. One must remain empty. |
| **Agreed** | Expert | 9 × 12 | Three brackets, fewer numbered walls and a bracket beside a numbered wall. The player must consider both the adjacent lamp count and the direction of illumination. |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Light every open square with all counts satisfied and no clashes. |
| **Agreed** | Speed | 30 | Full credit within **Trial** 45 seconds on Easy and Normal, 63 on Hard and 78 on Expert. |
| **Agreed** | Accuracy | 20 | Deduct 5 per distinct wrong lamp square used, down to zero. Apply both free note rules. |
| **Agreed** | **Total** | **200** | Solve within the level's full-speed time with no chargeable wrong placements. |

## At time or failure

**Agreed** · A wrong lamp still costs accuracy after removal unless the player used the uninterrupted note sequence. Repeating the same wrong square cannot multiply its penalty. A correct lamp position with a temporary wrong facing incurs no placement penalty. An unfinished board earns 120 times the fraction of required lamps correct, including direction, plus up to 10 for early progress, less 5 per other lamp still present. Cap at 130.

## Open details

**Agreed** · **Generation and validation** — Use lampRev 1 and retain earlier depthRev 2 scoring and replays. Prove exactly one solution including lamp orientations, treating dots as empty. Replacing brackets with ordinary squares must yield either no solution or multiple solutions. Check each deal for human difficulty and an achievable 200. Verify server replay of the tap sequence, including uninterrupted note entry, interrupted notes, repeated placements and last-second changes of facing.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Knockout  /  Parallel lamp placement.

**Trial** · Strong Ranked candidate, good for Rooms, excellent for Knockout and Score Attack. Ranked selection remains open.
