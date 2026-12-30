# Fragile · #26 · Speed · Practice only

## Before editing

A good round is a rhythm. Send one high, keep a second low and find a clear path through the ring before the two land together. The world and clock suit that. I found four issues.

* A quick swipe can vanish. A stepped Chromium touch went from (195, 660) via (200, 634) to (206, 604) and lifted between ticks. The stage received all four events. The simulation saw just the lift, left the globe on the stand and showed 0. The next slower touch launched it. A tap on an airborne globe can go missing the same way. Desktop advertises mouse drag only.
* The stand pushes every globe sideways at 1.2 to 2.2 px a tick, with no clue which way. The floor marker is directly below the globe even when it's flying sideways. On the 38 visible Normal drops in the good runs, read 100 world px from the floor, the median miss is 13.48 px and the worst is 63.78 px. The largest globe is 56 px across.
* A swipe really can catch two. In 24 Normal runs, 82 of 1,630 successful strokes hit several globes. A flash stays at the point of contact. It doesn't tell you which glass is now rising as two cross. Keep double saves, show every catch and let a player plan them.
* The intro's supposed full globe has 960 of 64,000 units of light. It never looks gold. The count in play doesn't show the target for a snowflake. The end summary omits the number of marked globes banked. The brief calls the ring fixed. It slides even on Easy.

On Normal, Play to Go took 5,077 / 3,637 / 3,997 ms at 390 × 844. A press works on tick one, the first upward movement on tick two, about 33 ms. A new globe loads in 26 ticks while the last is flying. The longest forced pause before a fresh save is 15 ticks (250 ms) with a lone globe after a tap. The last five ticks of a strong flick can still put more force into it. Before input there are two HTML targets including Menu, one globe, one word and one number (0.62% text) plus the painted shields, marks and bank slots. Arenas at 375 × 667, 390 × 844 and 1280 × 800 measure 375 × 599, 390 × 776 and 426 × 768. Preserve the largest uniform 390 × 700 world at each size.

Mean good / great scores from the first 24 proved seeds per level and one attempt with each existing scripted hand are 187.42 / 199.38, 156.33 / 197.58, 126.08 / 168.17 and 111.08 / 167.38. The Normal gap is 41.25. Expert has a lower floor and similar upper end to Hard. The great hand times launches and leads the ring to near pixel precision. It scores 200 once in four on Expert. The good hand scores 200 once on Normal and never on Hard or Expert. Keep the scoring and levels. Faster charging has value all the way to the last globe, and 40 points depend on saving a group, not on swiping in empty space.

## Plan

Give new practice deals an input version. Keep the original ticks, physics, deal bank, score and server log format. Preserve the short stroke across display frames, support deliberate keyboard flicks and mark the glass that was touched. Show the tip of the stand, project a landing along the actual arc and make the snowflake target visible. Fix the intro, guide and round summary. Check the same gestures, compare the original verdicts and prove all 800 deals through the server.

## What changed

The game already rewards a difficult choice. Launch high to leave yourself time, or send the next globe low so it comes back before the rest. The new stand arrow and projected landing let a player time that choice. A single stroke can still rescue both globes when they cross. White corners show what's in reach. Green ones follow every successful contact for 400 ms.

Rebuilt the input sampler, with its own `fragileInputRev: 1` stamp. It keeps the press, motion and release when they arrive in one display frame, including motion seen only on release. Multiple move events in a frame contribute one latest position. Space plus the arrows makes an ordinary one-finger flick on desktop. The server still sees at most one position per tick. A held key cannot move a globe without placing the cursor on the glass. Old deals use their original control path. Physics, the bank of 800 deals, the 60 Hz clock, score and `fragileRev: 1` replay are intact.

The snowflake count now shows the group size to aim for even before the first save. The landing glow follows the actual acceleration and wall bounce. The marker updates at once after an impact. For the same 38 unassisted Normal drops, median and worst error fell to 0.41 and 0.93 px. All 215 sampled landings across levels were within one world pixel. The observation stops applying when someone flicks the globe again.

The intro still has real gold glass now. The six [demo clips](../../build-dec-2026/intro-guide/fragile.md) follow a continuous Normal run through eight marked banks with no breaks. The guide, level notes and intent of the [brief](../../design/game-briefs-dec30/fragile.md) now match. The tile and poster still show a snowflake group at the ring. The launch, catch, impact and bank sounds keep their original triggers. The reduced-effects win uses three shafts of light and 24 dust motes in place of nine and 90. The result comes from the last globe, with the number banked in the performance box and banked snowflakes in Fragile's own summary.

