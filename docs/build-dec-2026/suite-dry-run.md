# Full suite dry run, 25 December 2026

Report only: no code changed. Branch tested: `claude/gameplay-batch-dec22` at `cc1efa80`. Quick (normal) depth, one part at a time, each part as CI runs it (`bun .github/ci/run-shard.ts <part>`, which calls `scripts/run-checks.ts --json` with the lines of `.github/ci/shards.ts`).

**Progress: 53 of 53 parts finished. So far 1294 check entries: 1086 pass, 203 fail, 5 timeout.**

## This pass is finished

All 53 parts ran on `cc1efa80`. A second pass on the newer head `580bb7ee` is finished and is written up in [suite-dry-run-580bb7ee.md](suite-dry-run-580bb7ee.md).

Worth looking at first, as read from the output (none confirmed on a phone):

- Word Hunt's intro demo was recorded on an older rules stamp, so the intro refuses it.
- The lobby while rounds are dealt: in the light theme it measures dark text on a dark ground, for host and guest.
- On computer screens, Tilt's live canvas and some small Touchdown canvases are drawn below their shown size.
- Downhill and Mini Golf show no board behind the countdown.
- `practice-flow-check` never finds Practice's Maze button, in all five parts.
- The elite bot never reaches 200 on Maze hard or expert (`attention-redesign-ladder-check`).
- Reaction's Expert game page and the 'deal failed' Play button time out in several sizes and themes.

## This pass

One clean pass of every part on `cc1efa80`. The batch head moved several times during the first attempt (`6809c090` to `010f081b`) and then to `cc1efa80` (about 2,700 files, new parts play26 to play29 and play-page-1), so every part's files had changed. The results from the earlier heads, with their readings, are in `suite-dry-run-earlier-heads.md`; none of them is counted below. That attempt never finished: theme part 8, no-wrap parts 2 to 9 and its re-runs did not run.

If the head moves again, this pass stays on `cc1efa80` and only the parts whose files changed are re-run afterwards.

