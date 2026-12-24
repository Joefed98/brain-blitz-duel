# Full suite dry run, 24 December 2026

Report only: no code changed. Head tested: `claude/gameplay-batch-dec22` at `6809c090` (Merge #858, looks foundations). Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 0 of 48 parts finished. So far 25 check entries: 18 pass, 7 fail, 0 timeout.**

## How it was run

* This container: 4 cores, 15 GB, Linux, PostgreSQL 16, `CI=true`, the workflow's `NODE_OPTIONS`, the CI arcade baseline, one part at a time in a separate clean worktree that is reset before each part.
* Differences from Joe's laptop: Playwright 1.64 wants Chromium build 1248, which can't be downloaded here, so the pre-installed build 1243 was linked in its place. The sandbox has no route to the live database. `BUN_OPTIONS=--smol` (set by this sandbox's shell) was unset.
* Dependencies: the documented registry workaround; `git diff -- bun.lock` empty afterwards.
* The three optional checks are left out, as in CI.
* Wider than `full-suite-local`: parts a to g (the push checks) are run as well as the browser parts.
* Times are this machine's, not the laptop's.


## Failures and timeouts

"In batch health" says whether `docs/batch-health-dec24.md` (on the unmerged branch `claude/batch-health-dec24`, `b38fab37`; it is not in the head tested) already lists the check.

| Part | Check | Result | Time | First failing line | Reading | In batch health |
| --- | --- | --- | --- | --- | --- | --- |
| a | cards-levels-order-check.ts | fail | 18 s | TypeError: undefined is not an object (evaluating 'c of lay.coverers[slot]') | Check tool fault: its Mahjong bot (scripts/cards-human-limits.ts) calls mahjongLayoutOf without the deal's rev, so a turtle-layout deal (mahjongRev 6) gets the wrong layout and crashes. Game code not shown to be at fault. | no |
| a | flip-deal-check.ts | fail | 66 s | FAIL flip-deal-check: 2 of 54 checks failed | Stale stamp name: names Roofbound flipRev 13; rooms deal 16. | fixed there, not in this head |
| a | ink-v14-check.ts | fail | 35 s | ✗ with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures) | Stale stamp name: expects inkRev 16 (D6); a newer ink stamp (INK_REV_FLEX) is dealt. | still failing there |
| a | logic-1-steps-check.ts | fail | 111 s | FAIL sudoku: Hard (180.5) is at least 5 below Normal (177.6) for the great bot | Level-balance assertions: bot averages for Sudoku and Colour Flood are no longer 5 points apart between levels. Either the check is stale after the 22 Dec Logic build or the levels need tuning; needs Joe's decision. | no |
| a | puzzle-input-tuning-check.tsx | fail | 2 s | AssertionError: false == true | Line 117: a live Undo/Reset button (Exact or Lights Out) no longer has the puzzle-secondary-control class. Stale check after a redesign, or a lost style: not confirmed. | no |
| a | reveal-marker-check.ts | fail | 0 s | AssertionError: Hover live crash artwork preserved: rgba(255,59,92,0.2) | Hover's live picture no longer draws the crash colour the check wants; likely stale after the hoverRev 16 picture (22 Dec). Not confirmed. | no |
| a | room-practice-parity-check.tsx | fail | 2 s | AssertionError: The input did not match the regular expression /<GameLayout/. Input: | not read yet | no |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| logic-1-steps-check.ts | a | fail | 111 s |
| freekick-layered-check.ts | a | pass | 97 s |
| flip-deal-check.ts | a | fail | 66 s |
| number-levels-checkout-kakuro-check.ts | a | pass | 57 s |
| ink-v14-check.ts | a | fail | 35 s |
| puzzle-polish-nov-check.ts | a | pass | 28 s |
| curling-overhaul-check.ts | a | pass | 21 s |
| laser-log-check.tsx | a | pass | 19 s |
| cards-levels-order-check.ts | a | fail | 18 s |
| arcade-batch5-check.ts | a | pass | 17 s |

## Every check by name

### a (running, 25 entries, 9.1 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-batch5-check.ts | pass | 17.1 s |
| arcade-input-check.ts | pass | 0.9 s |
| arcade-slice-bubble-beat-check.ts | pass | 7.9 s |
| bastion-levels-check.ts | pass | 12.5 s |
| bomb-v3-check.ts | pass | 3.8 s |
| bubble-rev4-check.ts | pass | 0.7 s |
| cards-levels-order-check.ts | fail | 17.8 s |
| curling-overhaul-check.ts | pass | 21.3 s |
| difficulty-check.ts | pass | 9.4 s |
| flip-deal-check.ts | fail | 65.6 s |
| freekick-layered-check.ts | pass | 97.3 s |
| ink-v14-check.ts | fail | 35.1 s |
| intro-demo-check.ts | pass | 2.2 s |
| laser-log-check.tsx | pass | 19.3 s |
| letterwheel-check.ts | pass | 14.4 s |
| logic-1-steps-check.ts | fail | 110.8 s |
| number-levels-checkout-kakuro-check.ts | pass | 57.0 s |
| orbit-checkpoint-check.ts | pass | 7.7 s |
| puzzle-input-tuning-check.tsx | fail | 2.2 s |
| puzzle-polish-nov-check.ts | pass | 27.6 s |
| reveal-marker-check.ts | fail | 0.3 s |
| room-late-run-check.ts | pass | 11.0 s |
| room-moments-check.ts | pass | 0.3 s |
| room-practice-parity-check.tsx | fail | 1.7 s |
| six-game-scoring-check.ts | pass | 4.8 s |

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
