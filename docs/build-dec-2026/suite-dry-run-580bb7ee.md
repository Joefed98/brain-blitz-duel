# Full suite dry run, second pass on the newer head

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22` at `580bb7ee`. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 8 of 53 parts complete. So far 387 check entries: 229 pass, 153 fail, 5 timeout.**

## This pass

Head `580bb7ee`. It changed 1152 files outside `docs/` since `cc1efa80`, and by the import closure and file mentions 1290 of the 1294 entries read a changed file, so this is effectively a full second run. No dependency changes.

Order: first the entries that failed on `cc1efa80` and the checks that are new on this head, then every other entry, part by part. The theme and no-wrap checks are split differently here (96 and 126 parts), so their part numbers do not match the first page. If the head moves again, this pass stays on `580bb7ee`.

The first page, for `cc1efa80`, is [suite-dry-run.md](suite-dry-run.md).

The head has since moved again, to `8bbfab94`. This pass stays on `580bb7ee`, so a failure here may already be fixed there.

## Early answer

Of 386 entries re-run so far, 158 fail or time out and 228 pass. All the earlier failures and new checks have re-run; the other parts are running now, in order, and their checks passed on `cc1efa80`. Fission's play controls no longer sit 16px above the bottom (`arcade-device-bottom-check` 3 of 8). Roofbound shows a 3 row black strip at the bottom at 390x844 (`arcade-fill-check` 3 of 3).


## Failures and timeouts

"In batch health" says whether `docs/batch-health-dec24.md` (as it stands in the head tested) already lists the check.

| Part | Check | Result | Time | First failing line | Reading | In batch health | On cc1efa80 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| a | logic-levels-check.ts@1/4 | fail | 39 s | FAIL trail easy: the count and "to go" follow the board's own blanks: The input did not match the regular expression /const toFill = data \? trToFill\(data\.givens\)/. Input: | Source-text check: expects a line of Trail's count code that has changed. Likely stale after Logic's looks; not confirmed. | no | same first line |
| a | arcade-room-schedule-check.ts@1/3 | fail | 0 s | error: rooms deal flipRev 16, not 13 | Likely stale stamp: rooms deal flipRev 16; scripts/x200/flip.ts expects 13. | no | same first line |
| a | puzzle-input-tuning-check.tsx | fail | 2 s | AssertionError: undefined == true | Line 115: a live Undo/Reset button (Exact or Lights Out) no longer matches what the check wants (its icon or class). Likely stale after a looks redesign; not confirmed. | no | same first line |
| a | reveal-marker-check.ts | fail | 0 s | AssertionError: Hover live crash artwork preserved: rgba(255,59,92,0.2) | Hover's live picture no longer draws the crash colour the check wants; likely stale after a newer Hover picture. Not confirmed. | no | same first line |
| a | room-practice-parity-check.tsx | fail | 2 s | AssertionError: The input did not match the regular expression /<GameLayout/. Input: | Source-text check: expects '<GameLayout' in a screen that no longer contains it. Likely stale after a looks or app-screens rebuild. | no | same first line |
| a | arcade-self-replay-check.ts@1/4 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Ran past the 300 s limit here, with no failing line. It did not fail on cc1efa80, so most likely this container being slow; not settled. | no | not seen |
| a | depth-topup-check.ts@1/2 | fail | 47 s | ✗ sudoku (fresh seeds): near-perfect median 150–165 (148) | Balance line: near-perfect Sudoku median 148, wanted 150 to 165. Real shortfall against the bar or a stale bar; needs Joe. | no | same first line |
| a | cards-levels-order-check.ts | fail | 18 s | TypeError: undefined is not an object (evaluating 'c of lay.coverers[slot]') | Check tool fault: its Mahjong bot (scripts/cards-human-limits.ts:60) calls mahjongLayoutOf without the deal's rev, so a turtle-layout deal gets the wrong layout and crashes. Game code not shown to be at fault. | no | same first line |
| a | logic-1-steps-check.ts | fail | 71 s | FAIL sudoku: Hard (180.5) is at least 5 below Normal (177.6) for the great bot | Level balance: bot averages for Sudoku and Colour Flood are not 5 points apart between levels. Stale after the Logic build, or the levels need tuning; needs Joe. | no | same first line |
| b | arcade-tuning-g3-check.ts | fail | 14 s | FAIL arcade-tuning-g3: 13 of 1463 checks failed | Stale stamp name: wants Grappler swingRev 19; rooms deal a newer one. | no | same first line |
| b | arcade-batch1-check.ts | fail | 5 s | AssertionError: Spacewalk intro states crossing, the no-stop streak, up to its maximum (crossRev 11) | Spacewalk's intro lines differ from what the check expects for crossRev 11: stale stamp or wording. | no | same first line |
| b | arcade-batch3-check.ts | fail | 3 s | AssertionError: new rounds are stamped with the score-band revisions (the batch-3 rules plus the Oct 2026 bands; Tuning A then Tuning C for Wavefront and Grappler, Wavefront's wavRev 11, Fission's burstRev 9 and Breaker' [more] | Expects older score-band stamps than rooms now deal: stale stamp list. | no | same first line |
| b | arcade-tuning-e-check.ts | fail | 31 s | FAIL: 2 of 864 Tuning E checks | High Rise: intro and help lines name an older skylineRev (13; 15 is dealt): stale stamp. | no | same first line |
| b | pattern-overhaul-unblock-levels-check.ts | fail | 13 s | FAIL easy: unblockRev 5, par 9, minimum 9 | Unblock deals are no longer unblockRev 5's level banks (18 assertions): newer stamp dealt, or the lot drawing changed. Not confirmed. | no | same first line |
| b | pattern-overhaul-gravity-levels-check.ts | fail | 24 s | FAIL Normal seed 3 (room): the deal differs from the one before the levels | Normal deals differ from the ones before the levels: likely a missing deal pin after a newer stamp. Not confirmed. | no | same first line |
| b | pattern-overhaul-flow-levels-check.ts | fail | 15 s | FAIL easy #1: flowRev 3 | Flow deals no longer match flowRev 3's levels (27 assertions): a newer stamp is dealt and the check does not pin it. Likely stale pin; not confirmed. | no | same first line |
| b | wavefront-phone-check.ts | fail | 9 s | ✗ practice's definition deals wavRev 16 (wavRev 15 with the wider formation) | Stale stamp name (wavRev 16 and 17; newer ones are dealt). | no | same first line |
| c | scoring-bands-check.ts | fail | 13 s | FAIL scoring-bands-check: 1 of 5724 checks failed | Push "?" help differs from the stored score text (Push is now pushRev 4). Likely wording not moved with the stamp; not confirmed. | still failing there | same first line |
| c | scoring-rev3-check.ts | fail | 16 s | FAIL push: the "?" help is not the standard's text | Push help/intro text, and the Sudoku help says a 90 s clock while the deal is 120 s. The Sudoku one looks like a real wrong help text; worth a look. | still failing there | same first line |
| c | ink-v11-check.ts | fail | 14 s | ✗ rooms dealt inkRev 11's play before inkRev 13 (inkRev 12 re-scored it on the arcade standard); LIVE_BANDS lists inkRev 16 (inkRev 15's world on each level's own figures), measured against inkRev 8 | Likely stale stamp: the check names an older current Ink stamp; rooms deal inkRev 16. (1 of 270.) | no | same first line |
| c | arcade-room-schedule-check.ts@2/3 | fail | 0 s | error: rooms deal flipRev 16, not 13 | Likely stale stamp: rooms deal flipRev 16; scripts/x200/flip.ts expects 13. | no | same first line |
| c | cards-check.ts@1/8 | fail | 36 s | FAIL cards-check: 22 of 226 checks failed | Cards rooms now deal newer stamps and bank indexes (e.g. tripeaksRev 5, freecellRev 6); likely the check predates them. 22 of 226; not all read. | no | same first line |
| c | logic-1-levels-check.tsx | fail | 39 s | TypeError: undefined is not an object (evaluating 'keys[rowGiven - 1].click') | The check clicks a keypad button that is not there; likely the Number/Logic looks changed the keys. Could be a real fault; not confirmed. | no | same first line |
| c | wavefront-expand-check.ts | fail | 9 s | ✗ practice's definition deals wavRev 16 (wavRev 11's play on the standard, plus the charged shot, larger hit cells and the wider formation) | Likely stale stamp: practice deals wavRev 16; the check expects the earlier one. (1 of 2024.) | no | same first line |
| d | cross-rev11-check.ts | fail | 52 s | ✗ rooms deal crossRev 15, crossRev 13's play with Overcharge on crossRev 12's rules (crossRev 10 before 3 Nov 2026) | Likely stale stamp: the check words crossRev 15 rules and intro that no longer match what is dealt (4 of 493); not confirmed which stamp is live. | no | same first line |
| d | arcade-tuning-f2-check.ts | fail | 2 s | FAIL arcade-tuning-f2-check: 2 of 209 failed | Likely stale stamp: Swing rooms deal swingRev 22, check expects 19, and its help line moved with it. | no | same first line |
| d | speed-tuning-check.ts | fail | 0 s | error: Decoy spacing | A dealt Attention flash has decoys spaced outside 1.5 to 4 s (scripts/speed-tuning-check.ts:29). Cause not traced: a generator change the check predates, or a real fault. | no | same first line |
| e | deal-identity-check.ts@4/4 | fail | 68 s | FAIL rooms: 16 whole rooms identical to main (16 differ) | Whole rooms differ from origin/main; likely this batch's new stamps. Not confirmed. | listed there as fixed | same first line |
| e | round-engine-parity-check.ts | fail | 32 s | FAIL deals: room\|3\|3 deals differently | Deals differ from the frozen copy at git da93f5d; expected if this batch re-stamps games, but not confirmed. | still failing there | same first line |
| e | plus-check.ts | fail | 6 s | FAIL none of them reaches Plus's perks, the archive or the cosmetics: src/design/identity/cosmetics.ts, src/design/identity/cosmeticsArt.data.ts, src/lib/cosmetics/cosmetics.server.ts | Import boundary: a scoring, grading or timing file now reaches the cosmetics files (design/identity/cosmetics*, cosmetics.server.ts). Possibly a real fault; the import chain was not traced. | no | same first line |
| e | hills-ui-check.tsx | fail | 1 s | FAIL nothing hill-related on the reveal but Play again | The reveal shows something hill-related besides Play again; possibly the new looks or a real fault. Not confirmed. | no | same first line |
| e | practice-challenges-check.ts | fail | 6 s | FAIL sudoku.speed: 2 s later it isn't (40) | Sudoku and Target speed parts do not match the check (clock change likely); 2 of 2753. Not confirmed. | still failing there | same first line |
| e | identity-everywhere-check.tsx | fail | 5 s | FAIL a tap opens the full card (FullCard) in the shared sheet | Tapping a player no longer opens the full card as the check expects (3 of 98). Possibly a real fault from the looks merges; worth a look. | no | same first line |
| e | arcade-room-schedule-check.ts@3/3 | fail | 0 s | error: rooms deal flipRev 16, not 13 | Likely stale stamp: rooms deal flipRev 16; scripts/x200/flip.ts expects 13. | no | same first line |
| e | pattern-logic-oct14-check.ts | fail | 2 s | FAIL new bombs are not version 3 | Likely stale stamp: new bombs are no longer version 3. | still failing there | same first line |
| e | presentation-geometry-check.tsx | fail | 0 s | AssertionError: Expected values to be strictly equal: | A strictEqual on layout geometry at line 143; likely a looks change. Not confirmed. | no | same first line |
| e | attention-levels-check.ts | fail | 63 s | FAIL maze hard: a 100000 ms clock, want 90000 | Maze clocks and Spot the Difference picture shape differ from the levels the check expects: newer stamps or a changed deal. Many lines; not confirmed. | no | same first line |
| e | bubble-levels-check.ts | fail | 12 s | FAIL seed 3: a easy deal carries level easy on bubbleRev 13 (bubbleRev 12's play with Overcharge) | Likely stale stamp: deals carry bubbleRev 13 (Overcharge); check expects 12. | no | same first line |
| e | standard-pattern-check.ts | fail | 10 s | FAIL push: new deals carry pushRev 3 (got 4) | Likely stale stamp: Push deals carry pushRev 4, check expects 3. | no | same first line |
| e | pattern-overhaul-iceslide-check.ts | fail | 8 s | FAIL seed 11: slideRev 5 deals a different board from slideRev 4 | slideRev 5 deals a different board from slideRev 4 for 3 seeds; a later generator change or a real identity break. Not confirmed; worth a look. | no | same first line |
| f | attention-redesign-ladder-check.ts@1/3 | fail | 235 s | FAIL maze: the elite reaches 200 on expert (0) no less often than on hard (0) | The elite bot never reaches 200 on Maze at hard or expert (0 and 0), and the check wants fewer on each harder level. Could mean those levels can't be finished for 200 in practice; needs a look. | no | same first line |
| f | arcade-tuning-a-check.ts | fail | 7 s | FAIL: 3 of 1407 Tuning A checks | 3 of 1402; only the summary read. Probably newer arcade stamps. Not confirmed. | no | same first line |
| f | arcade-tuning-c-check.ts | fail | 35 s | FAIL: 3 of 1865 checks failed: | 3 of 1865; only the summary read. Probably newer arcade stamps. Not confirmed. | no | same first line |
| f | codeword-check.ts | fail | 27 s | FAIL: 1 of 6686 Cryptogrid checks | 1 of 6686; only the summary read. Not confirmed. | no | same first line |
| f | pattern-overhaul-push-levels-check.ts | fail | 189 s | FAIL normal: pushRev 4 | Likely stale stamp: Push deals pushRev 4, so the live and Normal deals differ from the ones pinned. | no | same first line |
| f | sound-on-demand-check.ts | fail | 56 s | FAIL the intro's Ready waits for the game's sounds | The intro Ready button should wait for the game sounds (1 of 1414). Could be a real fault from the looks merges. Not confirmed. | no | same first line |
| f | skyline-overhaul-check.ts | fail | 20 s | FAIL: 1 of 1895 High Rise overhaul checks | 1 of 1895; only the summary read. Not confirmed. | listed there as fixed | same first line |
| f | wordhunt-levels-check.ts | fail | 2 s | AssertionError: hard 6101: a 6 × 6 board | Hard seed 6101 does not deal the 6 x 6 board the check expects. Not confirmed. | no | same first line |
| g | attention-rework-check.ts | fail | 2 s | FAIL spotdiff: an overhaul demo is rejected | A Spot the Difference overhaul demo is rejected; likely spotRev 5. Not confirmed. | no | same first line |
| g | arcade-review-fixes-check.ts | fail | 5 s | FAIL arcade-review-fixes-check: 1 failed, 97 passed | Hover HUD should name the gold stars it counts; likely the looks changed the HUD. Not confirmed. | still failing there | same first line |
| g | arcade-tuning-g1-check.ts | fail | 2 s | FAIL arcade-tuning-g1: 1 of 2098 checks failed | Likely stale stamp: Breaker demo stamps the check names are older than the dealt one. Not confirmed. | no | same first line |
| g | arcade-tuning-g2-check.ts | fail | 3 s | FAIL arcade-tuning-g2: 6 of 187892 checks failed | Likely stale stamp: rooms deal a newer beatRev (and stage sizes follow it). | no | same first line |
| g | attention-overhaul-check.ts | fail | 2 s | FAIL Double Take deals spotRev 5, not 4 | Likely stale stamp: Double Take deals spotRev 5 and Matchmaker pairRev 5, not 4. The "art that is not WebP" lines may be a separate looks change. | still failing there | same first line |
| g | burst-small-check.ts | fail | 7 s | FAIL burst-small-check: 25 of 418 checks failed | Likely stale stamp: rooms deal burstRev 15 (Overcharge); check expects 14 or earlier. | no | same first line |
| g | cards-board-check.ts | fail | 4 s | FAIL cards-board-check: 40 of 17898 checks failed | Cards stamps have moved (40 of 17898); only the summary read. Not confirmed. | no | same first line |
| g | cards-board-overhaul-check.ts | fail | 1 s | FAIL the dealt stamps (freecellRev 6, tripeaksRev 4, pyramidRev 4, fiveHandsRev 4, mahjongRev 2) | Likely stale stamp: dealt Cards stamps differ from the list in the check. | no | same first line |
| g | cards-nov7-check.ts | fail | 4 s | FAIL cards-nov7-check: 3 of 39 checks failed | 3 of 39; likely the same Cards stamps. Not confirmed. | no | same first line |
| g | cross-ladder-check.ts | fail | 32 s | FAIL LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge | Likely stale stamp: LIVE_BANDS line for crossRev. | no | same first line |
| g | d3-attention-ladder-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit; likely slowness here. Not confirmed. | no | same first line |
| g | d6-cards-levels-check.ts | fail | 16 s | FAIL freecell easy 0: freecellRev 6, an index into the level's D6 bank | Likely stale stamp: Free Cell deals freecellRev 6 with a bank index. | no | same first line |
| g | d6-strategy-levels-check.ts | fail | 80 s | FAIL inkbridge easy 0: inkRev 16, level easy | Likely stale stamp: Ink Bridge deals inkRev 16. | no | same first line |
| g | depth-wordhunt-check.ts | fail | 4 s | FAIL the help states the long words, the gold tile and the 200 maximum | Wordhunt help and intro score lines no longer name the gold tile and 200 as expected; wording changed or a real omission. Not confirmed. | no | same first line |
| g | desktop-buttons-check.tsx | fail | 2 s | FAIL desktop-buttons-check: 1 failed, 278 passed | 1 of 259; only the summary read. Not confirmed. | still failing there | same first line |
| g | economy-neutral-check.ts | fail | 0 s | FAIL no scoring, grading, replay, matchmaking or timing code imports an economy module: src/lib/duel/roomScoring.server.ts → src/lib/rated/rated.server.ts → src/lib/rated/ratingsAdapter.server.ts → src/lib/rated/rewards. [more] | Scoring code now imports economy and pass modules: roomScoring.server.ts -> rated.server.ts -> ratingsAdapter.server.ts -> rewards. Looks like a real rule break, not a stale check; worth reading first. | no | same first line |
| g | expansion-e2-check.ts | fail | 2 s | ✗ rooms deal beatRev 14 (beatRev 13's play with Overcharge; beatRev 12 and 11 before the ladder and the Retro overhaul, beatRev 10 before the scoring standard, beatRev 9 before the phone notes) | Likely stale stamp: rooms deal beatRev 14 and burstRev 14/15. | no | same first line |
| g | hover-ladder-check.ts | fail | 23 s | FAIL LIVE_BANDS names hoverRev 13 (hoverRev 12's play with Overcharge) and its core line | Likely stale stamp: Hover is dealt on a newer hoverRev than 13. | no | same first line |
| g | hud-channel-check.ts | fail | 2 s | AssertionError: breaker: its HUD notes a main count ([]) | Breaker HUD notes no main count; likely the signed look removed its drawn text. Not confirmed. | still failing there | same first line |
| g | identity-screens-check.tsx | fail | 7 s | FAIL the 10 gems show locked, each with the stars it needs (Unlocks at 10 stars \| Unlocks at 20 stars \| Unlocks at 30 stars \| Unlocks at 50 stars \| Unlocks at 75 stars \| Unlocks at 100 stars \| Unlocks at 125 stars  [more] | The check expects a star total of 249 and set gem thresholds; likely the total moved with new games. Not confirmed. | no | same first line |
| g | killer-sudoku-stage-check.tsx | fail | 2 s | FAIL easy: the frame's win mark plays the board's own finish | The win mark does not play the board's own finish on any level; likely the looks changed the finish. Could be real. Not confirmed. | no | same first line |
| g | logic-overhaul-1-check.tsx | fail | 3 s | FAIL Mosaic: a drag from an empty square fills the run (0 of 4) | requestAnimationFrame is not defined in the test harness: newer component code uses it. Likely the check needs a stub; the Mosaic and Box Six failures follow. | no | same first line |
| g | minefield-logic-check.ts | fail | 2 s | FAIL practice stamps name minesRev 3 (minesHoldRev=1 minesRev=9 puzzleScoreRev=3 speedPar=1) | Likely stale stamp: practice stamps name a newer minesRev and tenRev. | no | same first line |
| g | moments-decisions-check.ts | fail | 2 s | FAIL N176: src/components/async/AsyncRun.tsx has runOver={runMs !== null && arcadeEndedEarly(runMs)} | AsyncRun.tsx no longer has the exact source line the check looks for. | no | same first line |
| g | mp3-gapless-check.ts | fail | 1 s | mp3-gapless-check: FAIL (1 failures, 3800 passed) | 1 of 3801; only the summary read. Not confirmed. | no | same first line |
| g | number-depth-check.ts | fail | 4 s | FAIL number-depth-check: 1 of 15003 checks failed | 1 of 15003; only the summary read. Not confirmed. | still failing there | same first line |
| g | offline-art-check.ts | fail | 0 s | FAIL public/tiles-416: add it to MEDIA_DIRS (src/lib/offline/assets.ts), or its art is kept once per build | A new check on this head: the art folder public/tiles-416 is not listed in MEDIA_DIRS (src/lib/offline/assets.ts), so offline use would keep that art once per build. Reads as a real gap in the batch. | no | not seen |
| g | overcharge-o3-check.ts | fail | 44 s | FAIL Moon Climb: LIVE_BANDS lists ricoRev 9 | Likely stale stamp: Moon Climb and Orbit moved to newer ricoRev and orbitRev. | no | same first line |
| g | overcharge-o4-check.ts | fail | 6 s | FAIL Pull!: the practice stamps follow (clayRev=15 puzzleScoreRev=3 speedPar=1) | Likely stale stamp: Pull! is dealt on clayRev 15. | no | same first line |
| g | pattern-logic-pictures-check.tsx | fail | 5 s | FAIL safe: Normal's tries drawn 3, dealt Infinity–Infinity | The check draws Safe's Normal row with 3 tries but finds no dealt try count at all (Infinity to Infinity), so its own deal lookup came back empty. Likely the check lagging a Safe stamp or field change; not traced. | no | same first line |
| g | pattern-overhaul-demos-check.ts | fail | 2 s | FAIL: flow: recorded on flowRev 3 | Likely stale stamp: the stored Link demo is on flowRev 3 and no longer fills the board. | no | same first line |
| g | pattern-overhaul-flow-check.ts | fail | 2 s | FAIL a new deal carries flowRev 3 (got 4) | Likely stale stamp: Link deals flowRev 4. | no | same first line |
| g | pattern-overhaul-unblock-check.ts | fail | 4 s | FAIL seed 11: the live deal is unblockRev 5, not 4 | Likely stale stamp: Gridlock deals unblockRev 5, check expects 4. | no | same first line |
| g | pattern-redesign-unblock-check.ts | fail | 108 s | pattern-redesign-unblock-check: FAIL (3 failures, 6485 passes) | 3 of 6488; likely unblockRev 5. Not confirmed. | no | same first line |
| g | room-settings-check.tsx | fail | 8 s | FAIL Sports alone at its cap deals Pull! (it is in the pool) | Rooms repeat Five Hands or Tri Peaks from the previous room though others are available, and Pull! is missing from a Sports room. Could be a real pool fault; worth reading. | no | same first line |
| g | score-row-other-check.tsx | fail | 1 s | FAIL the games with more than four parts all go through "Other" (3) | 1 of 506: the list of games with an "Other" chip differs. Not confirmed. | still failing there | same first line |
| g | scoring-audit-arcade-check.ts | fail | 8 s | ✗ cross: LIVE_BANDS reads crossRev 15 (got 18) | Likely stale stamp: crossRev 18, wavRev 19, burstRev 18, skylineRev 15 are dealt. | no | same first line |
| g | scoring-targets-check.ts | fail | 6 s | FAIL scoring-targets-check: 2 of 2769 checks failed | Minesweeper stamp read differs, and a goalpost button layout line; 2 of 2769. Not confirmed. | no | same first line |
| g | security-hardening-check.ts | fail | 4 s | FAIL 6: no module reads a window stand-in directly (src/puzzles/homerun.tsx, src/puzzles/downhill.tsx, src/puzzles/racing.tsx, src/puzzles/slipstream.tsx, src/puzzles/freekickV8Stage.tsx, src/lib/roundEnd/run.ts) | Play-screen files read a window stand-in directly, which the check forbids (the list has grown since the earlier heads). Possibly a real fault. | no | same first line |
| g | shop-tryon-check.tsx | fail | 9 s | FAIL a themed set's sheet lists every item (Frozen Lake) | A themed set sheet does not list every item (Frozen Lake). Not confirmed. | no | same first line |
| g | sports-demos-check.ts | fail | 2 s | FAIL curling: dealt on curlRev 7, the stamp rooms deal, so the demo rule plays it | The Curling demo scores 174 on replay but stored 200. Looks like a demo not re-recorded for a change, or a real fault; worth reading. | still failing there | same first line |
| g | stage-state-reload-check.tsx | fail | 2 s | FAIL no + to tap | No "+" button found, so the Exact draft cannot be made or restored; likely the Number look changed the keys. Not confirmed. | no | same first line |
| g | standard-logic-check.ts | fail | 5 s | FAIL sudoku finished slow: got 188, want 178 | Sudoku scores differ by a few points (188 v 178); likely the 120 s clock change. Not confirmed. | no | same first line |
| g | standard-number-check.ts | fail | 4 s | FAIL Exact slow: got 182, want 179 | Exact slow scores 182, expected 179; likely a clock change. Not confirmed. | no | same first line |
| g | strategy-overhaul-check.ts | fail | 7 s | ✗ Coral Pop's help explains the fast shot and the coral roots | Coral Pop's help text no longer has one of the three phrases the check looks for. The words sweep (#936) rewrote help lines; looks like a stale check line. | no | same first line |
| g | strikeout-levels-check.ts | fail | 2 s | AssertionError: easy 20967: the set meets the generator's rules at the level's starting letters | Easy seed 20967 breaks a generator rule for its starting letters. Not confirmed. | no | same first line |
| g | thumb-row-check.tsx | fail | 1 s | FAIL: thumb-row-check: 21 of 121 | 21 of 121 control-row checks fail; only the summary read. Likely the looks changed the rows. Not confirmed. | no | same first line |
| g | wavefront-wide-check.ts | fail | 34 s | ✗ LIVE_BANDS names wavRev 17 (19) | Likely stale stamp: wavRev 19 is dealt, check names 17. | no | same first line |
| g | word-levels-proof-check.ts | fail | 12 s | FAIL wordsmith hard: every dealt board reaches 200 at the human limits inside its clock (4100: 183 at 6.4 s; 4211: 192 at 6.5 s; 4285: 177 at 6.3 s; 4322: 189 at 7.5 s) | Some Hard/Expert Word boards do not reach 200 at the human limits; this breaks a standing rule if confirmed. Worth reading. | no | same first line |
| g | word-star-check.ts | fail | 9 s | FAIL wordsmith normal 5: rooms deal wordsmithRev 6, pinned 5 (7 / 5) | Likely stale stamp: Wordsmith deals wordsmithRev 6, pinned 5. | no | same first line |
| play1 | arcade-play-check.ts@1/5 | fail | 491 s | FAIL beat       runs  1 · ticks  933 · timer 75→60 s · frame 16.7 ms (baseline 16.7) · max step 0.0 px/tick | Tempo: play column ends at the screen bottom (want 16 px clear). Not confirmed. | no | same first line |
| play1 | arcade-device-bottom-check.ts@1/8 | fail | 253 s | FAIL hover (Hover): 1 problem(s) | Layout problems listed (Hover, Spacewalk), then stalled at 270 s; the stall is likely this machine, the layout lines are unconfirmed. | still failing there | same first line |
| play2 | arcade-play-check.ts@2/5 | fail | 511 s | FAIL burst      runs  1 · ticks  951 · timer 90→75 s · frame 16.7 ms (baseline 16.7) · max step 12.2 px/tick (ball0 at tick 818) | Arena shape differs from the world aspect (Fission, Meteor, Minefield) and Top Bins bottom gap; likely the looks layouts. Could be real; worth reading. | no | same first line |
| play2 | arcade-device-bottom-check.ts@2/8 | fail | 271 s | FAIL swerve (Swerve): 1 problem(s) | Swerve has no controls under the arena and the check counts that as a problem (likely the check not knowing it has none). Rally's 12 layout problems are still in the same part, as batch health lists. | still failing there | failed, differently |
| play3 | arcade-play-check.ts@3/5 | fail | 465 s | FAIL cross      runs  2 · ticks  954 · timer 90→88 s · frame 16.8 ms (baseline 16.7) · max step 26.0 px/tick (walker at tick 38) | Spacewalk arena shape differs from its world aspect. Not confirmed. | no | same first line |
| play3 | beat-hold-browser-check.tsx | fail | 41 s | TimeoutError: click: Timeout 30000ms exceeded. | No button named Box Six within 30 s on the screen the check opens. The name is still in gameNames.ts, so the screen changed (Games and tabs rebuild) or loaded slowly; not traced. | no | same first line |
| play4 | arcade-play-check.ts@4/5 | fail | 502 s | FAIL rally      runs  2 · ticks  930 · timer 60→57 s · frame 16.8 ms (baseline 16.7) · max step 4.9 px/tick (ball at tick 570) | Rally: play column ends at the screen bottom (want 16 px clear), like Tempo and Top Bins. Could be a real layout fault; not confirmed. | no | same first line |
| play4 | safe-area-screens-check.tsx | fail | 369 s | FAIL room play header puzzle Box Six 2 of 7 414x896 iPhone 11 home-screen app: goal line at 48: want directly under the header | The goal line is not directly under the puzzle header (Box Six, Don't Break the Chain); likely the new looks moved it. Could be real. | no | same first line |
| play5 | arcade-lowend-check.ts | fail | 116 s | FAIL: arcade low-end: 1 problem(s) | A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. | no | same first line |
| play7 | bottom-clearance-check.ts@2/8 | fail | 343 s | FAIL tilegrid (Interlock): 1 problem(s) | Spacewalk lists layout problems (may be real); Interlock is a 90 s page wait. Not confirmed. | no | same first line |
| play7 | arcade-device-bottom-check.ts@6/8 | fail | 118 s | FAIL: 1 problem(s) (0/0 games measured) | Snake again: a 90 s page wait in the home-screen app (reduced effects). Worth running alone to see if it is real. | still failing there | same first line |
| play7 | arcade-room-practice-check.ts@2/3 | fail | 201 s | FAIL: 24 problems | 24 problems; only the summary read. Not confirmed. | no | same first line |
| play8 | bottom-clearance-check.ts@3/8 | fail | 308 s | FAIL wordslide (Slider): 1 problem(s) | Slider and Crowns: A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. | no | same first line |
| play8 | arcade-device-bottom-check.ts@7/8 | fail | 119 s | FAIL: 1 problem(s) (0/0 games measured) | Snake again: a 90 s page wait in the home-screen app (reduced effects). Worth running alone to see if it is real. | still failing there | same first line |
| play8 | arcade-room-practice-check.ts@3/3 | fail | 182 s | FAIL: 12 problems | 24 problems; only the summary read. Not confirmed. | no | same first line |
| play9 | bottom-clearance-check.ts@4/8 | fail | 317 s | FAIL balance (Counterweight): 1 problem(s) | Fission lists 26 layout problems (may be real); Counterweight and Swapword also listed. Not confirmed. | no | same first line |
| play9 | arcade-device-bottom-check.ts@8/8 | fail | 117 s | FAIL: 1 problem(s) (0/0 games measured) | Snake again: a 90 s page wait in the home-screen app (reduced effects). Worth running alone to see if it is real. | still failing there | same first line |
| play10 | arcade-device-bottom-check.ts@3/8 | fail | 239 s | FAIL burst (Fission): 12 problem(s) | Fission's controls sit at the wrong height: 34px above the bottom as a home-screen app and 0px with a toolbar, where the rule is 16. Looks like a real layout fault; check on a phone. | still failing there | failed, differently |
| play10 | countdown-preview-check.ts@1/2 | fail | 125 s | FAIL downhill: one still screen, the drawn one gone (0, 0) | Downhill behind the countdown: the check finds neither the still screen nor the drawn board (0, 0). Could be a real missing preview or the check missing the new Downhill screen; needs a look. | no | same first line |
| play11 | bottom-clearance-check.ts@6/8 | fail | 295 s | FAIL numhunt (Ascend): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no | same first line |
| play11 | arcade-fill-check.ts@1/3 | fail | 281 s | FAIL hover (Hover): 1 problem(s) | Killed at the time limit after 90 s page waits and listed layout problems; likely slowness, layout lines unconfirmed. | no | same first line |
| play12 | bottom-clearance-check.ts@7/8 | fail | 318 s | FAIL spotdiff (Double Take): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no | same first line |
| play12 | arcade-fill-check.ts@2/3 | fail | 281 s | FAIL breaker (Breaker): 1 problem(s) | Killed at the time limit after a 90 s page wait; likely slowness here. Not confirmed. | no | same first line |
| play13 | bottom-clearance-check.ts@8/8 | fail | 283 s | FAIL wordhunt (Forage): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no | same first line |
| play13 | arcade-fill-check.ts@3/3 | fail | 250 s | FAIL flip (Roofbound): 1 problem(s) | Roofbound at 390x844 leaves 3 rows of black strip below the world. A different failure from cc1efa80; reads as a small real layout gap, worth a look on a phone. | no | failed, differently |
| play13 | celebrations-check.tsx | fail | 214 s | FAIL: 2 of 92 browser checks failed | 1 of 91 browser checks; only the summary read. Not confirmed. | no | same first line |
| play14 | room-extras-check.ts | fail | 184 s | FAIL ping puzzle Box Six, 2 players, iphone11-app: ping overlaps play area ({"x":4,"y":100,"w":406,"h":705,"what":"play area"}) | The ping button overlaps the play area in the home-screen app (Box Six, Double Take). Could be a real layout fault; worth reading. | no | same first line |
| play14 | desktop-geometry-check.tsx | fail | 237 s | FAIL tilt live 1366x768 DPR 1: canvas backing store 280px wide for 400px CSS at DPR 1 (want 400) | Tilt's live canvas is drawn at a lower resolution than it is shown on computer screens (for example 280 px for 400 px). Looks like a real fault, the same family as desktop-layout-check found earlier. | listed there as fixed | same first line |
| play15 | arcade-room-practice-check.ts@1/3 | fail | 175 s | FAIL: 24 problems | 24 problems; only the summary read. Not confirmed. | no | same first line |
| play15 | fission-repeat-check.ts | fail | 44 s | FAIL: 3 problems | 3 problems; only the summary read. Not confirmed. | no | same first line |
| play15 | app-shell-check.ts | fail | 114 s | 59155 \|   if (error.error.name === "TimeoutError") | Playwright threw a timeout while reading a value; likely slowness here. Not confirmed. | still failing there | same first line |
| play15 | practice-flow-check.ts@4/5 | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 6 other process(es) that carried its token) | Ran past the 300 s limit here. It failed on cc1efa80 too; the log shows no failing line, so most likely this container being slow or a step that never appears. Not settled. | no | failed, differently |
| play17 | goal-line-check.ts@1/3 | fail | 116 s | FAIL lightup 320x568: no goal line drawn | Same Lamplighter missing goal line. | listed there as fixed | same first line |
| play17 | goal-line-check.ts@2/3 | fail | 122 s | FAIL lightup 320x568: no goal line drawn | Same Lamplighter missing goal line. | listed there as fixed | same first line |
| play17 | goal-line-check.ts@3/3 | fail | 118 s | FAIL lightup 320x568: no goal line drawn | Same Lamplighter missing goal line. | listed there as fixed | same first line |
| play19 | arcade-device-bottom-check.ts@4/8 | fail | 232 s | FAIL bintoss (Swish): 1 problem(s) | Swish, Tempo, Wavefront layout problems listed, with a 90 s page wait. Not confirmed. | still failing there | same first line |
| play20 | number-demos-check.ts@2/2 | fail | 91 s | FAIL kakuro: the intro's demo never submitted | The Kakuro intro demo never submits. Not confirmed. | no | same first line |
| play21 | moments-intro-check.ts | fail | 167 s | FAIL swerve at 375×667: squeezed to 230 px the chips stay on one line (1), none of the 4 drops its word (the text shrinks to fit) | Intro layout: Swerve's chips drop no word, Vertigo's demo box is too short, and Box Six's framed demo leaves a 28 px empty band. Real layout differences from the check's limits. | still failing there | same first line |
| play21 | cards-offline-stamps-check.ts | fail | 3 s | AssertionError: Expected values to be strictly equal: | A strictEqual on Cards offline stamps; likely newer Cards stamps. Not confirmed. | no | same first line |
| play21 | landscape-check.ts | fail | 1 s | AssertionError: Meteor's turned frames drew text to check | Meteor turned sideways draws no text to check; likely the signed look removed it. Not confirmed. | listed there as fixed | same first line |
| play21 | reveal-beat-check.ts | fail | 53 s | FAIL Box Six 390x844: the settled board is main's size ({"w":324,"h":324,"rMin":7.5600000000000005}, main {"sw":358,"sh":576,"w":328,"h":328,"boards":1,"rMin":7.14,"rMax":7.42}) | Box Six settled board is 324 px against main's 328 (1 of 3781). Not confirmed. | no | same first line |
| play21 | three-switch-check.ts | fail | 315 s | error: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5196/practice?game=tilt | Tilt never rendered and the dev server then refused connections; likely no 3D graphics or slowness here. Not confirmed. | no | same first line |
| play22 | desktop-layout-check.ts@1/3 | fail | 558 s | FAIL Swish (bintoss, tall) 1440x900: canvas 296px wide for 424px CSS at pixel ratio 1 | Game canvases are drawn at lower resolution than their CSS size on desktop, and Cue Ball takes the tall layout, not rotate. Looks like a real fault; worth reading. | still failing there | same first line |
| play22 | desktop-fairness-check.ts | fail | 162 s | FAIL: desktop fairness: 5 problem(s) | 6 problems; only the summary read. Not confirmed. | still failing there | same first line |
| play22 | arena-world-check.ts@1/4 | fail | 242 s | FAIL: arena-world-check (part 1/4): 5 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there | same first line |
| play23 | desktop-layout-check.ts@2/3 | fail | 246 s | FAIL Flightpath (bullseye, tall) 1440x900: canvas 296px wide for 424px CSS at pixel ratio 1 | Same desktop canvas size fault on other games. | still failing there | same first line |
| play23 | desktop-layout-check.ts@3/3 | fail | 241 s | FAIL Bomb Defusal (bomb, wide) 1440x900: canvas 537px wide for 460px CSS at pixel ratio 1 | Same desktop canvas size fault; Cue Ball takes the tall layout, not rotate. | still failing there | same first line |
| play23 | arena-world-check.ts@2/4 | fail | 224 s | FAIL: arena-world-check (part 2/4): 7 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there | same first line |
| play24 | arcade-play-desktop-check.ts@1/2 | fail | 656 s | FAIL vertigo    runs  0 · ticks  850 · timer NaN→NaN s · frame 18.8 ms (baseline —) · max step 0.0 px/tick | The Vertigo run never started (0 runs, timer NaN) on the desktop layout. Differs from cc1efa80's failure; could be this container with no GPU or a real start fault. Not settled. | no | failed, differently |
| play24 | arena-world-check.ts@3/4 | fail | 216 s | FAIL: arena-world-check (part 3/4): 3 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there | same first line |
| play25 | arena-world-check.ts@4/4 | fail | 243 s | FAIL: arena-world-check (part 4/4): 1 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there | same first line |
| play26 | pattern-overhaul-iceslide-levels-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 6 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | no | same first line |
| play26 | pattern-redesign-gravity-browser-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 3 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | no | same first line |
| play26 | three-tilt-browser-check.ts | fail | 317 s | error: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5192/practice?game=tilt | Tilt never rendered and the dev server then refused connections; likely no 3D graphics or slowness here. Not confirmed. | no | same first line |
| play26 | account-flow-check.ts | fail | 192 s | FAIL 1. sign-up: threw waitForFunction: Timeout 60000ms exceeded. \|     at <anonymous> (/home/user/bbd-suite/scripts/account-flow-check.ts:168:16) \|     at <anonymous> (/home/user/bbd-suite/scripts/account-flow-check.t [more] | The dev server stopped answering (connection refused) partway; likely this machine. Not confirmed. | no | same first line |
| play26 | chat-report-check.ts | fail | 233 s | FAIL 390x844 touch tap: the report is stored with its reason, the reporter, the sender, the message and the name (no row) | A touch tap on Report at 390x844 stores no row. Differs from cc1efa80's failure; reads as a possible real fault, worth a phone test. Not settled. | no | failed, differently |
| play28 | small-text-check.ts | fail | 159 s | FAIL small-text-check: 2 problem(s) in 602 texts | Matchmaker reveal: 30 s page waits; likely slowness here. Not confirmed. | no | same first line |
| play28 | puzzle-frame-check.ts | fail | 245 s | FAIL: puzzle-frame-check: 28 problem(s) | 29 problems; only the summary read. Not confirmed. | still failing there | same first line |
| play29 | answer-board-size-check.ts | fail | 837 s | FAIL tilegrid 375x667: answer board below 280.29×280.29 (board 0×0, stage 343×504, main board 280.29×280.29 r 5.395–5.395, stage 343×427) | Only dev-server log lines read, including Minesweeper client/server desync messages; worth reading. Not confirmed. | still failing there | same first line |
| play-page-1 | hud-contrast-check.ts | fail | 197 s | FAIL hud-contrast-check: 1 problem(s) in 2 texts | 1 contrast problem in 2 texts; only the summary read. Not confirmed. | no | same first line |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| answer-board-size-check.ts | play29 | fail | 837 s |
| offline-check.ts | play20 | pass | 741 s |
| arcade-play-desktop-check.ts@2/2 | play25 | pass | 658 s |
| arcade-play-desktop-check.ts@1/2 | play24 | fail | 656 s |
| desktop-layout-check.ts@1/3 | play22 | fail | 558 s |
| arcade-play-check.ts@2/5 | play2 | fail | 511 s |
| arcade-play-check.ts@4/5 | play4 | fail | 502 s |
| arcade-play-check.ts@1/5 | play1 | fail | 491 s |
| arcade-play-check.ts@3/5 | play3 | fail | 465 s |
| safe-area-screens-check.tsx | play4 | fail | 369 s |

## Every check by name

### a (complete, 46 entries, 28.4 min)

| Check | Result | Time |
| --- | --- | --- |
| rated-play-check.ts@1/4 | pass | 63.0 s |
| regions-agreed-check.ts@1/4 | pass | 40.1 s |
| flood-agreed-check.ts@1/4 | pass | 94.9 s |
| logic-levels-check.ts@1/4 | fail | 39.3 s |
| logic-dec22-check.ts@1/4 | pass | 140.7 s |
| sound-retheme-check.ts | pass | 90.8 s |
| flip-deal-check.ts | pass | 75.5 s |
| ink-v14-check.ts | pass | 36.5 s |
| puzzle-polish-nov-check.ts | pass | 34.7 s |
| slice-food-check.ts | pass | 39.0 s |
| tilt-rev12-check.ts | pass | 25.5 s |
| sound-nov-2026-check.ts | pass | 20.5 s |
| arcade-room-schedule-check.ts@1/3 | fail | 0.3 s |
| arcade-batch5-check.ts | pass | 23.9 s |
| arcade-input-check.ts | pass | 1.2 s |
| arcade-slice-bubble-beat-check.ts | pass | 7.9 s |
| bomb-v3-check.ts | pass | 4.6 s |
| bubble-rev4-check.ts | pass | 0.7 s |
| intro-demo-check.ts | pass | 2.6 s |
| laser-log-check.tsx | pass | 18.9 s |
| letterwheel-check.ts | pass | 15.9 s |
| orbit-checkpoint-check.ts | pass | 7.8 s |
| puzzle-input-tuning-check.tsx | fail | 1.8 s |
| reveal-marker-check.ts | fail | 0.3 s |
| room-moments-check.ts | pass | 0.5 s |
| room-practice-parity-check.tsx | fail | 1.6 s |
| six-game-scoring-check.ts | pass | 6.9 s |
| tap-log-check.tsx | pass | 39.0 s |
| tiles-rings-check.ts | pass | 1.2 s |
| arcade-self-replay-check.ts@1/4 | timeout | 300.0 s |
| balltrack-deal-check.ts@1/2 | pass | 5.3 s |
| puzzle-bank-check.ts@3/4 | pass | 65.2 s |
| depth-topup-check.ts@1/2 | fail | 47.4 s |
| cards-check.ts@5/8 | pass | 1.8 s |
| freekick-layered-check.ts | pass | 105.1 s |
| number-levels-checkout-kakuro-check.ts | pass | 60.5 s |
| skins-replay-check.ts | pass | 75.4 s |
| cards-levels-order-check.ts | fail | 18.3 s |
| logic-1-steps-check.ts | fail | 70.8 s |
| curling-overhaul-check.ts | pass | 24.0 s |
| solver-progress-check.ts | pass | 23.3 s |
| word-overhaul-check.ts | pass | 19.0 s |
| bastion-levels-check.ts | pass | 14.3 s |
| room-late-run-check.ts | pass | 18.8 s |
| difficulty-check.ts | pass | 9.7 s |
| skyline-levels-check.ts | pass | 10.8 s |

### b (complete, 64 entries, 29.5 min)

| Check | Result | Time |
| --- | --- | --- |
| rated-play-check.ts@2/4 | pass | 24.3 s |
| rated-broken-log-check.ts | pass | 34.7 s |
| rated-honest-log-check.ts@1/3 | pass | 6.4 s |
| regions-agreed-check.ts@2/4 | pass | 31.6 s |
| flood-agreed-check.ts@2/4 | pass | 36.3 s |
| deal-identity-check.ts@1/4 | pass | 113.6 s |
| arcade-tuning-g3-check.ts | fail | 13.5 s |
| arcade-fx-check.ts@2/3 | pass | 198.1 s |
| app-update-check.tsx | pass | 1.2 s |
| arcade-batch1-check.ts | fail | 5.5 s |
| arcade-batch2-check.ts | pass | 53.8 s |
| arcade-batch3-check.ts | fail | 3.0 s |
| arcade-tuning-e-check.ts | fail | 30.9 s |
| attention-pattern-check.ts | pass | 0.4 s |
| brand-copy-check.ts | pass | 0.0 s |
| bullseye-cross-flip-tuning-check.ts | pass | 12.2 s |
| burst-renderer-performance-check.ts | pass | 0.4 s |
| chain-cycles-check.ts | pass | 2.5 s |
| clay-check.ts | pass | 6.0 s |
| dropout-finish-check.tsx | pass | 0.1 s |
| duel-start-check.ts | pass | 0.0 s |
| eight-tuning-check.ts | pass | 0.0 s |
| four-tuning-check.ts | pass | 7.8 s |
| intro-score-text-check.ts | pass | 1.0 s |
| laser-tower-maze-check.ts | pass | 7.3 s |
| link-join-check.ts | pass | 0.0 s |
| pipes-check.ts | pass | 0.1 s |
| play-control-clearance-check.tsx | pass | 7.9 s |
| polish-a-check.tsx | pass | 0.1 s |
| replay-access-check.ts | pass | 0.3 s |
| replay-check.ts | pass | 80.3 s |
| depth-topup-check.ts@2/2 | pass | 42.9 s |
| balltrack-deal-check.ts@2/2 | pass | 27.5 s |
| reveal-window-check.ts | pass | 0.9 s |
| room-continue-check.ts | pass | 0.1 s |
| signature-beat-check.ts | pass | 0.8 s |
| sound-settings-check.ts | pass | 0.0 s |
| standard-scoring-check.ts | pass | 0.0 s |
| success-effects-check.ts | pass | 0.1 s |
| swapword-check.ts | pass | 6.0 s |
| tuning-b-check.ts | pass | 1.3 s |
| word-game-tuning-check.ts | pass | 0.0 s |
| arcade-self-replay-check.ts@2/4 | pass | 227.5 s |
| sports-gameplay-check.ts@1/3 | pass | 15.8 s |
| swing-assault-check.ts@2/3 | pass | 25.8 s |
| freekick-check.ts@3/4 | pass | 6.3 s |
| cards-check.ts@3/8 | pass | 2.1 s |
| pool-levels-check.ts | pass | 162.2 s |
| ink-levels-check.ts | pass | 115.6 s |
| retro-overhaul-check.ts | pass | 63.2 s |
| sound-review-fixes-check.ts | pass | 97.9 s |
| skins-check.ts | pass | 52.9 s |
| pattern-overhaul-unblock-levels-check.ts | fail | 13.4 s |
| pattern-overhaul-gravity-levels-check.ts | fail | 23.8 s |
| gridlock-joint-check.ts | pass | 60.6 s |
| topsy-switch-check.ts | pass | 6.5 s |
| push-plate-check.ts | pass | 34.2 s |
| wavefront-deal-check.ts | pass | 17.3 s |
| pattern-overhaul-laser-levels-check.ts | pass | 23.4 s |
| word-nov7-check.ts | pass | 15.5 s |
| pattern-overhaul-flow-levels-check.ts | fail | 14.9 s |
| wavefront-phone-check.ts | fail | 9.1 s |
| codeword-levels-check.ts | pass | 12.6 s |
| security-fixes-check.ts | pass | 8.3 s |

### c (complete, 58 entries, 28.8 min)

| Check | Result | Time |
| --- | --- | --- |
| rated-play-check.ts@3/4 | pass | 26.7 s |
| rated-honest-log-check.ts@2/3 | pass | 9.2 s |
| regions-agreed-check.ts@3/4 | pass | 26.2 s |
| flood-agreed-check.ts@3/4 | pass | 48.1 s |
| logic-levels-check.ts@2/4 | pass | 123.7 s |
| arcade-standard-check.ts@2/2 | pass | 249.1 s |
| logic-dec22-check.ts@2/4 | pass | 84.8 s |
| seat-key-check.tsx | pass | 0.5 s |
| deal-identity-check.ts@2/4 | pass | 91.7 s |
| orbit-camera-check.ts | pass | 124.5 s |
| standings-reveal-check.tsx | pass | 37.1 s |
| snip-x200-check.ts | pass | 18.6 s |
| flightpath-hit-check.ts | pass | 15.0 s |
| standard-attention-check.ts | pass | 15.5 s |
| swing-slide-check.ts | pass | 14.3 s |
| scoring-bands-check.ts | fail | 13.0 s |
| scoring-rev3-check.ts | fail | 16.3 s |
| ink-v13-check.ts | pass | 18.9 s |
| burst-standard-check.ts | pass | 18.0 s |
| bastion-check.ts | pass | 18.2 s |
| orbit-levels-check.ts | pass | 126.8 s |
| flip-levels-check.ts | pass | 64.7 s |
| d5-remodels-check.ts | pass | 20.5 s |
| ink-v11-check.ts | fail | 14.4 s |
| hover-standard-check.ts | pass | 19.2 s |
| fences-check.ts | pass | 18.1 s |
| arcade-room-schedule-check.ts@2/3 | fail | 0.3 s |
| arcade-correction-check.ts | pass | 0.9 s |
| arcade-fixes-check.ts | pass | 1.3 s |
| careless-play-check.ts | pass | 6.5 s |
| colour-clash-queue-check.ts | pass | 0.3 s |
| colour-clash-spawn-check.ts | pass | 7.0 s |
| gravity4-check.ts | pass | 13.4 s |
| ink-birds-check.ts | pass | 12.2 s |
| ink-live-bottom-check.ts | pass | 14.8 s |
| laser-check.ts | pass | 2.0 s |
| logic-grid-check.ts | pass | 59.1 s |
| puzzle-surface-check.tsx | pass | 9.5 s |
| shared-box-check.ts | pass | 0.1 s |
| shared-fx-check.tsx | pass | 0.9 s |
| tap-mapping-check.ts | pass | 8.9 s |
| tubes-safe-bomb-check.ts | pass | 45.1 s |
| whack-check.ts | pass | 5.4 s |
| puzzle-bank-check.ts@1/4 | pass | 73.2 s |
| swing-assault-check.ts@3/3 | pass | 3.2 s |
| orbit-fuel-check.ts@1/3 | pass | 7.5 s |
| freekick-check.ts@1/4 | pass | 5.9 s |
| cards-check.ts@1/8 | fail | 36.0 s |
| cards-check.ts@8/8 | pass | 1.6 s |
| orbit-overhaul-check.ts | pass | 25.9 s |
| gemstone-levels-check.ts | pass | 22.7 s |
| logic-1-levels-check.tsx | fail | 39.3 s |
| pattern-overhaul-pipes-levels-check.ts | pass | 16.9 s |
| depth-wordsearch-check.ts | pass | 11.0 s |
| hover-x200-check.ts | pass | 13.9 s |
| wavefront-expand-check.ts | fail | 8.9 s |
| number-levels-ladder-check.ts@2/3 | pass | 30.4 s |
| daily-tournaments-play-check.ts@1/4 | pass | 11.9 s |

### d (complete, 49 entries, 27.5 min)

| Check | Result | Time |
| --- | --- | --- |
| rated-play-check.ts@4/4 | pass | 19.9 s |
| rated-honest-log-check.ts@3/3 | pass | 8.5 s |
| regions-agreed-check.ts@4/4 | pass | 25.3 s |
| flood-agreed-check.ts@4/4 | pass | 51.6 s |
| deal-identity-check.ts@3/4 | pass | 84.8 s |
| arcade-self-replay-check.ts@3/4 | pass | 269.3 s |
| sports-gameplay-check.ts@2/3 | pass | 53.1 s |
| arcade-room-identity-check.ts | pass | 83.4 s |
| flip-rev11-check.ts | pass | 62.5 s |
| room-practice-grade-check.ts | pass | 90.7 s |
| racing-render-check.ts | pass | 43.5 s |
| cross-rev11-check.ts | fail | 51.7 s |
| swing-assault-check.ts@1/3 | pass | 29.1 s |
| arcade-tuning-f-check.ts | pass | 11.5 s |
| arcade-tuning-f2-check.ts | fail | 2.2 s |
| beat-hold-check.tsx | pass | 1.1 s |
| burst-swing-score-check.ts | pass | 90.1 s |
| flip-bend-check.ts | pass | 0.1 s |
| hover-check.ts | pass | 0.1 s |
| logic-polish-check.tsx | pass | 1.8 s |
| move-limits-check.ts | pass | 3.9 s |
| number-gameplay-check.ts@1/2 | pass | 32.0 s |
| number-pyramid-check.ts | pass | 7.8 s |
| puzzle-score-rev-check.ts | pass | 24.6 s |
| room-viewport-check.tsx | pass | 1.2 s |
| shikaku-lightup-check.ts | pass | 20.7 s |
| snip-rev7-check.ts | pass | 42.9 s |
| speed-tuning-check.ts | fail | 0.1 s |
| strikeout-check.ts | pass | 10.8 s |
| tile-grid-word-count-check.ts | pass | 0.1 s |
| wordsearch-check.ts | pass | 9.5 s |
| wordsmith-variable-check.tsx | pass | 21.4 s |
| puzzle-bank-check.ts@2/4 | pass | 68.7 s |
| freekick-check.ts@4/4 | pass | 5.7 s |
| cards-check.ts@4/8 | pass | 1.9 s |
| wordslide-levels-check.ts | pass | 51.8 s |
| cards-levels-check.ts | pass | 65.8 s |
| ricochet-overhaul-check.ts | pass | 48.7 s |
| swing-overhaul-check.ts | pass | 24.0 s |
| balltrack-levels-check.ts | pass | 29.4 s |
| empty-sports-runs-check.ts | pass | 16.1 s |
| number-gameplay-check.ts@2/2 | pass | 30.8 s |
| number-overhaul-checkout-kakuro-check.ts | pass | 9.9 s |
| speed-levels-check.ts | pass | 36.6 s |
| practice-receipt-check.ts | pass | 9.6 s |
| number-levels-measure-numline-check.ts | pass | 5.3 s |
| swing-levels-check.ts | pass | 8.0 s |
| number-levels-ladder-check.ts@1/3 | pass | 59.4 s |
| daily-tournaments-play-check.ts@2/4 | pass | 22.1 s |

### e (25 of 116 run, 25 entries, 4.7 min)

| Check | Result | Time |
| --- | --- | --- |
| deal-identity-check.ts@4/4 | fail | 68.3 s |
| arcade-early-check.ts | pass | 3.7 s |
| round-engine-parity-check.ts | fail | 32.3 s |
| accounts-check.ts | pass | 8.1 s |
| security-trials-check.ts | pass | 3.6 s |
| final-hold-check.ts | pass | 5.0 s |
| customise-looks-db-check.ts | pass | 6.8 s |
| badges-check.ts | pass | 11.4 s |
| cosmetics-withdrawn-check.ts | pass | 5.0 s |
| plus-check.ts | fail | 6.3 s |
| cosmetics-art-check.ts | pass | 0.4 s |
| account-screens-check.ts | pass | 5.2 s |
| hills-ui-check.tsx | fail | 1.5 s |
| brain-profile-check.tsx | pass | 8.9 s |
| practice-challenges-check.ts | fail | 5.9 s |
| identity-everywhere-check.tsx | fail | 4.8 s |
| arcade-room-schedule-check.ts@3/3 | fail | 0.3 s |
| category-pool-check.ts | pass | 1.1 s |
| pattern-logic-oct14-check.ts | fail | 2.0 s |
| presentation-geometry-check.tsx | fail | 0.5 s |
| action-demos-check.ts | pass | 6.9 s |
| attention-levels-check.ts | fail | 63.3 s |
| bubble-levels-check.ts | fail | 12.5 s |
| standard-pattern-check.ts | fail | 10.4 s |
| pattern-overhaul-iceslide-check.ts | fail | 8.0 s |

### f (8 of 46 run, 8 entries, 9.5 min)

| Check | Result | Time |
| --- | --- | --- |
| attention-redesign-ladder-check.ts@1/3 | fail | 235.2 s |
| arcade-tuning-a-check.ts | fail | 7.1 s |
| arcade-tuning-c-check.ts | fail | 34.7 s |
| codeword-check.ts | fail | 27.3 s |
| pattern-overhaul-push-levels-check.ts | fail | 189.4 s |
| sound-on-demand-check.ts | fail | 55.6 s |
| skyline-overhaul-check.ts | fail | 20.1 s |
| wordhunt-levels-check.ts | fail | 2.1 s |

### g (63 of 575 run, 63 entries, 18.7 min)

| Check | Result | Time |
| --- | --- | --- |
| attention-rework-check.ts | fail | 1.7 s |
| arcade-review-fixes-check.ts | fail | 4.6 s |
| arcade-tuning-g1-check.ts | fail | 2.1 s |
| arcade-tuning-g2-check.ts | fail | 3.5 s |
| attention-box-lines-check.ts | pass | 2.0 s |
| attention-overhaul-check.ts | fail | 2.3 s |
| burst-small-check.ts | fail | 6.9 s |
| cards-board-check.ts | fail | 3.5 s |
| cards-board-overhaul-check.ts | fail | 0.8 s |
| cards-nov7-check.ts | fail | 3.8 s |
| career-check.ts | pass | 4.0 s |
| career-ui-check.tsx | pass | 1.5 s |
| ci-shards-check.ts | pass | 2.6 s |
| cross-ladder-check.ts | fail | 32.3 s |
| d3-attention-ladder-check.ts | timeout | 300.0 s |
| d6-cards-levels-check.ts | fail | 16.2 s |
| d6-strategy-levels-check.ts | fail | 79.6 s |
| depth-wordhunt-check.ts | fail | 3.6 s |
| desktop-buttons-check.tsx | fail | 2.0 s |
| economy-neutral-check.ts | fail | 0.4 s |
| event-feed-check.tsx | pass | 4.0 s |
| expansion-e2-check.ts | fail | 2.3 s |
| game-page-poster-check.tsx | pass | 3.6 s |
| home-music-check.ts | pass | 4.8 s |
| hover-ladder-check.ts | fail | 23.2 s |
| hud-channel-check.ts | fail | 1.8 s |
| identity-screens-check.tsx | fail | 7.2 s |
| journeys-fixes-check.tsx | pass | 1.8 s |
| killer-sudoku-stage-check.tsx | fail | 2.1 s |
| logic-overhaul-1-check.tsx | fail | 2.8 s |
| minefield-logic-check.ts | fail | 1.5 s |
| moments-decisions-check.ts | fail | 1.7 s |
| mp3-gapless-check.ts | fail | 0.6 s |
| number-depth-check.ts | fail | 3.8 s |
| offline-art-check.ts | fail | 0.2 s |
| offline-phone-grade-check.ts | pass | 5.9 s |
| outpost-check.ts | pass | 297.7 s |
| overcharge-o3-check.ts | fail | 43.7 s |
| overcharge-o4-check.ts | fail | 6.3 s |
| pattern-logic-pictures-check.tsx | fail | 5.2 s |
| pattern-overhaul-demos-check.ts | fail | 1.7 s |
| pattern-overhaul-flow-check.ts | fail | 1.9 s |
| pattern-overhaul-unblock-check.ts | fail | 3.5 s |
| pattern-redesign-unblock-check.ts | fail | 108.5 s |
| reduced-motion-end-check.ts | pass | 0.1 s |
| results-rows-check.tsx | pass | 0.1 s |
| room-read-order-check.ts | pass | 0.0 s |
| room-settings-check.tsx | fail | 7.6 s |
| score-row-other-check.tsx | fail | 1.0 s |
| scoring-audit-arcade-check.ts | fail | 7.6 s |
| scoring-targets-check.ts | fail | 5.7 s |
| security-hardening-check.ts | fail | 4.5 s |
| shop-tryon-check.tsx | fail | 9.0 s |
| sports-demos-check.ts | fail | 1.7 s |
| stage-state-reload-check.tsx | fail | 2.0 s |
| standard-logic-check.ts | fail | 4.6 s |
| standard-number-check.ts | fail | 4.4 s |
| strategy-overhaul-check.ts | fail | 7.5 s |
| strikeout-levels-check.ts | fail | 1.7 s |
| thumb-row-check.tsx | fail | 1.0 s |
| wavefront-wide-check.ts | fail | 34.4 s |
| word-levels-proof-check.ts | fail | 11.8 s |
| word-star-check.ts | fail | 9.2 s |

### play1 (complete, 2 entries, 12.4 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@1/5 | fail | 490.6 s |
| arcade-device-bottom-check.ts@1/8 | fail | 252.6 s |

### play2 (complete, 2 entries, 13.0 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@2/5 | fail | 511.4 s |
| arcade-device-bottom-check.ts@2/8 | fail | 271.4 s |

### play3 (3 of 4 run, 3 entries, 12.2 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@3/5 | fail | 464.9 s |
| beat-hold-browser-check.tsx | fail | 40.7 s |
| first-paint-check.ts | pass | 227.8 s |

### play4 (complete, 2 entries, 14.5 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@4/5 | fail | 501.8 s |
| safe-area-screens-check.tsx | fail | 369.0 s |

### play5 (1 of 3 run, 1 entries, 1.9 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-lowend-check.ts | fail | 116.4 s |

### play6 (1 of 5 run, 1 entries, 1.6 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-no-cut-check.ts@1/2 | pass | 98.8 s |

### play7 (3 of 4 run, 3 entries, 11.0 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@2/8 | fail | 343.1 s |
| arcade-device-bottom-check.ts@6/8 | fail | 118.0 s |
| arcade-room-practice-check.ts@2/3 | fail | 201.1 s |

### play8 (3 of 4 run, 3 entries, 10.1 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@3/8 | fail | 307.7 s |
| arcade-device-bottom-check.ts@7/8 | fail | 118.5 s |
| arcade-room-practice-check.ts@3/3 | fail | 181.9 s |

### play9 (2 of 4 run, 2 entries, 7.2 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@4/8 | fail | 317.4 s |
| arcade-device-bottom-check.ts@8/8 | fail | 116.8 s |

### play10 (3 of 4 run, 3 entries, 11.0 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@5/8 | pass | 294.4 s |
| arcade-device-bottom-check.ts@3/8 | fail | 239.3 s |
| countdown-preview-check.ts@1/2 | fail | 125.4 s |

### play11 (2 of 4 run, 2 entries, 9.6 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@6/8 | fail | 294.9 s |
| arcade-fill-check.ts@1/3 | fail | 280.9 s |

### play12 (2 of 4 run, 2 entries, 10.0 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@7/8 | fail | 317.7 s |
| arcade-fill-check.ts@2/3 | fail | 281.4 s |

### play13 (3 of 5 run, 3 entries, 12.5 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@8/8 | fail | 283.4 s |
| arcade-fill-check.ts@3/3 | fail | 249.6 s |
| celebrations-check.tsx | fail | 214.2 s |

### play14 (3 of 5 run, 3 entries, 9.2 min)

| Check | Result | Time |
| --- | --- | --- |
| room-extras-check.ts | fail | 184.4 s |
| desktop-geometry-check.tsx | fail | 237.2 s |
| countdown-preview-check.ts@2/2 | pass | 132.2 s |

### play15 (5 of 7 run, 5 entries, 14.0 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-room-practice-check.ts@1/3 | fail | 175.2 s |
| fission-repeat-check.ts | fail | 43.6 s |
| app-shell-check.ts | fail | 113.8 s |
| practice-flow-check.ts@1/5 | pass | 206.6 s |
| practice-flow-check.ts@4/5 | timeout | 300.1 s |

### play17 (4 of 8 run, 4 entries, 9.3 min)

| Check | Result | Time |
| --- | --- | --- |
| goal-line-check.ts@1/3 | fail | 116.1 s |
| goal-line-check.ts@2/3 | fail | 121.7 s |
| goal-line-check.ts@3/3 | fail | 117.8 s |
| practice-flow-check.ts@3/5 | pass | 204.4 s |

### play18 (1 of 6 run, 1 entries, 2.3 min)

| Check | Result | Time |
| --- | --- | --- |
| demo-intro-check.ts@1/6 | pass | 137.0 s |

### play19 (1 of 4 run, 1 entries, 3.9 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-device-bottom-check.ts@4/8 | fail | 231.9 s |

### play20 (5 of 6 run, 5 entries, 23.4 min)

| Check | Result | Time |
| --- | --- | --- |
| offline-check.ts | pass | 741.1 s |
| arcade-device-bottom-check.ts@5/8 | pass | 225.3 s |
| number-demos-check.ts@2/2 | fail | 90.7 s |
| practice-flow-check.ts@2/5 | pass | 198.9 s |
| practice-flow-check.ts@5/5 | pass | 147.0 s |

### play21 (7 of 30 run, 7 entries, 9.1 min)

| Check | Result | Time |
| --- | --- | --- |
| moments-intro-check.ts | fail | 166.6 s |
| cards-offline-stamps-check.ts | fail | 2.5 s |
| landscape-check.ts | fail | 1.0 s |
| offline-start-check.ts | pass | 3.9 s |
| reveal-beat-check.ts | fail | 53.2 s |
| staged-demos-check.ts | pass | 3.1 s |
| three-switch-check.ts | fail | 315.2 s |

### play22 (3 of 5 run, 3 entries, 16.0 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-layout-check.ts@1/3 | fail | 557.7 s |
| desktop-fairness-check.ts | fail | 162.4 s |
| arena-world-check.ts@1/4 | fail | 241.7 s |

### play23 (3 of 5 run, 3 entries, 11.8 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-layout-check.ts@2/3 | fail | 245.7 s |
| desktop-layout-check.ts@3/3 | fail | 241.1 s |
| arena-world-check.ts@2/4 | fail | 223.9 s |

### play24 (2 of 5 run, 2 entries, 14.5 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-desktop-check.ts@1/2 | fail | 656.3 s |
| arena-world-check.ts@3/4 | fail | 216.5 s |

### play25 (2 of 4 run, 2 entries, 15.0 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-desktop-check.ts@2/2 | pass | 657.7 s |
| arena-world-check.ts@4/4 | fail | 243.2 s |

### play26 (5 of 9 run, 5 entries, 22.4 min)

| Check | Result | Time |
| --- | --- | --- |
| pattern-overhaul-iceslide-levels-check.ts | timeout | 300.1 s |
| pattern-redesign-gravity-browser-check.ts | timeout | 300.1 s |
| three-tilt-browser-check.ts | fail | 316.8 s |
| account-flow-check.ts | fail | 192.0 s |
| chat-report-check.ts | fail | 232.6 s |

### play27 (0 of 4 run)

### play28 (2 of 6 run, 2 entries, 6.7 min)

| Check | Result | Time |
| --- | --- | --- |
| small-text-check.ts | fail | 158.5 s |
| puzzle-frame-check.ts | fail | 244.5 s |

### play29 (complete, 1 entries, 13.9 min)

| Check | Result | Time |
| --- | --- | --- |
| answer-board-size-check.ts | fail | 836.7 s |

### play-page-1 (1 of 6 run, 1 entries, 3.3 min)

| Check | Result | Time |
| --- | --- | --- |
| hud-contrast-check.ts | fail | 196.9 s |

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
