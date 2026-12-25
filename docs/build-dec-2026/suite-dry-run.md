# Full suite dry run, 25 December 2026

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22` at `cc1efa80`. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 0 of 53 parts finished. So far 6 check entries: 6 pass, 0 fail, 0 timeout.**

## This pass

One clean pass of every part on `cc1efa80`. The batch head moved several times during the first attempt (`6809c090` to `010f081b`) and then to `cc1efa80` (about 2,700 files, new parts play26 to play29 and play-page-1), so every part's files had changed. The results from the earlier heads, with their readings, are in `suite-dry-run-earlier-heads.md`; none of them is counted below. That attempt never finished: theme part 8, no-wrap parts 2 to 9 and its re-runs did not run.

If the head moves again, this pass stays on `cc1efa80` and only the parts whose files changed are re-run afterwards.

## How it was run

* This container: 4 cores, 15 GB, Linux, PostgreSQL 16, `CI=true`, the workflow's `NODE_OPTIONS`, the CI arcade baseline, one part at a time in a separate clean worktree that is reset before each part.
* Differences from Joe's laptop: Playwright 1.64 wants Chromium build 1248, which can't be downloaded here, so the pre-installed build 1243 was linked in its place. The sandbox has no route to the live database. `BUN_OPTIONS=--smol` (set by this sandbox's shell) was unset.
* Dependencies: the documented registry workaround; `git diff -- bun.lock` empty afterwards.
* The three optional checks are left out, as in CI.
* Wider than `full-suite-local`: parts a to g (the push checks) are run as well as the browser parts.
* Times are this machine's, not the laptop's.


## Failures and timeouts

None so far.

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| arcade-batch5-check.ts | a | pass | 20 s |
| bastion-levels-check.ts | a | pass | 13 s |
| arcade-slice-bubble-beat-check.ts | a | pass | 7 s |
| bomb-v3-check.ts | a | pass | 4 s |
| bubble-rev4-check.ts | a | pass | 1 s |
| arcade-input-check.ts | a | pass | 1 s |

## Every check by name

### a (running, 6 entries, 0.8 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-batch5-check.ts | pass | 19.8 s |
| arcade-input-check.ts | pass | 1.0 s |
| arcade-slice-bubble-beat-check.ts | pass | 7.4 s |
| bastion-levels-check.ts | pass | 13.4 s |
| bomb-v3-check.ts | pass | 4.4 s |
| bubble-rev4-check.ts | pass | 1.1 s |

### b (not started)

### c (not started)

### d (not started)

### e (not started)

### f (not started)

### g (not started)

### play1 (not started)

### play2 (not started)

### play3 (not started)

### play4 (not started)

### play5 (not started)

### play6 (not started)

### play7 (not started)

### play8 (not started)

### play9 (not started)

### play10 (not started)

### play11 (not started)

### play12 (not started)

### play13 (not started)

### play14 (not started)

### play15 (not started)

### play17 (not started)

### play18 (not started)

### play19 (not started)

### play20 (not started)

### play21 (not started)

### play22 (not started)

### play23 (not started)

### play24 (not started)

### play25 (not started)

### play26 (not started)

### play27 (not started)

### play28 (not started)

### play29 (not started)

### play-page-1 (not started)

### play-theme-1 (not started)

### play-theme-2 (not started)

### play-theme-3 (not started)

### play-theme-4 (not started)

### play-theme-5 (not started)

### play-theme-6 (not started)

### play-theme-7 (not started)

### play-theme-8 (not started)

### play-nowrap-1 (not started)

### play-nowrap-2 (not started)

### play-nowrap-3 (not started)

### play-nowrap-4 (not started)

### play-nowrap-5 (not started)

### play-nowrap-6 (not started)

### play-nowrap-7 (not started)

### play-nowrap-8 (not started)

### play-nowrap-9 (not started)
