# Suite dry run, third pass: re-run of failures and new checks

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22` at `c079d999`. Quick (normal) depth, `bun scripts/run-checks.ts --json`, 20 entries at a time.

**So far 311 of 311 entries: 274 pass, 34 fail, 3 timeout.**

## This pass

The second pass ([suite-dry-run-580bb7ee.md](suite-dry-run-580bb7ee.md)) is finished. The head then moved to `c079d999`, which changed 2539 files outside `docs/`. No dependency changes.

So this pass runs the 159 entries that failed before and still exist under the same name, every part of the checks whose split changed, and 125 entries that are new on this head: 311 in all. It does not re-run the entries that passed on `580bb7ee`, although many of the files they read have changed, so it is not a full run of this head. The theme check is now split into 104 parts, not 96, so the 4 theme failures from the second pass are not re-run.

## This pass is finished

All 311 entries ran: 274 pass, 34 fail and 3 time out, in 30 check files. Against `580bb7ee`, 20 of the 37 fail with the same first line, 11 fail differently and 6 are new on this head. 16 are in `docs/batch-health-dec24.md` (14 as still failing, 2 as fixed).

Worth looking at first (none confirmed on a phone):

- Fission's control is not between the arena and the bottom edge at three phone sizes (`arcade-play-check` 4 of 5).
- Whack and Tendrop: the check finds no drawn world on phone, tablet or computer (`arena-world-check`).
- The reveal beat is not drawn over a still, bright board in any of four cases (`beat-hold-browser-check`).
- A touch tap on Report stores no row, and other carried-over failures are in the table below.

The batch head has since moved to `9789dc48`; this pass stays on `c079d999`.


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
| room-settings-check.tsx | fail | 12 s | FAIL older rooms deal exactly as before (digest 1c2936398f67, recorded d613740eaf5d) | The digest of the round order for older room settings no longer matches (got 1c2936398f67, recorded d613740eaf5d). The check works it out from today's game pool (pickRoundOrder), so newly added games most likely explain it, and started rooms keep their stored order. Not proved. | no | failed, differently |
| score-row-other-check.tsx | fail | 1 s | FAIL the games with more than four parts all go through "Other" (3) | 1 of 506: the list of games with an "Other" chip differs. Not confirmed. | still failing there | same first line |
| arcade-device-bottom-check.ts@1/8 | fail | 271 s | FAIL: arcade-device-bottom-check stalled: no result after 270 s (last step: onebolt's layout pass); stopping its browser and dev server | Last step: One Bolt. The part did not finish inside its 270 s limit. Three parts of this check did the same, each at a different game, so it reads as the parts now being too big for this container (more games) rather than one hung screen. Not settled. | still failing there | failed, differently |
| arcade-device-bottom-check.ts@2/8 | fail | 271 s | FAIL: arcade-device-bottom-check stalled: no result after 270 s (last step: downhill's layout pass); stopping its browser and dev server | Last step: Downhill. The part did not finish inside its 270 s limit. Three parts of this check did the same, each at a different game, so it reads as the parts now being too big for this container (more games) rather than one hung screen. Not settled. | still failing there | failed, differently |
| beat-hold-browser-check.tsx | fail | 51 s | FAIL practice solve: the beat is drawn over the still, bright board | In practice and room, solved and unfinished, the beat is not drawn over a still, bright board. All four cases fail, so reads as a real change to the reveal beat or a check left behind by it. Not settled. | no | failed, differently |
| arcade-play-check.ts@4/5 | fail | 583 s | FAIL burst      runs  1 · ticks  950 · timer 90→75 s · frame 16.7 ms (baseline 16.7) · max step 11.5 px/tick (ball0 at tick 881) | Fission: the control is not between the arena and the bottom edge at 375x667, 390x700 and 390x844. Same area as the Fission controls finding on 580bb7ee; reads as a real layout fault, worth a phone test. | no | failed, differently |
| arcade-lowend-check.ts | fail | 196 s | FAIL: arcade low-end: 1 problem(s) | A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. | no | same first line |
| arcade-device-bottom-check.ts@3/8 | fail | 271 s | FAIL: arcade-device-bottom-check stalled: no result after 270 s (last step: slipstream's layout pass); stopping its browser and dev server | Last step: Slipstream. The part did not finish inside its 270 s limit. Three parts of this check did the same, each at a different game, so it reads as the parts now being too big for this container (more games) rather than one hung screen. Not settled. | still failing there | failed, differently |
| bottom-clearance-check.ts@6/8 | fail | 368 s | FAIL swapword (Swapword): 1 problem(s) | Swapword at 390x844 with a home bar: the bottom strip steps from #13302f to #112d2d at y=798. A faint visible seam, if the check is right. | no | failed, differently |
| celebrations-check.tsx | fail | 217 s | FAIL: 6 of 92 browser checks failed | 1 of 91 browser checks; only the summary read. Not confirmed. | no | same first line |
| fission-repeat-check.ts | fail | 63 s | FAIL: 10 problems | 3 problems; only the summary read. Not confirmed. | no | same first line |
| app-shell-check.ts | fail | 121 s | 59155 \|   if (error.error.name === "TimeoutError") | Playwright threw a timeout while reading a value; likely slowness here. Not confirmed. | still failing there | same first line |
| practice-flow-check.ts@4/5 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 6 other process(es) that carried its token) | Ran past the 300 s limit here. It failed on cc1efa80 too; the log shows no failing line, so most likely this container being slow or a step that never appears. Not settled. | no | same first line |
| arcade-device-bottom-check.ts@4/8 | fail | 271 s | FAIL: arcade-device-bottom-check stalled: no result after 270 s (last step: onematch's layout pass); stopping its browser and dev server | Last step: One Match. The same 270 s stall as parts 1 to 3; most likely the parts now being too big for this container. Not settled. | still failing there | failed, differently |
| number-demos-check.ts@2/2 | fail | 83 s | FAIL kakuro: the intro's demo never submitted | The Kakuro intro demo never submits. Not confirmed. | no | same first line |
| reveal-beat-check.ts | fail | 59 s | FAIL Box Six 390x844: the settled board is main's size ({"w":324,"h":324,"rMin":7.5600000000000005}, main {"sw":358,"sh":576,"w":328,"h":328,"boards":1,"rMin":7.14,"rMax":7.42}) | Box Six settled board is 324 px against main's 328 (1 of 3781). Not confirmed. | no | same first line |
| three-switch-check.ts | fail | 318 s | error: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5196/practice?game=tilt | Tilt never rendered and the dev server then refused connections; likely no 3D graphics or slowness here. Not confirmed. | no | same first line |
| arcade-play-desktop-check.ts@1/2 | fail | 799 s | FAIL racing     runs  0 · ticks  859 · timer NaN→NaN s · frame 19.5 ms (baseline 16.7) · max step 0.0 px/tick | On the desktop layout the Racing run never starts (0 runs, timer NaN); on 580bb7ee it was Vertigo. A different game each time points to this container (no GPU) more than to one game. Not settled. | no | failed, differently |
| pattern-overhaul-iceslide-levels-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 6 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | no | same first line |
| pattern-redesign-gravity-browser-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 3 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | no | same first line |
| three-tilt-browser-check.ts | fail | 319 s | error: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5192/practice?game=tilt | Tilt never rendered and the dev server then refused connections; likely no 3D graphics or slowness here. Not confirmed. | no | same first line |
| account-flow-check.ts | fail | 187 s | FAIL 1. sign-up: threw waitForFunction: Timeout 60000ms exceeded. \|     at <anonymous> (/home/user/bbd-suite/scripts/account-flow-check.ts:168:16) \|     at <anonymous> (/home/user/bbd-suite/scripts/account-flow-check.t [more] | The dev server stopped answering (connection refused) partway; likely this machine. Not confirmed. | no | same first line |
| chat-report-check.ts | fail | 270 s | FAIL 390x844 touch tap: the report is stored with its reason, the reporter, the sender, the message and the name (no row) | A touch tap on Report at 390x844 stores no row. Differs from cc1efa80's failure; reads as a possible real fault, worth a phone test. Not settled. | no | same first line |
| answer-board-size-check.ts | fail | 964 s | FAIL tilegrid 375x667: cell radius null below reference 5.395 (main 5.395) | Tile Grid at 375x667: the answer board's cell radius cannot be read (null). Differs from the Nonogram failure before; a new board the check does not know, or a missing radius. Not settled. | still failing there | failed, differently |
| arena-world-check.ts@1/8 | fail | 151 s | FAIL: arena-world-check (part 1/8): 1 problem(s) | Minesweeper draws a different world size on phone, sideways tablet and computer, which the check does not allow. A layout rule the game does not follow, or one it should be excused from. The split changed here, so parts do not compare with 580bb7ee. | still failing there | new on this head |
| arena-world-check.ts@5/8 | fail | 152 s | FAIL: arena-world-check (part 5/8): 3 problem(s) | Tendrop: no world found to measure on all three devices (NaN). Same as Whack. The split changed here, so parts do not compare with 580bb7ee. | still failing there | new on this head |
| arena-world-check.ts@2/8 | fail | 153 s | FAIL: arena-world-check (part 2/8): 1 problem(s) | Orbit draws a different world size on the phone than on tablet and computer. Same kind of finding as Minesweeper. The split changed here, so parts do not compare with 580bb7ee. | still failing there | new on this head |
| arena-world-check.ts@4/8 | fail | 150 s | FAIL: arena-world-check (part 4/8): 3 problem(s) | Whack: no world found to measure on all three devices (NaN). Likely a new look the check does not know how to read; if not, the arena is blank. Worth a look. The split changed here, so parts do not compare with 580bb7ee. | still failing there | new on this head |
| arena-world-check.ts@8/8 | fail | 133 s | FAIL: arena-world-check (part 8/8): 1 problem(s) | Inkbridge is drawn smaller on the sideways tablet (400x748) than on the phone (390x776). A small real layout shortfall by the check's rule. The split changed here, so parts do not compare with 580bb7ee. | still failing there | new on this head |
| no-clock-ui-check.ts | fail | 146 s | ✗ round: TimeoutError: waitForSelector: Timeout 90000ms exceeded. | A new check on this head: its round and ends screens never appeared within 90 s (21 of 23). Real fault or this container being slow; not settled. | no | new on this head |

## Ten slowest checks

| Check | Result | Time |
| --- | --- | --- |
| answer-board-size-check.ts | fail | 964 s |
| arcade-play-desktop-check.ts@1/2 | fail | 799 s |
| desktop-layout-check.ts@1/3 | pass | 607 s |
| arcade-play-check.ts@4/5 | fail | 583 s |
| arcade-play-check.ts@3/5 | pass | 552 s |
| arcade-play-check.ts@1/5 | pass | 517 s |
| arcade-play-check.ts@2/5 | pass | 501 s |
| safe-area-screens-check.tsx | pass | 394 s |
| bottom-clearance-check.ts@7/8 | pass | 373 s |
| bottom-clearance-check.ts@6/8 | fail | 368 s |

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
| arcade-device-bottom-check.ts@2/8 | fail | 271.0 s |
| arcade-play-check.ts@3/5 | pass | 552.4 s |
| beat-hold-browser-check.tsx | fail | 50.8 s |
| arcade-play-check.ts@4/5 | fail | 582.8 s |
| safe-area-screens-check.tsx | pass | 394.0 s |
| arcade-lowend-check.ts | fail | 195.7 s |
| bottom-clearance-check.ts@1/8 | pass | 334.3 s |
| bottom-clearance-check.ts@2/8 | pass | 335.6 s |
| arcade-device-bottom-check.ts@6/8 | pass | 172.1 s |
| arcade-room-practice-check.ts@2/3 | pass | 191.3 s |
| bottom-clearance-check.ts@3/8 | pass | 337.4 s |
| arcade-device-bottom-check.ts@7/8 | pass | 171.1 s |
| arcade-room-practice-check.ts@3/3 | pass | 197.7 s |
| bottom-clearance-check.ts@4/8 | pass | 349.8 s |
| arcade-device-bottom-check.ts@8/8 | pass | 202.3 s |
| arcade-device-bottom-check.ts@3/8 | fail | 271.0 s |
| countdown-preview-check.ts@1/2 | pass | 143.6 s |
| bottom-clearance-check.ts@6/8 | fail | 367.8 s |
| bottom-clearance-check.ts@7/8 | pass | 373.0 s |
| bottom-clearance-check.ts@8/8 | pass | 354.7 s |
| celebrations-check.tsx | fail | 217.4 s |
| room-extras-check.ts | pass | 198.5 s |
| arcade-room-practice-check.ts@1/3 | pass | 190.8 s |
| fission-repeat-check.ts | fail | 63.3 s |
| app-shell-check.ts | fail | 121.2 s |
| practice-flow-check.ts@4/5 | timeout | 300.1 s |
| goal-line-check.ts@1/3 | pass | 36.5 s |
| goal-line-check.ts@2/3 | pass | 36.6 s |
| goal-line-check.ts@3/3 | pass | 36.4 s |
| arcade-device-bottom-check.ts@4/8 | fail | 271.0 s |
| number-demos-check.ts@2/2 | fail | 83.1 s |
| moments-intro-check.ts | pass | 167.8 s |
| cards-offline-stamps-check.ts | pass | 4.9 s |
| landscape-check.ts | pass | 290.6 s |
| reveal-beat-check.ts | fail | 58.6 s |
| three-switch-check.ts | fail | 317.6 s |
| desktop-layout-check.ts@1/3 | pass | 607.1 s |
| desktop-layout-check.ts@2/3 | pass | 295.6 s |
| desktop-layout-check.ts@3/3 | pass | 291.0 s |
| arcade-play-desktop-check.ts@1/2 | fail | 798.6 s |
| pattern-overhaul-iceslide-levels-check.ts | timeout | 300.1 s |
| pattern-redesign-gravity-browser-check.ts | timeout | 300.1 s |
| three-tilt-browser-check.ts | fail | 319.2 s |
| account-flow-check.ts | fail | 187.4 s |
| chat-report-check.ts | fail | 270.4 s |
| small-text-check.ts | pass | 101.5 s |
| puzzle-frame-check.ts | pass | 220.3 s |
| answer-board-size-check.ts | fail | 963.6 s |
| hud-contrast-check.ts | pass | 182.5 s |
| no-wrap-check.tsx@82/126 | pass | 225.5 s |
| no-wrap-check.tsx@74/126 | pass | 229.2 s |
| no-wrap-check.tsx@101/126 | pass | 232.1 s |
| no-wrap-check.tsx@42/126 | pass | 239.2 s |
| no-wrap-check.tsx@43/126 | pass | 228.9 s |
| no-wrap-check.tsx@97/126 | pass | 222.5 s |
| no-wrap-check.tsx@106/126 | pass | 228.8 s |
| no-wrap-check.tsx@107/126 | pass | 225.5 s |
| no-wrap-check.tsx@81/126 | pass | 233.2 s |
| no-wrap-check.tsx@99/126 | pass | 224.8 s |
| arcade-self-replay-check.ts@1/8 | pass | 114.9 s |
| arcade-self-replay-check.ts@5/8 | pass | 128.5 s |
| arcade-self-replay-check.ts@2/8 | pass | 109.5 s |
| arcade-self-replay-check.ts@6/8 | pass | 99.6 s |
| arcade-self-replay-check.ts@3/8 | pass | 126.7 s |
| arcade-self-replay-check.ts@7/8 | pass | 131.4 s |
| arcade-self-replay-check.ts@4/8 | pass | 141.6 s |
| arcade-self-replay-check.ts@8/8 | pass | 144.2 s |
| arcade-fill-check.ts@1/6 | pass | 233.9 s |
| arcade-fill-check.ts@4/6 | pass | 219.0 s |
| arcade-fill-check.ts@2/6 | pass | 209.5 s |
| arcade-fill-check.ts@5/6 | pass | 200.8 s |
| arcade-fill-check.ts@3/6 | pass | 213.0 s |
| arcade-fill-check.ts@6/6 | pass | 196.6 s |
| desktop-geometry-check.tsx@1/3 | pass | 92.8 s |
| desktop-geometry-check.tsx@2/3 | pass | 97.8 s |
| desktop-geometry-check.tsx@3/3 | pass | 63.9 s |
| desktop-fairness-check.ts@1/2 | pass | 68.4 s |
| desktop-fairness-check.ts@2/2 | pass | 106.6 s |
| arena-world-check.ts@1/8 | fail | 151.0 s |
| arena-world-check.ts@5/8 | fail | 152.3 s |
| arena-world-check.ts@2/8 | fail | 152.5 s |
| arena-world-check.ts@6/8 | pass | 152.9 s |
| arena-world-check.ts@3/8 | pass | 152.5 s |
| arena-world-check.ts@7/8 | pass | 139.4 s |
| arena-world-check.ts@4/8 | fail | 150.3 s |
| arena-world-check.ts@8/8 | fail | 133.5 s |
| ranked-fairness-check.ts@1/2 | pass | 18.1 s |
| ranked-fairness-check.ts@2/2 | pass | 31.9 s |
| reliability-tournaments-check.ts | pass | 11.2 s |
| reliability-ranked-check.ts | pass | 19.8 s |
| rated-sign-of-life-check.ts | pass | 13.4 s |
| reliability-practice-check.ts | pass | 7.6 s |
| reliability-rewards-check.ts | pass | 7.1 s |
| guest-unsent-check.ts | pass | 1.2 s |
| arcade-b-check.ts | pass | 99.5 s |
| arcade-b-legacy-check.ts | pass | 3.9 s |
| blowfirst-check.ts | pass | 14.2 s |
| blueprint-kept-check.ts | pass | 5.2 s |
| box-figures-check.tsx | pass | 0.1 s |
| breaker-launch-check.ts | pass | 6.4 s |
| bringdown-check.ts | pass | 20.5 s |
| cast-db-check.ts | pass | 4.2 s |
| closed-board-check.tsx | pass | 8.9 s |
| codebreaker-probes-check.ts | pass | 27.0 s |
| coin-balance-check.tsx | pass | 2.9 s |
| cross19-check.ts | pass | 4.1 s |
| event-ticker-check.ts | pass | 0.6 s |
| fair-commits-check.ts | pass | 0.9 s |
| fair-intro-check.tsx | pass | 12.9 s |
| flip-pairs-check.ts | pass | 2.5 s |
| fragile-check.ts | pass | 13.0 s |
| hill-one-try-check.ts | pass | 6.6 s |
| hitme-check.ts | pass | 22.0 s |
| ink-anchor-check.ts | pass | 15.7 s |
| joulz-finale-check.ts | pass | 10.9 s |
| joulz-finale-sheet-check.tsx | pass | 0.3 s |
| live-attempt-check.ts | pass | 7.7 s |
| live-blockzone-check.ts | pass | 12.2 s |
| live-bundle-check.ts | pass | 8.3 s |
| live-crowd-check.ts | pass | 11.1 s |
| live-crowd-settle-check.ts | pass | 14.2 s |
| live-crowd-worker-check.ts | pass | 51.7 s |
| live-cueball-check.ts | pass | 25.3 s |
| live-curlchamp-check.ts | pass | 10.2 s |
| live-field-check.ts | pass | 2.5 s |
| live-field-worker-check.ts | pass | 61.0 s |
| live-gate-check.ts | pass | 3.2 s |
| live-host-check.ts | pass | 6.8 s |
| live-judge-check.ts | pass | 0.9 s |
| live-legal-check.ts | pass | 0.1 s |
| live-log-check.ts | pass | 8.0 s |
| live-protocol-check.ts | pass | 0.1 s |
| live-puck-rush-check.ts | pass | 5.2 s |
| live-rally-check.ts | pass | 3.1 s |
| live-rules-check.ts | pass | 12.0 s |
| live-secret-check.ts | pass | 0.2 s |
| live-settle-check.ts | pass | 14.3 s |
| live-show-app-check.ts | pass | 7.1 s |
| live-show-check.ts | pass | 0.7 s |
| live-show-line-check.ts | pass | 4.0 s |
| live-show-worker-check.ts | pass | 71.7 s |
| live-silence-check.ts | pass | 0.2 s |
| live-sprint-check.ts | pass | 6.9 s |
| live-verdict-check.ts | pass | 4.8 s |
| live-wake-check.ts | pass | 0.1 s |
| live-worker-check.ts | pass | 39.4 s |
| mahjong-two-check.ts | pass | 4.4 s |
| no-clock-grade-check.ts | pass | 19.6 s |
| no-clock-server-check.ts | pass | 7.1 s |
| onebolt-check.ts | pass | 11.6 s |
| onematch-200-check.ts | pass | 7.2 s |
| onematch-check.ts | pass | 3.8 s |
| pastlives-check.ts | pass | 33.3 s |
| pipeline-auto-check.ts | pass | 2.6 s |
| promotion-hit-check.tsx | pass | 0.1 s |
| push-walk-check.ts | pass | 4.3 s |
| puzzles-a-check.ts | pass | 10.4 s |
| puzzles-b-legacy-check.ts | pass | 5.3 s |
| reactor3-check.ts | pass | 13.3 s |
| rival-away-check.tsx | pass | 1.5 s |
| roster-moves-check.ts | pass | 4.3 s |
| round-waiting-check.tsx | pass | 1.1 s |
| security-authority-check.ts | pass | 7.2 s |
| security-door-check.ts | pass | 6.7 s |
| security-hill-answer-check.ts | pass | 24.1 s |
| security-logout-check.ts | pass | 25.5 s |
| security-outage-check.ts | pass | 6.0 s |
| security-room-audience-check.ts | pass | 6.1 s |
| security-table-access-check.ts | pass | 8.3 s |
| sender-check.ts | pass | 26.7 s |
| stampede-check.ts | pass | 26.2 s |
| storm-three-check.ts | pass | 6.9 s |
| swerve-auto-check.ts | pass | 11.0 s |
| tightfit-200-check.ts | pass | 13.5 s |
| tightfit-check.ts | pass | 18.6 s |
| trail-excursion-check.ts | pass | 8.5 s |
| turntable-trains-check.ts | pass | 22.3 s |
| welcome-check.ts@1/3 | pass | 170.8 s |
| signed-finish-check.ts@1/2 | pass | 157.2 s |
| welcome-check.ts@2/3 | pass | 161.6 s |
| signed-finish-check.ts@2/2 | pass | 118.5 s |
| welcome-check.ts@3/3 | pass | 148.4 s |
| event-ticker-room-check.ts@1/6 | pass | 94.5 s |
| event-ticker-room-check.ts@2/6 | pass | 91.3 s |
| event-ticker-room-check.ts@3/6 | pass | 98.5 s |
| event-ticker-room-check.ts@4/6 | pass | 95.4 s |
| event-ticker-room-check.ts@5/6 | pass | 97.0 s |
| event-ticker-room-check.ts@6/6 | pass | 98.8 s |
| event-ticker-frames-check.ts@1/3 | pass | 72.5 s |
| event-ticker-frames-check.ts@2/3 | pass | 72.8 s |
| event-ticker-frames-check.ts@3/3 | pass | 79.2 s |
| live-show-tv-check.ts | pass | 55.5 s |
| no-clock-ui-check.ts | fail | 146.4 s |
| cast-check.ts@1/10 | pass | 66.2 s |
| cast-check.ts@2/10 | pass | 58.8 s |
| cast-check.ts@3/10 | pass | 45.9 s |
| cast-check.ts@4/10 | pass | 42.6 s |
| cast-check.ts@5/10 | pass | 40.7 s |
| cast-check.ts@6/10 | pass | 34.0 s |
| cast-check.ts@7/10 | pass | 41.2 s |
| cast-check.ts@8/10 | pass | 44.1 s |
| cast-check.ts@9/10 | pass | 44.5 s |
| cast-check.ts@10/10 | pass | 46.2 s |
| offline-practice-check.ts@1/8 | pass | 223.2 s |
| offline-practice-check.ts@2/8 | pass | 225.8 s |
| offline-practice-check.ts@3/8 | pass | 262.7 s |
| offline-practice-check.ts@4/8 | pass | 264.2 s |
| offline-practice-check.ts@5/8 | pass | 228.3 s |
| offline-practice-check.ts@6/8 | pass | 244.8 s |
| offline-practice-check.ts@7/8 | pass | 241.1 s |
| offline-practice-check.ts@8/8 | pass | 252.8 s |
