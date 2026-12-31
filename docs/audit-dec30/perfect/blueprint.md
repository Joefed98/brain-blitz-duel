# Blueprint · the first desktop move

## What I found before editing

The first [39-game sweep](performance.md) used a Normal deal on `blueprintRev 3`. It asked for input 240, 780 and 1,320 ms after the board became available. I checked when the events actually began. These numbers are from Chromium at 1×, in ms.

| Build | Size | Play to board | Start max | Mean live frame | Event to next frame | Actual first press after board |
|---|---|---:|---:|---:|---:|---:|
| Original | 390 × 844 | 3556 | 187 | 17.4 | 40 | 251 |
| Shared | 390 × 844 | 3281 | 124 | 17.1 | 52 | 277 |
| Original | 1440 × 900 | 3724 | 292 | 271.1 | 42 | 3758 |
| Shared | 1440 × 900 | 3371 | 404 | 244.1 | 24 | 3916 |

The input column starts at dispatch. It misses the time the browser spent too busy to dispatch. The original desktop visit lost 3,518 ms before the first event, and the first shared build lost 3,676 ms. The board can be on screen through this wait.

Desktop shows the 2D board first, then loads the Three.js view on the live stage. In the first CPU profiles at 1440 × 900 I found three board canvases and long tasks during WebGL startup. Calls to read the shader program log blocked the main thread. The gap could also land between the first two presses. I collected those profiles under load to find the call sites. I will time the renderer separately, isolate the expensive part and check for the same pause on resize and on the next move.

Keep the existing camera, positions, target shadows and taps. I will check the 3D board, its 2D fallback and the narrow layout independently. The clock, deals, answers, controls and scoring stay on the existing stamp.

### Independent reproduction before the change

On the production build at `eda59850a`, I opened `/practice?page=blueprint` in four fresh 1440 × 900 contexts with the local database, then clicked Play. I aimed at three empty squares using the displayed projection. Each time I scheduled the first click for 240 ms after the board appeared. The first press reached the board after **5,546, 4,197, 2,726 and 3,215 ms**, a median of **3,706 ms**. The first visible count of one cube took a median of **3,738 ms**. Each session eventually showed three cubes. The first control was present throughout.

The cause was the lighting for the 3D surface. On the first draw, the renderer filtered the studio environment into six 256 × 256 faces and smaller versions down to 8 × 8. It did this again when the window size changed. Chromium here uses software WebGL. Blueprint already uses Lambert materials on that path. They need only the diffuse 8 × 8 result. I isolated the first draw with a synchronous readback in a test canvas to separate work queued on the graphics driver from the time JavaScript spent making calls.

I will give that path the exact last six faces from the original renderer and keep the full room for materials with reflections. Changing the width or height should change the camera without rebuilding the room.

## What fixed the wait

The software path now loads **384 light samples** with the existing lazy 3D view. Six 8 × 8 faces, one neutral value per pixel. This is the same last mip of the studio environment the original Lambert materials read. The samples are half-precision floats. The cube colours, positions, shadows and the camera all use the existing code. The mouse and keyboard still go to the same handlers. The fallback painter still works during the import.

The renderer builds the base and lights when the grid size or maximum height changes. A window resize now changes the camera without repeating that work. The full-detail view still filters the studio room to produce reflections. I tried baking every mip of that room too. Four of 28 test frames differed by a single step in one colour channel. The original matched itself. I dropped that trial.

This is a display change on `blueprintRev 3`. There is no new stamp, control, clock, solution or scoring change. The existing demo, how-to, tile and gameplay text still show the same puzzle.

### Matched desktop measurements

I ran four pairs against the build immediately before this repair, switching which build went first. Each visit used the same public Normal deal on seed 41 at 1440 × 900. The browser clock ran normally. I extended observation to 5.2 seconds of play so the first long frame would be measured even when it landed between two presses. All 24 presses reached the board. No page errors. Medians in ms.

| Measurement | Before | After |
|---|---:|---:|
| Play to available board | 3515 | 3439 |
| Longest frame during start | 294 | 203 |
| Mean live frame | 65.4 | 21.2 |
| Longest gap between live frame callbacks | 3099 | 294 |
| Longest browser task during play | 3055 | 256 |
| First press, aimed at 240 | 3573 | 362 |
| Second, aimed at 780 | 3679 | 792 |
| Third, aimed at 1320 | 3705 | 1329 |
| Press timestamp to next frame | 35.3 | 34.6 |
| Browser CPU during play | 14,445 | 5,460 |

The first press on the revised renderer landed at 407, 489, 316 and 307 ms. Some still arrived late. The worst gap across all four runs went from 3,611 to 376 ms. The small movement in press-to-frame time helps show why that metric alone missed the fault.

Two additional four-pair comparisons kept the simpler lighting change as the control. Preloading the module during the count brought dispatch nearer its target (500 to 256 ms), but Play to board rose from 3,415 to 3,779 ms. Deferring initialisation to an idle callback gave 3,612 to 3,560 ms for Play and 580 to 556 ms for first dispatch. The press-to-frame delay rose from 29.9 to 47.9 ms. I kept the original module loading and mount order.

