# Live difficulty evidence

> [Current approval register and rehearsal results](checkpoint.md) · This page records the earlier baseline.

Keep all five failing comparisons open. Do not replace the live ladder with 4.17’s historical-only proposal. No scoring, generation, time allowance, difficulty parameter, player model or assertion changed.

## Killer Sudoku

The unchanged 20-seed baseline has three failures. Great scores Normal 177.6, Hard 180.5, Expert 182.7 where each next level must drop by five. Near-perfect rises from 197.6 on Easy to 198.7 on Normal with 0.5 allowed.

I ran the current room dealer and unchanged tuning bots on seeds 20–139 for each level. On the same deals I separately solved from the givens and cages using `killerPersonSolve`, estimated time with `killerPersonSeconds` and submitted that grid to the production grader at the estimated time. These are deterministic models, not observed player times.

| Measure | Easy | Normal | Hard | Expert |
|---|---:|---:|---:|---:|
| Great mean | 182.29 | 178.36 | 178.93 | 181.85 |
| Near-perfect mean | 198.48 | 198.84 | 198.58 | 198.85 |
| Empty squares | 28 | 33 | 35 | 36 |
| Advanced deductions, mean | 0 | 0.27 | 5.31 | 8.55 |
| Estimated solve seconds | 50.40 | 60.47 | 84.23 | 99.07 |
| Full speed cutoff, seconds | 60 | 70 | 80 | 90 |
| Grid-only grade at estimated time | 190.00 | 190.00 | 184.58 | 177.99 |

All 480 cage-aware solves graded correct. The grid-only probe omits play history and does not measure all available points. The repeated Great inversions are material in the existing model. The near-perfect reversal shrinks to 0.36, inside tolerance, and varies across seed blocks. The current tool in `scripts/puzzle-fairness/kits-logic.ts` reads the solution, charges 3.5 seconds per square before skill factors and estimates advanced deductions using `sudokuLogicSolve(givens)`. That method cannot see a cage. The speed cutoffs also get more generous at higher levels.

**Recommendation** — model the current cages in the tuning player while retaining its error rates, action spacing, timeline, original seed set and all five-point guards. Measure the score effect before proposing a live change. Keep the old solver for uncaged grids. Difficulty of solving increases in the independent model, but it does not prove the Great score steps pass. No basis yet to regrade or regenerate. A change to clock bonuses would need a distinct stored scoring revision. A changed deal would need a new generator stamp and a reproduction path for current revision 2.

## Colour Flood

The original Great Hard/Expert comparison is 190.6 against 189.6. On 120 further boards per level, the unchanged player produced 198.75 / 196.93 / 190.08 / 187.12. The last drop of 2.97 still fails five. The player follows the stored solution with occasional injected mistakes. That is much stronger than discovering a route in the visible position.

I also chose moves by maximum immediate region growth, capped at the live move limit, without consulting the solution. At an illustrative 1.5 seconds per move, server means were 196.63 / 185.81 / 138.29 / 46.92. Finishes were 120 / 120 / 96 / 33 of 120. The earlier independent 40-board look-ahead probe finished 40 Hard and 27 Expert boards, median grades 180 and 166. Neither alternative is a calibrated replacement for Great.

**Recommendation** — preserve the live route and error guard, add a bounded search player as an independent measurement and compare with human data before adjusting limits. A tighter Expert cap risks making already difficult boards unreachable. Keep the 64 legacy deals and 5,856 historical grades. The 16 Easy identity failures in flood-wide remain a separate compatibility issue. No gameplay revision for diagnostic work. Version any changed cap or scoring and retain the old limit for existing deals.

## Ballpark

The unmodified ladder rerun failed one of twelve comparisons. The original elite finished at 200 on 87 / 88 / 86 / 79 boards out of 96. The Easy/Normal reversal is one board. Each new sample used the same player salt format and room dealer.

| Seeds | Easy | Normal | Hard | Expert |
|---|---:|---:|---:|---:|
| Elite at 200, 96–1055 | 888 | 876 | 861 | 854 |
| Near at 200, 96–1055 | 826 | 793 | 743 | 651 |
| Elite at 200, all 1,056 | 975 | 964 | 947 | 933 |
| Average score, all 1,056 | 169.73 | 113.01 | 75.18 | 56.36 |

The two hardest levels also have close elite rates. The larger sample restores the expected order without demonstrating a large Easy/Normal difference. The other skill profiles give independent strategy settings within the same simulator. Sampling near the score ceiling is a better explanation than a reversed difficulty ladder.

**Proposed for Joe only** — [increase Ballpark alone to 1,056 boards](ballpark-sampling.diff). Keep every original board and every threshold. The comparison would apply to the expanded sample, so a small regression confined to the first 96 could be masked. The original result is recorded above. This is separate from 4.04’s exact 3% boundary and proposed 4% miss. Neither has been applied. No production revision is indicated.
