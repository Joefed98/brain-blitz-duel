# 20 · Rally

## Before changing it

I fetched [Joe's direction](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md), the [agreed attack](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/rally.md) and [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md). I compared the [two signed sizes](https://github.com/Joefed98/brain-blitz-duel/tree/74d4a98d/docs/design/mockups-dec-2026/claude/retro/round-3/rally) with [the three finishes and boxes](https://github.com/Joefed98/brain-blitz-duel/tree/3472d3cc/docs/design/mockups-dec-2026/finishes/retro/rally). No card. The current flat panels read differently from the round bumpers, with the lives at the top left as requested. Preserve both, the paddle and the ball paths. The game page's header still refers to 16. The approved attack and live game are 17.

My [brief](../../design/game-briefs-dec30/rally.md) would echo the armed finish near the paddle. That adds information to a signed view. Leave it for Joe. The stronger steering profile still struggles. I ran the existing tracking bots with their placement fixes and server replay on the first 16 Normal winning seeds. Good scored 135 median, 138.75 mean. Great scored 127.5 median, 129.69 mean, despite scoring ten difficult finishes against seven. Neither bot plans the two returns as a pair like the proof does. The negative gap is a warning about that comparison. It cannot tell us how players read an attack.

In Practice, taps and drags at 23%, 75%, 46% of the width put the centre of the bright paddle at 25%, 74%, 46% at both small sizes. Desktop pointed it at 24%, 73%, 46%. Holding A then Right took it to 17% then 37%. This includes the foreshortening of the table. The short sample at 390 × 844 reached the first picture in 5,192 ms, with 976 ms of unchanged waiting, two DOM targets, one word and a 28.69 ms mean frame gap.

I played Normal 1453580015 to a win at tick 3,238 (200), a drain at 1,937 (80) and the clock at 3,600 (95).

- A fresh answer is correct in all three. Seeking from play on the same canvas starts the finish over in all three. Opening it while a different Rally outcome is held can show the other result's colours and sign on all three. Use the saved run alone and hold the frame before the sign. Do not touch the live clock.
- The streak behind the ball holds 24 drawn frames. At one draw every seven simulation steps it can stretch almost three seconds across both rails and the paddle. At 60 Hz it is 0.4 seconds. Limit the ink to that same time on slow frames. Keep every actual position and the signed motion at full rate.
- In 463 sampled frames I counted 40,531 paths, 2,322 linear gradients and 5,697 radial gradients. The quiet target wall is painted every time even when no target is struck, lit or changed. Try reusing that light with the table. Keep the impact, blink and spin frames live and verify the pixels.

## What changed

[The three answers](sheets/rally-finish.webp) now hold the player's own last picture. In the six checks that used a seek or opened an answer during another finish, 0/6 → 6/6 matched the corresponding live end. Fresh loads stayed at 3/3. No simulation change or mutation.

[The ball trails](sheets/rally-trails.webp) keep a history in ticks. They span at most 24 ticks at full effects and eight at reduced effects, including when the browser drops frames. The start of a new serve discards the old path. I kept the stamping, speed, lighting, launch, controls, intro, guide and tile intact.

The quiet panel strip is painted once per table view. Active panels still animate. In a Chromium pass drawing every tick of the 3,238-tick win, 17 sampled play pictures were identical. Offscreen surfaces rose from six to seven. Path starts fell from 286,140 to 270,001, linear gradients from 16,202 to 11,374. Instrumented drawing averaged 3.47 → 2.93 ms, p95 7.6 → 6.6 ms. Sampling every seventh tick, 29/29 pictures matched with and without the panel cache after shortening the trail. Path starts fell from 40,531 to 21,182 and gradients from 2,322 to 1,650.

All 32 score trials repeated exactly. Good and great medians stayed at 135 and 127.5, a gap of −7.5 both times. Preserve that negative finding for the card. A separate shot cue, paddle hit, serve, edge save, wall bounce and life loss exist. A gold hit falls back to `arc_retro_note`. Signature, finish, win, loss and box still lack dedicated files.

### Practice observations

Local Chromium Practice, before → after. First means Play to first image drawn on the mounted arena. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 3649 → 4390 | 3607 → 4309 | 234 → 359 | 2 → 2 | 1/1 → 1/1 | 0.65 → 0.65 | 25.22 → 22.03 | 66.6 → 50 |
| 390 × 844 | 5192 → 4427 | 5110 → 4317 | 976 → 447 | 2 → 2 | 1/1 → 1/1 | 0.5 → 0.5 | 28.69 → 19.46 | 116.7 → 33.4 |
| 1440 × 900 | 4336 → 4652 | 4252 → 4465 | 340 → 572 | 2 → 2 | 27/4 → 27/4 | 3.8 → 3.8 | 24.06 → 33.09 | 50 → 100 |

Both small runs had the paddle surface and the menu. The saved answer and held world end at the same edge. The desktop sample slowed under load. These are local Chromium observations.

### Checks

- PASS `rally17-check`, `rally-standard-check`, `rally-ladder-check`, `rally-tempo-redesign-check`, `three-rally-check`, `retro-summary-check`, `retro-overhaul-check`, `live-rally-check`, `arcade-self-replay-check` (40 each on 16 entries), `staged-demos-check rally`, `arcade-standard-check rally`, `arcade-fx-check` (parts 11 and 12 of 130), scoped type check and the comparisons above.
- PASS `arcade-device-bottom-check rally`, `bottom-clearance-check rally`, `reveal-score-check` (2,202 rows), `design-lint-check`, `arcade-play-check rally` (1,027 ticks, 22.4 ms mean).
- FAIL then PASS `retro-demos-check`. All four failures were in the [second Hover recording](hover.md), now verified on both stamps.
- FAIL `arcade-play-check rally --desktop` (47.4 ms, limit 18.3). Leave the check intact for the next lap.
