# Current difficulty evidence

Same [players](../players.ts), seed indices 140–199 in place of 0–139, one 60-board block per level. Estimates in points with percentile 95% intervals from 10,000 resamples of paired seed indices within each contrast (Python Random 54). Exploratory, no multiple testing adjustment. Great drops must reach 1, 5 and 5. Near Normal minus Easy must stay at or below 0.5. All original checks remain in [the proposed additive patch](difficulty.diff).

| Game and player | E−N | N−H | H−X | Near N−E | Near Expert finishes | Near best tenth |
|---|---|---|---|---|---|---|
| sudoku original | 1.00 [-1.47, 3.47] | 1.28 [-1.45, 3.97] | -4.78 [-8.28, -1.35] | 0.15 [-0.47, 0.80] | 60/60 | 200 |
| sudoku independent | 6.90 [4.32, 9.92] | 62.67 [56.58, 68.47] | 22.50 [16.62, 28.75] | -0.80 [-1.33, -0.28] | 56/60 | 189.17 |
| flood original | 1.50 [0.12, 2.97] | 6.63 [4.13, 9.18] | 5.65 [2.27, 9.17] | -0.55 [-1.32, 0.20] | 60/60 | 200 |
| flood independent | 6.38 [4.57, 8.25] | 19.97 [14.48, 27.52] | 92.20 [70.35, 113.55] | -5.27 [-6.90, -3.68] | 36/60 | 189 |

The original 20-board live check failed four guards out of 56. Killer Sudoku Great scored 180.4 / 177.6 / 180.5 / 182.7 and Near rose from 197.6 to 198.7. Flood Great fell only from 190.6 to 189.6.

Killer Sudoku still shows an Expert inversion with the uncaged strategy. The cage-aware player solves the board independently and times the same input path. At nine seconds per deduction or trial, Great finished 9/60 Hard and 0/60 Expert. At four and eight seconds it finished 45 and 18 respectively. The scoring gradient depends strongly on assumed human timing. Validate against timed human completions by level before choosing a model.

Flood’s original H−X drop was 2.96 on the earlier 120 boards. The independent bounded search collapses from 59/60 Great finishes to 27/60 and misses the 75% Near finish floor. Retain the current player and use this second strategy as a stress test. Do not select a passing sample or a preferred bot after observing the outcomes.

Proposed gate design: retain every original live seed and threshold, report the separate fixed holdout and both strategies, and repeat all eight guards per older board family with pins restored in finally. Retain Near slack at every adjacent step and Expert best tenth ≥185. Lock any revised player and its timing against measured play before testing on fresh unseen seeds. If human results confirm inversion, seek separate versioned generation approval and keep old stamps replayable. No live difficulty relief is proposed.
