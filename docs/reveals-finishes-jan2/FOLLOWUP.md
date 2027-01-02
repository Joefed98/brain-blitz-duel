# Finish visibility · second pass

[Gallery](index.html) · [Per-game notes](README.md) · [Original checks](CHECKS.md)

## When the card appears

The stage keeps its send deadline. The performance card waits another 600 ms after the action, or 480 ms after the banner on the 12 banner games. A tight room clock spends only the spare time before the existing box and reveal reservations. Reduced motion gets the existing still with no extra wait. The score, server response, box layout and reveal clock are unchanged.

The following are three successive pictures of the same seeded win in desktop Chromium at 375 × 667. The middle capture is approximately 180 ms after the original send boundary. The harness also checks that the card is absent in the first two frames and present in the third. The table below that covers the full catalogue, including the loss paths.

| Game | In motion | Settled | Card |
| --- | --- | --- | --- |
| Breaker | [motion](sequence/breaker/motion.jpg) | [clear](sequence/breaker/clear.jpg) | [card](sequence/breaker/card.jpg) |
| Rally | [motion](sequence/rally/motion.jpg) | [clear](sequence/rally/clear.jpg) | [card](sequence/rally/card.jpg) |
| Pinball | [motion](sequence/pinball/motion.jpg) | [clear](sequence/pinball/clear.jpg) | [card](sequence/pinball/card.jpg) |
| Wavefront | [motion](sequence/wavefront/motion.jpg) | [clear](sequence/wavefront/clear.jpg) | [card](sequence/wavefront/card.jpg) |
| Blockzone | [motion](sequence/blockfall/motion.jpg) | [clear](sequence/blockfall/clear.jpg) | [card](sequence/blockfall/card.jpg) |
| Grappler | [motion](sequence/swing/motion.jpg) | [clear](sequence/swing/clear.jpg) | [card](sequence/swing/card.jpg) |
| Swerve | [motion](sequence/swerve/motion.jpg) | [clear](sequence/swerve/clear.jpg) | [card](sequence/swerve/card.jpg) |
| Vertigo | [motion](sequence/vertigo/motion.jpg) | [clear](sequence/vertigo/clear.jpg) | [card](sequence/vertigo/card.jpg) |
| The Divide | [motion](sequence/divide/motion.jpg) | [clear](sequence/divide/clear.jpg) | [card](sequence/divide/card.jpg) |
| The Storm | [motion](sequence/storm/motion.jpg) | [clear](sequence/storm/clear.jpg) | [card](sequence/storm/card.jpg) |
| Hover | [motion](sequence/hover/motion.jpg) | [clear](sequence/hover/clear.jpg) | [card](sequence/hover/card.jpg) |

## Every game

`finish-visibility-check` uses the registered definitions for 110 games. It covers 252 ordinary and reduced-motion run cases and 116 puzzle outcomes. Times below are the signed animation durations in ms. An additional wait is never added to a puzzle that already has its outcome.

For the 58 puzzle sequences, a separate mounted Chromium run at 375 × 667 signalled submission on the displayed Practice board with no grade. At 290 ms, seven boards already knew the outcome. On the other 51, the check found visible pieces or outlines with nonzero bounds, no score overlay and an animation schedule ending at 2,000 ms. This tests the pending state, not every combination of inputs. A grade cancels that motion immediately in favour of the signed finish. The other 52 games use the run clock, including One Match.

