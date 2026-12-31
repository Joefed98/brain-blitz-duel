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

## Further checks

- **Pass** · `puzzle-frame-check` checked the centring calculation in 400 spaces and 14 games at two sizes. This included the board finish with reduced motion and the games' own finishes for Gridlock and Labyrinth.
- **Fail** · The full `practice-flow-check` passed 181 assertions and failed two. A 390 × 844 3D start at 1× had a 633 ms gap after GO, limit 500. The installed layout at 375 × 667 held the 3 for 1,884 ms, limit 1,800. The installed test uses Labyrinth. The remaining checks included the full intro, grading, stale deals, Back, offline, and memory over six rounds.
- **Pass** · `moments-intro-check` passed all 474 checks across 26 games at 375 × 667, four at 320 × 568 and seven demo frames.

### Separating cold development loads from frame times

I ran the unchanged `practice-flow-check --only=start,calm` on the original app at `edfffe264` and on this branch. Both use local Vite and the same Chromium, with the pages requested ahead of the check. This is separate from the table's bundled public deals.

- **Original build, pass** · 107 assertions. The longest interval after GO at 1× was 433 ms at 375 × 667 and 317 ms at 390 × 844. With 4× CPU throttling the readings were 750 and 1,133 ms. The 500 ms assertion applies at 1×.
- The additional original-build trace used browser performance observers. Its first three cold requests showed “Making a puzzle” for over 40 seconds and hit the local diagnostic timeout. The earlier attempt also timed out on both builds. Once the development server had warmed, the trace showed the first installed-layout digit for 1,084 and 1,050 ms. The two 3D draws recorded peaks of 583 and 550 ms in the two seconds after GO. Within those samples a single `ArcadeCanvasStage` animation callback occupied 534 and 549 ms respectively. This 3D game is outside the 39. The observer, local compilation and host load make these unsuitable for a phone claim.
- **This branch, pass** · All 107 assertions. The two 1× readings were 400 and 317 ms. With 4× CPU throttling they were 1,333 and 533 ms. The two earlier failures stay visible above.
- The same diagnostic on this branch also timed out on all three cold requests. I had additional checks and a build running during part of the cold pass. A following 3D request at 375 wide took 43,156 ms through GO, with a response from the local development server after 38,412 ms. I cannot treat this as a fast cold start. The two installed-layout first digits took 1,483 and 1,183 ms. The two 3D peaks after GO were 383 and 433 ms. The results module began loading 340 and 245 ms after GO in the 3D traces and 916 and 901 ms after GO in the maze traces. It had started before GO in all four original traces.

### What appears before play

- **Pass** · `countdown-frames-check` sampled 5,027 frames across all 39 games at two sizes. 702 assertions passed. The faint board showed in 76 of 78 counts. At 375 × 667, Round Trip took 2,288 ms to remove the still image and its board appeared 83 ms before GO.
- **Fail** · The first `countdown-preview-check` across these games timed out after 5,000 ms waiting for a visible digit. The locator found hidden 3 and 1 digits. Other jobs were running on the host.
- **Pass on the isolated rerun** · `countdown-preview-check` passed all 394 assertions across the same 39 games. I used the same browser and timeouts and paused the separate bank rebuild.

## Shared effects during play · follow-up found in Regions

A second trace used real moves in Regions, including the appearance and cleanup of particles. In the first five seconds 37 style updates each reached over 200 elements. Inserting a single spark in the celebration layer reached the root of the page. Reducing that screen to its markup and selectors made it possible to measure one change at a time.

- The two play backgrounds and the rule that hides the celebration layer while sharing all make the browser look down from the root a second time. Changing the backgrounds alone still gave 36 large updates. With all three rules isolated, eight insertions and removals outside the board went from 120–145 ms to about 6 ms in a static copy. The plan is to match each background on the element that uses it and let the celebration layer inherit a visibility variable. The sheet, positions, colours and stacking order should be unchanged.
- Within the game, an insertion and removal still reached 209 and 208 elements in the reduced selector test. Hiding and showing an existing particle reached one each. Reuse only particles whose full lifetime has ended. Keep the same limit of 32, animation frames, reduced motion, timing, order and effect count. Allocate on demand with the first effect, never on the way into play.