## Remeasurement

| Normal | Before | After |
| --- | ---: | ---: |
| Play to Go, median ms | 3,997 | 3,962 |
| Play to earliest launch, ms | 4,030 | 3,995 |
| Longest unavoidable idle in play, ms | 250 | 250 |
| Opening targets including Menu | 2 | 2 |
| Words / numbers / text area at 390 × 844 | 1 / 1 / 0.62% | 1 / 1 / 0.62% |
| Good / great / gap | 156.33 / 197.58 / 41.25 | 156.33 / 197.58 / 41.25 |
| Same two strokes with the first between frames, launched | 1 | 2 |

After, Play to Go took 3,650 / 3,962 / 6,513 ms. The difference in medians is small relative to that spread. The hand can press on tick one and move on tick two as before. A rack reload lasts longer than 250 ms but there is already glass in play. The stand, glass and keyboard cursor share one input surface. The top row adds the painted count 0/4 on Normal. Desktop still has four targets and eight numbers. Its keyboard directions add four words (48 → 52). Both narrow windows and desktop kept the exact arena sizes above, with no clipped text at the opening. The four pairs of mean scores in the original measurement were unchanged.

## Verification

* **PASS** `scripts/audit/perfect/fragile.ts --forecast` with saved earlier logs. All 288 original server grades match apart from measured CPU time. **PASS** with `--prove` for all 800 through `gradeAnswer`, with the server clock including the three-second allowance. **PASS** `scripts/audit/perfect/history.ts` for all 116 banked and unbanked historical Fragile deals.
* **PASS** `scripts/audit/perfect/fragile-controls.ts`. 96 launches and 48 tap saves using the actual sampler and simulation, including no-move lifts, bursts of 120 moves, cancelled inputs, keyboard repeats and the three different viewport fits. **PASS** `fragile-play.ts` at 390 × 844 with stepped touch and at 1280 × 800 with Space, arrows and mouse. The swift touch now leaves the stand, as does the next flick.
* **PASS** `fragile-check` (925, including an independent 800/800 proof), `arcade-self-replay-check` (40 per level), `arcade-standard-check` (609), `reveal-score-check` and `replay-check` (19,662 checks on 755 stored runs). One new recording appended for the new input stamp. The 442 earlier entries and the separate puzzles are byte-for-byte intact.
* **PASS** `arcade-device-bottom-check` (six browser configurations), `bottom-clearance-check`, `staged-demos-check` (960). The first two recording attempts lost either the first stroke or an edge near a clock boundary. The recorder now waits for the same ring phase and steps one frame at a time beside a touch. This is the first staged recording for Fragile.

### A second look at the finish

The full 375 × 667 run banked nothing, scored one for playing and showed three zero parts. The result line said how many came home and left that one point unexplained. The answer then repeated the header and said little about why the two globes broke. Keep the scoring. Use the box line to explain the first point on those runs, and the game's answer space to let the player inspect each shot.

That first point now has a line of its own in the box on zero-bank attempts. On other runs the line still gives the number home. The game panel shows globes in launch order. A tick means home, a snowflake is a marked bank, a cross is broken and a clock means the globe was still aloft. Pick any one to see the number of lifts, time in the air and what happened. A first loss distinguishes a drop from a second hard knock and suggests one thing to try.

