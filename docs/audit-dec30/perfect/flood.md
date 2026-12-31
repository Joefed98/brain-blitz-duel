# Colour Flood · 3 of 10

## Before changing the paint

The [first sweep](performance.md) took 5,700 ms to reach a move at 390 × 844 and 4,362 ms at 1440 × 900. The common changes brought those waits down to 3,330 and 3,280 ms. The desktop mean was still 43.0 ms a frame with a 91 ms input reading.

The Normal board has ten buttons until the two fronts join. Each one draws a steel rim and glass paint. On every clock tick the stage passes each pot a new handler. Even when nothing about its appearance changed, React rebuilt its drawing. In a separate Chromium profile I counted 271 ms on the stack inside the pot component at 390 × 844 and 182 ms at 1440 × 900 during play. That includes its children. The board drawing accounted for 119 and 78 ms. These profiles add overhead and serve only to find where the work happens.

The whole board already reuses its drawing when the inputs stay the same. On Expert, once the two fronts touch, the list of squares along the join is built again every clock tick. That new array also tells the board to draw again even if the player has made no move.

Keep the button, key and pointer handlers current. Reuse just the pot drawing until its colour, lock or contrast changes. Keep the list of shared edges for the current board. Compare both paint rows against the server replay, including held, locked and Join states, a refused move, the single row after joining and a solve. The rules, level data, clock, demo, help, finish and answer must give the same results.

## Change and checks

`FloodPot` still renders the button with its current handler, label and disabled state. Its SVG now updates independently, including when contrast changes. `WideStage` keeps the join markers while the same fronts touch. Neither change affects how a move is accepted or scored. There is no change to the deal, clock, version, guide, demo, stills or answer.

- **Pass** · `flood-agreed-check` ran 81,616 assertions. All 520 banked boards reached 200 through server grading, including 60 Expert boards. The join check exercised 63,735 squares along shared edges.
- **Pass** · In a separate controlled-clock Chromium check the UI scored 200 eight times, once per level with mouse and keyboard and again with emulated touch. I checked 118 board and button states against replay, including 28 attempts on unavailable colours. Both Expert runs showed the markers for three states and joined on turn 12. The first local script looked for the move count inside the board and missed it. The corrected script reads the count in the HUD.
- **Pass** · The stage, arena, tap rectangles and wording matched the original on all four levels at 375 × 667, 390 × 844, 1280 × 800 and 1440 × 900. The Normal geometry pass separately captured the SVG bounds at all four sizes. No cut text was detected. In the 375 × 667 Expert capture both Join labels and the two rows fit around the board.
- **Pass** · The 72 combinations of colour, state and key or pressed attributes gave identical button markup. TypeScript reported no errors in the two changed files.
- **Pass** · With Increase Contrast enabled, the 375 and 1440 views both had ten marked buttons and 148 marks overall before and after the first move in both builds. Every paint reference resolved.

### Expert label

The 375 × 667 capture also showed that “Join” was hard to read. The badge was set in 11 px type on a 48 px button. It has room for the 13 px caption size. Take the extra two pixels from vertical padding and check that both badges still clear the paint marks, even at the narrowest size.

The label now uses the caption token. Both badges remain 15 px high. I repeated the eight solves and all 16 layout comparisons with this change. The board bounds and hit areas were unchanged. With Increase Contrast on, both labels fit at widths 320, 375, 390, 1280 and 1440 px. The nearest colour mark was 3 px away. Both additional Expert runs scored 200.

### Repository checks

- **Pass** · `flood-wide-check` at standard depth reproduced 64 old deals and 5,856 grades. It proved 526 pars, sampling the old Expert bank. `flood-cycle-check` verified 2,000 deals, 10,000 cycle attempts and 30 earlier finishes. `nonogram-pair-flood-check` and `logic-agreed-b-legacy-check flood codebreaker` passed too. The latter reproduced 16 Flood deals and 224 grades.
- **Pass** · `logic-deadline-check`, `logic-polish-check`, `logic-overhaul-1-check`, `logic-demos-check`, `logic-review-fixes-check`, `design-lint-check`, `game-controls-check`, `desktop-buttons-check` and `puzzle-surface-check`. The last covers source and rendered markup and printed router warnings. The separate Chromium measurements above cover the live layout.
- **Pass** · `logic-grid-check` covered two older banks of 400 boards each and independently proved 60 pars. `logic-current-check` covered the live Logic deals.

### Paint profiles

With a separate Chromium profiler attached, the sampled time on the button stack went from 271 ms at 390 × 844 to 10 ms in the button and 4 ms in its drawing. On desktop it went from 182 ms to 16 and 2 ms. The interval starts 240 ms after the stage appears. The profile includes children and is unsuitable for measuring the frame limit.

The first two pairs against the shared build were mixed. Mean frame intervals went from 19.6 to 24.0 ms at 390 × 844 and stayed at 26.7 ms on desktop. I kept those pairs and ran four more, alternating the order for six comparisons at each size.

## Same quick test

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after this repair. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 5700 → 3330 → 3626 | 890 → 192 → 317 | 51.7 → 20.2 → 18.2 | 105 → 69 → 82 |
| 1440 × 900 | 4362 → 3280 → 3326 | 622 → 163 → 192 | 47.6 → 43.0 → 21.9 | 86 → 91 → 53 |

## Alternating builds

To separate the game change from the shared work I also ran 6 pairs at each size, reversing the order between passes. Medians in ms, shared → game change. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3552→3458 | 253→230 | 19.7→19.6 | 79→77 | 4945→5340 | 2975→2715 |
| 1440 × 900 | 3476→3448 | 211→269 | 25.4→26.7 | 62→72 | 6480→5595 | 3720→3895 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 21.7→21.4 | 41.7→41.6 | 76.4→80.5 | 2917→2721 | 1617→1346 | 593→641 |
| 1440 × 900 | 21.3→22.3 | 50.0→58.2 | 78.2→81.6 | 2971→2823 | 1543→1368 | 804→835 |

The six pairs improved Play by 94 and 28 ms. The narrow frame and input medians were a little faster. On desktop the longest start frame was 58 ms longer, the frame interval 1.3 ms longer and the input reading 10 ms longer than the shared build. Those individual differences are smaller than the run-to-run spread. All eight readings in the original quick comparison improved.

The move test pours the first seven colours of the par route. All 56 presses reached the stage. Each sample showed seven moves used out of 16. I found no blank interval or game error. Chromium requested a missing favicon from the local harness. The renderer spent less time on script at both sizes. Desktop frames and the two input readings in that sample were slightly slower than the shared build.

I also tried caching the edges of each separate paint patch. In a local React render comparison across 12 runs per build, the median time to update the whole sequence rose from 12.7 to 15.4 ms on Normal and from 20.6 to 22.4 ms on Expert. I discarded that experiment.

### Extra checks of earlier versions

- **Pass** · `logic-room-deadline-check` kept the four recorded moves at the deadline in both motion settings. `logic-1-levels-check` passed 1,297 checks.
- **Fail** · `logic-1-steps-check` passed 52 assertions and failed four. The Colour Flood bot scored 190.6 on Hard and 189.6 on Expert. The check expects a drop of at least five points. The other three failures were Box Six. The renderer does not run in this check. I left the levels, scores and assertions alone.
- **Same failure on main** · At `b6cdac5858` the full output of `logic-1-steps-check` matched byte for byte, including those four failures. On both builds the near-perfect bot still averaged 195.6 on Flood Expert and its best tenth reached 200. This gap alone does not show that a player loses unfairly.
