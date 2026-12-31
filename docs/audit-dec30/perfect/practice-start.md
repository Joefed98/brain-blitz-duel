# Play to the first move

The [initial 39-game run](performance.md) used an immediately available public deal. Even then the median wait to play was 3,932 ms at 390 × 844 and 3,986 ms at 1440 × 900. The full three seconds for 3, 2, 1 belong to the player. The rest includes loading, preparing the board, and in two games a study or shuffle. Median longest gaps between callbacks on that path were 267 and 340 ms.

## Diagnosis and plan

- Practice copies the loading screen, measures both copies, hides the count and waits at least 150 ms for two smooth frames. A second capture at GO guards the board until it can take input. Keep that guard. Start a ready 2D count in the same render that removes the loader and give the first digit full opacity. Keep the hold for a 3D scene or a full intro.
- The clock currently asks React to render the route about 30 times for three digits. Accumulate the same small ticks, including the stall cap, and publish just the visible changes. The full instructions, room clock, board readiness test and start token stay intact.
- A quick start asks for a demo that can never be seen. It also reads wall time instead of the intro clock when deciding whether the player is reading instructions. On fresh traces the results bundle started loading at 2,767 ms in Pipeline and 2,611 ms in Trio, both during the last number. Give play first use of the browser and leave the results screen itself alone.
- The route's live ticker rests until the board mounts. Its previous timestamp can show extra seconds on the first frame. Use the actual start as the earliest displayed time.

Compare the same deals in both viewports. Check full and quick starts separately, including the preview, Back, a slow deal, a cold 3D start and a timed round. Look for a gap, a skipped digit, a board revealed early, or a timer starting before the board is ready.

## Shared frame diagnosis

I instrumented the same play sample with browser observers. In Codebreaker on desktop 20 badge updates took a total of 640 ms. Button measurement was interleaved with badge writes. Ball Tracker on the narrow screen had 15 board mutation callbacks and 15 size callbacks during play. Each change disconnected and observed all the same boxes again, asking the browser for a new initial sizing notification. Read all button positions before writing badges. Keep the current size subscriptions for unchanged elements, while preserving synchronous placement, actual resize events and the existing board geometry.

Sampling Play also showed 36–64 ms in sound-slot ownership lookups alone and repeated geometry reads interleaved with surface decoration. Index immutable slot names by owner, still reading each slot's file when asked. Measure the board after assigning its roles, then apply the same radius and isolation tests using one rectangle per element. Verify the extra tap areas and button bounds separately.

## What changed

On quick 2D starts the fully visible count now replaces the loader as soon as the deal, stage and round code are ready. On 3D quick starts Practice still waits for scene preparation. Full intros still open behind the loader. The countdown logic keeps its existing tick and stall cap. The route renders on digit changes and GO during the count. It reads the intro's own elapsed time when scheduling the result bundle and avoids a demo request during quick starts. The first live timer sample is bounded by the round's start. The gate still releases input, starts the clock and asks for the signed token on the first playable frame.

The sound index uses only the slot names. It keeps manifest order and rechecks each file's availability. Badge positions and surface geometry are now read in batches. The frame and tray keep observing unchanged boxes. All actual size changes, DOM changes and changes to the set of observed children still trigger the relevant work.

## Diagnostic runs

These runs use extra instrumentation, separately from the table. With just the count and loading changes, 11 narrow starts reached the first visible 3 in a median 352 → 103 ms. Play to first action was 3,820 → 3,560 ms. Mean live frame intervals across those games had a median of 19.9 → 22.6 ms, prompting the separate live frame investigation.

The following counts compare that intermediate build with the shared frame and sound changes. Each run records DOM rectangle reads over the same two-second sample, with the same three scheduled presses as the quick sweep.

| Game | 390 × 844 | 1440 × 900 |
|---|---:|---:|
| Pipeline | 2,145 → 1,053 | 2,249 → 1,019 |
| Gridlock | 40 → 28 | 58 → 39 |
| Ball Tracker | 1,244 → 520 | 488 → 280 |
| Codebreaker | 1,227 → 727 | 1,104 → 610 |
| Colour Flood | 334 → 164 | 69 → 66 |