### What changed and what stayed the same

The backgrounds still use the same colour and specificity. The selectors now test the body directly. The share sheet sets a visibility variable on the page that the celebration layer inherits. Inside the play area, the effect layer keeps a span once it has made one. It hides it, cancels its old animation and clears the class and any score text when the existing timer expires. Each new effect takes a free span or creates one if needed. Its stacking order is its dispatch order, even when the same span draws a burst, then a score, then a timer pulse. All spans and timers go away when the layer unmounts.

For comparison I ran the same events in two local browser builds. Both had the Regions board work. Only one had the three shared file changes. Within each run I dispatched the effects and advanced their cleanup callbacks in order. The 29 checkpoints included two overlapping bursts, a wrong move, a combo, a score, a pulse, the 399, 400, 999 and 1,000 ms boundaries and repeated attempts to exceed the cap. I checked active elements in paint order, visible text, classes, display, animation keyframes, durations and easing. This checks the application settings for the animations. It does not measure the browser's frame rate.

| Chromium viewport | Game | New elements during normal motion | During reduced motion on the same page | Largest number present |
|---|---|---:|---:|---:|
| 390 × 844 and 1440 × 900 | Regions | 204 → 30 | 182 → 0 | 32 → 32 |
| 375 × 667 and 1440 × 900 | Tight Fit | 204 → 31 | 182 → 0 | 32 → 32 |

The runs matched at all 232 checkpoints, covering 1,652 active particles and labels. Play had already used two spans in Regions and one in Tight Fit before the event sequence. There were no removals during either sequence on the new build. At all four sizes a test element bearing the share sheet attribute hid the celebration layer and removing it restored the layer. The page, body and game still had the same background colour. The stock checks `fx-check` and `shared-fx-check` passed, including 143 themes and 16 hooks.

- **Pass** · `share-check` (277 checks) and `screen-bottom-check` (21 screens in the installed-app viewport simulation). These ran on the first version of the CSS variable name.
- **Fail, then pass** · `design-lint-check` caught a local visibility value using the reserved design-token prefix. I renamed the variable to `--show-celebration-visibility` in the stylesheet. The check passed unchanged. The rebuilt stylesheet matched the previous one apart from that name. The harness code matched after accounting for the generated import filenames. I repeated all 232 effect comparisons with the final name and they matched.
- **Pass** · The targeted type check covered the effect layer and the three Regions source files. The four-level browser checks in [Regions](fillomino.md) matched all 16 sets of layout measurements.

### Restricting reuse to play

The first `celebrations-check` reported 10,931 passes and one failure. Its browser subprocess hit the 290 s cutoff. The full browser command run separately found 11 failures in 92 checks. Four involved my first implementation. A reused particle stayed in the document after it expired, so the non-game screen layout check saw a 4 × 4 particle at y = 207 become a zero-size element at y = 0. This happened on the podium and three reveal samples. Reuse belongs on live boards only. Return to removing particles as soon as they expire everywhere else, including screens that share the same shell. Compare the remaining six markup differences and the missed skip with the original under the same browser check. Keep the fixtures and checks intact.

The final version starts the pool when the board goes live. It still matched at all 232 checkpoints. This time there were no idle spans carried over from before play, so the same burst sequence inserted 32 elements in each game and size, down from 204. On the same page with reduced motion it inserted none, down from 182. There were no more than 32 live elements at any point. Nothing about event selection, duration, sound or the particle limit changed.

- **Pass** · Local type check across the five source files, including the phone shell, and fresh runs of `design-lint-check`, `fx-check` and `shared-fx-check`.
- **Pass** · `celebrations-check --no-browser` (10,937). The direct browser results follow separately.
- **Fail on this branch and main** · `bun scripts/celebrations-browser.ts` passed 86 of 92 checks on each build. I checked the main comparison tree against `b6cdac5858` (13,292 matching files in source, assets, scripts and build inputs). The only failures were the same six switched-off markup comparisons. For five the printed differences matched exactly. The podium carried a family attribute, final2 had a different medal asset, lobby3 showed 1 min instead of 2 min, reveal150 used a star image and home set an image size. For standings, the first difference was a status banner on main and the medal asset on this run. The earlier branch run also showed the banner difference. All four layout shifts were gone, and the reveal skip passed on both builds. No stored markup, check, time limit or between-round screen was edited for these failures.

