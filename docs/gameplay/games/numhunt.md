# Ascend

| Type id | Category in the record | Stamps dealt on `main` at 591e720f |
|---|---|---|
| `numhunt` | Puzzles · Speed | `ascendRev=1` `layoutRev=1` `puzzleScoreRev=3` `speedPar=1` `tapRev=6` |

Read with [Platform rules](../platform-rules.md) and, for a puzzle, [Shared puzzle rules](../shared-puzzle-rules.md). **Agreed** and **Trial** are explained in the [README](../README.md).


**Puzzles · Speed**  
**Agreed** · 22 December 2026 · gameplay decision

## Objective

**Agreed** · Tap the numbers on the board in order before time runs out. Scan ahead and remember upcoming positions while watching the shuffle countdown. The order stays fixed for the round. Easy, Normal and Hard run from lowest to highest. Expert retains the [existing highest-first setting](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/lib/levels/speedLevels.ts).

## Keep

**Agreed** · **Numbers** — Easy uses 1 through 16. On Normal, Hard and Expert, the [number generator](https://github.com/Joefed98/brain-blitz-duel/blob/591e720f8125e1834546bd2dae8d347b817a8e2f/src/puzzles/numberHunt.tsx) selects distinct numbers from 10 to 99. Follow the order of the values present. Gaps between numbers are expected.

**Agreed** · **Shuffles** — Show the countdown as a dial at the top, with an arrow for the order: up for lowest first, down for highest first. The same numbers move to new positions at fixed intervals. All players get the same numbers, starting positions, subsequent layouts and shuffle timings.

## Cut

**Agreed** · Remove the separate Flow streak score and the speed deduction for wrong taps. Omit choosing either end of the sequence, neighbour-only jumps and movement-distance scoring. Keep one clear target at a time without showing the next answer.

## Change

**Agreed** · A wrong tap costs five accuracy points once. Keep the timed race intact. Protect players from registering an unintended selection while numbers are moving during a shuffle.

## Add

**Agreed** · **Expert instructions** — Display “Highest to Lowest” clearly before the round starts. Use this wording in place of the generic ascending instruction on Expert. The order never changes mid-round, even when the positions shuffle.

**Agreed** · **Progress and feedback** — Show rivals’ completed counts without revealing their next targets. Give consecutive correct taps clear visual and audio feedback without awarding streak points.

**Agreed** · **Expert rationale** — The change of direction asks players coming from the other levels to switch their usual search habit. It adds variety. The larger field and frequent shuffles provide the lasting challenge. For example, if the three largest values are 98, 94 and 91, tap them in that order. The direction stays the same after a shuffle.

## Controls

**Agreed** · Tap or click the next number in the required order. Correctly tapped numbers turn gold and remain on the board. Ignore taps on completed numbers. Finish when all numbers are gold.

## Levels

| Status | Level | Numbers | Order | Reshuffle | Current clock |
|---|---|---:|---|---|---:|
| **Agreed** | Easy | 16 | Lowest first | None | 60 s |
| **Agreed** | Normal | 24 | Lowest first | Every 15 s | 60 s |
| **Agreed** | Hard | 32 | Lowest first | Every 10 s | 42 s |
| **Agreed** | Expert | 40 | Highest first | Every 8 s | 55 s |

## Scoring

| Status | Component | Maximum | Rule |
|---|---|---:|---|
| **Agreed** | Completion | 150 | Tap every number in order within the level clock. |
| **Agreed** | Speed | 30 | Reward earlier completion. Wrong taps do not reduce this component directly. |
| **Agreed** | Accuracy | 20 | Deduct 5 per wrong tap down to zero. Tapping a gold number is free. |
| **Agreed** | **Total** | **200** | Finish within the full speed target without a wrong tap. |

## At time or failure

**Agreed** · Four wrong taps exhaust the accuracy bonus. Play continues. Verify the unfinished scoring and level-specific speed thresholds in tuning.

## Open details

**Agreed** · **Validation** — Check that “Highest to Lowest” appears before play on Expert and that no conflicting ascending example is shown. Test taps spanning shuffles, ignored taps on completed numbers, and identical grading on phone and desktop. Use a fresh scoring version, preserve older replays and verify a human-feasible 200 on every deal.

## Next batch: lit rows (`ascendRev` 3)

> **Next batch** · 26 December 2026 · Joe agreed the direction after the roster review (branch `codex/roster-review-dec26`, `docs/design/roster-review-dec26/README.md`); the numbers below are Trial until Joe has played them on his phone. Older rounds keep their own stamp's rules (`scripts/puzzles-a-check.ts`).

**Trial** · **What moves** — The board never reshuffles as a whole. From the moment one slide lands, the rows that go next are lit with arrows. On the slide each unclaimed number in a lit row takes the place of the next unclaimed number along the arrows; the last goes round to the other end. Gold numbers stand still, so what has been found changes where the rest land.

**Trial** · **A tap on a number that has only just moved** counts for nothing for 0.35 s, right or wrong. Every other rule, and the 150 + 30 + 20, is `ascendRev` 2's.

| Status | Level | Numbers | Rows that slide | Every | Clock | Full speed by |
|---|---|---:|---|---:|---:|---:|
| **Trial** | Easy | 16 | None | – | 40 s (was 60) | 15 s |
| **Trial** | Normal | 24 | 2 of 6, then 3 | 5 s | 45 s (was 60) | 30 s (was 40) |
| **Trial** | Hard | 32 | 3 of 7, then 4 | 4 s | 42 s | 33 s (was 34) |
| **Trial** | Expert | 40 | 4 of 8, then 5 | 4 s | 55 s | 51 s (was 52) |

Numbers in `src/lib/duel/ascendRows.ts`.

## Mode fit

**Trial** · **Ranked** · Strong  /  **Best fit** · Knockout  /  Parallel number search.

**Trial** · Strong candidate for Ranked, excellent for Rooms, Knockout and Score Attack. Ranked selection remains open.