Ball Tracker's centring observer received 15 DOM notifications in both narrow samples. The extra size notifications went from 15 to zero. Desktop Codebreaker still spent 503 ms updating badges across 22 notifications, down from 640 ms across 20. The board repeatedly replaced its children even while the player was between moves.

In six additional processor profiles (Gridlock, Tight Fit and Codebreaker at both sizes), the median sampled time in the four sound-slot lookup and indexing functions fell from 89 to 5 ms. This measures sampled self time during Play and the first two seconds on the board. It excludes the work a browser does to fetch and decode the files.

## Verification

- **Pass** · Targeted TypeScript diagnostics on the 13 changed source files. The slot comparison covered 2,865 slot names, all 143 game ids and seven groups. Removing and restoring files gave identical lists in the same order. A separate observer test refreshed the same boxes 480 times without a new subscription, then checked additions and removals.
- **Pass** · `moments-countdown-check` (87 assertions) and `countdown-frames-check --ways` (184). These cover quick Practice, Play again, a full intro, room readiness and solo readiness, including whether the live board or a bright preview leaks into the count.
- **Fail, then pass** · `practice-flow-check --only=calm` held 3 for 1,816 ms on a reduced-motion 375 × 667 start in the initial local build. The limit is 1,800 ms. The build with the frame and sound changes passed all 67 assertions with the same check. These runs cover reduced motion, battery saver and installed layout.

## All 39 games after the shared changes

These medians use exactly the same inputs, deals and time windows as the first table. First callback measures the interval from Play to the browser's first animation callback. Stage measures when the live board is on screen. Play includes any compulsory study, shuffle or first simulation tick. All figures are milliseconds.

| Viewport | First callback | Stage | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 133 → 79 | 3,742 → 3,422 | 3932 → 3422 | 267 → 243 | 21.8 → 20.2 | 47 → 41 |
| 1440 × 900 | 145 → 97 | 3,970 → 3,485 | 3986 → 3492 | 340 → 331 | 25.2 → 24.6 | 27 → 29 |

The browser delivered all 234 presses in each sweep. Neither sweep reported a page error. At the precision shown, Play improved on 33 narrow starts and 36 desktop starts. It took longer on 6 and 3 respectively. Frame intervals increased on 15 narrow samples and 11 desktop samples. A single run includes host scheduling, so an increase calls for a matched repeat.

## Other local checks

- **Pass** · `sound-on-demand-check` (1,642 assertions), `sound-moments-check`, `sound-manifest-check`, `sound-settings-check`, `sound-retheme-check`, `sound-review-fixes-check`, `sound-batch6-check`, `sound-controls-check`, `sound-nov-2026-check`, `ui-sounds-check` and `brand-sounds-check`.
- **Pass** · `desktop-buttons-check` (282 assertions), `frame-timer-check`, `puzzle-surface-check`, `puzzle-input-tuning-check`, `design-lint-check`, `fair-intro-check` and `intro-demo-check` (26 replays). The surface check inspects markup. The geometry comparison below uses the rendered app.
- **Pass** · `theme-check` on the Practice list and intro selection (11 screens), `no-wrap-check` on that selection (34 draws). Both used their repository-approved bundled harness. The theme check measured 186 text contrasts of at least 4.5 to 1.
- **Pass** · `practice-switch-check` (128), `practice-bests-check` (597), `practice-progress-check` (152), `practice-receipt-check` (3,476) and `intro-score-text-check` (428). The receipt check included 952 comparisons between Practice and rooms.
- **Pass** · `demo-intro-check` covered the 39 games with and without a demo. The still image, playing demo and surrounding layout held their positions.
- **Interrupted, then pass** · `intro-category-line-check` stalled while resizing Chromium in the first bundled run. I stopped that browser and ran the unchanged script with its own server. All 48 draws passed at widths 320, 360, 375 and 390, including the long room label.

## Layout and controls across the catalogue

I loaded the same Normal public deals with a controlled browser clock, at 375 × 667, 390 × 844, 1280 × 800 and 1440 × 900. **Pass** · All 156 comparisons returned the same stage bounds, board bounds where present, visible text, text area, control positions and sizes. This included 2,106 reachable control centres, 224 controls with hit or key attributes, 118 keyboard badges and 584 cell radii. The samples showed no clipped DOM text. They cannot measure text painted inside a canvas. The only console errors were the local harness requesting a missing site icon.