## The desktop frame during play

### Finding from Landing Lights before editing

I followed a 150 ms gap in the desktop check. In a further development run a CPU profile put the React scheduler on the stack for about 1.67 s of a 7.15 s sample at 1440 wide. At 1920 wide that was 1.12 s out of 6.83 s. The panels, controls and challenge rows were rendering repeatedly alongside the timer. The timer's value changes quickly. A key guide normally stays the same until the player changes the control scheme.

I also found that the preload for the game's pictures only runs when the shell has `gameScreen`. The intro passes `bare` and the game id. The first request for the five desktop pictures came from CSS after the live board appeared. The panels hold the only visible timer in this layout.

A fresh Chromium context on `bd610e507` gave these offsets in ms at 1440 × 900. Zero is the first live stage. The timer column is the first animation callback that sees the mounted timer in its desktop slot.

| Game | First picture request | Last response | Timer and side panels |
|---|---:|---:|---:|
| Landing Lights | +147 | +159 | +206 |
| Tight Fit | +164 | +171 | +188 |
| One Match | +130 | +141 | +148 |

I will test starting the existing preload on the intro and separating the timer from the side panels. Artwork should change with the game or size. Player data, the live score, keys, room panel, menu and help must still respond. Leave the round tick, buzzer, deadlines and inputs alone. Compare with the same three games, check the narrow screens still skip the desktop requests, then verify the final layout across all 39.

The first trial started the picture requests with the count and separated panel renders from the timer. The six pairs (two per game, reversing order) moved the median last response from 174 ms after the stage appeared to 3,151 ms before it. The panels and timer still arrived 122 ms late, down from 174. Desktop mean frame interval in the short sample went from 20.4 to 18.5 ms and input from 10.1 to 9.0 ms. The ordinary Landing Lights desktop check passed at 18.2 ms. The four lazy components still suspend on first use even with their common module in memory. Test drawing immediately on a warm import, keeping the loading boundary on a cold one.

### Getting the panels ready in time

The intro asks only for this game's desktop frame if the window can show it. The four components share one import. They read it immediately if it is ready or suspend under the existing loading boundary. The timer has its own slot. The panels retain their subscriptions to live figures, goals, controls and device progress. Practice can reuse the Best score and Help callback while the clock updates.

I repeated the same six pairs against `bd610e507` with that change. The figures below are medians in ms. Picture and timer times are offsets from the first playable stage. A negative value means the browser finished the request or mounted the timer before the board was ready. It does not mean that the player could see through the countdown. CPU is Chromium process time over all cores.

| Game | Last picture | Timer | Play | Start max | Frame | Input | CPU to start | CPU in play |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Landing Lights | +148→-3168 | +191→-67 | 3565→3292 | 260→123 | 21.4→17.8 | 11.7→11.3 | 5940→4490 | 3020→2410 |
| Tight Fit | +282→-3151 | +298→-50 | 3502→3319 | 260→134 | 18.9→16.9 | 9.7→8.9 | 5670→5145 | 2555→2120 |
| One Match | +160→-3109 | +171→-57 | 3248→3496 | 107→308 | 17.6→19.5 | 11.8→15.2 | 4475→5990 | 2835→2995 |
| All six pairs | +148→-3144 | +179→-55 | 3333→3319 | 178→133 | 18.8→17.3 | 9.9→11.3 | 5560→4830 | 2730→2410 |

All six times the panels mounted before play, by 42 to 76 ms. All 36 scheduled presses across the 12 visits reached a game stage. The One Match pair with the 529 ms start gap went the other way on speed. The second updated start had an 88 ms gap and took 3,205 ms to play. The slower visit stays in the table.

