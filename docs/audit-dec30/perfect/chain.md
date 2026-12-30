# Don’t Break the Chain · #35 · Speed

## Before editing

The game works best when you find the second gem as your hand lands on the first. A runner who only looks for one gem at a time can still chase the ring. The brief's prompt is around the current **example** at the top, never the answer on the field. Removing that prompt would turn recovery into a memory test. I'd keep a clock and let the gems carry more of the information.

* In local Chromium, 390 × 844, Normal, seed 41030, Play to Go took 4,728 / 5,036 / 4,081 ms. A first press counts immediately. A break disabled all twenty buttons on the same board for 600 ms. The animation of falling links can outlast the lock. All 20 gems plus Menu can be pressed at the opening, with four DOM words and no numbers (1.41% text). At 375 × 667 the same four words occupy 1.86%. Desktop has 13 words, three numbers and 21 targets. The fields are 375 × 503, 390 × 648 and 554 × 622, respectively. The first picture has no clipped text.
* On desktop, focusing the correct button and pressing Enter left the count at zero. The game handles pointer down only. The shared cursor has arrow and Space support. A click three pixels beyond the first correct button on open cloth also left the count at zero. The hit boxes are squares even for the circles. At 390 px wide one side of the box is 70 px. On **7,187 of 57,600** Normal placements at three sizes the square intersects at least one later button. Browser stacking decides a press in those corners. Leave every gem at least its present size.
* A scan of **3,600 boards** (120 deals per level) found each required charm exactly once. The shape and colour constraints are sound. But one board showed the same decoy ten times on Easy and another showed one eight times on Normal. The frame also reuses slot numbers across boards. A success pulse on one can land on a completely different charm in the next row. The arrow flashes in the current direction before a reversal. It doesn't point to the coming start.
* The D3 ladder stops the hand at the first wrong choice even though today's rules let it continue. I kept that comparison but also wrote hands that play on. In 250 D3 elite attempts a level, 207 / 165 / 130 / 97 made full time with no break. The fastest were 18.16 / 30.49 / 38.12 / 45.01 seconds. The time caps are 30 / 33 / 40 / 50 seconds. Easy gives away **twelve seconds** and the Expert reward disappears with a lot of pace left to show.

| Clean hand | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| Good, seconds | 21.48 | 35.80 | 43.20 | 50.84 |
| Great, seconds | 17.76 | 29.60 | 35.76 | 42.16 |
| Good → great score | 200 → 200 | 193 → 200 | 195 → 200 | 199 → 200 |
| Gap | 0 | 7 | 5 | 1 |

`scripts/audit/perfect/chain.ts` allows 820 / 665 ms per charm respectively, plus 300 ms to read a fresh board and 120 ms per reversed link. These are controlled inputs for the server, not a claim about a player's speed. The first diagnostic missed one Expert timeout in the slower 1,000 ms hand, where the 1,420 ms first reversed tap runs past a 1,400 ms deadline. The final comparison includes that lapse and plays on.

## Plan

Give new deals a fresh stamp. Keep the cycle lengths, links, time limits, vertical space, locations and unique matches. Cap identical decoys at four. Give an advance signal for a reversal and make the preview less insistent once players have learned it. Let a player **press one gem and lift on a second** without tracing a required path. The risk is the same broken row if the landing is wrong. Make single taps generous and deterministic, fix keyboard activation, and get back to play in about a third of a second after a break. Give the answer panel a specific missed pair or best row. Keep launch, finish and recovery on the same replay path.

Try 19 / 32 / 39 / 47 seconds for full speed. That retains 117 / 68 / 30 / 22 perfect results in the recorded 250-hand D3 comparison. Keep 150 for completing the chain, 30 for speed, 20 for accuracy and the five-point deduction per break. The existing checks name some old speed thresholds. They remain exactly as written pending approval. Preserve revision 5's 600 ms restart and all old grading.

## Recheck during play

