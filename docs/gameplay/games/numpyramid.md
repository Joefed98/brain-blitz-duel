# Integer Pyramid

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `numpyramid` | Puzzles · Number | `depthRev=3` `puzzleScoreRev=3` `speedPar=1` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Number**  
**Agreed** · 22 December 2026 · delegated review adopted

## Objective

**Agreed** · Each brick equals the sum of the two beneath it. Use information from one pyramid to settle a gap in its twin.

## Keep

**Agreed** · Keep the stone trays, decoys, fixed givens, gold seams and red contradictions. Allow free editing until Check.

## Cut

**Agreed** · Drop blind skipping between unrelated boards. Avoid making players carry a mystery tile into a board they have never seen.

## Change

**Trial** · **Version to test** — At 375 px show a 5-row pyramid with its 4-row twin. Check whether the shared sum is legible without repeated zooming.

**Agreed** · A marked pair of bricks is one stone, spent once and displayed twice. Mark its source tray so the two views never compete for it. Clearing either releases it once. If 4 plus the shared stone makes 7 on the left, use 3 on the right even if 6 works locally.

**Agreed** · **Fallback** — Enlarge one pyramid at a time, keep the linked value visible and switch with one tap. If this still requires memorising the hidden board, return to independent boards with decoys.

## Add

**Agreed** · Show both sets of givens from the outset, visibly link the two bricks and show rivals completed pairs. A failed Check flags contradictions without revealing correct stones.

## Controls

**Trial** · 120 seconds. Play four pyramids as two pairs. Drag stones, swap two entries or double-tap to return one. Both pyramids show alike; tap the arrows to enlarge one, and tap the smaller one to swap them. Check is the only button; there is no Undo.

## Levels

| Status | Difficulty | What changes |
|---|---|---|
| **Trial** | Easy | Two four-row twins per pair, one side forces the link |
| **Trial** | Normal | A five-row and a four-row pyramid with one shared brick |
| **Trial** | Hard | Two links with deductions in both directions |
| **Trial** | Expert | Two links plus one common tray per pair, including decoys |

## Scoring

**Trial** · 150 for both pairs, 30 for time and 20 less 5 per failed pair Check. Edits are free. Count one failure even if one stone breaks several sums.

## At time or failure

**Agreed** · Use verified correct non-given stones across both pairs. Count a linked stone once. Give no credit twice for moving a stone between boards.

## Open details

**Agreed** · The levels and scoring describe the version under test. If the fallback is needed, review any measures that depend on the removed mechanic.

**Agreed** · Prove a unique joint answer, with at least one side ambiguous alone from Normal. Check repeated tile values and both phone orientations.

## Next batch: one linked pair (`depthRev` 5)

> **Next batch** · 26 December 2026 · Joe agreed the direction after the roster review (branch `codex/roster-review-dec26`, `docs/design/roster-review-dec26/README.md`); the numbers below are Trial until Joe has played them on his phone. Older rounds keep their own stamp's rules (`scripts/puzzles-a-check.ts`).

**Trial** · One pair of pyramids in place of two, 70 seconds in place of 120. Both stand at full size all round: there is nothing to enlarge.

**Trial** · A shared stone shows in **both** pyramids the moment it is held over either one, before it is let go.

**Trial** · From Normal up there are two links, and each pyramid settles the one the other needs, so the pair can't be done one pyramid at a time.

| Status | Level | Links | Empty bricks besides the links | Spare stones | Full speed by |
|---|---|---:|---:|---:|---:|
| **Trial** | Easy | 1 | 8 | 0 | 40 s |
| **Trial** | Normal | 2 | 12 | 2 | 45 s |
| **Trial** | Hard | 2 | 14 | 2 | 50 s |
| **Trial** | Expert | 2, one shared tray | 14 | 3 | 50 s |

The score is `depthRev` 4's: 150, 30 for speed, 20 less 5 a failed Check. Numbers in `src/lib/duel/pyramidPairs.ts`.

## Mode fit

**Trial** · **Ranked** · Candidate  /  **Best fit** · Knockout  /  Parallel paired deductions.
