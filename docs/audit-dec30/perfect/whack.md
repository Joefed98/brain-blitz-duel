# Bonk · #41 · Speed

## Before touching the live picture

The fairground already fills 375 × 551 and 390 × 728. At 1440 × 900 the board is 632 × 800. The banner stays clear of the burrows. On the fixed Normal deal, twelve tap regions share a single lawn, plus Menu. Four words and two numbers occupy 1.43% at 390. I would keep the field, type and animation timings.

Two initial production starts per size on the merged reference. Normal Practice, fresh Chromium contexts, six seconds of contacts. Timings in ms. Re-run the reference interleaved with the candidate for the final comparison. The first 390 trial contained a 1,259 ms gap during play.

| Width | Play | Loader / longest start frame | Blank | Mean / p95 / max frame | Input / next p95 | CPU ms/s | Contacts | Field |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| 375 | 4,142 | 718 / 302 | 0 | 18 / 26.4 / 183 | 79.3 / 93.7 | 384 | 20/20 | 375 × 551 |
| 390 | 6,493 | 613 / 1,276 | 0 | 29 / 35.9 / 680 | 184 / 301 | 481 | 20/20 | 390 × 728 |
| 1440 | 4,019 | 576 / 207 | 0 | 17.9 / 24.5 / 96.2 | 4.9 / 18.2 | 291 | 20/20 | 632 × 800 |

For seed slot 41030 the in-memory Practice harness called Start at 3,558 / 3,747 / 3,613 ms. A scoring target first appears 30 ticks later. That is 4,113 ms from Play at the median. The longest stretch outside all scoring windows is 160 ticks (2,667 ms). The longest time between new scoring opportunities is 212 ticks (3,533 ms), including time with a gopher already up.

The stage calls `whackGame.init(seed)` as a `useRef` argument. React ignores the new value but JavaScript builds the whole seeded schedule again on every render. The same component renders on hits, misses and appearances, even though this revision's live banner only uses the hat, switch flash and countdown. Inside the last three seconds the ring takes 48 steps. The lawn copies its whole background and composites every raised figure again even when every pixel is stationary. Two runs on the original rendering code across the first hat switch measured 1.67–2.06 ms per draw at 390 × 728 with 2× backing pixels and forced readback.

## Decisions left to Joe

- **Impossible challenge on a real deal.** Normal seed slot 444899 deals seed 1412332962. The proof route hit 58 of 58. Combo king asks for 60 with no mistake. No sequence can do it there.
- **A tap can cost points on a visible gopher.** On the retirement tick `stepAgreed` expires the target before testing the tap. `drawBonkFair` still draws a fully raised gopher, then sinks it for eight more ticks. The posted tap is assigned to the next update, even when that frame has several ticks to process. I will leave both the window and the feedback alone.
- **The ceiling hides misses.** Removing the first hit from the 200 route still earned 200 on every sampled Easy and Normal deal. The Normal averages at 267 / 333 / 367 / 400 / 433 ms recognition time were 200 / 200 / 200 / 199.97 / 199.90. The hit and quick shares saturate at 97% and 70% on Normal.

## Replay baseline

`audit/perfect/whack.ts 72` used 72 seed slots and 15 server-graded hands per level per deal on revision 8. The 288 proof routes all reached 200. The good and great hands are the repository's player models.

| Level | Different deals | Eligible targets | First chance, latest | Longest idle | Longest between chances | Average / good / great | Gap |
|---|---:|---:|---:|---:|---:|---|---:|
| Easy | 57 | 37–58 | 4.65 s | 5.77 s | 7.27 s | 133.74 / 174.29 / 188.03 | 13.74 |
| Normal | 72 | 58–89 | 4.25 s | 4.47 s | 5.35 s | 107.01 / 167.96 / 185.31 | 17.35 |
| Hard | 55 | 61–83 | 2.77 s | 6.37 s | 7.23 s | 105.17 / 161.57 / 180.13 | 18.56 |
| Expert | 58 | 59–86 | 3.17 s | 5.13 s | 5.97 s | 92.44 / 154.74 / 176.38 | 21.64 |

## Plan

