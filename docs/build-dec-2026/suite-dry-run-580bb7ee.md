# Full suite dry run, second pass on the newer head

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22` at `580bb7ee`. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 0 of 53 parts complete. So far 2 check entries: 0 pass, 2 fail, 0 timeout.**

## This pass

Head `580bb7ee`. It changed 1152 files outside `docs/` since `cc1efa80`, and by the import closure and file mentions 1290 of the 1294 entries read a changed file, so this is effectively a full second run. No dependency changes.

Order: first the entries that failed on `cc1efa80` and the checks that are new on this head, then every other entry, part by part. The theme and no-wrap checks are split differently here (96 and 126 parts), so their part numbers do not match the first page. If the head moves again, this pass stays on `580bb7ee`.

The first page, for `cc1efa80`, is [suite-dry-run.md](suite-dry-run.md).


## Failures and timeouts

"In batch health" says whether `docs/batch-health-dec24.md` (as it stands in the head tested) already lists the check.

| Part | Check | Result | Time | First failing line | Reading | In batch health | On cc1efa80 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| b | arcade-batch1-check.ts | fail | 5 s | AssertionError: Spacewalk intro states crossing, the no-stop streak, up to its maximum (crossRev 11) | not read yet | no | same first line |
| b | arcade-batch3-check.ts | fail | 3 s | AssertionError: new rounds are stamped with the score-band revisions (the batch-3 rules plus the Oct 2026 bands; Tuning A then Tuning C for Wavefront and Grappler, Wavefront's wavRev 11, Fission's burstRev 9 and Breaker' [more] | not read yet | no | same first line |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| arcade-batch1-check.ts | b | fail | 5 s |
| arcade-batch3-check.ts | b | fail | 3 s |

## Every check by name

### a (0 of 46 run)

### b (2 of 64 run, 2 entries, 0.1 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-batch1-check.ts | fail | 5.5 s |
| arcade-batch3-check.ts | fail | 3.0 s |

### c (0 of 58 run)

### d (0 of 49 run)

### e (0 of 116 run)

### f (0 of 46 run)

### g (0 of 575 run)

### play1 (0 of 2 run)

### play2 (0 of 2 run)

### play3 (0 of 4 run)

### play4 (0 of 2 run)

### play5 (0 of 3 run)

### play6 (0 of 5 run)

### play7 (0 of 4 run)

### play8 (0 of 4 run)

### play9 (0 of 4 run)

### play10 (0 of 4 run)

### play11 (0 of 4 run)

### play12 (0 of 4 run)

### play13 (0 of 5 run)

### play14 (0 of 5 run)

### play15 (0 of 7 run)

### play17 (0 of 8 run)

### play18 (0 of 6 run)

### play19 (0 of 4 run)

### play20 (0 of 6 run)

### play21 (0 of 30 run)

### play22 (0 of 5 run)

### play23 (0 of 5 run)

### play24 (0 of 5 run)

### play25 (0 of 4 run)

### play26 (0 of 9 run)

### play27 (0 of 4 run)

### play28 (0 of 6 run)

### play29 (0 of 1 run)

### play-page-1 (0 of 6 run)

### play-theme-1 (0 of 12 run)

### play-theme-2 (0 of 12 run)

### play-theme-3 (0 of 12 run)

### play-theme-4 (0 of 12 run)

### play-theme-5 (0 of 12 run)

### play-theme-6 (0 of 12 run)

### play-theme-7 (0 of 12 run)

### play-theme-8 (0 of 12 run)

### play-nowrap-1 (0 of 14 run)

### play-nowrap-2 (0 of 14 run)

### play-nowrap-3 (0 of 14 run)

### play-nowrap-4 (0 of 14 run)

### play-nowrap-5 (0 of 14 run)

### play-nowrap-6 (0 of 14 run)

### play-nowrap-7 (0 of 14 run)

### play-nowrap-8 (0 of 14 run)

### play-nowrap-9 (0 of 14 run)