### Local production build

Four fresh browser contexts per build, each opening the actual Practice page with the local test server. This uses independently dealt Normal puzzles, all with a 4 × 4 plate and a board 460 px wide. The height was 768 px on seven visits and 770 px on one. The stage reported 3D on every visit. I clicked three separate empty cells. The status changed to three cubes on every visit. I recorded a 240 ms timer separately from the Playwright clicks. It also fired late during the stall. Time is measured from the first callback with the live board, except for Play and the final row.

| Measurement in ms | Before, four visits | After, four visits | Median before → after |
|---|---|---|---:|
| Play to board | 4319 · 5510 · 4314 · 4889 | 8318 · 6007 · 4312 · 4225 | 4604 → 5160 |
| Longest live callback gap | 5064 · 3542 · 2440 · 2834 | 493 · 502 · 157 · 186 | 3188 → 339 |
| 240 ms timer | 5686 · 4126 · 2717 · 3287 | 781 · 809 · 364 · 440 | 3706 → 610 |
| First press | 5546 · 4197 · 2726 · 3215 | 726 · 861 · 313 · 374 | 3706 → 550 |
| Second press | 6166 · 4461 · 2921 · 3448 | 936 · 1477 · 791 · 791 | 3955 → 863 |
| Third press | 6391 · 4585 · 3041 · 3543 | 1486 · 1663 · 1327 · 1326 | 4064 → 1407 |
| First frame with one cube in the count | 5578 · 4233 · 2745 · 3244 | 752 · 895 · 340 · 400 | 3738 → 576 |
| Press to next frame | 53.3 · 49.5 · 33.3 · 34.1 | 35.8 · 66.5 · 27.4 · 19.2 | 41.8 → 31.6 |

The Play times in the first batch include a new server's first visit at 8,318 ms. The median rose by 556 ms even as the pause after the board appeared fell. I rebuilt the reference from `eda59850a` and ran the two versions side by side to check whether the wait had moved earlier.

### Alternating production builds

Both local servers were running at the same time. I used one fresh browser context per visit. Each server had one warm-up visit. Then I ran six pairs, alternating which went first. Each visit followed the same steps as above. The sizes, timer and click targets were the same. The server dealt a fresh Normal puzzle on each visit. The 3D indicator means the canvas was mounted. It can appear well before the next frame is ready. Values are medians. The last column counts pairs with a lower time after the change.

| Measurement in ms | Before | After | Pairs faster |
|---|---:|---:|---:|
| Play to board | 4358 | 4220 | 5 of 6 |
| Largest live callback gap | 2620 | 181 | 6 of 6 |
| Largest task overlapping play | 2611 | 156 | 6 of 6 |
| 240 ms timer | 2941 | 396 | 6 of 6 |
| First press | 2948 | 382 | 6 of 6 |
| Second press | 3153 | 791 | 6 of 6 |
| Third press | 3387 | 1329 | 6 of 6 |
| First frame with one cube in the count | 2975 | 405 | 6 of 6 |
| Press to frame | 35.8 | 18.1 | 5 of 6 |
| Play to one cube in the count | 7308 | 4590 | 6 of 6 |
| Time to 3D indicator | 355 | 164 | 5 of 6 |

| Visit | Play to board | First press after board | Play to one cube in the count |
|---|---:|---:|---:|
| Warm-up | 6,083 → 4,229 | 3,221 → 682 | 9,329 → 4,941 |
| 1 | 4,003 → 3,989 | 2,737 → 379 | 6,767 → 4,388 |
| 2 | 4,391 → 4,139 | 3,153 → 286 | 7,569 → 4,449 |
| 3 | 4,280 → 3,925 | 2,948 → 291 | 7,260 → 4,240 |
| 4 | 5,237 → 4,409 | 3,791 → 384 | 9,056 → 4,820 |
| 5 | 4,326 → 4,868 | 2,948 → 576 | 7,295 → 5,480 |
| 6 | 4,422 → 4,301 | 2,871 → 404 | 7,322 → 4,732 |

In this comparison the first press went from **2,948 to 382 ms** after the board. The longest gap in live frames went from 2,620 to 181 ms. From Play to the first frame showing one cube in the count, the medians were 7,308 and 4,590 ms. All 36 measured clicks reached the board. Each visit ended with three cubes. The original multi-second pause is gone in these runs. There is still work on the first 3D frame, and presses aimed at 240 ms can arrive late.

### Another look at the first three presses

The first [sweep after the lighting change](performance.md) at `03e50bd68` caught a shorter pause. On desktop the first press arrived at 270 ms. An 867 ms frame delayed the second until 1,359 ms. The third arrived at 1,423 ms. I kept that reading. The first press alone cannot tell us how long the board was unresponsive.

I compared the original sweep build with `03e50bd68` in four more pairs at 1440 × 900. The probe aims to press at 240, 780 and 1,320 ms. These are the actual press times after the board appeared and the largest interval between frame timestamps in the play sample, all in ms.