| Game | Win | Loss by cause | Before the card |
| --- | ---: | --- | --- |
| [Nucleus](index.html#wordsmith) | 3700 | 3400 | Moving pieces during grading |
| [Interlock](index.html#tilegrid) | 3800 | 3200 | Moving pieces during grading |
| [Counterweight](index.html#balance) | 3800 | 3500 | Moving pieces during grading |
| [Exact](index.html#target) | 3400 | 3500 | Moving pieces during grading |
| [Ascend](index.html#numhunt) | 3500 | 3800 | Signed finish straight away |
| [Double Take](index.html#spotdiff) | 3800 | 3600 | Moving pieces during grading |
| [Forage](index.html#wordhunt) | 3900 | 3500 | Moving pieces during grading |
| [Gridlock](index.html#unblock) | 3500 | 3700 | Moving pieces during grading |
| [Tessellate](index.html#blockparty) | 3700 | 3800 | Moving pieces during grading |
| [Pipeline](index.html#pipes) | 3700 | 3200 | Board outlines during grading |
| [Box Six](index.html#sudoku) | 3700 | 3200 | Moving pieces during grading |
| [Chroma Lines](index.html#flow) | 3500 | 3400 | Moving pieces during grading |
| [Skid](index.html#iceslide) | 3600 | 3400 | Moving pieces during grading |
| [Heave](index.html#push) | 3800 | 3200 | Board outlines during grading |
| [Lightbender](index.html#laser) | 3800 | 3200 | Moving pieces during grading |
| [Hanoi](index.html#tower) | 3600 | 3600 | Moving pieces during grading |
| [Labyrinth](index.html#maze) | 3700 | 3500 | Board outlines during grading |
| [Polypotions](index.html#tubes) | 3800 | 3500 | Moving pieces during grading |
| [Safe Cracker](index.html#safe) | 4000 | 3500 | Moving pieces during grading |
| [Bomb Defusal](index.html#bomb) | 3900 | 3300 | Moving pieces during grading |
| [Topsy-Turvy](index.html#gravity) | 3800 | 3500 | Moving pieces during grading |
| [Don’t Break the Chain](index.html#chain) | 3800 | 3600 | Signed finish straight away |
| [Mosaic](index.html#nonogram) | 3800 | 3800 | Moving pieces during grading |
| [Matchmaker](index.html#pairmatch) | 3800 | 3200 | Moving pieces during grading |
| [Colour Flood](index.html#flood) | 3800 | 3800 | Moving pieces during grading |
| [Turntable](index.html#rings) | 3600 | 3500 | Board outlines during grading |
| [Hover](index.html#hover) | 2700 | 2700 | Banner then 480 ms |
| [Swerve](index.html#swerve) | 3600 | 3400 | 600 ms clear |
| [High Rise](index.html#skyline) | 3800 | clock 3200, lives 3900 | 600 ms clear |
| [Flightpath](index.html#bullseye) | 3400 | 3200 | 600 ms clear |
| [Gemstone](index.html#matchup) | 4000 | 4000 | 600 ms clear |
| [Breaker](index.html#breaker) | 2600 | 2600 | Banner then 480 ms |
| [Pinball](index.html#pinball) | 3200 | drain 3200, clock 3000 | Banner then 480 ms |
| [Minefield](index.html#minesweeper) | 3800 | 3200 | 600 ms clear |
| [Mahjong Solitaire](index.html#mahjong) | 3000 | 3000 | 600 ms clear |
| [Apex](index.html#racing) | 3400 | clock 3000, overtaken 3400 | 600 ms clear |
| [Free Cell](index.html#freecell) | 3400 | 3000 | 600 ms clear |
| [Summit](index.html#tripeaks) | 3000 | 3000 | 600 ms clear |
| [Five Hands](index.html#fivehands) | 3400 | 3200 | 600 ms clear |
| [Crazy Golf](index.html#minigolf) | 3400 | clock 3000, strokes 3000 | 600 ms clear |
| [Cue Ball](index.html#pool) | 3400 | clock 3000, jaw 3000, scratch 3000 | 600 ms clear |
| [Curl Champ](index.html#curling) | 3400 | clock 3000, outdrawn 3000 | 600 ms clear |
| [Blockzone](index.html#blockfall) | 2700 | 2700 | Banner then 480 ms |
| [Puck Rush](index.html#puckrush) | 3500 | 3000 | 600 ms clear |
| [Vertigo](index.html#vertigo) | 3400 | edge 3400, clock 3400 | 600 ms clear |
| [Past Lives](index.html#pastlives) | 3600 | 3000 | 600 ms clear |
| [Return to Sender](index.html#sender) | 3400 | 3400 | 600 ms clear |
| [Flail](index.html#flail) | 3400 | 2800 | Banner then 480 ms |
| [Outpost](index.html#outpost) | 4000 | 4000 | 600 ms clear |
| [Rally](index.html#rally) | 3200 | clock 3000, drain 3200 | Banner then 480 ms |
| [Coral Pop](index.html#bubble) | 4000 | 4000 | 600 ms clear |
| [Tempo](index.html#beat) | 3200 | clock 3000, notes 3000, hold 3200 | Banner then 480 ms |
| [Meteor](index.html#snake) | 2700 | 2700 | Banner then 480 ms |
| [Spacewalk](index.html#cross) | 3200 | clock 3000, gap 3200, traffic 3200 | Banner then 480 ms |
| [Moon Climb](index.html#ricochet) | 3700 | clock 3200, blade 3900 | 600 ms clear |
| [Bonk](index.html#whack) | 3600 | 3500 | Moving pieces during grading |
| [Tents and Trees](index.html#tents) | 4000 | 3500 | Moving pieces during grading |
| [Shikaku](index.html#shikaku) | 3900 | 3100 | Moving pieces during grading |
| [Lamplighter](index.html#lightup) | 3900 | 3800 | Moving pieces during grading |
| [Wavefront](index.html#wavefront) | 3200 | line 3200, ship 3200, clock 3000 | Banner then 480 ms |
| [Iron Wall](index.html#bastion) | 3400 | 3000 | 600 ms clear |
| [Roofbound](index.html#flip) | 3400 | 3400 | 600 ms clear |
| [Rainbow Bridge](index.html#inkbridge) | 4000 | 4000 | 600 ms clear |
| [Fission](index.html#burst) | 3000 | clock 3000, impact 3000 | Banner then 480 ms |
| [Orbit](index.html#orbit) | 3400 | 3400 | 600 ms clear |
| [Grappler](index.html#swing) | 3600 | grip 3400, clock 3300 | 600 ms clear |
| [Tilt](index.html#tilt) | 4000 | 4000 | 600 ms clear |
| [Ball Tracker](index.html#balltrack) | 3800 | 3800 | Moving pieces during grading |
| [Lookout](index.html#wordsearch) | 3900 | 3500 | Moving pieces during grading |
| [Roundabout](index.html#letterwheel) | 3900 | 3400 | Moving pieces during grading |
| [Strikeout](index.html#strikeout) | 3600 | 3100 | Moving pieces during grading |
| [Swapword](index.html#swapword) | 3300 | 3100 | Moving pieces during grading |
| [Word Thief](index.html#wordthief) | 3800 | 3500 | Moving pieces during grading |
| [Tenfall](index.html#tendrop) | 3800 | 3400 | Signed finish straight away |
| [Pull!](index.html#clayshoot) | 3600 | 3400 | Moving pieces during grading |
| [Downhill](index.html#downhill) | 3400 | clock 3000, penalty 3200, slower 3200 | 600 ms clear |
| [Slipstream](index.html#slipstream) | 3400 | clock 3000, outsprinted 3400 | 600 ms clear |
| [Gold Rush](index.html#goldrush) | 2700 | 2700 | Banner then 480 ms |
| [Integer Pyramid](index.html#numpyramid) | 3800 | 3500 | Moving pieces during grading |
| [Trail](index.html#trail) | 3700 | 3500 | Moving pieces during grading |
| [Checkout](index.html#checkout) | 3900 | 3500 | Moving pieces during grading |
| [Ballpark](index.html#numline) | 3500 | 3500 | Moving pieces during grading |
| [Loopline](index.html#fences) | 3800 | 3200 | Moving pieces during grading |
| [Regions](index.html#fillomino) | 3900 | 3200 | Moving pieces during grading |
| [Island Link](index.html#bridges) | 3900 | 3800 | Moving pieces during grading |
| [Kakuro](index.html#kakuro) | 3600 | 3500 | Moving pieces during grading |
| [Crowns](index.html#queens) | 3800 | 3400 | Moving pieces during grading |
| [Common Ground](index.html#commonground) | 3600 | 3400 | Moving pieces during grading |
| [Three Cups](index.html#cups) | 3900 | 3500 | Moving pieces during grading |
| [Snap](index.html#snap) | 3800 | 3600 | Signed finish straight away |
| [Who Blows First](index.html#blowfirst) | 3600 | 3200 | Signed finish straight away |
| [Trio](index.html#trio) | 3900 | 3600 | Moving pieces during grading |
| [Night Shift](index.html#nightshift) | 3600 | clock 3400, beam 3600 | 600 ms clear |
| [Hundred Metres](index.html#sprint) | 3400 | 3600 | Signed finish straight away |
| [The Storm](index.html#storm) | 3600 | 3200 | 600 ms clear |
| [Charge & Bank](index.html#chargebank) | 3600 | 3400 | 600 ms clear |
| [Circuit Duel](index.html#circuit) | 3600 | 3400 | 600 ms clear |
| [Round Trip](index.html#roundtrip) | 3900 | 3700 | Moving pieces during grading |
| [True Colours](index.html#truecolours) | 3800 | 3300 | Signed finish straight away |
| [Landing Lights](index.html#landing) | 3900 | 3400 | 600 ms clear |
| [Fragile](index.html#fragile) | 3200 | 3000 | 600 ms clear |
| [Codebreaker](index.html#codebreaker) | 3700 | 3800 | Moving pieces during grading |
| [Blueprint](index.html#blueprint) | 3700 | 3600 | Moving pieces during grading |
| [Untangle](index.html#untangle) | 3900 | 3600 | Board outlines during grading |
| [The Divide](index.html#divide) | 3600 | 3400 | 600 ms clear |
| [One Match](index.html#onematch) | 3800 | 3200 | 600 ms clear |
| [Tight Fit](index.html#tightfit) | 3800 | 3200 | 600 ms clear |
| [One Bolt](index.html#onebolt) | 3400 | 2800 | 600 ms clear |
| [Hit Me](index.html#hitme) | 3400 | 2900 | 600 ms clear |
| [All-Rounder](index.html#allrounder) | 3600 | 2800 | 600 ms clear |

## Frame times

Chromium at 390 × 844, 4× CPU throttling through the DevTools Protocol. A temporary Vite harness mounted seeded Practice games. The control replaces the sampled game and round-end changes with their pre-edit versions. Both sides retain the same batch, premium art and one-style frame. Each build ran twice in the order before, after, after, before. The second pair reversed game order. No concurrent checks. Puzzle drivers solved the boards and the arcade harness replayed loss inputs up to 55 ticks from the end, then let the game finish.

The table shows mean / median / 95th percentile requestAnimationFrame gaps in ms. Lower is faster. The live window runs from 0.9 to 5.1 seconds after starting the probe. Finish samples cover the signed motion and exclude the additional card hold. [Individual intervals](frame-times.csv) include both passes. A gap can include work from the preceding frame. These are small desktop samples with software rendering, especially sparse for Vertigo. They do not establish a phone frame rate or isolate causes of small differences.

| Game | Window | Before | After | Frames before / after |
| --- | --- | --- | --- | --- |
| Exact | live | 18.8 / 16.7 / 16.8 | 18.7 / 16.7 / 16.8 | 446 / 443 |
| Exact | finish | 56.7 / 33.4 / 133.3 | 56.9 / 33.4 / 133.3 | 115 / 119 |
| Counterweight | live | 19.9 / 16.7 / 16.8 | 22.7 / 16.7 / 33.4 | 422 / 378 |
| Counterweight | finish | 86.6 / 66.7 / 200.1 | 94.0 / 66.7 / 266.7 | 87 / 80 |
| Kakuro | live | 19.0 / 16.7 / 16.8 | 19.4 / 16.7 / 33.3 | 443 / 421 |
| Kakuro | finish | 91.2 / 83.3 / 183.3 | 95.8 / 100.0 / 166.7 | 78 / 75 |
| Vertigo | live | 246.6 / 216.6 / 466.7 | 200.4 / 200.0 / 283.3 | 34 / 42 |
| Vertigo | finish | 123.0 / 100.0 / 250.0 | 125.0 / 100.1 / 250.0 | 58 / 54 |
| The Storm | live | 35.7 / 16.8 / 83.3 | 38.2 / 33.3 / 83.3 | 236 / 221 |
| The Storm | finish | 22.7 / 16.7 / 49.9 | 25.5 / 16.7 / 50.0 | 285 / 254 |
| The Divide | live | 46.1 / 33.4 / 83.3 | 40.9 / 33.3 / 100.0 | 182 / 205 |
| The Divide | finish | 33.2 / 33.3 / 66.7 | 32.7 / 16.8 / 66.7 | 207 / 211 |

The shorter first pass found higher mean finish gaps in Vertigo, The Storm, Kakuro and Counterweight. The second pass follows the drawing changes in 59d43ffde7. Vertigo reuses the course layout and switches to lighter scenery on an already slow canvas. Storm stops drawing fully transparent lanes, thins the rain as the arena settles and batches the forks on a strike. Kakuro reuses the paths behind a rising tile. Counterweight scales the pivot rays as a group instead of rebuilding their coordinates through the burst.

**Performance remains open.** Five of six finish means were higher, by 0.2 to 7.4 ms. The Divide was 0.5 ms lower. The largest increase was Counterweight, whose median stayed at 66.7 ms but whose 95th percentile rose by 66.6 ms. In Kakuro the mean rose 4.6 ms and the 95th percentile fell by 16.6 ms. The live means split three ways each. These samples cannot establish zero cost. The newer premium branch still reported ongoing measurements at 784120b0dc and was held back.

## Checks on the second pass

| Check | Result | Scope |
| --- | --- | --- |
| `allrounder-3d-check` | PASS |  |
| `allrounder-check` | PASS |  |
| `arcade-fx-check` | PASS | 323,166 assertions across 66 games |
| `arcade-fx-check --part=103/132` | PASS |  |
| `arcade-fx-check --part=104/132` | PASS |  |
| `arcade-fx-check --part=105/132` | PASS |  |
| `arcade-fx-check --part=106/132` | PASS |  |
| `arcade-fx-check --part=95/132` | PASS |  |
| `arcade-fx-check --part=96/132` | PASS |  |
| `arcade-play-check` | PASS | Six rebuilt games passed. Reran Grappler and All-Rounder with the updated batch checks, plus Vertigo and The Storm. All four passed. |
| `arcade-self-replay-check` | PASS | All six rebuilt Normal entries passed 40/40. Outpost initially failed on both branches at checkpoint 120. The batch fixed the test interval in 46283ceeeb. |
| `beat-hold-browser-check` | PASS | Chromium Practice and room screens |
| `bubble-standard-check` | PASS |  |
| `ci-shards-check` | PASS | 5,083 checks |
| `design-lint-check` | PASS |  |
| `finish-visibility-check` | PASS | 110 games |
| `gallery (220 game and size pairs)` | PASS |  |
| `game-catalogue-check` | PASS |  |
| `game-page-poster-check` | PASS |  |
| `ghosts-check` | PASS |  |
| `grappler-race-check` | PASS |  |
| `gravity-maze-check` | PASS |  |
| `laser-tower-maze-check` | PASS |  |
| `number-overhaul-balance-target-check` | PASS |  |
| `number-overhaul-checkout-kakuro-check` | PASS |  |
| `outpost-crossing-check` | PASS |  |
| `pattern-overhaul-push-check` | PASS |  |
| `puzzle-finish-check` | PASS |  |
| `ranked-ghost-check` | PASS |  |
| `reduced-motion-end-check` | PASS |  |
| `repeat-check finish-visibility-check 10` | PASS |  |
| `reveal-score-check` | PASS | 2,217 stored rows, including archived games |
| `round-end-check` | PASS | 111,473 assertions |
| `signed-finish-check` | PASS | Five games with dedicated browser drivers, including reduced motion |
| `signed-finish-check kakuro` | PASS |  |
| `skyline-overhaul-check` | PASS |  |
| `skyline-throw-check` | PASS |  |
| `storm-three-check` | PASS |  |
| `swerve-sight-check` | PASS |  |
| `tile-scenes-check` | PASS | Rerun after restoring the hash for the large Grappler tile from the batch |
| `tsc` | PASS | Full project, no emit. Rerun after fixing dataset indexing and the race course revision. |
| `vertigo-race-check` | PASS |  |

The earlier `cast-check` failure was reproduced on the batch and left alone. The branch-wide `git diff --check` flags two inherited whitespace-only lines in the shared duel route. The finish, reveal and gallery changes pass the whitespace check. The lockfile matches the batch. No thresholds or assertions changed. All browser results are desktop Chromium.

## Rework after the six-game sample

[Performance comparisons and interval files](PERFORMANCE.md). The first comparison still has regressions. No ready sign-off. Premium had open slower results, so the comparison used temporary combined sources without merging that branch.

| Check | Result |
| --- | --- |
| `design-lint-check` | PASS |
| `finish-visibility-check` | PASS |
| `game-guide-check` | PASS |
| `number-overhaul-balance-target-check` | PASS |
| `number-overhaul-checkout-kakuro-check` | PASS |
| `number-word-review-fixes-check` | PASS |
| `puzzle-finish-check` | PASS |
| `ranked-ghost-check` | PASS |
| `reduced-motion-end-check` | PASS |
| `reveal-score-check` | PASS |
| `round-end-check` | PASS |
| `sound-on-demand-check` | PASS |
| `storm-check` | PASS |
| `storm-three-check` | PASS |
| `vertigo-3d-check` | PASS |
| `vertigo-race-check` | PASS |
| `tsc --noEmit --pretty false` | PASS |
| `signed-finish-check kakuro target balance` | PASS, first rework including reduced motion |
| `git diff --cached --check` | PASS, rework only |
| `signed-finish-check kakuro target` | PASS, second rework including reduced motion |
| `bash -n compare.sh` | PASS |
| `frame-report.py` against the first rework | PASS, identical gap CSV |
