# 07 · Meteor

## Before changing it

Joe rated Meteor **Great**. The [direction page](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md) has no agreed card. The [agreed loop rules](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/snake.md) specify one point per enclosed star up to 20, with the bright section resetting at a wrap or portal. My [brief](../../design/game-briefs-dec30/snake.md) would weight small rich loops more heavily and telegraph the opposite edge. The first conflicts with the agreed points and the second changes what a player sees in time to react. Leave both for a card. Preserve swipe, arrows and WASD, the buffered turn and all recovery rules.

I read the [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md) with the [two signed sizes](https://github.com/Joefed98/brain-blitz-duel/tree/5de99b33/docs/design/mockups-dec-2026/claude/retro/round-3/snake) and [four finishes and boxes](https://github.com/Joefed98/brain-blitz-duel/tree/3472d3cc/docs/design/mockups-dec-2026/finishes/retro/snake). The bright and spent beads separate clearly. The shield stays top left. The field reaches the bottom with all 34 rows above the edge. The first 390 × 844 Practice sample mounted in 3,950 ms, 336 ms unchanged, two DOM targets, one word, 18.67 ms mean frame. The game has two meaningful perpendicular turns on an ordinary straight.

- First 12 Normal witness seeds, same loop strategy and planner seeds 31i + 7. The strong bot scored 198.67 on average in 40.89 s and the stricter 15 tick reaction, 9 tick press-gap proof player scored 200 in 35.03 s. Median 200 for both. I graded every run through `proveLoops`. The quieter end of the score distribution is real.
- I replayed seed 1678375514 four ways. A 200 win (2,002 ticks), rock loss for 148 (1,558), tail loss for 136 (2,496) and clock for 109 (3,600) all return to the ordinary board in the answer. The scene only knows about a finish while the live screen publishes its clock. Use the same signed ending and outcome rule on a saved final tick, independently of the live game. Leave demos and older games alone.
- The 16 px sky extension asks the painter for an entire second board behind the first. I counted 21,951 main image draws and 20,957 more to fill this strip over 287 samples, every seventh tick of the win. That pass can skip bodies and fixed pieces too far away to touch the strip. Verify the sky, lowest row, glow and effects on a combined canvas. No need to move the board.

## What changed on revision 18

[Four saved endings](sheets/snake-finish.webp). The upper row is before. The answer now uses that run’s actual board, the 150-point win rule and its own cause. The finish settles without needing a live clock. Win, rock, tail and clock matched the held pictures on 0/4 before and 4/4 after. All four held reference pictures stayed identical. Drawing left every state unchanged. The intro still plays the run. The guide and tile still show the same loop game.

The extra strip now skips pieces above its glow margin. I kept the moving head, effects and board edge. In the same 287 draws the main count stayed 21,951 and the strip fell from 20,957 to 3,433. For the 286 draws after opening, mean / p95 drawing time fell from 4.19 / 20.6 ms to 1.09 / 2.8 ms excluding readback. I compared 15 combined pictures including the lowest 16 px. Every pixel matched. The test including the four held endings created 135 small and large offscreen surfaces against 109 before, with one large sky in both cases. This is an allocation count, not a measurement of retained memory.

The same 24 server replays returned the same scores, ticks, inputs and captures. Means 198.67 / 200 → 198.67 / 200. Gap +1.33 → +1.33. The medians still tie. No rule or level change.

### Practice

The gesture probe sent right, up, left, down and right. Each swipe or desktop arrow added exactly one direction, counts 1 through 5 on all three layouts before and after. This measures accepted inputs. A turn still follows its usual buffered timing.
Local Chromium Practice, before → after. First means Play to first image drawn on the mounted arena. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 5512 → 4999 | 5248 → 4859 | 353 → 352 | 2 → 2 | 1/1 → 1/1 | 0.84 → 0.84 | 30.28 → 23.55 | 66.7 → 33.4 |
| 390 × 844 | 5141 → 9285 | 4970 → 9170 | 278 → 3971 | 2 → 2 | 1/1 → 1/1 | 0.64 → 0.8 | 45.64 → 25.69 | 150 → 33.3 |
| 1440 × 900 | 6234 → 4550 | 6030 → 4408 | 1001 → 471 | 2 → 2 | 24/9 → 24/9 | 3.78 → 3.78 | 29.76 → 21.46 | 66.7 → 33.4 |


The 390 wait increased before mount under concurrent work. The starts vary too much here to infer a loading gain. This is local Chromium. Sound events included turn, wrap, portal, lane and gold star. Death and shield saves have cues. Eating, rock warnings, landing and shower alarm use shared sounds. A distinct loop capture is still missing, as are dedicated signature, finish, win, loss and box files.

### Checks

- PASS `meteor-loops-check` (104), `meteor-loops-deal-check` (33), `snake-renderer-check`, `snake-standard-check`, `snake-rev10-check`, `snake-rev12-check`, `snake-ladder-check`, `arcade-self-replay-check` (40 runs each on 19 entries), `staged-demos-check snake`, `arcade-standard-check snake` (579), both `arcade-fx-check` parts 15 and 16 of 130, `bottom-clearance-check snake`, scoped type check and paired replay and pixel checks.
- FAIL `arcade-device-bottom-check snake` as one job. All six layouts and the full-effects pass of 314 frames passed, then the original 270 s watchdog fired during reduced motion. Retest each built-in part separately below.
- PASS `design-lint-check` and `reveal-score-check` (2,202 rows).
- FAIL `arcade-play-check snake` (35.5 ms) and `arcade-play-check snake --desktop` (29.1 ms). Both tripped the frame budget. Retest in isolation on the second lap.
- PASS `arcade-device-bottom-check snake` in its four documented parts, with the original watchdog. Layout passed all six configurations. Full, reduced motion and reduced effects held the bottom through 314, 313 and 313 frames respectively, with all four rocks landing in each test.