| Pair | Presses before | Presses after | Largest interval before | Largest interval after |
|---:|---|---|---:|---:|
| 1 | 3108 · 3230 · 3252 | 709 · 825 · 1324 | 2850 | 567 |
| 2 | 424 · 4684 · 4734 | 402 · 795 · 1376 | 3933 | 217 |
| 3 | 291 · 4066 · 4171 | 485 · 792 · 1330 | 3300 | 300 |
| 4 | 314 · 5563 · 5618 | 454 · 1316 · 1330 | 5016 | 617 |

The old pause came after the first press in three of these four visits. The median first press was actually later with the fix (369 to 469 ms). Median second press fell from 4,375 to 810 ms. The largest interval fell from a median of 3,617 to 433 ms. Play to board fell from 3,755 to 3,659 ms. The longest start frame rose from 206 to 400 ms. These are separate from the production measurements above.

I tried compiling the plate's shaders separately while the 2D painter continued to run. In an isolated test with eight pairs, median maximum gap fell from 622 to 235 ms. In the actual Practice harness, across six pairs against the retained lighting repair, median first press changed from 423 to 412 ms, but press to next frame rose from 38.2 to 50.3 ms. Median largest live callback gap rose from 239 to 264 ms. I discarded that trial.

### Final shared build

In the last single desktop sweep at `10fbfe17e`, the press times were 656, 918 and 1,328 ms, with a largest live frame of 500 ms. I kept that sample alongside the 867 ms reading. The [eight final pairs](performance.md#eight-final-pairs) at 1440 × 900 used the same schedule. Each row includes the actual dispatch times of all three presses, relative to the first playable frame. All figures are in ms.

| Pair | Presses before | Presses after | Largest interval before | Largest interval after |
|---:|---|---|---:|---:|
| 1 | 262 · 3670 · 3700 | 412 · 1857 · 1902 | 3283 | 733 |
| 2 | 3020 · 3159 · 3167 | 264 · 800 · 1328 | 2767 | 333 |
| 3 | 3965 · 4071 · 4084 | 2010 · 2541 · 2571 | 3683 | 1750 |
| 4 | 3538 · 3701 · 3754 | 408 · 793 · 1342 | 3250 | 283 |
| 5 | 468 · 3370 · 3441 | 859 · 1122 · 1339 | 2750 | 583 |
| 6 | 318 · 4741 · 4795 | 601 · 818 · 1327 | 4283 | 317 |
| 7 | 469 · 4492 · 4519 | 304 · 1174 · 1335 | 3983 | 550 |
| 8 | 291 · 3311 · 3379 | 549 · 789 · 1339 | 2966 | 283 |

The median largest interval fell from 3,267 to 442 ms. It improved in all eight pairs. Pair 3 still had a 1,750 ms gap and the press aimed at 240 ms did not arrive until 2,010 ms. First dispatch alone was 469→480 ms in these visits. The second press moved from 3,685 to 970 ms and the third from 3,727 to 1,339 ms. This explains why the [production comparison](#alternating-production-builds), which also tracks the first change to the visible cube count, and the full three-press traces matter.

### What I checked

- **Pass** · The software renderer matched all 32 comparison frames byte for byte. Forcing full-detail materials gave another 32 matches. The comparison includes changes of size, lighting and cube state. Builds of the environment fell from 5 to 0 with software rendering and from 5 to 1 with full detail. Both tests used Chromium's software WebGL. I did not measure a hardware GPU.
- **Pass** · Running `bun scripts/audit-dec30/blueprint-light.ts` reproduced the checked-in sample file byte for byte. It uses the same room, verifies all three colour channels agree, checks opacity and compensates for Three's orientation of loaded cube maps. Redirect its output to a separate file to compare it after a renderer update.
- **Pass** · All four levels completed at par on both the narrow touch simulation and the desktop layout. The run placed a cube, removed it with Backspace and exercised Z on desktop, used Undo on touch and resized with a cube in place. The two size pairs were 375 × 667 to 390 × 844 and 1280 × 800 to 1440 × 900. All eight answers scored 200 through the server grader.
- **Pass** · Another two Normal runs with reduced motion and two with a forced context loss on the desktop leg scored 200. On WebGL loss, the 2D board took over with the existing cube and undo history. The narrow runs used their normal canvas.
- **Pass** · `blueprint-check` (41), `blueprint-checked-check` (32), `blueprint-kept-check` (41), `standard-pattern-check` (212), `pattern-demos-check` (222), `staged-demos-check` (158 for Blueprint), `countdown-frames-check` (18), `countdown-preview-check` (15), `desktop-layout-check` (part 113 of 119).
- **Pass** · `three-curling-check`, `three-tilt-check`, `no-side-effect-imports-check`, `game-controls-check`, `desktop-buttons-check`, `puzzle-surface-check`, `design-lint-check`, TypeScript on the six files, the Practice harness build and the local production build.
- **Pass with a warning** · `staged-demos-watch` played the five intro steps at both narrow sizes. It reported no recorded boxes for the comparison with play. I reviewed the images. This does not prove that the boxes matched.
