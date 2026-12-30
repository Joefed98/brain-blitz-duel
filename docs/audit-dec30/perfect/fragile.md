# Fragile · #26 · Speed

## Scope changed on 30 December

The controls, input stamp, aiming guide, demo, copy and review in `49cef93e1` have been withdrawn. The earlier [experiment and measurements](https://github.com/Joefed98/brain-blitz-duel/blob/49cef93e1/docs/audit-dec30/perfect/fragile.md) refer to revision 1. On the desktop check that build missed the 18.3 ms limit at 19.2 ms. The untouched revision 1 production build also missed at 21.2 ms. Those numbers say nothing about the performance of revision 2.

The revision 1 run appended in that commit is still stored unchanged. Its extra input tag has no bearing on the original revision 1 simulation. No generator deals it. The next comparison uses the revision 2 gameplay from [PR 1050](https://github.com/Joefed98/brain-blitz-duel/pull/1050) and covers performance only. Reset the renderer as well so that any retained optimisation has to earn its place against that version.

## Before editing revision 2

On the recorder build of `ee040152a`, the hall is still loading on the frame the board appears. In nine fresh contexts the first request for it arrived just **2–9 ms before** the stage was visible in the frame loop. When the image arrives the renderer builds the blurred glass wall and the floor mask. Then on every tick it scales and mirrors that same 1,000 × 1,800 source across the field. The first flick competes with this work and with the wider app's startup. The globe trail and the lit rail must still move at the original resolution and cadence.

I ran `scripts/audit/perfect/performance.ts` from Play in Normal Practice on the local demo recorder build and a fresh Chromium context for each trial. Median of three starts and six seconds of play at each width. Ten touch contacts or mouse clicks per run. Timings in ms. “Next” measures event time to the next animation callback, including dispatch latency. A contact reaching the field does not imply a successful save.

| Size | Field | Play to unblocked field | Longest start frame | Mean / p95 / max frame in play | p95 input / next | Empty frames, ms | Contacts routed |
|---|---|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 375 × 599 | 3,816 | 346 | 20.6 / 23.8 / 404.1 | 48.1 / 60.8 | 0 | 30/30 |
| 390 × 844 | 390 × 776 | 4,984 | 1,290 | 24.4 / 25.9 / 643.5 | 72.4 / 78.5 | 0 | 30/30 |
| 1440 × 900 | 480 × 864 | 4,688 | 592.4 | 21.6 / 36.1 / 437.2 | 23.1 / 28 | 0 | 30/30 |

The first desktop `arcade-play-check fragile --desktop` **failed** at 26.4 ms while other checks ran. A quieter run **failed** at 25.5 ms against 18.3 ms. The bundled page cannot serve the source imports for the narrow check. Use the repository's dev server for it. `arcade-lowend-check fragile` runs Tilt's three controls and zero Fragile trials. The Tilt controls failed, even with CPU reported to spare. Measure Fragile directly.

A separate hot canvas with three globes and forced pixel readback spent 8.50 ms at 580 × 1,048 (1×), 14.67 ms at 390 × 698 (2×) and 22.16 ms at 580 × 1,048 (2×). Server replays on the first 24 seeds per level, one attempt per existing hand, give good to great gaps of 2.63 / 27.50 / 31.83 / 46.88. On Normal that is 168.88 to 196.38. The smaller Easy gap alone does not establish a fault.

## Plan for the presentation pass

Start the existing art requests from Fragile's intro path. Keep every load optional. Reuse the static hall at the backing store's actual pixel size, invalidate it when its source or fit changes and measure both drawing and frame delivery. Check the worst pauses in a profile. Keep only work that helps. Do not alter any globe, gesture, score, clock, or the shared screen transitions.

## Play decision for Joe

**A flick can vanish.** In `fragile-play.ts --stepped --partial` at 390 × 844 and with `--desktop` at 1280 × 800, a press at the rack (195, 660), moves through (200, 634) to (206, 604), and release all reached the field. Without a simulation update between those four messages the game still had `acted=0` and `next=0` after 150 ms. With 32 ms between the same messages both values became 1. The stage retains only the latest drag payload at each update. Revision 2 needs a move while down. A long frame increases the opportunity for this loss. This is a forced reproduction, not an estimate of frequency. I did not change input handling.

## Kept in the live picture

Cache the static wall at the canvas's actual backing resolution. While the globe sits motionless on the rack, redraw only the moving rail, ring, light and top row. This path is confined to the live canvas after its first full frame. A press, lift, launch, refill, impact, finish, restored context, new fit or changed rack gets a full redraw. Missing art is never baked in. There is no change to the loaders, board dimensions, intro, guide, demo, tile, brief, effects, inputs, review or scoring.

In isolation `fragile-paint.ts` alternated reference, candidate, candidate, reference, each with one warm-up and five timed batches of 25 simulated ticks. Medians of ten batch means with forced readback for the three-globe field were 10.14 → 5.70 ms at 580 × 1,048 (1×), 19.24 → 10.63 ms at 390 × 698 (2×) and 35.03 → 16.59 ms at 580 × 1,048 (2×). All four runs gave identical full-frame RGBA digests at each size.

With the wall cache already present, `fragile-paint.ts --rack` measured the extra saving from partial redraw on a stationary rack. Full → partial paint was 1.48 → 1.14 ms at 480 × 864, 1.93 → 1.31 ms at 580 × 1,048 and 3.52 → 2.48 ms at 390 × 776 with 2× backing pixels. Five warm batches per path at the same ticks, with readback and identical full-frame hashes.

The first comparison failed on the shields at 375 with 0.75× backing pixels. I aligned the clip in backing coordinates. A wider sweep then found a partially covered column at 390 with 0.75×. A backing store rounded up on either axis now gets the full picture each time. For a restoration test both canvases must lose their old pixels, including the partly drawn column. Resetting only the live canvas left the other one blending against its old edge, so I reset both before comparing. No threshold or assertion changed.

## Production comparison

Normal Practice, 4 alternating pairs per size. [Method](README.md#performance-pass-from-fragile-revision-2). Values are in ms. The Play column stops when the start hold lifts. Values that stayed equal appear once.

| Viewport | Play | Loader / longest start frame | Blank | Mean / p95 / max frame in play | Input / next frame p95 | Stage contacts | Field |
|---|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 4,229 → 4,542 | 358 / 388 → 749 / 667 | 0 | 18.3 / 21.1 / 239 → 18.1 / 20.9 / 255 | 47.5 / 54.1 → 66.8 / 77.2 | 40/40 | 375 × 599 |
| 390 × 844 | 3,955 → 3,697 | 349 / 256 → 403 / 352 | 0 | 18.6 / 20.6 / 314 → 18.8 / 23.5 / 274 | 76 / 80.8 → 77.9 / 85.9 | 40/40 | 390 × 776 |
| 1440 × 900 | 4,665 → 3,852 | 616 / 519 → 424 / 264 | 0 | 19.8 / 30.1 / 267 → 18.7 / 22.9 / 212 | 25.5 / 40.5 → 14.4 / 23.5 | 40/40 | 480 × 864 |

In the same width order, Chromium's main thread used 2,682 → 3,116, 2,425 → 2,284, 2,936 → 2,405 CPU ms to open and 520 → 415, 521 → 482, 587 → 342 CPU ms per second during the contacts. These figures exclude compositor and GPU work.

The original loader runs on both sides. The first visit after building the candidate took 14,786 ms from Play to the field, including 8,744 ms with a visible loader. The already-running reference took 5,183 ms on its warm-up. Those visits initialise the servers and are shown separately. Every trial in the table used a fresh browser context after initialisation. No blank interval was observed. Both paired production `arcade-play-check fragile --desktop` comparisons **failed** the unchanged 18.3 ms limit, 20.7 → 20.4 ms with the new build first and 24.6 → 22.6 ms with the reference first.

The browser did less CPU work per second at all three widths. The opening and input costs vary more. In particular the first 375 candidate trial contained a 1,148 ms gap in the opening six seconds. Median start time at 375 rose by 313 ms, and mean frames at 390 rose by 0.2 ms. At 390 and desktop Play was faster. The largest reduction in time between frames came on desktop.

## Server and presentation checks

- **Pass** · `fragile-polish-check` (882), `audit/perfect/fragile.ts --prove` (200 points through `gradeAnswer` on all 800 dealt seeds), `arcade-self-replay-check` (40 per level on both stamps, 320 total) and `audit/perfect/fragile.ts --compare` (all 192 earlier grades identical). Good-to-great gaps stayed at 2.63 / 27.50 / 31.83 / 46.88.
- **Pass** · `staged-demos-check fragile` (276), `game-guide-check`, `game-catalogue-check`, `game-code-split-check`, `offline-art-check`, `practice-bests-check` and `reveal-score-check`.
- **Fail** · `audit/perfect/history.ts fragile` at both `ee040152a` and the candidate. All 116 recorded digests differ. I hashed separate copies of the generated deals with just `fragileRev` set back to 1 in memory. All 116 then matched. The test and the recorded deals are untouched. The original and incoming stored answers passed `replay-check` after the merge (20,024 assertions).
- **Fail before the follow-up merge** · `fragile-check` (924/925, the stamp reader), `arcade-standard-check` (initially four discrepancies) and `repeat-check arcade-standard-check@21/97` (eight perfect Fragile runs each time, failing on the Past Lives and Sender roster lines in all ten). See the incoming change below.

- **Pass** · `opening.ts --all-levels` and its `--desktop` run. All four levels kept fields of 375 × 599, 390 × 776 and 426 × 768 at the two narrow sizes and 1280 × 800. No cropped text ranges or page errors in the twelve openings. Normal at 390 kept the game menu and one drag surface, one visible word and one number covering 0.62% of the screen. The ring, lights, shields and globe are canvas art. The rack was ready on the first tick with no compulsory opening delay. The 26-tick rack refill (433 ms) leaves the airborne globe live.

- **Pass** · No text below 12 px, clipped ranges or ellipses in the DOM or SVG of the twelve openings. The stepped touch and mouse drivers reproduced the dropped flick described above.
- **Pass** · `fragile-paint.ts --frames` on 16, then 32 reference images, including fractional scale, play, loss, win, still win and resizing back. `fragile-paint.ts --live` matched all 416 full images against complete draws, eight sizes and scales × four levels × 13 moments through contact, release, restoration, launch and refill.
- **Pass** · `arcade-device-bottom-check` (six configurations), `bottom-clearance-check` and `arcade-fill-check` on the wall cache. `tsc --noEmit` passed on both initial renderers.
- **Pass** · On the retained renderer, `arcade-standard-check fragile` (609, eight perfect runs), `fragile-polish-check` (882), 32/32 reference and 416/416 live image comparisons and ESLint on the measurement tools. The shared `arcade-fx-check` passed 317,698 assertions on its 65 games. It has no separate Fragile case.
- **Pass** · After the upstream merge, `repeat-check arcade-standard-check@21/97` and `repeat-check fragile-check` each passed 10/10.
- **Pass** · ESLint on all new scripts. **Fail** on existing files on both trees, with 67 errors on the renderer, 16 on the puzzle, 20 on `opening.ts` and 52 on the upstream standard check. The puzzle also has three existing warnings.

## Loading experiments left out

**During the count.** The request moved into the first 142–221 ms after Play in the recorder. The desktop check there passed at 17.5 ms after failing at 25.5. One warm `arcade-perf` sample at 390 gave 18.37 → 18.70 ms or 78.30 → 58.89 ms at 4× CPU slowdown. Production desktop still failed at 25.9 → 20.8 ms. A first Vite warm-up timed out on the deal. Narrow `arcade-play-check` failed at 60.7 ms then passed at 20.5 ms. Adding the partial redraw gave a narrow pass at 20.8 and a desktop failure at 24.0 on Vite.

The busiest production comparison had a dev server compiling on the same host. Three alternating trials, six seconds, ten contacts per run.

| Viewport | Play | Loader / longest start frame | Blank | Mean / p95 / max frame in play | Input / next frame p95 | Stage contacts | Field |
|---|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 6,724 → 6,966 | 757 / 1,010 → 1,106 / 1,036 | 0 | 47.1 / 114 / 1,093 → 28.2 / 81.9 / 728 | 903 / 917 → 821 / 1,051 | 30/30 | 375 × 599 |
| 390 × 844 | 5,100 → 4,452 | 599 / 462 → 771 / 359 | 0 | 34.7 / 81.9 / 465 → 21.3 / 35.2 / 290 | 246 / 249 → 116 / 123 | 30/30 | 390 × 776 |
| 1440 × 900 | 6,741 → 4,743 | 2,417 / 549 → 668 / 648 | 0 | 34.3 / 114 / 270 → 24.3 / 49.3 / 395 | 20.6 / 73.8 → 37.5 / 40.1 | 30/30 | 480 × 864 |

The page requested 623 resources during one of these starts, including unrelated renderers for the shared Practice reveal. I parked that issue. A quieter comparison with the partial redraw still measured longer median starts at all three widths, 4,269 → 4,565, 4,022 → 4,536 and 4,126 → 4,431 ms. Desktop `arcade-play-check` **failed** in both orders at 18.7 → 21.9 and 23.0 → 20.9 ms.

**On selecting the game.** Loading all seven images with the puzzle code brought the wall request 440–1,523 ms ahead of Play at 390. The temporary idle preparation matched all 32 pixel comparisons. Holding the hall request open and separately aborting it both left the 390 × 776 field visible and responsive to a contact. The wall appeared after releasing the delayed request. No page errors. `game-code-split-check`, `game-catalogue-check`, `offline-art-check` and `reveal-score-check` passed. ESLint passed on `gamePreload.ts` and reported the same three existing errors on `gameLoader.ts`.

Four alternating pairs per width, with background calculations paused. Main thread CPU during contacts fell at 390 and on desktop. Selecting the game earlier still put the first detailed wall in the way of play. In one trace the idle callback got 2 ms against the 8 ms the experiment asked for. Glass processing started at 3,816 ms and the stage appeared at 4,050. On the reference it started at 5,020 ms, after the field was already playable at 4,894. These traces illustrate the order of work. The comparative medians are below.

| Width | Play to field ms | Mean frame ms | CPU ms per second |
|---|---:|---:|---:|
| 375 | 4,248 → 4,750 | 18.9 → 20.0 | 544 → 550 |
| 390 | 4,384 → 4,896 | 19.9 → 19.4 | 642 → 530 |
| 1440 | 4,329 → 4,641 | 20.9 → 21.1 | 637 → 509 |

Production desktop **failed** in both orders, 19.8 → 19.1 and 18.6 → 18.9 ms. The separate 390 `arcade-perf` samples were 21.47 → 19.24 ms or 53.29 → 51.79 ms with 4× CPU slowdown. These gains did not justify the longer starts. Both loader edits and the experimental idle call were dropped.

## The backing-store edge

At 4× CPU slowdown Chromium's 390 × 844 view used a 293 × 582 backing canvas. A CSS width of 390 at 0.75× spans 292.5 pixels. The rightmost column has to be composited on each draw to keep it identical to the original. The initial safe version falls back to full paint on any such fit. Test a band plus the one-pixel edge against the full draw before choosing which version to keep.

I rejected the variant that clips to a band and the one-pixel edge at once. Chromium changed 12 rows and 49 columns in the shields on Easy at 390 and 0.75× by tick 3. The single rectangular clip and full-draw fallback stayed in place.

## Timing the start again

In production the hall request started a median 4,155 → 4,447 ms after Play at 375, 3,863 → 3,631 at 390 and 4,557 → 3,771 on desktop. The wall cache only starts work once the image is available. The first visible stage to unblocked play took 88 → 136, 115 → 80 and 82 → 73 ms respectively.

I also ran `pair.ts --same --work` against two local bundles, in the order old, new, new, old, old, new. It checked the Normal deal for seed 41030 was identical and served it from memory. The Play-to-`practiceStartFn` medians at 375 were 4,354 → 4,165 ms, with 3,632 → 3,268 ms of main thread CPU. At 390 they were 3,863 → 4,289 ms, with 2,767 → 3,311 ms of CPU. The corresponding unblocked frames appeared at 4,463 → 4,197 and 3,933 → 4,424 ms. Both differences changed direction from production. There is no consistent start-time win here. The measurable saving is in drawing the live field.

## Live frames after warm-up

I used `audit/perfect/arcade-perf.ts` at 390 × 844 with a four-second warm-up and eight seconds of sampled live play. Each row is one paired comparison. “Work” is the repository's median work sample. Clock and work values are ms.

| CPU setting | First build run | Mean frame | p95 | Work |
|---|---|---:|---:|---:|
| Normal | Candidate | 18.95 → 18.69 | 16.8 → 16.8 | 7.4 → 6.6 |
| Normal | Reference | 18.43 → 17.11 | 16.8 → 16.8 | 11.1 → 8.9 |
| 4× slowdown | Candidate | 60.00 → 68.59 | 133.3 → 166.6 | 107.3 → 97.9 |
| 4× slowdown | Reference | 152.90 → 48.79 | 616.6 → 116.7 | 156.1 → 88.6 |

The slowed runs both used a 293 × 582 canvas. Median work fell each time. The proportion of work samples in the 20–100 ms band **rose** from 45% to 52% and 34% to 57%. This calculation excludes stalls over 100 ms from the numerator. The worst samples were 1,213 → 1,530 and 2,520 → 589 ms. The large swing in elapsed time on the same reference rules out a reliable estimate for a slow device. The 4× run is Chromium CPU emulation.

## Final field and finish

**Pass** · The production `arcade-device-bottom-check` (six configurations), `bottom-clearance-check` and `arcade-fill-check` kept the bottom clearance and found no clipping or seam. `audit/perfect/fragile-play.ts --stepped` then played through the full 3,600 ticks of seed 41030 on the candidate bundle at 390 × 844. The second stroke sent the first globe up. The client and `gradeAnswer` agreed on five recorded inputs, one break, no globes recovered, no replay divergence and a score of 1. The result panel's three rows show zero. `stdFinal` awards 1 for acting even when the parts sum to zero. I left that shared presentation and rule intact. The reveal showed one globe aloft at most and one broken. Nothing overlapped in either captured frame.

**Pass** · Final `arcade-play-check fragile` on the local dev server at 390 × 700 covered 15 live seconds, 949 ticks and a 60 → 45 s timer with mean frame time 17.9 ms. Cold Vite compilation took 310 s to reach Ready on its separate warm-up. That is specific to the dev server.

**Fail** · One more production `arcade-play-check fragile --desktop`, using the default processor set at 1440 × 900 and 1920 × 1080, measured 22.7 ms. The runner reported spare CPU. Both paired desktop comparisons improved on the incoming revision but the unchanged limit of 18.3 ms is still missed. Keep that failure open.

**Pass** · `tsc --noEmit --incremental` on the final renderer and timing tools. No game or check limit changed.

## Stamp lines from #1050

The live roster and standard below are exactly the changes in commit `05208e67d` from #1050. I dropped my duplicate edits and merged that commit, which also updated the stamp reader. The upstream [check list](../../design/new-games-dec30/check-lines.md) records the whole set.

`scripts/arcade-standard-check.ts`

```diff
-  { type: "fragile", field: "fragileRev", rev: 1, batch: "Speed" },
+  { type: "fragile", field: "fragileRev", rev: 2, batch: "Speed" },
```

`scripts/arcade-standard/fragile.ts`

```diff
-import { FR_JUGGLE_OF, FR_SHIELDS, FRAGILE_LEVELS, FRAGILE_STD_SPEC, fragileInit, fragileScore, fragileStdParts, type FragileState } from "../../src/lib/arcade/fragile";
+import { FR_JUGGLE_OF, FR_SHIELDS, FRAGILE_LEVELS, FRAGILE2_STD_SPEC, fragileInit, fragileScore, fragileStdParts, type FragileState } from "../../src/lib/arcade/fragile";
-  rev: 1,
-  parts: FRAGILE_STD_SPEC.parts,
-  spec: FRAGILE_STD_SPEC,
+  rev: 2,
+  parts: FRAGILE2_STD_SPEC.parts,
+  spec: FRAGILE2_STD_SPEC,
-        const r = fragileOracle(seed, level)!.result;
+        const r = fragileOracle(seed, level, 2)!.result;
```

`scripts/fragile-check.ts`

```diff
-  ok(fragileDealOf({ type: "fragile", seed: 7 }) === null && fragileDealOf({ type: "fragile", seed: 7, fragileRev: 2 }) === null && fragileDealOf({ type: "fragile", seed: 7, fragileRev: 1 }) !== null, "only its own stamp is read");
+  ok(fragileDealOf({ type: "fragile", seed: 7 }) === null && fragileDealOf({ type: "fragile", seed: 7, fragileRev: 3 }) === null && [1, 2].every((rev) => fragileDealOf({ type: "fragile", seed: 7, fragileRev: rev }) !== null), "only its own stamps are read");
```