Initialise state once per mount, keep banner renders for visible changes and leave every simulated tick, tap, cue and draft intact. Keep drawing through the whole rise, fall, sweep, success, wrong tap, miss pulse, motion change and finish. Reuse only an identical, settled lawn. Compare the pictures, including during a resize and under reduced motion. No changes to revision 8, the deal, scoring, controls, demo, guide, tile or brief.

## Before correcting the review

On the original bundle at 375 × 667 I pressed burrow 0 while it was empty (tick 7), just before its colour came on (1262) and after the switch (1283). Both the stage and the server counted one hit and two mistakes. The performance box listed both deductions. The map showed **one hit and zero mistakes**. It counted the final target states. An empty press has no target and a later correct hit overwrites the early wrong one. I will have Bonk's own map count the mistakes the existing replay actually charges. Keep the shared frame, input ordering and score calculation intact. Check the physical size of the numbers after the map scales to fit.

In a separate trial the first gold gopher on this deal retired at tick 84. I tapped its centre at tick 84, while the captured picture showed its whole face and hat. The simulation reported one empty tap, no hit. This confirms the decision above.

On a mistake the map already knew about, `whack-play.ts --stepped --small --badge` measured a 71.93 px burrow, 12 px hit count and **8 px** red mistake count after scaling. Increase the two numbers and contrast inside the existing burrows. Leave the grid, header, result panel and frame sizes alone.

## What changed

Bonk builds the opening schedule once and makes another only for a new seed. A new hat, flash, second or ring segment still updates the fairground banner. The lawn and sounds still get every simulation frame. If a stationary lawn has its previous pixels, the live renderer skips copying them again. A hit, rise, retirement, miss pulse, sweep, different fit, new schedule or restored context forces paint. The clock, input queue, visual durations, rules, tutorial, tile, level settings and stamps are as before.

The map now takes the burrow number when replay actually increments a mistake counter. The optional notification carries no game state, cannot choose an input and is absent during grading. The map reuses that one replay for the unchanged answer. The same three contacts at 375 now show **one hit and two mistakes** on burrow 0. Both grades are 0 with one hit, one wrong and one empty. No new field is stored. The compact map's digits measure **12 → 13.3 px** for hits and **8 → 12 px** for the mistake badge. Burrows remain 71.93 px. Increased the contrast of the idle zero and numbered each burrow in its accessible label.

## Isolated draw and input checks

- **Pass** · `whack-paint.ts` matched every pixel of the full renderer on 9,122 frames across four levels, two motion settings, resizes, a simulated restoration, hits, wrong hats, hedgehogs, an empty tap and switches. The live path made 7,898 ground copies. A scratch variant allowing the last partly drawn pixel to stand failed on Easy by tick 2 at 390 and 0.75×. That fit still takes the full draw.
- **Pass** · `whack-paint.ts --time` alternated live and full draws for 120 ticks across the first flip, with one warm-up and five batches per path, reading back a pixel each tick. Median ms per frame were 0.390 → 0.307 at 375 × 551, 1.188 → 1.013 at 390 × 728 (2×), 0.717 → 0.648 at 632 × 800 and 0.753 → 0.604 at 776 × 980.
- **Pass** · `whack-play.ts --stepped` on Normal executed all 62 correct Chromium touch emulations through the existing handler, scored 200 through the server entry point and reached the box and map. `--desktop` and `--desktop --keys` each scored the first 12 hits in 12 presses. `--small --retired` reproduced the lost target. `--small --map` and `--small --badge` verified the corrected count and type size. These checks advance Chromium's clock by hand. The timings below use its real clock.
- **Pass** · `opening.ts --all-levels` and `--desktop` on both builds preserved all twelve field sizes, menu and lawn, word counts, number counts and text coverage. No clipping, ellipses, text under 12 px or page errors in the DOM and SVG samples. At 1280 × 800 the field stayed 562 × 704.
- **Pass** · `history.ts whack` matched all 144 recorded deals. `whack.ts 72 --compare` matched all 4,320 previously captured grades again after the map change, including the same 288 perfect routes and all four skill gaps above.
- **Fail** · `CHECKS_FULL=1 whack-agreed-check` on the reference and candidate. Each passed 30,698 assertions and failed one. All 1,200 dealt puzzles reached 200 on each build. The sole failure is the separate Combo king target. This check's Normal sample had a minimum of 59, different seed slots from the 58 above. The line is unchanged.