The head has since moved on to `87c831bf` and then `580bb7ee` (first `9b81fe99`: placings, accessibility, intro demos; 199 files). This pass stays on `cc1efa80`; the affected parts are re-run after it.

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
| e | pattern-logic-oct14-check.ts | fail | 2 s | FAIL new bombs are not version 3 | Likely stale stamp: new bombs are no longer version 3. | still failing there |
| e | pattern-overhaul-iceslide-check.ts | fail | 8 s | FAIL seed 11: slideRev 5 deals a different board from slideRev 4 | slideRev 5 deals a different board from slideRev 4 for 3 seeds; a later generator change or a real identity break. Not confirmed; worth a look. | no |
| e | plus-check.ts | fail | 6 s | FAIL none of them reaches Plus's perks, the archive or the cosmetics: src/design/identity/cosmetics.ts, src/design/identity/cosmeticsArt.data.ts, src/lib/cosmetics/cosmetics.server.ts | Import boundary: a scoring, grading or timing file now reaches the cosmetics files (design/identity/cosmetics*, cosmetics.server.ts). Possibly a real fault; the import chain was not traced. | no |
| e | practice-challenges-check.ts | fail | 6 s | FAIL sudoku.speed: 2 s later it isn't (40) | Sudoku and Target speed parts do not match the check (clock change likely); 2 of 2753. Not confirmed. | still failing there |
| e | presentation-geometry-check.tsx | fail | 1 s | AssertionError: Expected values to be strictly equal: | A strictEqual on layout geometry at line 143; likely a looks change. Not confirmed. | no |
| e | round-engine-parity-check.ts | fail | 39 s | FAIL deals: room\|3\|3 deals differently | Deals differ from the frozen copy at git da93f5d; expected if this batch re-stamps games, but not confirmed. | still failing there |
| e | security-trials-check.ts | fail | 4 s | FAIL the stage sends the timing once a run, from its first tick | Source-text check: the arcade stage still sends arcade_run_timed, but the guard around it was reworded. Looks like a stale check line; not tested by hand. | no |
| e | standard-pattern-check.ts | fail | 12 s | FAIL push: new deals carry pushRev 3 (got 4) | Likely stale stamp: Push deals carry pushRev 4, check expects 3. | no |
| e | deal-identity-check.ts@4/4 | fail | 70 s | FAIL rooms: 16 whole rooms identical to main (16 differ) | Whole rooms differ from origin/main; likely this batch's new stamps. Not confirmed. | listed there as fixed |
| e | arcade-room-schedule-check.ts@3/3 | fail | 0 s | error: rooms deal flipRev 16, not 13 | Likely stale stamp: rooms deal flipRev 16; scripts/x200/flip.ts expects 13. | no |
| f | arcade-tuning-a-check.ts | fail | 9 s | FAIL: 3 of 1407 Tuning A checks | 3 of 1402; only the summary read. Probably newer arcade stamps. Not confirmed. | no |
| f | arcade-tuning-c-check.ts | fail | 45 s | FAIL: 3 of 1865 checks failed: | 3 of 1865; only the summary read. Probably newer arcade stamps. Not confirmed. | no |
| f | codeword-check.ts | fail | 31 s | FAIL: 1 of 6686 Cryptogrid checks | 1 of 6686; only the summary read. Not confirmed. | no |
| f | pattern-overhaul-push-levels-check.ts | fail | 218 s | FAIL normal: pushRev 4 | Likely stale stamp: Push deals pushRev 4, so the live and Normal deals differ from the ones pinned. | no |
| f | skyline-overhaul-check.ts | fail | 23 s | FAIL: 1 of 1895 High Rise overhaul checks | 1 of 1895; only the summary read. Not confirmed. | listed there as fixed |
| f | sound-on-demand-check.ts | fail | 59 s | FAIL the intro's Ready waits for the game's sounds | The intro Ready button should wait for the game sounds (1 of 1414). Could be a real fault from the looks merges. Not confirmed. | no |
| f | wordhunt-levels-check.ts | fail | 2 s | AssertionError: hard 6101: a 6 × 6 board | Hard seed 6101 does not deal the 6 x 6 board the check expects. Not confirmed. | no |
| f | attention-redesign-ladder-check.ts@1/3 | fail | 258 s | FAIL maze: the elite reaches 200 on expert (0) no less often than on hard (0) | The elite bot never reaches 200 on Maze at hard or expert (0 and 0), and the check wants fewer on each harder level. Could mean those levels can't be finished for 200 in practice; needs a look. | no |
| g | arcade-review-fixes-check.ts | fail | 5 s | FAIL arcade-review-fixes-check: 1 failed, 97 passed | Hover HUD should name the gold stars it counts; likely the looks changed the HUD. Not confirmed. | still failing there |
| g | arcade-tuning-g1-check.ts | fail | 2 s | FAIL arcade-tuning-g1: 1 of 2098 checks failed | Likely stale stamp: Breaker demo stamps the check names are older than the dealt one. Not confirmed. | no |
| g | arcade-tuning-g2-check.ts | fail | 4 s | FAIL arcade-tuning-g2: 6 of 187892 checks failed | Likely stale stamp: rooms deal a newer beatRev (and stage sizes follow it). | no |
| g | attention-box-lines-check.ts | fail | 2 s | FAIL landing: the grade stores landed: "undefined", not "number" | The grade no longer stores landed or pts for the landing case. Cause not traced: a grading change the check predates, or a real fault. | no |
| g | attention-overhaul-check.ts | fail | 2 s | FAIL Double Take deals spotRev 5, not 4 | Likely stale stamp: Double Take deals spotRev 5 and Matchmaker pairRev 5, not 4. The "art that is not WebP" lines may be a separate looks change. | still failing there |
| g | attention-rework-check.ts | fail | 2 s | FAIL spotdiff: an overhaul demo is rejected | A Spot the Difference overhaul demo is rejected; likely spotRev 5. Not confirmed. | no |
| g | burst-small-check.ts | fail | 7 s | FAIL burst-small-check: 25 of 418 checks failed | Likely stale stamp: rooms deal burstRev 15 (Overcharge); check expects 14 or earlier. | no |
| g | cards-board-check.ts | fail | 3 s | FAIL cards-board-check: 40 of 17898 checks failed | Cards stamps have moved (40 of 17898); only the summary read. Not confirmed. | no |
| g | cards-board-overhaul-check.ts | fail | 1 s | FAIL the dealt stamps (freecellRev 6, tripeaksRev 4, pyramidRev 4, fiveHandsRev 4, mahjongRev 2) | Likely stale stamp: dealt Cards stamps differ from the list in the check. | no |
| g | cards-nov7-check.ts | fail | 4 s | FAIL cards-nov7-check: 3 of 39 checks failed | 3 of 39; likely the same Cards stamps. Not confirmed. | no |
| g | ci-shards-check.ts | fail | 3 s | FAIL theme-check.tsx: every part at most 40 draws (today 40–41 of 3234). Over: part 1/80 41, part 2/80 41, part 3/80 41, part 4/80 41, part 5/80 41, part 6/80 41, part 7/80 41, part 8/80 41, part 9/80 41, part 10/80 41,  [more] | theme-check parts take 40 to 41 draws, over the cap of 40. Fixed on a newer head (d90efbf28, theme-check in 88 parts). | no |
| g | cross-ladder-check.ts | fail | 45 s | FAIL LIVE_BANDS names crossRev 15, Normal's crossRev 13 play with Overcharge | Likely stale stamp: LIVE_BANDS line for crossRev. | no |
| g | d3-attention-ladder-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit; likely slowness here. Not confirmed. | no |
| g | d6-cards-levels-check.ts | fail | 20 s | FAIL freecell easy 0: freecellRev 6, an index into the level's D6 bank | Likely stale stamp: Free Cell deals freecellRev 6 with a bank index. | no |
| g | d6-strategy-levels-check.ts | fail | 84 s | FAIL inkbridge easy 0: inkRev 16, level easy | Likely stale stamp: Ink Bridge deals inkRev 16. | no |
| g | depth-wordhunt-check.ts | fail | 4 s | FAIL the help states the long words, the gold tile and the 200 maximum | Wordhunt help and intro score lines no longer name the gold tile and 200 as expected; wording changed or a real omission. Not confirmed. | no |
| g | desktop-buttons-check.tsx | fail | 2 s | FAIL desktop-buttons-check: 1 failed, 278 passed | 1 of 259; only the summary read. Not confirmed. | still failing there |
| g | economy-neutral-check.ts | fail | 0 s | FAIL no scoring, grading, replay, matchmaking or timing code imports an economy module: src/lib/duel/roomScoring.server.ts → src/lib/rated/rated.server.ts → src/lib/rated/ratingsAdapter.server.ts → src/lib/rated/rewards. [more] | Scoring code now imports economy and pass modules: roomScoring.server.ts -> rated.server.ts -> ratingsAdapter.server.ts -> rewards. Looks like a real rule break, not a stale check; worth reading first. | no |
| g | expansion-e2-check.ts | fail | 2 s | ✗ rooms deal beatRev 14 (beatRev 13's play with Overcharge; beatRev 12 and 11 before the ladder and the Retro overhaul, beatRev 10 before the scoring standard, beatRev 9 before the phone notes) | Likely stale stamp: rooms deal beatRev 14 and burstRev 14/15. | no |
| g | game-page-poster-check.tsx | fail | 4 s | FAIL every active game has its poster render (104 of 108); the others show their tile | 104 of 108 active games have a poster render; four show their tile. Missing art, likely from the looks or new games. Not confirmed. | still failing there |
| g | home-music-check.ts | fail | 5 s | FAIL the room lobby asks for lobby_loop | Source-text check: the room route still asks for lobby_loop (lines 1063 and 1067) but the condition before it changed. Looks like a stale check line; the sound was not heard. | no |
| g | hover-ladder-check.ts | fail | 25 s | FAIL LIVE_BANDS names hoverRev 13 (hoverRev 12's play with Overcharge) and its core line | Likely stale stamp: Hover is dealt on a newer hoverRev than 13. | no |
| g | hud-channel-check.ts | fail | 2 s | AssertionError: breaker: its HUD notes a main count ([]) | Breaker HUD notes no main count; likely the signed look removed its drawn text. Not confirmed. | still failing there |
| g | identity-screens-check.tsx | fail | 7 s | FAIL the 10 gems show locked, each with the stars it needs (Unlocks at 10 stars \| Unlocks at 20 stars \| Unlocks at 30 stars \| Unlocks at 50 stars \| Unlocks at 75 stars \| Unlocks at 100 stars \| Unlocks at 125 stars  [more] | The check expects a star total of 249 and set gem thresholds; likely the total moved with new games. Not confirmed. | no |
| g | journeys-fixes-check.tsx | fail | 2 s | FAIL the offline page reloads when the signal returns | The offline page does not reload when the signal returns. Could be a real fault. Not confirmed. | no |
| g | killer-sudoku-stage-check.tsx | fail | 2 s | FAIL easy: the frame's win mark plays the board's own finish | The win mark does not play the board's own finish on any level; likely the looks changed the finish. Could be real. Not confirmed. | no |
| g | logic-overhaul-1-check.tsx | fail | 3 s | FAIL Mosaic: a drag from an empty square fills the run (0 of 4) | requestAnimationFrame is not defined in the test harness: newer component code uses it. Likely the check needs a stub; the Mosaic and Box Six failures follow. | no |
| g | minefield-logic-check.ts | fail | 2 s | FAIL practice stamps name minesRev 3 (minesHoldRev=1 minesRev=9 puzzleScoreRev=3 speedPar=1) | Likely stale stamp: practice stamps name a newer minesRev and tenRev. | no |
| g | moments-decisions-check.ts | fail | 2 s | FAIL N176: src/components/async/AsyncRun.tsx has runOver={runMs !== null && arcadeEndedEarly(runMs)} | AsyncRun.tsx no longer has the exact source line the check looks for. | no |
| g | mp3-gapless-check.ts | fail | 4 s | mp3-gapless-check: FAIL (1 failures, 3800 passed) | 1 of 3801; only the summary read. Not confirmed. | no |
| g | number-depth-check.ts | fail | 4 s | FAIL number-depth-check: 1 of 15003 checks failed | 1 of 15003; only the summary read. Not confirmed. | still failing there |
| g | outpost-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 0 other process(es) that carried its token) | Killed at the 300 s limit; likely slowness here. Not confirmed. | no |
| g | overcharge-o3-check.ts | fail | 57 s | FAIL Moon Climb: LIVE_BANDS lists ricoRev 9 | Likely stale stamp: Moon Climb and Orbit moved to newer ricoRev and orbitRev. | no |
| g | overcharge-o4-check.ts | fail | 7 s | FAIL Pull!: the practice stamps follow (clayRev=15 puzzleScoreRev=3 speedPar=1) | Likely stale stamp: Pull! is dealt on clayRev 15. | no |
| g | pattern-logic-pictures-check.tsx | fail | 6 s | FAIL safe: Normal's tries drawn 3, dealt Infinity–Infinity | The check draws Safe's Normal row with 3 tries but finds no dealt try count at all (Infinity to Infinity), so its own deal lookup came back empty. Likely the check lagging a Safe stamp or field change; not traced. | no |
| g | pattern-overhaul-demos-check.ts | fail | 2 s | FAIL: flow: recorded on flowRev 3 | Likely stale stamp: the stored Link demo is on flowRev 3 and no longer fills the board. | no |
| g | pattern-overhaul-flow-check.ts | fail | 2 s | FAIL a new deal carries flowRev 3 (got 4) | Likely stale stamp: Link deals flowRev 4. | no |
| g | pattern-overhaul-unblock-check.ts | fail | 3 s | FAIL seed 11: the live deal is unblockRev 5, not 4 | Likely stale stamp: Gridlock deals unblockRev 5, check expects 4. | no |
| g | pattern-redesign-unblock-check.ts | fail | 124 s | pattern-redesign-unblock-check: FAIL (3 failures, 6485 passes) | 3 of 6488; likely unblockRev 5. Not confirmed. | no |
| g | reduced-motion-end-check.ts | fail | 0 s | FAIL src/components/puzzles/pattern/looks/skid.css: '.skid-fall' (skid-fall) ends on a hidden last frame (opacity 0 or scale 0) under reduced motion; hold it visible there (animation: none) or, if it is a pure effect, li [more] | Animations in the new Pattern looks (skid.css, blueprint.css and others) end hidden under reduced motion. Looks like a real fault from the looks merges; worth reading. | no |
| g | results-rows-check.tsx | fail | 0 s | FAIL the room's final round draws Scores are in, in the results layout (its shell and dropout banner) | Source-text check on the room route's final-round wiring, which the room changes reworded. Looks like a stale check line; not tested by hand. | no |
| g | room-read-order-check.ts | fail | 0 s | FAIL useDuel puts the room up in two places (1) | Source-text check: useDuel.ts now has one setDuel call where the check expects two ordered ones. Could be a refactor, or a lost guard on pushed room rows; needs a look. | no |
| g | room-settings-check.tsx | fail | 8 s | FAIL Sports alone at its cap deals Pull! (it is in the pool) | Rooms repeat Five Hands or Tri Peaks from the previous room though others are available, and Pull! is missing from a Sports room. Could be a real pool fault; worth reading. | no |
| g | score-row-other-check.tsx | fail | 1 s | FAIL the games with more than four parts all go through "Other" (3) | 1 of 506: the list of games with an "Other" chip differs. Not confirmed. | still failing there |
| g | scoring-audit-arcade-check.ts | fail | 11 s | ✗ cross: LIVE_BANDS reads crossRev 15 (got 18) | Likely stale stamp: crossRev 18, wavRev 19, burstRev 18, skylineRev 15 are dealt. | no |
| g | scoring-targets-check.ts | fail | 6 s | FAIL scoring-targets-check: 2 of 2769 checks failed | Minesweeper stamp read differs, and a goalpost button layout line; 2 of 2769. Not confirmed. | no |
| g | security-hardening-check.ts | fail | 5 s | FAIL 6: no module reads a window stand-in directly (src/puzzles/homerun.tsx, src/puzzles/downhill.tsx, src/puzzles/racing.tsx, src/puzzles/slipstream.tsx, src/puzzles/freekickV8Stage.tsx, src/lib/roundEnd/run.ts) | Play-screen files read a window stand-in directly, which the check forbids (the list has grown since the earlier heads). Possibly a real fault. | no |
| g | shop-tryon-check.tsx | fail | 10 s | FAIL a themed set's sheet lists every item (Frozen Lake) | A themed set sheet does not list every item (Frozen Lake). Not confirmed. | no |
| g | sports-demos-check.ts | fail | 2 s | FAIL curling: dealt on curlRev 7, the stamp rooms deal, so the demo rule plays it | The Curling demo scores 174 on replay but stored 200. Looks like a demo not re-recorded for a change, or a real fault; worth reading. | still failing there |
| g | stage-state-reload-check.tsx | fail | 3 s | FAIL no + to tap | No "+" button found, so the Exact draft cannot be made or restored; likely the Number look changed the keys. Not confirmed. | no |
| g | standard-logic-check.ts | fail | 5 s | FAIL sudoku finished slow: got 188, want 178 | Sudoku scores differ by a few points (188 v 178); likely the 120 s clock change. Not confirmed. | no |
| g | standard-number-check.ts | fail | 7 s | FAIL Exact slow: got 182, want 179 | Exact slow scores 182, expected 179; likely a clock change. Not confirmed. | no |
| g | strategy-overhaul-check.ts | fail | 10 s | ✗ Coral Pop's help explains the fast shot and the coral roots | Coral Pop's help text no longer has one of the three phrases the check looks for. The words sweep (#936) rewrote help lines; looks like a stale check line. | no |
| g | strikeout-levels-check.ts | fail | 2 s | AssertionError: easy 20967: the set meets the generator's rules at the level's starting letters | Easy seed 20967 breaks a generator rule for its starting letters. Not confirmed. | no |
| g | thumb-row-check.tsx | fail | 1 s | FAIL: thumb-row-check: 21 of 121 | 21 of 121 control-row checks fail; only the summary read. Likely the looks changed the rows. Not confirmed. | no |
| g | wavefront-wide-check.ts | fail | 45 s | ✗ LIVE_BANDS names wavRev 17 (19) | Likely stale stamp: wavRev 19 is dealt, check names 17. | no |
| g | word-levels-proof-check.ts | fail | 14 s | FAIL wordsmith hard: every dealt board reaches 200 at the human limits inside its clock (4100: 183 at 6.4 s; 4211: 192 at 6.5 s; 4285: 177 at 6.3 s; 4322: 189 at 7.5 s) | Some Hard/Expert Word boards do not reach 200 at the human limits; this breaks a standing rule if confirmed. Worth reading. | no |
| g | word-star-check.ts | fail | 10 s | FAIL wordsmith normal 5: rooms deal wordsmithRev 6, pinned 5 (7 / 5) | Likely stale stamp: Wordsmith deals wordsmithRev 6, pinned 5. | no |
| play1 | arcade-play-check.ts@1/5 | fail | 474 s | FAIL beat       runs  1 · ticks  937 · timer 75→60 s · frame 16.7 ms (baseline 16.7) · max step 0.0 px/tick | Tempo: play column ends at the screen bottom (want 16 px clear). Not confirmed. | no |
| play1 | arcade-device-bottom-check.ts@1/8 | fail | 251 s | FAIL hover (Hover): 1 problem(s) | Layout problems listed (Hover, Spacewalk), then stalled at 270 s; the stall is likely this machine, the layout lines are unconfirmed. | still failing there |
| play2 | arcade-play-check.ts@2/5 | fail | 488 s | FAIL burst      runs  2 · ticks  945 · timer 90→85 s · frame 16.8 ms (baseline 16.7) · max step 10.1 px/tick (ball0 at tick 123) | Arena shape differs from the world aspect (Fission, Meteor, Minefield) and Top Bins bottom gap; likely the looks layouts. Could be real; worth reading. | no |
| play2 | arcade-device-bottom-check.ts@2/8 | fail | 230 s | FAIL rally (Rally): 12 problem(s) | Rally: 12 layout problems as a phone home-screen app. Batch health lists this check as still failing. | still failing there |
| play3 | beat-hold-browser-check.tsx | fail | 40 s | TimeoutError: click: Timeout 30000ms exceeded. | No button named Box Six within 30 s on the screen the check opens. The name is still in gameNames.ts, so the screen changed (Games and tabs rebuild) or loaded slowly; not traced. | no |
| play3 | first-paint-check.ts | timeout | 300 s | FAIL practice reaction (Flash): did not run | Flash did not run before the time limit; likely slowness here. Not confirmed. | still failing there |
| play3 | arcade-play-check.ts@3/5 | fail | 453 s | FAIL cross      runs  1 · ticks  937 · timer 90→75 s · frame 16.7 ms (baseline 16.7) · max step 26.0 px/tick (walker at tick 36) | Spacewalk arena shape differs from its world aspect. Not confirmed. | no |
| play4 | safe-area-screens-check.tsx | fail | 344 s | FAIL room play header puzzle Box Six 2 of 7 414x896 iPhone 11 home-screen app: goal line at 48: want directly under the header | The goal line is not directly under the puzzle header (Box Six, Don't Break the Chain); likely the new looks moved it. Could be real. | no |
| play4 | arcade-play-check.ts@4/5 | fail | 464 s | FAIL rally      runs  2 · ticks  934 · timer 60→58 s · frame 16.8 ms (baseline 16.7) · max step 4.9 px/tick (ball at tick 169) | Rally: play column ends at the screen bottom (want 16 px clear), like Tempo and Top Bins. Could be a real layout fault; not confirmed. | no |
| play5 | arcade-lowend-check.ts | fail | 110 s | FAIL: arcade low-end: 1 problem(s) | A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. | no |
| play6 | desktop-no-cut-check.ts@1/2 | fail | 116 s | FAIL practice round, sudoku: could not be drawn: waitFor: Timeout 20000ms exceeded. | The practice Box Six (sudoku) round did not draw within 20 s on a computer-size screen, so it could not be judged. A page wait, possibly this machine or the same Box Six screen change as beat-hold; not traced. | no |
| play7 | bottom-clearance-check.ts@2/8 | fail | 310 s | FAIL tilegrid (Interlock): 1 problem(s) | Spacewalk lists layout problems (may be real); Interlock is a 90 s page wait. Not confirmed. | no |
| play7 | arcade-device-bottom-check.ts@6/8 | fail | 116 s | FAIL: 1 problem(s) (0/0 games measured) | Snake again: a 90 s page wait in the home-screen app (reduced effects). Worth running alone to see if it is real. | still failing there |
| play7 | arcade-room-practice-check.ts@2/3 | fail | 162 s | FAIL: 24 problems | 24 problems; only the summary read. Not confirmed. | no |
| play8 | bottom-clearance-check.ts@3/8 | fail | 314 s | FAIL wordslide (Slider): 1 problem(s) | Slider and Crowns: A page wait ran out at 90 s; likely slowness here, but the same game failing again would point to a real fault. Not confirmed. | no |
| play8 | arcade-device-bottom-check.ts@7/8 | fail | 117 s | FAIL: 1 problem(s) (0/0 games measured) | Snake again: a 90 s page wait in the home-screen app (reduced effects). Worth running alone to see if it is real. | still failing there |
| play8 | arcade-room-practice-check.ts@3/3 | fail | 172 s | FAIL: 12 problems | 24 problems; only the summary read. Not confirmed. | no |
| play9 | bottom-clearance-check.ts@4/8 | fail | 314 s | FAIL balance (Counterweight): 1 problem(s) | Fission lists 26 layout problems (may be real); Counterweight and Swapword also listed. Not confirmed. | no |
| play9 | arcade-device-bottom-check.ts@8/8 | fail | 116 s | FAIL: 1 problem(s) (0/0 games measured) | Snake again: a 90 s page wait in the home-screen app (reduced effects). Worth running alone to see if it is real. | still failing there |
| play10 | bottom-clearance-check.ts@5/8 | fail | 290 s | FAIL target (Exact): 1 problem(s) | Exact: A page wait ran out at 90 s; likely slowness here. Not confirmed. | no |
| play10 | arcade-device-bottom-check.ts@3/8 | fail | 247 s | FAIL skyline (High Rise): 1 problem(s) | High Rise and Fission layout problems listed, then stalled at 270 s (likely this machine). | still failing there |
| play10 | countdown-preview-check.ts@1/2 | fail | 132 s | FAIL downhill: one still screen, the drawn one gone (0, 0) | Downhill behind the countdown: the check finds neither the still screen nor the drawn board (0, 0). Could be a real missing preview or the check missing the new Downhill screen; needs a look. | no |
| play11 | bottom-clearance-check.ts@6/8 | fail | 293 s | FAIL numhunt (Ascend): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no |
| play11 | arcade-fill-check.ts@1/3 | fail | 268 s | FAIL hover (Hover): 1 problem(s) | Killed at the time limit after 90 s page waits and listed layout problems; likely slowness, layout lines unconfirmed. | no |
| play12 | bottom-clearance-check.ts@7/8 | fail | 302 s | FAIL spotdiff (Double Take): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no |
| play12 | arcade-fill-check.ts@2/3 | fail | 266 s | FAIL breaker (Breaker): 1 problem(s) | Killed at the time limit after a 90 s page wait; likely slowness here. Not confirmed. | no |
| play13 | celebrations-check.tsx | fail | 204 s | FAIL: 4 of 92 browser checks failed | 1 of 91 browser checks; only the summary read. Not confirmed. | no |
| play13 | bottom-clearance-check.ts@8/8 | fail | 295 s | FAIL wordhunt (Forage): 1 problem(s) | Lists layout problems (may be real) besides a 90 s page wait that is likely slowness here. Not confirmed. | no |
| play13 | arcade-fill-check.ts@3/3 | fail | 261 s | FAIL rally (Rally): 1 problem(s) | Killed at the time limit after 90 s page waits; likely slowness here. Not confirmed. | no |
| play14 | desktop-geometry-check.tsx | fail | 227 s | FAIL tilt live 1366x768 DPR 1: canvas backing store 280px wide for 400px CSS at DPR 1 (want 400) | Tilt's live canvas is drawn at a lower resolution than it is shown on computer screens (for example 280 px for 400 px). Looks like a real fault, the same family as desktop-layout-check found earlier. | listed there as fixed |
| play14 | room-extras-check.ts | fail | 184 s | FAIL ping puzzle Box Six, 2 players, iphone11-app: ping overlaps play area ({"x":4,"y":100,"w":406,"h":705,"what":"play area"}) | The ping button overlaps the play area in the home-screen app (Box Six, Double Take). Could be a real layout fault; worth reading. | no |
| play14 | countdown-preview-check.ts@2/2 | fail | 133 s | FAIL minigolf: one still screen, the drawn one gone (0, 0) | Mini Golf behind the countdown: the check finds neither the still screen nor the drawn board (0, 0). Same pattern as Downhill in the other half; needs a look. | no |
| play15 | app-shell-check.ts | fail | 116 s | 59155 \|   if (error.error.name === "TimeoutError") | Playwright threw a timeout while reading a value; likely slowness here. Not confirmed. | still failing there |
| play15 | fission-repeat-check.ts | fail | 37 s | FAIL: 3 problems | 3 problems; only the summary read. Not confirmed. | no |
| play15 | arcade-room-practice-check.ts@1/3 | fail | 166 s | FAIL: 24 problems | 24 problems; only the summary read. Not confirmed. | no |
| play15 | practice-flow-check.ts@1/5 | fail | 218 s | FAIL loader 375x667: waitForSelector: Timeout 30000ms exceeded. Call log:   - waiting for locator('[data-practice-game="maze"] button, [data-personal-game="maze"] button') | Practice's Maze button never appeared within 30 s. The same wait fails in five parts of practice-flow-check, so it is consistent, not a one-off slow load: either Practice's list changed and the check lags, or the list does not load. Worth a look on a phone. | no |
| play15 | practice-flow-check.ts@4/5 | fail | 262 s | FAIL memory 375x667: waitForSelector: Timeout 30000ms exceeded. Call log:   - waiting for locator('[data-practice-game="maze"] button, [data-personal-game="maze"] button') | Practice's Maze button never appeared within 30 s. The same wait fails in five parts of practice-flow-check, so it is consistent, not a one-off slow load: either Practice's list changed and the check lags, or the list does not load. Worth a look on a phone. | no |
| play17 | goal-line-check.ts@1/3 | fail | 112 s | FAIL lightup 320x568: no goal line drawn | Same Lamplighter missing goal line. | listed there as fixed |
| play17 | goal-line-check.ts@2/3 | fail | 112 s | FAIL lightup 320x568: no goal line drawn | Same Lamplighter missing goal line. | listed there as fixed |
| play17 | goal-line-check.ts@3/3 | fail | 113 s | FAIL lightup 320x568: no goal line drawn | Same Lamplighter missing goal line. | listed there as fixed |
| play17 | practice-flow-check.ts@3/5 | fail | 198 s | FAIL back 375x667: waitForSelector: Timeout 30000ms exceeded. Call log:   - waiting for locator('[data-practice-game="maze"] button, [data-personal-game="maze"] button') | Practice's Maze button never appeared within 30 s. The same wait fails in five parts of practice-flow-check, so it is consistent, not a one-off slow load: either Practice's list changed and the check lags, or the list does not load. Worth a look on a phone. | no |
| play18 | demo-intro-check.ts@1/6 | fail | 186 s | FAIL Lookout (wordsearch): waitForSelector: Timeout 60000ms exceeded. | Lookout's intro did not reach the awaited element within 60 s (1 of 18 intros). Possibly this machine, or Lookout's demo; not traced. | no |
| play19 | arcade-device-bottom-check.ts@4/8 | fail | 240 s | FAIL bintoss (Swish): 1 problem(s) | Swish, Tempo, Wavefront layout problems listed, with a 90 s page wait. Not confirmed. | still failing there |
| play20 | offline-check.ts | fail | 178 s | FAIL offline storage under 64 MB: 90.5 MB | Offline storage is 83.4 MB, over the 64 MB limit; this one is a measured size, so likely real (new looks art). Also a 90 s page wait. Worth reading. | still failing there |
| play20 | arcade-device-bottom-check.ts@5/8 | fail | 255 s | FAIL bullseye (Flightpath): 1 problem(s) | Flightpath: a 90 s page wait; likely slowness here. Not confirmed. | still failing there |
| play20 | number-demos-check.ts@2/2 | fail | 92 s | FAIL kakuro: the intro's demo never submitted | The Kakuro intro demo never submits. Not confirmed. | no |
| play20 | practice-flow-check.ts@2/5 | fail | 208 s | FAIL grade 390x844: waitForSelector: Timeout 30000ms exceeded. Call log:   - waiting for locator('[data-practice-game="maze"] button, [data-personal-game="maze"] button') | Practice's Maze button never appeared within 30 s. The same wait fails in five parts of practice-flow-check, so it is consistent, not a one-off slow load: either Practice's list changed and the check lags, or the list does not load. Worth a look on a phone. | no |
| play20 | practice-flow-check.ts@5/5 | fail | 172 s | FAIL stale 390x844: waitForSelector: Timeout 30000ms exceeded. Call log:   - waiting for locator('[data-practice-game="maze"] button, [data-personal-game="maze"] button') | Practice's Maze button never appeared within 30 s. The same wait fails in five parts of practice-flow-check, so it is consistent, not a one-off slow load: either Practice's list changed and the check lags, or the list does not load. Worth a look on a phone. | no |
| play21 | cards-offline-stamps-check.ts | fail | 2 s | AssertionError: Expected values to be strictly equal: | A strictEqual on Cards offline stamps; likely newer Cards stamps. Not confirmed. | no |
| play21 | landscape-check.ts | fail | 1 s | AssertionError: Meteor's turned frames drew text to check | Meteor turned sideways draws no text to check; likely the signed look removed it. Not confirmed. | listed there as fixed |
| play21 | moments-intro-check.ts | fail | 159 s | FAIL swerve at 375×667: squeezed to 230 px the chips stay on one line (1), none of the 4 drops its word (the text shrinks to fit) | Intro layout: Swerve's chips drop no word, Vertigo's demo box is too short, and Box Six's framed demo leaves a 28 px empty band. Real layout differences from the check's limits. | still failing there |
| play21 | reveal-beat-check.ts | fail | 50 s | FAIL Box Six 390x844: the settled board is main's size ({"w":324,"h":324,"rMin":7.5600000000000005}, main {"sw":358,"sh":576,"w":328,"h":328,"boards":1,"rMin":7.14,"rMax":7.42}) | Box Six settled board is 324 px against main's 328 (1 of 3781). Not confirmed. | no |
| play21 | staged-demos-check.ts | fail | 3 s | FAIL wordhunt: recorded on puzzleScoreRev=3 speedPar=1 wordHuntRev=7, rooms deal puzzleScoreRev=3 speedPar=1 wordHuntRev=8 | Stale demo: Word Hunt's intro demo was recorded on wordHuntRev 7 and rooms now deal 8, so the intro refuses it. Looks like a real fault for players (Word Hunt's intro has no demo) until it is re-recorded. | no |
| play21 | three-switch-check.ts | fail | 315 s | error: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5196/practice?game=tilt | Tilt never rendered and the dev server then refused connections; likely no 3D graphics or slowness here. Not confirmed. | no |
| play22 | desktop-fairness-check.ts | fail | 156 s | FAIL: desktop fairness: 6 problem(s) | 6 problems; only the summary read. Not confirmed. | still failing there |
| play22 | desktop-layout-check.ts@1/3 | fail | 543 s | FAIL Swish (bintoss, tall) 1440x900: canvas 296px wide for 424px CSS at pixel ratio 1 | Game canvases are drawn at lower resolution than their CSS size on desktop, and Cue Ball takes the tall layout, not rotate. Looks like a real fault; worth reading. | still failing there |
| play22 | arena-world-check.ts@1/4 | fail | 263 s | FAIL: arena-world-check (part 1/4): 5 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there |
| play23 | desktop-layout-check.ts@2/3 | fail | 261 s | FAIL Flightpath (bullseye, tall) 1440x900: canvas 296px wide for 424px CSS at pixel ratio 1 | Same desktop canvas size fault on other games. | still failing there |
| play23 | desktop-layout-check.ts@3/3 | fail | 269 s | FAIL Bomb Defusal (bomb, wide) 1440x900: canvas 537px wide for 460px CSS at pixel ratio 1 | Same desktop canvas size fault; Cue Ball takes the tall layout, not rotate. | still failing there |
| play23 | arena-world-check.ts@2/4 | fail | 227 s | FAIL: arena-world-check (part 2/4): 7 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there |
| play24 | arcade-play-desktop-check.ts@1/2 | fail | 662 s | FAIL racing     runs  0 · ticks  863 · timer NaN→NaN s · frame 19.2 ms (baseline 16.7) · max step 0.0 px/tick | Two things. Touchdown: small canvases are drawn below their shown size on desktop (41px for 62px), which looks like a real fault like Tilt's. Racing and Vertigo: frames of 19.2 and 19.4 ms against an 18.3 ms limit, probably this container having no graphics card; check on the laptop. | no |
| play24 | arena-world-check.ts@3/4 | fail | 222 s | FAIL: arena-world-check (part 3/4): 3 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there |
| play25 | arcade-play-desktop-check.ts@2/2 | fail | 746 s | FAIL downhill   runs  0 · ticks  847 · timer NaN→NaN s · frame 18.5 ms (baseline —) · max step 0.0 px/tick | Downhill 45.9 ms a frame and no runs recorded. Slow frames are likely this machine; no runs is worth a look. | no |
| play25 | arena-world-check.ts@4/4 | fail | 259 s | FAIL: arena-world-check (part 4/4): 1 problem(s) | 2 problems; only the summary read. Not confirmed. | still failing there |
| play26 | account-flow-check.ts | fail | 196 s | FAIL 1. sign-up: threw waitForFunction: Timeout 60000ms exceeded. \|     at <anonymous> (/home/user/bbd-suite/scripts/account-flow-check.ts:168:16) \|     at <anonymous> (/home/user/bbd-suite/scripts/account-flow-check.t [more] | The dev server stopped answering (connection refused) partway; likely this machine. Not confirmed. | no |
| play26 | chat-report-check.ts | fail | 244 s | FAIL 375x667: threw waitForFunction: Timeout 120000ms exceeded. \|     at flow (/home/user/bbd-suite/scripts/chat-report-check.ts:166:9) \|     at async section (/home/user/bbd-suite/scripts/chat-report-check.ts:42:11) | A 120 s page wait ran out; likely slowness here. Not confirmed. | no |
| play26 | pattern-overhaul-iceslide-levels-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 6 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | no |
| play26 | pattern-redesign-gravity-browser-check.ts | timeout | 300 s | [run-checks] killed after 300000ms timeout (the check's process group and 3 other process(es) that carried its token) | Killed at the time limit; likely slowness here. Not confirmed. | no |
| play26 | three-tilt-browser-check.ts | fail | 319 s | error: goto: net::ERR_CONNECTION_REFUSED at http://127.0.0.1:5192/practice?game=tilt | Tilt never rendered and the dev server then refused connections; likely no 3D graphics or slowness here. Not confirmed. | no |
| play28 | puzzle-frame-check.ts | fail | 239 s | FAIL: puzzle-frame-check: 28 problem(s) | 29 problems; only the summary read. Not confirmed. | still failing there |
| play28 | small-text-check.ts | fail | 152 s | FAIL small-text-check: 2 problem(s) in 602 texts | Matchmaker reveal: 30 s page waits; likely slowness here. Not confirmed. | no |
| play29 | answer-board-size-check.ts | fail | 889 s | FAIL tilegrid 375x667: answer board below 280.29×280.29 (board 0×0, stage 343×504, main board 280.29×280.29 r 5.395–5.395, stage 343×427) | Only dev-server log lines read, including Minesweeper client/server desync messages; worth reading. Not confirmed. | still failing there |
| play-page-1 | hud-contrast-check.ts | fail | 204 s | FAIL hud-contrast-check: 1 problem(s) in 2 texts | 1 contrast problem in 2 texts; only the summary read. Not confirmed. | no |
| play-theme-1 | theme-check.tsx@25/80 | fail | 294 s | FAIL journeys: game page, the deal failed (414x896 home-screen app): 1 problem(s), first: click: Timeout 30000ms exceeded. | The 'deal failed' screen: the Play button could not be clicked within 30 s. It fails in both the dark and light themes, so it is consistent; cause not traced. | no |
| play-theme-1 | theme-check.tsx@57/80 | fail | 265 s | FAIL light: speed: game page at Expert, reaction (414x896 home-screen app): 1 problem(s), first: waitFor: Timeout 20000ms exceeded. | Reaction's game page at Expert: a wait ran out after 20 s. It has now failed at two sizes in this pass and another in the first attempt, so not just slowness; cause not traced. | no |
| play-theme-1 | theme-check.tsx@65/80 | fail | 240 s | FAIL identity: lobby, 10 players with cards (desktop 1920x1080): 1 problem(s), first: contrast 1.00:1 under 4.5 for "Me with a long name" <span.jzcard-fit.jzcard-chip-name.jz-name> (rgba(0, 0, 0, 0.000)) | The lobby name wears a painted (gradient) style, so its text colour is see-through. The check only measures painted names inside '.pcard', and this chip is '.jzcard-chip', so it reads 1.00:1. Likely an out-of-date selector in the check, not an unreadable name; confirm on screen. | no |
| play-theme-2 | theme-check.tsx@26/80 | fail | 251 s | FAIL identity: lobby, 10 players with cards (414x896 home-screen app): 1 problem(s), first: contrast 1.00:1 under 4.5 for "Me with a long name" <span.jzcard-fit.jzcard-chip-name.jz-name> (rgba(0, 0, 0, 0.000)) | The lobby name wears a painted (gradient) style, so its text colour is see-through. The check only measures painted names inside '.pcard', and this chip is '.jzcard-chip', so it reads 1.00:1. Likely an out-of-date selector in the check, not an unreadable name; confirm on screen. | no |
| play-theme-3 | theme-check.tsx@27/80 | fail | 262 s | FAIL speed: game page at Expert, reaction (414x896 home-screen app): 1 problem(s), first: waitFor: Timeout 20000ms exceeded. | Reaction's game page at Expert: a wait ran out after 20 s. It has now failed at two sizes in this pass and another in the first attempt, so not just slowness; cause not traced. | no |
| play-theme-3 | theme-check.tsx@35/80 | fail | 270 s | FAIL light: journeys: game page, the deal failed (414x896 home-screen app): 1 problem(s), first: click: Timeout 30000ms exceeded. | The 'deal failed' screen: the Play button could not be clicked within 30 s. It fails in both the dark and light themes, so it is consistent; cause not traced. | no |
| play-theme-6 | theme-check.tsx@62/80 | fail | 255 s | FAIL identity: lobby, 10 players with cards (390x844): 1 problem(s), first: contrast 1.00:1 under 4.5 for "Me with a long name" <span.jzcard-fit.jzcard-chip-name.jz-name> (rgba(0, 0, 0, 0.000)) | The lobby name wears a painted (gradient) style, so its text colour is see-through. The check only measures painted names inside '.pcard', and this chip is '.jzcard-chip', so it reads 1.00:1. Likely an out-of-date selector in the check, not an unreadable name; confirm on screen. | no |
| play-theme-6 | theme-check.tsx@70/80 | fail | 253 s | FAIL light: identity: lobby, 10 players with cards (414x896 home-screen app): 1 problem(s), first: contrast 1.00:1 under 4.5 for "Me with a long name" <span.jzcard-fit.jzcard-chip-name.jz-name> (rgba(0, 0, 0, 0.000)) | The lobby name wears a painted (gradient) style, so its text colour is see-through. The check only measures painted names inside '.pcard', and this chip is '.jzcard-chip', so it reads 1.00:1. Likely an out-of-date selector in the check, not an unreadable name; confirm on screen. | no |
| play-theme-6 | theme-check.tsx@78/80 | fail | 267 s | FAIL light: lobby, dealing the rounds (host) (414x896 home-screen app): 19 problem(s), first: contrast 1.01:1 under 4.5 for "Lobby" <h1.rl-title> (rgba(11, 16, 32, 1.000)) | Light theme, host's lobby while the rounds are dealt (414x896): 19 texts, the dark 'Lobby' title first, measure 1.01:1, as if dark text sat on a dark screen. It failed the same way in the first attempt at an earlier head, so it repeats. Likely a real light-theme fault or a dark overlay during dealing; look at it on screen. | no |
| play-theme-7 | theme-check.tsx@15/80 | fail | 253 s | FAIL lobby, dealing the rounds (host) (tablet 820x1180): 1 problem(s), first: contrast 4.17:1 under 4.5 for "Guest" <span.rs-sub.jz-text-caption.leading-tight> (rgba(143, 155, 191, 1.000)) | Host's lobby while rounds are dealt (tablet 820x1180): the 'Guest' line measures 4.17:1 against 4.5. Same screen family as the light-theme dealing failures, possibly the dealing overlay dimming the text; look at it on screen. | no |
| play-theme-7 | theme-check.tsx@63/80 | fail | 240 s | FAIL identity: lobby, 10 players with cards (tablet 820x1180): 1 problem(s), first: contrast 1.00:1 under 4.5 for "Me with a long name" <span.jzcard-fit.jzcard-chip-name.jz-name> (rgba(0, 0, 0, 0.000)) | The lobby name wears a painted (gradient) style, so its text colour is see-through. The check only measures painted names inside '.pcard', and this chip is '.jzcard-chip', so it reads 1.00:1. Likely an out-of-date selector in the check, not an unreadable name; confirm on screen. | no |
| play-theme-7 | theme-check.tsx@79/80 | fail | 245 s | FAIL light: lobby, dealing the rounds (guest) (414x896 home-screen app): 19 problem(s), first: contrast 1.01:1 under 4.5 for "Lobby" <h1.rl-title> (rgba(11, 16, 32, 1.000)) | Light theme, guest's lobby while rounds are dealt (414x896): 19 texts measure 1.01:1, the dark 'Lobby' title first. The host's version fails the same way, so this repeats: likely a real light-theme fault or a dark overlay during dealing. Look at it on screen. | no |
| play-theme-8 | theme-check.tsx@64/80 | fail | 258 s | FAIL identity: lobby, 10 players with cards (desktop 1366x768): 1 problem(s), first: contrast 1.00:1 under 4.5 for "Me with a long name" <span.jzcard-fit.jzcard-chip-name.jz-name> (rgba(0, 0, 0, 0.000)) | The lobby name wears a painted (gradient) style, so its text colour is see-through. The check only measures painted names inside '.pcard', and this chip is '.jzcard-chip', so it reads 1.00:1. Likely an out-of-date selector in the check, not an unreadable name; confirm on screen. | no |
| play-nowrap-1 | no-wrap-check.tsx@82/108 | fail | 201 s | FAIL challenge a friend: room reveal, every answer in (414x896 home-screen app): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no |
| play-nowrap-1 | no-wrap-check.tsx@91/108 | fail | 254 s | FAIL results 4.4: final round reveal, 10 players (414x896 home-screen app): 1 problem(s), first: no single-line text found to judge | Final round reveal with 10 players: the check found no single-line text at all to judge, as if the screen had not drawn. It fails at several sizes, so it repeats; cause not traced. | no |
| play-nowrap-2 | no-wrap-check.tsx@47/108 | fail | 212 s | FAIL speed: game page at Expert, reaction (414x896 home-screen app): 1 problem(s), first: waitFor: Timeout 20000ms exceeded. | Reaction's game page at Expert: a wait ran out after 20 s. It has now failed at two sizes in this pass and another in the first attempt, so not just slowness; cause not traced. | no |
| play-nowrap-2 | no-wrap-check.tsx@83/108 | fail | 201 s | FAIL challenge a friend light: room reveal, every answer in (414x896 home-screen app): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no |
| play-nowrap-4 | no-wrap-check.tsx@4/108 | fail | 237 s | FAIL results 4.4: final round reveal, 10 players (375x667): 1 problem(s), first: no single-line text found to judge | Final round reveal with 10 players: the check found no single-line text at all to judge, as if the screen had not drawn. It fails at several sizes, so it repeats; cause not traced. | no |
| play-nowrap-4 | no-wrap-check.tsx@13/108 | fail | 234 s | FAIL challenge a friend: room reveal, every answer in (390x844): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no |
| play-nowrap-4 | no-wrap-check.tsx@49/108 | fail | 243 s | FAIL journeys: game page, the deal failed (414x896 home-screen app): 1 problem(s), first: click: Timeout 30000ms exceeded. | The 'deal failed' screen: the Play button could not be clicked within 30 s. It fails in both the dark and light themes, so it is consistent; cause not traced. | no |
| play-nowrap-4 | no-wrap-check.tsx@103/108 | fail | 200 s | FAIL challenge a friend: room reveal, every answer in (375x667): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no |
| play-nowrap-5 | no-wrap-check.tsx@5/108 | fail | 212 s | FAIL results 4.4: final round reveal, 10 players (tablet 820x1180): 1 problem(s), first: no single-line text found to judge | Final round reveal with 10 players: the check found no single-line text at all to judge, as if the screen had not drawn. It fails at several sizes, so it repeats; cause not traced. | no |
| play-nowrap-5 | no-wrap-check.tsx@68/108 | fail | 210 s | FAIL speed: game page at Expert, reaction (375x667): 1 problem(s), first: waitFor: Timeout 20000ms exceeded. | Reaction's game page at Expert: a wait ran out after 20 s. It has now failed at two sizes in this pass and another in the first attempt, so not just slowness; cause not traced. | no |
| play-nowrap-5 | no-wrap-check.tsx@104/108 | fail | 221 s | FAIL challenge a friend light: room reveal, every answer in (375x667): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no |
| play-nowrap-6 | no-wrap-check.tsx@51/108 | fail | 234 s | FAIL room moments: prepare, 16 players (desktop 1920x1080): 1 problem(s), first: no single-line text found to judge | Room 'prepare' screen with 16 players (desktop 1920x1080): the check found no single-line text to judge, though the same screen passed on a tablet. Either it had not drawn or it has none at this size; cause not traced. | no |
| play-nowrap-7 | no-wrap-check.tsx@70/108 | fail | 256 s | FAIL journeys: game page, the deal failed (375x667): 1 problem(s), first: click: Timeout 30000ms exceeded. | The 'deal failed' screen: the Play button could not be clicked within 30 s. It fails in both the dark and light themes, so it is consistent; cause not traced. | no |
| play-nowrap-8 | no-wrap-check.tsx@17/108 | fail | 230 s | FAIL challenge a friend light: room reveal, every answer in (390x844): 2 problem(s), first: "Challenge" is cut off by <span.challenge-friend-label> (73px of text in 1px) | At phone widths the 'Challenge' label is deliberately hidden to a 1px screen-reader-only box (reveal-strip.css), and the check counts it as cut text. No player sees cut text; likely the check needs to skip hidden labels (or the label hidden another way). | no |
| play-nowrap-8 | no-wrap-check.tsx@89/108 | fail | 238 s | FAIL speed: game page at Expert, reaction (desktop 1440x900): 1 problem(s), first: waitFor: Timeout 20000ms exceeded. | Reaction's game page at Expert: a wait ran out after 20 s. It has now failed at two sizes in this pass and another in the first attempt, so not just slowness; cause not traced. | no |

## Ten slowest checks

| Check | Part | Result | Time |
| --- | --- | --- | --- |
| answer-board-size-check.ts | play29 | fail | 889 s |
| arcade-play-desktop-check.ts@2/2 | play25 | fail | 746 s |
| arcade-play-desktop-check.ts@1/2 | play24 | fail | 662 s |
| desktop-layout-check.ts@1/3 | play22 | fail | 543 s |
| arcade-play-check.ts@2/5 | play2 | fail | 488 s |
| standard-live-check.ts | play9 | pass | 488 s |
| arcade-play-check.ts@5/5 | play5 | pass | 481 s |
| arcade-play-check.ts@1/5 | play1 | fail | 474 s |
| arcade-play-check.ts@4/5 | play4 | fail | 464 s |
| arcade-play-check.ts@3/5 | play3 | fail | 453 s |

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

### e (finished, 116 entries, 33.9 min)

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
| ink-x200-check.ts | pass | 68.4 s |
| leaderboards-around-check.ts | pass | 6.1 s |
| leaderboards-around-ui-check.tsx | pass | 6.2 s |
| leaderboards-check.ts | pass | 39.8 s |
| leaderboards-daily-around-check.ts | pass | 13.0 s |
| leaderboards-daily-around-ui-check.tsx | pass | 6.6 s |
| leaderboards-ui-check.tsx | pass | 2.8 s |
| live-channel-check.ts | pass | 12.5 s |
| live-reactions-check.tsx | pass | 5.3 s |
| migrations-check.ts | pass | 11.2 s |
| moderation-check.ts | pass | 11.0 s |
| moderation-ui-check.tsx | pass | 1.8 s |
| moon-blockzone-check.ts | pass | 24.5 s |
| network-key-check.ts | pass | 2.9 s |
| number-batch-check.ts | pass | 11.5 s |
| ops-watch-check.ts | pass | 2.9 s |
| orbit-expand-check.ts | pass | 25.7 s |
| orbit-outside-belt-check.ts | pass | 24.5 s |
| partial-credit-check.ts | pass | 22.3 s |
| pass-check.ts | pass | 11.3 s |
| pattern-demos-check.ts | pass | 5.8 s |
| pattern-logic-oct14-check.ts | fail | 2.0 s |
| pattern-overhaul-gravity-check.ts | pass | 9.3 s |
| pattern-overhaul-iceslide-check.ts | fail | 7.8 s |
| plus-check.ts | fail | 6.1 s |
| practice-challenges-check.ts | fail | 5.8 s |
| practice-progress-check.ts | pass | 6.1 s |
| presentation-geometry-check.tsx | fail | 0.5 s |
| progress-cache-check.ts | pass | 0.2 s |
| public-ids-check.ts | pass | 6.1 s |
| push-notifications-check.ts | pass | 4.8 s |
| push-testers-check.tsx | pass | 3.7 s |
| puzzle-batch-nov-check.ts | pass | 26.2 s |
| rated-matchmaking-check.ts | pass | 0.2 s |
| rated-multi-server-check.ts | pass | 7.6 s |
| rated-server-check.ts | pass | 13.7 s |
| rated-week-change-check.ts | pass | 3.5 s |
| rated-win-count-check.ts | pass | 3.5 s |
| ratings-check.ts | pass | 13.7 s |
| reliability-async-check.ts | pass | 10.5 s |
| reliability-economy-check.ts | pass | 8.3 s |
| reliability-rated-check.ts | pass | 8.8 s |
| reliability-rooms-check.ts | pass | 9.3 s |
| replay-flow-check.tsx | pass | 2.8 s |
| reveal-score-check.tsx | pass | 31.5 s |
| rival-line-check.tsx | pass | 4.0 s |
| room-figures-check.ts | pass | 26.1 s |
| room-start-check.ts | pass | 5.2 s |
| room-veto-check.ts | pass | 8.8 s |
| round-engine-parity-check.ts | fail | 38.6 s |
| round-release-check.ts | pass | 6.9 s |
| security-rooms-check.ts | pass | 8.9 s |
| security-trials-check.ts | fail | 3.6 s |
| server-functions-check.ts | pass | 10.8 s |
| server-input-check.ts | pass | 7.0 s |
| skins-db-check.ts | pass | 6.3 s |
| speed-oct14-check.ts | pass | 9.6 s |
| standard-pattern-check.ts | fail | 12.1 s |
| tendrop-check.ts | pass | 1.8 s |
| tilt-expand-check.ts | pass | 20.5 s |
| tournament-events-check.ts | pass | 4.0 s |
| tournament-events-server-check.ts | pass | 17.1 s |
| tournament-plates-check.tsx | pass | 4.6 s |
| tournaments-check.ts | pass | 22.4 s |
| tournaments-screens-check.tsx | pass | 1.0 s |
| trail-check.ts | pass | 10.3 s |
| tv-check.tsx | pass | 6.5 s |
| voice-cues-check.ts | pass | 265.3 s |
| voice-lines-check.ts | pass | 16.1 s |
| word-polish-check.ts | pass | 0.4 s |
| wordfall-check.ts | pass | 5.8 s |
| arcade-self-replay-check.ts@4/4 | pass | 278.0 s |
| sports-gameplay-check.ts@3/3 | pass | 5.9 s |
| sports-controls-check.ts@1/4 | pass | 84.3 s |
| sports-controls-check.ts@2/4 | pass | 26.7 s |
| sports-controls-check.ts@3/4 | pass | 22.6 s |
| sports-controls-check.ts@4/4 | pass | 3.7 s |
| deal-identity-check.ts@4/4 | fail | 70.5 s |
| arcade-room-schedule-check.ts@3/3 | fail | 0.3 s |
| puzzle-bank-check.ts@4/4 | pass | 58.7 s |
| orbit-fuel-check.ts@2/3 | pass | 7.0 s |
| freekick-check.ts@2/4 | pass | 4.7 s |
| cards-check.ts@2/8 | pass | 1.5 s |
| number-levels-ladder-check.ts@3/3 | pass | 81.2 s |
| daily-tournaments-play-check.ts@3/4 | pass | 21.1 s |

### f (finished, 46 entries, 31.9 min)

| Check | Result | Time |
| --- | --- | --- |
| analytics-events-check.ts | pass | 10.7 s |
| arcade-batch4-check.ts | pass | 21.7 s |
| arcade-phone-notes-check.ts | pass | 36.6 s |
| arcade-tuning-a-check.ts | fail | 8.9 s |
| arcade-tuning-c-check.ts | fail | 45.5 s |
| bintoss-standard-check.ts | pass | 42.1 s |
| bubble-standard-check.ts | pass | 10.5 s |
| chain-time-check.ts | pass | 1.8 s |
| challenge-check.ts | pass | 42.4 s |
| codeword-check.ts | fail | 30.6 s |
| cross-x200-check.ts | pass | 42.7 s |
| fillomino-check.ts | pass | 45.3 s |
| flip-overhaul-check.ts | pass | 76.0 s |
| flip-x200-check.ts | pass | 35.8 s |
| matchup-check.ts | pass | 6.9 s |
| net-request-check.ts | pass | 13.9 s |
| new-types-check.ts | pass | 7.7 s |
| nonogram-pair-flood-check.ts | pass | 18.4 s |
| number-levels-balance-target-check.ts | pass | 45.7 s |
| orbit-legacy-replay-check.ts | pass | 43.6 s |
| pattern-overhaul-push-levels-check.ts | fail | 217.9 s |
| pinball-check.ts | pass | 9.7 s |
| pool-check.ts | pass | 16.4 s |
| pool-overhaul-check.ts | pass | 113.2 s |
| ranking-identity-check.ts | pass | 17.0 s |
| rings5-check.ts | pass | 1.3 s |
| room-rounds-check.ts | pass | 1.4 s |
| skyline-overhaul-check.ts | fail | 23.5 s |
| slice-kitchen-check.ts | pass | 2.8 s |
| snake-renderer-check.ts | pass | 1.1 s |
| snip-check.ts | pass | 108.9 s |
| sound-controls-check.tsx | pass | 0.9 s |
| sound-on-demand-check.ts | fail | 58.8 s |
| tie-break-check.ts | pass | 4.3 s |
| tilt-rev11-check.ts | pass | 37.6 s |
| wordhunt-levels-check.ts | fail | 2.1 s |
| wordsearch-levels-check.ts | pass | 10.7 s |
| attention-redesign-ladder-check.ts@1/3 | fail | 258.0 s |
| attention-redesign-ladder-check.ts@2/3 | pass | 6.0 s |
| attention-redesign-ladder-check.ts@3/3 | pass | 12.0 s |
| logic-levels-check.ts@3/4 | pass | 42.6 s |
| logic-dec22-check.ts@3/4 | pass | 42.9 s |
| arcade-standard-check.ts@1/2 | pass | 155.2 s |
| arcade-fx-check.ts@1/3 | pass | 165.5 s |
| cards-check.ts@6/8 | pass | 1.7 s |
| daily-tournaments-play-check.ts@4/4 | pass | 17.2 s |

### g (finished, 570 entries, 128.3 min)

| Check | Result | Time |
| --- | --- | --- |
| action-controls-check.ts | pass | 17.4 s |
| action-gameplay-legacy-check.ts | pass | 7.4 s |
| action-hero-check.ts | pass | 32.6 s |
| action-redesign-check.ts | pass | 78.1 s |
| alleyroll-check.ts | pass | 0.6 s |
| apex-overhaul-check.ts | pass | 6.2 s |
| app-moments-check.tsx | pass | 1.1 s |
| arcade-chart-check.ts | pass | 0.0 s |
| arcade-check.ts | pass | 1.9 s |
| arcade-drag-check.ts | pass | 5.1 s |
| arcade-four-check.ts | pass | 9.0 s |
| arcade-help-bands-check.ts | pass | 1.6 s |
| arcade-oct4-check.ts | pass | 1.1 s |
| arcade-review-fixes-check.ts | fail | 5.4 s |
| arcade-score-bands-check.ts | pass | 2.5 s |
| arcade-tuning-g1-check.ts | fail | 2.3 s |
| arcade-tuning-g2-check.ts | fail | 3.7 s |
| art-check.tsx | pass | 1.5 s |
| ascend-agreed-check.ts | pass | 3.5 s |
| attention-box-lines-check.ts | fail | 2.2 s |
| attention-demos-check.ts | pass | 2.1 s |
| attention-overhaul-check.ts | fail | 2.3 s |
| attention-play-check.ts | pass | 55.0 s |
| attention-redesign-check.ts | pass | 15.4 s |
| attention-rework-check.ts | fail | 1.7 s |
| badges-screens-check.tsx | pass | 2.7 s |
| balltrack-agreed-check.ts | pass | 1.8 s |
| balltrack-check.ts | pass | 2.0 s |
| balltrack-logic-check.ts | pass | 4.9 s |
| bastion-big-check.ts | pass | 7.6 s |
| bastion-ladder-check.ts | pass | 27.2 s |
| bastion-overhaul-check.ts | pass | 6.2 s |
| bastion-valley-check.ts | pass | 3.8 s |
| beat-ladder-check.ts | pass | 5.4 s |
| beat-standard-check.ts | pass | 2.0 s |
| beat16-check.ts | pass | 17.7 s |
| beta-recording-check.ts | pass | 7.2 s |
| bintoss-small-bucket-check.ts | pass | 16.6 s |
| blockfall-check.ts | pass | 2.9 s |
| blockfall-ladder-check.ts | pass | 13.8 s |
| blockzone-soft-check.ts | pass | 0.0 s |
| blockzone6-check.ts | pass | 14.7 s |
| blueprint-check.ts | pass | 3.2 s |
| blueprint-checked-check.ts | pass | 2.2 s |
| brag-check.ts | pass | 0.1 s |
| brand-assets-check.ts | pass | 0.0 s |
| brand-sounds-check.tsx | pass | 3.0 s |
| breaker-ladder-check.ts | pass | 5.9 s |
| breaker-overcharge-check.ts | pass | 2.7 s |
| breaker-standard-check.ts | pass | 3.1 s |
| breaker16-check.ts | pass | 31.3 s |
| bridges-check.ts | pass | 3.3 s |
| build-marker-check.ts | pass | 0.0 s |
| bullseye-standard-check.ts | pass | 5.7 s |
| burst-ladder-check.ts | pass | 11.7 s |
| burst-small-check.ts | fail | 7.0 s |
| burst18-check.ts | pass | 4.2 s |
| captain-joulz-check.ts | pass | 0.3 s |
| captain-rig-check.ts | pass | 0.3 s |
| card-table-foot-check.ts | pass | 0.4 s |
| cards-board-check.ts | fail | 3.4 s |
| cards-board-overhaul-check.ts | fail | 0.8 s |
| cards-board-stamps-check.ts | pass | 3.7 s |
| cards-demos-check.ts | pass | 1.8 s |
| cards-drag-check.ts | pass | 0.1 s |
| cards-nov7-check.ts | fail | 4.4 s |
| cards-solitaire-check.ts | pass | 4.3 s |
| chain-agreed-check.ts | pass | 3.3 s |
| chargebank-check.ts | pass | 0.8 s |
| chargebank2-check.ts | pass | 7.1 s |
| chroma-lanes-check.ts | pass | 5.8 s |
| ci-shards-check.ts | fail | 3.2 s |
| circuit-check.ts | pass | 12.9 s |
| circuit2-check.ts | pass | 14.8 s |
| classic-clock-check.ts | pass | 2.2 s |
| clayshoot-agreed-check.ts | pass | 32.1 s |
| clayshoot-body-check.ts | pass | 21.3 s |
| clock-display-check.ts | pass | 3.8 s |
| clock-round-check.ts | pass | 1.7 s |
| codebreaker-agreed-check.ts | pass | 6.4 s |
| codebreaker-check.ts | pass | 38.9 s |
| codeword-levels-proof-check.ts | pass | 18.8 s |
| comebacks-legacy-check.ts | pass | 0.5 s |
| comebacks2-legacy-check.ts | pass | 5.0 s |
| commentary-caption-check.tsx | pass | 0.7 s |
| commentary-check.tsx | pass | 0.2 s |
| common-ground-check.ts | pass | 0.6 s |
| compete-strip-check.tsx | pass | 0.2 s |
| coral-roots-check.ts | pass | 2.1 s |
| cosmetic-redraws-check.ts | pass | 0.4 s |
| cosmetics-screens-check.tsx | pass | 3.3 s |
| crazy-golf-demos-check.ts | pass | 1.7 s |
| crazy-golf-v3-check.ts | pass | 6.4 s |
| crazy-golf-v5-check.ts | pass | 9.1 s |
| cross-ladder-check.ts | fail | 45.4 s |
| cross17-check.ts | pass | 23.9 s |
| cross18-check.ts | pass | 6.3 s |
| cups-check.ts | pass | 2.4 s |
| cups-server-check.ts | pass | 3.2 s |
| curling-check.ts | pass | 2.9 s |
| curling-levels-check.ts | pass | 2.5 s |
| curling-v5-check.ts | pass | 8.2 s |
| customise-looks-check.tsx | pass | 2.2 s |
| d3-attention-ladder-check.ts | timeout | 300.0 s |
| d3-speed-ladder-check.ts | pass | 51.5 s |
| d5-remodels-legacy-check.ts | pass | 2.3 s |
| d6-cards-levels-check.ts | fail | 20.2 s |
| d6-legacy-check.ts | pass | 38.8 s |
| d6-normal-stamps-check.ts | pass | 21.3 s |
| d6-sports-levels-check.ts | pass | 147.1 s |
| d6-strategy-levels-check.ts | fail | 83.9 s |
| daily-colour-check.ts | pass | 4.3 s |
| depth-ascend-check.ts | pass | 1.9 s |
| depth-bangon-check.ts | pass | 4.8 s |
| depth-bonk-check.ts | pass | 4.2 s |
| depth-chain-check.ts | pass | 1.9 s |
| depth-codeword-check.ts | pass | 1.7 s |
| depth-d6-check.ts | pass | 5.6 s |
| depth-doubletake-check.ts | pass | 1.9 s |
| depth-eagleeye-check.ts | pass | 1.9 s |
| depth-flash-check.ts | pass | 2.0 s |
| depth-labyrinth-check.ts | pass | 5.0 s |
| depth-letterwheel-check.ts | pass | 3.7 s |
| depth-matchmaker-check.ts | pass | 2.1 s |
| depth-mixedsignals-check.ts | pass | 2.5 s |
| depth-pull-check.ts | pass | 5.6 s |
| depth-strikeout-check.ts | pass | 2.1 s |
| depth-tally-check.ts | pass | 1.9 s |
| depth-tilegrid-check.ts | pass | 2.1 s |
| depth-wordhunt-check.ts | fail | 3.6 s |
| depth-wordslide-check.ts | pass | 3.1 s |
| depth-wordsmith-check.ts | pass | 2.6 s |
| design-lint-check.ts | pass | 2.4 s |
| desktop-buttons-check.tsx | fail | 2.0 s |
| divide-check.ts | pass | 6.7 s |
| divide2-check.ts | pass | 10.8 s |
| downhill-check.ts | pass | 133.7 s |
| downhill-looks-check.ts | pass | 10.9 s |
| e4-expansion-check.ts | pass | 2.8 s |
| e6-check.ts | pass | 7.5 s |
| economy-neutral-check.ts | fail | 0.4 s |
| expansion-e2-check.ts | fail | 2.3 s |
| expansion-e3-check.ts | pass | 2.2 s |
| expansion-e5-check.ts | pass | 3.5 s |
| expansion-e9-check.ts | pass | 3.5 s |
| feel-callout-levels-check.tsx | pass | 1.7 s |
| feel-check.ts | pass | 0.5 s |
| feel-combo-check.tsx | pass | 1.1 s |
| feel-edge-check.tsx | pass | 4.9 s |
| feel-final-check.tsx | pass | 2.3 s |
| feel-haptics-check.tsx | pass | 7.7 s |
| feel-pitch-check.ts | pass | 0.3 s |
| feel-surge-check.tsx | pass | 30.0 s |
| final-round-check.tsx | pass | 0.9 s |
| finished-pings-check.ts | pass | 0.2 s |
| first-impressions-check.tsx | pass | 0.4 s |
| fission-carry-check.ts | pass | 5.6 s |
| fivehands-draft-check.ts | pass | 15.0 s |
| flight10-check.ts | pass | 1.3 s |
| flip-cave-check.ts | pass | 2.2 s |
| flip-ladder-check.ts | pass | 25.3 s |
| flood-cycle-check.ts | pass | 9.5 s |
| flood-wide-check.ts | pass | 65.9 s |
| follow-check.tsx | pass | 184.9 s |
| forage-clock-check.tsx | pass | 13.9 s |
| forage-play-check.ts | pass | 14.9 s |
| forage-verdict-check.ts | pass | 1.8 s |
| foul-line-check.ts | pass | 0.0 s |
| frame-timer-check.tsx | pass | 0.2 s |
| freecell-costs-check.ts | pass | 2.4 s |
| freekick-looks-check.ts | pass | 8.7 s |
| freekick-v8-check.ts | pass | 59.6 s |
| full-suite-local-check.ts | pass | 3.9 s |
| fx-check.tsx | pass | 0.2 s |
| game-catalogue-check.ts | pass | 1.9 s |
| game-code-split-check.ts | pass | 2.8 s |
| game-controls-check.ts | pass | 0.9 s |
| game-guide-check.ts | pass | 0.3 s |
| game-identity-check.ts | pass | 0.3 s |
| game-motifs-check.tsx | pass | 0.3 s |
| game-page-poster-check.tsx | fail | 3.6 s |
| games-moods-check.tsx | pass | 2.8 s |
| gemstone-overcharge-check.ts | pass | 7.1 s |
| gemstone-queue-check.ts | pass | 2.2 s |
| gemstone-rev10-check.ts | pass | 4.9 s |
| gemstone-rev12-check.ts | pass | 7.3 s |
| gemstone-standard-check.ts | pass | 5.6 s |
| ghosts-check.ts | pass | 2.5 s |
| goldrush-check.ts | pass | 11.4 s |
| goldrush-swipe-check.ts | pass | 18.9 s |
| goldrush2-check.ts | pass | 13.0 s |
| goldrush3-check.ts | pass | 19.5 s |
| gravity-maze-check.ts | pass | 14.8 s |
| header-line-check.tsx | pass | 0.1 s |
| header-overcharge-check.tsx | pass | 0.3 s |
| highrise-overcharge-check.ts | pass | 2.0 s |
| home-art-check.ts | pass | 0.5 s |
| home-hero-check.tsx | pass | 1.4 s |
| home-music-check.ts | fail | 4.8 s |
| home-run-top-bins-demos-check.ts | pass | 1.5 s |
| home-today-check.ts | pass | 2.8 s |
| homerun-check.ts | pass | 2.5 s |
| homerun-innings-check.ts | pass | 5.1 s |
| homerun-v7-check.ts | pass | 6.9 s |
| homerun-v8-check.ts | pass | 6.5 s |
| homerun-v9-check.ts | pass | 6.2 s |
| hover-ladder-check.ts | fail | 25.0 s |
| hoverRace-check.ts | pass | 32.6 s |
| hud-bands-check.ts | pass | 63.7 s |
| hud-channel-check.ts | fail | 2.2 s |
| icons-check.tsx | pass | 0.3 s |
| identity-screens-check.tsx | fail | 7.4 s |
| ink-flex-check.ts | pass | 5.7 s |
| ink-live-check.ts | pass | 18.7 s |
| ink-rainbow-check.ts | pass | 13.0 s |
| instant-replay-check.tsx | pass | 0.3 s |
| interlock-play-check.ts | pass | 7.8 s |
| iron-wall-3d-check.ts | pass | 0.9 s |
| iron-wall-view-check.ts | pass | 0.1 s |
| joules-line-check.tsx | pass | 0.3 s |
| journeys-fixes-check.tsx | fail | 2.0 s |
| jumbled-clock-check.ts | pass | 2.3 s |
| kakuro-check.ts | pass | 4.4 s |
| killer-sudoku-check.ts | pass | 12.6 s |
| killer-sudoku-stage-check.tsx | fail | 2.5 s |
| landing-200-check.ts | pass | 27.4 s |
| landing-check.ts | pass | 0.5 s |
| letterwheel-levels-check.ts | pass | 3.1 s |
| level-clocks-check.ts | pass | 19.6 s |
| lightbender-glass-check.ts | pass | 17.2 s |
| link-preview-check.ts | pass | 0.0 s |
| live-feed-check.ts | pass | 0.9 s |
| live-score-publisher-check.tsx | pass | 5.9 s |
| live-standings-check.tsx | pass | 1.8 s |
| logic-agreed-b-legacy-check.ts | pass | 10.3 s |
| logic-art-check.ts | pass | 1.2 s |
| logic-current-check.ts | pass | 5.7 s |
| logic-deadline-check.tsx | pass | 3.6 s |
| logic-demos-check.ts | pass | 1.8 s |
| logic-overhaul-1-check.tsx | fail | 3.0 s |
| logic-overhaul-2-check.ts | pass | 2.9 s |
| logic-review-fixes-check.ts | pass | 2.0 s |
| logic2-demos-check.ts | pass | 1.7 s |
| lookout-play-check.ts | pass | 3.6 s |
| loopline-agreed-check.ts | pass | 29.8 s |
| mahjong-bridges-check.ts | pass | 3.0 s |
| make-py-picked-check.ts | pass | 0.0 s |
| meteor-loops-check.ts | pass | 6.1 s |
| meteor-loops-deal-check.ts | pass | 3.3 s |
| minefield-logic-check.ts | fail | 1.5 s |
| minigolf-check.ts | pass | 0.9 s |
| minigolf-v6-check.ts | pass | 4.2 s |
| minigolf-v7-check.ts | pass | 5.2 s |
| moments-countdown-check.tsx | pass | 0.7 s |
| moments-decisions-check.ts | fail | 1.7 s |
| moments-final-check.tsx | pass | 0.2 s |
| moments-group1-check.ts | pass | 0.3 s |
| moments-group2-check.ts | pass | 0.1 s |
| moments-group3-check.ts | pass | 0.8 s |
| moments-group4-check.ts | pass | 0.1 s |
| moon-gestures-check.ts | pass | 8.4 s |
| moon-race-check.ts | pass | 29.5 s |
| mp3-gapless-check.ts | fail | 4.2 s |
| name-filter-check.ts | pass | 0.5 s |
| new-games-200-check.ts | pass | 7.2 s |
| nightshift-check.ts | pass | 6.6 s |
| nightshift-heist-check.ts | pass | 33.2 s |
| no-overcharge-check.ts | pass | 6.4 s |
| no-run-check.ts | pass | 16.5 s |
| no-side-effect-imports-check.ts | pass | 0.1 s |
| nucleus-play-check.ts | pass | 41.4 s |
| number-ballpark-bulls-check.ts | pass | 1.7 s |
| number-completion-check.ts | pass | 3.4 s |
| number-depth-check.ts | fail | 3.7 s |
| number-levels-equation-pyramid-check.ts | pass | 10.7 s |
| number-overhaul-balance-target-check.ts | pass | 1.9 s |
| number-overhaul-equation-pyramid-check.ts | pass | 1.9 s |
| number-overhaul-measure-numline-check.ts | pass | 4.1 s |
| number-pyramid-partial-check.ts | pass | 2.4 s |
| number-redesign-check.ts | pass | 3.9 s |
| number-word-review-fixes-check.ts | pass | 2.2 s |
| offline-delta-check.ts | pass | 0.1 s |
| offline-media-refresh-check.ts | pass | 0.2 s |
| orbit-chase-check.ts | pass | 4.6 s |
| orbit-craft-check.ts | pass | 2.1 s |
| orbit-crash-check.ts | pass | 14.6 s |
| orbit-ladder-check.ts | pass | 53.0 s |
| orbit-lost-check.ts | pass | 19.5 s |
| orbit-race-check.ts | pass | 7.2 s |
| orbit-rev3-replay-check.ts | pass | 76.9 s |
| outpost-check.ts | timeout | 300.0 s |
| outpost-crossing-check.ts | pass | 34.6 s |
| overcharge-check.tsx | pass | 6.1 s |
| overcharge-o1-check.ts | pass | 12.5 s |
| overcharge-o2-check.ts | pass | 205.2 s |
| overcharge-o3-check.ts | fail | 56.9 s |
| overcharge-o4-check.ts | fail | 6.6 s |
| overcharge-sounds-check.tsx | pass | 0.2 s |
| pass-screens-check.tsx | pass | 2.4 s |
| pattern-attention-speed-review-fixes-check.ts | pass | 0.4 s |
| pattern-logic-pictures-check.tsx | fail | 5.5 s |
| pattern-overhaul-blockparty-check.tsx | pass | 3.9 s |
| pattern-overhaul-blockparty-levels-check.tsx | pass | 6.6 s |
| pattern-overhaul-demos-check.ts | fail | 1.7 s |
| pattern-overhaul-flow-check.ts | fail | 1.9 s |
| pattern-overhaul-laser-check.ts | pass | 4.2 s |
| pattern-overhaul-pipes-check.ts | pass | 4.0 s |
| pattern-overhaul-push-check.ts | pass | 4.2 s |
| pattern-overhaul-unblock-check.ts | fail | 3.4 s |
| pattern-redesign-blockparty-check.tsx | pass | 2.9 s |
| pattern-redesign-flow-check.ts | pass | 2.6 s |
| pattern-redesign-gravity-check.ts | pass | 2.6 s |
| pattern-redesign-iceslide-check.ts | pass | 2.2 s |
| pattern-redesign-laser-check.ts | pass | 0.1 s |
| pattern-redesign-push-check.ts | pass | 3.0 s |
| pattern-redesign-unblock-check.ts | fail | 124.2 s |
| phone-notes-check.ts | pass | 4.7 s |
| pinball-90-check.ts | pass | 5.1 s |
| pinball-joulz-check.ts | pass | 0.8 s |
| pinball-ladder-check.ts | pass | 31.4 s |
| pinball-standard-check.ts | pass | 7.8 s |
| pinball11-check.ts | pass | 29.4 s |
| pinball12-check.ts | pass | 45.2 s |
| pinball13-check.ts | pass | 44.0 s |
| pipeline-valve-check.ts | pass | 2.5 s |
| pipes-undo-check.ts | pass | 1.9 s |
| place-rule-check.ts | pass | 32.6 s |
| place-seats-check.tsx | pass | 14.2 s |
| placing-screens-check.tsx | pass | 0.6 s |
| player-card-check.tsx | pass | 0.4 s |
| player-looks-check.ts | pass | 4.1 s |
| player-strips-check.tsx | pass | 0.6 s |
| pool-v6-check.ts | pass | 54.9 s |
| pool-v7-check.ts | pass | 72.1 s |
| pool-v8-check.ts | pass | 32.6 s |
| pool-v9-check.ts | pass | 47.1 s |
| practice-bests-check.ts | pass | 4.5 s |
| practice-goals-check.ts | pass | 1.4 s |
| practice-resend-check.ts | pass | 6.9 s |
| practice-seal-check.ts | pass | 2.0 s |
| prepare-lightning-check.ts | pass | 0.2 s |
| prepare-noduck-check.ts | pass | 1.8 s |
| profile-pages-check.tsx | pass | 3.0 s |
| puckrush-check.ts | pass | 20.6 s |
| puckrush-v2-check.ts | pass | 21.4 s |
| puckrush-v3-check.ts | pass | 12.1 s |
| push-delivery-check.ts | pass | 5.5 s |
| puzzle-finish-check.ts | pass | 6.5 s |
| puzzle-notes-check.ts | pass | 2.0 s |
| queens-agreed-check.ts | pass | 8.6 s |
| queens-check.ts | pass | 19.2 s |
| race-lanes-check.tsx | pass | 0.1 s |
| race-strip-check.tsx | pass | 0.9 s |
| racing-check.ts | pass | 1.1 s |
| racing-levels-check.ts | pass | 3.8 s |
| racing-looks-check.ts | pass | 1.9 s |
| racing-v6-check.ts | pass | 7.7 s |
| rally-ladder-check.ts | pass | 9.0 s |
| rally-standard-check.ts | pass | 1.8 s |
| rally-tempo-redesign-check.ts | pass | 8.7 s |
| rally17-check.ts | pass | 6.0 s |
| rated-multi-check.tsx | pass | 0.9 s |
| rated-screens-check.tsx | pass | 7.7 s |
| rated-stakes-check.ts | pass | 5.5 s |
| reactor-check.ts | pass | 6.4 s |
| reactor2-check.ts | pass | 4.6 s |
| reduced-motion-end-check.ts | fail | 0.1 s |
| regions-rev3-check.ts | pass | 8.5 s |
| removed-games-check.tsx | pass | 1.6 s |
| repeat-check.ts | pass | 0.3 s |
| replay-sound-check.tsx | pass | 7.8 s |
| results-addup-check.ts | pass | 21.8 s |
| results-meter-check.tsx | pass | 0.6 s |
| results-rows-check.tsx | fail | 0.1 s |
| retirement-check.ts | pass | 5.0 s |
| retro-b-check.ts | pass | 14.7 s |
| retro-levels-check.ts | pass | 20.7 s |
| retro-summary-check.ts | pass | 2.5 s |
| reveal-fold-check.ts | pass | 0.4 s |
| reveal-palette-check.ts | pass | 1.9 s |
| reveal-views-check.tsx | pass | 1.8 s |
| ricochet-ladder-check.ts | pass | 8.6 s |
| ricochet-levels-check.ts | pass | 3.3 s |
| ricochet-mid-check.ts | pass | 7.1 s |
| ringer-check.ts | pass | 1.4 s |
| ringer3-check.ts | pass | 25.5 s |
| roofbound-3d-check.ts | pass | 0.6 s |
| room-code-check.ts | pass | 1.3 s |
| room-draft-check.ts | pass | 8.6 s |
| room-formats-check.ts | pass | 0.1 s |
| room-ghost-skins-catch-check.ts | pass | 0.0 s |
| room-handover-check.ts | pass | 0.5 s |
| room-host-away-check.ts | pass | 4.6 s |
| room-moment-timings-check.ts | pass | 7.7 s |
| room-presence-check.ts | pass | 0.0 s |
| room-read-order-check.ts | fail | 0.0 s |
| room-scoring-check.tsx | pass | 0.8 s |
| room-scoring-default-check.ts | pass | 6.2 s |
| room-send-check.ts | pass | 2.9 s |
| room-settings-check.tsx | fail | 8.2 s |
| rooms-tv-fixes-check.ts | pass | 0.0 s |
| round-end-check.tsx | pass | 9.1 s |
| round-max-check.ts | pass | 1.0 s |
| round-time-check.ts | pass | 9.0 s |
| roundabout-play-check.ts | pass | 1.8 s |
| roundtrip-200-check.ts | pass | 3.1 s |
| roundtrip-agreed-check.ts | pass | 2.8 s |
| roundtrip-check.ts | pass | 1.9 s |
| rummy-check.ts | pass | 4.9 s |
| rummy-par-check.ts | pass | 54.7 s |
| run-checks-kill-check.ts | pass | 3.5 s |
| score-bug-check.tsx | pass | 1.0 s |
| score-row-check.ts | pass | 0.9 s |
| score-row-other-check.tsx | fail | 1.1 s |
| scoring-audit-arcade-check.ts | fail | 10.8 s |
| scoring-batch2-check.ts | pass | 4.6 s |
| scoring-targets-check.ts | fail | 6.0 s |
| seasons-screens-check.tsx | pass | 1.1 s |
| security-hardening-check.ts | fail | 5.5 s |
| series-check.ts | pass | 7.6 s |
| server-ascii-check.ts | pass | 0.0 s |
| server-task-check.ts | pass | 0.2 s |
| settings-art-check.ts | pass | 0.1 s |
| sheet-exit-check.tsx | pass | 0.8 s |
| shop-pages-check.ts | pass | 1.8 s |
| shop-tryon-check.tsx | fail | 9.7 s |
| show-kit-check.tsx | pass | 0.2 s |
| skid-save-check.ts | pass | 10.0 s |
| skins-default-check.ts | pass | 8.8 s |
| skyline-ladder-check.ts | pass | 53.0 s |
| skyline-pairs-check.ts | pass | 1.8 s |
| skyline-rev12-check.ts | pass | 2.8 s |
| skyline-standard-check.ts | pass | 2.0 s |
| slice-standard-check.ts | pass | 7.0 s |
| slider-play-check.ts | pass | 26.0 s |
| slipstream-check.ts | pass | 25.8 s |
| slipstream-looks-check.ts | pass | 13.9 s |
| slipstream-v2-check.ts | pass | 8.6 s |
| snake-ladder-check.ts | pass | 12.8 s |
| snake-rev10-check.ts | pass | 4.8 s |
| snake-rev12-check.ts | pass | 8.8 s |
| snake-standard-check.ts | pass | 6.0 s |
| snap-agreed-check.ts | pass | 2.4 s |
| snap-check.ts | pass | 2.5 s |
| snip-bank6-check.ts | pass | 35.1 s |
| sound-batch6-check.ts | pass | 3.3 s |
| sound-manifest-check.ts | pass | 18.7 s |
| sound-moments-check.ts | pass | 132.1 s |
| speed-demos-check.ts | pass | 2.1 s |
| speed-overhaul-check.ts | pass | 2.1 s |
| speed-pipes-nov7-check.ts | pass | 5.5 s |
| speed-redesign-check.ts | pass | 19.0 s |
| speed-redesign-ladder-check.ts | pass | 1.9 s |
| sports-2-controls-legacy-check.ts | pass | 3.8 s |
| sports-controls-legacy-check.ts | pass | 7.5 s |
| sports-demos-check.ts | fail | 2.0 s |
| sports-gameplay-legacy-check.ts | pass | 31.5 s |
| sports-looks-3d-check.ts | pass | 17.0 s |
| sports-looks-check.ts | pass | 128.7 s |
| sports-overhaul-fx-check.tsx | pass | 4.5 s |
| sports-six-legacy-check.ts | pass | 9.1 s |
| sports-sprites-check.ts | pass | 0.1 s |
| sprint-agreed-check.ts | pass | 11.2 s |
| sprint-check.ts | pass | 54.7 s |
| stage-state-reload-check.tsx | fail | 2.5 s |
| standard-legacy-check.ts | pass | 5.8 s |
| standard-logic-check.ts | fail | 5.5 s |
| standard-number-check.ts | fail | 7.1 s |
| standard-shape-check.ts | pass | 0.0 s |
| standard-timeline-check.tsx | pass | 2.2 s |
| standard-word-check.ts | pass | 3.1 s |
| stopwatch-chain-check.ts | pass | 0.2 s |
| storm-check.ts | pass | 40.7 s |
| strategy-demos-check.ts | pass | 2.7 s |
| strategy-historical-demos-check.ts | pass | 2.9 s |
| strategy-intro-replay-check.ts | pass | 2.8 s |
| strategy-overhaul-check.ts | fail | 10.1 s |
| strategy-redesign-check.ts | pass | 50.7 s |
| strategy-visual-check.ts | pass | 50.1 s |
| strikeout-levels-check.ts | fail | 2.4 s |
| strikeout-play-check.ts | pass | 8.7 s |
| submitted-round-check.ts | pass | 7.0 s |
| summit-park-check.ts | pass | 4.3 s |
| summit-stock-check.ts | pass | 3.7 s |
| swapword-levels-check.ts | pass | 17.0 s |
| swapword-levels-proof-check.ts | pass | 23.3 s |
| swapword-play-check.ts | pass | 15.4 s |
| swerve2-check.ts | pass | 2.9 s |
| swerve4-check.ts | pass | 3.7 s |
| swing-dark-check.ts | pass | 8.4 s |
| swing-ladder-check.ts | pass | 150.3 s |
| swing-race-check.ts | pass | 27.1 s |
| swing-rev8-check.ts | pass | 13.4 s |
| swing-rework-check.ts | pass | 9.4 s |
| swing-x200-check.ts | pass | 4.8 s |
| swish10-check.ts | pass | 53.6 s |
| synced-star-check.tsx | pass | 0.7 s |
| tempo-ease-check.ts | pass | 2.9 s |
| tendrop-agreed-check.ts | pass | 26.5 s |
| tendrop-depth-check.ts | pass | 4.5 s |
| tessellate-joins-check.ts | pass | 2.8 s |
| thief-play-check.ts | pass | 62.9 s |
| three-curling-captain-check.ts | pass | 56.8 s |
| three-curling-check.ts | pass | 11.5 s |
| three-downhill-check.ts | pass | 23.3 s |
| three-minigolf-check.ts | pass | 2.8 s |
| three-orbit-check.ts | pass | 9.3 s |
| three-outpost-check.ts | pass | 37.1 s |
| three-pool-check.ts | pass | 73.5 s |
| three-puckrush-check.ts | pass | 2.4 s |
| three-puckrush-stick-check.ts | pass | 1.3 s |
| three-racing-check.ts | pass | 18.8 s |
| three-rally-check.ts | pass | 5.9 s |
| three-slipstream-check.ts | pass | 11.6 s |
| three-sports-check.ts | pass | 35.6 s |
| three-tilt-check.ts | pass | 10.4 s |
| three-vertigo-check.ts | pass | 8.7 s |
| thumb-row-check.tsx | fail | 1.1 s |
| tie-display-check.ts | pass | 0.0 s |
| tile-frame-check.tsx | pass | 0.1 s |
| tile-scenes-check.ts | pass | 1.2 s |
| tilegrid-levels-check.ts | pass | 3.2 s |
| tilegrid-levels-proof-check.ts | pass | 3.7 s |
| tilt-lean-check.ts | pass | 6.4 s |
| tilt-levels-check.ts | pass | 6.8 s |
| tilt-plates-check.ts | pass | 44.6 s |
| tilt-standard-check.ts | pass | 9.9 s |
| timing-check.ts | pass | 1.5 s |
| topsy-line-check.ts | pass | 5.4 s |
| touchdown-check.ts | pass | 24.5 s |
| touchdown2-check.ts | pass | 5.8 s |
| tournament-art-check.ts | pass | 0.2 s |
| tower-agreed-check.ts | pass | 9.4 s |
| tower-scatter-check.ts | pass | 48.8 s |
| trio-check.ts | pass | 152.7 s |
| trio-short-check.ts | pass | 17.3 s |
| truecolours-200-check.ts | pass | 1.8 s |
| truecolours-agreed-check.ts | pass | 2.1 s |
| truecolours-check.ts | pass | 0.3 s |
| tubes-agreed-check.ts | pass | 26.0 s |
| turntable-gears-check.ts | pass | 46.9 s |
| turntable-turns-check.ts | pass | 12.4 s |
| ui-sounds-check.tsx | pass | 0.6 s |
| untangle-check.ts | pass | 193.9 s |
| untangle-legal-check.ts | pass | 16.7 s |
| vertigo-3d-check.ts | pass | 0.4 s |
| vertigo-check.ts | pass | 3.3 s |
| vertigo-drag-check.ts | pass | 4.6 s |
| vertigo-race-check.ts | pass | 4.2 s |
| vertigo-tilt-check.ts | pass | 0.4 s |
| vite-guard-check.ts | pass | 25.2 s |
| wavefront-ladder-check.ts | pass | 40.0 s |
| wavefront-ships-check.ts | pass | 0.3 s |
| wavefront-wide-check.ts | fail | 45.2 s |
| wavefront19-check.ts | pass | 8.6 s |
| whack-agreed-check.ts | pass | 15.3 s |
| word-completion-check.ts | pass | 2.2 s |
| word-levels-proof-check.ts | fail | 13.9 s |
| word-play-legacy-check.ts | pass | 21.4 s |
| word-redesign-check.ts | pass | 21.3 s |
| word-star-check.ts | fail | 10.0 s |
| wordslide-levels-proof-check.ts | pass | 43.9 s |
| wordsmith-levels-check.ts | pass | 32.8 s |
| wordthief-check.ts | pass | 67.3 s |
| you-page-check.tsx | pass | 2.0 s |
| logic-levels-check.ts@4/4 | pass | 15.3 s |
| logic-dec22-check.ts@4/4 | pass | 82.2 s |
| arcade-fx-check.ts@3/3 | pass | 139.8 s |
| orbit-fuel-check.ts@3/3 | pass | 3.3 s |
| cards-check.ts@7/8 | pass | 2.1 s |

### play1 (finished, 2 entries, 12.1 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@1/5 | fail | 474.3 s |
| arcade-device-bottom-check.ts@1/8 | fail | 251.0 s |

### play2 (finished, 2 entries, 12.0 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-check.ts@2/5 | fail | 488.1 s |
| arcade-device-bottom-check.ts@2/8 | fail | 230.3 s |

### play3 (finished, 4 entries, 15.0 min)

| Check | Result | Time |
| --- | --- | --- |
| beat-hold-browser-check.tsx | fail | 40.0 s |
| first-paint-check.ts | timeout | 300.1 s |
| onboarding-check.ts | pass | 107.8 s |
| arcade-play-check.ts@3/5 | fail | 453.3 s |

### play4 (finished, 2 entries, 13.5 min)

| Check | Result | Time |
| --- | --- | --- |
| safe-area-screens-check.tsx | fail | 344.4 s |
| arcade-play-check.ts@4/5 | fail | 463.6 s |

### play5 (finished, 3 entries, 11.7 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-lowend-check.ts | fail | 110.3 s |
| replay-play-check.ts | pass | 107.9 s |
| arcade-play-check.ts@5/5 | pass | 481.0 s |

### play6 (finished, 5 entries, 12.4 min)

| Check | Result | Time |
| --- | --- | --- |
| screen-bottom-check.tsx | pass | 140.7 s |
| touch-highlight-check.tsx | pass | 72.6 s |
| bottom-clearance-check.ts@1/8 | pass | 316.0 s |
| desktop-no-cut-check.ts@1/2 | fail | 116.5 s |
| desktop-no-cut-check.ts@2/2 | pass | 101.2 s |

### play7 (finished, 4 entries, 11.5 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@2/8 | fail | 310.3 s |
| arcade-device-bottom-check.ts@6/8 | fail | 115.9 s |
| arcade-room-practice-check.ts@2/3 | fail | 161.8 s |
| countdown-frames-check.ts@1/12 | pass | 99.9 s |

### play8 (finished, 4 entries, 11.8 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@3/8 | fail | 313.9 s |
| arcade-device-bottom-check.ts@7/8 | fail | 117.4 s |
| arcade-room-practice-check.ts@3/3 | fail | 172.3 s |
| countdown-frames-check.ts@2/12 | pass | 106.8 s |

### play9 (finished, 4 entries, 17.1 min)

| Check | Result | Time |
| --- | --- | --- |
| standard-live-check.ts | pass | 487.8 s |
| bottom-clearance-check.ts@4/8 | fail | 313.6 s |
| arcade-device-bottom-check.ts@8/8 | fail | 115.9 s |
| countdown-frames-check.ts@3/12 | pass | 109.6 s |

### play10 (finished, 4 entries, 13.1 min)

| Check | Result | Time |
| --- | --- | --- |
| bottom-clearance-check.ts@5/8 | fail | 290.3 s |
| arcade-device-bottom-check.ts@3/8 | fail | 247.1 s |
| countdown-preview-check.ts@1/2 | fail | 132.4 s |
| countdown-frames-check.ts@4/12 | pass | 115.9 s |

### play11 (finished, 4 entries, 13.7 min)

| Check | Result | Time |
| --- | --- | --- |
| beta-extras-check.ts | pass | 160.2 s |
| bottom-clearance-check.ts@6/8 | fail | 293.4 s |
| arcade-fill-check.ts@1/3 | fail | 267.7 s |
| countdown-frames-check.ts@5/12 | pass | 102.7 s |

### play12 (finished, 4 entries, 13.0 min)

| Check | Result | Time |
| --- | --- | --- |
| chat-notice-check.tsx | pass | 135.9 s |
| bottom-clearance-check.ts@7/8 | fail | 301.9 s |
| arcade-fill-check.ts@2/3 | fail | 265.7 s |
| countdown-frames-check.ts@6/12 | pass | 79.2 s |

### play13 (finished, 5 entries, 16.3 min)

| Check | Result | Time |
| --- | --- | --- |
| celebrations-check.tsx | fail | 204.3 s |
| play-tab-shift-check.ts | pass | 137.5 s |
| bottom-clearance-check.ts@8/8 | fail | 294.6 s |
| arcade-fill-check.ts@3/3 | fail | 261.3 s |
| countdown-frames-check.ts@7/12 | pass | 79.4 s |

### play14 (finished, 5 entries, 12.1 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-geometry-check.tsx | fail | 227.2 s |
| room-16-check.ts | pass | 105.3 s |
| room-extras-check.ts | fail | 184.0 s |
| countdown-preview-check.ts@2/2 | fail | 133.3 s |
| countdown-frames-check.ts@8/12 | pass | 75.4 s |

### play15 (finished, 7 entries, 17.4 min)

| Check | Result | Time |
| --- | --- | --- |
| app-shell-check.ts | fail | 116.3 s |
| fission-repeat-check.ts | fail | 36.6 s |
| arcade-room-practice-check.ts@1/3 | fail | 165.7 s |
| demo-intro-check.ts@6/6 | pass | 125.7 s |
| practice-flow-check.ts@1/5 | fail | 217.6 s |
| practice-flow-check.ts@4/5 | fail | 261.6 s |
| room-go-check.ts@1/3 | pass | 119.5 s |

### play17 (finished, 8 entries, 14.8 min)

| Check | Result | Time |
| --- | --- | --- |
| share-check.ts | pass | 94.2 s |
| number-demos-check.ts@1/2 | pass | 69.6 s |
| goal-line-check.ts@1/3 | fail | 111.7 s |
| goal-line-check.ts@2/3 | fail | 112.2 s |
| goal-line-check.ts@3/3 | fail | 113.0 s |
| countdown-frames-check.ts@9/12 | pass | 76.1 s |
| practice-flow-check.ts@3/5 | fail | 197.7 s |
| room-go-check.ts@3/3 | pass | 115.7 s |

### play18 (finished, 6 entries, 12.6 min)

| Check | Result | Time |
| --- | --- | --- |
| room-e2e-check.ts | pass | 96.1 s |
| demo-intro-check.ts@1/6 | fail | 186.4 s |
| demo-intro-check.ts@2/6 | pass | 135.6 s |
| demo-intro-check.ts@3/6 | pass | 128.6 s |
| demo-intro-check.ts@4/6 | pass | 135.7 s |
| countdown-frames-check.ts@10/12 | pass | 74.6 s |

### play19 (finished, 4 entries, 11.1 min)

| Check | Result | Time |
| --- | --- | --- |
| replay-board-check.ts | pass | 207.5 s |
| demo-intro-check.ts@5/6 | pass | 134.0 s |
| arcade-device-bottom-check.ts@4/8 | fail | 240.5 s |
| countdown-frames-check.ts@11/12 | pass | 85.3 s |

### play20 (finished, 6 entries, 17.1 min)

| Check | Result | Time |
| --- | --- | --- |
| offline-check.ts | fail | 177.8 s |
| arcade-device-bottom-check.ts@5/8 | fail | 254.6 s |
| number-demos-check.ts@2/2 | fail | 92.4 s |
| practice-flow-check.ts@2/5 | fail | 208.0 s |
| practice-flow-check.ts@5/5 | fail | 171.7 s |
| room-go-check.ts@2/3 | pass | 120.7 s |

### play21 (finished, 29 entries, 22.0 min)

| Check | Result | Time |
| --- | --- | --- |
| appearance-check.tsx | pass | 34.2 s |
| ascend-discs-check.ts | pass | 26.5 s |
| balance-nudge-check.ts | pass | 28.4 s |
| brand-icons-check.ts | pass | 6.1 s |
| cards-offline-stamps-check.ts | fail | 2.2 s |
| cosmetics-motion-check.tsx | pass | 52.7 s |
| crash-reporting-live-check.ts | pass | 63.9 s |
| help-scroll-check.tsx | pass | 105.4 s |
| identity-motion-check.tsx | pass | 95.8 s |
| landscape-check.ts | fail | 1.2 s |
| logic-room-deadline-check.ts | pass | 50.7 s |
| minigolf-sync-check.ts | pass | 36.8 s |
| moments-intro-check.ts | fail | 158.8 s |
| moon-browser-check.ts | pass | 14.8 s |
| number-input-check.ts | pass | 42.7 s |
| page-motion-check.ts | pass | 7.4 s |
| practice-challenge-fit-check.ts | pass | 1.1 s |
| retro-demos-check.ts | pass | 1.9 s |
| reveal-beat-check.ts | fail | 50.3 s |
| score-chips-fit-check.ts | pass | 147.8 s |
| seasons-check.ts | pass | 8.2 s |
| shop-check.ts | pass | 5.5 s |
| showpiece-motion-check.tsx | pass | 16.5 s |
| staged-demos-check.ts | fail | 3.1 s |
| strategy-bounds-check.ts | pass | 1.0 s |
| three-switch-check.ts | fail | 314.9 s |
| trophy-shelf-fit-check.ts | pass | 1.2 s |
| tv-connect-check.ts | pass | 35.3 s |
| word-demos-check.ts | pass | 3.6 s |

### play22 (finished, 5 entries, 20.5 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-fairness-check.ts | fail | 155.5 s |
| desktop-layout-check.ts@1/3 | fail | 543.3 s |
| arena-world-check.ts@1/4 | fail | 262.9 s |
| names-fit-check.ts@1/6 | pass | 142.7 s |
| names-fit-check.ts@5/6 | pass | 123.6 s |

### play23 (finished, 5 entries, 17.3 min)

| Check | Result | Time |
| --- | --- | --- |
| desktop-layout-check.ts@2/3 | fail | 261.0 s |
| desktop-layout-check.ts@3/3 | fail | 269.0 s |
| arena-world-check.ts@2/4 | fail | 227.4 s |
| names-fit-check.ts@2/6 | pass | 163.8 s |
| names-fit-check.ts@6/6 | pass | 117.3 s |

### play24 (finished, 5 entries, 22.3 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-desktop-check.ts@1/2 | fail | 661.8 s |
| arena-world-check.ts@3/4 | fail | 222.1 s |
| card-art-fit-check.tsx@1/2 | pass | 209.8 s |
| names-fit-check.ts@3/6 | pass | 151.2 s |
| countdown-frames-check.ts@12/12 | pass | 95.5 s |

### play25 (finished, 4 entries, 22.3 min)

| Check | Result | Time |
| --- | --- | --- |
| arcade-play-desktop-check.ts@2/2 | fail | 745.9 s |
| arena-world-check.ts@4/4 | fail | 258.6 s |
| card-art-fit-check.tsx@2/2 | pass | 223.0 s |
| names-fit-check.ts@4/6 | pass | 109.6 s |

### play26 (finished, 9 entries, 27.3 min)

| Check | Result | Time |
| --- | --- | --- |
| account-flow-check.ts | fail | 195.8 s |
| chat-report-check.ts | fail | 244.1 s |
| games-back-check.ts | pass | 45.4 s |
| home-join-double-tap-check.ts | pass | 38.2 s |
| nav-check.ts | pass | 120.8 s |
| pattern-overhaul-iceslide-levels-check.ts | timeout | 300.1 s |
| pattern-redesign-gravity-browser-check.ts | timeout | 300.1 s |
| three-tilt-browser-check.ts | fail | 319.4 s |
| transitions-check.tsx | pass | 72.4 s |

### play27 (finished, 4 entries, 13.1 min)

| Check | Result | Time |
| --- | --- | --- |
| strip-fit-check.ts@1/4 | pass | 228.8 s |
| strip-fit-check.ts@2/4 | pass | 179.7 s |
| strip-fit-check.ts@3/4 | pass | 188.6 s |
| strip-fit-check.ts@4/4 | pass | 189.5 s |

### play28 (finished, 6 entries, 15.5 min)

| Check | Result | Time |
| --- | --- | --- |
| battery-check.ts | pass | 164.1 s |
| live-art-motion-check.tsx | pass | 90.1 s |
| phone-gap-check.ts | pass | 194.3 s |
| practice-switch-check.ts | pass | 88.6 s |
| puzzle-frame-check.ts | fail | 239.5 s |
| small-text-check.ts | fail | 151.6 s |

### play29 (finished, 1 entries, 14.8 min)

| Check | Result | Time |
| --- | --- | --- |
| answer-board-size-check.ts | fail | 888.8 s |

### play-page-1 (finished, 6 entries, 16.9 min)

| Check | Result | Time |
| --- | --- | --- |
| first-impressions-screens-check.ts | pass | 241.3 s |
| hud-contrast-check.ts | fail | 204.0 s |
| intro-category-line-check.ts | pass | 93.6 s |
| leaderboards-daily-fit-check.ts | pass | 209.3 s |
| reveal-reduced-fit-check.ts | pass | 179.5 s |
| winner-name-fit-check.ts | pass | 83.7 s |

### play-theme-1 (finished, 10 entries, 45.2 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@1/80 | pass | 347.8 s |
| theme-check.tsx@9/80 | pass | 277.1 s |
| theme-check.tsx@17/80 | pass | 268.1 s |
| theme-check.tsx@25/80 | fail | 293.8 s |
| theme-check.tsx@33/80 | pass | 270.9 s |
| theme-check.tsx@41/80 | pass | 260.9 s |
| theme-check.tsx@49/80 | pass | 251.0 s |
| theme-check.tsx@57/80 | fail | 265.1 s |
| theme-check.tsx@65/80 | fail | 239.8 s |
| theme-check.tsx@73/80 | pass | 235.9 s |

### play-theme-2 (finished, 10 entries, 42.6 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@2/80 | pass | 247.8 s |
| theme-check.tsx@10/80 | pass | 246.1 s |
| theme-check.tsx@18/80 | pass | 253.6 s |
| theme-check.tsx@26/80 | fail | 250.8 s |
| theme-check.tsx@34/80 | pass | 277.3 s |
| theme-check.tsx@42/80 | pass | 262.7 s |
| theme-check.tsx@50/80 | pass | 246.6 s |
| theme-check.tsx@58/80 | pass | 265.1 s |
| theme-check.tsx@66/80 | pass | 252.6 s |
| theme-check.tsx@74/80 | pass | 251.1 s |

### play-theme-3 (finished, 10 entries, 42.4 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@3/80 | pass | 244.0 s |
| theme-check.tsx@11/80 | pass | 249.2 s |
| theme-check.tsx@19/80 | pass | 251.5 s |
| theme-check.tsx@27/80 | fail | 262.5 s |
| theme-check.tsx@35/80 | fail | 269.9 s |
| theme-check.tsx@43/80 | pass | 265.0 s |
| theme-check.tsx@51/80 | pass | 246.3 s |
| theme-check.tsx@59/80 | pass | 268.1 s |
| theme-check.tsx@67/80 | pass | 242.3 s |
| theme-check.tsx@75/80 | pass | 245.0 s |

### play-theme-4 (finished, 10 entries, 41.6 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@4/80 | pass | 246.5 s |
| theme-check.tsx@12/80 | pass | 257.4 s |
| theme-check.tsx@20/80 | pass | 239.4 s |
| theme-check.tsx@28/80 | pass | 244.6 s |
| theme-check.tsx@36/80 | pass | 257.8 s |
| theme-check.tsx@44/80 | pass | 262.8 s |
| theme-check.tsx@52/80 | pass | 254.5 s |
| theme-check.tsx@60/80 | pass | 244.9 s |
| theme-check.tsx@68/80 | pass | 246.9 s |
| theme-check.tsx@76/80 | pass | 243.5 s |

### play-theme-5 (finished, 10 entries, 42.5 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@5/80 | pass | 258.5 s |
| theme-check.tsx@13/80 | pass | 256.0 s |
| theme-check.tsx@21/80 | pass | 244.5 s |
| theme-check.tsx@29/80 | pass | 253.1 s |
| theme-check.tsx@37/80 | pass | 263.4 s |
| theme-check.tsx@45/80 | pass | 261.3 s |
| theme-check.tsx@53/80 | pass | 264.4 s |
| theme-check.tsx@61/80 | pass | 245.6 s |
| theme-check.tsx@69/80 | pass | 260.9 s |
| theme-check.tsx@77/80 | pass | 242.5 s |

### play-theme-6 (finished, 10 entries, 43.2 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@6/80 | pass | 238.4 s |
| theme-check.tsx@14/80 | pass | 270.0 s |
| theme-check.tsx@22/80 | pass | 261.7 s |
| theme-check.tsx@30/80 | pass | 272.2 s |
| theme-check.tsx@38/80 | pass | 251.8 s |
| theme-check.tsx@46/80 | pass | 263.5 s |
| theme-check.tsx@54/80 | pass | 261.8 s |
| theme-check.tsx@62/80 | fail | 254.7 s |
| theme-check.tsx@70/80 | fail | 253.2 s |
| theme-check.tsx@78/80 | fail | 267.1 s |

### play-theme-7 (finished, 10 entries, 41.2 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@7/80 | pass | 259.4 s |
| theme-check.tsx@15/80 | fail | 252.7 s |
| theme-check.tsx@23/80 | pass | 257.0 s |
| theme-check.tsx@31/80 | pass | 253.2 s |
| theme-check.tsx@39/80 | pass | 246.9 s |
| theme-check.tsx@47/80 | pass | 239.6 s |
| theme-check.tsx@55/80 | pass | 243.1 s |
| theme-check.tsx@63/80 | fail | 239.7 s |
| theme-check.tsx@71/80 | pass | 234.8 s |
| theme-check.tsx@79/80 | fail | 245.0 s |

### play-theme-8 (finished, 10 entries, 43.0 min)

| Check | Result | Time |
| --- | --- | --- |
| theme-check.tsx@8/80 | pass | 255.6 s |
| theme-check.tsx@16/80 | pass | 261.7 s |
| theme-check.tsx@24/80 | pass | 259.6 s |
| theme-check.tsx@32/80 | pass | 265.9 s |
| theme-check.tsx@40/80 | pass | 274.5 s |
| theme-check.tsx@48/80 | pass | 259.0 s |
| theme-check.tsx@56/80 | pass | 260.2 s |
| theme-check.tsx@64/80 | fail | 258.2 s |
| theme-check.tsx@72/80 | pass | 242.4 s |
| theme-check.tsx@80/80 | pass | 240.3 s |

### play-nowrap-1 (finished, 12 entries, 43.3 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@1/108 | pass | 196.9 s |
| no-wrap-check.tsx@10/108 | pass | 238.1 s |
| no-wrap-check.tsx@19/108 | pass | 218.2 s |
| no-wrap-check.tsx@28/108 | pass | 214.1 s |
| no-wrap-check.tsx@37/108 | pass | 217.2 s |
| no-wrap-check.tsx@46/108 | pass | 213.3 s |
| no-wrap-check.tsx@55/108 | pass | 205.3 s |
| no-wrap-check.tsx@64/108 | pass | 211.0 s |
| no-wrap-check.tsx@73/108 | pass | 220.5 s |
| no-wrap-check.tsx@82/108 | fail | 200.7 s |
| no-wrap-check.tsx@91/108 | fail | 253.5 s |
| no-wrap-check.tsx@100/108 | pass | 208.5 s |

### play-nowrap-2 (finished, 12 entries, 41.4 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@2/108 | pass | 198.5 s |
| no-wrap-check.tsx@11/108 | pass | 211.6 s |
| no-wrap-check.tsx@20/108 | pass | 204.6 s |
| no-wrap-check.tsx@29/108 | pass | 216.0 s |
| no-wrap-check.tsx@38/108 | pass | 195.7 s |
| no-wrap-check.tsx@47/108 | fail | 212.5 s |
| no-wrap-check.tsx@56/108 | pass | 211.8 s |
| no-wrap-check.tsx@65/108 | pass | 201.6 s |
| no-wrap-check.tsx@74/108 | pass | 201.4 s |
| no-wrap-check.tsx@83/108 | fail | 201.4 s |
| no-wrap-check.tsx@92/108 | pass | 223.1 s |
| no-wrap-check.tsx@101/108 | pass | 202.9 s |

### play-nowrap-3 (finished, 12 entries, 40.8 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@3/108 | pass | 216.0 s |
| no-wrap-check.tsx@12/108 | pass | 199.8 s |
| no-wrap-check.tsx@21/108 | pass | 200.3 s |
| no-wrap-check.tsx@30/108 | pass | 210.9 s |
| no-wrap-check.tsx@39/108 | pass | 196.3 s |
| no-wrap-check.tsx@48/108 | pass | 198.9 s |
| no-wrap-check.tsx@57/108 | pass | 203.6 s |
| no-wrap-check.tsx@66/108 | pass | 202.0 s |
| no-wrap-check.tsx@75/108 | pass | 207.2 s |
| no-wrap-check.tsx@84/108 | pass | 196.1 s |
| no-wrap-check.tsx@93/108 | pass | 210.2 s |
| no-wrap-check.tsx@102/108 | pass | 207.8 s |

### play-nowrap-4 (finished, 12 entries, 44.0 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@4/108 | fail | 237.4 s |
| no-wrap-check.tsx@13/108 | fail | 233.9 s |
| no-wrap-check.tsx@22/108 | pass | 212.8 s |
| no-wrap-check.tsx@31/108 | pass | 227.6 s |
| no-wrap-check.tsx@40/108 | pass | 206.1 s |
| no-wrap-check.tsx@49/108 | fail | 242.5 s |
| no-wrap-check.tsx@58/108 | pass | 214.6 s |
| no-wrap-check.tsx@67/108 | pass | 215.7 s |
| no-wrap-check.tsx@76/108 | pass | 206.4 s |
| no-wrap-check.tsx@85/108 | pass | 218.2 s |
| no-wrap-check.tsx@94/108 | pass | 226.3 s |
| no-wrap-check.tsx@103/108 | fail | 199.6 s |

### play-nowrap-5 (finished, 12 entries, 42.8 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@5/108 | fail | 211.5 s |
| no-wrap-check.tsx@14/108 | pass | 227.9 s |
| no-wrap-check.tsx@23/108 | pass | 216.8 s |
| no-wrap-check.tsx@32/108 | pass | 209.0 s |
| no-wrap-check.tsx@41/108 | pass | 198.8 s |
| no-wrap-check.tsx@50/108 | pass | 230.5 s |
| no-wrap-check.tsx@59/108 | pass | 196.8 s |
| no-wrap-check.tsx@68/108 | fail | 210.1 s |
| no-wrap-check.tsx@77/108 | pass | 206.3 s |
| no-wrap-check.tsx@86/108 | pass | 214.9 s |
| no-wrap-check.tsx@95/108 | pass | 227.4 s |
| no-wrap-check.tsx@104/108 | fail | 220.6 s |

### play-nowrap-6 (finished, 12 entries, 46.2 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@6/108 | pass | 245.7 s |
| no-wrap-check.tsx@15/108 | pass | 217.6 s |
| no-wrap-check.tsx@24/108 | pass | 217.8 s |
| no-wrap-check.tsx@33/108 | pass | 209.0 s |
| no-wrap-check.tsx@42/108 | pass | 221.0 s |
| no-wrap-check.tsx@51/108 | fail | 234.0 s |
| no-wrap-check.tsx@60/108 | pass | 238.8 s |
| no-wrap-check.tsx@69/108 | pass | 244.6 s |
| no-wrap-check.tsx@78/108 | pass | 240.5 s |
| no-wrap-check.tsx@87/108 | pass | 256.7 s |
| no-wrap-check.tsx@96/108 | pass | 231.5 s |
| no-wrap-check.tsx@105/108 | pass | 214.5 s |

### play-nowrap-7 (finished, 12 entries, 46.1 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@7/108 | pass | 265.5 s |
| no-wrap-check.tsx@16/108 | pass | 242.7 s |
| no-wrap-check.tsx@25/108 | pass | 246.8 s |
| no-wrap-check.tsx@34/108 | pass | 209.1 s |
| no-wrap-check.tsx@43/108 | pass | 219.7 s |
| no-wrap-check.tsx@52/108 | pass | 234.6 s |
| no-wrap-check.tsx@61/108 | pass | 214.6 s |
| no-wrap-check.tsx@70/108 | fail | 256.0 s |
| no-wrap-check.tsx@79/108 | pass | 223.3 s |
| no-wrap-check.tsx@88/108 | pass | 227.8 s |
| no-wrap-check.tsx@97/108 | pass | 212.1 s |
| no-wrap-check.tsx@106/108 | pass | 215.9 s |

### play-nowrap-8 (finished, 12 entries, 44.4 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@8/108 | pass | 250.4 s |
| no-wrap-check.tsx@17/108 | fail | 229.9 s |
| no-wrap-check.tsx@26/108 | pass | 213.0 s |
| no-wrap-check.tsx@35/108 | pass | 210.0 s |
| no-wrap-check.tsx@44/108 | pass | 216.8 s |
| no-wrap-check.tsx@53/108 | pass | 214.0 s |
| no-wrap-check.tsx@62/108 | pass | 209.0 s |
| no-wrap-check.tsx@71/108 | pass | 236.7 s |
| no-wrap-check.tsx@80/108 | pass | 223.3 s |
| no-wrap-check.tsx@89/108 | fail | 237.5 s |
| no-wrap-check.tsx@98/108 | pass | 208.1 s |
| no-wrap-check.tsx@107/108 | pass | 214.0 s |

### play-nowrap-9 (finished, 12 entries, 41.7 min)

| Check | Result | Time |
| --- | --- | --- |
| no-wrap-check.tsx@9/108 | pass | 226.9 s |
| no-wrap-check.tsx@18/108 | pass | 217.3 s |
| no-wrap-check.tsx@27/108 | pass | 215.0 s |
| no-wrap-check.tsx@36/108 | pass | 221.3 s |
| no-wrap-check.tsx@45/108 | pass | 218.8 s |
| no-wrap-check.tsx@54/108 | pass | 205.3 s |
| no-wrap-check.tsx@63/108 | pass | 200.7 s |
| no-wrap-check.tsx@72/108 | pass | 206.7 s |
| no-wrap-check.tsx@81/108 | pass | 190.1 s |
| no-wrap-check.tsx@90/108 | pass | 206.2 s |
| no-wrap-check.tsx@99/108 | pass | 193.3 s |
| no-wrap-check.tsx@108/108 | pass | 202.2 s |
