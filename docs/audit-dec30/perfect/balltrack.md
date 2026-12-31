# Ball Tracker · 4 of 10

## Before touching the board

The [first sweep](performance.md) took 4,389 ms at 390 × 844 and 4,522 ms at 1440 × 900 to reach a move. The shared work cut that to 3,432 and 3,455 ms. Mean frame intervals after the shared work were still 24.6 and 37.0 ms. A ball should move smoothly enough to follow it through the next paddle.

I profiled the same Normal deal in Chromium after the shared change. Once play began, samples with the board component on the stack accounted for 638 ms in the narrow layout and 414 ms on desktop. Calculating the positions accounted for just 7 and 4 ms. These are profiler samples with overhead, separate from the frame measurements.

The board is already wrapped in React memo. However, each clock update passes in a fresh pose and a new tap callback, even with every marble still on its shelf. While a marble rolls, React builds the fixed frame, wood grain, rail paths and cups over and over.

Keep the same positions until something actually changes. Keep sampling elapsed time for every moving frame. Separate the fixed artwork from the moving pieces. Keep paddle buttons, links, contrast marks, resize, the miss indicator and the final drop responsive. Compare a miss and retry, a solve, Undo and Reset at each level. Leave the start, server action log, timing of each marble and scoring alone.

## During a roll

The first change stopped rebuilding the stationary board. I compared that with also reusing each paddle until its direction, swing or highlight changed. In an isolated component test, 90 successive updates of a rolling marble took the following median times across five passes. These are totals for React updates, excluding browser paint and game logic. The DOM matched for every pose.

| Level | Original | Fixed track reused | Fixed track and unchanged paddles reused |
|---|---:|---:|---:|
| Normal | 101.4 ms | 17.7 ms | 10.6 ms |
| Expert | 94.0 ms | 27.4 ms | 25.3 ms |

The paddle change saved work during the roll on both levels. In the manual flip sequence alone the time went from 4.4 to 1.6 to 2.0 ms on Normal, and 16.8 to 3.5 to 2.8 ms on Expert. I will keep both changes and check a complete run. The visible paddles can reuse a drawing. Their buttons still read the current label, pressed state and lock. The tap callback reads the clock when the player taps.

## Change

The stage now keeps the pose, miss indicator and tap handler between updates to the round clock. Starting a run, losing input, changing the puzzle or waiting for a different clock still refreshes them. When a marble rolls, its progress still comes from elapsed time on every frame. The frame, rails and cups update on resize, contrast, cup state or finish. A paddle redraws for its swing and highlights. The buttons, announcement, cues and completion still use the same pose. The demo, guide, answer, levels, deal and versions keep the same behaviour.

## Checks

- **Pass** · `balltrack-agreed-check` ran 8,411 assertions on the live version. All 600 deals reached 200 through server grading, 150 per level. `balltrack-logic-check` verified 18,141 flawless plays in the earlier Logic version.
- **Pass** · `balltrack-check` covered 400 playbooks and 200 replays. `balltrack-deal-check` ran 9,025 checks. `balltrack-levels-check` ran 2,325, including the 75 legacy runs. The older arcade checks ran at standard depth.
- **Pass** · `logic-agreed-b-legacy-check balltrack` matched 16 deals and 224 grades. `arcade-self-replay-check` replayed 40 cases for each of ten older entries. `arcade-standard-check balltrack` passed 545 checks for revision 10. The live game uses the Logic stage.
- **Pass** · `design-lint-check`, `game-controls-check`, `desktop-buttons-check`, `puzzle-surface-check`, `logic-demos-check`, `logic-polish-check` and TypeScript for both changed files. The surface check logged router warnings in the isolated render.
- **Pass** · Compared 420 drawings against the earlier implementation, including linked paddles, marbles in flight, misses and finishes. The markup matched. In the high contrast check at 375 and 1440 wide, the five Normal paddle controls and eight marks remained in place after a turn and every paint reference resolved.
- **Pass** · The board and stage kept their sizes in all 16 layout samples. The four Normal samples needed a second comparison because the older probe did not record the inner board. Those four matched too. Hit testing found all 136 targets. In browser runs with a controlled clock, touch and desktop each completed every level. Across 76 state comparisons, the switches matched the expected directions, labels and linked partners. Each run exercised Undo and Reset, a missed cup, the lock during a roll, a retry and a server grade of 200. Desktop used Z, R, Enter and Space.

