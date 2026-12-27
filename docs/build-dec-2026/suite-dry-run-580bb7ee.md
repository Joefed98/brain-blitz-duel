# Full suite dry run, second pass on the newer head

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22` at `580bb7ee`. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 53 of 53 parts complete. So far 1334 check entries: 1161 pass, 168 fail, 5 timeout.**

## This pass

Head `580bb7ee`. It changed 1152 files outside `docs/` since `cc1efa80`, and by the import closure and file mentions 1290 of the 1294 entries read a changed file, so this is effectively a full second run. No dependency changes.

Order: first the entries that failed on `cc1efa80` and the checks that are new on this head, then every other entry, part by part. The theme and no-wrap checks are split differently here (96 and 126 parts), so their part numbers do not match the first page. If the head moves again, this pass stays on `580bb7ee`.

The first page, for `cc1efa80`, is [suite-dry-run.md](suite-dry-run.md).

The head has since moved again, to `c079d999`. This pass stays on `580bb7ee`, so a failure here may already be fixed there.

## This pass is finished

All 1334 entries ran on `580bb7ee`: 1161 pass, 168 fail and 5 time out, in 133 check files. 163 of the 173 failed the same way on `cc1efa80`, 6 fail differently and 4 did not fail or did not run there. 38 of the 173 are in `docs/batch-health-dec24.md` (31 as still failing, 7 as fixed). The container restarted once during `play14`, which was run again.

Worth looking at first, as read from the output (none confirmed on a phone):

- Fission's play controls no longer sit 16px above the bottom (`arcade-device-bottom-check` 3 of 8).
- Roofbound shows a 3 row black strip at the bottom at 390x844 (`arcade-fill-check` 3 of 3).
- A touch tap on Report at 390x844 stores no row (`chat-report-check`).
- The Vertigo run never starts on the desktop layout here (`arcade-play-desktop-check` 1 of 2); it may be this container having no GPU.
- The new folder `public/tiles-416` is not listed for offline use (`offline-art-check`).
- The list at the top of the first page was read on `cc1efa80`; most of those checks still fail the same way here.

The failures and new checks are being re-run on `c079d999` in [suite-dry-run-c079d999.md](suite-dry-run-c079d999.md).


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
| play6 | bottom-clearance-check.ts@1/8 | fail | 318 s | FAIL wordsmith (Nucleus): 1 problem(s) | Nucleus: a 90 s wait never finished. It did not fail on cc1efa80, so most likely this container being slow, though the screen may not be appearing. Not settled. | no | not seen |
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
| play-theme-1 | theme-check.tsx@33/96 | fail | 228 s | FAIL lobby, dealing the rounds (guest) (tablet 820x1180): 1 problem(s), first: contrast 4.41:1 under 4.5 for "Guest" <span.rs-sub.jz-text-caption.leading-tight> (rgba(143, 155, 191, 1.000)) | On the light theme the tablet "Guest" label in the guest's lobby while rounds are dealt measures 4.41:1, under 4.5. Reads as the same tablet "Guest" contrast fault seen on cc1efa80; a real, small fault. | no | not seen |
| play-theme-4 | theme-check.tsx@36/96 | fail | 218 s | FAIL light: lobby, dealing the rounds (host) (414x896 home-screen app): 19 problem(s), first: contrast 1.01:1 under 4.5 for "Lobby" <h1.rl-title> (rgba(11, 16, 32, 1.000)) | Light theme, host's lobby while the rounds are dealt (414x896): 19 texts, the dark 'Lobby' title first, measure 1.01:1, as if dark text sat on a dark screen. It failed the same way in the first attempt at an earlier head, so it repeats. Likely a real light-theme fault or a dark overlay during dealing; look at it on screen. | no | same first line |
| play-theme-5 | theme-check.tsx@29/96 | fail | 228 s | FAIL lobby, dealing the rounds (host) (tablet 820x1180): 1 problem(s), first: contrast 4.23:1 under 4.5 for "Guest" <span.rs-sub.jz-text-caption.leading-tight> (rgba(143, 155, 191, 1.000)) | Host's lobby while rounds are dealt (tablet 820x1180): the 'Guest' line measures 4.17:1 against 4.5. Same screen family as the light-theme dealing failures, possibly the dealing overlay dimming the text; look at it on screen. | no | same first line |
| play-theme-5 | theme-check.tsx@37/96 | fail | 215 s | FAIL light: lobby, dealing the rounds (guest) (414x896 home-screen app): 19 problem(s), first: contrast 1.01:1 under 4.5 for "Lobby" <h1.rl-title> (rgba(11, 16, 32, 1.000)) | Light theme, guest's lobby while rounds are dealt (414x896): 19 texts measure 1.01:1, the dark 'Lobby' title first. The host's version fails the same way, so this repeats: likely a real light-theme fault or a dark overlay during dealing. Look at it on screen. | no | same first line |
| play-nowrap-1 | no-wrap-check.tsx@82/126 | fail | 172 s | FAIL challenge a friend light: room reveal, every answer in (375x667): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no | same first line |
| play-nowrap-2 | no-wrap-check.tsx@74/126 | fail | 183 s | FAIL results 4.4: final round reveal, 10 players (375x667): 1 problem(s), first: no single-line text found to judge | Final round reveal with 10 players: the check found no single-line text at all to judge, as if the screen had not drawn. It fails at several sizes, so it repeats; cause not traced. | no | same first line |
| play-nowrap-2 | no-wrap-check.tsx@101/126 | fail | 173 s | FAIL challenge a friend light: room reveal, every answer in (390x844): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no | same first line |
| play-nowrap-6 | no-wrap-check.tsx@42/126 | fail | 192 s | FAIL results 4.4: final round reveal, 10 players (390x844): 1 problem(s), first: no single-line text found to judge | Final round reveal with 10 players: the check found no single-line text at all to judge, as if the screen had not drawn. It fails at several sizes, so it repeats; cause not traced. | no | same first line |
| play-nowrap-7 | no-wrap-check.tsx@43/126 | fail | 196 s | FAIL results 4.4: final round reveal, 10 players (tablet 820x1180): 1 problem(s), first: no single-line text found to judge | Final round reveal with 10 players: the check found no single-line text at all to judge, as if the screen had not drawn. It fails at several sizes, so it repeats; cause not traced. | no | same first line |
| play-nowrap-7 | no-wrap-check.tsx@97/126 | fail | 206 s | FAIL challenge a friend: room reveal, every answer in (390x844): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no | same first line |
| play-nowrap-7 | no-wrap-check.tsx@106/126 | fail | 205 s | FAIL challenge a friend: room reveal, every answer in (414x896 home-screen app): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no | same first line |
| play-nowrap-8 | no-wrap-check.tsx@107/126 | fail | 206 s | FAIL challenge a friend light: room reveal, every answer in (414x896 home-screen app): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no | same first line |
| play-nowrap-9 | no-wrap-check.tsx@81/126 | fail | 183 s | FAIL challenge a friend: room reveal, every answer in (375x667): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no | same first line |
| play-nowrap-9 | no-wrap-check.tsx@99/126 | fail | 203 s | FAIL results 4.4: final round reveal, 10 players (414x896 home-screen app): 1 problem(s), first: no single-line text found to judge | Final round reveal with 10 players: the check found no single-line text at all to judge, as if the screen had not drawn. It fails at several sizes, so it repeats; cause not traced. | no | same first line |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| answer-board-size-check.ts | play29 | fail | 837 s |
| offline-check.ts | play20 | pass | 741 s |
| arcade-play-desktop-check.ts@2/2 | play25 | pass | 658 s |
| arcade-play-desktop-check.ts@1/2 | play24 | fail | 656 s |
| desktop-layout-check.ts@1/3 | play22 | fail | 558 s |
| arcade-play-check.ts@5/5 | play5 | pass | 515 s |
| arcade-play-check.ts@2/5 | play2 | fail | 511 s |
| arcade-play-check.ts@4/5 | play4 | fail | 502 s |
| arcade-play-check.ts@1/5 | play1 | fail | 491 s |
| standard-live-check.ts | play9 | pass | 465 s |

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

### e (complete, 116 entries, 32.2 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-self-replay-check.ts@4/4 | pass | 255.4 s |
| sports-gameplay-check.ts@3/3 | pass | 5.2 s |
| sports-controls-check.ts@1/4 | pass | 77.5 s |
| sports-controls-check.ts@2/4 | pass | 24.8 s |
| sports-controls-check.ts@3/4 | pass | 22.6 s |
| sports-controls-check.ts@4/4 | pass | 3.8 s |
| voice-cues-check.ts | pass | 237.8 s |
| deal-identity-check.ts@4/4 | fail | 68.3 s |
| daily-check.ts | pass | 39.1 s |
| server-functions-check.ts | pass | 11.3 s |
| guest-cleanup-index-check.ts | pass | 11.7 s |
| network-key-check.ts | pass | 3.2 s |
| ops-watch-check.ts | pass | 3.4 s |
| forget-user-check.ts | pass | 7.6 s |
| arcade-early-check.ts | pass | 3.7 s |
| room-veto-check.ts | pass | 9.0 s |
| pattern-demos-check.ts | pass | 6.3 s |
| round-engine-parity-check.ts | fail | 32.3 s |
| migrations-check.ts | pass | 9.5 s |
| accounts-check.ts | pass | 8.1 s |
| moderation-check.ts | pass | 8.7 s |
| security-rooms-check.ts | pass | 8.8 s |
| live-reactions-check.tsx | pass | 5.1 s |
| security-trials-check.ts | pass | 3.6 s |
| server-input-check.ts | pass | 7.1 s |
| room-start-check.ts | pass | 5.4 s |
| round-release-check.ts | pass | 6.9 s |
| final-hold-check.ts | pass | 5.0 s |
| tv-check.tsx | pass | 6.1 s |
| public-ids-check.ts | pass | 6.6 s |
| live-channel-check.ts | pass | 11.5 s |
| economy-check.ts | pass | 7.2 s |
| skins-db-check.ts | pass | 6.9 s |
| customise-looks-db-check.ts | pass | 6.8 s |
| push-notifications-check.ts | pass | 5.3 s |
| push-testers-check.tsx | pass | 3.9 s |
| badges-check.ts | pass | 11.4 s |
| ratings-check.ts | pass | 13.0 s |
| rated-week-change-check.ts | pass | 3.5 s |
| rated-win-count-check.ts | pass | 3.5 s |
| practice-progress-check.ts | pass | 7.3 s |
| progress-cache-check.ts | pass | 0.2 s |
| cosmetics-withdrawn-check.ts | pass | 5.0 s |
| plus-check.ts | fail | 6.3 s |
| cosmetics-art-check.ts | pass | 0.4 s |
| identity-art-check.ts | pass | 4.2 s |
| pass-check.ts | pass | 13.2 s |
| moderation-ui-check.tsx | pass | 1.3 s |
| account-screens-check.ts | pass | 5.2 s |
| rated-server-check.ts | pass | 12.8 s |
| rated-matchmaking-check.ts | pass | 0.2 s |
| reliability-rated-check.ts | pass | 10.7 s |
| reliability-async-check.ts | pass | 11.1 s |
| reliability-rooms-check.ts | pass | 10.2 s |
| reliability-economy-check.ts | pass | 8.9 s |
| rated-multi-server-check.ts | pass | 7.4 s |
| friends-check.ts | pass | 8.8 s |
| friends-ui-check.tsx | pass | 3.2 s |
| leaderboards-check.ts | pass | 29.4 s |
| leaderboards-ui-check.tsx | pass | 2.4 s |
| leaderboards-around-check.ts | pass | 5.2 s |
| leaderboards-around-ui-check.tsx | pass | 5.2 s |
| leaderboards-daily-around-check.ts | pass | 10.3 s |
| leaderboards-daily-around-ui-check.tsx | pass | 4.7 s |
| hills-check.ts | pass | 5.1 s |
| hills-ui-check.tsx | fail | 1.5 s |
| brain-profile-check.tsx | pass | 8.9 s |
| rival-line-check.tsx | pass | 4.4 s |
| practice-challenges-check.ts | fail | 5.9 s |
| tournaments-check.ts | pass | 22.1 s |
| tournaments-screens-check.tsx | pass | 1.0 s |
| tournament-events-server-check.ts | pass | 17.3 s |
| tournament-events-check.ts | pass | 4.1 s |
| tournament-plates-check.tsx | pass | 4.5 s |
| identity-everywhere-check.tsx | fail | 4.8 s |
| ink-x200-check.ts | pass | 55.0 s |
| depth4-check.ts | pass | 33.5 s |
| room-figures-check.ts | pass | 27.2 s |
| puzzle-batch-nov-check.ts | pass | 26.7 s |
| moon-blockzone-check.ts | pass | 28.5 s |
| orbit-expand-check.ts | pass | 28.8 s |
| depth-swapword-check.ts | pass | 23.7 s |
| tilt-expand-check.ts | pass | 19.3 s |
| haptics-check.tsx | pass | 19.5 s |
| arcade-room-schedule-check.ts@3/3 | fail | 0.3 s |
| category-pool-check.ts | pass | 1.1 s |
| dig-check.ts | pass | 3.3 s |
| hotfloor-flip-check.ts | pass | 0.5 s |
| iceslide-portals-check.ts | pass | 4.6 s |
| ink-line-check.ts | pass | 0.0 s |
| ink-rev3-fix-check.ts | pass | 6.9 s |
| number-batch-check.ts | pass | 13.1 s |
| orbit-outside-belt-check.ts | pass | 26.0 s |
| pattern-logic-oct14-check.ts | fail | 2.0 s |
| presentation-geometry-check.tsx | fail | 0.5 s |
| replay-flow-check.tsx | pass | 3.0 s |
| reveal-score-check.tsx | pass | 29.3 s |
| speed-oct14-check.ts | pass | 9.3 s |
| tendrop-check.ts | pass | 1.8 s |
| trail-check.ts | pass | 9.3 s |
| word-polish-check.ts | pass | 0.2 s |
| wordfall-check.ts | pass | 5.4 s |
| puzzle-bank-check.ts@4/4 | pass | 58.9 s |
| orbit-fuel-check.ts@2/3 | pass | 7.3 s |
| freekick-check.ts@2/4 | pass | 4.2 s |
| cards-check.ts@2/8 | pass | 1.6 s |
| action-demos-check.ts | pass | 6.9 s |
| partial-credit-check.ts | pass | 26.9 s |
| voice-lines-check.ts | pass | 15.7 s |
| attention-levels-check.ts | fail | 63.3 s |
| bubble-levels-check.ts | fail | 12.5 s |
| standard-pattern-check.ts | fail | 10.4 s |
| pattern-overhaul-gravity-check.ts | pass | 9.4 s |
| pattern-overhaul-iceslide-check.ts | fail | 8.0 s |
| number-levels-ladder-check.ts@3/3 | pass | 78.5 s |
| daily-tournaments-play-check.ts@3/4 | pass | 18.0 s |

### f (complete, 46 entries, 28.1 min)

| Check | Result | Time |
| --- | --- | --- |
| attention-redesign-ladder-check.ts@1/3 | fail | 235.2 s |
| attention-redesign-ladder-check.ts@2/3 | pass | 5.0 s |
| attention-redesign-ladder-check.ts@3/3 | pass | 10.5 s |
| logic-levels-check.ts@3/4 | pass | 40.6 s |
| logic-dec22-check.ts@3/4 | pass | 40.8 s |
| pool-check.ts | pass | 13.0 s |
| arcade-standard-check.ts@1/2 | pass | 142.6 s |
| cross-x200-check.ts | pass | 35.7 s |
| fillomino-check.ts | pass | 38.6 s |
| bintoss-standard-check.ts | pass | 40.5 s |
| tilt-rev11-check.ts | pass | 32.4 s |
| flip-x200-check.ts | pass | 33.9 s |
| arcade-phone-notes-check.ts | pass | 30.7 s |
| challenge-check.ts | pass | 35.4 s |
| arcade-batch4-check.ts | pass | 18.2 s |
| arcade-fx-check.ts@1/3 | pass | 161.3 s |
| arcade-tuning-a-check.ts | fail | 7.1 s |
| arcade-tuning-c-check.ts | fail | 34.7 s |
| chain-time-check.ts | pass | 1.7 s |
| codeword-check.ts | fail | 27.3 s |
| matchup-check.ts | pass | 6.5 s |
| new-types-check.ts | pass | 6.9 s |
| nonogram-pair-flood-check.ts | pass | 5.8 s |
| orbit-legacy-replay-check.ts | pass | 34.3 s |
| pinball-check.ts | pass | 9.1 s |
| rings5-check.ts | pass | 0.9 s |
| room-rounds-check.ts | pass | 1.1 s |
| slice-kitchen-check.ts | pass | 2.4 s |
| snake-renderer-check.ts | pass | 1.0 s |
| snip-check.ts | pass | 91.1 s |
| sound-controls-check.tsx | pass | 0.8 s |
| tie-break-check.ts | pass | 3.4 s |
| cards-check.ts@6/8 | pass | 1.5 s |
| pool-overhaul-check.ts | pass | 85.4 s |
| pattern-overhaul-push-levels-check.ts | fail | 189.4 s |
| flip-overhaul-check.ts | pass | 70.9 s |
| sound-on-demand-check.ts | fail | 55.6 s |
| number-levels-balance-target-check.ts | pass | 39.5 s |
| skyline-overhaul-check.ts | fail | 20.1 s |
| wordhunt-levels-check.ts | fail | 2.1 s |
| net-request-check.ts | pass | 13.9 s |
| analytics-events-check.ts | pass | 9.9 s |
| ranking-identity-check.ts | pass | 12.6 s |
| bubble-standard-check.ts | pass | 9.4 s |
| wordsearch-levels-check.ts | pass | 10.0 s |
| daily-tournaments-play-check.ts@4/4 | pass | 17.0 s |

### g (complete, 575 entries, 120.7 min)

| Check | Result | Time |
| --- | --- | --- |
| logic-levels-check.ts@4/4 | pass | 18.5 s |
| logic-dec22-check.ts@4/4 | pass | 86.5 s |
| arcade-fx-check.ts@3/3 | pass | 149.4 s |
| arcade-check.ts | pass | 1.6 s |
| arcade-drag-check.ts | pass | 4.2 s |
| arcade-four-check.ts | pass | 7.7 s |
| arcade-oct4-check.ts | pass | 1.1 s |
| arcade-score-bands-check.ts | pass | 2.0 s |
| attention-rework-check.ts | fail | 1.7 s |
| balltrack-check.ts | pass | 1.8 s |
| bintoss-small-bucket-check.ts | pass | 13.0 s |
| gravity-maze-check.ts | pass | 10.4 s |
| ink-live-check.ts | pass | 13.1 s |
| ink-rainbow-check.ts | pass | 11.8 s |
| orbit-rev3-replay-check.ts | pass | 60.5 s |
| removed-games-check.tsx | pass | 1.8 s |
| snip-bank6-check.ts | pass | 33.1 s |
| stopwatch-chain-check.ts | pass | 0.2 s |
| swing-rev8-check.ts | pass | 14.5 s |
| timing-check.ts | pass | 1.1 s |
| orbit-fuel-check.ts@3/3 | pass | 3.3 s |
| cards-check.ts@7/8 | pass | 1.7 s |
| action-controls-check.ts | pass | 17.2 s |
| action-gameplay-legacy-check.ts | pass | 7.5 s |
| action-hero-check.ts | pass | 31.0 s |
| action-redesign-check.ts | pass | 71.8 s |
| alleyroll-check.ts | pass | 0.5 s |
| apex-overhaul-check.ts | pass | 5.4 s |
| app-moments-check.tsx | pass | 0.9 s |
| arcade-chart-check.ts | pass | 0.0 s |
| arcade-help-bands-check.ts | pass | 1.4 s |
| arcade-review-fixes-check.ts | fail | 4.6 s |
| arcade-tuning-g1-check.ts | fail | 2.1 s |
| arcade-tuning-g2-check.ts | fail | 3.5 s |
| art-check.tsx | pass | 1.4 s |
| ascend-agreed-check.ts | pass | 2.8 s |
| attention-box-lines-check.ts | pass | 2.0 s |
| attention-demos-check.ts | pass | 1.6 s |
| attention-overhaul-check.ts | fail | 2.3 s |
| attention-play-check.ts | pass | 45.9 s |
| attention-redesign-check.ts | pass | 13.9 s |
| badges-screens-check.tsx | pass | 2.6 s |
| balltrack-agreed-check.ts | pass | 1.6 s |
| balltrack-logic-check.ts | pass | 4.5 s |
| bastion-big-check.ts | pass | 6.8 s |
| bastion-ladder-check.ts | pass | 25.8 s |
| bastion-overhaul-check.ts | pass | 5.7 s |
| bastion-valley-check.ts | pass | 3.2 s |
| beat-ladder-check.ts | pass | 4.8 s |
| beat-standard-check.ts | pass | 1.7 s |
| beat16-check.ts | pass | 14.9 s |
| beta-recording-check.ts | pass | 6.5 s |
| blockfall-check.ts | pass | 2.0 s |
| blockfall-ladder-check.ts | pass | 10.8 s |
| blockzone-soft-check.ts | pass | 0.0 s |
| blockzone6-check.ts | pass | 12.0 s |
| blueprint-check.ts | pass | 2.9 s |
| blueprint-checked-check.ts | pass | 2.0 s |
| brag-check.ts | pass | 0.1 s |
| brand-assets-check.ts | pass | 0.0 s |
| brand-sounds-check.tsx | pass | 3.0 s |
| breaker-ladder-check.ts | pass | 4.7 s |
| breaker-overcharge-check.ts | pass | 2.3 s |
| breaker-standard-check.ts | pass | 2.8 s |
| breaker16-check.ts | pass | 23.6 s |
| bridges-check.ts | pass | 2.7 s |
| build-marker-check.ts | pass | 0.0 s |
| bullseye-standard-check.ts | pass | 5.0 s |
| burst-ladder-check.ts | pass | 10.5 s |
| burst-small-check.ts | fail | 6.9 s |
| burst18-check.ts | pass | 3.7 s |
| captain-joulz-check.ts | pass | 0.5 s |
| captain-rig-check.ts | pass | 0.1 s |
| card-table-foot-check.ts | pass | 0.3 s |
| cards-board-check.ts | fail | 3.5 s |
| cards-board-overhaul-check.ts | fail | 0.8 s |
| cards-board-stamps-check.ts | pass | 3.2 s |
| cards-demos-check.ts | pass | 1.6 s |
| cards-drag-check.ts | pass | 0.1 s |
| cards-nov7-check.ts | fail | 3.8 s |
| cards-solitaire-check.ts | pass | 4.0 s |
| career-check.ts | pass | 4.0 s |
| career-ui-check.tsx | pass | 1.5 s |
| chain-agreed-check.ts | pass | 3.0 s |
| chargebank-check.ts | pass | 0.7 s |
| chargebank2-check.ts | pass | 5.9 s |
| chroma-lanes-check.ts | pass | 5.3 s |
| ci-shards-check.ts | pass | 2.6 s |
| circuit-check.ts | pass | 10.7 s |
| circuit2-check.ts | pass | 12.1 s |
| classic-clock-check.ts | pass | 2.0 s |
| clayshoot-agreed-check.ts | pass | 26.8 s |
| clayshoot-body-check.ts | pass | 17.9 s |
| clock-display-check.ts | pass | 3.3 s |
| clock-round-check.ts | pass | 1.4 s |
| codebreaker-agreed-check.ts | pass | 4.6 s |
| codebreaker-check.ts | pass | 32.3 s |
| codeword-levels-proof-check.ts | pass | 15.7 s |
| comebacks-legacy-check.ts | pass | 0.4 s |
| comebacks2-legacy-check.ts | pass | 3.6 s |
| commentary-caption-check.tsx | pass | 0.7 s |
| commentary-check.tsx | pass | 0.2 s |
| common-ground-check.ts | pass | 0.5 s |
| compete-strip-check.tsx | pass | 0.1 s |
| coral-roots-check.ts | pass | 1.9 s |
| cosmetic-redraws-check.ts | pass | 0.4 s |
| cosmetics-screens-check.tsx | pass | 3.1 s |
| crazy-golf-demos-check.ts | pass | 1.5 s |
| crazy-golf-v3-check.ts | pass | 4.5 s |
| crazy-golf-v5-check.ts | pass | 6.8 s |
| cross-ladder-check.ts | fail | 32.3 s |
| cross17-check.ts | pass | 18.0 s |
| cross18-check.ts | pass | 4.7 s |
| cups-check.ts | pass | 1.8 s |
| cups-server-check.ts | pass | 2.4 s |
| curling-check.ts | pass | 1.9 s |
| curling-levels-check.ts | pass | 2.1 s |
| curling-v5-check.ts | pass | 6.9 s |
| customise-looks-check.tsx | pass | 2.0 s |
| d3-attention-ladder-check.ts | timeout | 300.0 s |
| d3-speed-ladder-check.ts | pass | 41.5 s |
| d5-remodels-legacy-check.ts | pass | 2.0 s |
| d6-cards-levels-check.ts | fail | 16.2 s |
| d6-legacy-check.ts | pass | 31.8 s |
| d6-normal-stamps-check.ts | pass | 17.0 s |
| d6-sports-levels-check.ts | pass | 115.9 s |
| d6-strategy-levels-check.ts | fail | 79.6 s |
| daily-colour-check.ts | pass | 3.6 s |
| depth-ascend-check.ts | pass | 1.6 s |
| depth-bangon-check.ts | pass | 4.2 s |
| depth-bonk-check.ts | pass | 3.8 s |
| depth-chain-check.ts | pass | 1.6 s |
| depth-codeword-check.ts | pass | 1.5 s |
| depth-d6-check.ts | pass | 4.7 s |
| depth-doubletake-check.ts | pass | 1.5 s |
| depth-eagleeye-check.ts | pass | 1.6 s |
| depth-flash-check.ts | pass | 1.7 s |
| depth-labyrinth-check.ts | pass | 4.4 s |
| depth-letterwheel-check.ts | pass | 3.1 s |
| depth-matchmaker-check.ts | pass | 1.7 s |
| depth-mixedsignals-check.ts | pass | 2.2 s |
| depth-pull-check.ts | pass | 4.9 s |
| depth-strikeout-check.ts | pass | 1.9 s |
| depth-tally-check.ts | pass | 1.7 s |
| depth-tilegrid-check.ts | pass | 1.8 s |
| depth-wordhunt-check.ts | fail | 3.6 s |
| depth-wordslide-check.ts | pass | 2.7 s |
| depth-wordsmith-check.ts | pass | 2.3 s |
| design-lint-check.ts | pass | 6.5 s |
| desktop-buttons-check.tsx | fail | 2.0 s |
| divide-check.ts | pass | 6.0 s |
| divide2-check.ts | pass | 9.4 s |
| downhill-check.ts | pass | 114.2 s |
| downhill-looks-check.ts | pass | 10.2 s |
| e4-expansion-check.ts | pass | 2.5 s |
| e6-check.ts | pass | 6.6 s |
| economy-neutral-check.ts | fail | 0.4 s |
| event-feed-check.tsx | pass | 4.0 s |
| expansion-e2-check.ts | fail | 2.3 s |
| expansion-e3-check.ts | pass | 1.8 s |
| expansion-e5-check.ts | pass | 3.0 s |
| expansion-e9-check.ts | pass | 2.9 s |
| feel-callout-levels-check.tsx | pass | 1.7 s |
| feel-check.ts | pass | 0.4 s |
| feel-combo-check.tsx | pass | 1.0 s |
| feel-edge-check.tsx | pass | 4.9 s |
| feel-final-check.tsx | pass | 2.3 s |
| feel-haptics-check.tsx | pass | 7.7 s |
| feel-pitch-check.ts | pass | 0.3 s |
| feel-surge-check.tsx | pass | 30.0 s |
| final-round-check.tsx | pass | 0.7 s |
| finished-pings-check.ts | pass | 0.2 s |
| first-impressions-check.tsx | pass | 0.3 s |
| fission-carry-check.ts | pass | 4.3 s |
| fivehands-draft-check.ts | pass | 13.0 s |
| flight10-check.ts | pass | 1.1 s |
| flip-cave-check.ts | pass | 1.8 s |
| flip-ladder-check.ts | pass | 21.6 s |
| flood-cycle-check.ts | pass | 8.3 s |
| flood-wide-check.ts | pass | 60.5 s |
| follow-check.tsx | pass | 153.0 s |
| forage-clock-check.tsx | pass | 12.9 s |
| forage-play-check.ts | pass | 14.3 s |
| forage-verdict-check.ts | pass | 1.7 s |
| foul-line-check.ts | pass | 0.0 s |
| frame-timer-check.tsx | pass | 0.2 s |
| freecell-costs-check.ts | pass | 2.4 s |
| freekick-looks-check.ts | pass | 8.0 s |
| freekick-v8-check.ts | pass | 52.3 s |
| full-suite-local-check.ts | pass | 3.5 s |
| fx-check.tsx | pass | 0.2 s |
| game-catalogue-check.ts | pass | 1.5 s |
| game-code-split-check.ts | pass | 2.4 s |
| game-controls-check.ts | pass | 0.8 s |
| game-guide-check.ts | pass | 0.2 s |
| game-identity-check.ts | pass | 0.3 s |
| game-motifs-check.tsx | pass | 0.3 s |
| game-page-poster-check.tsx | pass | 3.6 s |
| games-moods-check.tsx | pass | 2.5 s |
| gemstone-overcharge-check.ts | pass | 5.9 s |
| gemstone-queue-check.ts | pass | 1.8 s |
| gemstone-rev10-check.ts | pass | 3.4 s |
| gemstone-rev12-check.ts | pass | 6.4 s |
| gemstone-standard-check.ts | pass | 5.3 s |
| ghosts-check.ts | pass | 2.2 s |
| goldrush-check.ts | pass | 9.9 s |
| goldrush-swipe-check.ts | pass | 17.7 s |
| goldrush2-check.ts | pass | 11.0 s |
| goldrush3-check.ts | pass | 18.5 s |
| header-line-check.tsx | pass | 0.1 s |
| header-overcharge-check.tsx | pass | 0.3 s |
| highrise-overcharge-check.ts | pass | 2.0 s |
| home-art-check.ts | pass | 0.3 s |
| home-hero-check.tsx | pass | 1.4 s |
| home-music-check.ts | pass | 4.8 s |
| home-run-top-bins-demos-check.ts | pass | 1.5 s |
| home-today-check.ts | pass | 2.8 s |
| homerun-check.ts | pass | 2.0 s |
| homerun-innings-check.ts | pass | 5.0 s |
| homerun-v7-check.ts | pass | 7.3 s |
| homerun-v8-check.ts | pass | 6.7 s |
| homerun-v9-check.ts | pass | 6.0 s |
| hover-ladder-check.ts | fail | 23.2 s |
| hoverRace-check.ts | pass | 29.9 s |
| hud-bands-check.ts | pass | 56.5 s |
| hud-channel-check.ts | fail | 1.8 s |
| icons-check.tsx | pass | 0.3 s |
| identity-screens-check.tsx | fail | 7.2 s |
| ink-flex-check.ts | pass | 5.6 s |
| instant-replay-check.tsx | pass | 0.3 s |
| interlock-play-check.ts | pass | 7.7 s |
| iron-wall-3d-check.ts | pass | 0.6 s |
| iron-wall-view-check.ts | pass | 0.1 s |
| joules-line-check.tsx | pass | 0.3 s |
| journeys-fixes-check.tsx | pass | 1.8 s |
| jumbled-clock-check.ts | pass | 2.0 s |
| kakuro-check.ts | pass | 3.9 s |
| killer-sudoku-check.ts | pass | 11.7 s |
| killer-sudoku-stage-check.tsx | fail | 2.1 s |
| landing-200-check.ts | pass | 25.3 s |
| landing-check.ts | pass | 0.5 s |
| letterwheel-levels-check.ts | pass | 3.1 s |
| level-clocks-check.ts | pass | 19.6 s |
| lightbender-glass-check.ts | pass | 16.5 s |
| link-preview-check.ts | pass | 0.0 s |
| live-feed-check.ts | pass | 0.9 s |
| live-score-publisher-check.tsx | pass | 5.9 s |
| live-standings-check.tsx | pass | 1.8 s |
| logic-agreed-b-legacy-check.ts | pass | 10.1 s |
| logic-art-check.ts | pass | 0.8 s |
| logic-current-check.ts | pass | 5.4 s |
| logic-deadline-check.tsx | pass | 3.7 s |
| logic-demos-check.ts | pass | 1.9 s |
| logic-overhaul-1-check.tsx | fail | 2.8 s |
| logic-overhaul-2-check.ts | pass | 2.9 s |
| logic-review-fixes-check.ts | pass | 2.1 s |
| logic2-demos-check.ts | pass | 1.7 s |
| lookout-play-check.ts | pass | 3.5 s |
| loopline-agreed-check.ts | pass | 28.0 s |
| mahjong-bridges-check.ts | pass | 3.1 s |
| make-py-picked-check.ts | pass | 0.0 s |
| meteor-loops-check.ts | pass | 7.0 s |
| meteor-loops-deal-check.ts | pass | 3.6 s |
| minefield-logic-check.ts | fail | 1.5 s |
| minigolf-check.ts | pass | 1.1 s |
| minigolf-v6-check.ts | pass | 4.5 s |
| minigolf-v7-check.ts | pass | 5.5 s |
| moments-countdown-check.tsx | pass | 0.8 s |
| moments-decisions-check.ts | fail | 1.7 s |
| moments-final-check.tsx | pass | 0.2 s |
| moments-group1-check.ts | pass | 0.3 s |
| moments-group2-check.ts | pass | 0.1 s |
| moments-group3-check.ts | pass | 0.9 s |
| moments-group4-check.ts | pass | 0.1 s |
| moon-gestures-check.ts | pass | 8.9 s |
| moon-race-check.ts | pass | 28.3 s |
| mp3-gapless-check.ts | fail | 0.6 s |
| name-filter-check.ts | pass | 0.5 s |
| new-games-200-check.ts | pass | 7.1 s |
| nightshift-check.ts | pass | 6.4 s |
| nightshift-heist-check.ts | pass | 30.1 s |
| no-overcharge-check.ts | pass | 6.4 s |
| no-run-check.ts | pass | 16.9 s |
| no-side-effect-imports-check.ts | pass | 0.1 s |
| nucleus-play-check.ts | pass | 45.4 s |
| number-ballpark-bulls-check.ts | pass | 1.9 s |
| number-completion-check.ts | pass | 3.7 s |
| number-depth-check.ts | fail | 3.8 s |
| number-levels-equation-pyramid-check.ts | pass | 12.2 s |
| number-overhaul-balance-target-check.ts | pass | 2.0 s |
| number-overhaul-equation-pyramid-check.ts | pass | 2.0 s |
| number-overhaul-measure-numline-check.ts | pass | 4.3 s |
| number-pyramid-partial-check.ts | pass | 2.5 s |
| number-redesign-check.ts | pass | 4.0 s |
| number-word-review-fixes-check.ts | pass | 2.4 s |
| offline-art-check.ts | fail | 0.2 s |
| offline-delta-check.ts | pass | 0.1 s |
| offline-media-refresh-check.ts | pass | 0.7 s |
| offline-phone-grade-check.ts | pass | 5.9 s |
| orbit-chase-check.ts | pass | 5.0 s |
| orbit-craft-check.ts | pass | 2.1 s |
| orbit-crash-check.ts | pass | 14.8 s |
| orbit-ladder-check.ts | pass | 52.3 s |
| orbit-lost-check.ts | pass | 21.0 s |
| orbit-race-check.ts | pass | 6.9 s |
| outpost-check.ts | pass | 297.7 s |
| outpost-crossing-check.ts | pass | 29.8 s |
| overcharge-check.tsx | pass | 6.0 s |
| overcharge-o1-check.ts | pass | 13.0 s |
| overcharge-o2-check.ts | pass | 223.2 s |
| overcharge-o3-check.ts | fail | 43.7 s |
| overcharge-o4-check.ts | fail | 6.3 s |
| overcharge-sounds-check.tsx | pass | 0.2 s |
| pass-screens-check.tsx | pass | 2.6 s |
| pattern-attention-speed-review-fixes-check.ts | pass | 0.6 s |
| pattern-logic-pictures-check.tsx | fail | 5.2 s |
| pattern-overhaul-blockparty-check.tsx | pass | 4.4 s |
| pattern-overhaul-blockparty-levels-check.tsx | pass | 7.0 s |
| pattern-overhaul-demos-check.ts | fail | 1.7 s |
| pattern-overhaul-flow-check.ts | fail | 1.9 s |
| pattern-overhaul-laser-check.ts | pass | 4.6 s |
| pattern-overhaul-pipes-check.ts | pass | 4.7 s |
| pattern-overhaul-push-check.ts | pass | 4.8 s |
| pattern-overhaul-unblock-check.ts | fail | 3.5 s |
| pattern-redesign-blockparty-check.tsx | pass | 3.0 s |
| pattern-redesign-flow-check.ts | pass | 3.1 s |
| pattern-redesign-gravity-check.ts | pass | 3.0 s |
| pattern-redesign-iceslide-check.ts | pass | 3.0 s |
| pattern-redesign-laser-check.ts | pass | 0.1 s |
| pattern-redesign-push-check.ts | pass | 3.3 s |
| pattern-redesign-unblock-check.ts | fail | 108.5 s |
| phone-notes-check.ts | pass | 4.2 s |
| pinball-90-check.ts | pass | 4.2 s |
| pinball-joulz-check.ts | pass | 0.8 s |
| pinball-ladder-check.ts | pass | 28.6 s |
| pinball-standard-check.ts | pass | 6.8 s |
| pinball11-check.ts | pass | 25.5 s |
| pinball12-check.ts | pass | 42.0 s |
| pinball13-check.ts | pass | 39.8 s |
| pipeline-valve-check.ts | pass | 2.1 s |
| pipes-undo-check.ts | pass | 1.7 s |
| place-rule-check.ts | pass | 29.3 s |
| place-seats-check.tsx | pass | 12.0 s |
| placing-screens-check.tsx | pass | 0.5 s |
| player-card-check.tsx | pass | 0.4 s |
| player-looks-check.ts | pass | 3.4 s |
| player-strips-check.tsx | pass | 0.5 s |
| pool-v6-check.ts | pass | 52.6 s |
| pool-v7-check.ts | pass | 56.4 s |
| pool-v8-check.ts | pass | 26.8 s |
| pool-v9-check.ts | pass | 42.6 s |
| practice-bests-check.ts | pass | 3.8 s |
| practice-goals-check.ts | pass | 1.3 s |
| practice-resend-check.ts | pass | 6.7 s |
| practice-seal-check.ts | pass | 2.0 s |
| prepare-lightning-check.ts | pass | 0.2 s |
| prepare-noduck-check.ts | pass | 1.8 s |
| profile-pages-check.tsx | pass | 3.3 s |
| puckrush-check.ts | pass | 27.7 s |
| puckrush-v2-check.ts | pass | 18.9 s |
| puckrush-v3-check.ts | pass | 12.9 s |
| push-delivery-check.ts | pass | 6.6 s |
| puzzle-finish-check.ts | pass | 6.0 s |
| puzzle-notes-check.ts | pass | 2.5 s |
| queens-agreed-check.ts | pass | 8.7 s |
| queens-check.ts | pass | 19.9 s |
| race-lanes-check.tsx | pass | 0.1 s |
| race-strip-check.tsx | pass | 1.1 s |
| racing-check.ts | pass | 1.2 s |
| racing-levels-check.ts | pass | 3.1 s |
| racing-looks-check.ts | pass | 2.0 s |
| racing-v6-check.ts | pass | 7.8 s |
| rally-ladder-check.ts | pass | 8.5 s |
| rally-standard-check.ts | pass | 1.9 s |
| rally-tempo-redesign-check.ts | pass | 8.6 s |
| rally17-check.ts | pass | 6.1 s |
| rated-multi-check.tsx | pass | 0.7 s |
| rated-screens-check.tsx | pass | 7.8 s |
| rated-stakes-check.ts | pass | 6.9 s |
| reactor-check.ts | pass | 7.3 s |
| reactor2-check.ts | pass | 4.9 s |
| reduced-motion-end-check.ts | pass | 0.1 s |
| regions-rev3-check.ts | pass | 9.4 s |
| repeat-check.ts | pass | 0.4 s |
| replay-sound-check.tsx | pass | 7.7 s |
| results-addup-check.ts | pass | 20.2 s |
| results-meter-check.tsx | pass | 0.9 s |
| results-rows-check.tsx | pass | 0.1 s |
| retirement-check.ts | pass | 5.3 s |
| retro-b-check.ts | pass | 14.7 s |
| retro-levels-check.ts | pass | 18.5 s |
| retro-summary-check.ts | pass | 2.2 s |
| reveal-fold-check.ts | pass | 0.4 s |
| reveal-palette-check.ts | pass | 2.0 s |
| reveal-views-check.tsx | pass | 1.9 s |
| ricochet-ladder-check.ts | pass | 8.3 s |
| ricochet-levels-check.ts | pass | 3.3 s |
| ricochet-mid-check.ts | pass | 6.8 s |
| ringer-check.ts | pass | 1.2 s |
| ringer3-check.ts | pass | 23.6 s |
| roofbound-3d-check.ts | pass | 0.2 s |
| room-code-check.ts | pass | 1.0 s |
| room-draft-check.ts | pass | 8.8 s |
| room-formats-check.ts | pass | 0.1 s |
| room-ghost-skins-catch-check.ts | pass | 0.0 s |
| room-handover-check.ts | pass | 0.5 s |
| room-host-away-check.ts | pass | 4.2 s |
| room-moment-timings-check.ts | pass | 7.5 s |
| room-presence-check.ts | pass | 0.0 s |
| room-read-order-check.ts | pass | 0.0 s |
| room-scoring-check.tsx | pass | 0.8 s |
| room-scoring-default-check.ts | pass | 6.1 s |
| room-send-check.ts | pass | 2.8 s |
| room-settings-check.tsx | fail | 7.6 s |
| rooms-tv-fixes-check.ts | pass | 0.0 s |
| round-end-check.tsx | pass | 8.3 s |
| round-max-check.ts | pass | 0.9 s |
| round-time-check.ts | pass | 8.1 s |
| roundabout-play-check.ts | pass | 1.7 s |
| roundtrip-200-check.ts | pass | 2.9 s |
| roundtrip-agreed-check.ts | pass | 2.9 s |
| roundtrip-check.ts | pass | 1.7 s |
| rummy-check.ts | pass | 5.0 s |
| rummy-par-check.ts | pass | 49.6 s |
| run-checks-kill-check.ts | pass | 3.5 s |
| score-bug-check.tsx | pass | 1.0 s |
| score-row-check.ts | pass | 0.9 s |
| score-row-other-check.tsx | fail | 1.0 s |
| scoring-audit-arcade-check.ts | fail | 7.6 s |
| scoring-batch2-check.ts | pass | 3.6 s |
| scoring-targets-check.ts | fail | 5.7 s |
| seasons-screens-check.tsx | pass | 1.1 s |
| security-hardening-check.ts | fail | 4.5 s |
| series-check.ts | pass | 5.9 s |
| server-ascii-check.ts | pass | 0.0 s |
| server-task-check.ts | pass | 0.0 s |
| settings-art-check.ts | pass | 0.1 s |
| sheet-exit-check.tsx | pass | 0.8 s |
| shop-pages-check.ts | pass | 1.7 s |
| shop-tryon-check.tsx | fail | 9.0 s |
| show-kit-check.tsx | pass | 0.2 s |
| skid-save-check.ts | pass | 6.0 s |
| skins-default-check.ts | pass | 7.7 s |
| skyline-ladder-check.ts | pass | 40.8 s |
| skyline-pairs-check.ts | pass | 1.6 s |
| skyline-rev12-check.ts | pass | 2.5 s |
| skyline-standard-check.ts | pass | 1.7 s |
| slice-standard-check.ts | pass | 5.5 s |
| slider-play-check.ts | pass | 17.3 s |
| slipstream-check.ts | pass | 24.2 s |
| slipstream-looks-check.ts | pass | 12.9 s |
| slipstream-v2-check.ts | pass | 8.7 s |
| snake-ladder-check.ts | pass | 12.0 s |
| snake-rev10-check.ts | pass | 4.5 s |
| snake-rev12-check.ts | pass | 7.8 s |
| snake-standard-check.ts | pass | 5.4 s |
| snap-agreed-check.ts | pass | 2.2 s |
| snap-check.ts | pass | 2.3 s |
| sound-batch6-check.ts | pass | 3.3 s |
| sound-manifest-check.ts | pass | 17.1 s |
| sound-moments-check.ts | pass | 121.9 s |
| speed-demos-check.ts | pass | 1.9 s |
| speed-overhaul-check.ts | pass | 1.8 s |
| speed-pipes-nov7-check.ts | pass | 5.0 s |
| speed-redesign-check.ts | pass | 17.0 s |
| speed-redesign-ladder-check.ts | pass | 1.7 s |
| sports-2-controls-legacy-check.ts | pass | 3.3 s |
| sports-controls-legacy-check.ts | pass | 6.4 s |
| sports-demos-check.ts | fail | 1.7 s |
| sports-gameplay-legacy-check.ts | pass | 26.6 s |
| sports-looks-3d-check.ts | pass | 12.9 s |
| sports-looks-check.ts | pass | 106.8 s |
| sports-overhaul-fx-check.tsx | pass | 4.4 s |
| sports-six-legacy-check.ts | pass | 8.1 s |
| sports-sprites-check.ts | pass | 0.1 s |
| sprint-agreed-check.ts | pass | 9.4 s |
| sprint-check.ts | pass | 44.7 s |
| stage-state-reload-check.tsx | fail | 2.0 s |
| standard-legacy-check.ts | pass | 4.4 s |
| standard-logic-check.ts | fail | 4.6 s |
| standard-number-check.ts | fail | 4.4 s |
| standard-shape-check.ts | pass | 0.0 s |
| standard-timeline-check.tsx | pass | 1.7 s |
| standard-word-check.ts | pass | 2.7 s |
| storm-check.ts | pass | 36.7 s |
| strategy-demos-check.ts | pass | 1.7 s |
| strategy-historical-demos-check.ts | pass | 2.2 s |
| strategy-intro-replay-check.ts | pass | 2.2 s |
| strategy-overhaul-check.ts | fail | 7.5 s |
| strategy-redesign-check.ts | pass | 33.9 s |
| strategy-visual-check.ts | pass | 54.4 s |
| strikeout-levels-check.ts | fail | 1.7 s |
| strikeout-play-check.ts | pass | 6.4 s |
| submitted-round-check.ts | pass | 6.0 s |
| summit-park-check.ts | pass | 3.7 s |
| summit-stock-check.ts | pass | 3.5 s |
| swapword-levels-check.ts | pass | 14.6 s |
| swapword-levels-proof-check.ts | pass | 21.3 s |
| swapword-play-check.ts | pass | 12.6 s |
| swerve2-check.ts | pass | 2.5 s |
| swerve4-check.ts | pass | 3.1 s |
| swing-dark-check.ts | pass | 7.9 s |
| swing-ladder-check.ts | pass | 120.4 s |
| swing-race-check.ts | pass | 28.1 s |
| swing-rework-check.ts | pass | 7.9 s |
| swing-x200-check.ts | pass | 4.4 s |
| swish10-check.ts | pass | 57.6 s |
| synced-star-check.tsx | pass | 0.8 s |
| tempo-ease-check.ts | pass | 3.0 s |
| tendrop-agreed-check.ts | pass | 27.8 s |
| tendrop-depth-check.ts | pass | 4.8 s |
| tessellate-joins-check.ts | pass | 2.7 s |
| thief-play-check.ts | pass | 66.3 s |
| three-curling-captain-check.ts | pass | 56.9 s |
| three-curling-check.ts | pass | 10.7 s |
| three-downhill-check.ts | pass | 19.1 s |
| three-minigolf-check.ts | pass | 2.4 s |
| three-orbit-check.ts | pass | 9.1 s |
| three-outpost-check.ts | pass | 32.8 s |
| three-pool-check.ts | pass | 73.5 s |
| three-puckrush-check.ts | pass | 2.3 s |
| three-puckrush-stick-check.ts | pass | 1.2 s |
| three-racing-check.ts | pass | 18.0 s |
| three-rally-check.ts | pass | 7.2 s |
| three-slipstream-check.ts | pass | 14.0 s |
| three-sports-check.ts | pass | 41.0 s |
| three-tilt-check.ts | pass | 13.1 s |
| three-vertigo-check.ts | pass | 11.4 s |
| thumb-row-check.tsx | fail | 1.0 s |
| tie-display-check.ts | pass | 0.0 s |
| tile-frame-check.tsx | pass | 0.1 s |
| tile-scenes-check.ts | pass | 2.0 s |
| tilegrid-levels-check.ts | pass | 3.2 s |
| tilegrid-levels-proof-check.ts | pass | 4.4 s |
| tilt-lean-check.ts | pass | 7.8 s |
| tilt-levels-check.ts | pass | 6.9 s |
| tilt-plates-check.ts | pass | 44.6 s |
| tilt-standard-check.ts | pass | 11.2 s |
| topsy-line-check.ts | pass | 4.9 s |
| touchdown-check.ts | pass | 26.8 s |
| touchdown2-check.ts | pass | 7.4 s |
| tournament-art-check.ts | pass | 0.2 s |
| tower-agreed-check.ts | pass | 11.0 s |
| tower-scatter-check.ts | pass | 52.6 s |
| trio-check.ts | pass | 182.2 s |
| trio-short-check.ts | pass | 19.4 s |
| truecolours-200-check.ts | pass | 2.1 s |
| truecolours-agreed-check.ts | pass | 2.3 s |
| truecolours-check.ts | pass | 0.3 s |
| tubes-agreed-check.ts | pass | 29.7 s |
| turntable-gears-check.ts | pass | 37.5 s |
| turntable-turns-check.ts | pass | 10.9 s |
| ui-sounds-check.tsx | pass | 0.5 s |
| untangle-check.ts | pass | 187.3 s |
| untangle-legal-check.ts | pass | 14.9 s |
| vertigo-3d-check.ts | pass | 0.4 s |
| vertigo-check.ts | pass | 4.0 s |
| vertigo-drag-check.ts | pass | 5.3 s |
| vertigo-race-check.ts | pass | 4.4 s |
| vertigo-tilt-check.ts | pass | 0.4 s |
| vite-guard-check.ts | pass | 25.4 s |
| wavefront-ladder-check.ts | pass | 47.8 s |
| wavefront-ships-check.ts | pass | 0.4 s |
| wavefront-wide-check.ts | fail | 34.4 s |
| wavefront19-check.ts | pass | 10.9 s |
| whack-agreed-check.ts | pass | 14.7 s |
| word-completion-check.ts | pass | 2.8 s |
| word-levels-proof-check.ts | fail | 11.8 s |
| word-play-legacy-check.ts | pass | 24.4 s |
| word-redesign-check.ts | pass | 25.0 s |
| word-star-check.ts | fail | 9.2 s |
| wordslide-levels-proof-check.ts | pass | 48.6 s |
| wordsmith-levels-check.ts | pass | 39.8 s |
| wordthief-check.ts | pass | 85.1 s |
| you-page-check.tsx | pass | 1.7 s |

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

### play3 (complete, 4 entries, 14.1 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@3/5 | fail | 464.9 s |
| beat-hold-browser-check.tsx | fail | 40.7 s |
| onboarding-check.ts | pass | 113.9 s |
| first-paint-check.ts | pass | 227.8 s |

### play4 (complete, 2 entries, 14.5 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@4/5 | fail | 501.8 s |
| safe-area-screens-check.tsx | fail | 369.0 s |

### play5 (complete, 3 entries, 12.5 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@5/5 | pass | 515.1 s |
| replay-play-check.ts | pass | 118.4 s |
| arcade-lowend-check.ts | fail | 116.4 s |

### play6 (complete, 5 entries, 12.4 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@1/8 | fail | 318.4 s |
| screen-bottom-check.tsx | pass | 157.8 s |
| touch-highlight-check.tsx | pass | 81.1 s |
| desktop-no-cut-check.ts@1/2 | pass | 98.8 s |
| desktop-no-cut-check.ts@2/2 | pass | 89.7 s |

### play7 (complete, 4 entries, 12.6 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@2/8 | fail | 343.1 s |
| arcade-device-bottom-check.ts@6/8 | fail | 118.0 s |
| arcade-room-practice-check.ts@2/3 | fail | 201.1 s |
| countdown-frames-check.ts@1/12 | pass | 93.3 s |

### play8 (complete, 4 entries, 11.7 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@3/8 | fail | 307.7 s |
| arcade-device-bottom-check.ts@7/8 | fail | 118.5 s |
| arcade-room-practice-check.ts@3/3 | fail | 181.9 s |
| countdown-frames-check.ts@2/12 | pass | 96.5 s |

### play9 (complete, 4 entries, 16.8 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@4/8 | fail | 317.4 s |
| arcade-device-bottom-check.ts@8/8 | fail | 116.8 s |
| standard-live-check.ts | pass | 465.1 s |
| countdown-frames-check.ts@3/12 | pass | 108.0 s |

### play10 (complete, 4 entries, 12.8 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@5/8 | pass | 294.4 s |
| arcade-device-bottom-check.ts@3/8 | fail | 239.3 s |
| countdown-preview-check.ts@1/2 | fail | 125.4 s |
| countdown-frames-check.ts@4/12 | pass | 107.1 s |

### play11 (complete, 4 entries, 13.4 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@6/8 | fail | 294.9 s |
| arcade-fill-check.ts@1/3 | fail | 280.9 s |
| beta-extras-check.ts | pass | 142.9 s |
| countdown-frames-check.ts@5/12 | pass | 88.3 s |

### play12 (complete, 4 entries, 13.3 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@7/8 | fail | 317.7 s |
| arcade-fill-check.ts@2/3 | fail | 281.4 s |
| chat-notice-check.tsx | pass | 124.2 s |
| countdown-frames-check.ts@6/12 | pass | 72.0 s |

### play13 (complete, 5 entries, 15.6 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@8/8 | fail | 283.4 s |
| arcade-fill-check.ts@3/3 | fail | 249.6 s |
| play-tab-shift-check.ts | pass | 120.7 s |
| celebrations-check.tsx | fail | 214.2 s |
| countdown-frames-check.ts@7/12 | pass | 65.3 s |

### play14 (complete, 5 entries, 12.2 min)

| Check | Result | Time |
| --- | --- | --- |
| room-extras-check.ts | fail | 184.4 s |
| desktop-geometry-check.tsx | fail | 237.2 s |
| room-16-check.ts | pass | 109.5 s |
| countdown-preview-check.ts@2/2 | pass | 132.2 s |
| countdown-frames-check.ts@8/12 | pass | 66.2 s |

### play15 (complete, 7 entries, 17.5 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-room-practice-check.ts@1/3 | fail | 175.2 s |
| fission-repeat-check.ts | fail | 43.6 s |
| app-shell-check.ts | fail | 113.8 s |
| demo-intro-check.ts@6/6 | pass | 104.4 s |
| practice-flow-check.ts@1/5 | pass | 206.6 s |
| practice-flow-check.ts@4/5 | timeout | 300.1 s |
| room-go-check.ts@1/3 | pass | 106.0 s |

### play17 (complete, 8 entries, 14.8 min)

| Check | Result | Time |
| --- | --- | --- |
| share-check.ts | pass | 89.5 s |
| number-demos-check.ts@1/2 | pass | 67.7 s |
| goal-line-check.ts@1/3 | fail | 116.1 s |
| goal-line-check.ts@2/3 | fail | 121.7 s |
| goal-line-check.ts@3/3 | fail | 117.8 s |
| countdown-frames-check.ts@9/12 | pass | 66.6 s |
| practice-flow-check.ts@3/5 | pass | 204.4 s |
| room-go-check.ts@3/3 | pass | 107.1 s |

### play18 (complete, 6 entries, 11.7 min)

| Check | Result | Time |
| --- | --- | --- |
| demo-intro-check.ts@1/6 | pass | 137.0 s |
| demo-intro-check.ts@2/6 | pass | 116.9 s |
| demo-intro-check.ts@3/6 | pass | 118.1 s |
| demo-intro-check.ts@4/6 | pass | 149.8 s |
| room-e2e-check.ts | pass | 106.0 s |
| countdown-frames-check.ts@10/12 | pass | 71.3 s |

### play19 (complete, 4 entries, 10.5 min)

| Check | Result | Time |
| --- | --- | --- |
| demo-intro-check.ts@5/6 | pass | 122.8 s |
| replay-board-check.ts | pass | 200.0 s |
| arcade-device-bottom-check.ts@4/8 | fail | 231.9 s |
| countdown-frames-check.ts@11/12 | pass | 76.1 s |

### play20 (complete, 6 entries, 25.1 min)

| Check | Result | Time |
| --- | --- | --- |
| offline-check.ts | pass | 741.1 s |
| arcade-device-bottom-check.ts@5/8 | pass | 225.3 s |
| number-demos-check.ts@2/2 | fail | 90.7 s |
| practice-flow-check.ts@2/5 | pass | 198.9 s |
| practice-flow-check.ts@5/5 | pass | 147.0 s |
| room-go-check.ts@2/3 | pass | 105.8 s |

### play21 (complete, 30 entries, 22.3 min)

| Check | Result | Time |
| --- | --- | --- |
| help-scroll-check.tsx | pass | 109.9 s |
| moments-intro-check.ts | fail | 166.6 s |
| appearance-check.tsx | pass | 34.1 s |
| ascend-discs-check.ts | pass | 26.0 s |
| balance-nudge-check.ts | pass | 25.9 s |
| brand-icons-check.ts | pass | 6.0 s |
| cards-offline-stamps-check.ts | fail | 2.5 s |
| cosmetics-motion-check.tsx | pass | 48.3 s |
| crash-reporting-live-check.ts | pass | 65.5 s |
| identity-motion-check.tsx | pass | 94.7 s |
| landscape-check.ts | fail | 1.0 s |
| logic-room-deadline-check.ts | pass | 47.8 s |
| minigolf-sync-check.ts | pass | 34.2 s |
| moon-browser-check.ts | pass | 14.7 s |
| number-input-check.ts | pass | 40.3 s |
| offline-start-check.ts | pass | 3.9 s |
| page-motion-check.ts | pass | 7.5 s |
| practice-challenge-fit-check.ts | pass | 1.2 s |
| retro-demos-check.ts | pass | 2.2 s |
| reveal-beat-check.ts | fail | 53.2 s |
| score-chips-fit-check.ts | pass | 157.1 s |
| showpiece-motion-check.tsx | pass | 17.0 s |
| staged-demos-check.ts | pass | 3.1 s |
| strategy-bounds-check.ts | pass | 1.3 s |
| three-switch-check.ts | fail | 315.2 s |
| trophy-shelf-fit-check.ts | pass | 1.5 s |
| tv-connect-check.ts | pass | 33.2 s |
| word-demos-check.ts | pass | 3.9 s |
| shop-check.ts | pass | 6.4 s |
| seasons-check.ts | pass | 11.5 s |

### play22 (complete, 5 entries, 20.4 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-layout-check.ts@1/3 | fail | 557.7 s |
| desktop-fairness-check.ts | fail | 162.4 s |
| arena-world-check.ts@1/4 | fail | 241.7 s |
| names-fit-check.ts@1/6 | pass | 142.3 s |
| names-fit-check.ts@5/6 | pass | 119.3 s |

### play23 (complete, 5 entries, 16.4 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-layout-check.ts@2/3 | fail | 245.7 s |
| desktop-layout-check.ts@3/3 | fail | 241.1 s |
| arena-world-check.ts@2/4 | fail | 223.9 s |
| names-fit-check.ts@2/6 | pass | 158.8 s |
| names-fit-check.ts@6/6 | pass | 117.1 s |

### play24 (complete, 5 entries, 22.1 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-desktop-check.ts@1/2 | fail | 656.3 s |
| arena-world-check.ts@3/4 | fail | 216.5 s |
| card-art-fit-check.tsx@1/2 | pass | 225.4 s |
| names-fit-check.ts@3/6 | pass | 148.3 s |
| countdown-frames-check.ts@12/12 | pass | 81.6 s |

### play25 (complete, 4 entries, 20.5 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-desktop-check.ts@2/2 | pass | 657.7 s |
| arena-world-check.ts@4/4 | fail | 243.2 s |
| card-art-fit-check.tsx@2/2 | pass | 218.8 s |
| names-fit-check.ts@4/6 | pass | 112.5 s |

### play26 (complete, 9 entries, 27.1 min)

| Check | Result | Time |
| --- | --- | --- |
| games-back-check.ts | pass | 49.4 s |
| home-join-double-tap-check.ts | pass | 37.8 s |
| pattern-overhaul-iceslide-levels-check.ts | timeout | 300.1 s |
| pattern-redesign-gravity-browser-check.ts | timeout | 300.1 s |
| three-tilt-browser-check.ts | fail | 316.8 s |
| transitions-check.tsx | pass | 71.4 s |
| nav-check.ts | pass | 124.4 s |
| account-flow-check.ts | fail | 192.0 s |
| chat-report-check.ts | fail | 232.6 s |

### play27 (complete, 4 entries, 13.8 min)

| Check | Result | Time |
| --- | --- | --- |
| strip-fit-check.ts@1/4 | pass | 224.0 s |
| strip-fit-check.ts@2/4 | pass | 204.2 s |
| strip-fit-check.ts@3/4 | pass | 200.1 s |
| strip-fit-check.ts@4/4 | pass | 199.5 s |

### play28 (complete, 6 entries, 16.1 min)

| Check | Result | Time |
| --- | --- | --- |
| battery-check.ts | pass | 168.3 s |
| practice-switch-check.ts | pass | 95.2 s |
| phone-gap-check.ts | pass | 205.4 s |
| small-text-check.ts | fail | 158.5 s |
| puzzle-frame-check.ts | fail | 244.5 s |
| live-art-motion-check.tsx | pass | 91.2 s |

### play29 (complete, 1 entries, 13.9 min)

| Check | Result | Time |
| --- | --- | --- |
| answer-board-size-check.ts | fail | 836.7 s |

### play-page-1 (complete, 6 entries, 16.8 min)

| Check | Result | Time |
| --- | --- | --- |
| hud-contrast-check.ts | fail | 196.9 s |
| first-impressions-screens-check.ts | pass | 243.9 s |
| reveal-reduced-fit-check.ts | pass | 181.7 s |
| leaderboards-daily-fit-check.ts | pass | 213.6 s |
| intro-category-line-check.ts | pass | 96.1 s |
| winner-name-fit-check.ts | pass | 76.8 s |

### play-theme-1 (complete, 12 entries, 47.5 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@1/96 | pass | 315.0 s |
| theme-check.tsx@9/96 | pass | 264.2 s |
| theme-check.tsx@17/96 | pass | 238.6 s |
| theme-check.tsx@25/96 | pass | 234.6 s |
| theme-check.tsx@33/96 | fail | 227.7 s |
| theme-check.tsx@41/96 | pass | 228.4 s |
| theme-check.tsx@49/96 | pass | 220.4 s |
| theme-check.tsx@57/96 | pass | 228.6 s |
| theme-check.tsx@65/96 | pass | 218.9 s |
| theme-check.tsx@73/96 | pass | 231.7 s |
| theme-check.tsx@81/96 | pass | 229.7 s |
| theme-check.tsx@89/96 | pass | 211.8 s |

### play-theme-2 (complete, 12 entries, 47.9 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@2/96 | pass | 225.5 s |
| theme-check.tsx@10/96 | pass | 243.7 s |
| theme-check.tsx@18/96 | pass | 238.2 s |
| theme-check.tsx@26/96 | pass | 253.0 s |
| theme-check.tsx@34/96 | pass | 235.6 s |
| theme-check.tsx@42/96 | pass | 259.4 s |
| theme-check.tsx@50/96 | pass | 248.6 s |
| theme-check.tsx@58/96 | pass | 239.2 s |
| theme-check.tsx@66/96 | pass | 222.9 s |
| theme-check.tsx@74/96 | pass | 238.6 s |
| theme-check.tsx@82/96 | pass | 254.1 s |
| theme-check.tsx@90/96 | pass | 212.4 s |

### play-theme-3 (complete, 12 entries, 47.2 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@3/96 | pass | 231.4 s |
| theme-check.tsx@11/96 | pass | 247.0 s |
| theme-check.tsx@19/96 | pass | 240.8 s |
| theme-check.tsx@27/96 | pass | 241.3 s |
| theme-check.tsx@35/96 | pass | 231.7 s |
| theme-check.tsx@43/96 | pass | 243.6 s |
| theme-check.tsx@51/96 | pass | 229.1 s |
| theme-check.tsx@59/96 | pass | 235.9 s |
| theme-check.tsx@67/96 | pass | 228.9 s |
| theme-check.tsx@75/96 | pass | 240.6 s |
| theme-check.tsx@83/96 | pass | 243.2 s |
| theme-check.tsx@91/96 | pass | 219.9 s |

### play-theme-4 (complete, 12 entries, 46.3 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@4/96 | pass | 226.2 s |
| theme-check.tsx@12/96 | pass | 254.4 s |
| theme-check.tsx@20/96 | pass | 242.2 s |
| theme-check.tsx@28/96 | pass | 229.4 s |
| theme-check.tsx@36/96 | fail | 217.6 s |
| theme-check.tsx@44/96 | pass | 226.6 s |
| theme-check.tsx@52/96 | pass | 226.7 s |
| theme-check.tsx@60/96 | pass | 222.1 s |
| theme-check.tsx@68/96 | pass | 232.1 s |
| theme-check.tsx@76/96 | pass | 252.1 s |
| theme-check.tsx@84/96 | pass | 233.1 s |
| theme-check.tsx@92/96 | pass | 213.6 s |

### play-theme-5 (complete, 12 entries, 45.7 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@5/96 | pass | 233.7 s |
| theme-check.tsx@13/96 | pass | 246.2 s |
| theme-check.tsx@21/96 | pass | 231.7 s |
| theme-check.tsx@29/96 | fail | 228.0 s |
| theme-check.tsx@37/96 | fail | 214.7 s |
| theme-check.tsx@45/96 | pass | 220.0 s |
| theme-check.tsx@53/96 | pass | 224.8 s |
| theme-check.tsx@61/96 | pass | 225.5 s |
| theme-check.tsx@69/96 | pass | 230.4 s |
| theme-check.tsx@77/96 | pass | 239.6 s |
| theme-check.tsx@85/96 | pass | 225.6 s |
| theme-check.tsx@93/96 | pass | 219.6 s |

### play-theme-6 (complete, 12 entries, 46.9 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@6/96 | pass | 252.8 s |
| theme-check.tsx@14/96 | pass | 250.2 s |
| theme-check.tsx@22/96 | pass | 230.8 s |
| theme-check.tsx@30/96 | pass | 233.9 s |
| theme-check.tsx@38/96 | pass | 232.0 s |
| theme-check.tsx@46/96 | pass | 225.2 s |
| theme-check.tsx@54/96 | pass | 245.5 s |
| theme-check.tsx@62/96 | pass | 218.6 s |
| theme-check.tsx@70/96 | pass | 230.9 s |
| theme-check.tsx@78/96 | pass | 235.6 s |
| theme-check.tsx@86/96 | pass | 222.9 s |
| theme-check.tsx@94/96 | pass | 235.0 s |

### play-theme-7 (complete, 12 entries, 48.3 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@7/96 | pass | 243.7 s |
| theme-check.tsx@15/96 | pass | 261.4 s |
| theme-check.tsx@23/96 | pass | 253.5 s |
| theme-check.tsx@31/96 | pass | 236.4 s |
| theme-check.tsx@39/96 | pass | 236.9 s |
| theme-check.tsx@47/96 | pass | 226.1 s |
| theme-check.tsx@55/96 | pass | 255.5 s |
| theme-check.tsx@63/96 | pass | 238.6 s |
| theme-check.tsx@71/96 | pass | 245.5 s |
| theme-check.tsx@79/96 | pass | 244.8 s |
| theme-check.tsx@87/96 | pass | 231.6 s |
| theme-check.tsx@95/96 | pass | 224.0 s |

### play-theme-8 (complete, 12 entries, 47.6 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@8/96 | pass | 258.3 s |
| theme-check.tsx@16/96 | pass | 240.0 s |
| theme-check.tsx@24/96 | pass | 239.4 s |
| theme-check.tsx@32/96 | pass | 240.2 s |
| theme-check.tsx@40/96 | pass | 245.0 s |
| theme-check.tsx@48/96 | pass | 229.4 s |
| theme-check.tsx@56/96 | pass | 246.6 s |
| theme-check.tsx@64/96 | pass | 232.1 s |
| theme-check.tsx@72/96 | pass | 235.1 s |
| theme-check.tsx@80/96 | pass | 249.0 s |
| theme-check.tsx@88/96 | pass | 217.3 s |
| theme-check.tsx@96/96 | pass | 220.9 s |

### play-nowrap-1 (complete, 14 entries, 43.2 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@1/126 | pass | 210.7 s |
| no-wrap-check.tsx@10/126 | pass | 190.1 s |
| no-wrap-check.tsx@19/126 | pass | 192.9 s |
| no-wrap-check.tsx@28/126 | pass | 198.2 s |
| no-wrap-check.tsx@37/126 | pass | 185.8 s |
| no-wrap-check.tsx@46/126 | pass | 179.9 s |
| no-wrap-check.tsx@55/126 | pass | 176.1 s |
| no-wrap-check.tsx@64/126 | pass | 169.0 s |
| no-wrap-check.tsx@73/126 | pass | 177.2 s |
| no-wrap-check.tsx@82/126 | fail | 171.7 s |
| no-wrap-check.tsx@91/126 | pass | 177.7 s |
| no-wrap-check.tsx@100/126 | pass | 181.3 s |
| no-wrap-check.tsx@109/126 | pass | 195.2 s |
| no-wrap-check.tsx@118/126 | pass | 186.4 s |

### play-nowrap-2 (complete, 14 entries, 41.0 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@2/126 | pass | 169.5 s |
| no-wrap-check.tsx@11/126 | pass | 181.3 s |
| no-wrap-check.tsx@20/126 | pass | 179.8 s |
| no-wrap-check.tsx@29/126 | pass | 184.0 s |
| no-wrap-check.tsx@38/126 | pass | 174.3 s |
| no-wrap-check.tsx@47/126 | pass | 168.0 s |
| no-wrap-check.tsx@56/126 | pass | 163.6 s |
| no-wrap-check.tsx@65/126 | pass | 164.5 s |
| no-wrap-check.tsx@74/126 | fail | 183.2 s |
| no-wrap-check.tsx@83/126 | pass | 164.5 s |
| no-wrap-check.tsx@92/126 | pass | 176.7 s |
| no-wrap-check.tsx@101/126 | fail | 173.3 s |
| no-wrap-check.tsx@110/126 | pass | 191.1 s |
| no-wrap-check.tsx@119/126 | pass | 185.4 s |

### play-nowrap-3 (complete, 14 entries, 41.4 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@3/126 | pass | 174.6 s |
| no-wrap-check.tsx@12/126 | pass | 181.5 s |
| no-wrap-check.tsx@21/126 | pass | 174.2 s |
| no-wrap-check.tsx@30/126 | pass | 181.3 s |
| no-wrap-check.tsx@39/126 | pass | 174.6 s |
| no-wrap-check.tsx@48/126 | pass | 165.8 s |
| no-wrap-check.tsx@57/126 | pass | 171.5 s |
| no-wrap-check.tsx@66/126 | pass | 167.3 s |
| no-wrap-check.tsx@75/126 | pass | 180.4 s |
| no-wrap-check.tsx@84/126 | pass | 182.4 s |
| no-wrap-check.tsx@93/126 | pass | 176.3 s |
| no-wrap-check.tsx@102/126 | pass | 183.0 s |
| no-wrap-check.tsx@111/126 | pass | 184.0 s |
| no-wrap-check.tsx@120/126 | pass | 189.5 s |

### play-nowrap-4 (complete, 14 entries, 40.7 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@4/126 | pass | 172.1 s |
| no-wrap-check.tsx@13/126 | pass | 175.1 s |
| no-wrap-check.tsx@22/126 | pass | 182.8 s |
| no-wrap-check.tsx@31/126 | pass | 175.7 s |
| no-wrap-check.tsx@40/126 | pass | 176.2 s |
| no-wrap-check.tsx@49/126 | pass | 165.4 s |
| no-wrap-check.tsx@58/126 | pass | 175.5 s |
| no-wrap-check.tsx@67/126 | pass | 174.8 s |
| no-wrap-check.tsx@76/126 | pass | 165.6 s |
| no-wrap-check.tsx@85/126 | pass | 184.6 s |
| no-wrap-check.tsx@94/126 | pass | 175.4 s |
| no-wrap-check.tsx@103/126 | pass | 170.0 s |
| no-wrap-check.tsx@112/126 | pass | 177.0 s |
| no-wrap-check.tsx@121/126 | pass | 171.3 s |

### play-nowrap-5 (complete, 14 entries, 42.4 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@5/126 | pass | 178.1 s |
| no-wrap-check.tsx@14/126 | pass | 184.9 s |
| no-wrap-check.tsx@23/126 | pass | 178.0 s |
| no-wrap-check.tsx@32/126 | pass | 183.8 s |
| no-wrap-check.tsx@41/126 | pass | 173.8 s |
| no-wrap-check.tsx@50/126 | pass | 176.2 s |
| no-wrap-check.tsx@59/126 | pass | 182.1 s |
| no-wrap-check.tsx@68/126 | pass | 191.5 s |
| no-wrap-check.tsx@77/126 | pass | 168.3 s |
| no-wrap-check.tsx@86/126 | pass | 181.5 s |
| no-wrap-check.tsx@95/126 | pass | 182.5 s |
| no-wrap-check.tsx@104/126 | pass | 180.8 s |
| no-wrap-check.tsx@113/126 | pass | 188.7 s |
| no-wrap-check.tsx@122/126 | pass | 194.3 s |

### play-nowrap-6 (complete, 14 entries, 47.3 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@6/126 | pass | 194.9 s |
| no-wrap-check.tsx@15/126 | pass | 203.9 s |
| no-wrap-check.tsx@24/126 | pass | 201.0 s |
| no-wrap-check.tsx@33/126 | pass | 204.9 s |
| no-wrap-check.tsx@42/126 | fail | 192.1 s |
| no-wrap-check.tsx@51/126 | pass | 198.9 s |
| no-wrap-check.tsx@60/126 | pass | 203.9 s |
| no-wrap-check.tsx@69/126 | pass | 208.7 s |
| no-wrap-check.tsx@78/126 | pass | 192.0 s |
| no-wrap-check.tsx@87/126 | pass | 210.4 s |
| no-wrap-check.tsx@96/126 | pass | 216.8 s |
| no-wrap-check.tsx@105/126 | pass | 201.7 s |
| no-wrap-check.tsx@114/126 | pass | 207.3 s |
| no-wrap-check.tsx@123/126 | pass | 203.9 s |

### play-nowrap-7 (complete, 14 entries, 47.6 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@7/126 | pass | 205.1 s |
| no-wrap-check.tsx@16/126 | pass | 217.4 s |
| no-wrap-check.tsx@25/126 | pass | 210.4 s |
| no-wrap-check.tsx@34/126 | pass | 198.8 s |
| no-wrap-check.tsx@43/126 | fail | 196.3 s |
| no-wrap-check.tsx@52/126 | pass | 193.0 s |
| no-wrap-check.tsx@61/126 | pass | 197.9 s |
| no-wrap-check.tsx@70/126 | pass | 202.5 s |
| no-wrap-check.tsx@79/126 | pass | 183.0 s |
| no-wrap-check.tsx@88/126 | pass | 200.6 s |
| no-wrap-check.tsx@97/126 | fail | 205.6 s |
| no-wrap-check.tsx@106/126 | fail | 204.5 s |
| no-wrap-check.tsx@115/126 | pass | 208.6 s |
| no-wrap-check.tsx@124/126 | pass | 232.1 s |

### play-nowrap-8 (complete, 14 entries, 48.2 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@8/126 | pass | 241.3 s |
| no-wrap-check.tsx@17/126 | pass | 212.7 s |
| no-wrap-check.tsx@26/126 | pass | 229.3 s |
| no-wrap-check.tsx@35/126 | pass | 206.3 s |
| no-wrap-check.tsx@44/126 | pass | 208.0 s |
| no-wrap-check.tsx@53/126 | pass | 183.1 s |
| no-wrap-check.tsx@62/126 | pass | 190.7 s |
| no-wrap-check.tsx@71/126 | pass | 196.9 s |
| no-wrap-check.tsx@80/126 | pass | 190.2 s |
| no-wrap-check.tsx@89/126 | pass | 196.9 s |
| no-wrap-check.tsx@98/126 | pass | 217.4 s |
| no-wrap-check.tsx@107/126 | fail | 206.0 s |
| no-wrap-check.tsx@116/126 | pass | 210.9 s |
| no-wrap-check.tsx@125/126 | pass | 205.4 s |

### play-nowrap-9 (complete, 14 entries, 46.4 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@9/126 | pass | 211.9 s |
| no-wrap-check.tsx@18/126 | pass | 207.2 s |
| no-wrap-check.tsx@27/126 | pass | 199.9 s |
| no-wrap-check.tsx@36/126 | pass | 202.6 s |
| no-wrap-check.tsx@45/126 | pass | 198.1 s |
| no-wrap-check.tsx@54/126 | pass | 188.7 s |
| no-wrap-check.tsx@63/126 | pass | 194.6 s |
| no-wrap-check.tsx@72/126 | pass | 193.2 s |
| no-wrap-check.tsx@81/126 | fail | 183.2 s |
| no-wrap-check.tsx@90/126 | pass | 194.8 s |
| no-wrap-check.tsx@99/126 | fail | 202.5 s |
| no-wrap-check.tsx@108/126 | pass | 196.5 s |
| no-wrap-check.tsx@117/126 | pass | 198.3 s |
| no-wrap-check.tsx@126/126 | pass | 212.2 s |