* **PASS** `fragile-play.ts --stepped --small` from Play through two flicks, the 60-second run, server score of 1, cracked-glass finish, performance box and the game's own answer panel. No shared screen or frame edits.
* **PASS** `fragile.ts --prove --through-sampler` for all 800 winning hands, 1,917,804 positions across the three CSS fits. Each emitted exactly the input the server accepted at its original tick. This additional comparison uses the sampler directly.
* The first Expert presentation diagnostic timed out looking for a room tab. Fragile opens directly on the game panel. After opening it directly, **PASS** `fragile-review.ts`, including 96 per-globe summaries against their server results, a 25-globe Expert proof on all three viewports, clicking the last globe and pressing Enter on the first.
* **PASS** `game-page-poster-check`, `reveal-palette-check`, `tile-scenes-check` and `design-lint-check`. The signed tile and poster re-exported identically. The palette was regenerated.
* **PASS** after tightening the line as well. Two full 25-globe Expert panels, with scores of 200 and 178, fit at all three sizes. The mixed panel at 375 × 667 measured 319 × 437, with identical client and scroll bounds including the specific tip for broken glass. This uses the local room-shaped harness to exercise the narrow result frame. Fragile remains Practice only.
* **PASS** `demo-intro-check` for the still and playback, with zero layout shift. **TIMEOUT** for the detailed `staged-demos-watch` contact sheet. **PASS** with `scripts/audit/perfect/demo.ts fragile` on the disposable production build. Inspected the six captions in play including the snowflake group and charge. The first attempt to stop the browser clock missed the pause instant. The capture now gives the browser time to stop.
* **PASS** `difficulty-check`, `game-catalogue-check`, `game-guide-check`, `intro-score-text-check`, `practice-bests-check`, `round-end-check`, ESLint for the new diagnostics and recording code. [Shared result](README.md#shared-results) for `deal-identity-check`, including the earlier generator failure and its correction.
* **TIMEOUT** `speed-levels-check` in the runner at 300 s. **PASS** unchanged when run directly, all 787 checks.
* **FAIL** first `arcade-play-check` on a cold Vite server. Both 60-second waits for Ready expired, with zero ticks sampled. The first diagnostic page waited 252 s for the development build to return a deal on the disposable database, then took about four seconds to open the stage. Kept this load separate from the paired UI measurements.

## Frame time

* **PASS** `arcade-play-check fragile` after the development server warmed, 1,001 ticks in the 15-second test, 32.0 ms mean, no errors. **FAIL** `arcade-play-check fragile --desktop`, 1,013 ticks, 24.8 ms mean against 18.3 ms.
* Isolated the renderer with three glass globes and the full art in local Chromium, reading back one pixel per frame to include paint. Median of five warm batches of 25. At 580 × 1,048 and 1× the board took 10.29 ms per paint. At 390 × 698 and 2× it took 12.71 ms. The hall is scaled from the original WebP every frame. Try caching its finished pixels with the existing canvas layer helper and keep the original size.
* With `deviceLayer` on the hall only, the same batches measured 4.73 ms and 9.43 ms respectively. The 580 × 1,048 stress case at 2× went from 30.77 ms to 18.95 ms. `scripts/audit/perfect/fragile-paint.ts` reproduces the isolated workload. Sizes include the backing-store scale. The browser's full round also has to composite the picture, draw the surrounding UI and handle input.
* **PASS** `deal-latency.ts fragile` with the local production build and disposable database. Four sealed Practice deals took 7,082 / 44 / 89 / 41 ms. The first request includes startup work in the server process, which the Play-to-Go measure above excludes. Actual network and production latency remain unmeasured.
* **PASS** `arcade-play-check fragile` after caching the hall, 955 ticks, 60 → 45 s, 22.4 ms mean. **FAIL** for `--desktop` on the dev server at 32.4 ms, 1,055 ticks. The cache helped in the draw-only comparison, but falls short of a 60 fps guarantee in the full app. A separate 1,920 × 1,080 dev-server CPU profile of live play showed pauses above 500 ms both with and without the arena canvas visible. There the last visible three seconds had a 16.8 ms 95th percentile, a 567 ms maximum and a 20.95 ms mean. This is a local Chromium result only.
* **PASS** `fragile-paint.ts` with all seven images loaded. The figures above are from paired measurements. A later concurrent build pushed the standalone 1× figure up to 20.32 ms. Use the numbers to compare costs under the same conditions.
* **FAIL** ESLint on the renderer. Fifty formatting errors also reproduced on the untouched version and one was in the cache lookup. **PASS** after formatting the renderer, with byte-identical output from Bun's TypeScript transpiler before and after formatting. **PASS** ESLint for all the new Fragile files, paint and latency diagnostics and recording code.
* **PASS** refreshed `fragile-play.ts --stepped --small --partial` after the hall change. The flick still starts with the stand press and passes both motions through the input hook. Inspected the shot at 375 × 667.
* **PASS** `tsc --noEmit` on the input and renderer changes. The later review panel is included in the next shared type check. `arcade-fx-check` runs across the app's effects list and has no single-game selection for Fragile. See [shared results](README.md#shared-results) for its status.
* **FAIL** `arcade-play-check fragile --desktop` on the local production build at 1,440 × 900 and 1,920 × 1,080, three repetitions. The mean interval across the two layouts was 18.7 / 19.2 / 20.6 ms. Only the 18.3 ms frame limit failed. No test, threshold or fixture change requested. Keep checking this on the second pass.

## Authorised stamp and count lines

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "fragile": "fragileRev=1 puzzleScoreRev=3 speedPar=1",
+  "fragile": "fragileInputRev=1 fragileRev=1 puzzleScoreRev=3 speedPar=1",
```