### One more display fault

In the real-time comparison, one of the original Go presses arrived at 4,888 ms. The label changed to Running at 4,937 ms and back to Go at 8,098 ms. During the last pause, the screen reader status said “Running: marble 0 of 5”. After the last marble lands, the drawing uses −1 for no marble in motion. The status adds one to that number for the player. I will keep the last count through the 150 ms pause so it only announces the result next. I will check that interval on every level, with the lock and submission times unchanged.

## Same quick test

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after this repair. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 4389 → 3432 → 3493 | 459 → 268 → 221 | 66.2 → 24.6 → 18.8 | 92 → 66 → 51 |
| 1440 × 900 | 4522 → 3455 → 3349 | 375 → 177 → 183 | 59.0 → 37.0 → 25.6 | 85 → 47 → 30 |

## Alternating builds

To separate the game change from the shared work I also ran 2 pairs at each size, reversing the order between passes. Medians in ms, shared → game change. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3497→3327 | 258→192 | 20.6→21.2 | 68→64 | 4705→3955 | 3510→3890 |
| 1440 × 900 | 3426→3503 | 367→222 | 33.7→34.3 | 49→49 | 5190→5235 | 4840→5165 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 22.5→20.0 | 41.6→33.4 | 44.9→38.0 | 5674→4621 | 4149→2638 | 675→967 |
| 1440 × 900 | 24.7→19.7 | 50.0→33.3 | 48.5→28.8 | 6596→4872 | 4611→2637 | 983→963 |

I measured the drawing changes before the one-line announcement fix. In the quick test, every number improved relative to the original. Play at 390 wide took 61 ms longer than on the shared build. The desktop start maximum rose by 6 ms. In the two alternating pairs, both frame readings were 0.6 ms slower than the shared build. The host also varied between runs. On the original quick test the host reported about 32% stolen CPU time, versus about 6% on the final quick test. That large improvement cannot all be credited to the code.

To measure the part a player has to follow, I tapped seven paddles, pressed Go, watched five marbles roll, then tapped a paddle after the miss. I timed each roll from the change to Running until the return to Go. These are medians of the two runs per build in ms.

| Viewport | Mean during roll | 95th percentile during roll | Other frames | Press to switch change or Running |
|---|---:|---:|---:|---:|
| 390 × 844 | 27.8 → 20.2 | 41.8 → 25.1 | 20.3 → 19.9 | 44.1 → 37.0 |
| 1440 × 900 | 27.9 → 19.7 | 50.1 → 33.3 | 23.2 → 19.8 | 31.6 → 15.0 |

All 72 actions changed the board or started the roll, including the first retry at 8,135 ms after the later Go. No blank intervals or game errors were recorded. The local harness logged a missing favicon. In a separate CPU profile, samples with the board component on the stack fell from 638 to 98 ms in the narrow window and from 414 to 77 ms on desktop.

### Final count and timing check

The original version failed the count test at both sizes. After the change the status held at 3 of 3, 5 of 5, 7 of 7 and 9 of 9, respectively, with Go and the paddle controls still disabled. All eight runs again finished at 200. The drawing, contrast, layout, type, control, demo and polish checks above passed again, as did the live and previous Logic checks.

I ran four more alternating pairs against the shared build after correcting the announcement. The frame and live CPU readings improved at both sizes. Narrow input rose by 16 ms. On desktop, Play took 81 ms longer and the longest start frame rose by 62 ms. The corrected words only appear after the final marble has landed, outside this two-second sample.

| Viewport | Play | Start max | Frame | Input | Live CPU |
|---|---:|---:|---:|---:|---:|
| 390 × 844 | 3472 → 3392 | 259 → 197 | 23.4 → 20.9 | 61 → 77 | 4250 → 3500 |
| 1440 × 900 | 3440 → 3521 | 220 → 282 | 48.9 → 26.1 | 69 → 36 | 5725 → 5035 |
