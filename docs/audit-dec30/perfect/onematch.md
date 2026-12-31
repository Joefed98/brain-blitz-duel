# One Match · performance and display

## Scope after the change of direction

Use [PR #1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050) for the puzzle, controls, deal, scoring and lesson. The earlier gameplay proposal on this branch was withdrawn. [Historic investigation and local checks](https://github.com/Joefed98/brain-blitz-duel/blob/c63bc9e141ee4304bbcada3efa58c5989945a7f6/docs/audit-dec30/perfect/onematch.md) refer to that discarded implementation.

**Performance finding before further work.** The withdrawn implementation averaged 23.8 ms in the desktop development check and 20.0 ms on a local production build. The limit is 18.3 ms. Both failed. Compare the original release, the incoming renderer and the final renderer with the same Chromium. Isolate drawing and compositing, check motion and input, then run the unmodified game checks. Keep the release input logs intact.

## Withdrawn example

The merged replay check failed twice on a single example. Replay and `gradeAnswer` both returned 0 against its stored 200. Two different sets of boards had used the same revision during development. The example added here by `d0df668cd` used the withdrawn boards and was never dealt to players. The owner's instruction is to remove that one entry only.

Locate it by comparing the exact bytes before and after that commit. It is run 445 of 454, labelled “Every board cleared, oneMatchRev 2 (30 Dec 2026)”. The other revision 2 example from #1050 stays. Verify that the other 453 runs and both puzzles are byte-for-byte unchanged in their original order, then grade the retained One Match runs and run the repository replay check again.

### Stored example verification

- **Pass** · Deleted exactly 2,480 bytes, including the comma, from `scripts/fixtures/replay-runs.json`. Inserting that single slice back at its old offset reconstructs the entire file from `edfffe264` byte for byte. All 442 runs from the original base survive, along with the 11 other additions and both stored puzzles.
- **Pass** · Direct `gradeAnswer` replay of the seven entries for One Match, Tight Fit and Landing Lights. Both retained One Match entries scored their stored 200, including #1050's example.
- **Fail, then pass** · `replay-check` originally failed both grades for the withdrawn example. With only that example removed, all 20,057 assertions passed over 765 runs, including 453 from this file. No assertion or threshold changed.
- **Pass** · `reveal-score-check` matched the stored score across 2,202 rows.

## Approved stamp lines

`scripts/arcade-standard-check.ts`

```diff
-  { type: "onematch", field: "oneMatchRev", rev: 1, batch: "Logic" },
+  { type: "onematch", field: "oneMatchRev", rev: 2, batch: "Logic" },
```

`scripts/arcade-standard/onematch.ts`

```diff
-  rev: 1,
+  rev: 2,
-      ok((p.level ?? "normal") === level && p.oneMatchRev === 1 && p.boards.length === OM_BOARDS, `onematch: ${level} deals oneMatchRev 1 at its level, five boards`);
+      ok((p.level ?? "normal") === level && p.oneMatchRev === 2 && p.boards.length === OM_BOARDS, `onematch: ${level} deals oneMatchRev 2 at its level, five boards`);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "onematch": "oneMatchRev=1 puzzleScoreRev=3 speedPar=1",
+  "onematch": "oneMatchRev=2 puzzleScoreRev=3 speedPar=1",
```

`src/lib/duel/introDemo.functions.ts` had no specific acceptance guard. Added the following import and line. A staged demonstration already follows the generated practice stamp.

```diff
+import { ONE_MATCH_REV } from "@/lib/arcade/onematch";
+  if (type === "onematch" && demo && (demo.puzzle.type !== "onematch" || demo.puzzle.oneMatchRev !== ONE_MATCH_REV)) return null;
```

## Tenth individual pass · One Match from #1050

The main branch before either draft missed the 18.3 ms desktop limit at 24.9 ms in development and 19.5 ms in production. The release game from #1050 missed at 34.0 ms and 18.4 ms respectively. Its narrow check passed at 23.1 ms. These are local Chromium runs. The standard desktop check covers both 1440 × 900 and 1920 × 1080.

The [first sweep](performance.md) also showed a slow start on desktop. Here are its single samples and the first shared pass, in ms, before the desktop panel work.

| Window | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 3498→3363 | 127→165 | 16.8→18.5 | 37→40 |
| 1440 × 900 | 4595→3436 | 636→175 | 43.7→27.3 | 10→13 |

The game draws every bomb and its shadow again while the player looks for the starting point. I will measure keeping the still tray as one picture while the flame stays live, including how much it costs to refresh that picture when a piece turns. I will also check when the images arrive, the first board's rise, the turn nudge, aiming and holding, the automatic blasts, and where each input lands on the next board. Preserve the release controls, all six ticks needed to catch, every move and the server replay.

### Finding a safe way to reuse the tray

I compared two canvases in the same Chromium page. One used the renderer from `bd610e507` and the other a candidate. I rejected any changed colour or alpha channel.

- **Failed trial** · The first candidate kept settled pictures in the same four-entry store as the background. It passed the short test but changed 25 of 190 replay pictures. Each of the five sizes differed at the same three winning-run samples and two samples with no moves. Adding different trays can evict the deck. If it has to be drawn again during an explosion, its resting position changes.
- **Passed trial** · Keeping just the latest settled picture for each canvas separate from the deck matched 190 of 190. I compared another 605 samples per version with both opaque and transparent backing surfaces. Both matched at 375 × 599, 390 × 776, 526 × 863, 630 × 1037 and 375 × 599 at twice the pixel density.
- **Passed trial** · With the Expert deal for bank seed 41, I held back all 18 images, then just the bomb body. I checked the board as the art arrived, the loose bomb's nudge, five turns, five resizes, swaps between different boards of the same size, a quick brush, a six-tick catch, ignition and the first jets. With and without OffscreenCanvas this covered 76 drawings and 25,040,266 identical pixels. A settled frame needed six image draws on the visible canvas instead of 22.
- **Probe correction** · My first count for the nudge was at tick 204, outside the nudge, so it failed to see any extra drawing. I corrected the sequence and checked explicitly for tick 156 as well as the draw count. This was a local experiment. No project check changed.

### Input and layout before changing the renderer

The [desktop pass](practice-start.md#checking-the-whole-desktop-change) had one miss on each build before this change. I then tested a stationary hold at every level using mouse and simulated touch on the updated shared display. Eight out of eight trials kept the match on a release after two or three ticks and cleared the first tray after a deliberate hold. Before the clear I turned each loose bomb through a full turn and then to the winning angle. A second set of four mouse and touch trials on Hard and Expert cleared by dragging.

I checked each level at 390 × 844 then 375 × 667 on the same run, and 1440 × 900 then 1280 × 800 on another. There were no cut text elements in these 16 samples. The canvases used 390 × 776, 375 × 599, 526 × 863 and 468 × 768 px. At the smaller narrow size, the renderer's 14 and 15 px labels scale to 13.1 and 14.0 CSS px.

### Implementation

I kept one settled tray per canvas. Changes to the board, turns, canvas size or transform replace it. The tray uses the canvas backing resolution and keeps transparency. It can only be reused once all the images are ready. If any is late or unavailable, the ordinary painter still works. The match and its flame, clock, rise, aim ring, turn, loose bomb's nudge and explosions still update as they did. The simulation, controls and scoring are untouched.

The 18 artwork requests now start during this game's intro. Neither Play nor the countdown waits for them. In the two live samples just before this change the last picture arrived only 70 and 85 ms before play. While the player was studying the first board the mean frame was 16.9 ms at 390 wide and 31.0 ms at 1440. The desktop sample also had a 467 ms gap after the second board began. I retained both runs and used repeated comparisons below.

### Drawing work and visual checks

On a 630 × 1037 canvas, I sampled 180 frames of the Normal deal. The median time to draw and read one pixel fell from 5.8 ms in both surrounding runs to 3.4 ms. The opaque alternative measured 3.5 ms. Without readback, the mean interval was 16.95 ms on each earlier run and 16.67 ms with either version. These test the painter in isolation. Earlier experiments on this runner had individual gaps as high as 683 ms, including in the unchanged renderer.

- **Pass** · Against `aed46074b` I compared every tick of the stored 1,975-tick winning run at 390 × 776 and 526 × 863. The two renderers matched exactly at every tick on both canvases, including the last board and the finish.
- **Pass** · Another 785 comparisons matched exactly across the five sizes above, including increased contrast, a replay with no input and the double-density backing store. The 76 delayed-art and control samples also matched again with the final implementation. No tile, poster or lesson change.
- **Pass** · `onematch-check` (795), `onematch-polish-check` (21,061), `onematch-200-check` (10,070). The server gave 200 to 250 perfect room deals per level and another 150 per level on revision 2. The separate Expert run covered 500 boards in four forms and reached 200 on all 400 rounds.
- **Pass** · `arcade-self-replay-check` (40 runs for each of eight entries covering both revisions and all levels), `arcade-standard-check onematch` (860 checks, 40 perfect runs), targeted TypeScript for both changed files, `design-lint-check`, `game-controls-check` (119 games) and `desktop-buttons-check` (282).

### Input and layout on the finished renderer

I used a controlled Chromium clock for the gestures. Each row covers four levels at 375 × 667 with touch emulation and 1280 × 800 with a mouse. The same visits opened first at 390 × 844 or 1440 × 900, so I could also check resizing. Counts include deliberate brushes, movement events and clicks on a bomb that cannot turn.

| Test | First boards cleared | Bombs cleared | Turns in order | Events on the stage |
|---|---:|---:|---:|---:|
| Before, stationary hold | 8/8 | 78/78 | 20/20 | 96/96 |
| After, stationary hold | 8/8 | 78/78 | 20/20 | 96/96 |
| After, drag | 8/8 | 78/78 | 20/20 | 144/144 |

The same winning bomb lit every time. On all 16 updated visits a two- or three-tick brush still left the match available. Once the player waited long enough on a bomb, the game lit it on release. The dimensions, visible word counts and winning rotation on every level matched the earlier build. The separate Normal geometry check also matched the original sweep at all four sizes. The harness browser requested a missing favicon. There were no other errors in these gesture runs.

## Same quick test

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and with the new renderer. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 3498 → 3363 → 3455 | 127 → 165 → 186 | 16.8 → 18.5 → 17.9 | 37 → 40 → 41 |
| 1440 × 900 | 4595 → 3436 → 3462 | 636 → 175 → 258 | 43.7 → 27.3 → 16.8 | 10 → 13 → 11 |

## Alternating builds

I compared the first shared build with this one in 2 pairs at each size, reversing the order between passes. Medians in ms, first shared build → current branch. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3522→3259 | 213→191 | 19.3→18.9 | 49→41 | 6340→5440 | 7295→6190 |
| 1440 × 900 | 4235→4866 | 701→922 | 21.6→20.8 | 11→19 | 9745→12070 | 8375→8000 |

The next sample includes actual moves, two runs of each build at each size. Each covers 6.1 seconds of play. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 21.8→18.6 | 25.0→25.0 | 38.8→38.4 | 4629→3833 | 1878→1452 | 213→189 |
| 1440 × 900 | 20.3→19.9 | 41.6→33.4 | 11.6→8.1 | 4845→4004 | 1685→1223 | 304→206 |

### Additional comparisons with the original sweep

I ran 4 alternating pairs per size against the first 39-game build. Each cell is the median in milliseconds. CPU counts Chromium process time across cores, so it can exceed wall time.

| Viewport | Play | Start max | Frame | Input | CPU to first move | CPU in play |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3818→3267 | 233→145 | 17.2→18.5 | 41→43 | 6045→5215 | 2445→2680 |
| 1440 × 900 | 3715→3334 | 280→270 | 18.4→19.2 | 9→12 | 7110→5740 | 2745→2955 |

These four pairs against the original build use actual moves during 6.1 seconds of play. Stage is Play to the mounted board. The quick test above waits for the simulation as well. Medians in ms.

| Viewport | Stage | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3828→3526 | 18.6→18.3 | 16.8→16.8 | 42.0→41.1 | 3831→3523 | 1364→1381 | 201→191 |
| 1440 × 900 | 3876→3499 | 21.6→17.5 | 33.4→25.0 | 13.9→9.8 | 5031→3843 | 1741→1187 | 294→204 |

### What happened on the board

I tapped a fixed bomb, carried the match onto the right bomb, held it for at least six ticks and let go. These are the four pairs per size with moves above. I measured the delay from the browser event time until the game first showed the corresponding state. A positive art lead is the time between the last of the 18 picture responses and the start of play. The responses do not measure decoding.

| Viewport | First release to action | Drag to pickup | Release to ignition | Art lead |
|---|---:|---:|---:|---:|
| 390 × 844 | 46.4→41.4 | 42.8→42.4 | 38.7→45.4 | 79→3288 |
| 1440 × 900 | 16.2→8.8 | 5.4→7.6 | 8.3→7.7 | 102→3249 |

**Pass** · Each build received all 80 pointer events in the stage. Every run lit the right bomb, cleared all nine and opened board two. I found no blank visit. The first tick followed the stage closely. Median Play to first tick was 3829→3528 ms at 390 and 3880→3503 ms on desktop.

| Median frame by phase, ms | Looking | Aiming | Blasts | Next board |
|---|---:|---:|---:|---:|
| 390 × 844 | 19.3→18.8 | 16.7→16.9 | 20.0→18.3 | 18.7→18.7 |
| 1440 × 900 | 22.0→18.0 | 17.6→16.7 | 24.3→17.9 | 18.4→16.9 |

The 6.1 s visits with moves took less main-thread time on both screens. The short two-second comparisons above were mixed. Play started earlier against the original build at both sizes, but the median live frame in those shorter visits rose 1.3 ms at 390 and 0.8 ms on desktop. Ignition took 6.7 ms longer at 390. In the longer visits, the worst individual frame at 390 was 683 ms before and 550 ms after. Desktop had a 517 ms gap during aiming in one later visit, up from a worst gap of 267 ms. These Chromium measurements do not establish a smooth frame rate on a phone.

### Standard frame check

The two production builds alternated in the order before, after, after, before. The same unmodified `arcade-play-check --desktop` sampled both desktop sizes in each run. The check judges the unrounded mean against 18.3 ms.

| Production build | Run 1 | Run 2 |
|---|---:|---:|
| `aed46074b` | 18.9 fail | 18.9 fail |
| One Match renderer | 18.1 pass | 17.9 pass |

**Development** · `arcade-play-check onematch --desktop` failed at 24.3 ms on the first pass. The next two runs passed at 18.1 and 18.3 ms. All three used the same code, 1440 × 900 and 1920 × 1080, in the same test. `arcade-play-check onematch` passed at 390 × 700 with 20.8 ms over 981 ticks, down from 23.1 ms on the incoming build. These are local results. There is little headroom on the desktop limit.

### Start, stage and finish checks

- **Pass** · `desktop-layout-check --part=116/119` at 1440 × 900. The check found the tall board centred with no overflow.
- **Pass** · `countdown-frames-check --only=onematch` (18 checks, 326 frames, both counts had the faint board) and `countdown-preview-check --only=onematch` (15).
- **Pass** · `arcade-device-bottom-check onematch` (six configurations) and `bottom-clearance-check onematch` reported a 16 px gap at the bottom.
- **Pass** · `staged-demos-check onematch` (444), `tile-scenes-check` (1,860), `game-page-poster-check` (11) and `reveal-palette-check` (1,168).

**Pass** · I checked both sheets from `staged-demos-watch onematch`. All five clips of the existing 16-second revision 2 demo played at 375 × 667 and 390 × 844. The gesture, ignition, mid-air gap and incomplete chain were visible. The watcher had failed on the withdrawn implementation when its simulated clock passed the requested pause point.

## Follow-up at handoff

The first production recheck passed at 17.4 ms. A repeat failed at 30.4 ms. With the development server stopped, I alternated two earlier builds and two current builds on the same host. The earlier version at `edfffe264` missed at 20.8 and 19.0 ms. Both current passes at `03e50bd68` missed at 19.8 ms. In one separate trace at 1920 × 1080, Chromium spent 112 ms of CPU time on a single frame commit. The cost of painting a canvas can arrive after the JavaScript that issued the draw calls has returned.

I timed the renderer on its own at 630 × 1037. Reading a pixel after drawing forces Chromium to finish painting. In 404 frames after the rise, the broad light cast by the resting flame took a mean 2.23 ms of a 4.02 ms sample split into individual operations. The silhouette flickers. The stick shortens. The two pools of light stay the same until the match moves.

I will test painting those pools once at the exact screen transform and adding the light after drawing the current length of wood. They must stay separate from the moving parts and from the deck used during blasts. Keep direct drawing during drags, before the art is ready, on a changed transform that cannot be reused and on larger surfaces. Check every channel, including alpha, through the catch, chain reactions, nudges and resizes. No changes to input, timing or scoring.

### Decision · keep just the tray

I tried a separate cache for the two stationary pools of light, then removed it. The last change to the One Match painter on this branch is still `e94f3dd17`. The measurements below compare the existing tray with the discarded experiment.

- **Pass** · The experiment matched the current painter on all 1,975 ticks of the saved revision 2 win and seven samples with no input, at both 390 × 776 and 526 × 863. Additional comparisons included a missing image, resize, turn, brush, catch and ignition.
- **Pass** · All 19 project checks and tools in the follow-up group passed, including both intro watchers. All five revision 2 clips were legible at 375 × 667 and 390 × 844. I checked all four levels with mouse and simulated touch. All eight boards cleared. A brush shorter than six ticks left the match in hand.
- **Fail** · In the alternating production `arcade-play-check onematch --desktop`, all four runs missed 18.3 ms. The readings were 23.2 before, 19.3 with the experiment, 20.9 with it and 27.0 before. See the [check log](checks.md#arcade-performance-at-handoff) for the other runs.

The median time to paint the same scene and read a pixel fell from 3.3 to 1.6 ms at 630 × 1037 over 660 frames. The 95th percentile went from 8.3 to 8.7 ms. The result changed when I carried the match, lit the bomb and played through the chain.

For actual moves I also compared 4 pairs at each size with the tray alone in `03e50bd68`. Medians in milliseconds.

| Viewport | Play | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3856→3808 | 21.0→25.2 | 41.6→50.0 | 44.2→49.4 | 4849→5222 | 1958→2200 | 241→280 |
| 1440 × 900 | 3944→4076 | 20.1→21.8 | 41.6→50.0 | 12.7→13.0 | 4496→4707 | 1524→1763 | 252→255 |

In those 16 visits all 160 pointer events reached the stage and all nine bombs cleared every time. The separate stationary hold also cleared all eight boards with 96 events, including 20 turns. The extra cache gave slower mean frames in all four narrow comparisons. The worst narrow gap grew from 333 to 717 ms. Desktop frame time increased too. I dropped the extra cache. No gameplay, fixture or limit changed.

## Checking the final shared changes

The desktop checks were inconsistent after the shared effects change. I ran the production check four times in alternating order. The first and last runs used the original build at `edfffe264` and measured 19.6 and 18.0 ms. The middle two used `10fbfe17e` with the settled tray and the shared work. They measured 21.1 and 20.4 ms. Only the 18.0 ms run passed. The pair averages rose from 18.8 to 20.75 ms. I investigated how much drawing could be skipped while studying a board.

### Rejected experiment

In a separate build I kept the settled pixels on a dedicated canvas while the board was still. I limited drawing to the strip containing the moving match and flame. Changes to the board, aiming, hints, smoke, layout and finish still needed a full draw. I checked the entire image each time.

- **Pass** · The 1,526 replay samples all matched, as did the 84 cases with changing images, context and controls.
- **Fail** · The unchanged desktop check measured 22.7 and 21.6 ms for the current build, 23.1 and 18.4 ms for the trial. All four missed 18.3 ms.
- **Pass for controls** · 24 live visits, 120 pointer events per version. The same winning bomb cleared the nine bombs and the second board arrived each time.
- **Slower during play** · At 390 × 844, 1440 × 900 and 1920 × 1080 respectively, median frame intervals rose from 18.0, 17.9 and 21.1 ms to 18.4, 20.3 and 22.4 ms. The input intervals also rose from 39.5, 8.7 and 12.8 ms to 44.1, 14.8 and 15.2 ms. Each comparison used four pairs.

With no input, six pairs at each desktop size showed why the idea looked promising. The median frame interval fell from 18.88 to 18.05 ms and from 20.19 to 19.20 ms. The moving strip covered about 7.6% of the canvas. The slower measurements during player actions outweighed that small saving at rest. I kept the settled tray and left this experiment out.

### Alternating the original and finished builds

I ran the unchanged desktop check in both orders on the same two production servers. Each run covers both desktop sizes. These eight new checks exclude both experiments.

| Order | First | Second | Third | Fourth |
|---|---|---|---|---|
| 1 | Before 20.6 ms fail | Final 20.2 ms fail | Final 21.5 ms fail | Before 24.7 ms fail |
| 2 | Final 19.8 ms fail | Before 18.0 ms pass | Before 22.0 ms fail | Final 18.9 ms fail |

Across the eight new checks the median fell from 21.3 to 20.0 ms. One of four earlier-build runs passed and all four final ones failed. Including the first four production checks in this section, the median changed from 20.1 to 20.3 ms and the mean from 20.48 to 20.32 ms. These tests do not establish a consistent improvement. **The desktop check still fails.**

In 36 live visits every press and drag stayed on the board. Both versions registered the same ignition and cleared all nine bombs on every visit, across 180 pointer events per version. The next board always arrived. Task, script, style and layout are totals over the 6.1 s measurement window.

For actual moves I also compared 6 pairs at each size with the original build. Medians in milliseconds.

| Viewport | Play | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3824→4148 | 19.7→21.5 | 25.1→33.4 | 47.2→46.0 | 4576→4755 | 1681→1784 | 218→250 |
| 1440 × 900 | 4676→3766 | 23.3→22.6 | 50.0→41.7 | 12.1→13.1 | 5300→4849 | 1826→1752 | 295→300 |
| 1920 × 1080 | 5401→4276 | 26.1→21.7 | 58.4→33.4 | 14.4→9.9 | 5407→4934 | 1916→1520 | 289→243 |

The two desktop frame medians improved. The narrow sample ran more slowly, including four of the six paired mean frame intervals. Its original readings ranged from 19.4 to 36.8 ms. The new ones ranged from 18.2 to 48.6 ms. Earlier live narrow comparisons had improved from 18.6 to 18.3 ms against the original and from 21.8 to 18.6 ms against the build just before the tray change. A blanket claim that the page always runs faster would be wrong.

### Isolating the cost of a draw

I repeated the same 1,975-tick winning replay in both renderers in a single Chromium page. I used the renderer and sheet code from `edfffe264` and the code at handoff. I alternated which canvas went first at every tick. Each measurement includes drawing the game and reading all the pixels back on a canvas configured for frequent reads. The table covers all winning ticks in ms. The paired change subtracts the original time at the very same tick. These are the costs of the draw and readback, separate from the frame intervals in actual play.

| Canvas | Median | Mean | P95 | Median paired change | Faster ticks |
|---|---:|---:|---:|---:|---:|
| 390 × 776 | 6.30→5.10 | 14.70→12.65 | 25.80→26.90 | -1.00 | 1,397/1,975 |
| 526 × 863 | 9.70→8.20 | 13.78→12.12 | 26.60→24.90 | -1.60 | 1,382/1,975 |
| 630 × 1037 | 11.60→10.10 | 16.77→15.39 | 36.60→34.70 | -1.80 | 1,377/1,975 |

**Pass for the image comparison** · All 5,925 winning pictures and 21 further no-input pictures were identical, including alpha. The narrow canvas has a slightly higher 95th percentile. Both median and mean drawing costs decreased at all three sizes. This is why I kept the settled tray despite uneven results in whole-page measurements. The game, controls, scoring, clock and desktop check are unchanged.

### Eight final pairs

For the full page against the build at `edfffe264`, each cell gives the median of eight visits per version in ms. The [full table](performance.md#eight-final-pairs) covers the other games. These quick visits use three scheduled presses. One visit per size in the final app recorded the third press after two seconds, so it lacks a following frame in the measurement window. All 96 presses reached the stage.

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 4,179→3,708 | 430→458 | 22.4→22.9 | 45.4→47.7 |
| 1440 × 900 | 3,851→3,758 | 280→311 | 21.5→21.0 | 16.3→11.3 |

Play was earlier at both sizes. The longest startup interval rose at both sizes. On the narrow screen mean frame and input times also rose. The [last canvas experiment](practice-start.md#opaque-canvas-comparison) changed pixels under fallback conditions and was discarded.

## Original release observations

These observations describe the release before either draft changed this game.

I want to be able to say why my choice failed. I can see who survived but the bomb that blocked the important ray is now a black spot. If I turned the loose bomb the wrong way, the answer can even circle a starting point on a board set to my losing orientation. Five small pictures and a ring do not explain how to fix it. In the intro, three blue circles already have orange lines between them. None has the arms I have to read.

### What I could reproduce

- On Normal seed 41 I dragged from the match to the middle of the bottom-left bomb, cell 20 counting from zero. In a 375 × 667 touch viewport, from (188, 532) to (51, 411), the engine lit cell 15. In the 1280 × 800 desktop viewport the same drag from (640, 632) to (465, 477) also lit 15. The 62 px head start is nearly one row. There was no stationary tap action on that bomb. Arrow then Enter changed nothing. A short hold can also be lost if no move event arrived.
- The stage accepts a choice as soon as it appears. The bombs rise into place from up to 26 px away over 26 ticks and start transparent. The live stage gate is 3.174 s from Play on the two narrow viewports. The first Normal board has nine bombs. The DOM has a menu, one canvas gesture surface, two words and a numeral. The match label and five pips are drawn into the canvas.
- Once I light a bomb all input is ignored until the automatic chain and a further 45 ticks play out. Four clear boards on Normal 41 make me wait **8 s in total**, the longest stretch **2.25 s**. Twelve Expert runs include a four-second stretch. I cannot spend any of it deciding on the next board.
- The scoring bar gives full Match left for the first **8.5 of 17 seconds** on every board. A player taking twice as long to reason can tie on every seed.

### Measured baseline

I used 12 room seeds per level starting at 41 and adding 7,919 each time. The replay logs put the final release, including any turns, at exactly the indicated time on each board. The near miss is the next best distinct attempt on board four, with four perfect boards. The one-second hunch uses the first bomb in row order with the most arms among those with no incoming arm, falling back to most arms. Every score uses the server grader.

| Level | Clears at 4 s | Clears at 8 s | At 14 s | One near miss at 4 s | Hunch | Longest in-play wait across 12 deals | Mean wait between boards, summed |
|---|---:|---:|---:|---:|---:|---:|---:|
| Easy | 200 | 200 | 170 | 179 | 78.33 | 2.75 s | 8.02 s |
| Normal | 200 | 200 | 170 | 179 | 52.50 | 3.00 s | 9.04 s |
| Hard | 200 | 200 | 170 | 181.50 | 40.08 | 3.25 s | 10.06 s |
| Expert | 200 | 200 | 170 | 181.42 | 30.50 | 4.00 s | 12.08 s |

I checked all starting points and distinct rotations on 240 boards. All had one solution. The best of both hunches, including simply taking the most arms, was 122 on Easy and 72 on Normal. The generator already rewards reading event order. Keep its openings, gaps, rotation requirement, bank of slow fuses, five boards and the same 17 s throughout. Keep the game in Practice.

I also examined all 7,668 distinct losing matches and rotations on these boards. In 3,968 a blast hit a bomb still standing, leaving a survivor further along that same line. This happened on 65 of 93 closest misses on Normal. In the remaining runs a source had no arm facing a survivor. In 289 of those cases the source was the turnable bomb. “Blocked” would be a wrong explanation on about half of all attempts. The feedback has to follow what happened on that particular board.
