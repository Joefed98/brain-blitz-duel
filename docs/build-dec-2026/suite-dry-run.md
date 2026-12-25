# Full suite dry run, 25 December 2026

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22` at `cc1efa80`. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 4 of 53 parts finished. So far 248 check entries: 217 pass, 31 fail, 0 timeout.**

## This pass

One clean pass of every part on `cc1efa80`. The batch head moved several times during the first attempt (`6809c090` to `010f081b`) and then to `cc1efa80` (about 2,700 files, new parts play26 to play29 and play-page-1), so every part's files had changed. The results from the earlier heads, with their readings, are in `suite-dry-run-earlier-heads.md`; none of them is counted below. That attempt never finished: theme part 8, no-wrap parts 2 to 9 and its re-runs did not run.

If the head moves again, this pass stays on `cc1efa80` and only the parts whose files changed are re-run afterwards.

The head has since moved to `9b81fe99` (placings, accessibility, intro demos; 199 files). This pass stays on `cc1efa80`; the affected parts are re-run after it.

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
| a | cards-levels-order-check.ts | fail | 18 s | TypeError: undefined is not an object (evaluating 'c of lay.coverers[slot]') | Check tool fault: its Mahjong bot (scripts/cards-human-limits.ts:60) calls mahjongLayoutOf without the deal's rev, so a turtle-layout deal gets the wrong layout and crashes. Game code not shown to be at fault. | no |
| a | logic-1-steps-check.ts | fail | 84 s | FAIL sudoku: Hard (180.5) is at least 5 below Normal (177.6) for the great bot | Level balance: bot averages for Sudoku and Colour Flood are not 5 points apart between levels. Stale after the Logic build, or the levels need tuning; needs Joe. | no |
| a | puzzle-input-tuning-check.tsx | fail | 2 s | AssertionError: undefined == true | Line 115: a live Undo/Reset button (Exact or Lights Out) no longer matches what the check wants (its icon or class). Likely stale after a looks redesign; not confirmed. | no |
| a | reveal-marker-check.ts | fail | 0 s | AssertionError: Hover live crash artwork preserved: rgba(255,59,92,0.2) | Hover's live picture no longer draws the crash colour the check wants; likely stale after a newer Hover picture. Not confirmed. | no |
| a | room-practice-parity-check.tsx | fail | 2 s | AssertionError: The input did not match the regular expression /<GameLayout/. Input: | Source-text check: expects '<GameLayout' in a screen that no longer contains it. Likely stale after a looks or app-screens rebuild. | no |
| a | logic-levels-check.ts@1/4 | fail | 40 s | FAIL trail easy: the count and "to go" follow the board's own blanks: The input did not match the regular expression /const toFill = data \? trToFill\(data\.givens\)/. Input: | Source-text check: expects a line of Trail's count code that has changed. Likely stale after Logic's looks; not confirmed. | no |
| a | arcade-room-schedule-check.ts@1/3 | fail | 0 s | error: rooms deal flipRev 16, not 13 | Likely stale stamp: rooms deal flipRev 16; scripts/x200/flip.ts expects 13. | no |
| a | depth-topup-check.ts@1/2 | fail | 48 s | ✗ sudoku (fresh seeds): near-perfect median 150–165 (148) | Balance line: near-perfect Sudoku median 148, wanted 150 to 165. Real shortfall against the bar or a stale bar; needs Joe. | no |
| b | arcade-batch1-check.ts | fail | 5 s | AssertionError: Spacewalk intro states crossing, the no-stop streak, up to its maximum (crossRev 11) | Spacewalk's intro lines differ from what the check expects for crossRev 11: stale stamp or wording. | no |
| b | arcade-batch3-check.ts | fail | 3 s | AssertionError: new rounds are stamped with the score-band revisions (the batch-3 rules plus the Oct 2026 bands; Tuning A then Tuning C for Wavefront and Grappler, Wavefront's wavRev 11, Fission's burstRev 9 and Breaker' [more] | Expects older score-band stamps than rooms now deal: stale stamp list. | no |
| b | arcade-tuning-e-check.ts | fail | 33 s | FAIL: 2 of 864 Tuning E checks | High Rise: intro and help lines name an older skylineRev (13; 15 is dealt): stale stamp. | no |
| b | arcade-tuning-g3-check.ts | fail | 15 s | FAIL arcade-tuning-g3: 13 of 1463 checks failed | Stale stamp name: wants Grappler swingRev 19; rooms deal a newer one. | no |
| b | pattern-overhaul-flow-levels-check.ts | fail | 15 s | FAIL easy #1: flowRev 3 | Flow deals no longer match flowRev 3's levels (27 assertions): a newer stamp is dealt and the check does not pin it. Likely stale pin; not confirmed. | no |
| b | pattern-overhaul-gravity-levels-check.ts | fail | 20 s | FAIL Normal seed 3 (room): the deal differs from the one before the levels | Normal deals differ from the ones before the levels: likely a missing deal pin after a newer stamp. Not confirmed. | no |
| b | pattern-overhaul-unblock-levels-check.ts | fail | 14 s | FAIL easy: unblockRev 5, par 9, minimum 9 | Unblock deals are no longer unblockRev 5's level banks (18 assertions): newer stamp dealt, or the lot drawing changed. Not confirmed. | no |
| b | wavefront-phone-check.ts | fail | 10 s | ✗ practice's definition deals wavRev 16 (wavRev 15 with the wider formation) | Stale stamp name (wavRev 16 and 17; newer ones are dealt). | no |
| c | ink-v11-check.ts | fail | 17 s | ✗ rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8 | Likely stale stamp: the check names an older current Ink stamp; rooms deal inkRev 16. (1 of 270.) | no |
| c | logic-1-levels-check.tsx | fail | 49 s | TypeError: undefined is not an object (evaluating 'keys[rowGiven - 1].click') | The check clicks a keypad button that is not there; likely the Number/Logic looks changed the keys. Could be a real fault; not confirmed. | no |
| c | scoring-bands-check.ts | fail | 15 s | FAIL scoring-bands-check: 1 of 5724 checks failed | Push "?" help differs from the stored score text (Push is now pushRev 4). Likely wording not moved with the stamp; not confirmed. | still failing there |
| c | scoring-rev3-check.ts | fail | 18 s | FAIL push: the "?" help is not the standard's text | Push help/intro text, and the Sudoku help says a 90 s clock while the deal is 120 s. The Sudoku one looks like a real wrong help text; worth a look. | still failing there |
| c | wavefront-expand-check.ts | fail | 10 s | ✗ practice's definition deals wavRev 16 (wavRev 11's play on the standard, plus the charged shot, larger hit cells and the wider formation) | Likely stale stamp: practice deals wavRev 16; the check expects the earlier one. (1 of 2024.) | no |
| c | arcade-room-schedule-check.ts@2/3 | fail | 0 s | error: rooms deal flipRev 16, not 13 | Likely stale stamp: rooms deal flipRev 16; scripts/x200/flip.ts expects 13. | no |
| c | cards-check.ts@1/8 | fail | 44 s | FAIL cards-check: 22 of 226 checks failed | Cards rooms now deal newer stamps and bank indexes (e.g. tripeaksRev 5, freecellRev 6); likely the check predates them. 22 of 226; not all read. | no |
| d | arcade-tuning-f2-check.ts | fail | 2 s | FAIL arcade-tuning-f2-check: 2 of 209 failed | Likely stale stamp: Swing rooms deal swingRev 22, check expects 19, and its help line moved with it. | no |
| d | cross-rev11-check.ts | fail | 60 s | ✗ rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026) | Likely stale stamp: the check words crossRev 15 rules and intro that no longer match what is dealt (4 of 493); not confirmed which stamp is live. | no |
| d | speed-tuning-check.ts | fail | 0 s | error: Decoy spacing | A dealt Attention flash has decoys spaced outside 1.5 to 4 s (scripts/speed-tuning-check.ts:29). Cause not traced: a generator change the check predates, or a real fault. | no |
| e | attention-levels-check.ts | fail | 69 s | FAIL maze hard: a 100000 ms clock, want 90000 | Maze clocks and Spot the Difference picture shape differ from the levels the check expects: newer stamps or a changed deal. Many lines; not confirmed. | no |
| e | bubble-levels-check.ts | fail | 18 s | FAIL seed 3: a easy deal carries level easy on bubbleRev 13 (bubbleRev 12's play with Overcharge) | Likely stale stamp: deals carry bubbleRev 13 (Overcharge); check expects 12. | no |
| e | final-hold-check.ts | fail | 6 s | FAIL the computer's room panel keeps the standings after the round before until the winner reveal | Source-text check: the route still holds the final round (finalHeld, line 1517) but the expression after it was reworded, so the check's pattern no longer matches. Looks like a stale check line; behaviour not tested by hand. | no |
| e | hills-ui-check.tsx | fail | 2 s | FAIL nothing hill-related on the reveal but Play again | The reveal shows something hill-related besides Play again; possibly the new looks or a real fault. Not confirmed. | no |
| e | identity-everywhere-check.tsx | fail | 6 s | FAIL a tap opens the full card (FullCard) in the shared sheet | Tapping a player no longer opens the full card as the check expects (3 of 98). Possibly a real fault from the looks merges; worth a look. | no |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| arcade-standard-check.ts@2/2 | c | pass | 292 s |
| arcade-self-replay-check.ts@2/4 | b | pass | 259 s |
| arcade-self-replay-check.ts@3/4 | d | pass | 253 s |
| arcade-self-replay-check.ts@1/4 | a | pass | 240 s |
| arcade-fx-check.ts@2/3 | b | pass | 224 s |
| logic-levels-check.ts@2/4 | c | pass | 183 s |
| deal-identity-check.ts@1/4 | b | pass | 149 s |
| pool-levels-check.ts | b | pass | 147 s |
| orbit-camera-check.ts | c | pass | 138 s |
| orbit-levels-check.ts | c | pass | 134 s |

## Every check by name

### a (finished, 46 entries, 25.5 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-batch5-check.ts | pass | 19.8 s |
| arcade-input-check.ts | pass | 1.0 s |
| arcade-slice-bubble-beat-check.ts | pass | 7.4 s |
| bastion-levels-check.ts | pass | 13.4 s |
| bomb-v3-check.ts | pass | 4.4 s |
| bubble-rev4-check.ts | pass | 1.1 s |
| cards-levels-order-check.ts | fail | 17.8 s |
| curling-overhaul-check.ts | pass | 26.0 s |
| difficulty-check.ts | pass | 10.1 s |
| flip-deal-check.ts | pass | 80.4 s |
| freekick-layered-check.ts | pass | 130.7 s |
| ink-v14-check.ts | pass | 37.1 s |
| intro-demo-check.ts | pass | 2.3 s |
| laser-log-check.tsx | pass | 18.8 s |
| letterwheel-check.ts | pass | 15.4 s |
| logic-1-steps-check.ts | fail | 83.6 s |
| number-levels-checkout-kakuro-check.ts | pass | 66.0 s |
| orbit-checkpoint-check.ts | pass | 7.6 s |
| puzzle-input-tuning-check.tsx | fail | 2.2 s |
| puzzle-polish-nov-check.ts | pass | 27.7 s |
| reveal-marker-check.ts | fail | 0.4 s |
| room-late-run-check.ts | pass | 13.9 s |
| room-moments-check.ts | pass | 0.3 s |
| room-practice-parity-check.tsx | fail | 1.7 s |
| six-game-scoring-check.ts | pass | 6.2 s |
| skins-replay-check.ts | pass | 63.4 s |
| skyline-levels-check.ts | pass | 13.1 s |
| slice-food-check.ts | pass | 32.3 s |
| solver-progress-check.ts | pass | 18.1 s |
| sound-nov-2026-check.ts | pass | 18.2 s |
| sound-retheme-check.ts | pass | 68.3 s |
| tap-log-check.tsx | pass | 29.2 s |
| tiles-rings-check.ts | pass | 0.9 s |
| tilt-rev12-check.ts | pass | 21.2 s |
| word-overhaul-check.ts | pass | 14.8 s |
| rated-play-check.ts@1/4 | pass | 44.3 s |
| regions-agreed-check.ts@1/4 | pass | 30.6 s |
| flood-agreed-check.ts@1/4 | pass | 80.9 s |
| logic-levels-check.ts@1/4 | fail | 40.1 s |
| logic-dec22-check.ts@1/4 | pass | 109.5 s |
| arcade-room-schedule-check.ts@1/3 | fail | 0.3 s |
| arcade-self-replay-check.ts@1/4 | pass | 239.7 s |
| balltrack-deal-check.ts@1/2 | pass | 4.9 s |
| puzzle-bank-check.ts@3/4 | pass | 57.5 s |
| depth-topup-check.ts@1/2 | fail | 48.0 s |
| cards-check.ts@5/8 | pass | 1.6 s |

### b (finished, 64 entries, 30.3 min)

| Check | Result | Time |
| --- | --- | --- |
| app-update-check.tsx | pass | 1.1 s |
| arcade-batch1-check.ts | fail | 5.1 s |
| arcade-batch2-check.ts | pass | 54.7 s |
| arcade-batch3-check.ts | fail | 2.9 s |
| arcade-tuning-e-check.ts | fail | 33.0 s |
| arcade-tuning-g3-check.ts | fail | 14.5 s |
| attention-pattern-check.ts | pass | 0.4 s |
| brand-copy-check.ts | pass | 0.0 s |
| bullseye-cross-flip-tuning-check.ts | pass | 12.6 s |
| burst-renderer-performance-check.ts | pass | 0.4 s |
| chain-cycles-check.ts | pass | 2.1 s |
| clay-check.ts | pass | 5.4 s |
| codeword-levels-check.ts | pass | 10.7 s |
| dropout-finish-check.tsx | pass | 0.1 s |
| duel-start-check.ts | pass | 0.0 s |
| eight-tuning-check.ts | pass | 0.0 s |
| four-tuning-check.ts | pass | 6.8 s |
| gridlock-joint-check.ts | pass | 54.8 s |
| ink-levels-check.ts | pass | 84.3 s |
| intro-score-text-check.ts | pass | 0.9 s |
| laser-tower-maze-check.ts | pass | 9.8 s |
| link-join-check.ts | pass | 0.0 s |
| pattern-overhaul-flow-levels-check.ts | fail | 15.0 s |
| pattern-overhaul-gravity-levels-check.ts | fail | 20.2 s |
| pattern-overhaul-laser-levels-check.ts | pass | 21.5 s |
| pattern-overhaul-unblock-levels-check.ts | fail | 13.9 s |
| pipes-check.ts | pass | 0.0 s |
| play-control-clearance-check.tsx | pass | 7.9 s |
| polish-a-check.tsx | pass | 0.1 s |
| pool-levels-check.ts | pass | 147.5 s |
| push-plate-check.ts | pass | 35.5 s |
| rated-broken-log-check.ts | pass | 32.1 s |
| replay-access-check.ts | pass | 0.3 s |
| replay-check.ts | pass | 76.5 s |
| retro-overhaul-check.ts | pass | 62.9 s |
| reveal-window-check.ts | pass | 0.9 s |
| room-continue-check.ts | pass | 0.1 s |
| security-fixes-check.ts | pass | 6.8 s |
| signature-beat-check.ts | pass | 0.8 s |
| skins-check.ts | pass | 50.5 s |
| sound-review-fixes-check.ts | pass | 97.8 s |
| sound-settings-check.ts | pass | 0.0 s |
| standard-scoring-check.ts | pass | 0.0 s |
| success-effects-check.ts | pass | 0.1 s |
| swapword-check.ts | pass | 6.0 s |
| topsy-switch-check.ts | pass | 7.2 s |
| tuning-b-check.ts | pass | 1.4 s |
| wavefront-deal-check.ts | pass | 19.2 s |
| wavefront-phone-check.ts | fail | 9.6 s |
| word-game-tuning-check.ts | pass | 0.0 s |
| word-nov7-check.ts | pass | 15.0 s |
| rated-play-check.ts@2/4 | pass | 23.1 s |
| rated-honest-log-check.ts@1/3 | pass | 6.3 s |
| regions-agreed-check.ts@2/4 | pass | 38.4 s |
| flood-agreed-check.ts@2/4 | pass | 43.0 s |
| deal-identity-check.ts@1/4 | pass | 149.4 s |
| arcade-fx-check.ts@2/3 | pass | 224.0 s |
| depth-topup-check.ts@2/2 | pass | 46.4 s |
| balltrack-deal-check.ts@2/2 | pass | 35.2 s |
| arcade-self-replay-check.ts@2/4 | pass | 259.4 s |
| sports-gameplay-check.ts@1/3 | pass | 15.1 s |
| swing-assault-check.ts@2/3 | pass | 20.7 s |
| freekick-check.ts@3/4 | pass | 4.7 s |
| cards-check.ts@3/8 | pass | 1.6 s |

### c (finished, 58 entries, 31.2 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-correction-check.ts | pass | 0.7 s |
| arcade-fixes-check.ts | pass | 0.9 s |
| bastion-check.ts | pass | 15.8 s |
| burst-standard-check.ts | pass | 16.7 s |
| careless-play-check.ts | pass | 6.2 s |
| colour-clash-queue-check.ts | pass | 0.2 s |
| colour-clash-spawn-check.ts | pass | 6.2 s |
| d5-remodels-check.ts | pass | 17.8 s |
| depth-wordsearch-check.ts | pass | 10.3 s |
| fences-check.ts | pass | 15.5 s |
| flightpath-hit-check.ts | pass | 12.5 s |
| flip-levels-check.ts | pass | 50.0 s |
| gemstone-levels-check.ts | pass | 18.3 s |
| gravity4-check.ts | pass | 11.2 s |
| hover-standard-check.ts | pass | 16.7 s |
| hover-x200-check.ts | pass | 11.7 s |
| ink-birds-check.ts | pass | 15.1 s |
| ink-live-bottom-check.ts | pass | 14.6 s |
| ink-v11-check.ts | fail | 16.7 s |
| ink-v13-check.ts | pass | 20.0 s |
| laser-check.ts | pass | 2.0 s |
| logic-1-levels-check.tsx | fail | 48.7 s |
| logic-grid-check.ts | pass | 62.4 s |
| orbit-camera-check.ts | pass | 137.5 s |
| orbit-levels-check.ts | pass | 133.6 s |
| orbit-overhaul-check.ts | pass | 25.5 s |
| pattern-overhaul-pipes-levels-check.ts | pass | 16.5 s |
| puzzle-surface-check.tsx | pass | 7.8 s |
| scoring-bands-check.ts | fail | 14.8 s |
| scoring-rev3-check.ts | fail | 17.8 s |
| seat-key-check.tsx | pass | 0.4 s |
| shared-box-check.ts | pass | 0.2 s |
| shared-fx-check.tsx | pass | 1.0 s |
| snip-x200-check.ts | pass | 17.9 s |
| standard-attention-check.ts | pass | 13.5 s |
| standings-reveal-check.tsx | pass | 36.9 s |
| swing-slide-check.ts | pass | 12.9 s |
| tap-mapping-check.ts | pass | 8.1 s |
| tubes-safe-bomb-check.ts | pass | 60.6 s |
| wavefront-expand-check.ts | fail | 9.7 s |
| whack-check.ts | pass | 5.7 s |
| rated-play-check.ts@3/4 | pass | 26.2 s |
| rated-honest-log-check.ts@2/3 | pass | 10.1 s |
| regions-agreed-check.ts@3/4 | pass | 27.9 s |
| flood-agreed-check.ts@3/4 | pass | 49.0 s |
| logic-levels-check.ts@2/4 | pass | 183.2 s |
| arcade-standard-check.ts@2/2 | pass | 292.2 s |
| logic-dec22-check.ts@2/4 | pass | 93.9 s |
| deal-identity-check.ts@2/4 | pass | 92.1 s |
| arcade-room-schedule-check.ts@2/3 | fail | 0.4 s |
| puzzle-bank-check.ts@1/4 | pass | 74.0 s |
| swing-assault-check.ts@3/3 | pass | 3.4 s |
| orbit-fuel-check.ts@1/3 | pass | 7.9 s |
| freekick-check.ts@1/4 | pass | 6.3 s |
| cards-check.ts@1/8 | fail | 43.8 s |
| cards-check.ts@8/8 | pass | 1.7 s |
| number-levels-ladder-check.ts@2/3 | pass | 34.1 s |
| daily-tournaments-play-check.ts@1/4 | pass | 14.9 s |

### d (finished, 49 entries, 28.6 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-room-identity-check.ts | pass | 96.3 s |
| arcade-tuning-f-check.ts | pass | 14.9 s |
| arcade-tuning-f2-check.ts | fail | 2.4 s |
| balltrack-levels-check.ts | pass | 30.0 s |
| beat-hold-check.tsx | pass | 1.1 s |
| burst-swing-score-check.ts | pass | 87.2 s |
| cards-levels-check.ts | pass | 64.8 s |
| cross-rev11-check.ts | fail | 60.0 s |
| empty-sports-runs-check.ts | pass | 18.0 s |
| flip-bend-check.ts | pass | 0.1 s |
| flip-rev11-check.ts | pass | 65.3 s |
| hover-check.ts | pass | 0.1 s |
| logic-polish-check.tsx | pass | 1.9 s |
| move-limits-check.ts | pass | 4.3 s |
| number-levels-measure-numline-check.ts | pass | 4.9 s |
| number-overhaul-checkout-kakuro-check.ts | pass | 10.1 s |
| number-pyramid-check.ts | pass | 8.3 s |
| practice-receipt-check.ts | pass | 10.0 s |
| puzzle-score-rev-check.ts | pass | 27.2 s |
| racing-render-check.ts | pass | 55.6 s |
| ricochet-overhaul-check.ts | pass | 52.7 s |
| room-practice-grade-check.ts | pass | 106.8 s |
| room-viewport-check.tsx | pass | 1.4 s |
| shikaku-lightup-check.ts | pass | 21.6 s |
| snip-rev7-check.ts | pass | 51.2 s |
| speed-levels-check.ts | pass | 42.0 s |
| speed-tuning-check.ts | fail | 0.1 s |
| strikeout-check.ts | pass | 11.8 s |
| swing-levels-check.ts | pass | 9.0 s |
| swing-overhaul-check.ts | pass | 27.9 s |
| tile-grid-word-count-check.ts | pass | 0.1 s |
| wordsearch-check.ts | pass | 11.0 s |
| wordslide-levels-check.ts | pass | 59.2 s |
| wordsmith-variable-check.tsx | pass | 25.1 s |
| rated-play-check.ts@4/4 | pass | 21.1 s |
| rated-honest-log-check.ts@3/3 | pass | 9.0 s |
| regions-agreed-check.ts@4/4 | pass | 26.9 s |
| flood-agreed-check.ts@4/4 | pass | 49.9 s |
| deal-identity-check.ts@3/4 | pass | 79.1 s |
| arcade-self-replay-check.ts@3/4 | pass | 252.9 s |
| sports-gameplay-check.ts@2/3 | pass | 55.0 s |
| swing-assault-check.ts@1/3 | pass | 25.4 s |
| number-gameplay-check.ts@1/2 | pass | 31.0 s |
| puzzle-bank-check.ts@2/4 | pass | 61.4 s |
| freekick-check.ts@4/4 | pass | 5.8 s |
| cards-check.ts@4/8 | pass | 1.6 s |
| number-gameplay-check.ts@2/2 | pass | 29.4 s |
| number-levels-ladder-check.ts@1/3 | pass | 63.3 s |
| daily-tournaments-play-check.ts@2/4 | pass | 23.0 s |

### e (running, 31 entries, 5.6 min)

| Check | Result | Time |
| --- | --- | --- |
| account-screens-check.ts | pass | 5.5 s |
| accounts-check.ts | pass | 8.7 s |
| action-demos-check.ts | pass | 6.0 s |
| arcade-early-check.ts | pass | 3.2 s |
| attention-levels-check.ts | fail | 68.6 s |
| badges-check.ts | pass | 9.8 s |
| brain-profile-check.tsx | pass | 8.7 s |
| bubble-levels-check.ts | fail | 18.5 s |
| category-pool-check.ts | pass | 1.0 s |
| cosmetics-art-check.ts | pass | 0.8 s |
| cosmetics-withdrawn-check.ts | pass | 4.8 s |
| customise-looks-db-check.ts | pass | 7.5 s |
| daily-check.ts | pass | 41.4 s |
| depth-swapword-check.ts | pass | 21.6 s |
| depth4-check.ts | pass | 33.3 s |
| dig-check.ts | pass | 3.2 s |
| economy-check.ts | pass | 6.2 s |
| final-hold-check.ts | fail | 5.7 s |
| forget-user-check.ts | pass | 6.8 s |
| friends-check.ts | pass | 7.8 s |
| friends-ui-check.tsx | pass | 3.2 s |
| guest-cleanup-index-check.ts | pass | 11.9 s |
| haptics-check.tsx | pass | 19.5 s |
| hills-check.ts | pass | 5.9 s |
| hills-ui-check.tsx | fail | 1.7 s |
| hotfloor-flip-check.ts | pass | 0.6 s |
| iceslide-portals-check.ts | pass | 9.6 s |
| identity-art-check.ts | pass | 5.2 s |
| identity-everywhere-check.tsx | fail | 6.3 s |
| ink-line-check.ts | pass | 0.1 s |
| ink-rev3-fix-check.ts | pass | 5.8 s |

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