### Checking the live panel

- **Pass** · In Landing Lights on both builds the five pictures loaded once each on desktop and none loaded at 390 or 375 wide. Switching to Mouse replaced the key guide. Switching back to Keyboard restored it. Help opened and closed. The timer continued, the score went from 0 to 4 and the landing count from 0 to 1. After a resize to 1280 × 720 and back to 1440 × 900, the arena was back at 486 × 864 px in its original position.
- **Probe failure on both builds** · The first controlled test looked for the five responses in the resource timing buffer with Playwright's clock paused and saw zero. I repeated the check counting successful, distinct HTTP responses at the browser. The timings above use the normal clock.
- **Pass** · I held back the JavaScript for the desktop panels until simulation tick 51. The arrow key still selected the incoming plane. At tick 64, the response had arrived and the timer was present. The plane stayed selected and Enter accepted the approach. The arena rectangle stayed at x 477, y 18 and 486 × 864 px throughout.
- **Pass** · TypeScript for five files, `game-code-split-check` (1,205), `practice-switch-check` (128), `practice-progress-check`, `game-controls-check`, `desktop-buttons-check`, `design-lint-check` and `offline-art-check` (119).

In a separate development run with the CPU profiler, samples on the React scheduler stack fell from about 1.67 s to 0.78 s at 1440 wide and from 1.12 s to 0.64 s at 1920 wide. The sampled play segments ran 7.15→6.63 and 6.83→6.48 s respectively. Estimates use the profile intervals, counting at most 5 ms per sample. The mean frame interval under profiling fell from 20.3 ms (fail) to 17.3 ms (pass).

The ordinary development `arcade-play-check --desktop` passed Tight Fit at 17.8 ms and One Match at 17.9 ms. Landing Lights failed at 18.5 ms then passed at 17.5 ms. The limit is 18.3 ms. The next comparisons use local production builds.

### Desktop production runs

The first and last runs used the production build at `bd610e507`. The middle two used the panel change. The standard check plays independent deals at 1440 × 900 and 1920 × 1080. The table reports its mean intervals, in ms.

| Game | Before 1 | After 1 | After 2 | Before 2 |
|---|---:|---:|---:|---:|
| Landing Lights | 17.7 pass | 18.2 pass | 17.1 pass | 17.2 pass |
| Tight Fit | 16.8 pass | 17.7 pass | 18.8 fail | 18.5 fail |
| One Match | 18.0 pass | 17.8 pass | 17.8 pass | 21.7 fail |

Tight Fit went over the limit once on each build. The two new readings averaged 0.6 ms more. I measured the same public deal on each build separately to check whether the new panels cost more during repeated turns.

### Tight Fit on the same deal

I used the production harness with Normal seed 41. Each of four pairs per size included 12 alternating clicks over 6.1 seconds on each build. The order switched each pair. The table shows medians. Times are in ms. Frame is the mean interval per run. Input is the wait from a press to the next animation callback. CPU figures are main thread task time, its script component and the sum of style and layout time. They overlap.

| Window | Play | Frame | Frame p95 | Input | Task | Script | Style + layout | Release to turn |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1440 × 900 | 3332→3490 | 18.2→17.5 | 16.8→16.8 | 11.0→10.9 | 4092→3775 | 1536→1263 | 238→192 | 9.1→8.4 |
| 1920 × 1080 | 3487→3441 | 18.7→17.7 | 33.3→25.0 | 12.9→11.1 | 4538→4247 | 1565→1192 | 209→179 | 11.3→9.4 |

