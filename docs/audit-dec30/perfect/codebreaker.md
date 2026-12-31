# Codebreaker · 2 of 10

## What the measurements show

The [initial run](performance.md) needed 4,908 ms to play at 390 × 844, and 4,130 ms at 1440 × 900. The mean frame took 80.4 and 75.0 ms. With the common work in place the corresponding values were 3,736 and 3,492 ms for Play and 29.8 and 43.1 ms for frames. The desktop input reading was still 120 ms.

In a separate observation of that same public Normal deal, the stage had 921 elements in the narrow layout. Of these, 570 were in the six colour keys. Each key includes all six shelf and cabinet gradients and every glass colour. A tray peg only reads the rim, shadow, haze, edge and the glow for its own colour. Across the keys that is 390 gradient stops including 312 the pegs never read.

The component that draws a vertical gradient is created inside the render function. React replaces each of the six gradients on the cabinet and each of the six on every key when the stage redraws. Per redraw that is 42 removals and 42 additions. A browser observer recorded 630 removed and 630 added on the narrow screen and 378 removed and 378 added on desktop during play. The observer adds work, so I use it for the counts only.

## What to change and verify

Give those definitions stable identities. Keep the complete palette for the cabinet, including the finish and the answer. Give each key just its own gradients. Reuse the shelves between edits, without caching the handlers that read the current pegs. Compare the drawings and every gradient a key uses. Test long presses and notes, keyboard and touch entry, lifting, duplicate rows, a delayed answer, the marks on each row, and a solve sent to the server grader. The server still owns both the hidden code and the marks.

The baseline control exercise passed 23 observations on both paths. I held the real local marks reply on the first try and then released it. The two-try solution scored 200 in both local graders with touch emulation and with a keyboard and mouse.

## Result

The cabinet and the glass keep their gradients. Placing, removing and checking pegs still runs the existing handlers. The definitions and rows now update only when their inputs change. Contrast remains a live preference on the peg itself. This changes the rendering shared by the stage, finish, example and reveal. It leaves the game, deal, help, demo moves, clock, version, score and stored answers alone.

| Local Chromium observation | 390 × 844 | 1440 × 900 |
|---|---:|---:|
| Elements in the stage | 921 → 531 | 924 → 534 |
| Stops in colour keys | 390 → 78 | 390 → 78 |
| Live gradient replacements | 630 → 0 | 378 → 0 |
| All live additions or removals of children, by mutation record | 1,266 → 6 | 762 → 6 |

## Checks

- **Pass** · Comparing 96 board drawings gave identical markup. All 48 tray drawings matched, including the 240 gradients they actually read. I ran a second comparison with contrast turned up at 375 × 667 and 1440 × 900. All six colour marks were distinct, all eight opening pegs used their key's mark and the new peg made nine. All paint references resolved. The first comparison script stopped during cleanup after the older build. I corrected the cleanup call in my local tool and repeated both builds.
- **Pass** · Four levels, on a controlled clock in Chromium. The 23 observations on each of eight runs included a long press, notes, lifting and clearing, blocked duplicates, filling a second row before the marks arrived, checking the marks and keeping that second row intact. The mouse and keyboard path and the emulated touch path both finished in two tries. All eight inputs scored 200 through the local room and Practice graders. The 16 stage and arena sizes and 232 target centres matched. The older Normal layout file lacked inner board measurements. The separate matched Normal comparison confirmed them at all four sizes.
- **Pass** · Targeted TypeScript, `codebreaker-check` (72), `codebreaker-agreed-check` (632) and `codebreaker-probes-check` (38,610). The latter scored 200 through room and Practice grading in all 576 cases, with 300 Easy, 200 Normal, 60 Hard and 16 Expert.
- **Pass** · `design-lint-check` found no new violations, `game-controls-check` covered the 119 control schemes, `desktop-buttons-check` passed 282 assertions and `puzzle-surface-check` passed 110 source and 440 phase checks. The last check prints a router warning while rendering in isolation and does not cover scrolling in a browser.

## Same quick test

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after this repair. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 4908 → 3736 → 4603 | 942 → 402 → 719 | 80.4 → 29.8 → 30.7 | 114 → 74 → 52 |
| 1440 × 900 | 4130 → 3492 → 4376 | 607 → 331 → 1236 | 75.0 → 43.1 → 63.1 | 279 → 120 → 98 |

## Alternating builds

To separate the game change from the shared work I also ran 2 pairs at each size, reversing the order between passes. Medians in ms, shared → game change. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3574→3551 | 289→295 | 44.8→21.1 | 166→56 | 5245→5150 | 3560→2345 |
| 1440 × 900 | 3500→3578 | 377→216 | 63.2→21.6 | 95→39 | 4955→5715 | 3895→2720 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 38.8→18.6 | 75.0→16.8 | 112.7→48.6 | 5488→1993 | 3255→1033 | 1635→446 |
| 1440 × 900 | 48.8→18.7 | 141.7→33.3 | 89.8→51.0 | 5169→2382 | 3140→1282 | 1453→471 |

The last comparison uses nine presses per run. It enters a first try, checks it against the local server code, then enters, lifts, re-enters and clears pegs in the second row. All 72 presses reached the stage. All eight samples ended with the first row marked and the second clear. No blank was detected. The browser reported a missing local harness favicon. There were no game errors. From pointer timestamp to the document's capture listener, the medians of the two per-run medians fell from 89.4 to 8.6 ms on the narrow screen and from 25.6 to 3.8 ms on desktop. This separates time queued before the handler from the wait for a frame.

### Checking the desktop launch again

The quick desktop start took 246 ms longer than the original one. The longest start frame rose from 607 to 1,236 ms. During this sample the host reported about 26% CPU steal time, the time a virtual CPU was waiting to run, compared with about 15% in the original sample. That can affect the measurement but does not isolate the cause. I kept the sample. In the comparison against the shared build alone the two-run desktop Play median rose by 78 ms, while the maximum gap fell by 161 ms.

I then compared the complete change directly with the original build on desktop in **four more pairs**, switching the order after each pair. Play was faster in all four. The median went from 3,970 to 3,407 ms. The longest start interval improved in three pairs with a median of 336 → 264 ms. Frame time improved in all four, 46.1 → 20.0 ms, and input improved in all four, 91 → 42 ms. The clearest effect of the cabinet work on its own is during play. These results include the shared changes and give no guarantee for any single cold start.
