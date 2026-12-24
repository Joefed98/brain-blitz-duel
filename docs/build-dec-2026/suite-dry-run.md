# Full suite dry run, 24 December 2026

Report only: no code changed. Head tested: `claude/gameplay-batch-dec22`: parts a and b at `8bfc4c21`, parts c to e at `dd40e106`, part f onwards at `70772f0c` (Merge #903). Entries of a to e that read a later change are re-run at the end on the newest head. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 5 of 48 parts finished. So far 324 check entries: 278 pass, 43 fail, 3 timeout.**

## The head moved

The run began at `6809c090`. While parts a to c were running, about 30 merges landed (all the looks branches, batch health, rooms scoring, server cost and more: over 2,600 files). Every part reads files that changed, so that run was stopped and the whole suite restarted at `8bfc4c21`. Nothing from the old head is counted below.

It moved again to `dd40e106` when parts a and b had finished (26 files: check lines, the batch health page, `vertigoSteer.ts`, `heldDevice.ts`, `roomScoring.server.ts`). Part c was restarted on it, and 71 entries of parts a and b were queued for a re-run.

It moved a third time, to `70772f0c`, after part e (689 files: the looks and polish merges up to #903). Part f was restarted on it. 321 entries of parts a to e read a changed file and are re-run at the end; until then their results, failures included, are from the older head. No part a to e gained or lost an entry.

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
| c | ink-v11-check.ts | fail | 17 s | ✗ rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8 | Likely stale stamp: the check names an older current Ink stamp; rooms deal inkRev 16. (1 of 270.) | no |
| c | logic-1-levels-check.tsx | fail | 52 s | TypeError: undefined is not an object (evaluating 'keys[rowGiven - 1].click') | The check clicks a keypad button that is not there; likely the Number/Logic looks changed the keys. Could be a real fault; not confirmed. | no |
| c | scoring-bands-check.ts | fail | 16 s | FAIL scoring-bands-check: 1 of 5724 checks failed | Push "?" help differs from the stored score text (Push is now pushRev 4). Likely wording not moved with the stamp; not confirmed. | still failing there |
| c | scoring-rev3-check.ts | fail | 20 s | FAIL push: the "?" help is not the standard's text | Push help/intro text, and the Sudoku help says a 90 s clock while the deal is 120 s. The Sudoku one looks like a real wrong help text; worth a look. | still failing there |
| c | wavefront-expand-check.ts | fail | 10 s | ✗ practice's definition deals wavRev 16 (wavRev 11's play on the standard, plus the charged shot, larger hit cells and the wider formation) | Likely stale stamp: practice deals wavRev 16; the check expects the earlier one. (1 of 2024.) | no |
| c | arcade-room-schedule-check.ts@2/3 | fail | 0 s | error: rooms deal flipRev 16, not 13 | Likely stale stamp: rooms deal flipRev 16; scripts/x200/flip.ts expects 13. | no |
| c | cards-check.ts@1/8 | fail | 43 s | FAIL cards-check: 22 of 226 checks failed | Cards rooms now deal newer stamps and bank indexes (e.g. tripeaksRev 5, freecellRev 6); likely the check predates them. 22 of 226; not all read. | no |
| d | arcade-tuning-f2-check.ts | fail | 3 s | FAIL arcade-tuning-f2-check: 2 of 209 failed | Likely stale stamp: Swing rooms deal swingRev 22, check expects 19, and its help line moved with it. | no |
| d | cross-rev11-check.ts | fail | 70 s | ✗ rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026) | Likely stale stamp: the check words crossRev 15 rules and intro that no longer match what is dealt (4 of 493); not confirmed which stamp is live. | no |
| d | speed-tuning-check.ts | fail | 0 s | error: Final decoy gap | A decoy gap outside 1-5 s in a dealt Speed round. Could be a new level timing or a real fault; not confirmed. | no |
| d | arcade-self-replay-check.ts@3/4 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit while entries were still passing: slowness here, not a failed replay. | no |
| e | attention-levels-check.ts | fail | 82 s | FAIL maze hard: a 100000 ms clock, want 90000 | Maze clocks and Spot the Difference picture shape differ from the levels the check expects: newer stamps or a changed deal. Many lines; not confirmed. | no |
| e | bubble-levels-check.ts | fail | 16 s | FAIL seed 3: a easy deal carries level easy on bubbleRev 13 (bubbleRev 12's play with Overcharge) | Likely stale stamp: deals carry bubbleRev 13 (Overcharge); check expects 12. | no |
| e | hills-ui-check.tsx | fail | 2 s | FAIL nothing hill-related on the reveal but Play again | The reveal shows something hill-related besides Play again; possibly the new looks or a real fault. Not confirmed. | no |
| e | identity-everywhere-check.tsx | fail | 7 s | FAIL a tap opens the full card (FullCard) in the shared sheet | Tapping a player no longer opens the full card as the check expects (3 of 98). Possibly a real fault from the looks merges; worth a look. | no |
| e | pattern-logic-oct14-check.ts | fail | 2 s | FAIL new bombs are not version 3 | Likely stale stamp: new bombs are no longer version 3. | still failing there |
| e | pattern-overhaul-iceslide-check.ts | fail | 8 s | FAIL seed 11: slideRev 5 deals a different board from slideRev 4 | slideRev 5 deals a different board from slideRev 4 for 3 seeds; a later generator change or a real identity break. Not confirmed; worth a look. | no |
| e | plus-check.ts | fail | 7 s | FAIL none of them reaches Plus's perks, the archive or the cosmetics: src/design/identity/cosmetics.ts, src/design/identity/cosmeticsArt.data.ts | cosmetics.ts and cosmeticsArt.data.ts now reach something the check says they must not (Plus perks, archive or cosmetics). 1 of 149; not confirmed. | no |
| e | practice-challenges-check.ts | fail | 7 s | FAIL sudoku.speed: 2 s later it isn't (40) | Sudoku and Target speed parts do not match the check (clock change likely); 2 of 2753. Not confirmed. | still failing there |
| e | presentation-geometry-check.tsx | fail | 1 s | AssertionError: Expected values to be strictly equal: | A strictEqual on layout geometry at line 143; likely a looks change. Not confirmed. | no |
| e | round-engine-parity-check.ts | fail | 43 s | FAIL deals: room\|3\|3 deals differently | Deals differ from the frozen copy at git da93f5d; expected if this batch re-stamps games, but not confirmed. | still failing there |
| e | standard-pattern-check.ts | fail | 12 s | FAIL push: new deals carry pushRev 3 (got 4) | Likely stale stamp: Push deals carry pushRev 4, check expects 3. | no |
| e | arcade-self-replay-check.ts@4/4 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit while entries were still passing: slowness here, not a failed replay. | no |
| e | deal-identity-check.ts@4/4 | fail | 89 s | FAIL rooms: 16 whole rooms identical to main (16 differ) | Whole rooms differ from origin/main; likely this batch's new stamps. Not confirmed. | listed there as fixed |
| e | arcade-room-schedule-check.ts@3/3 | fail | 0 s | error: rooms deal flipRev 16, not 13 | Likely stale stamp: rooms deal flipRev 16; scripts/x200/flip.ts expects 13. | no |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| arcade-self-replay-check.ts@3/4 | d | timeout | 300 s |
| arcade-self-replay-check.ts@1/4 | a | timeout | 300 s |
| arcade-self-replay-check.ts@4/4 | e | timeout | 300 s |
| voice-cues-check.ts | e | pass | 286 s |
| arcade-standard-check.ts@2/2 | c | pass | 286 s |
| arcade-fx-check.ts@2/3 | b | pass | 256 s |
| arcade-self-replay-check.ts@2/4 | b | pass | 247 s |
| deal-identity-check.ts@1/4 | b | fail | 171 s |
| logic-levels-check.ts@2/4 | c | pass | 163 s |
| pool-levels-check.ts | b | pass | 161 s |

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

### c (finished, 55 entries, 31.1 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-correction-check.ts | pass | 1.2 s |
| arcade-fixes-check.ts | pass | 1.5 s |
| bastion-check.ts | pass | 20.1 s |
| burst-standard-check.ts | pass | 20.8 s |
| careless-play-check.ts | pass | 9.8 s |
| colour-clash-queue-check.ts | pass | 0.4 s |
| colour-clash-spawn-check.ts | pass | 8.0 s |
| d5-remodels-check.ts | pass | 23.2 s |
| depth-wordsearch-check.ts | pass | 13.9 s |
| fences-check.ts | pass | 19.6 s |
| flightpath-hit-check.ts | pass | 16.4 s |
| flip-levels-check.ts | pass | 54.9 s |
| gemstone-levels-check.ts | pass | 22.9 s |
| gravity4-check.ts | pass | 15.6 s |
| hover-standard-check.ts | pass | 19.0 s |
| hover-x200-check.ts | pass | 13.1 s |
| ink-birds-check.ts | pass | 18.2 s |
| ink-live-bottom-check.ts | pass | 19.5 s |
| ink-v11-check.ts | fail | 16.5 s |
| ink-v13-check.ts | pass | 21.2 s |
| laser-check.ts | pass | 2.1 s |
| logic-1-levels-check.tsx | fail | 51.6 s |
| logic-grid-check.ts | pass | 62.4 s |
| orbit-camera-check.ts | pass | 122.1 s |
| orbit-levels-check.ts | pass | 152.3 s |
| orbit-overhaul-check.ts | pass | 31.1 s |
| pattern-overhaul-pipes-levels-check.ts | pass | 18.5 s |
| puzzle-surface-check.tsx | pass | 10.0 s |
| scoring-bands-check.ts | fail | 15.6 s |
| scoring-rev3-check.ts | fail | 19.8 s |
| seat-key-check.tsx | pass | 0.5 s |
| shared-box-check.ts | pass | 0.1 s |
| shared-fx-check.tsx | pass | 1.0 s |
| snip-x200-check.ts | pass | 19.4 s |
| standard-attention-check.ts | pass | 15.8 s |
| standings-reveal-check.tsx | pass | 37.0 s |
| swing-slide-check.ts | pass | 14.8 s |
| tap-mapping-check.ts | pass | 10.7 s |
| tubes-safe-bomb-check.ts | pass | 44.8 s |
| wavefront-expand-check.ts | fail | 10.1 s |
| whack-check.ts | pass | 5.2 s |
| regions-agreed-check.ts@3/4 | pass | 29.7 s |
| flood-agreed-check.ts@3/4 | pass | 50.8 s |
| logic-levels-check.ts@2/4 | pass | 163.4 s |
| arcade-standard-check.ts@2/2 | pass | 285.8 s |
| logic-dec22-check.ts@2/4 | pass | 82.6 s |
| deal-identity-check.ts@2/4 | pass | 98.0 s |
| arcade-room-schedule-check.ts@2/3 | fail | 0.3 s |
| puzzle-bank-check.ts@1/4 | pass | 79.8 s |
| swing-assault-check.ts@3/3 | pass | 3.9 s |
| orbit-fuel-check.ts@1/3 | pass | 8.6 s |
| freekick-check.ts@1/4 | pass | 6.9 s |
| cards-check.ts@1/8 | fail | 42.6 s |
| cards-check.ts@8/8 | pass | 1.9 s |
| number-levels-ladder-check.ts@2/3 | pass | 33.7 s |

### d (finished, 46 entries, 33.2 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-room-identity-check.ts | pass | 93.9 s |
| arcade-tuning-f-check.ts | pass | 13.3 s |
| arcade-tuning-f2-check.ts | fail | 2.5 s |
| balltrack-levels-check.ts | pass | 33.3 s |
| beat-hold-check.tsx | pass | 1.3 s |
| burst-swing-score-check.ts | pass | 102.8 s |
| cards-levels-check.ts | pass | 76.0 s |
| cross-rev11-check.ts | fail | 70.5 s |
| empty-sports-runs-check.ts | pass | 17.7 s |
| flip-bend-check.ts | pass | 0.1 s |
| flip-rev11-check.ts | pass | 69.7 s |
| hover-check.ts | pass | 0.2 s |
| logic-polish-check.tsx | pass | 2.2 s |
| move-limits-check.ts | pass | 4.5 s |
| number-levels-measure-numline-check.ts | pass | 5.6 s |
| number-overhaul-checkout-kakuro-check.ts | pass | 11.8 s |
| number-pyramid-check.ts | pass | 9.8 s |
| practice-receipt-check.ts | pass | 11.0 s |
| puzzle-score-rev-check.ts | pass | 30.5 s |
| racing-render-check.ts | pass | 69.2 s |
| ricochet-overhaul-check.ts | pass | 65.8 s |
| room-practice-grade-check.ts | pass | 107.6 s |
| room-viewport-check.tsx | pass | 1.5 s |
| shikaku-lightup-check.ts | pass | 29.9 s |
| snip-rev7-check.ts | pass | 53.9 s |
| speed-levels-check.ts | pass | 50.8 s |
| speed-tuning-check.ts | fail | 0.1 s |
| strikeout-check.ts | pass | 15.5 s |
| swing-levels-check.ts | pass | 11.3 s |
| swing-overhaul-check.ts | pass | 37.6 s |
| tile-grid-word-count-check.ts | pass | 0.2 s |
| wordsearch-check.ts | pass | 15.4 s |
| wordslide-levels-check.ts | pass | 69.3 s |
| wordsmith-variable-check.tsx | pass | 35.4 s |
| regions-agreed-check.ts@4/4 | pass | 35.9 s |
| flood-agreed-check.ts@4/4 | pass | 68.5 s |
| deal-identity-check.ts@3/4 | pass | 117.9 s |
| arcade-self-replay-check.ts@3/4 | timeout | 300.0 s |
| sports-gameplay-check.ts@2/3 | pass | 69.9 s |
| swing-assault-check.ts@1/3 | pass | 34.5 s |
| number-gameplay-check.ts@1/2 | pass | 41.0 s |
| puzzle-bank-check.ts@2/4 | pass | 85.3 s |
| freekick-check.ts@4/4 | pass | 6.8 s |
| cards-check.ts@4/8 | pass | 2.4 s |
| number-gameplay-check.ts@2/2 | pass | 36.2 s |
| number-levels-ladder-check.ts@1/3 | pass | 74.9 s |

### e (finished, 116 entries, 39.7 min)

| Check | Result | Time |
| --- | --- | --- |
| account-screens-check.ts | pass | 6.8 s |
| accounts-check.ts | pass | 11.0 s |
| action-demos-check.ts | pass | 8.3 s |
| arcade-early-check.ts | pass | 3.9 s |
| attention-levels-check.ts | fail | 81.8 s |
| badges-check.ts | pass | 13.0 s |
| brain-profile-check.tsx | pass | 9.2 s |
| bubble-levels-check.ts | fail | 16.3 s |
| category-pool-check.ts | pass | 1.3 s |
| cosmetics-art-check.ts | pass | 0.5 s |
| cosmetics-withdrawn-check.ts | pass | 5.6 s |
| customise-looks-db-check.ts | pass | 9.5 s |
| daily-check.ts | pass | 54.2 s |
| depth-swapword-check.ts | pass | 26.3 s |
| depth4-check.ts | pass | 46.7 s |
| dig-check.ts | pass | 4.6 s |
| economy-check.ts | pass | 8.2 s |
| final-hold-check.ts | pass | 7.4 s |
| forget-user-check.ts | pass | 9.6 s |
| friends-check.ts | pass | 10.5 s |
| friends-ui-check.tsx | pass | 3.5 s |
| guest-cleanup-index-check.ts | pass | 17.5 s |
| haptics-check.tsx | pass | 20.0 s |
| hills-check.ts | pass | 7.2 s |
| hills-ui-check.tsx | fail | 1.9 s |
| hotfloor-flip-check.ts | pass | 0.8 s |
| iceslide-portals-check.ts | pass | 7.1 s |
| identity-art-check.ts | pass | 6.2 s |
| identity-everywhere-check.tsx | fail | 6.9 s |
| ink-line-check.ts | pass | 0.1 s |
| ink-rev3-fix-check.ts | pass | 10.5 s |
| ink-x200-check.ts | pass | 86.0 s |
| leaderboards-around-check.ts | pass | 6.3 s |
| leaderboards-around-ui-check.tsx | pass | 6.7 s |
| leaderboards-check.ts | pass | 38.9 s |
| leaderboards-daily-around-check.ts | pass | 12.5 s |
| leaderboards-daily-around-ui-check.tsx | pass | 6.1 s |
| leaderboards-ui-check.tsx | pass | 2.9 s |
| live-channel-check.ts | pass | 14.0 s |
| live-reactions-check.tsx | pass | 5.7 s |
| migrations-check.ts | pass | 11.3 s |
| moderation-check.ts | pass | 8.8 s |
| moderation-ui-check.tsx | pass | 1.2 s |
| moon-blockzone-check.ts | pass | 32.6 s |
| network-key-check.ts | pass | 3.5 s |
| number-batch-check.ts | pass | 15.5 s |
| ops-watch-check.ts | pass | 3.8 s |
| orbit-expand-check.ts | pass | 30.8 s |
| orbit-outside-belt-check.ts | pass | 28.0 s |
| partial-credit-check.ts | pass | 26.5 s |
| pass-check.ts | pass | 12.8 s |
| pattern-demos-check.ts | pass | 6.1 s |
| pattern-logic-oct14-check.ts | fail | 2.3 s |
| pattern-overhaul-gravity-check.ts | pass | 9.7 s |
| pattern-overhaul-iceslide-check.ts | fail | 8.4 s |
| plus-check.ts | fail | 7.3 s |
| practice-challenges-check.ts | fail | 7.5 s |
| practice-progress-check.ts | pass | 7.4 s |
| presentation-geometry-check.tsx | fail | 0.6 s |
| progress-cache-check.ts | pass | 0.2 s |
| public-ids-check.ts | pass | 7.2 s |
| push-notifications-check.ts | pass | 5.8 s |
| push-testers-check.tsx | pass | 4.4 s |
| puzzle-batch-nov-check.ts | pass | 28.1 s |
| rated-matchmaking-check.ts | pass | 0.2 s |
| rated-multi-server-check.ts | pass | 8.6 s |
| rated-server-check.ts | pass | 14.5 s |
| rated-week-change-check.ts | pass | 3.5 s |
| rated-win-count-check.ts | pass | 3.6 s |
| ratings-check.ts | pass | 13.3 s |
| reliability-async-check.ts | pass | 11.9 s |
| reliability-economy-check.ts | pass | 9.2 s |
| reliability-rated-check.ts | pass | 10.8 s |
| reliability-rooms-check.ts | pass | 10.8 s |
| replay-flow-check.tsx | pass | 3.2 s |
| reveal-score-check.tsx | pass | 33.2 s |
| rival-line-check.tsx | pass | 4.7 s |
| room-figures-check.ts | pass | 30.7 s |
| room-start-check.ts | pass | 6.0 s |
| room-veto-check.ts | pass | 9.6 s |
| round-engine-parity-check.ts | fail | 43.4 s |
| round-release-check.ts | pass | 7.9 s |
| security-rooms-check.ts | pass | 9.2 s |
| security-trials-check.ts | pass | 4.6 s |
| server-functions-check.ts | pass | 14.6 s |
| server-input-check.ts | pass | 8.5 s |
| shop-check.ts | pass | 6.5 s |
| skins-db-check.ts | pass | 7.4 s |
| speed-oct14-check.ts | pass | 12.0 s |
| standard-pattern-check.ts | fail | 12.2 s |
| tendrop-check.ts | pass | 2.1 s |
| tilt-expand-check.ts | pass | 21.4 s |
| tournament-events-check.ts | pass | 5.5 s |
| tournament-events-server-check.ts | pass | 19.9 s |
| tournament-plates-check.tsx | pass | 5.3 s |
| tournaments-check.ts | pass | 27.8 s |
| tournaments-screens-check.tsx | pass | 1.1 s |
| trail-check.ts | pass | 9.8 s |
| tv-check.tsx | pass | 7.0 s |
| voice-cues-check.ts | pass | 286.4 s |
| voice-lines-check.ts | pass | 16.6 s |
| word-polish-check.ts | pass | 0.3 s |
| wordfall-check.ts | pass | 7.9 s |
| arcade-self-replay-check.ts@4/4 | timeout | 300.0 s |
| sports-gameplay-check.ts@3/3 | pass | 6.5 s |
| sports-controls-check.ts@1/4 | pass | 116.0 s |
| sports-controls-check.ts@2/4 | pass | 29.6 s |
| sports-controls-check.ts@3/4 | pass | 30.9 s |
| sports-controls-check.ts@4/4 | pass | 5.1 s |
| deal-identity-check.ts@4/4 | fail | 88.6 s |
| arcade-room-schedule-check.ts@3/3 | fail | 0.5 s |
| puzzle-bank-check.ts@4/4 | pass | 95.9 s |
| orbit-fuel-check.ts@2/3 | pass | 10.6 s |
| freekick-check.ts@2/4 | pass | 6.5 s |
| cards-check.ts@2/8 | pass | 2.5 s |
| number-levels-ladder-check.ts@3/3 | pass | 113.7 s |

### f (running, 1 entries, 0.2 min)

| Check | Result | Time |
| --- | --- | --- |
| analytics-events-check.ts | pass | 13.7 s |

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