The stage received all 192 presses. The probe recorded no empty starts. All 160 releases outside the two attempts around the first wall produced a turn. I used these for the last column. The ninth and tenth clicks straddle the collision and replacement of the crystal. Those 32 releases are in the frame and input figures. The turn marker can also change when a new crystal appears. See [Tight Fit](tightfit.md#which-taps-actually-turned-the-crystal) for the existing pause.

Play was 158 ms slower at 1440 and 46 ms quicker at 1920. Both sizes spent less time running scripts and updating layout under this workload.

With CPU profiling on, the standard check failed on both builds at 18.7→20.0 ms. A second comparison without the profiler ran in reverse order.

| After 1 | Before 1 | Before 2 | After 2 |
|---:|---:|---:|---:|
| 19.6 ms (fail) | 19.4 ms (fail) | 18.1 ms (pass) | 19.0 ms (fail) |

- **Pass** · `desktop-geometry-check` covered 112 layouts at 1366 × 768, 1440 × 900, 1920 × 1080 and 1280 × 720, including live resizes.
- **Pass** · `desktop-no-cut-check` checked 25 screens at two sizes, including 54 pieces of text subject to truncation. It also logged client/server disagreements for Vertigo and Ten Drop while setting up their screens. These games are outside the selection. This check only asserts text fit.

### Desktop timer diagnosis

During six seconds of Tight Fit at 1920 wide the timer changed its fill 59 times. Chrome recorded 43 paints of that strip and 49 of the document. A strip that changes scale can stay on a small layer while the game is live. I will test whether keeping the strip on the same layer prevents repeated painting. The timer must keep all its progress, warning colours, pulses and accessibility behaviour.

### Keeping the desktop timer on one layer

I traced the standard Tight Fit desktop run in Chromium with and without a hint to keep the moving strip on a layer of its own. The interval went from 21.0 ms (fail) to 18.1 ms (pass) with tracing on. Chrome recorded the following work between the start of the measured clicks and closing the page. Raster time is the sum of the raster workers' task durations, which can overlap.

| Viewport | Timer strip paints | Document paints | All paint events | Raster tasks | Raster time |
|---|---:|---:|---:|---:|---:|
| 1440 × 900 | 42→0 | 47→8 | 95→17 | 535→402 | 518→290 ms |
| 1920 × 1080 | 43→0 | 49→5 | 104→10 | 766→535 | 803→323 ms |

The paint counts cover this segment in the first timer colour. Chrome still updates the scale between ticks. The hint applies only to the thin moving fill on a desktop arcade board. Stepped timers, reduced motion and the ring in the phone header use different styles. No game clock, input handling, colour or transition duration changed.

- **Pass** · `frame-timer-check` (five colours, final ten seconds and reduced motion), `design-lint-check`.

### Checking the whole desktop change

The same production comparison as above, now with the timer hint as well. Earlier runs used `bd610e507`. The middle two included the desktop intro and panel work and the timer hint. One Match still used the renderer from #1050 throughout. Figures are the standard check’s desktop frame intervals in ms.

| Game | Before 1 | After 1 | After 2 | Before 2 |
|---|---:|---:|---:|---:|
| Landing Lights | 17.2 pass | 18.2 pass | 17.6 pass | 17.4 pass |
| Tight Fit | 18.2 pass | 17.7 pass | 17.9 pass | 17.6 pass |
| One Match | 18.2 pass | 17.4 pass | 18.6 fail | 18.3 fail |

The check compares the unrounded mean with `(1000 / 60) * 1.1`. Both can print as 18.3 ms on a failed run. Both Tight Fit and Landing Lights passed twice. The two Landing Lights readings averaged 0.6 ms higher than the comparison runs despite the savings in repaints. One Match failed once on each build. I kept this comparison before doing the [One Match renderer work](onematch.md#tenth-individual-pass--one-match-from-1050).

I repeated `desktop-geometry-check` and `desktop-no-cut-check` with the timer hint included. Both passed again, covering 112 layouts, 25 screens and 54 texts. The same two other arcade games logged disagreements during setup.

## The arcade background and the cost of a spark

The later full `presentation-geometry-check` failed at line 277. It requires the group containing `html:has([data-arcade-play]) body` in `src/polish-layout/bottom.css`. I had moved the test for arcade play onto the body itself. Both selectors give the same background colour in the layouts I inspected. I will restore the required rule without changing the check.

I measured why that matters before changing the app again. I copied the markup and styles of the Regions board in Chromium and traced the number of elements in each style update. I inserted a single spark into the celebration layer, read the layout and removed it, four times. Then I repeated that measurement with the arcade attribute in place of the puzzle attribute. The second case tests the selector on the same document. A separate live run is needed to check the game.

| Rules in the copy | Insert and remove, Regions | Insert and remove, arcade attribute |
|---|---:|---:|
| Original rules | 297 and 296 | 294 and 293 |
| Both body selectors shortened | 6 and 5 | 6 and 5 |
| Required arcade rule restored | 297 and 296 | 294 and 293 |

All eight readings per case repeated the same pair. The root, body and play screen were always `#070709`. A spark has no effect on the background colour. I will measure real moves and check whether reusing the elements themselves can keep the benefit. Preserve the lifetime, number, position and order of the visible sparks. Leave the end screens alone.

The live Regions trace included 38 inserted and 30 removed game sparks in eight actions, separate from the reusable feedback in the original change. I will test the same principle in the spark layer. A previous particle must be finished before it can be borrowed. A late timeout from the previous animation must have no effect. Only use this while playing.

### Keeping the arcade edge and reusing sparks

I restored the required rule. During play the effect layer now keeps up to 32 finished spark elements, growing only when an effect needs them. Each animation gets a fresh position, colour, shape and drawing order. Its finish handler and safety timer cancel each other. Leaving play removes the idle elements, and any still in flight leave when they finish. No game waits on an effect.

In a Chromium comparison of the two versions, 54 snapshots of 424 sparks per version matched for drawing order, appearance, animation and lifetime. Full, lite, calm and reduced motion were covered. A repeated sequence created 32 elements instead of 325. The live Regions trace went from 38 additions and 30 removals to 18 additions and no removals. Style updates involving more than 200 elements fell from 25 to 18.

To isolate cost I used the copied Regions page with the required rule, alternating the order of the two implementations in the same Chromium tab. I made the browser finish layout after showing each burst and again after calling its finish handlers. Each version showed 306 sparks in 36 bursts per size. Median combined work fell from 71.3 to 4.2 ms at 390 × 844 and 71.9 to 4.1 ms at 1440 × 900. Reuse won 71 of 72 pairs. This test forces extra layout reads to expose the work. It cannot predict a frame rate.

### Live Regions rounds

I ran the same Normal deal through a drag, Undo, taps, erasing, another Undo, Reset, Undo and a new number. Each row reports the median of six visits in milliseconds. Play ends when the board is live. Mean frame and the 95th percentile cover live frame intervals. Input measures the median from a press timestamp to the first animation callback. Task, script and style plus layout times come from Chromium's performance counters over the live sequence. Script and style can contribute to task time.

The first comparison tried all six orders of three variants. All 36 visits reached the same eight board states. Adding reuse to the required selector reduced style and layout work at both sizes. Narrow mean frame time increased by 1.0 ms and desktop input took 15.2 ms longer in this sample. The table retains those increases.

| Viewport | Version | Play | Mean frame | P95 | Input | Task time | Script | Style and layout |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | Previous selectors | 3823 | 24.4 | 58.4 | 89.2 | 3721 | 1628 | 1069 |
| 390 × 844 | Required rule | 4058 | 26.7 | 66.7 | 83.5 | 4047 | 1398 | 1565 |
| 390 × 844 | Required rule and spark reuse | 4239 | 27.7 | 83.3 | 84.5 | 3901 | 1597 | 1316 |
| 1440 × 900 | Previous selectors | 3864 | 24.8 | 58.4 | 58.0 | 3403 | 1286 | 938 |
| 1440 × 900 | Required rule | 4158 | 25.1 | 50.0 | 54.6 | 3303 | 1268 | 1334 |
| 1440 × 900 | Required rule and spark reuse | 4124 | 23.8 | 50.0 | 69.8 | 3253 | 1446 | 929 |

I also alternated the branch before the shared work (`edfffe264`) with the completed changes. This comparison includes the earlier rendering improvements and the Regions scoring repair.

| Viewport | Version | Play | Mean frame | P95 | Input | Task time | Script | Style and layout |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | Before shared work | 4912 | 35.7 | 116.7 | 110.2 | 5122 | 2040 | 1930 |
| 390 × 844 | Final | 4224 | 27.5 | 91.6 | 83.6 | 3904 | 1690 | 1221 |
| 1440 × 900 | Before shared work | 4436 | 35.1 | 108.4 | 88.5 | 4639 | 1916 | 1891 |
| 1440 × 900 | Final | 4296 | 26.4 | 74.9 | 73.5 | 3509 | 1543 | 1071 |

In those 24 visits all 288 pointer presses landed inside the stage. The script also issued 24 key presses. All eight board readings agreed on every visit. No blank stage was recorded.

**Pass** · `presentation-geometry-check` after restoring the rule. All 414 sizes and 14 further checks passed. The script is unchanged from main.

**Pass** · `fx-check`, `shared-fx-check` (143 themes and 16 hooks), `feel-combo-check`, `feel-haptics-check`, `feel-pitch-check`, `haptics-check`, `overcharge-check`, `game-code-split-check`, `design-lint-check`, `no-side-effect-imports-check`, `share-check`, `celebrations-check --no-browser` (10,920), the harness build and the three-file TypeScript check.

**Fail** · The first `screen-bottom-check` in this round reported 12,500 uncovered pixels in the bottom strip at the end of a 137 px scroll on ten-player standings. The other 20 screens passed. I left the screens between rounds unchanged. The [handoff checks](checks.md) record the separate comparisons and the browser part of the celebrations check.

## Practice startup at handoff

I repeated the complete `practice-flow-check` on Vite. I also ran its `--only=start,calm` sections on two local production builds. I used the same script and package versions, paused the separate Gridlock rebuild during measurement, and left the limits unchanged. These tests include opening the actual Practice page. The [39-game sweep](performance.md) uses a local deal to isolate the code from the service.

| Environment | Original `edfffe264` | Handoff `10fbfe17e` | Longest gap from GO at 375 × 667, 1× | At 390 × 844, 1× |
|---|---|---|---:|---:|
| Full development check | Fail · 178 passed, 5 failed | Fail · 179 passed, 4 failed | 700→1,250 ms | 650→667 ms |
| Production, start and calm | Fail · 104 passed, 3 failed | Fail · 98 passed, 9 failed | 300→333 ms | 500→750 ms |

The GO limits above belong to **Roofbound**, the check’s 3D start. The limit at normal speed is 500 ms. At 4× CPU slowdown the original development build missed GO twice, with 14,116 ms at 390 wide where the trace found no loader, digit or arena. The final development run detected GO at both sizes. The reverse happened at 375 wide in production. The final build missed GO and had 16,816 ms with no recognized content. The original production build missed GO at 390 wide, with the 1 lasting 16,749 ms. These are observations from the test’s screen markers. They do not identify what every pixel showed.

The check also limits each digit to 1,800 ms at ordinary speed.

- **Labyrinth** is in this set of 39. Its installed-app simulation held 3 for 1,866 ms in the final development check at 375 wide. Its two production installed-app cases passed.
- **Don’t Break the Chain** held 3 for 2,016 ms at 375 wide with reduced motion in the final development check. In production five digits exceeded the limit in reduced motion or battery saver mode, ranging from 2,016 to 2,299 ms.
- **Roofbound** held 1 for 2,667 ms at 390 wide on the final production build. The original production run held 3 for 1,950 ms at 375 wide and 1 for 3,684 ms at 390 wide.

All other sections of the complete development run passed on the final code. The earlier 107-assertion passes above remain valid for those visits. The final result is **fail**. Roofbound and Don’t Break the Chain are outside the three assigned categories. The repairs to [Blueprint](blueprint.md) affect its own lighting. No 3D start gate, gameplay clock or countdown limit changed.

## Opaque canvas comparison

One remaining cost on the larger desktop is drawing the canvas into the page. A completely painted board might be able to skip blending with whatever is behind it. I tested asking for an opaque canvas in an isolated build. This was for the 2D world in One Match, Tight Fit and Landing Lights. I left the HUD, game clock, input and replay alone.

- **Pass** · At five canvas sizes including fractional scaling and high pixel density, the two versions drew the same 190 One Match, 240 Tight Fit and 180 Landing Lights pictures. The median paired savings on a draw plus pixel readback were 0.2, 0.2 and 0.3 ms respectively.
- **Pass for One Match controls** · The same nine bombs cleared and the next board appeared in each of 36 visits. All 360 pointer events landed on the stage.

I alternated the current build with the opaque version. Six pairs per size, medians in ms.

| Viewport | Play | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3800→3405 | 19.1→18.4 | 33.3→16.8 | 41.4→38.8 | 4235→3723 | 1685→1432 | 236→201 |
| 1440 × 900 | 3533→3578 | 19.3→19.2 | 33.3→33.3 | 13.2→12.6 | 4184→4164 | 1417→1361 | 244→243 |
| 1920 × 1080 | 3575→3491 | 19.9→18.5 | 33.4→33.3 | 9.4→13.9 | 4289→4216 | 1238→1152 | 217→203 |

I ran the standard desktop play check four times in each build, reversing the order halfway through. These readings in ms include all three games each time. The test covers both desktop sizes and uses the unrounded value for its limit.

| Run | Canvas | Tight Fit | Landing Lights | One Match |
|---|---|---:|---:|---:|
| 1 | Original | 22.1 fail | 18.6 fail | 19.5 fail |
| 2 | Opaque | 19.0 fail | 17.9 pass | 17.8 pass |
| 3 | Opaque | 18.2 pass | 17.7 pass | 18.4 fail |
| 4 | Original | 19.1 fail | 18.1 pass | 20.1 fail |
| 5 | Opaque | 18.0 pass | 17.5 pass | 18.8 fail |
| 6 | Original | 17.8 pass | 17.6 pass | 19.5 fail |
| 7 | Original | 17.5 pass | 17.7 pass | 19.5 fail |
| 8 | Opaque | 18.0 pass | 17.0 pass | 19.1 fail |

The original passed five of twelve individual checks. The trial passed eight of twelve. The trial ran with somewhat more free processor time. One Match still missed in three of four runs, and its median release-to-ignition delay rose at all three sizes. The first live table above is for One Match only.

### A wider image comparison

I repeated the picture comparison without the frequent-read flag, using the game's rounding of the backing-store dimensions. Each cell shows differing frames out of all frames. The older examples use `tightFitRev 1`, `landingRev 2` and `oneMatchRev 1`. The other cases include 0.75, 1.25, 1.5 and 2 times the canvas resolution.

| Comparison | Tight Fit | Landing Lights | One Match |
|---|---:|---:|---:|
| Higher contrast | Pass · 0/192 | Fail · 20/144 | Pass · 0/152 |
| Older stored run | Pass · 0/192 | Pass · 0/144 | Pass · 0/152 |
| Missing artwork and no OffscreenCanvas | Pass · 0/192 | Fail · 20/144 | Fail · 14/152 |

All of the differences occurred at fractional pixel densities. The worst changed channel differed by 127 in Landing Lights and 119 in One Match. I kept transparency in both games. No stored example changed.

### Tight Fit in motion

Tight Fit passed the image comparisons. I tried the two canvases in live play over four pairs per size, confirming the selected canvas mode in Chromium. Medians in ms.

| Viewport | Play | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3552→3642 | 18.6→18.6 | 25.0→33.2 | 43.5→40.3 | 4548→4170 | 1689→1530 | 207→243 |
| 1440 × 900 | 3814→3722 | 18.1→20.5 | 33.3→41.7 | 12.3→13.5 | 4487→4778 | 1411→1581 | 213→242 |
| 1920 × 1080 | 4100→3962 | 22.5→26.0 | 50.0→50.0 | 23.1→14.3 | 5152→5400 | 1582→1746 | 226→248 |

**Pass for controls** · All 24 turns, charges, impacts and releases were recorded. The two desktop frame medians rose from 18.1 and 22.5 to 20.5 and 26.0 ms. Both desktop traces also spent more time on tasks. I discarded the opaque trial for Tight Fit too. The shared canvas component is unchanged.