```ts
  ok(level !== "normal" || fewest >= 60, `normal: Combo king's 60 can be reached on every deal (${fewest} at least)`);
```

## Round and other checks

The settled 390 review fit all twelve burrows, numbers, legend and controls. In an intermediate stepped screenshot, a travelling score covered part of “Finished” in the shared header. It cleared in the settled capture. The stepped clock advances simulation and CSS on different schedules. I have no evidence of a persistent overlap. The shared header and review frame are untouched.

- **Pass** · `arcade-play-check whack` on the narrow dev page, 945 ticks, 24.5 ms per frame. `arcade-device-bottom-check whack` passed all six Chromium geometries with 16 px clearance. `bottom-clearance-check whack` passed with and without the emulated home bar.
- **Pass** · `staged-demos-check whack`, 66 assertions. `design-lint-check --base=HEAD` passed after formatting. The first run flagged four added lines. The tile uses the existing art. The live scene passed the separate pixel comparison.
- **No coverage** · `arcade-self-replay-check 40 whack` selected zero. The earlier `arcade-fx-check` passed 317,698 assertions across 65 registered games and does not cover this game. For Bonk use the direct runs above.
- **Fail** · ESLint on the three existing TypeScript files. Formatting errors before → after were 79 → 78 in the painter, 3 → 2 in the replay module and 92 → 88 in the puzzle component. Warnings fell from eight to seven. The existing Fast Refresh warning on `Reveal` moved with the function. No added line has a lint error.

- **Pass** · `arcade-fill-check whack` on the production build, no seam at 414 × 896 or 390 × 844.
- **Pass** · `no-overcharge-check`, `overcharge-o4-check` and the quick `depth-bonk-check`, `reveal-score-check`, `speed-overhaul-check`, `speed-redesign-check`, `whack-agreed-check` and `whack-check` before the map fix.
- **Pass** · Final quick `depth-bonk-check` (2,727), `replay-check` (20,024 across 764 runs, including all 452 in the fixture), `reveal-fold-check`, `reveal-score-check`, `speed-demos-check` (54), `speed-overhaul-check` (932), `speed-redesign-check` (294), `tap-mapping-check` (1,910 drawn targets, 16 report-only), `whack-agreed-check` (6,257) and `whack-check`. No changes to checks, stored runs or lockfile.


## Where the earlier tuning pass stopped

The switch to a common 24-game measurement came after four complete pairs at 375 and one at 1440, before an alternating pair at 390. These are all complete pairs from that test. Keep the common 2.4-second screen separate from this six-second one. I stopped the remaining per-game runs at the change of plan. The tests through this point cover the existing 60-hit challenge.

| Viewport | Play | Loader / longest start frame | Blank | Mean / p95 / max frame in play | Input / next frame p95 | Stage contacts | Field |
|---|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 4,428 → 4,720 | 430 / 595 → 331 / 494 | 0 | 19.8 / 24.9 / 292 → 19.2 / 23.7 / 271 | 85.2 / 96.5 → 51.2 / 64.7 | 40/40 | 375 × 551 |
| 1440 × 900 | 4,873 → 5,413 | 951 / 424 → 804 / 448 | 0 | 22.8 / 42.1 / 504 → 28.8 / 72.9 / 393 | 18.1 / 40.7 → 40.5 / 55.6 | 10/10 | 632 × 800 |

| Width | Simulation count, p50 / p95 / longest ms before | After |
|---|---:|---:|
| 375 | 40/40, 48 / 61 / 160 | 40/40, 34.8 / 95.3 / 166 |
| 1440 | 10/10, 20 / 35.3 / 35.3 | 10/10, 19.3 / 53.3 / 53.3 |

The simulation counts use `--counter=taps` and pool individual contacts. No missing contact in either group. At 375 the median main-thread work over the contacts fell from 470 to 399 ms/s. The tail of the simulation delay rose. The single larger-screen pair went from 507 to 518 ms/s. Play took longer in these traces. These mixed results do not establish a faster start.

**Fail** · `arcade-play-check whack --desktop` on each production build, 21.9 → 21.5 ms against 18.3 ms. No alteration to the limit. See the common screen for the next set of uniformly collected measurements.

## Approved challenge correction

The challenge has to be possible on **every** Classic course. Use the server's target count as the requirement only if the course has fewer than 60. Require a positive total and keep every mistake disqualifying. The challenge, its reward, the generator, the scores, the replay stamps and the check's minimum stay in place. Verify this against the known counterexample, generated deals, progress, offline grading and every possible target count.

```diff
-  ch("whack", "Combo king", "Bonk 60 or more without one mistake.", "C", "combo", true, all(f("hits", "gte", 60), f("wrong", "eq", 0), f("bombs", "eq", 0), f("empty", "eq", 0))),
+  ch("whack", "Combo king", "Bonk 60 (or all if fewer) without one mistake.", "C", "combo", true, all(f("totalTargets", "gt", 0), { c: "since", path: "totalTargets", from: 60, then: f("hits", "gte", 60), before: f("hits", "gte", "@totalTargets") }, f("wrong", "eq", 0), f("bombs", "eq", 0), f("empty", "eq", 0))),
```

The existing `since` comparator selects by a stored number. Here it reads the target count, with no new stamp. The usual progress scale stays at 60. A complete short course fills the bar. An incomplete one shows the actual clean hits below the target. The 100-coin reward, Classic eligibility and server check remain in place.

### Why every Classic course has a legal path

The revision 8 scheduler counts a target only while it is eligible. A matching hat has an active window of at least 36 ticks. At a switch, the generator changes short old-colour windows to the next colour and extends next-colour windows to at least 36 ticks after the switch. No new target starts in the final second. The dealer only offers courses proved to score 200 or its verified fallback, so each has a positive total.

Sort the windows by opening time. At most three are open together, so the fourth start in any group of four must be at least 36 ticks after the first. Tap each 11 ticks after it opens or 12 ticks after the previous hit, whichever is later. In the first three windows this is at worst 35 ticks after opening. For any later window, the tap three places back is at most 35 ticks after its start by induction. The next 36 ticks of spacing therefore still fit by the same bound. A newer opening in between can delay the next tap by at most 11 plus twice 12 ticks. Every hit lands before the exclusive closing tick. Stopping after 60, or after the last target if sooner, has no mistakes. This proves existence of an input sequence, without claiming any specific human reaction speed.

### Verification of the challenge

- **Pass** · `bun scripts/audit/perfect/whack-combo.ts 300`. All 3,600 possible positive target counts in the run-length bound, missing and nonpositive totals, missing mistake counts, each fault, level eligibility, the bar and reward. The 302 distinct real schedules include the fallback and the counterexample. Counts ranged from 58 to 89. Both 1412332962 (58) and 912023106 (59) qualified on a sweep and missed one short. The old requirement was impossible on both.
- **Pass** · The same probe made 909 calls to the server grader with encoded taps and checkpoints. For every deal the required clean hits earned it, one hit short failed, and the separate full-score path scored 200. The 58-target sweep failed with each of three extra taps, a wrong hat, a hedgehog and an empty burrow. The results agreed after stripping device timing for offline runs.
- **Pass** · `challenge-catalogue-doc.ts --check` (only this row regenerated), `practice-challenge-fit-check` (3,023 assertions at 320 and 375), `practice-goals-check` (9,298 assertions and two sets of ten passing repeats with the decimal reader), ESLint on the replay probe and `git diff --check`.
- **Fail** · `practice-challenges-check` (3,007 passed, 3 failed). Exactly the same failures before this correction at `e7f235eeb` (3,005 passed). Sudoku retained 40 speed points two seconds late. Exact's Countdown returned 30 of 35 speed points at 30 s. Both also failed at `6f473c338`. The held revision of Don't Break the Chain returns 28 of 30 at 33 s, which differs from the earlier reference. None is a Bonk failure.
- **Fail** · ESLint on `practiceChallenges.data.ts` found 314 errors and one warning before and after. Prettier wants to split this row like the previous one. The exact approved line takes precedence. The independent minimum-of-60 assertion in `whack-agreed-check` remains unchanged and can still fail on a 59-target course.