A complete desktop run on new controls, with one break on the first row, reached the box and reveal at 195. The box totals 150 + 30 + 15 and can stay. The reveal said 40 of 40, Full chain and 40/40, then showed the same time as the shared header. It didn't say which of the 20 gems cost those five points. Replace the repeated figures in Chain's panel with the actual pair at each mistake, or the fastest row if there were none. Steer clear of the surrounding frame.

## What shipped in this branch

**Rebuilt selection and recovery.** Revision 6 makes a pair a decision. Spot two charms, press one and lift over the next to save a second approach. The press counts at once. A wrong landing breaks the row. Nothing between the endpoints counts. A cancelled touch keeps its first press, and a board change or resize invalidates the landing. A stationary finger cannot collect the next board. Both ends send ordinary timed selections to the same server replay. There is no separate gesture score.

* A single press has five extra pixels of leeway and goes to the nearest centre. The landing must be deliberate, within 47% of a button width of its centre. The decision is independent of the required answer. Enter and Space on a focused charm work. The shared arrow cursor remains available.
* A linked charm dims and carries a tick. A white outline marks the prospective second pick. After the first row, on Normal upwards, the preview ring dims between taps while more than 55% of the window remains. A three-second pause before starting or restarting brings a reminder at the top. No answer is marked on the field. The gold arrow shows the coming direction for two links before either turn. The current arrow stays blue.
* The sound now climbs within a row. Climbing across 55 links could request more than 23 times the sample rate. A hit pulse dies with its board. The two idle timers replace a continuous pre-press animation loop. The field is memoised independently of the timer, the encoded log only changes on input or finish, and reduced motion suppresses the new transitions. The signed field and necklace stay the same. The existing loss animation uses the links still held.
* Replace only the fifth and later copies of an identical decoy. Each replacement shares a shape or colour with a required charm and takes no extra draws from the room generator. The worst repeat across the same boards went from 10 / 8 / 6 / 5 to 4 / 4 / 4 / 4. Each needed charm still occurs exactly once. A break rests for 340 ms. Revision 5 keeps 600 ms, its original boards and its full-speed times.
* The performance box keeps the server's breakdown. The answer panel shows the correct and chosen charms together, or the missed charm and “The ring ran out”. Step in either direction through all the breaks. Clean runs show the quickest complete row in actual tap order. With no complete row and no break the panel gives the next match. The surrounding frame is unchanged.
* The [guide](../../build-dec-2026/intro-guide/chain.md), [brief](../../design/game-briefs-dec30/chain.md) and [game rules](../../gameplay/games/chain.md) now agree. The 14.6 s intro shows a pair, a miss, the turn and recovery. Re-exported both tile sizes and the poster and checked the new intro against the December comparison sheet.

## Measured again

| Normal opening or interruption | Before | After |
|---|---:|---:|
| Play to first input, alternating builds, median | 3,997 ms | 4,218 ms |
| Additional wait from Go | 0 ms | 0 ms |
| Longest forced pause in play | 600 ms | 340 ms |
| Simultaneous opening targets including Menu | 21 | 21 |
| Words / numbers, each narrow size | 4 / 0 | 4 / 0 |
| Words / numbers, desktop | 13 / 3 | 13 / 3 |
| 375 / 390 / desktop field in CSS pixels | 375 × 503 / 390 × 648 / 554 × 622 | 375 × 503 / 390 × 648 / 554 × 622 |

The separate first run after editing took 6,368 / 5,434 / 4,299 ms with the build and other checks active. The repeat interleaved the old and new browser bundles on their respective seed 41030 deals. Three alternating sets (nine launches per version) gave set medians of 3,832 / 3,997 / 4,907 ms before and 4,218 / 4,344 / 4,189 ms after. Retain the 221 ms difference in the table. I can't attribute it reliably to the puzzle. With `pair.ts --steps`, the median from intro header to board mount was 3,796 → 3,872 ms and mount to Go 151 → 109 ms on the last set. The same countdown serves the other games. The opening test supplies the public deal in memory. `generation.ts chain 500` separately put median Normal generation at 0.347 → 0.435 ms. Each board still takes input as soon as it appears. Text area stayed at 1.86% / 1.41% / 3.02%. “Next” adds one word only before a turn. No clipped opening text or browser errors on the measured runs.

