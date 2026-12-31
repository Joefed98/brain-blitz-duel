# Tight Fit · performance and display

**Result**  The #1050 keyboard bindings now work when Keyboard is selected. The [renderer checks](#desktop-frame-limit) included desktop passes at 17.3 ms in development and 17.6 ms in production, as well as misses. With the [desktop timer and panels](practice-start.md#checking-the-whole-desktop-change), the next two production checks passed at 17.7 ms and 17.9 ms. See the [quick measurements](#same-quick-test) for Play, frames and input.

## Scope after the change of direction

Use [PR #1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050) for the puzzle, controls, deal, scoring and lesson. The earlier gameplay proposal on this branch was withdrawn. [Historic investigation and local checks](https://github.com/Joefed98/brain-blitz-duel/blob/c63bc9e141ee4304bbcada3efa58c5989945a7f6/docs/audit-dec30/perfect/tightfit.md) refer to that discarded implementation.

**Performance finding before further work.** The withdrawn implementation averaged 50.5 ms in the desktop development check and 35.4 ms on a local production build. The limit is 18.3 ms. Both failed. Compare the original release, the incoming renderer and the final renderer with the same Chromium. Isolate drawing and compositing, check motion and input, then run the unmodified game checks. Keep every input log.

## Fifth in the fixed ten

### Diagnosis before the keyboard repair

The [first sweep](performance.md) put Play at 3,959 ms with touch emulation and 6,328 ms with a mouse. The longest start gaps were 361 and 1,588 ms. Live frames took 29.0 and 62.9 ms. Input took 120 and 21 ms. After the shared changes, Play took 4,858 and 4,314 ms, with frame intervals of 29.7 and 28.0 ms. The narrow start got worse in that sample.

In the Normal desktop round, I pressed ArrowLeft on the first wall. The probe reported zero turns at tick 11. The same thing happened after a longer wait, at tick 76. The controls panel said “keys off”. The instructions offer arrows, Q, E and Space. The stage already maps all seven keys, including the release of Space. Tight Fit is missing from the list that offers the keyboard scheme, so the shell never forwards a key.

I will add the existing bindings to the list. I will check that a mouse preference still works and that holding a key does not add turns. This does not change the actions, rev 2 timing or grading.

### Desktop diagnosis

Before the two drafts, the original game missed the same 18.3 ms limit at 26.7 ms on the development server and 20.4 ms on a local production build. These are the stock desktop check's means over 1440 × 900 and 1920 × 1080, Chromium at 1×. The 50.5 ms figure above was a regression on this branch.

At 1920 × 1080 the moving surface is 630 × 1037. A trace of that release attributed about 3.1 s in a 4.6 s window to the browser updating layers. The first place to look is the amount of cave and wall artwork the browser composites every frame. I will check the new branch's renderer independently, keep the same backing pixels, compare frames during turns as well as straight approaches and check input latency separately. No changes to the simulation or to the time a wall gives the player.

### What made frames late

The release version in #1050, before the display work below, took 33.7 ms in development and 19.6 ms in the local production build. Both missed the desktop limit. Its narrow development run passed at 30.7 ms.

- I tested reusing light and skipping off-canvas work with every rock still present. At 240 sampled frames the largest difference in a colour channel was two steps. Desktop failed at 19.8 ms in production and 53.5 and 30.7 ms in development.
- I discarded a worker experiment. Only four of 142 rock frames were ready in time in a 1920 × 1080 sample. The desktop run missed at 26.4 ms.
- Spacing out the arches saved work, but Chrome's long-frame records still showed the canvas creating an 800 × 1050 bitmap for 70 ms at tick 67, then a 400 × 525 bitmap for 26 ms at tick 91. A 375 × 667 run also spent 45 ms building the first 828 × 846 wall sheet. The desktop runs missed at 22.3 and 24.1 ms in development, and 21.0, 23.0, 20.1 and 21.4 ms in production. Restricting this test to four cores gave 33.6 and 20.8 ms. The narrow run passed at 19.3 ms.
- Drawing the original rock directly and clipping each opening from a single lit wall removed those arch conversions. At 375 × 667, 95% of frame gaps in a separate trace were 16.8 ms or less. Still, the desktop check failed at 27.8 ms in development and 24.4 and 21.0 ms in production. Narrow passed at 19.9 ms.

A further experiment fixed a single arch in the background. It missed at 27.2 ms in development and 19.4 ms in the local production build. The narrow run passed at 18.8 ms. I will retest drawing costs and the whole page after the shared changes, including turns. The game registry imports the puzzle definition on other pages too. Starting a download as soon as that module loads would risk making other games wait for Tight Fit artwork. I will measure the time of those requests before choosing when to start them.

### Keyboard result

Tight Fit now offers the same keyboard and mouse choice as the other games with both sets of bindings. The only controls change is the list entry in `desktopKeys.ts`. ArrowLeft now produced turn 1 at tick 11, on the same Normal deal that previously showed zero turns.

- **Pass** · In desktop Chromium all four levels accepted each arrow and both spins, including capital Q and E. Repeated keydown did not create a second turn. A Control shortcut stayed out of the game. Space charged through a turn, then eased on release. The next mouse click still spun the crystal.
- **Pass** · With Mouse chosen for this game or as the device preference, the same keys made zero turns and Space did not charge. Selecting Keyboard for Tight Fit overrode that preference. Mouse clicks still worked in all three cases.
- **Pass** · The separate Normal browser run exercised both spin taps, all four swipes, a hold and release, and the equivalent desktop inputs. `game-controls-check`, `desktop-buttons-check` and `design-lint-check` passed.

### Separating the different waits

A cold Vite request for the Practice puzzle started 23 seconds after navigation and finished at 219 seconds. A second request overlapped it and took 66 seconds. With the same local server warm, Chromium started and finished the request in the same logged second. Ready appeared at 5 seconds and the stage element at 7. These are whole-second server diagnostics. They include development compilation before Ready and are separate from the table's measurement from pressing Play to the first available move.

### Draw cost and frame intervals

With the shared changes and keyboard entry in place, the desktop check still failed at 21.7 ms. I compared variants on the same Normal deal at the larger desktop canvas size of 630 × 1037. In a 204-frame test with turns, median draw plus pixel readback took 10.4 and 9.1 ms for the original renderer at the two ends of the test. Reusing the wall and crystal while keeping all the moving arches took 9.6 ms. Keeping a single passing arch took 5.9 ms. Fixed rock, with the floor lights and streaks still moving, took 2.8 and 2.7 ms. Reading a pixel forces the painting to finish. The player sees the whole page, so the desktop check is the deciding test.

The moving arch failed at 24.9 ms. The first fixed-rock attempt also failed at 18.6 ms. I kept the canvas resolution, all turns, approach and collision timings and the second-wall preview intact. No software frame cap or delay was added.

### What moved and what stayed in place

I kept the moving jade, the floor lights, the light streaks and the camera kick. Each level now has a fixed rock arch behind the track, lit with that level's original colour. The wall uses one shaded sheet per light and clips each hole at display resolution. The amber glow can be reused through turns. A stationary crystal uses only the columns it occupies. A dark backing makes the progress dots easier to follow on a bright patch of rock.

The intro starts decoding the selected game's sheets. No other game requests the cave on import, and Play can still use the fallback drawing if the pictures are not ready. The keyboard version and this renderer use the same deal, actions and scoring as #1050.

- **Pass** · In a Chromium comparison against `edfffe264`, the wall and crystal drawing parameters matched on 240 sampled frames, including successes, failures, turns and paired walls. The sample covered 375 × 599, 390 × 776, 526 × 863 and 630 × 1037 canvases at 1×, plus 375 × 599 at 2×.
- **Pass** · Compared the cached crystal's alpha against the direct drawing for a large shape from each level, all 24 orientations, both lean angles and seven scales. None of the 1,344 samples lost an opaque pixel. The largest alpha difference was six steps out of 255.
- **Pass** · `desktop-layout-check --part=117/119` tested Tight Fit at 1440 × 900. The canvas stayed at 375 × 599, 390 × 776, 468 × 768 and 526 × 863 in all four layout comparisons. Eight hit tests passed. Desktop text fell from 45 to 43 words with the keys shown. The narrow windows kept two words. I also repeated the keyboard and pointer checks above on the renderer build.

### Desktop frame limit

I used the unmodified `arcade-play-check tightfit --desktop`. The 18.3 ms limit covers both desktop sizes together. Each number here is a separate check.

| Chromium 156, local build | Original release | Release game from #1050 | With these display changes |
|---|---:|---:|---:|
| Development | 26.7 fail | 33.7 fail | 18.6 and 26.8 fail, 17.3 pass |
| Production | 20.4 fail | 19.6 fail | 17.4 and 17.6 pass |
| Production, executable launched directly | 18.6 fail | — | 17.3 pass |
| Development, executable launched directly | — | — | 18.0 pass |

The last two rows use the same installed binary at `/usr/lib/chromium/chromium` in place of the `/usr/bin/chromium` launcher. The narrow `arcade-play-check tightfit` passed at 17.7 ms over 15 seconds.

### Where the time went in the full app

In one instrumented production run, a timer started seven requests to get the results code ready. The gap was 216.8 ms, including a 168 ms timer callback. I compared two pairs of local production runs at each desktop size, alternating main and this branch, with clicks and drags. The clock here starts at the first live simulation sample after Ready. This is a different route from the Play test below.

| Desktop frames during play | Main | Here |
|---|---:|---:|
| Mean at 1440 × 900, two runs | 18.84 ms | 18.07 ms |
| Mean at 1920 × 1080, two runs | 19.80 ms | 18.01 ms |
| All intervals together | 19.30 ms | 18.03 ms |
| 95th percentile | 33.3 ms | 16.8 ms |
| Intervals over 25 ms | 129 / 1,316 | 38 / 1,365 |
| Worst interval | 233 ms | 217 ms |

The request for results code began 1,297 to 1,393 ms into the four runs here. The longest gap around that request in those runs was 33.4 ms. The long gaps did not reliably line up with it. I left the results screens and loaders alone in this repair.

In a second diagnostic I started sampling 600 ms after the stage appeared and sent a click or drag every 322 ms. Four local development runs averaged 18.90 ms per frame. Four production runs averaged 18.42 ms. The sample includes intervals of 300 and 350 ms. The longest development frame involved dispatching pointer events and drawing the stage, well after the downloads. These are instrumented stress samples, separate from the desktop check above. Passing the latest check does not guarantee steady 60 fps.

### Local checks on the release game with the display and keyboard changes

- **Pass** · Full `tightfit-check` (5,174), `tightfit-200-check` (27,269) and `tightfit-polish-check` (1,328). The server graded 400 perfect room deals per level at 200. The separate rev 2 test covered another 150 per level.
- **Pass** · `arcade-self-replay-check` (40 each for eight entries, both revisions at every level) and `arcade-standard-check tightfit` (856).
- **Pass** · `game-controls-check`, `desktop-buttons-check`, `desktop-layout-check --part=117/119`, `landscape-check` (16 sections), `design-lint-check` and targeted TypeScript (four files). No limit, assertion or stored run changed for this repair.
- **Pass** · `arcade-device-bottom-check tightfit` at six browser configurations and `bottom-clearance-check tightfit`. The short layouts kept the 16 px clearance. These are browser checks with simulated screen sizes and insets.
- **Pass** · Exported the tile in both sizes and the poster from the game with `scripts/shots/tile-scenes.ts`, then ran `reveal-palette.ts`. Only Tight Fit's images and their references changed. `tile-scenes-check` (1,860), `game-page-poster-check` (11) and `reveal-palette-check` (1,168) passed. The intro and demo use the same renderer. No recorded moves changed.
- **Pass** · `presentation-geometry-check` (414 sizes and 14 stage checks) and `puzzle-finish-check tightfit` (three answers). The cross-game runs of `arcade-fx-check` and `reveal-score-check` are reported separately for the finished branch.

## Same quick test

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after this repair. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 3959 → 4858 → 5181 | 361 → 920 → 1007 | 29.0 → 29.7 → 24.2 | 120 → 82 → 46 |
| 1440 × 900 | 6328 → 4314 → 4392 | 1588 → 648 → 646 | 62.9 → 28.0 → 18.3 | 21 → 28 → 15 |

## Alternating builds

To separate the game change from the shared work I also ran 2 pairs at each size, reversing the order between passes. Medians in ms, shared → game change. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3577→3302 | 241→117 | 18.7→16.7 | 44→43 | 4285→3755 | 2440→1530 |
| 1440 × 900 | 3371→3322 | 255→161 | 20.7→18.2 | 16→11 | 5190→5305 | 3215→2870 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 19.6→18.8 | 25.0→16.8 | 44.5→46.0 | 4005→2848 | 1311→1098 | 141→145 |
| 1440 × 900 | 18.4→18.5 | 25.0→25.1 | 13.8→10.6 | 4491→3391 | 1150→1259 | 148→216 |

The single quick sample at 390 wide was slower to start, even though frame and input times improved. In both alternating narrow pairs the new version started sooner. The desktop start was slower in one of those two pairs. In the sample with moves, mean desktop frame time rose by 0.1 ms and narrow input time rose by 1.5 ms. The main thread did less work at both sizes.

The browser finished fetching all six Tight Fit images 63–290 ms before the live stage in the four earlier runs. Here it finished 3,130–3,426 ms before that stage. This measures the network response. The browser may finish decoding later.

#### Which taps actually turned the crystal

I sent ten alternating spins in each of the eight runs. All 80 pointer presses reached the game. The first eight releases in every run caused turns. The time from release to the simulation reporting that turn is more specific than the time to the next animation callback above.

| Viewport | First eight releases per run | Median to turn | Slowest to turn |
|---|---:|---:|---:|
| 390 × 844 | 16/16 → 16/16 | 44.9→44.5 ms | 121.7→93.4 ms |
| 1440 × 900 | 16/16 → 16/16 | 12.9→9.9 ms | 17.8→30.6 ms |

The next two attempts straddled the first collision. On this Normal deal the first wall arrives at tick 264. The ninth tap turned the crystal in three of the four new runs and none of the four earlier runs. The tenth never turned it. The 44-tick crash pause on this wall gives way to a new crystal. The server discards turns in that pause. I kept the existing behaviour and excluded those two attempts on each build from the latency comparison.

### Additional comparisons with the original sweep

I ran 4 alternating pairs per size against the build used for the first 39-game table. Each cell is the median in milliseconds. CPU counts Chromium process time across cores, so it can exceed wall time.

| Viewport | Play | Start max | Frame | Input | CPU to first move | CPU in play |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3659→3319 | 210→164 | 17.2→18.9 | 40→45 | 5085→4205 | 2355→2175 |
| 1440 × 900 | 3980→3316 | 314→149 | 23.4→21.0 | 10→14 | 7300→5365 | 3725→3495 |

Both starts improved, and the browser used less processor time in all four windows. Desktop frames improved. The short narrow sample was 1.7 ms slower per frame and the time to the next animation callback increased by 5 and 4 ms. The slowest new narrow run contained three tasks of 114, 315 and 61 ms within the two-second sample. The separate measurements with turns above and the 15-second narrow check did not reproduce a sustained slowdown.

I also counted drawing operations such as fills, strokes, clips and image draws on the live board canvas from Play through the sample. The narrow board went from 16,583 to 9,982 operations, with 73 and 120 live intervals. Desktop went from 20,100 to 7,377, with 100 and 101 intervals. Instrumenting the canvas adds overhead, so I only used that run to count work.

## Desktop follow-up at handoff

The first production recheck passed at 18.2 ms. The repeat missed at 22.9 ms. In an alternating comparison on the same machine, pre-speed Tight Fit (`edfffe264`) missed at 23.4 and 20.2 ms and `03e50bd68` at 20.4 and 20.2 ms. All four ran at the full size. In a separate Chromium trace of the latter build at 1920 × 1080, the median time updating the layers was 8.1 ms of CPU time, before counting the frame's own JavaScript.

I used the Normal deal for seed 41 at 630 × 1037, driving it with the turns and charge input from a different recorded deal. This exercises both approaches and collisions. I read a pixel between parts of the drawing to measure them separately. On a long charge, applying the same wide light repeatedly took around 1.2 ms per frame. The first few frames after a crash took a median 12.3 ms across the whole drawing. The camera shakes for 22 ticks, then the pieces keep moving while the glow behind them stays still.

I will check whether the light can be reused when still, including after that shake. Keep the full shake, turn, charge, colour, fade, sparks and timing. Compare all colour channels and drop any change that alters the picture. The standard mouse check mostly turns the crystal. A separate play through the charge matters here.

### Testing the charge and the impact

I compared the renderer in `03e50bd68` with a trial that reuses one extra picture. It holds the charge light until impact, then the amber glow once the camera stops shaking. At most it uses 4 MiB for the current canvas. It leaves the moving glass alone.

- **Fail** · I discarded two earlier versions. Moving the origin of the glow changed some channel values by one.
- **Pass** · The next one kept the exact screen transform. All 1,683 ticks of the stored winning run matched at 390 × 776 and 526 × 863. Another 300 successive charged and crashing frames matched at 630 × 1037, 390 × 776 and 375 × 599 at double density. All 4,266 comparisons included every pixel and alpha. No fixture changed.
- **Fail** · I ran `arcade-play-check tightfit --desktop` in the order current, trial, trial, current against two local production builds. The readings were 18.9, 18.8, 18.6 and 19.2 ms. All missed 18.3 ms.

One tab alternated the renderers and read one pixel after each drawing. The first column of figures includes 900 samples per size with the charge held, including collisions. The other columns follow the stored winning run from start to finish, 1,683 samples per size. All figures in ms.

| Canvas | Held input, median | Win, median | Win, 95th percentile |
|---|---:|---:|---:|
| 390 × 776 | 4.4 → 4.0 | 4.4 → 4.2 | 11.5 → 11.9 |
| 526 × 863 | 7.0 → 6.0 | 5.3 → 4.8 | 13.1 → 13.8 |
| 630 × 1037 | 8.5 → 7.2 | 7.2 → 6.5 | 17.5 → 18.0 |

The median cost of drawing fell at all three sizes. The slow end of the winning run went up a little at all three. I checked how that carried over to playing with the mouse or simulated touch. Each visit lasted 6.1 seconds after the start. I turned once, held the charge into the wall and released it.

Four pairs per size. The table gives medians in ms for the current board → trial.

| Viewport | Play | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3628→3676 | 20.6→18.5 | 33.4→25.0 | 57.6→40.5 | 4870→4130 | 1846→1578 | 233→219 |
| 1440 × 900 | 3812→3540 | 19.3→21.5 | 33.3→41.7 | 14.7→9.2 | 4646→4760 | 1429→1802 | 214→256 |

All 16 visits saw a turn, a charge, two impacts and a release. Both presses and releases reached the stage each time. The trial helped the narrow frame reading, but the desktop mean went from 19.3 to 21.5 ms. In the portions with a collision, the median of the four mean frame times rose from 18.3 to 21.9 ms at 390 and from 19.8 to 27.8 ms on desktop. Release to visible end of charge also took longer, from 29.5 to 46.8 ms and 10.2 to 16.5 ms respectively.

**Decision** · Drop the extra picture. Keep the previous renderer, the keyboard fix and the gameplay from #1050. The [check log](checks.md#arcade-performance-at-handoff) includes all four desktop runs and the final checks.

## Approved stamp lines

`scripts/arcade-standard-check.ts`

```diff
-  { type: "tightfit", field: "tightFitRev", rev: 1, batch: "Pattern" },
+  { type: "tightfit", field: "tightFitRev", rev: 2, batch: "Pattern" },
```

`scripts/arcade-standard/tightfit.ts`

```diff
-  rev: 1,
+  rev: 2,
-      ok((p.level ?? "normal") === level && p.tightFitRev === 1 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 1 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
+      ok((p.level ?? "normal") === level && p.tightFitRev === 2 && p.walls.length === TIGHT_FIT_LEVEL_SPECS[level].walls, `tightfit: ${level} deals tightFitRev 2 at its level, ${TIGHT_FIT_LEVEL_SPECS[level].walls} walls`);
```

`src/lib/duel/practiceStamps.data.ts`

```diff
-  "tightfit": "puzzleScoreRev=3 speedPar=1 tightFitRev=1",
+  "tightfit": "puzzleScoreRev=3 speedPar=1 tightFitRev=2",
```

`src/lib/duel/introDemo.functions.ts` adds this acceptance line where there was none.

```diff
+  if (type === "tightfit" && demo && (demo.puzzle.type !== "tightfit" || demo.puzzle.tightFitRev !== TIGHT_FIT_REV)) return null;
```

## Original release observations

These observations describe the release before either draft changed this game.

The crystal is a good mental rotation puzzle. Two equally short first fits can leave different second turns. Keep that decision, the seeded walls, the shield counts and the four level layouts. The current controls interfere with it. In `Stage`, 14 still ticks (233 ms) on a swipe start a 4.5× charge. A slow read can cost a shield. Space can already be held independently. The aperture shows the goal but the leaning crystal hides its own front projection. The last turn is exactly when a player needs both. The fixed intro even draws three squares under a different hole.

On 40 Normal deals, a player who plans both holes but looks for 1.5 s instead of 1 s per wall takes 39.86 vs 33.95 s, yet scores 198.175 vs 200. On Expert, 48.64 vs 41.34 s earns 199.05 vs 200. The fixed full-speed window flattens too much of a clean race. The pair penalty itself works. A one-wall planner with 1.5 s per wall scores 185.6 on Normal. Fast, wasteful turns should keep costing their share.

The baseline local Practice capture at 390 × 844 reached the live board 4.778 s after Play, including the shared countdown. The longest in-play lock on rotating a new crystal is 44 ticks (733 ms after a crash, 333 ms after a pass). The two centre-hit targets are the menu and the tunnel. Two visible DOM words, one number and 0.70% text area. The Normal canvas is 375 × 599 and 390 × 776. At short height the crystal can cover the target during the approach.
