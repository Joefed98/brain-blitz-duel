# Suite dry run, third pass: re-run of failures and new checks

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22` at `c079d999`. Quick (normal) depth, `bun scripts/run-checks.ts --json`, 20 entries at a time.

**So far 100 of 311 entries: 90 pass, 10 fail, 0 timeout.**

## This pass

The second pass ([suite-dry-run-580bb7ee.md](suite-dry-run-580bb7ee.md)) is finished. The head then moved to `c079d999`, which changed 2539 files outside `docs/`. No dependency changes.

So this pass runs the 159 entries that failed before and still exist under the same name, every part of the checks whose split changed, and 125 entries that are new on this head: 311 in all. It does not re-run the entries that passed on `580bb7ee`, although many of the files they read have changed, so it is not a full run of this head. The theme check is now split into 104 parts, not 96, so the 4 theme failures from the second pass are not re-run.


## Failures and timeouts

| Check | Result | Time | First failing line | Reading | In batch health | On 580bb7ee |
| --- | --- | --- | --- | --- | --- | --- |
| depth-topup-check.ts@1/2 | fail | 48 s | ✗ sudoku (fresh seeds): near-perfect median 150–165 (148) | Balance line: near-perfect Sudoku median 148, wanted 150 to 165. Real shortfall against the bar or a stale bar; needs Joe. | no | same first line |
| cards-levels-order-check.ts | fail | 28 s | FAIL tripeaks: expert is clearly below hard (average −18.5, elite −0.0, human +3.3) | The check's bot now gets through Tri Peaks and finds Expert not clearly below Hard (average -18.5, needs more of a gap). A new failure behind the old tool fault; a level balance line. | no | failed, differently |
| logic-1-steps-check.ts | fail | 74 s | FAIL sudoku: Hard (180.5) is at least 5 below Normal (177.6) for the great bot | Level balance: bot averages for Sudoku and Colour Flood are not 5 points apart between levels. Stale after the Logic build, or the levels need tuning; needs Joe. | no | same first line |
| deal-identity-check.ts@4/4 | fail | 80 s | FAIL rooms: 16 whole rooms identical to main (16 differ) | Whole rooms differ from origin/main; likely this batch's new stamps. Not confirmed. | listed there as fixed | same first line |
| round-engine-parity-check.ts | fail | 43 s | FAIL deals: room\|1\|8 deals differently | Deals differ from the frozen copy at git da93f5d; expected if this batch re-stamps games, but not confirmed. | still failing there | same first line |
| practice-challenges-check.ts | fail | 8 s | FAIL sudoku.speed: 2 s later it isn't (40) | Sudoku and Target speed parts do not match the check (clock change likely); 2 of 2753. Not confirmed. | still failing there | same first line |
| skyline-overhaul-check.ts | fail | 28 s | FAIL: 3 of 1902 High Rise overhaul checks | 1 of 1895; only the summary read. Not confirmed. | listed there as fixed | same first line |
| room-settings-check.tsx | fail | 12 s | FAIL older rooms deal exactly as before (digest 1c2936398f67, recorded d613740eaf5d) | A pinned digest of what older rooms deal no longer matches (got 1c2936398f67, recorded d613740eaf5d). Either a new game changed the digest or older deals changed; CLAUDE.md rule 2 makes this worth checking first. Not settled. | no | failed, differently |
| score-row-other-check.tsx | fail | 1 s | FAIL the games with more than four parts all go through "Other" (3) | 1 of 506: the list of games with an "Other" chip differs. Not confirmed. | still failing there | same first line |
| arcade-device-bottom-check.ts@1/8 | fail | 271 s | FAIL: arcade-device-bottom-check stalled: no result after 270 s (last step: onebolt's layout pass); stopping its browser and dev server | The check stalled for 270 s at One Bolt's layout pass. It failed differently before; a real hang on One Bolt's screen or this container being slow. Not settled. | still failing there | failed, differently |

## Ten slowest checks

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@1/5 | pass | 517 s |
| arcade-play-check.ts@2/5 | pass | 501 s |
| arcade-device-bottom-check.ts@1/8 | fail | 271 s |
| pattern-overhaul-push-levels-check.ts | pass | 228 s |
| d3-attention-ladder-check.ts | pass | 132 s |
| attention-redesign-ladder-check.ts@1/3 | pass | 130 s |
| pattern-redesign-unblock-check.ts | pass | 121 s |
| d6-strategy-levels-check.ts | pass | 103 s |
| deal-identity-check.ts@4/4 | fail | 80 s |
| attention-levels-check.ts | pass | 77 s |

## Every check by name

| Check | Result | Time |
| --- | --- | --- |
| logic-levels-check.ts@1/4 | pass | 40.3 s |
| arcade-room-schedule-check.ts@1/3 | pass | 26.1 s |
| puzzle-input-tuning-check.tsx | pass | 2.4 s |
| reveal-marker-check.ts | pass | 0.4 s |
| room-practice-parity-check.tsx | pass | 10.3 s |
| depth-topup-check.ts@1/2 | fail | 47.9 s |
| cards-levels-order-check.ts | fail | 27.7 s |
| logic-1-steps-check.ts | fail | 74.5 s |
| arcade-tuning-g3-check.ts | pass | 12.4 s |
| arcade-batch1-check.ts | pass | 45.3 s |
| arcade-batch3-check.ts | pass | 16.4 s |
| arcade-tuning-e-check.ts | pass | 31.1 s |
| pattern-overhaul-unblock-levels-check.ts | pass | 14.3 s |
| pattern-overhaul-gravity-levels-check.ts | pass | 21.3 s |
| pattern-overhaul-flow-levels-check.ts | pass | 13.1 s |
| wavefront-phone-check.ts | pass | 9.1 s |
| scoring-bands-check.ts | pass | 14.0 s |
| scoring-rev3-check.ts | pass | 17.2 s |
| ink-v11-check.ts | pass | 13.0 s |
| arcade-room-schedule-check.ts@2/3 | pass | 23.3 s |
| cards-check.ts@1/8 | pass | 40.0 s |
| logic-1-levels-check.tsx | pass | 26.7 s |
| wavefront-expand-check.ts | pass | 10.6 s |
| cross-rev11-check.ts | pass | 57.7 s |
| arcade-tuning-f2-check.ts | pass | 2.9 s |
| speed-tuning-check.ts | pass | 0.8 s |
| deal-identity-check.ts@4/4 | fail | 80.5 s |
| round-engine-parity-check.ts | fail | 43.1 s |
| plus-check.ts | pass | 8.2 s |
| hills-ui-check.tsx | pass | 2.0 s |
| practice-challenges-check.ts | fail | 7.6 s |
| identity-everywhere-check.tsx | pass | 6.0 s |
| arcade-room-schedule-check.ts@3/3 | pass | 32.4 s |
| pattern-logic-oct14-check.ts | pass | 2.1 s |
| presentation-geometry-check.tsx | pass | 0.7 s |
| attention-levels-check.ts | pass | 77.2 s |
| bubble-levels-check.ts | pass | 17.3 s |
| standard-pattern-check.ts | pass | 11.4 s |
| pattern-overhaul-iceslide-check.ts | pass | 8.3 s |
| attention-redesign-ladder-check.ts@1/3 | pass | 129.8 s |
| arcade-tuning-a-check.ts | pass | 7.8 s |
| arcade-tuning-c-check.ts | pass | 40.1 s |
| codeword-check.ts | pass | 31.4 s |
| pattern-overhaul-push-levels-check.ts | pass | 227.7 s |
| sound-on-demand-check.ts | pass | 72.0 s |
| skyline-overhaul-check.ts | fail | 28.0 s |
| wordhunt-levels-check.ts | pass | 29.7 s |
| attention-rework-check.ts | pass | 1.9 s |
| arcade-review-fixes-check.ts | pass | 5.2 s |
| arcade-tuning-g1-check.ts | pass | 2.4 s |
| arcade-tuning-g2-check.ts | pass | 4.5 s |
| attention-overhaul-check.ts | pass | 2.3 s |
| burst-small-check.ts | pass | 7.4 s |
| cards-board-check.ts | pass | 3.5 s |
| cards-board-overhaul-check.ts | pass | 0.9 s |
| cards-nov7-check.ts | pass | 3.7 s |
| cross-ladder-check.ts | pass | 42.1 s |
| d3-attention-ladder-check.ts | pass | 132.4 s |
| d6-cards-levels-check.ts | pass | 24.2 s |
| d6-strategy-levels-check.ts | pass | 102.8 s |
| depth-wordhunt-check.ts | pass | 4.6 s |
| desktop-buttons-check.tsx | pass | 3.0 s |
| economy-neutral-check.ts | pass | 0.5 s |
| expansion-e2-check.ts | pass | 3.2 s |
| hover-ladder-check.ts | pass | 32.2 s |
| hud-channel-check.ts | pass | 5.1 s |
| identity-screens-check.tsx | pass | 8.3 s |
| killer-sudoku-stage-check.tsx | pass | 2.6 s |
| logic-overhaul-1-check.tsx | pass | 4.2 s |
| minefield-logic-check.ts | pass | 2.1 s |
| moments-decisions-check.ts | pass | 1.8 s |
| mp3-gapless-check.ts | pass | 0.2 s |
| number-depth-check.ts | pass | 3.8 s |
| offline-art-check.ts | pass | 0.2 s |
| overcharge-o3-check.ts | pass | 51.0 s |
| overcharge-o4-check.ts | pass | 7.3 s |
| pattern-logic-pictures-check.tsx | pass | 7.5 s |
| pattern-overhaul-demos-check.ts | pass | 1.8 s |
| pattern-overhaul-flow-check.ts | pass | 3.0 s |
| pattern-overhaul-unblock-check.ts | pass | 4.2 s |
| pattern-redesign-unblock-check.ts | pass | 121.4 s |
| room-settings-check.tsx | fail | 12.2 s |
| score-row-other-check.tsx | fail | 1.3 s |
| scoring-audit-arcade-check.ts | pass | 8.8 s |
| scoring-targets-check.ts | pass | 5.9 s |
| security-hardening-check.ts | pass | 5.8 s |
| shop-tryon-check.tsx | pass | 9.9 s |
| sports-demos-check.ts | pass | 1.8 s |
| stage-state-reload-check.tsx | pass | 2.6 s |
| standard-logic-check.ts | pass | 5.2 s |
| standard-number-check.ts | pass | 5.2 s |
| strategy-overhaul-check.ts | pass | 8.8 s |
| strikeout-levels-check.ts | pass | 9.9 s |
| thumb-row-check.tsx | pass | 1.1 s |
| wavefront-wide-check.ts | pass | 39.2 s |
| word-levels-proof-check.ts | pass | 6.1 s |
| word-star-check.ts | pass | 8.7 s |
| arcade-play-check.ts@1/5 | pass | 516.7 s |
| arcade-device-bottom-check.ts@1/8 | fail | 271.0 s |
| arcade-play-check.ts@2/5 | pass | 501.1 s |