| Level | Full speed before → after | Good → great now | Gap before → after | D3 elite 200s before → after, 250 trials |
|---|---|---|---|---|
| Easy | 30 → 19 s | 198 → 200 | 0 → 2 | 207 → 117 |
| Normal | 33 → 32 s | 191 → 200 | 7 → 9 | 165 → 68 |
| Hard | 40 → 39 s | 194 → 200 | 5 → 6 | 130 → 30 |
| Expert | 50 → 47 s | 195 → 200 | 1 → 5 | 97 → 22 |

The level clocks, deadlines, row sizes and reversal counts stay put. Easy still has six seconds per early match and no reversal. Normal gives a complete row in reverse. Expert asks for three reversals and a final 1.4 s window including the board change. Retaining recovery matters on that level. The faster Normal hand lost six points when it broke once, five for the miss and one for regaining its place. These margins describe controlled logs, not observed players.

## Why the 200 route works for any deal

`longCycle` accepts unique shape and colour pairs. `chainLongBoardFaces` includes each once and rejects every duplicate of a required pair. The new cap only changes non-matches and rejects those same required faces. Reversing the row simply permutes its matches. Pick each of these unique indices at time `round(link × fullTimeMs / totalLinks)`, counting from one. The longest interval is 840 ms on Expert. Even the smallest window allows 1,400 ms, and each final timestamp is the level's full-speed boundary, inside the round clock. No snap, no repeat, no hidden draw. The server proof below constructs this route from the actual contents of each sampled deal.

## Checks

* **PASS** `scripts/audit/perfect/chain.ts` on all 480 solved hands through `gradeAnswer` and all 2,880 saved revision 5 grade comparisons. **PASS** `history.ts chain` on 144 older deal snapshots. **PASS** `chain-boundary.ts 400` on 1,600 paired generations. Each reached exactly 200 at the new cap, stayed at 200 on a duplicate used charm, earned 199 a millisecond later and fell short of 200 at 300 ms late, including with a false time claim. Every one-break recovery earned 195. Deadlines were inclusive and a press one millisecond before a restart was ignored. All 403,200 centre selections and 806,398 unambiguous four-pixel near misses chose their intended charm across three sizes. On 49,616 overlaps, reversing the buttons kept the nearer centre.
* **PASS** `chain-play.ts` in stepped Chromium. A Normal desktop round used Enter, mouse, the three-pixel miss, deliberate lifts and a release across a change of board for 200. A separate run used Space with a focused charm. Normal 375 × 667 with one wrong choice and one timeout scored 190. Both review arrows switched the correct pairs. Expert 390 × 844 scored 200 on 56 links. Crossing a decoy and cancelling a touch did not select a second charm. The finish, box and review were inspected on each. On Easy a six-link run followed by silence lost just the unfinished pair. The server kept four links for 22 points and a best run of six. That loss revealed a duplicate link total in the panel under the shared header. The panel now reports rows completed on a loss. A repeat at 375 × 667 showed one of six rows and the red triangle at link seven. No physical device test.
* **PASS** `staged-demos-check chain`, 124 assertions, after a first draft ran 12.8 seconds and failed the existing 14 s minimum. The new-stamp recording gives the paired stroke and upcoming turn longer. **PASS** `audit/perfect/demo.ts chain`, five clips inspected. **PASS** `demo-intro-check chain` with and without a recording and `bottom-clearance-check chain` at four emulated fits. The temporary local server logged request aborts as browser contexts closed. There were no page exceptions in the play runs.
* **PASS** `chain-cycles-check`, `chain-time-check`, `depth-chain-check`, `stopwatch-chain-check`, `standard-attention-check` and `speed-levels-check` (787 assertions). **PASS** `d3-ladder.ts chain --deals=250` as a measurement.
* **PASS** `design-lint-check`, `difficulty-check`, `game-catalogue-check`, `game-guide-check`, `intro-score-text-check`, `practice-bests-check`, `practice-goals-check`, `game-page-poster-check`, `reveal-palette-check` and `tile-scenes-check`. ESLint on the new components and diagnostics, the live driver and demo script **PASS** after replacing the driver's untyped browser bindings.
* **PASS** `d3-speed-ladder-check`, `pattern-attention-speed-review-fixes-check`, `reveal-score-check` and `speed-overhaul-check`. The reveal check passed again on all 2,202 stored rows after the final title change. The generation and paired-start diagnostics also passed ESLint. **PASS** `tsc --noEmit`, the release build with 220 named server functions, script format checks on the new files and the audit's local Markdown links.
* **FAIL** `depth-topup-check`, 5,821 of 5,822 passed. The Sudoku median is 148 against 150–165. Part 15/26 reproduced the same failure before the edits. See [shared results](README.md) for the independent historical room comparison.
* **FAIL** `chain-agreed-check` and **FAIL** `repeat-check chain-agreed-check` in all ten runs, 46,083 assertions passed and 504 failed per run. The test uses the old times for 240 clean runs, 240 runs with a repeated tap, 20 Easy retries and the four level totals. The duplicated tap has no charge at the new boundary. The slower original hand is short of full speed even without the duplicate.

