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
