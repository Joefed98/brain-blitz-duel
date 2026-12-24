# Full suite dry run, 24 December 2026

Report only: no code changed. Head tested: `claude/gameplay-batch-dec22`: parts a and b at `8bfc4c21` (Merge #900), part c onwards at `dd40e106`. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 2 of 48 parts finished. So far 108 check entries: 87 pass, 20 fail, 1 timeout.**

## The head moved

The run began at `6809c090`. While parts a to c were running, about 30 merges landed (all the looks branches, batch health, rooms scoring, server cost and more: over 2,600 files). Every part reads files that changed, so that run was stopped and the whole suite restarted at `8bfc4c21`. Nothing from the old head is counted below.

It moved again to `dd40e106` when parts a and b had finished (26 files: check lines, the batch health page, `vertigoSteer.ts`, `heldDevice.ts`, `roomScoring.server.ts`). Part c was restarted on it, and the 71 entries of parts a and b that read a changed file are re-run at the end; until then their results are from `8bfc4c21`.

## How it was run

* This container: 4 cores, 15 GB, Linux, PostgreSQL 16, `CI=true`, the workflow's `NODE_OPTIONS`, the CI arcade baseline, one part at a time in a separate clean worktree that is reset before each part.
* Differences from Joe's laptop: Playwright 1.64 wants Chromium build 1248, which can't be downloaded here, so the pre-installed build 1243 was linked in its place. The sandbox has no route to the live database. `BUN_OPTIONS=--smol` (set by this sandbox's shell) was unset.
* Dependencies: the documented registry workaround; `git diff -- bun.lock` empty afterwards.
* The three optional checks are left out, as in CI.
* Wider than `full-suite-local`: parts a to g (the push checks) are run as well as the browser parts.
* Times are this machine's, not the laptop's.


## Failures and timeouts

"In batch health" says whether `docs/batch-health-dec24.md` (as it stands in the head tested) already lists the check.

| Part | Check | Result | Time | First failing line | Reading | In batch health |
| --- | --- | --- | --- | --- | --- | --- |
| a | cards-levels-order-check.ts | fail | 16 s | TypeError: undefined is not an object (evaluating 'c of lay.coverers[slot]') | Check tool fault: its Mahjong bot (scripts/cards-human-limits.ts:60) calls mahjongLayoutOf without the deal's rev, so a turtle-layout deal gets the wrong layout and crashes. Game code not shown to be at fault. | no |
| a | ink-v14-check.ts | fail | 36 s | ✗ with inkRev 15's pin off, rooms deal inkRev 16 (D6: inkRev 15's world on each level's own figures) | Stale stamp name (inkRev 16; a newer one is dealt). The check was edited in dd40e106: re-run pending. | listed there as fixed |
| a | logic-1-steps-check.ts | fail | 70 s | FAIL sudoku: Hard (180.5) is at least 5 below Normal (177.6) for the great bot | Level balance: bot averages for Sudoku and Colour Flood are not 5 points apart between levels. Stale after the Logic build, or the levels need tuning; needs Joe. | no |
| a | puzzle-input-tuning-check.tsx | fail | 2 s | AssertionError: undefined == true | Line 115: a live Undo/Reset button (Exact or Lights Out) no longer matches what the check wants (its icon or class). Likely stale after a looks redesign; not confirmed. | no |
| a | reveal-marker-check.ts | fail | 0 s | AssertionError: Hover live crash artwork preserved: rgba(255,59,92,0.2) | Hover's live picture no longer draws the crash colour the check wants; likely stale after a newer Hover picture. Not confirmed. | no |
| a | room-practice-parity-check.tsx | fail | 2 s | AssertionError: The input did not match the regular expression /<GameLayout/. Input: | Source-text check: expects '<GameLayout' in a screen that no longer contains it. Likely stale after a looks or app-screens rebuild. | no |
| a | logic-levels-check.ts@1/4 | fail | 43 s | FAIL trail easy: the count and "to go" follow the board's own blanks: The input did not match the regular expression /const toFill = data \? trToFill\(data\.givens\)/. Input: | Source-text check: expects a line of Trail's count code that has changed. Likely stale after Logic's looks; not confirmed. | no |
| a | arcade-room-schedule-check.ts@1/3 | fail | 1 s | error: rooms deal flipRev 16, not 13 | Stale stamp name: its helper (scripts/x200/flip.ts) wants Roofbound flipRev 13; rooms deal 16. | no |
| a | arcade-self-replay-check.ts@1/4 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Ran past the 300 s limit while still passing entries: too slow for one part on this machine, not an assertion failure. | no |
| a | depth-topup-check.ts@1/2 | fail | 55 s | ✗ sudoku (fresh seeds): near-perfect median 150–165 (148) | Balance line: near-perfect Sudoku median 148, wanted 150 to 165. Real shortfall against the bar or a stale bar; needs Joe. | no |
| b | arcade-batch1-check.ts | fail | 7 s | AssertionError: Spacewalk intro states crossing, the no-stop streak, up to its maximum (crossRev 11) | Spacewalk's intro lines differ from what the check expects for crossRev 11: stale stamp or wording. | no |
| b | arcade-batch3-check.ts | fail | 3 s | AssertionError: new rounds are stamped with the score-band revisions (the batch-3 rules plus the Oct 2026 bands; Tuning A then Tuning C for Wavefront and Grappler, Wavefront's wavRev 11, Fission's burstRev 9 and Breaker' [more] | Expects older score-band stamps than rooms now deal: stale stamp list. | no |
| b | arcade-tuning-e-check.ts | fail | 34 s | FAIL: 2 of 864 Tuning E checks | High Rise: intro and help lines name an older skylineRev (13; 15 is dealt): stale stamp. | no |
| b | arcade-tuning-g3-check.ts | fail | 13 s | FAIL arcade-tuning-g3: 13 of 1463 checks failed | Stale stamp name: wants Grappler swingRev 19; rooms deal a newer one. | no |
| b | pattern-overhaul-flow-levels-check.ts | fail | 18 s | FAIL easy #1: flowRev 3 | Flow deals no longer match flowRev 3's levels (27 assertions): a newer stamp is dealt and the check does not pin it. Likely stale pin; not confirmed. | no |
| b | pattern-overhaul-gravity-levels-check.ts | fail | 27 s | FAIL Normal seed 3 (room): the deal differs from the one before the levels | Normal deals differ from the ones before the levels: likely a missing deal pin after a newer stamp. Not confirmed. | no |
| b | pattern-overhaul-unblock-levels-check.ts | fail | 16 s | FAIL easy: unblockRev 5, par 9, minimum 9 | Unblock deals are no longer unblockRev 5's level banks (18 assertions): newer stamp dealt, or the lot drawing changed. Not confirmed. | no |
| b | replay-access-check.ts | fail | 0 s | FAIL: 4 of 70 replay access checks | 4 of 70: loadRoundReplay is refused in states where the check expects it. Could be a real fault or a rule change (rooms or server merges); worth reading first. | no |
| b | retro-overhaul-check.ts | fail | 94 s | ✗ breaker: its renderer draws text (0 draws seen) | Six redrawn Retro games draw no text on canvas, as the looks signed. The check's line was changed in dd40e106: re-run pending. | listed there as fixed |
| b | wavefront-phone-check.ts | fail | 11 s | ✗ practice's definition deals wavRev 16 (wavRev 15 with the wider formation) | Stale stamp name (wavRev 16 and 17; newer ones are dealt). | no |
| b | deal-identity-check.ts@1/4 | fail | 171 s | FAIL live: every deal identical to main (72 differ) | Compares every deal with origin/main, and the batch re-stamps games, so differences are expected until main catches up. Also check scripts/deal-identity-lib.ts (changed in dd40e106): re-run pending. | listed there as fixed |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| arcade-self-replay-check.ts@1/4 | a | timeout | 300 s |
| arcade-fx-check.ts@2/3 | b | pass | 256 s |
| arcade-self-replay-check.ts@2/4 | b | pass | 247 s |
| deal-identity-check.ts@1/4 | b | fail | 171 s |
| pool-levels-check.ts | b | pass | 161 s |
| logic-dec22-check.ts@1/4 | a | pass | 131 s |
| ink-levels-check.ts | b | pass | 113 s |
| freekick-layered-check.ts | a | pass | 97 s |
| retro-overhaul-check.ts | b | fail | 94 s |
| sound-review-fixes-check.ts | b | pass | 92 s |

## Every check by name

### a (finished, 45 entries, 25.6 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-batch5-check.ts | pass | 16.3 s |
| arcade-input-check.ts | pass | 1.0 s |
| arcade-slice-bubble-beat-check.ts | pass | 7.6 s |
| bastion-levels-check.ts | pass | 12.2 s |
| bomb-v3-check.ts | pass | 3.9 s |
| bubble-rev4-check.ts | pass | 0.8 s |
| cards-levels-order-check.ts | fail | 16.4 s |
| curling-overhaul-check.ts | pass | 20.5 s |
| difficulty-check.ts | pass | 8.7 s |
| flip-deal-check.ts | pass | 66.9 s |
| freekick-layered-check.ts | pass | 97.3 s |
| ink-v14-check.ts | fail | 36.2 s |
| intro-demo-check.ts | pass | 2.4 s |
| laser-log-check.tsx | pass | 16.6 s |
| letterwheel-check.ts | pass | 13.8 s |
| logic-1-steps-check.ts | fail | 70.2 s |
| number-levels-checkout-kakuro-check.ts | pass | 57.1 s |
| orbit-checkpoint-check.ts | pass | 7.5 s |
| puzzle-input-tuning-check.tsx | fail | 2.2 s |
| puzzle-polish-nov-check.ts | pass | 26.8 s |
| reveal-marker-check.ts | fail | 0.3 s |
| room-late-run-check.ts | pass | 11.1 s |
| room-moments-check.ts | pass | 0.3 s |
| room-practice-parity-check.tsx | fail | 1.8 s |
| six-game-scoring-check.ts | pass | 4.7 s |
| skins-replay-check.ts | pass | 69.3 s |
| skyline-levels-check.ts | pass | 10.6 s |
| slice-food-check.ts | pass | 29.9 s |
| solver-progress-check.ts | pass | 17.0 s |
| sound-nov-2026-check.ts | pass | 17.1 s |
| sound-retheme-check.ts | pass | 72.7 s |
| tap-log-check.tsx | pass | 38.8 s |
| tiles-rings-check.ts | pass | 1.0 s |
| tilt-rev12-check.ts | pass | 21.0 s |
| word-overhaul-check.ts | pass | 15.3 s |
| regions-agreed-check.ts@1/4 | pass | 29.6 s |
| flood-agreed-check.ts@1/4 | pass | 82.9 s |
| logic-levels-check.ts@1/4 | fail | 42.8 s |
| logic-dec22-check.ts@1/4 | pass | 130.6 s |
| arcade-room-schedule-check.ts@1/3 | fail | 0.5 s |
| arcade-self-replay-check.ts@1/4 | timeout | 300.0 s |
| balltrack-deal-check.ts@1/2 | pass | 6.6 s |
| puzzle-bank-check.ts@3/4 | pass | 88.8 s |
| depth-topup-check.ts@1/2 | fail | 55.1 s |
| cards-check.ts@5/8 | pass | 2.0 s |

### b (finished, 61 entries, 32.8 min)

| Check | Result | Time |
| --- | --- | --- |
| app-update-check.tsx | pass | 1.3 s |
| arcade-batch1-check.ts | fail | 6.7 s |
| arcade-batch2-check.ts | pass | 60.7 s |
| arcade-batch3-check.ts | fail | 3.3 s |
| arcade-tuning-e-check.ts | fail | 33.6 s |
| arcade-tuning-g3-check.ts | fail | 13.4 s |
| attention-pattern-check.ts | pass | 0.4 s |
| brand-copy-check.ts | pass | 0.0 s |
| bullseye-cross-flip-tuning-check.ts | pass | 13.9 s |
| burst-renderer-performance-check.ts | pass | 0.3 s |
| chain-cycles-check.ts | pass | 2.2 s |
| clay-check.ts | pass | 6.3 s |
| codeword-levels-check.ts | pass | 12.0 s |
| dropout-finish-check.tsx | pass | 0.2 s |
| duel-start-check.ts | pass | 0.0 s |
| eight-tuning-check.ts | pass | 0.0 s |
| four-tuning-check.ts | pass | 7.1 s |
| gridlock-joint-check.ts | pass | 63.1 s |
| ink-levels-check.ts | pass | 112.8 s |
| intro-score-text-check.ts | pass | 1.0 s |
| laser-tower-maze-check.ts | pass | 8.7 s |
| link-join-check.ts | pass | 0.0 s |
| pattern-overhaul-flow-levels-check.ts | fail | 18.3 s |
| pattern-overhaul-gravity-levels-check.ts | fail | 26.5 s |
| pattern-overhaul-laser-levels-check.ts | pass | 26.8 s |
| pattern-overhaul-unblock-levels-check.ts | fail | 15.8 s |
| pipes-check.ts | pass | 0.1 s |
| play-control-clearance-check.tsx | pass | 9.0 s |
| polish-a-check.tsx | pass | 0.1 s |
| pool-levels-check.ts | pass | 160.9 s |
| push-plate-check.ts | pass | 38.0 s |
| replay-access-check.ts | fail | 0.3 s |
| replay-check.ts | pass | 86.4 s |
| retro-overhaul-check.ts | fail | 93.6 s |
| reveal-window-check.ts | pass | 1.1 s |
| room-continue-check.ts | pass | 0.1 s |
| security-fixes-check.ts | pass | 6.9 s |
| signature-beat-check.ts | pass | 0.9 s |
| skins-check.ts | pass | 60.7 s |
| sound-review-fixes-check.ts | pass | 92.0 s |
| sound-settings-check.ts | pass | 0.0 s |
| standard-scoring-check.ts | pass | 0.0 s |
| success-effects-check.ts | pass | 0.1 s |
| swapword-check.ts | pass | 7.0 s |
| topsy-switch-check.ts | pass | 9.6 s |
| tuning-b-check.ts | pass | 2.6 s |
| wavefront-deal-check.ts | pass | 25.2 s |
| wavefront-phone-check.ts | fail | 11.4 s |
| word-game-tuning-check.ts | pass | 0.0 s |
| word-nov7-check.ts | pass | 18.6 s |
| regions-agreed-check.ts@2/4 | pass | 41.6 s |
| flood-agreed-check.ts@2/4 | pass | 51.5 s |
| deal-identity-check.ts@1/4 | fail | 171.0 s |
| arcade-fx-check.ts@2/3 | pass | 256.0 s |
| depth-topup-check.ts@2/2 | pass | 43.7 s |
| balltrack-deal-check.ts@2/2 | pass | 33.1 s |
| arcade-self-replay-check.ts@2/4 | pass | 247.4 s |
| sports-gameplay-check.ts@1/3 | pass | 20.4 s |
| swing-assault-check.ts@2/3 | pass | 34.3 s |
| freekick-check.ts@3/4 | pass | 5.4 s |
| cards-check.ts@3/8 | pass | 2.2 s |

### c (running, 2 entries, 0.0 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-correction-check.ts | pass | 1.2 s |
| arcade-fixes-check.ts | pass | 1.5 s |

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