### Follow-up · the exact Easy boundary

I applied Normal 32, Hard 39, Expert 47 and left Easy at 30 for a first run of `chain-agreed-check`. **Fail**, 46,266 passed, 141 failed, all Easy. Each of the other levels made 200 on 60 of 60. Easy made 200 on zero of 60. The check asks for 200 at the stated time, then less than 200 three tenths later.

**Pass** · `bun scripts/audit/perfect/chain-times.ts` replayed the same 24 correct links on each of those 60 Easy deals at nine finishing times. All 540 had zero breaks. The server produced the same result on every seed at each time.

| Finish | 17.760 s | 18.999 s | 19.000 s | 19.001 s | 19.300 s | 20 s | 21.480 s | 24 s | 30 s |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Points | 200 | 200 | 200 | 199 | 199 | 199 | 198 | 196 | 192 |

The only whole second that satisfies both assertions is 19. The 60 s round length and revision 6’s 19 s full-speed boundary are unchanged. The decision for play review remains whether the 2-point gap between the two clean hands is worth the tougher 200 on Easy. Under the old boundary those two hands tied.

Applied to `scripts/chain-agreed-check.ts:71` under Joe's conditional approval. No game code or assertion changed in this follow-up.

```diff
-const FULL_S: Record<Lv, number> = { easy: 30, normal: 33, hard: 40, expert: 50 };
+const FULL_S: Record<Lv, number> = { easy: 19, normal: 32, hard: 39, expert: 47 };
```

**Pass** · `chain-agreed-check` at 19 / 32 / 39 / 47, 46,327 assertions. **Pass** · `repeat-check chain-agreed-check`, 10 of 10. **Pass** · `CHECKS_FULL=1 bun scripts/chain-agreed-check.ts`, 293,847 assertions and 400/400 perfect at each level. **Pass** · ESLint on the boundary diagnostic after correcting one line break.

## Authorised stamp and count lines

`scripts/chain-agreed-check.ts`

```diff
-    ok(p.chainDepthRev === 5 && total === LINKS[level] && block === CHARMS[level] && p.boards.length === total / block && p.cycles!.every((c) => c.length === CHARMS[level]) && chainTimeLimitMs(p) === CLOCK_S[level] * 1000, `${name}: the level's links, charms, boards and clock`);
+    ok(p.chainDepthRev === 6 && total === LINKS[level] && block === CHARMS[level] && p.boards.length === total / block && p.cycles!.every((c) => c.length === CHARMS[level]) && chainTimeLimitMs(p) === CLOCK_S[level] * 1000, `${name}: the level's links, charms, boards and clock`);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "chain": "chainClockRev=1 chainCycleRev=1 chainDepthRev=5 chainTimeRev=1 puzzleScoreRev=3 rulesVersion=2 speedPar=1",
+  "chain": "chainClockRev=1 chainCycleRev=1 chainDepthRev=6 chainTimeRev=1 puzzleScoreRev=3 rulesVersion=2 speedPar=1",
```
