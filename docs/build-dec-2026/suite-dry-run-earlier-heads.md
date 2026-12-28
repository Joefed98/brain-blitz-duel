# Full suite dry run, earlier heads (kept for reference; not the current results)

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22`, which moved during the run. Head each part ran on: `8bfc4c21`: a, b; `dd40e106`: c, d, e; `70772f0c`: f, g; `31d546b6`: play1, play2, play3, play4, play5, play6, play7, play8, play9, play10, play11, play12, play13, play14, play15, play17, play18, play19, play20; `b04046f2`: play21, play22, play23, play24, play25, play-theme-1, play-theme-2, play-theme-3, play-theme-4, play-theme-5, play-theme-6; `98a5a167`: play-theme-7; `010f081b`: play-theme-8, play-nowrap-1, play-nowrap-2. Entries that read a later change are re-run at the end on the newest head. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 40 of 48 parts finished. So far 1150 check entries: 889 pass, 246 fail, 15 timeout.**

## The head moved

The run began at `6809c090`. While parts a to c were running, about 30 merges landed (all the looks branches, batch health, rooms scoring, server cost and more: over 2,600 files). Every part reads files that changed, so that run was stopped and the whole suite restarted at `8bfc4c21`. Nothing from the old head is counted below.

It moved again to `dd40e106` when parts a and b had finished (26 files: check lines, the batch health page, `vertigoSteer.ts`, `heldDevice.ts`, `roomScoring.server.ts`). Part c was restarted on it, and 71 entries of parts a and b were queued for a re-run.

It moved a third time, to `70772f0c`, after part e (689 files: the looks and polish merges up to #903). Part f was restarted on it. 321 entries of parts a to e read a changed file and are re-run at the end; until then their results, failures included, are from the older head. No part a to e gained or lost an entry.

It moved again to `31d546b6` (130 files: checks following the signed looks); the run switched after part g. It moved once more, to `b04046f2` (56 files: the Practice and countdown flow, #909); the run switches after play20. Entries of parts a to g that read a changed file are re-run at the end, and so is everything that failed in a browser part. Browser checks that passed before a change are **not** re-run. #909 also added six entries to parts already run (practice-flow and room-go in play15 and play20); they run with the re-runs.

It moved again to `98a5a167` (merges up to #945: polish to signed pictures, rooms and lobby, room moments; 842 files), after the sixth theme part. Theme parts 7 and 8 and all the no-wrap parts run on it; no-wrap is now 108 parts, not 96. Everything that failed in a browser part, and every entry of parts a to g that reads a changed file, is re-run at the end on this head. Browser checks that passed earlier are **not** re-run. The new entries (`countdown-frames-check` in twelfths, `room-moment-timings-check`) run with the re-runs.

The container restarted during theme part 8 (about 14:20 UTC, 25 December); that part was started again, on `010f081b` (one file newer: `results-meter-check` follows the signed reveal timing, so it is re-run at the end).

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
| f | arcade-tuning-a-check.ts | fail | 11 s | FAIL: 3 of 1402 Tuning A checks | 3 of 1402; only the summary read. Probably newer arcade stamps. Not confirmed. | no |
| f | arcade-tuning-c-check.ts | fail | 56 s | FAIL: 3 of 1865 checks failed: | 3 of 1865; only the summary read. Probably newer arcade stamps. Not confirmed. | no |
| f | codeword-check.ts | fail | 34 s | FAIL: 1 of 6686 Cryptogrid checks | 1 of 6686; only the summary read. Not confirmed. | no |
| f | pattern-overhaul-push-levels-check.ts | fail | 293 s | FAIL normal: pushRev 4 | Likely stale stamp: Push deals pushRev 4, so the live and Normal deals differ from the ones pinned. | no |
| f | skyline-overhaul-check.ts | fail | 28 s | FAIL: 1 of 1895 High Rise overhaul checks | 1 of 1895; only the summary read. Not confirmed. | listed there as fixed |
| f | sound-on-demand-check.ts | fail | 72 s | FAIL the intro's Ready waits for the game's sounds | The intro Ready button should wait for the game sounds (1 of 1414). Could be a real fault from the looks merges. Not confirmed. | no |
| f | wordhunt-levels-check.ts | fail | 3 s | AssertionError: hard 6101: a 6 × 6 board | Hard seed 6101 does not deal the 6 x 6 board the check expects. Not confirmed. | no |
| f | attention-redesign-ladder-check.ts@1/3 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit; likely slowness here. Not confirmed. | no |
| f | arcade-fx-check.ts@1/3 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit; likely slowness here. Not confirmed. | no |
| g | arcade-review-fixes-check.ts | fail | 8 s | FAIL arcade-review-fixes-check: 1 failed, 97 passed | Hover HUD should name the gold stars it counts; likely the looks changed the HUD. Not confirmed. | still failing there |
| g | arcade-tuning-g1-check.ts | fail | 4 s | FAIL arcade-tuning-g1: 1 of 2098 checks failed | Likely stale stamp: Breaker demo stamps the check names are older than the dealt one. Not confirmed. | no |
| g | arcade-tuning-g2-check.ts | fail | 6 s | FAIL arcade-tuning-g2: 6 of 187892 checks failed | Likely stale stamp: rooms deal a newer beatRev (and stage sizes follow it). | no |
| g | attention-overhaul-check.ts | fail | 4 s | FAIL Double Take deals spotRev 5, not 4 | Likely stale stamp: Double Take deals spotRev 5 and Matchmaker pairRev 5, not 4. The "art that is not WebP" lines may be a separate looks change. | still failing there |
| g | attention-rework-check.ts | fail | 3 s | FAIL spotdiff: an overhaul demo is rejected | A Spot the Difference overhaul demo is rejected; likely spotRev 5. Not confirmed. | no |
| g | burst-small-check.ts | fail | 10 s | FAIL burst-small-check: 25 of 418 checks failed | Likely stale stamp: rooms deal burstRev 15 (Overcharge); check expects 14 or earlier. | no |
| g | cards-board-check.ts | fail | 5 s | FAIL cards-board-check: 40 of 17898 checks failed | Cards stamps have moved (40 of 17898); only the summary read. Not confirmed. | no |
| g | cards-board-overhaul-check.ts | fail | 1 s | FAIL the dealt stamps (freecellRev 6, tripeaksRev 4, pyramidRev 4, fiveHandsRev 4, mahjongRev 2) | Likely stale stamp: dealt Cards stamps differ from the list in the check. | no |
| g | cards-nov7-check.ts | fail | 6 s | FAIL cards-nov7-check: 3 of 39 checks failed | 3 of 39; likely the same Cards stamps. Not confirmed. | no |
| g | cross-ladder-check.ts | fail | 54 s | FAIL LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge | Likely stale stamp: LIVE_BANDS line for crossRev. | no |
| g | d3-attention-ladder-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit; likely slowness here. Not confirmed. | no |
| g | d6-cards-levels-check.ts | fail | 27 s | FAIL freecell easy 0: freecellRev 6, an index into the level's D6 bank | Likely stale stamp: Free Cell deals freecellRev 6 with a bank index. | no |
| g | d6-strategy-levels-check.ts | fail | 149 s | FAIL inkbridge easy 0: inkRev 16, level easy | Likely stale stamp: Ink Bridge deals inkRev 16. | no |
| g | depth-d6-check.ts | fail | 9 s | FAIL depth-d6-check: 32 failure(s), 6694 passed | 32 of 6726; only the summary read. Probably newer stamps. Not confirmed. | listed there as fixed |
| g | depth-wordhunt-check.ts | fail | 8 s | FAIL the help states the long words, the gold tile and the 200 maximum | Wordhunt help and intro score lines no longer name the gold tile and 200 as expected; wording changed or a real omission. Not confirmed. | no |
| g | desktop-buttons-check.tsx | fail | 3 s | FAIL desktop-buttons-check: 1 failed, 258 passed | 1 of 259; only the summary read. Not confirmed. | still failing there |
| g | economy-neutral-check.ts | fail | 1 s | FAIL no scoring, grading, replay, matchmaking or timing code imports an economy module: src/lib/duel/roomScoring.server.ts → src/lib/rated/rated.server.ts → src/lib/rated/ratingsAdapter.server.ts → src/lib/rated/rewards. [more] | Scoring code now imports economy and pass modules: roomScoring.server.ts -> rated.server.ts -> ratingsAdapter.server.ts -> rewards. Looks like a real rule break, not a stale check; worth reading first. | no |
| g | expansion-e2-check.ts | fail | 3 s | ✗ rooms deal beatRev 14 (beatRev 13's play with Overcharge; beatRev 12 and 11 before the ladder and the Retro overhaul, beatRev 10 before the scoring standard, beatRev 9 before the phone notes) | Likely stale stamp: rooms deal beatRev 14 and burstRev 14/15. | no |
| g | game-page-poster-check.tsx | fail | 4 s | FAIL every active game has its poster render (104 of 108); the others show their tile | 104 of 108 active games have a poster render; four show their tile. Missing art, likely from the looks or new games. Not confirmed. | still failing there |
| g | hover-ladder-check.ts | fail | 27 s | FAIL LIVE_BANDS names hoverRev 13 (hoverRev 12's play with Overcharge) and its core line | Likely stale stamp: Hover is dealt on a newer hoverRev than 13. | no |
| g | hud-channel-check.ts | fail | 2 s | AssertionError: breaker: its HUD notes a main count ([]) | Breaker HUD notes no main count; likely the signed look removed its drawn text. Not confirmed. | still failing there |
| g | identity-screens-check.tsx | fail | 8 s | FAIL the 10 gems show locked, each with the stars it needs (Unlocks at 10 stars \| Unlocks at 20 stars \| Unlocks at 30 stars \| Unlocks at 50 stars \| Unlocks at 75 stars \| Unlocks at 100 stars \| Unlocks at 125 stars  [more] | The check expects a star total of 249 and set gem thresholds; likely the total moved with new games. Not confirmed. | no |
| g | journeys-fixes-check.tsx | fail | 2 s | FAIL the offline page reloads when the signal returns | The offline page does not reload when the signal returns. Could be a real fault. Not confirmed. | no |
| g | killer-sudoku-stage-check.tsx | fail | 4 s | FAIL easy: the frame's win mark plays the board's own finish | The win mark does not play the board's own finish on any level; likely the looks changed the finish. Could be real. Not confirmed. | no |
| g | logic-overhaul-1-check.tsx | fail | 3 s | FAIL Mosaic: a drag from an empty square fills the run (0 of 4) | requestAnimationFrame is not defined in the test harness: newer component code uses it. Likely the check needs a stub; the Mosaic and Box Six failures follow. | no |
| g | logic-overhaul-2-check.ts | fail | 4 s | FAIL Lamplighter: the dark-squares hint's line is kept from the start | Lamplighter hint line (1 of 168). Not confirmed. | no |
| g | minefield-logic-check.ts | fail | 2 s | FAIL practice stamps name minesRev 3 (minesHoldRev=1 minesRev=9 puzzleScoreRev=3 speedPar=1) | Likely stale stamp: practice stamps name a newer minesRev and tenRev. | no |
| g | moments-decisions-check.ts | fail | 2 s | FAIL N176: src/components/async/AsyncRun.tsx has runOver={runMs !== null && arcadeEndedEarly(runMs)} | AsyncRun.tsx no longer has the exact source line the check looks for. | no |
| g | mp3-gapless-check.ts | fail | 1 s | mp3-gapless-check: FAIL (1 failures, 3800 passed) | 1 of 3801; only the summary read. Not confirmed. | no |
| g | number-depth-check.ts | fail | 5 s | FAIL number-depth-check: 1 of 15003 checks failed | 1 of 15003; only the summary read. Not confirmed. | still failing there |
| g | outpost-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit; likely slowness here. Not confirmed. | no |
| g | overcharge-o3-check.ts | fail | 60 s | FAIL Moon Climb: LIVE_BANDS lists ricoRev 9 | Likely stale stamp: Moon Climb and Orbit moved to newer ricoRev and orbitRev. | no |
| g | overcharge-o4-check.ts | fail | 9 s | FAIL Pull!: the practice stamps follow (clayRev=15 puzzleScoreRev=3 speedPar=1) | Likely stale stamp: Pull! is dealt on clayRev 15. | no |
| g | pattern-attention-speed-review-fixes-check.ts | fail | 1 s | FAIL pattern-attention-speed-review-fixes-check: 1 failed, 77 passed | 1 of 78; only the summary read. Not confirmed. | no |
| g | pattern-logic-pictures-check.tsx | fail | 7 s | FAIL unblock: Normal's cars drawn "10 or more", dealt 9–13 | How-to pictures give figures that differ from what is dealt; the pictures or the check predate new level figures. Not confirmed. | no |
| g | pattern-overhaul-demos-check.ts | fail | 3 s | FAIL: flow: recorded on flowRev 3 | Likely stale stamp: the stored Link demo is on flowRev 3 and no longer fills the board. | no |
| g | pattern-overhaul-flow-check.ts | fail | 3 s | FAIL a new deal carries flowRev 3 (got 4) | Likely stale stamp: Link deals flowRev 4. | no |
| g | pattern-overhaul-unblock-check.ts | fail | 4 s | FAIL seed 11: the live deal is unblockRev 5, not 4 | Likely stale stamp: Gridlock deals unblockRev 5, check expects 4. | no |
| g | pattern-redesign-unblock-check.ts | fail | 123 s | pattern-redesign-unblock-check: FAIL (3 failures, 6485 passes) | 3 of 6488; likely unblockRev 5. Not confirmed. | no |
| g | reduced-motion-end-check.ts | fail | 0 s | FAIL src/components/puzzles/pattern/looks/skid.css: '.skid-fall' (skid-fall) ends on a hidden last frame (opacity 0 or scale 0) under reduced motion; hold it visible there (animation: none) or, if it is a pure effect, li [more] | Animations in the new Pattern looks (skid.css, blueprint.css and others) end hidden under reduced motion. Looks like a real fault from the looks merges; worth reading. | no |
| g | replay-sound-check.tsx | fail | 4 s | ReferenceError: requestAnimationFrame is not defined | requestAnimationFrame is not defined in the test harness; newer component code uses it. Likely the check needs a stub. | no |
| g | reveal-views-check.tsx | fail | 2 s | FAIL 5: Double Take: 1 rows | Image is not defined in the test harness, likely newer art preloading; plus Double Take row count 1 of 25. Not confirmed. | listed there as fixed |
| g | room-settings-check.tsx | fail | 9 s | FAIL Sports alone at its cap deals Pull! (it is in the pool) | Rooms repeat Five Hands or Tri Peaks from the previous room though others are available, and Pull! is missing from a Sports room. Could be a real pool fault; worth reading. | no |
| g | score-row-other-check.tsx | fail | 1 s | FAIL the games with more than four parts all go through "Other" (3) | 1 of 506: the list of games with an "Other" chip differs. Not confirmed. | still failing there |
| g | scoring-audit-arcade-check.ts | fail | 9 s | ✗ cross: LIVE_BANDS reads crossRev 15 (got 18) | Likely stale stamp: crossRev 18, wavRev 19, burstRev 18, skylineRev 15 are dealt. | no |
| g | scoring-targets-check.ts | fail | 6 s | FAIL scoring-targets-check: 2 of 2769 checks failed | Minesweeper stamp read differs, and a goalpost button layout line; 2 of 2769. Not confirmed. | no |
| g | security-hardening-check.ts | fail | 6 s | FAIL 6: no module reads a window stand-in directly (src/puzzles/homerun.tsx, src/puzzles/freekickV8Stage.tsx, src/lib/roundEnd/run.ts) | homerun.tsx, freekickV8Stage.tsx and roundEnd/run.ts read a window stand-in directly. Looks like a real rule break from newer code. | no |
| g | shop-tryon-check.tsx | fail | 10 s | FAIL a themed set's sheet lists every item (Frozen Lake) | A themed set sheet does not list every item (Frozen Lake). Not confirmed. | no |
| g | sports-demos-check.ts | fail | 2 s | FAIL curling: dealt on curlRev 7, the stamp rooms deal, so the demo rule plays it | The Curling demo scores 174 on replay but stored 200. Looks like a demo not re-recorded for a change, or a real fault; worth reading. | still failing there |
| g | stage-state-reload-check.tsx | fail | 4 s | FAIL no + to tap | No "+" button found, so the Exact draft cannot be made or restored; likely the Number look changed the keys. Not confirmed. | no |
| g | standard-logic-check.ts | fail | 7 s | FAIL sudoku finished slow: got 188, want 178 | Sudoku scores differ by a few points (188 v 178); likely the 120 s clock change. Not confirmed. | no |
| g | standard-number-check.ts | fail | 7 s | FAIL Exact slow: got 182, want 179 | Exact slow scores 182, expected 179; likely a clock change. Not confirmed. | no |
| g | strikeout-levels-check.ts | fail | 2 s | AssertionError: easy 20967: the set meets the generator's rules at the level's starting letters | Easy seed 20967 breaks a generator rule for its starting letters. Not confirmed. | no |
| g | thumb-row-check.tsx | fail | 1 s | FAIL: thumb-row-check: 21 of 121 | 21 of 121 control-row checks fail; only the summary read. Likely the looks changed the rows. Not confirmed. | no |
| g | wavefront-wide-check.ts | fail | 47 s | ✗ LIVE_BANDS names wavRev 17 (19) | Likely stale stamp: wavRev 19 is dealt, check names 17. | no |
| g | word-levels-proof-check.ts | fail | 20 s | FAIL wordsmith hard: every dealt board reaches 200 at the human limits inside its clock (4100: 183 at 6.4 s; 4211: 192 at 6.5 s; 4285: 177 at 6.3 s; 4322: 189 at 7.5 s) | Some Hard/Expert Word boards do not reach 200 at the human limits; this breaks a standing rule if confirmed. Worth reading. | no |
| g | word-star-check.ts | fail | 14 s | FAIL wordsmith normal 5: rooms deal wordsmithRev 6, pinned 5 (7 / 5) | Likely stale stamp: Wordsmith deals wordsmithRev 6, pinned 5. | no |
| play1 | arcade-play-check.ts@1/5 | fail | 582 s | FAIL beat       runs  1 · ticks  948 · timer 75→60 s · frame 16.7 ms (baseline 16.7) · max step 0.0 px/tick | Tempo: play column ends at the screen bottom (want 16 px clear). Not confirmed. | no |
| play1 | arcade-device-bottom-check.ts@1/8 | fail | 271 s | FAIL hover (Hover): 1 problem(s) | Layout problems listed (Hover, Spacewalk), then stalled at 270 s; the stall is likely this machine, the layout lines are unconfirmed. | still failing there |
| play2 | arcade-play-check.ts@2/5 | fail | 530 s | FAIL burst      runs  1 · ticks  948 · timer 90→75 s · frame 16.7 ms (baseline 16.7) · max step 11.5 px/tick (ball0 at tick 885) | Arena shape differs from the world aspect (Fission, Meteor, Minefield) and Top Bins bottom gap; likely the looks layouts. Could be real; worth reading. | no |
| play2 | arcade-device-bottom-check.ts@2/8 | fail | 271 s | FAIL swerve (Swerve): 1 problem(s) | Layout problems listed (Swerve, Top Bins, Rally), then stalled at 270 s; the stall is likely this machine, the layout lines are unconfirmed. | still failing there |
| play3 | beat-hold-browser-check.tsx | fail | 61 s | FAIL practice solve: the beat is drawn over the still, bright board | The opening beat and reveal never appear as expected; could be real or slowness here. Not confirmed. | no |
| play3 | first-paint-check.ts | timeout | 300 s | FAIL practice reaction (Flash): did not run | Flash did not run before the time limit; likely slowness here. Not confirmed. | still failing there |
| play3 | arcade-play-check.ts@3/5 | fail | 511 s | FAIL cross      runs  2 · ticks  938 · timer 90→89 s · frame 16.7 ms (baseline 16.7) · max step 26.0 px/tick (walker at tick 43) | Spacewalk arena shape differs from its world aspect. Not confirmed. | no |
| play4 | safe-area-screens-check.tsx | fail | 419 s | FAIL room play header puzzle Box Six 2 of 7 414x896 iPhone 11 home-screen app: goal line at 48: want directly under the header | The goal line is not directly under the puzzle header (Box Six, Don't Break the Chain); likely the new looks moved it. Could be real. | no |
| play4 | arcade-play-check.ts@4/5 | fail | 524 s | FAIL rally      runs  1 · ticks  948 · timer 60→45 s · frame 16.7 ms (baseline 16.7) · max step 8.9 px/tick (ball at tick 444) | Rally: play column ends at the screen bottom (want 16 px clear), like Tempo and Top Bins. Could be a real layout fault; not confirmed. | no |
| play5 | arcade-lowend-check.ts | fail | 115 s | FAIL: arcade low-end: 1 problem(s) | A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. | no |
| play6 | bottom-clearance-check.ts@1/8 | fail | 349 s | FAIL wordsmith (Nucleus): 1 problem(s) | Nucleus: A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. | no |
| play7 | bottom-clearance-check.ts@2/8 | fail | 376 s | FAIL tilegrid (Interlock): 1 problem(s) | Spacewalk lists layout problems (may be real); Interlock is a 90 s page wait. Not confirmed. | no |
| play7 | arcade-device-bottom-check.ts@6/8 | fail | 116 s | FAIL: 1 problem(s) (0/0 games measured) | Snake in the home-screen app: A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. It fails in three parts of this check. | still failing there |
| play7 | arcade-room-practice-check.ts@2/3 | fail | 179 s | FAIL: 24 problems | 24 problems; only the summary read. Not confirmed. | no |
| play8 | bottom-clearance-check.ts@3/8 | fail | 323 s | FAIL wordslide (Slider): 1 problem(s) | Slider and Crowns: A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. | no |
| play8 | arcade-device-bottom-check.ts@7/8 | fail | 114 s | FAIL: 1 problem(s) (0/0 games measured) | Snake again: a 90 s page wait in the home-screen app (reduced motion). Worth running alone to see if it is real. | still failing there |
| play8 | arcade-room-practice-check.ts@3/3 | fail | 168 s | FAIL: 30 problems | 30 problems; only the summary read. Not confirmed. | no |
| play9 | bottom-clearance-check.ts@4/8 | fail | 304 s | FAIL balance (Counterweight): 1 problem(s) | Fission lists 26 layout problems (may be real); Counterweight and Swapword also listed. Not confirmed. | no |
| play9 | arcade-device-bottom-check.ts@8/8 | fail | 115 s | FAIL: 1 problem(s) (0/0 games measured) | Snake again: a 90 s page wait in the home-screen app (reduced effects). Worth running alone to see if it is real. | still failing there |
| play10 | bottom-clearance-check.ts@5/8 | fail | 304 s | FAIL target (Exact): 1 problem(s) | Exact: A page wait ran out at 90 s; likely slowness here. Not confirmed. | no |
| play10 | arcade-device-bottom-check.ts@3/8 | fail | 271 s | FAIL skyline (High Rise): 1 problem(s) | High Rise and Fission layout problems listed, then stalled at 270 s (likely this machine). | still failing there |
| play11 | bottom-clearance-check.ts@6/8 | fail | 352 s | FAIL numhunt (Ascend): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no |
| play11 | arcade-fill-check.ts@1/3 | timeout | 300 s | FAIL hover (Hover): 1 problem(s) | Killed at the time limit after 90 s page waits and listed layout problems; likely slowness, layout lines unconfirmed. | no |
| play12 | bottom-clearance-check.ts@7/8 | fail | 365 s | FAIL spotdiff (Double Take): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no |
| play12 | arcade-fill-check.ts@2/3 | timeout | 300 s | FAIL breaker (Breaker): 1 problem(s) | Killed at the time limit after a 90 s page wait; likely slowness here. Not confirmed. | no |
| play13 | celebrations-check.tsx | fail | 267 s | FAIL: 1 of 91 browser checks failed | 1 of 91 browser checks; only the summary read. Not confirmed. | no |
| play13 | bottom-clearance-check.ts@8/8 | fail | 353 s | FAIL wordhunt (Forage): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no |
| play13 | arcade-fill-check.ts@3/3 | timeout | 300 s | FAIL rally (Rally): 1 problem(s) | Killed at the time limit after 90 s page waits; likely slowness here. Not confirmed. | no |
| play14 | desktop-geometry-check.tsx | fail | 268 s | FAIL maze live 1366x768 DPR 1: column 970.0px wide (max 760) | The Maze column is far wider on desktop than allowed (970 px, max 760). Looks like a real layout fault from the looks; worth reading. | listed there as fixed |
| play14 | room-extras-check.ts | fail | 186 s | FAIL ping puzzle Box Six, 2 players, iphone11-app: ping overlaps play area ({"x":4,"y":100,"w":406,"h":705,"what":"play area"}) | The ping button overlaps the play area in the home-screen app (Box Six, Double Take). Could be a real layout fault; worth reading. | no |
| play14 | countdown-preview-check.ts@2/2 | fail | 131 s | FAIL curling: one still screen, the drawn one gone (0, 0) | Curling: no still screen found (1 of 661). Not confirmed. | no |
| play15 | app-shell-check.ts | fail | 120 s | 59155 \|   if (error.error.name === "TimeoutError") | Playwright threw a timeout while reading a value; likely slowness here. Not confirmed. | still failing there |
| play15 | fission-repeat-check.ts | fail | 43 s | FAIL: 3 problems | 3 problems; only the summary read. Not confirmed. | no |
| play15 | arcade-room-practice-check.ts@1/3 | fail | 173 s | FAIL: 24 problems | 24 problems; only the summary read. Not confirmed. | no |
| play17 | goal-line-check.ts@1/3 | fail | 120 s | FAIL lightup 320x568: no goal line drawn | Lamplighter draws no goal line at any size. Looks like a real fault from its new look; worth reading. | listed there as fixed |
| play17 | goal-line-check.ts@2/3 | fail | 113 s | FAIL lightup 320x568: no goal line drawn | Same Lamplighter missing goal line. | listed there as fixed |
| play17 | goal-line-check.ts@3/3 | fail | 111 s | FAIL lightup 320x568: no goal line drawn | Same Lamplighter missing goal line. | listed there as fixed |
| play18 | room-e2e-check.ts | fail | 176 s | FAIL the host's Start deals the room | The host's Start did not deal the room, then the test harness got a cut-off reply. Could be slowness here; not confirmed. | no |
| play19 | arcade-device-bottom-check.ts@4/8 | fail | 241 s | FAIL bintoss (Swish): 1 problem(s) | Swish, Tempo, Wavefront layout problems listed, with a 90 s page wait. Not confirmed. | still failing there |
| play20 | offline-check.ts | fail | 166 s | FAIL offline storage under 64 MB: 83.4 MB | Offline storage is 83.4 MB, over the 64 MB limit; this one is a measured size, so likely real (new looks art). Also a 90 s page wait. Worth reading. | still failing there |
| play20 | arcade-device-bottom-check.ts@5/8 | fail | 244 s | FAIL bullseye (Flightpath): 1 problem(s) | Flightpath: a 90 s page wait; likely slowness here. Not confirmed. | still failing there |
| play20 | number-demos-check.ts@2/2 | fail | 95 s | FAIL kakuro: the intro's demo never submitted | The Kakuro intro demo never submits. Not confirmed. | no |
| play21 | account-flow-check.ts | fail | 198 s | FAIL 1. sign-up: threw waitForFunction: Timeout 60000ms exceeded. \|     at <anonymous> (/home/user/bbd-suite/scripts/account-flow-check.ts:168:16) \|     at <anonymous> (/home/user/bbd-suite/scripts/account-flow-check.t [more] | The dev server stopped answering (connection refused) partway; likely this machine. Not confirmed. | no |
| play21 | answer-board-size-check.ts | fail | 908 s | FAIL tilegrid 375x667: answer board below 280.29×280.29 (board 0×0, stage 343×504, main board 280.29×280.29 r 5.395–5.395, stage 343×427) | Only dev-server log lines read, including Minesweeper client/server desync messages; worth reading. Not confirmed. | still failing there |
| play21 | balance-nudge-check.ts | fail | 37 s | 59155 \|   if (error.error.name === "TimeoutError") | Playwright timeout error; likely slowness here. Not confirmed. | no |
| play21 | cards-offline-stamps-check.ts | fail | 2 s | AssertionError: Expected values to be strictly equal: | A strictEqual on Cards offline stamps; likely newer Cards stamps. Not confirmed. | no |
| play21 | chat-report-check.ts | fail | 248 s | FAIL 375x667: threw waitForFunction: Timeout 120000ms exceeded. \|     at flow (/home/user/bbd-suite/scripts/chat-report-check.ts:166:9) \|     at async section (/home/user/bbd-suite/scripts/chat-report-check.ts:42:11) | A 120 s page wait ran out; likely slowness here. Not confirmed. | no |
| play21 | hud-contrast-check.ts | fail | 207 s | FAIL hud-contrast-check: 1 problem(s) in 2 texts | 1 contrast problem in 2 texts; only the summary read. Not confirmed. | no |
| play21 | landscape-check.ts | fail | 1 s | AssertionError: Meteor's turned frames drew text to check | Meteor turned sideways draws no text to check; likely the signed look removed it. Not confirmed. | listed there as fixed |
| play21 | moments-intro-check.ts | fail | 210 s | FAIL puckrush at 375×667: the demo box is 301 px tall, under 47 % of the screen (313, the base's best was 311) | Intro demo boxes are shorter than required (Pull!, Vertigo and others). Likely a real layout change from the looks; worth reading. | still failing there |
| play21 | pattern-overhaul-iceslide-levels-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 6 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | no |
| play21 | pattern-redesign-gravity-browser-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 3 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | no |
| play21 | puzzle-frame-check.ts | fail | 198 s | FAIL: puzzle-frame-check: 29 problem(s) | 29 problems; only the summary read. Not confirmed. | still failing there |
| play21 | reveal-beat-check.ts | fail | 73 s | FAIL Box Six 390x844: the settled board is main's size ({"w":324,"h":324,"rMin":7.5600000000000005}, main {"sw":358,"sh":576,"w":328,"h":328,"boards":1,"rMin":7.14,"rMax":7.42}) | Box Six settled board is 324 px against main's 328 (1 of 3781). Not confirmed. | no |
| play21 | small-text-check.ts | fail | 164 s | FAIL small-text-check: 2 problem(s) in 602 texts | Matchmaker reveal: 30 s page waits; likely slowness here. Not confirmed. | no |
| play21 | three-switch-check.ts | fail | 315 s | error: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5196/practice?game=tilt | Tilt never rendered and the dev server then refused connections; likely no 3D graphics or slowness here. Not confirmed. | no |
| play21 | three-tilt-browser-check.ts | fail | 325 s | error: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5192/practice?game=tilt | Tilt never rendered and the dev server then refused connections; likely no 3D graphics or slowness here. Not confirmed. | no |
| play22 | desktop-fairness-check.ts | fail | 189 s | FAIL: desktop fairness: 6 problem(s) | 6 problems; only the summary read. Not confirmed. | still failing there |
| play22 | desktop-layout-check.ts@1/3 | fail | 655 s | FAIL Swish (bintoss, tall) 1440x900: canvas 303px wide for 434px CSS at pixel ratio 1 | Game canvases are drawn at lower resolution than their CSS size on desktop, and Cue Ball takes the tall layout, not rotate. Looks like a real fault; worth reading. | still failing there |
| play22 | arena-world-check.ts@1/4 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 3 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | still failing there |
| play23 | desktop-layout-check.ts@2/3 | fail | 287 s | FAIL Flightpath (bullseye, tall) 1440x900: canvas 303px wide for 434px CSS at pixel ratio 1 | Same desktop canvas size fault on other games. | still failing there |
| play23 | desktop-layout-check.ts@3/3 | fail | 278 s | FAIL Bomb Defusal (bomb, wide) 1440x900: canvas 603px wide for 402px CSS at pixel ratio 1 | Same desktop canvas size fault; Cue Ball takes the tall layout, not rotate. | still failing there |
| play23 | arena-world-check.ts@2/4 | fail | 238 s | FAIL: arena-world-check (part 2/4): 8 problem(s) | 8 problems; only the summary read. Not confirmed. | still failing there |
| play24 | arcade-play-desktop-check.ts@1/2 | fail | 798 s | FAIL orbit      runs  0 · ticks  887 · timer NaN→NaN s · frame 19.8 ms (baseline 16.7) · max step 0.0 px/tick | Frame times under 60 fps (Orbit, Flip, Vertigo): this machine has no GPU, so likely an environment limit. | no |
| play24 | arena-world-check.ts@3/4 | fail | 284 s | FAIL: arena-world-check (part 3/4): 2 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there |
| play25 | arcade-play-desktop-check.ts@2/2 | fail | 812 s | FAIL downhill   runs  0 · ticks  969 · timer NaN→NaN s · frame 45.9 ms (baseline —) · max step 0.0 px/tick | Downhill 45.9 ms a frame and no runs recorded. Slow frames are likely this machine; no runs is worth a look. | no |
| play25 | arena-world-check.ts@4/4 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 3 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | still failing there |
| play-theme-1 | theme-check.tsx@1/80 | fail | 412 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@9/80 | fail | 292 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@17/80 | fail | 297 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@25/80 | fail | 276 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@33/80 | fail | 308 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@41/80 | fail | 277 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@49/80 | fail | 309 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@57/80 | fail | 301 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@65/80 | fail | 302 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-1 | theme-check.tsx@73/80 | fail | 328 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@2/80 | fail | 345 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@10/80 | fail | 294 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@18/80 | fail | 317 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@26/80 | fail | 317 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@34/80 | fail | 319 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@42/80 | fail | 299 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@50/80 | fail | 302 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@58/80 | fail | 302 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@66/80 | fail | 319 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-2 | theme-check.tsx@74/80 | fail | 338 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@3/80 | fail | 344 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@11/80 | fail | 324 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@19/80 | fail | 306 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@27/80 | fail | 285 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@35/80 | fail | 304 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@43/80 | fail | 297 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@51/80 | fail | 295 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@59/80 | fail | 295 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@67/80 | fail | 296 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-3 | theme-check.tsx@75/80 | fail | 272 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@4/80 | fail | 282 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@12/80 | fail | 273 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@20/80 | fail | 272 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@28/80 | fail | 272 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@36/80 | fail | 267 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@44/80 | fail | 275 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@52/80 | fail | 260 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@60/80 | fail | 261 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@68/80 | fail | 281 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-4 | theme-check.tsx@76/80 | fail | 282 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@5/80 | fail | 271 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@13/80 | fail | 279 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@21/80 | fail | 279 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@29/80 | fail | 294 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@37/80 | fail | 297 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@45/80 | fail | 275 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@53/80 | fail | 283 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@61/80 | fail | 254 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@69/80 | fail | 258 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-5 | theme-check.tsx@77/80 | fail | 287 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@6/80 | fail | 270 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@14/80 | fail | 277 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@22/80 | fail | 249 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@30/80 | fail | 253 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@38/80 | fail | 281 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@46/80 | fail | 288 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@54/80 | fail | 267 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@62/80 | fail | 262 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@70/80 | fail | 255 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-6 | theme-check.tsx@78/80 | fail | 253 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@7/80 | fail | 284 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@15/80 | fail | 316 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@23/80 | fail | 327 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@31/80 | fail | 307 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@39/80 | fail | 298 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@47/80 | fail | 304 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@55/80 | fail | 314 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@63/80 | fail | 359 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@71/80 | fail | 348 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-7 | theme-check.tsx@79/80 | fail | 291 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@8/80 | fail | 272 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@16/80 | fail | 273 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@24/80 | fail | 256 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@32/80 | fail | 246 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@40/80 | fail | 228 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@48/80 | fail | 222 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@56/80 | fail | 251 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@64/80 | fail | 254 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@72/80 | fail | 270 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-theme-8 | theme-check.tsx@80/80 | fail | 242 s | FAIL tokens: 23 token pairs at 4.5:1 or more | Every part read reports the same two lines: a token contrast rule (23 pairs at 4.5:1) and the preloaded font / font-display rule. One cause, likely in the new looks styles; worth reading once. | no |
| play-nowrap-1 | no-wrap-check.tsx@46/108 | fail | 225 s | FAIL results 4.4: final round reveal, 10 players (390x844): 1 problem(s), first: no single-line text found to judge | not read yet | no |
| play-nowrap-1 | no-wrap-check.tsx@55/108 | fail | 259 s | FAIL speed: game page at Expert, reaction (desktop 1440x900): 1 problem(s), first: waitFor: Timeout 20000ms exceeded. | not read yet | no |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| answer-board-size-check.ts | play21 | fail | 908 s |
| arcade-play-desktop-check.ts@2/2 | play25 | fail | 812 s |
| arcade-play-desktop-check.ts@1/2 | play24 | fail | 798 s |
| desktop-layout-check.ts@1/3 | play22 | fail | 655 s |
| arcade-play-check.ts@1/5 | play1 | fail | 582 s |
| arcade-play-check.ts@5/5 | play5 | pass | 547 s |
| arcade-play-check.ts@2/5 | play2 | fail | 530 s |
| arcade-play-check.ts@4/5 | play4 | fail | 524 s |
| arcade-play-check.ts@3/5 | play3 | fail | 511 s |
| standard-live-check.ts | play9 | pass | 450 s |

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

### f (finished, 45 entries, 40.4 min)

| Check | Result | Time |
| --- | --- | --- |
| analytics-events-check.ts | pass | 13.7 s |
| arcade-batch4-check.ts | pass | 26.5 s |
| arcade-phone-notes-check.ts | pass | 43.9 s |
| arcade-tuning-a-check.ts | fail | 10.6 s |
| arcade-tuning-c-check.ts | fail | 55.7 s |
| bintoss-standard-check.ts | pass | 53.1 s |
| bubble-standard-check.ts | pass | 11.9 s |
| chain-time-check.ts | pass | 2.1 s |
| challenge-check.ts | pass | 44.4 s |
| codeword-check.ts | fail | 34.3 s |
| cross-x200-check.ts | pass | 43.7 s |
| fillomino-check.ts | pass | 45.4 s |
| flip-overhaul-check.ts | pass | 91.4 s |
| flip-x200-check.ts | pass | 47.5 s |
| matchup-check.ts | pass | 9.0 s |
| net-request-check.ts | pass | 13.9 s |
| new-types-check.ts | pass | 12.7 s |
| nonogram-pair-flood-check.ts | pass | 8.0 s |
| number-levels-balance-target-check.ts | pass | 57.3 s |
| orbit-legacy-replay-check.ts | pass | 52.4 s |
| pattern-overhaul-push-levels-check.ts | fail | 293.3 s |
| pinball-check.ts | pass | 14.0 s |
| pool-check.ts | pass | 15.4 s |
| pool-overhaul-check.ts | pass | 140.4 s |
| ranking-identity-check.ts | pass | 17.4 s |
| rings5-check.ts | pass | 1.2 s |
| room-rounds-check.ts | pass | 1.3 s |
| skyline-overhaul-check.ts | fail | 27.9 s |
| slice-kitchen-check.ts | pass | 2.8 s |
| snake-renderer-check.ts | pass | 1.5 s |
| snip-check.ts | pass | 131.8 s |
| sound-controls-check.tsx | pass | 1.5 s |
| sound-on-demand-check.ts | fail | 72.4 s |
| tie-break-check.ts | pass | 5.8 s |
| tilt-rev11-check.ts | pass | 45.8 s |
| wordhunt-levels-check.ts | fail | 3.0 s |
| wordsearch-levels-check.ts | pass | 16.5 s |
| attention-redesign-ladder-check.ts@1/3 | timeout | 300.0 s |
| attention-redesign-ladder-check.ts@2/3 | pass | 9.7 s |
| attention-redesign-ladder-check.ts@3/3 | pass | 18.7 s |
| logic-levels-check.ts@3/4 | pass | 60.9 s |
| logic-dec22-check.ts@3/4 | pass | 56.6 s |
| arcade-standard-check.ts@1/2 | pass | 207.9 s |
| arcade-fx-check.ts@1/3 | timeout | 300.1 s |
| cards-check.ts@6/8 | pass | 2.5 s |

### g (finished, 554 entries, 155.3 min)

| Check | Result | Time |
| --- | --- | --- |
| action-controls-check.ts | pass | 30.0 s |
| action-gameplay-legacy-check.ts | pass | 12.0 s |
| action-hero-check.ts | pass | 52.9 s |
| action-redesign-check.ts | pass | 135.3 s |
| alleyroll-check.ts | pass | 1.0 s |
| apex-overhaul-check.ts | pass | 10.5 s |
| app-moments-check.tsx | pass | 1.4 s |
| arcade-chart-check.ts | pass | 0.1 s |
| arcade-check.ts | pass | 2.3 s |
| arcade-drag-check.ts | pass | 9.4 s |
| arcade-four-check.ts | pass | 14.2 s |
| arcade-help-bands-check.ts | pass | 2.6 s |
| arcade-oct4-check.ts | pass | 1.7 s |
| arcade-review-fixes-check.ts | fail | 7.9 s |
| arcade-score-bands-check.ts | pass | 3.9 s |
| arcade-tuning-g1-check.ts | fail | 3.9 s |
| arcade-tuning-g2-check.ts | fail | 6.4 s |
| art-check.tsx | pass | 2.4 s |
| ascend-agreed-check.ts | pass | 4.4 s |
| attention-box-lines-check.ts | pass | 3.6 s |
| attention-demos-check.ts | pass | 3.2 s |
| attention-overhaul-check.ts | fail | 3.9 s |
| attention-play-check.ts | pass | 88.6 s |
| attention-redesign-check.ts | pass | 24.6 s |
| attention-rework-check.ts | fail | 2.7 s |
| badges-screens-check.tsx | pass | 3.8 s |
| balltrack-agreed-check.ts | pass | 3.2 s |
| balltrack-check.ts | pass | 4.0 s |
| balltrack-logic-check.ts | pass | 8.9 s |
| bastion-big-check.ts | pass | 14.4 s |
| bastion-ladder-check.ts | pass | 50.3 s |
| bastion-overhaul-check.ts | pass | 10.2 s |
| bastion-valley-check.ts | pass | 5.7 s |
| beat-ladder-check.ts | pass | 8.8 s |
| beat-standard-check.ts | pass | 3.2 s |
| beat16-check.ts | pass | 31.5 s |
| beta-recording-check.ts | pass | 9.9 s |
| bintoss-small-bucket-check.ts | pass | 35.2 s |
| blockfall-check.ts | pass | 4.8 s |
| blockfall-ladder-check.ts | pass | 19.1 s |
| blockzone-soft-check.ts | pass | 0.0 s |
| blockzone6-check.ts | pass | 26.5 s |
| blueprint-check.ts | pass | 5.4 s |
| blueprint-checked-check.ts | pass | 3.7 s |
| brag-check.ts | pass | 0.2 s |
| brand-assets-check.ts | pass | 0.0 s |
| brand-sounds-check.tsx | pass | 3.2 s |
| breaker-ladder-check.ts | pass | 8.7 s |
| breaker-overcharge-check.ts | pass | 4.5 s |
| breaker-standard-check.ts | pass | 4.3 s |
| breaker16-check.ts | pass | 64.4 s |
| bridges-check.ts | pass | 4.1 s |
| build-marker-check.ts | pass | 0.0 s |
| bullseye-standard-check.ts | pass | 7.9 s |
| burst-ladder-check.ts | pass | 16.0 s |
| burst-small-check.ts | fail | 10.1 s |
| burst18-check.ts | pass | 6.4 s |
| captain-joulz-check.ts | pass | 0.4 s |
| captain-rig-check.ts | pass | 0.1 s |
| card-table-foot-check.ts | pass | 0.4 s |
| cards-board-check.ts | fail | 5.1 s |
| cards-board-overhaul-check.ts | fail | 1.4 s |
| cards-board-stamps-check.ts | pass | 5.8 s |
| cards-demos-check.ts | pass | 2.7 s |
| cards-drag-check.ts | pass | 0.1 s |
| cards-nov7-check.ts | fail | 5.8 s |
| cards-solitaire-check.ts | pass | 5.6 s |
| chain-agreed-check.ts | pass | 5.4 s |
| chargebank-check.ts | pass | 1.4 s |
| chargebank2-check.ts | pass | 12.7 s |
| chroma-lanes-check.ts | pass | 8.0 s |
| ci-shards-check.ts | pass | 4.2 s |
| circuit-check.ts | pass | 19.3 s |
| circuit2-check.ts | pass | 21.2 s |
| classic-clock-check.ts | pass | 3.5 s |
| clayshoot-agreed-check.ts | pass | 49.7 s |
| clayshoot-body-check.ts | pass | 28.5 s |
| clock-display-check.ts | pass | 5.1 s |
| clock-round-check.ts | pass | 2.3 s |
| codebreaker-agreed-check.ts | pass | 7.0 s |
| codebreaker-check.ts | pass | 46.5 s |
| codeword-levels-proof-check.ts | pass | 27.1 s |
| comebacks-legacy-check.ts | pass | 0.9 s |
| comebacks2-legacy-check.ts | pass | 5.7 s |
| commentary-caption-check.tsx | pass | 0.8 s |
| commentary-check.tsx | pass | 0.2 s |
| common-ground-check.ts | pass | 0.8 s |
| compete-strip-check.tsx | pass | 0.2 s |
| coral-roots-check.ts | pass | 3.1 s |
| cosmetic-redraws-check.ts | pass | 0.5 s |
| cosmetics-screens-check.tsx | pass | 4.3 s |
| crazy-golf-demos-check.ts | pass | 2.1 s |
| crazy-golf-v3-check.ts | pass | 6.6 s |
| crazy-golf-v5-check.ts | pass | 13.2 s |
| cross-ladder-check.ts | fail | 54.2 s |
| cross17-check.ts | pass | 28.7 s |
| cross18-check.ts | pass | 6.7 s |
| cups-check.ts | pass | 2.9 s |
| cups-server-check.ts | pass | 4.1 s |
| curling-check.ts | pass | 3.6 s |
| curling-levels-check.ts | pass | 3.5 s |
| curling-v5-check.ts | pass | 11.5 s |
| customise-looks-check.tsx | pass | 2.7 s |
| d3-attention-ladder-check.ts | timeout | 300.0 s |
| d3-speed-ladder-check.ts | pass | 71.7 s |
| d5-remodels-legacy-check.ts | pass | 3.7 s |
| d6-cards-levels-check.ts | fail | 26.8 s |
| d6-legacy-check.ts | pass | 51.3 s |
| d6-normal-stamps-check.ts | pass | 29.0 s |
| d6-sports-levels-check.ts | pass | 198.5 s |
| d6-strategy-levels-check.ts | fail | 149.5 s |
| daily-colour-check.ts | pass | 7.5 s |
| depth-ascend-check.ts | pass | 3.0 s |
| depth-bangon-check.ts | pass | 7.9 s |
| depth-bonk-check.ts | pass | 6.5 s |
| depth-chain-check.ts | pass | 2.9 s |
| depth-codeword-check.ts | pass | 2.7 s |
| depth-d6-check.ts | fail | 9.0 s |
| depth-doubletake-check.ts | pass | 3.4 s |
| depth-eagleeye-check.ts | pass | 3.2 s |
| depth-flash-check.ts | pass | 3.2 s |
| depth-labyrinth-check.ts | pass | 8.6 s |
| depth-letterwheel-check.ts | pass | 6.7 s |
| depth-matchmaker-check.ts | pass | 3.7 s |
| depth-mixedsignals-check.ts | pass | 4.8 s |
| depth-pull-check.ts | pass | 10.7 s |
| depth-strikeout-check.ts | pass | 3.9 s |
| depth-tally-check.ts | pass | 3.5 s |
| depth-tilegrid-check.ts | pass | 4.0 s |
| depth-wordhunt-check.ts | fail | 7.5 s |
| depth-wordslide-check.ts | pass | 5.6 s |
| depth-wordsmith-check.ts | pass | 4.9 s |
| design-lint-check.ts | pass | 3.7 s |
| desktop-buttons-check.tsx | fail | 3.2 s |
| divide-check.ts | pass | 14.1 s |
| divide2-check.ts | pass | 19.8 s |
| downhill-check.ts | pass | 189.9 s |
| e4-expansion-check.ts | pass | 4.1 s |
| e6-check.ts | pass | 9.5 s |
| economy-neutral-check.ts | fail | 0.5 s |
| expansion-e2-check.ts | fail | 3.1 s |
| expansion-e3-check.ts | pass | 3.0 s |
| expansion-e5-check.ts | pass | 4.5 s |
| expansion-e9-check.ts | pass | 4.7 s |
| feel-callout-levels-check.tsx | pass | 1.9 s |
| feel-check.ts | pass | 0.6 s |
| feel-combo-check.tsx | pass | 1.2 s |
| feel-edge-check.tsx | pass | 5.0 s |
| feel-final-check.tsx | pass | 2.4 s |
| feel-haptics-check.tsx | pass | 7.9 s |
| feel-pitch-check.ts | pass | 0.4 s |
| feel-surge-check.tsx | pass | 30.2 s |
| final-round-check.tsx | pass | 0.9 s |
| finished-pings-check.ts | pass | 0.3 s |
| first-impressions-check.tsx | pass | 0.5 s |
| fission-carry-check.ts | pass | 6.6 s |
| fivehands-draft-check.ts | pass | 17.0 s |
| flight10-check.ts | pass | 1.7 s |
| flip-cave-check.ts | pass | 2.4 s |
| flip-ladder-check.ts | pass | 37.5 s |
| flood-cycle-check.ts | pass | 12.7 s |
| flood-wide-check.ts | pass | 93.7 s |
| follow-check.tsx | pass | 288.1 s |
| forage-play-check.ts | pass | 19.6 s |
| forage-verdict-check.ts | pass | 1.9 s |
| foul-line-check.ts | pass | 0.0 s |
| frame-timer-check.tsx | pass | 0.2 s |
| freecell-costs-check.ts | pass | 2.7 s |
| freekick-v8-check.ts | pass | 67.1 s |
| fx-check.tsx | pass | 0.2 s |
| game-catalogue-check.ts | pass | 1.9 s |
| game-controls-check.ts | pass | 1.0 s |
| game-guide-check.ts | pass | 0.3 s |
| game-identity-check.ts | pass | 0.3 s |
| game-motifs-check.tsx | pass | 0.4 s |
| game-page-poster-check.tsx | fail | 3.8 s |
| games-moods-check.tsx | pass | 1.7 s |
| gemstone-overcharge-check.ts | pass | 7.2 s |
| gemstone-queue-check.ts | pass | 2.3 s |
| gemstone-rev10-check.ts | pass | 4.5 s |
| gemstone-rev12-check.ts | pass | 7.4 s |
| gemstone-standard-check.ts | pass | 5.5 s |
| ghosts-check.ts | pass | 2.7 s |
| goldrush-check.ts | pass | 13.7 s |
| goldrush-swipe-check.ts | pass | 19.0 s |
| goldrush2-check.ts | pass | 13.3 s |
| goldrush3-check.ts | pass | 20.5 s |
| gravity-maze-check.ts | pass | 16.5 s |
| header-line-check.tsx | pass | 0.1 s |
| header-overcharge-check.tsx | pass | 0.4 s |
| highrise-overcharge-check.ts | pass | 2.3 s |
| home-art-check.ts | pass | 0.4 s |
| home-hero-check.tsx | pass | 1.5 s |
| home-music-check.ts | pass | 4.8 s |
| home-run-top-bins-demos-check.ts | pass | 1.8 s |
| home-today-check.ts | pass | 3.7 s |
| homerun-check.ts | pass | 2.9 s |
| homerun-innings-check.ts | pass | 6.6 s |
| homerun-v7-check.ts | pass | 9.7 s |
| homerun-v8-check.ts | pass | 9.1 s |
| homerun-v9-check.ts | pass | 7.7 s |
| hover-ladder-check.ts | fail | 26.6 s |
| hoverRace-check.ts | pass | 51.5 s |
| hud-bands-check.ts | pass | 84.5 s |
| hud-channel-check.ts | fail | 2.3 s |
| icons-check.tsx | pass | 0.3 s |
| identity-screens-check.tsx | fail | 8.1 s |
| ink-flex-check.ts | pass | 7.5 s |
| ink-live-check.ts | pass | 31.6 s |
| ink-rainbow-check.ts | pass | 19.1 s |
| instant-replay-check.tsx | pass | 0.4 s |
| interlock-play-check.ts | pass | 13.3 s |
| iron-wall-3d-check.ts | pass | 0.8 s |
| iron-wall-view-check.ts | pass | 0.1 s |
| journeys-fixes-check.tsx | fail | 2.5 s |
| jumbled-clock-check.ts | pass | 3.5 s |
| kakuro-check.ts | pass | 5.3 s |
| killer-sudoku-check.ts | pass | 13.7 s |
| killer-sudoku-stage-check.tsx | fail | 4.0 s |
| landing-200-check.ts | pass | 39.6 s |
| landing-check.ts | pass | 0.7 s |
| letterwheel-levels-check.ts | pass | 4.3 s |
| level-clocks-check.ts | pass | 26.4 s |
| lightbender-glass-check.ts | pass | 23.0 s |
| link-preview-check.ts | pass | 0.0 s |
| live-feed-check.ts | pass | 1.1 s |
| live-score-publisher-check.tsx | pass | 5.9 s |
| live-standings-check.tsx | pass | 1.8 s |
| logic-agreed-b-legacy-check.ts | pass | 16.0 s |
| logic-art-check.ts | pass | 0.4 s |
| logic-current-check.ts | pass | 7.1 s |
| logic-deadline-check.tsx | pass | 4.9 s |
| logic-demos-check.ts | pass | 2.2 s |
| logic-overhaul-1-check.tsx | fail | 3.4 s |
| logic-overhaul-2-check.ts | fail | 3.8 s |
| logic-review-fixes-check.ts | pass | 3.0 s |
| logic2-demos-check.ts | pass | 2.4 s |
| lookout-play-check.ts | pass | 4.6 s |
| loopline-agreed-check.ts | pass | 35.2 s |
| mahjong-bridges-check.ts | pass | 4.9 s |
| make-py-picked-check.ts | pass | 0.0 s |
| meteor-loops-check.ts | pass | 8.4 s |
| meteor-loops-deal-check.ts | pass | 4.1 s |
| minefield-logic-check.ts | fail | 2.2 s |
| minigolf-check.ts | pass | 1.3 s |
| minigolf-v6-check.ts | pass | 5.8 s |
| minigolf-v7-check.ts | pass | 7.9 s |
| moments-countdown-check.tsx | pass | 0.8 s |
| moments-decisions-check.ts | fail | 1.9 s |
| moments-final-check.tsx | pass | 0.3 s |
| moments-group1-check.ts | pass | 0.4 s |
| moments-group2-check.ts | pass | 0.3 s |
| moments-group3-check.ts | pass | 0.9 s |
| moments-group4-check.ts | pass | 0.2 s |
| moon-gestures-check.ts | pass | 11.0 s |
| moon-race-check.ts | pass | 38.7 s |
| mp3-gapless-check.ts | fail | 1.1 s |
| name-filter-check.ts | pass | 0.6 s |
| new-games-200-check.ts | pass | 7.4 s |
| nightshift-check.ts | pass | 7.4 s |
| nightshift-heist-check.ts | pass | 36.2 s |
| no-overcharge-check.ts | pass | 7.7 s |
| no-side-effect-imports-check.ts | pass | 0.2 s |
| nucleus-play-check.ts | pass | 52.8 s |
| number-ballpark-bulls-check.ts | pass | 2.2 s |
| number-completion-check.ts | pass | 4.2 s |
| number-depth-check.ts | fail | 4.6 s |
| number-levels-equation-pyramid-check.ts | pass | 12.6 s |
| number-overhaul-balance-target-check.ts | pass | 2.2 s |
| number-overhaul-equation-pyramid-check.ts | pass | 2.2 s |
| number-overhaul-measure-numline-check.ts | pass | 4.7 s |
| number-pyramid-partial-check.ts | pass | 2.9 s |
| number-redesign-check.ts | pass | 4.7 s |
| number-word-review-fixes-check.ts | pass | 2.8 s |
| offline-delta-check.ts | pass | 0.1 s |
| offline-media-refresh-check.ts | pass | 0.4 s |
| orbit-chase-check.ts | pass | 6.4 s |
| orbit-craft-check.ts | pass | 3.0 s |
| orbit-crash-check.ts | pass | 17.9 s |
| orbit-ladder-check.ts | pass | 64.8 s |
| orbit-lost-check.ts | pass | 20.4 s |
| orbit-race-check.ts | pass | 7.4 s |
| orbit-rev3-replay-check.ts | pass | 80.2 s |
| outpost-check.ts | timeout | 300.0 s |
| outpost-crossing-check.ts | pass | 45.9 s |
| overcharge-check.tsx | pass | 6.3 s |
| overcharge-o1-check.ts | pass | 16.7 s |
| overcharge-o2-check.ts | pass | 245.9 s |
| overcharge-o3-check.ts | fail | 60.4 s |
| overcharge-o4-check.ts | fail | 8.9 s |
| overcharge-sounds-check.tsx | pass | 0.2 s |
| pass-screens-check.tsx | pass | 3.1 s |
| pattern-attention-speed-review-fixes-check.ts | fail | 0.6 s |
| pattern-logic-pictures-check.tsx | fail | 7.2 s |
| pattern-overhaul-blockparty-check.tsx | pass | 4.7 s |
| pattern-overhaul-blockparty-levels-check.tsx | pass | 10.1 s |
| pattern-overhaul-demos-check.ts | fail | 2.7 s |
| pattern-overhaul-flow-check.ts | fail | 3.1 s |
| pattern-overhaul-laser-check.ts | pass | 5.1 s |
| pattern-overhaul-pipes-check.ts | pass | 5.2 s |
| pattern-overhaul-push-check.ts | pass | 5.2 s |
| pattern-overhaul-unblock-check.ts | fail | 4.2 s |
| pattern-redesign-blockparty-check.tsx | pass | 3.5 s |
| pattern-redesign-flow-check.ts | pass | 3.8 s |
| pattern-redesign-gravity-check.ts | pass | 3.2 s |
| pattern-redesign-iceslide-check.ts | pass | 2.9 s |
| pattern-redesign-laser-check.ts | pass | 0.2 s |
| pattern-redesign-push-check.ts | pass | 3.6 s |
| pattern-redesign-unblock-check.ts | fail | 123.1 s |
| phone-notes-check.ts | pass | 4.3 s |
| pinball-90-check.ts | pass | 4.0 s |
| pinball-joulz-check.ts | pass | 0.8 s |
| pinball-ladder-check.ts | pass | 32.3 s |
| pinball-standard-check.ts | pass | 8.0 s |
| pinball11-check.ts | pass | 29.1 s |
| pinball12-check.ts | pass | 56.2 s |
| pinball13-check.ts | pass | 53.1 s |
| pipeline-valve-check.ts | pass | 3.3 s |
| pipes-undo-check.ts | pass | 2.3 s |
| place-rule-check.ts | pass | 39.6 s |
| placing-screens-check.tsx | pass | 0.6 s |
| player-card-check.tsx | pass | 0.6 s |
| player-looks-check.ts | pass | 4.6 s |
| player-strips-check.tsx | pass | 0.6 s |
| pool-v6-check.ts | pass | 60.8 s |
| pool-v7-check.ts | pass | 67.1 s |
| pool-v8-check.ts | pass | 32.9 s |
| pool-v9-check.ts | pass | 55.0 s |
| practice-bests-check.ts | pass | 4.0 s |
| practice-goals-check.ts | pass | 1.3 s |
| practice-seal-check.ts | pass | 2.1 s |
| prepare-lightning-check.ts | pass | 0.2 s |
| prepare-noduck-check.ts | pass | 1.8 s |
| profile-pages-check.tsx | pass | 3.3 s |
| puckrush-check.ts | pass | 21.4 s |
| puckrush-v2-check.ts | pass | 23.4 s |
| puckrush-v3-check.ts | pass | 18.0 s |
| puzzle-finish-check.ts | pass | 6.9 s |
| puzzle-notes-check.ts | pass | 2.4 s |
| queens-agreed-check.ts | pass | 9.8 s |
| queens-check.ts | pass | 24.3 s |
| race-lanes-check.tsx | pass | 0.1 s |
| race-strip-check.tsx | pass | 1.1 s |
| racing-check.ts | pass | 1.4 s |
| racing-levels-check.ts | pass | 3.8 s |
| racing-v6-check.ts | pass | 9.9 s |
| rally-ladder-check.ts | pass | 11.1 s |
| rally-standard-check.ts | pass | 2.4 s |
| rally-tempo-redesign-check.ts | pass | 10.2 s |
| rally17-check.ts | pass | 7.5 s |
| rated-multi-check.tsx | pass | 0.8 s |
| rated-screens-check.tsx | pass | 5.9 s |
| rated-stakes-check.ts | pass | 7.3 s |
| reactor-check.ts | pass | 9.3 s |
| reactor2-check.ts | pass | 5.8 s |
| reduced-motion-end-check.ts | fail | 0.2 s |
| regions-rev3-check.ts | pass | 11.9 s |
| removed-games-check.tsx | pass | 2.1 s |
| repeat-check.ts | pass | 0.4 s |
| replay-sound-check.tsx | fail | 3.8 s |
| results-addup-check.ts | pass | 24.3 s |
| results-meter-check.tsx | pass | 0.7 s |
| results-rows-check.tsx | pass | 0.1 s |
| retirement-check.ts | pass | 6.1 s |
| retro-b-check.ts | pass | 16.0 s |
| retro-levels-check.ts | pass | 22.3 s |
| retro-summary-check.ts | pass | 2.7 s |
| reveal-fold-check.ts | pass | 0.4 s |
| reveal-palette-check.ts | pass | 2.1 s |
| reveal-views-check.tsx | fail | 2.2 s |
| ricochet-ladder-check.ts | pass | 11.3 s |
| ricochet-levels-check.ts | pass | 3.9 s |
| ricochet-mid-check.ts | pass | 9.0 s |
| ringer-check.ts | pass | 1.6 s |
| ringer3-check.ts | pass | 29.1 s |
| roofbound-3d-check.ts | pass | 0.3 s |
| room-code-check.ts | pass | 1.1 s |
| room-draft-check.ts | pass | 9.6 s |
| room-formats-check.ts | pass | 0.1 s |
| room-ghost-skins-catch-check.ts | pass | 0.0 s |
| room-host-away-check.ts | pass | 4.9 s |
| room-presence-check.ts | pass | 0.0 s |
| room-scoring-check.tsx | pass | 1.0 s |
| room-scoring-default-check.ts | pass | 6.9 s |
| room-send-check.ts | pass | 2.7 s |
| room-settings-check.tsx | fail | 9.2 s |
| rooms-tv-fixes-check.ts | pass | 0.0 s |
| round-end-check.tsx | pass | 9.0 s |
| round-max-check.ts | pass | 1.1 s |
| round-time-check.ts | pass | 10.1 s |
| roundabout-play-check.ts | pass | 2.2 s |
| roundtrip-200-check.ts | pass | 3.3 s |
| roundtrip-agreed-check.ts | pass | 3.1 s |
| roundtrip-check.ts | pass | 1.8 s |
| rummy-check.ts | pass | 6.3 s |
| rummy-par-check.ts | pass | 60.3 s |
| run-checks-kill-check.ts | pass | 3.5 s |
| score-bug-check.tsx | pass | 1.1 s |
| score-row-check.ts | pass | 1.0 s |
| score-row-other-check.tsx | fail | 1.2 s |
| scoring-audit-arcade-check.ts | fail | 8.7 s |
| scoring-batch2-check.ts | pass | 4.2 s |
| scoring-targets-check.ts | fail | 5.9 s |
| seasons-screens-check.tsx | pass | 1.0 s |
| security-hardening-check.ts | fail | 6.1 s |
| series-check.ts | pass | 7.3 s |
| server-ascii-check.ts | pass | 0.0 s |
| server-task-check.ts | pass | 0.1 s |
| settings-art-check.ts | pass | 0.1 s |
| sheet-exit-check.tsx | pass | 0.8 s |
| shop-pages-check.ts | pass | 2.4 s |
| shop-tryon-check.tsx | fail | 10.2 s |
| show-kit-check.tsx | pass | 0.2 s |
| skid-save-check.ts | pass | 7.6 s |
| skins-default-check.ts | pass | 10.6 s |
| skyline-ladder-check.ts | pass | 52.3 s |
| skyline-pairs-check.ts | pass | 2.0 s |
| skyline-rev12-check.ts | pass | 3.4 s |
| skyline-standard-check.ts | pass | 2.2 s |
| slice-standard-check.ts | pass | 6.7 s |
| slider-play-check.ts | pass | 23.1 s |
| slipstream-check.ts | pass | 30.0 s |
| slipstream-v2-check.ts | pass | 10.0 s |
| snake-ladder-check.ts | pass | 12.7 s |
| snake-rev10-check.ts | pass | 5.4 s |
| snake-rev12-check.ts | pass | 9.0 s |
| snake-standard-check.ts | pass | 6.1 s |
| snap-agreed-check.ts | pass | 2.5 s |
| snap-check.ts | pass | 2.8 s |
| snip-bank6-check.ts | pass | 32.4 s |
| sound-batch6-check.ts | pass | 3.4 s |
| sound-manifest-check.ts | pass | 16.0 s |
| sound-moments-check.ts | pass | 151.3 s |
| speed-demos-check.ts | pass | 2.5 s |
| speed-overhaul-check.ts | pass | 2.7 s |
| speed-pipes-nov7-check.ts | pass | 7.1 s |
| speed-redesign-check.ts | pass | 22.2 s |
| speed-redesign-ladder-check.ts | pass | 2.2 s |
| sports-2-controls-legacy-check.ts | pass | 4.2 s |
| sports-controls-legacy-check.ts | pass | 7.8 s |
| sports-demos-check.ts | fail | 2.1 s |
| sports-gameplay-legacy-check.ts | pass | 36.7 s |
| sports-looks-3d-check.ts | pass | 17.2 s |
| sports-looks-check.ts | pass | 131.8 s |
| sports-overhaul-fx-check.tsx | pass | 4.9 s |
| sports-six-legacy-check.ts | pass | 9.9 s |
| sports-sprites-check.ts | pass | 0.1 s |
| sprint-agreed-check.ts | pass | 10.8 s |
| sprint-check.ts | pass | 53.6 s |
| stage-state-reload-check.tsx | fail | 3.7 s |
| standard-legacy-check.ts | pass | 5.9 s |
| standard-logic-check.ts | fail | 6.7 s |
| standard-number-check.ts | fail | 7.4 s |
| standard-shape-check.ts | pass | 0.0 s |
| standard-timeline-check.tsx | pass | 2.3 s |
| standard-word-check.ts | pass | 3.8 s |
| stopwatch-chain-check.ts | pass | 0.2 s |
| storm-check.ts | pass | 45.6 s |
| strategy-demos-check.ts | pass | 2.1 s |
| strategy-historical-demos-check.ts | pass | 2.7 s |
| strategy-intro-replay-check.ts | pass | 2.7 s |
| strategy-overhaul-check.ts | pass | 8.9 s |
| strategy-redesign-check.ts | pass | 53.9 s |
| strategy-visual-check.ts | pass | 64.9 s |
| strikeout-levels-check.ts | fail | 2.4 s |
| strikeout-play-check.ts | pass | 9.8 s |
| submitted-round-check.ts | pass | 8.8 s |
| summit-park-check.ts | pass | 4.6 s |
| summit-stock-check.ts | pass | 5.6 s |
| swapword-levels-check.ts | pass | 20.1 s |
| swapword-levels-proof-check.ts | pass | 27.4 s |
| swapword-play-check.ts | pass | 21.1 s |
| swerve2-check.ts | pass | 4.4 s |
| swerve4-check.ts | pass | 5.1 s |
| swing-dark-check.ts | pass | 13.0 s |
| swing-ladder-check.ts | pass | 193.5 s |
| swing-race-check.ts | pass | 38.3 s |
| swing-rev8-check.ts | pass | 17.3 s |
| swing-rework-check.ts | pass | 9.0 s |
| swing-x200-check.ts | pass | 6.0 s |
| swish10-check.ts | pass | 65.1 s |
| tempo-ease-check.ts | pass | 4.6 s |
| tendrop-agreed-check.ts | pass | 43.7 s |
| tendrop-depth-check.ts | pass | 7.7 s |
| tessellate-joins-check.ts | pass | 4.1 s |
| thief-play-check.ts | pass | 74.8 s |
| three-curling-captain-check.ts | pass | 68.5 s |
| three-curling-check.ts | pass | 15.6 s |
| three-downhill-check.ts | pass | 28.3 s |
| three-minigolf-check.ts | pass | 3.2 s |
| three-orbit-check.ts | pass | 11.6 s |
| three-outpost-check.ts | pass | 40.8 s |
| three-pool-check.ts | pass | 83.8 s |
| three-puckrush-check.ts | pass | 3.3 s |
| three-puckrush-stick-check.ts | pass | 1.6 s |
| three-racing-check.ts | pass | 28.5 s |
| three-rally-check.ts | pass | 9.8 s |
| three-slipstream-check.ts | pass | 19.5 s |
| three-sports-check.ts | pass | 48.9 s |
| three-tilt-check.ts | pass | 12.6 s |
| three-vertigo-check.ts | pass | 12.1 s |
| thumb-row-check.tsx | fail | 1.5 s |
| tie-display-check.ts | pass | 0.0 s |
| tile-frame-check.tsx | pass | 0.1 s |
| tile-scenes-check.ts | pass | 1.5 s |
| tilegrid-levels-check.ts | pass | 3.2 s |
| tilegrid-levels-proof-check.ts | pass | 4.4 s |
| tilt-lean-check.ts | pass | 8.1 s |
| tilt-levels-check.ts | pass | 7.7 s |
| tilt-plates-check.ts | pass | 43.3 s |
| tilt-standard-check.ts | pass | 12.8 s |
| timing-check.ts | pass | 1.5 s |
| topsy-line-check.ts | pass | 6.9 s |
| touchdown-check.ts | pass | 34.5 s |
| touchdown2-check.ts | pass | 8.8 s |
| tournament-art-check.ts | pass | 0.3 s |
| tower-agreed-check.ts | pass | 10.4 s |
| tower-scatter-check.ts | pass | 53.1 s |
| trio-check.ts | pass | 189.6 s |
| trio-short-check.ts | pass | 19.7 s |
| truecolours-200-check.ts | pass | 2.9 s |
| truecolours-agreed-check.ts | pass | 2.6 s |
| truecolours-check.ts | pass | 0.4 s |
| tubes-agreed-check.ts | pass | 26.6 s |
| turntable-gears-check.ts | pass | 44.5 s |
| turntable-turns-check.ts | pass | 12.7 s |
| ui-sounds-check.tsx | pass | 0.5 s |
| untangle-check.ts | pass | 183.3 s |
| untangle-legal-check.ts | pass | 17.9 s |
| vertigo-3d-check.ts | pass | 0.6 s |
| vertigo-check.ts | pass | 4.2 s |
| vertigo-drag-check.ts | pass | 5.7 s |
| vertigo-race-check.ts | pass | 5.6 s |
| vertigo-tilt-check.ts | pass | 0.5 s |
| vite-guard-check.ts | pass | 25.3 s |
| wavefront-ladder-check.ts | pass | 53.3 s |
| wavefront-ships-check.ts | pass | 0.3 s |
| wavefront-wide-check.ts | fail | 46.9 s |
| wavefront19-check.ts | pass | 9.3 s |
| whack-agreed-check.ts | pass | 18.3 s |
| word-completion-check.ts | pass | 2.9 s |
| word-levels-proof-check.ts | fail | 20.1 s |
| word-play-legacy-check.ts | pass | 24.2 s |
| word-redesign-check.ts | pass | 34.7 s |
| word-star-check.ts | fail | 13.8 s |
| wordslide-levels-proof-check.ts | pass | 45.7 s |
| wordsmith-levels-check.ts | pass | 40.9 s |
| wordthief-check.ts | pass | 71.0 s |
| you-page-check.tsx | pass | 2.0 s |
| logic-levels-check.ts@4/4 | pass | 20.4 s |
| logic-dec22-check.ts@4/4 | pass | 101.7 s |
| arcade-fx-check.ts@3/3 | pass | 192.4 s |
| orbit-fuel-check.ts@3/3 | pass | 4.0 s |
| cards-check.ts@7/8 | pass | 2.2 s |

### play1 (finished, 2 entries, 14.2 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@1/5 | fail | 582.1 s |
| arcade-device-bottom-check.ts@1/8 | fail | 271.1 s |

### play2 (finished, 2 entries, 13.4 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@2/5 | fail | 530.2 s |
| arcade-device-bottom-check.ts@2/8 | fail | 271.1 s |

### play3 (finished, 4 entries, 16.6 min)

| Check | Result | Time |
| --- | --- | --- |
| beat-hold-browser-check.tsx | fail | 61.2 s |
| first-paint-check.ts | timeout | 300.1 s |
| onboarding-check.ts | pass | 124.0 s |
| arcade-play-check.ts@3/5 | fail | 510.9 s |

### play4 (finished, 2 entries, 15.7 min)

| Check | Result | Time |
| --- | --- | --- |
| safe-area-screens-check.tsx | fail | 418.8 s |
| arcade-play-check.ts@4/5 | fail | 524.1 s |

### play5 (finished, 3 entries, 13.1 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-lowend-check.ts | fail | 114.8 s |
| replay-play-check.ts | pass | 122.6 s |
| arcade-play-check.ts@5/5 | pass | 547.0 s |

### play6 (finished, 5 entries, 15.3 min)

| Check | Result | Time |
| --- | --- | --- |
| screen-bottom-check.tsx | pass | 192.1 s |
| touch-highlight-check.tsx | pass | 95.9 s |
| bottom-clearance-check.ts@1/8 | fail | 349.5 s |
| desktop-no-cut-check.ts@1/2 | pass | 144.6 s |
| desktop-no-cut-check.ts@2/2 | pass | 133.3 s |

### play7 (finished, 3 entries, 11.2 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@2/8 | fail | 376.1 s |
| arcade-device-bottom-check.ts@6/8 | fail | 116.2 s |
| arcade-room-practice-check.ts@2/3 | fail | 179.3 s |

### play8 (finished, 3 entries, 10.1 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@3/8 | fail | 323.0 s |
| arcade-device-bottom-check.ts@7/8 | fail | 114.2 s |
| arcade-room-practice-check.ts@3/3 | fail | 168.4 s |

### play9 (finished, 3 entries, 14.5 min)

| Check | Result | Time |
| --- | --- | --- |
| standard-live-check.ts | pass | 449.7 s |
| bottom-clearance-check.ts@4/8 | fail | 303.5 s |
| arcade-device-bottom-check.ts@8/8 | fail | 114.8 s |

### play10 (finished, 3 entries, 12.1 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@5/8 | fail | 304.0 s |
| arcade-device-bottom-check.ts@3/8 | fail | 271.0 s |
| countdown-preview-check.ts@1/2 | pass | 149.6 s |

### play11 (finished, 3 entries, 14.1 min)

| Check | Result | Time |
| --- | --- | --- |
| beta-extras-check.ts | pass | 196.5 s |
| bottom-clearance-check.ts@6/8 | fail | 351.8 s |
| arcade-fill-check.ts@1/3 | timeout | 300.1 s |

### play12 (finished, 3 entries, 14.1 min)

| Check | Result | Time |
| --- | --- | --- |
| chat-notice-check.tsx | pass | 180.7 s |
| bottom-clearance-check.ts@7/8 | fail | 365.3 s |
| arcade-fill-check.ts@2/3 | timeout | 300.1 s |

### play13 (finished, 4 entries, 18.3 min)

| Check | Result | Time |
| --- | --- | --- |
| celebrations-check.tsx | fail | 267.1 s |
| play-tab-shift-check.ts | pass | 177.6 s |
| bottom-clearance-check.ts@8/8 | fail | 353.5 s |
| arcade-fill-check.ts@3/3 | timeout | 300.1 s |

### play14 (finished, 4 entries, 11.8 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-geometry-check.tsx | fail | 267.5 s |
| room-16-check.ts | pass | 122.1 s |
| room-extras-check.ts | fail | 185.5 s |
| countdown-preview-check.ts@2/2 | fail | 130.7 s |

### play15 (finished, 4 entries, 8.2 min)

| Check | Result | Time |
| --- | --- | --- |
| app-shell-check.ts | fail | 120.2 s |
| fission-repeat-check.ts | fail | 42.6 s |
| arcade-room-practice-check.ts@1/3 | fail | 172.6 s |
| demo-intro-check.ts@6/6 | pass | 154.9 s |

### play17 (finished, 5 entries, 8.8 min)

| Check | Result | Time |
| --- | --- | --- |
| share-check.ts | pass | 104.2 s |
| number-demos-check.ts@1/2 | pass | 78.1 s |
| goal-line-check.ts@1/3 | fail | 119.9 s |
| goal-line-check.ts@2/3 | fail | 112.8 s |
| goal-line-check.ts@3/3 | fail | 110.9 s |

### play18 (finished, 5 entries, 12.8 min)

| Check | Result | Time |
| --- | --- | --- |
| room-e2e-check.ts | fail | 176.1 s |
| demo-intro-check.ts@1/6 | pass | 151.2 s |
| demo-intro-check.ts@2/6 | pass | 139.6 s |
| demo-intro-check.ts@3/6 | pass | 137.0 s |
| demo-intro-check.ts@4/6 | pass | 166.7 s |

### play19 (finished, 3 entries, 9.6 min)

| Check | Result | Time |
| --- | --- | --- |
| replay-board-check.ts | pass | 202.3 s |
| demo-intro-check.ts@5/6 | pass | 135.0 s |
| arcade-device-bottom-check.ts@4/8 | fail | 240.6 s |

### play20 (finished, 3 entries, 8.4 min)

| Check | Result | Time |
| --- | --- | --- |
| offline-check.ts | fail | 165.6 s |
| arcade-device-bottom-check.ts@5/8 | fail | 243.7 s |
| number-demos-check.ts@2/2 | fail | 95.4 s |

### play21 (finished, 54 entries, 126.0 min)

| Check | Result | Time |
| --- | --- | --- |
| account-flow-check.ts | fail | 198.0 s |
| answer-board-size-check.ts | fail | 908.0 s |
| appearance-check.tsx | pass | 45.0 s |
| ascend-discs-check.ts | pass | 28.4 s |
| balance-nudge-check.ts | fail | 37.2 s |
| battery-check.ts | pass | 171.3 s |
| brand-icons-check.ts | pass | 5.2 s |
| cards-offline-stamps-check.ts | fail | 2.5 s |
| chat-report-check.ts | fail | 247.6 s |
| cosmetics-motion-check.tsx | pass | 50.4 s |
| crash-reporting-live-check.ts | pass | 54.9 s |
| first-impressions-screens-check.ts | pass | 270.6 s |
| games-back-check.ts | pass | 57.9 s |
| help-scroll-check.tsx | pass | 107.5 s |
| home-join-double-tap-check.ts | pass | 38.9 s |
| hud-contrast-check.ts | fail | 207.0 s |
| identity-motion-check.tsx | pass | 103.6 s |
| intro-category-line-check.ts | pass | 112.8 s |
| landscape-check.ts | fail | 1.2 s |
| leaderboards-daily-fit-check.ts | pass | 138.4 s |
| live-art-motion-check.tsx | pass | 145.6 s |
| logic-room-deadline-check.ts | pass | 64.5 s |
| minigolf-sync-check.ts | pass | 44.2 s |
| moments-intro-check.ts | fail | 210.2 s |
| moon-browser-check.ts | pass | 21.4 s |
| nav-check.ts | pass | 190.9 s |
| number-input-check.ts | pass | 85.0 s |
| pattern-overhaul-iceslide-levels-check.ts | timeout | 300.1 s |
| pattern-redesign-gravity-browser-check.ts | timeout | 300.1 s |
| phone-gap-check.ts | pass | 213.8 s |
| practice-challenge-fit-check.ts | pass | 1.2 s |
| practice-switch-check.ts | pass | 119.2 s |
| puzzle-frame-check.ts | fail | 198.1 s |
| retro-demos-check.ts | pass | 2.5 s |
| reveal-beat-check.ts | fail | 72.8 s |
| reveal-reduced-fit-check.ts | pass | 213.7 s |
| score-chips-fit-check.ts | pass | 192.6 s |
| seasons-check.ts | pass | 9.6 s |
| showpiece-motion-check.tsx | pass | 16.7 s |
| small-text-check.ts | fail | 163.7 s |
| strategy-bounds-check.ts | pass | 1.1 s |
| three-switch-check.ts | fail | 315.4 s |
| three-tilt-browser-check.ts | fail | 324.8 s |
| transitions-check.tsx | pass | 104.0 s |
| trophy-shelf-fit-check.ts | pass | 1.1 s |
| tv-connect-check.ts | pass | 42.0 s |
| winner-name-fit-check.ts | pass | 81.6 s |
| word-demos-check.ts | pass | 4.4 s |
| strip-fit-check.ts@1/4 | pass | 277.3 s |
| strip-fit-check.ts@2/4 | pass | 261.5 s |
| strip-fit-check.ts@3/4 | pass | 242.6 s |
| strip-fit-check.ts@4/4 | pass | 227.7 s |
| practice-flow-check.ts@3/5 | pass | 198.9 s |
| room-go-check.ts@3/3 | pass | 123.1 s |

### play22 (finished, 5 entries, 23.8 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-fairness-check.ts | fail | 188.6 s |
| desktop-layout-check.ts@1/3 | fail | 655.5 s |
| arena-world-check.ts@1/4 | timeout | 300.1 s |
| names-fit-check.ts@1/6 | pass | 144.6 s |
| names-fit-check.ts@5/6 | pass | 138.6 s |

### play23 (finished, 5 entries, 17.3 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-layout-check.ts@2/3 | fail | 287.3 s |
| desktop-layout-check.ts@3/3 | fail | 277.6 s |
| arena-world-check.ts@2/4 | fail | 238.5 s |
| names-fit-check.ts@2/6 | pass | 117.7 s |
| names-fit-check.ts@6/6 | pass | 115.3 s |

### play24 (finished, 4 entries, 23.6 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-desktop-check.ts@1/2 | fail | 798.2 s |
| arena-world-check.ts@3/4 | fail | 284.3 s |
| card-art-fit-check.tsx@1/2 | pass | 199.9 s |
| names-fit-check.ts@3/6 | pass | 135.5 s |

### play25 (finished, 4 entries, 24.3 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-desktop-check.ts@2/2 | fail | 812.5 s |
| arena-world-check.ts@4/4 | timeout | 300.1 s |
| card-art-fit-check.tsx@2/2 | pass | 216.0 s |
| names-fit-check.ts@4/6 | pass | 131.8 s |

### play-theme-1 (finished, 10 entries, 51.7 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@1/80 | fail | 412.2 s |
| theme-check.tsx@9/80 | fail | 291.8 s |
| theme-check.tsx@17/80 | fail | 297.4 s |
| theme-check.tsx@25/80 | fail | 275.8 s |
| theme-check.tsx@33/80 | fail | 307.6 s |
| theme-check.tsx@41/80 | fail | 277.2 s |
| theme-check.tsx@49/80 | fail | 309.1 s |
| theme-check.tsx@57/80 | fail | 300.8 s |
| theme-check.tsx@65/80 | fail | 301.7 s |
| theme-check.tsx@73/80 | fail | 328.0 s |

### play-theme-2 (finished, 10 entries, 52.5 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@2/80 | fail | 344.8 s |
| theme-check.tsx@10/80 | fail | 293.7 s |
| theme-check.tsx@18/80 | fail | 316.8 s |
| theme-check.tsx@26/80 | fail | 317.4 s |
| theme-check.tsx@34/80 | fail | 319.3 s |
| theme-check.tsx@42/80 | fail | 299.4 s |
| theme-check.tsx@50/80 | fail | 301.9 s |
| theme-check.tsx@58/80 | fail | 301.8 s |
| theme-check.tsx@66/80 | fail | 319.4 s |
| theme-check.tsx@74/80 | fail | 338.3 s |

### play-theme-3 (finished, 10 entries, 50.3 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@3/80 | fail | 343.9 s |
| theme-check.tsx@11/80 | fail | 323.6 s |
| theme-check.tsx@19/80 | fail | 306.3 s |
| theme-check.tsx@27/80 | fail | 284.7 s |
| theme-check.tsx@35/80 | fail | 304.4 s |
| theme-check.tsx@43/80 | fail | 297.2 s |
| theme-check.tsx@51/80 | fail | 294.9 s |
| theme-check.tsx@59/80 | fail | 295.4 s |
| theme-check.tsx@67/80 | fail | 296.1 s |
| theme-check.tsx@75/80 | fail | 272.3 s |

### play-theme-4 (finished, 10 entries, 45.4 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@4/80 | fail | 281.6 s |
| theme-check.tsx@12/80 | fail | 272.9 s |
| theme-check.tsx@20/80 | fail | 271.7 s |
| theme-check.tsx@28/80 | fail | 271.6 s |
| theme-check.tsx@36/80 | fail | 267.5 s |
| theme-check.tsx@44/80 | fail | 275.1 s |
| theme-check.tsx@52/80 | fail | 260.4 s |
| theme-check.tsx@60/80 | fail | 261.5 s |
| theme-check.tsx@68/80 | fail | 280.7 s |
| theme-check.tsx@76/80 | fail | 281.5 s |

### play-theme-5 (finished, 10 entries, 46.3 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@5/80 | fail | 271.3 s |
| theme-check.tsx@13/80 | fail | 279.1 s |
| theme-check.tsx@21/80 | fail | 278.8 s |
| theme-check.tsx@29/80 | fail | 293.8 s |
| theme-check.tsx@37/80 | fail | 297.0 s |
| theme-check.tsx@45/80 | fail | 274.6 s |
| theme-check.tsx@53/80 | fail | 282.7 s |
| theme-check.tsx@61/80 | fail | 253.7 s |
| theme-check.tsx@69/80 | fail | 258.4 s |
| theme-check.tsx@77/80 | fail | 286.8 s |

### play-theme-6 (finished, 10 entries, 44.3 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@6/80 | fail | 270.4 s |
| theme-check.tsx@14/80 | fail | 276.6 s |
| theme-check.tsx@22/80 | fail | 249.0 s |
| theme-check.tsx@30/80 | fail | 253.0 s |
| theme-check.tsx@38/80 | fail | 281.3 s |
| theme-check.tsx@46/80 | fail | 287.6 s |
| theme-check.tsx@54/80 | fail | 267.2 s |
| theme-check.tsx@62/80 | fail | 262.4 s |
| theme-check.tsx@70/80 | fail | 254.6 s |
| theme-check.tsx@78/80 | fail | 253.4 s |

### play-theme-7 (finished, 10 entries, 52.5 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@7/80 | fail | 284.4 s |
| theme-check.tsx@15/80 | fail | 315.8 s |
| theme-check.tsx@23/80 | fail | 327.2 s |
| theme-check.tsx@31/80 | fail | 307.1 s |
| theme-check.tsx@39/80 | fail | 298.2 s |
| theme-check.tsx@47/80 | fail | 303.8 s |
| theme-check.tsx@55/80 | fail | 313.9 s |
| theme-check.tsx@63/80 | fail | 358.7 s |
| theme-check.tsx@71/80 | fail | 347.8 s |
| theme-check.tsx@79/80 | fail | 290.9 s |

### play-theme-8 (finished, 10 entries, 41.9 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@8/80 | fail | 271.7 s |
| theme-check.tsx@16/80 | fail | 272.8 s |
| theme-check.tsx@24/80 | fail | 256.0 s |
| theme-check.tsx@32/80 | fail | 246.3 s |
| theme-check.tsx@40/80 | fail | 227.8 s |
| theme-check.tsx@48/80 | fail | 221.5 s |
| theme-check.tsx@56/80 | fail | 251.1 s |
| theme-check.tsx@64/80 | fail | 253.7 s |
| theme-check.tsx@72/80 | fail | 270.1 s |
| theme-check.tsx@80/80 | fail | 242.1 s |

### play-nowrap-1 (finished, 12 entries, 44.1 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@1/108 | pass | 207.8 s |
| no-wrap-check.tsx@10/108 | pass | 223.3 s |
| no-wrap-check.tsx@19/108 | pass | 210.3 s |
| no-wrap-check.tsx@28/108 | pass | 208.7 s |
| no-wrap-check.tsx@37/108 | pass | 228.8 s |
| no-wrap-check.tsx@46/108 | fail | 224.9 s |
| no-wrap-check.tsx@55/108 | fail | 259.4 s |
| no-wrap-check.tsx@64/108 | pass | 237.3 s |
| no-wrap-check.tsx@73/108 | pass | 222.5 s |
| no-wrap-check.tsx@82/108 | pass | 205.3 s |
| no-wrap-check.tsx@91/108 | pass | 200.5 s |
| no-wrap-check.tsx@100/108 | pass | 218.8 s |

### play-nowrap-2 (running)

### play-nowrap-3 (not started)

### play-nowrap-4 (not started)

### play-nowrap-5 (not started)

### play-nowrap-6 (not started)

### play-nowrap-7 (not started)

### play-nowrap-8 (not started)

### play-nowrap-9 (not started)
