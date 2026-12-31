# Shared Play wait

## Before changing the app

[The 24-game screen](quick.md) is pinned at `e7f235eeb`. The baseline was 4,759 ms from Play to an open stage, with a 466 ms longest start frame, 2,973 ms of opening main-thread work and 10.9 MB transferred at the median. All 48 runs asked for `practiceRevealParts` before the hold lifted. The median was 378 JavaScript requests. No empty frame was sampled. The long gaps were often a picture that stayed still.

Practice passes `now = startedAt + intro.elapsed` into the intro. Play on a game page begins with 30 of 33 seconds already elapsed. The speculative loader instead tests `Date.now() - startedAt`, which is close to zero. It mistakes a three-second count for a long read. At 2.5 seconds plus any sound wait, it starts the download and execution of the result code including other games' renderers. The stage also has an independent 1.5-second timer. Correcting only the clock risks moving that work over the first contacts.

The sound lookup does another kind of repeated work. Each time the game asks which sounds could play, it walks 2,865 slot names several times. A local Bun probe enumerated the game, moments, voice, puzzle and arcade lists for each of the 24 games in 3.196 ms per set of five lists at the median. File assignments can change, but the slot name that determines membership does not. Keep file checks live and compare the ordered results of every list, including a slot that gains or loses its file.

## Plan

Let the intro use its actual displayed time. Separate quick starts from the long read. Test when to prepare the result code without changing the result screen or interfering with moves. Try indexing sound membership once while keeping every cue, file lookup, retry, load group and decoding limit. Retain only changes that save work. Check starts, contacts, slow frames beyond the short screen, finishing a real round, the handover to the answer, and repeated play.

Do not change the three-second count, the start gate, score clock, room deadlines, player input, deal or grade. The three games held for review stay intact. This work is on loading and shared computation.


## Additional work found on the countdown

After the first loading change a cold Quick Play of Interlock still called `getIntroDemoFn` (HTTP 200 in the local server trace). Three readers share one query key and one network request. An available arcade recording can also ask for the entire demo art collection. The countdown renders a preview of the current deal and never displays any of these recordings. Keep the readers inside the existing instructions illustration so the 3-2-1 does not mount them. Keep the illustration, the demos, the rules for choosing them and all actual countdown previews.

Practice also asks React to render on each intro timer sample. In the last three seconds the only time values the intro uses are the current number, the start and the end. Keep every clock sample, including visibility changes and the existing catch-up cap. Publish to the screen when one of those values changes. Verify every number, the end tick and the absence of unintended input in the preview.


## A second path into the same download

The first prototype saved time before GO but hurt early input. Discard it. In Exact at 390 × 844 an animation-frame report charged 206.1 ms to module evaluation starting about 1.8 seconds into play. The entry point was `RoundEndBox`. The performance box starts loading when the stage opens. It reads `boxValues`, which imports the verdict and the test for arcade art. That one membership test imports the entire renderer map even for a number puzzle.

In this prototype the static import tree of the performance box reached 599 client scripts. Following the same imports without the renderer map reached 313. The difference was 286 files and 5.28 MB of uncompressed code, including common dependencies that might already be present. This is a graph size, separate from bytes observed on the wire. The existing game code split check compares every name in the light index with every key in the actual map.

Use that checked index only for the yes/no lookup. Keep the actual renderers for drawing, all exceptions and legacy deals, the shared reveal template, and everything drawn in the box intact. Start the timed Practice box download when input closes. Keep arming the finish when play starts. Compare closed answers and Continue as well as the start.

## What changed

- Quick Play now uses the elapsed time the intro actually displays. The full instructions still have their 2.5-second head start on fetching the result. Timed Practice starts preparing the performance box and remaining answer code once it closes input. The listener for a round ending is still armed before the first move. The room, Daily, Challenge and Welcome keep their original box preload.
- `arcadeRevealOf` now asks the existing index whether there is art for the game. That lookup and its import are the only changes in `AnswerReveal.tsx`. No rendering, wording, layout, or eligibility changed. `RevealScreen` and the screens between rounds are untouched. In the two production builds the static import tree for `RoundEndBox` went from 599 scripts (9.689 MB) to 268 (3.221 MB). The compiler also grouped the remaining files differently. These sizes include dependencies the app already had.
- Only the full instructions mount the example and the three recording readers. On the quick Interlock trace the request for `getIntroDemoFn` went from one successful request to none. The board behind the count is unchanged.
- A countdown still samples the timer at the same rate. The last three seconds publish the displayed number and GO when they change. In a Chromium harness using the real hook, a steady 100 ms interval took **30 → 3** updates from the count and **330 → 303** from full instructions. I compared the sequence of (number, sample index) through GO on 1,024 short and 1,024 full intros, including 1,355 and 1,600 ms stalls, irregular intervals and hidden tabs. The first attempt differed twice in 320 trials. It compared elapsed durations directly, missing the fractional rounding that occurs when the screen adds the start timestamp. Using the same epoch calculation as the screen gave **2,048/2,048 identical sequences**. The existing hold limits, hidden-tab handling, catch-up cap and game clock are intact.
- The sound index remembers membership by name. It still checks the current file and channel when asked. The local Bun probe compared all 152 ordered lists over 2,865 slots, including a temporarily missing shared file, a game file and a slot gaining a file. Every list matched. Repeated lookup of five lists per game took **3.196 → 0.014 ms** in the local timing probe. No cue, music, fetch limit, decode limit or readiness check changed.

### Why the second change matters

The first eight games in screen order, two sizes each, were enough to reject the intermediate build. The same 16 positions in all three runs gave these medians in milliseconds. The two complete 48-start runs below determine the published figures.

| Version | Play | Longest start frame | Mean frame | p95 frame | Input p95 | Opening CPU | In-play CPU per second |
|---|---:|---:|---:|---:|---:|---:|---:|
| Before | 4,403.7 | 440.2 | 22.6 | 50.6 | 42.9 | 2,800.8 | 405.9 |
| Rejected, box still downloading at GO | 3,854.4 | 242.3 | 23.9 | 83.8 | 32.9 | 1,769.1 | 427.2 |
| Shared build | 3,714.8 | 150.2 | 17.8 | 23.8 | 21.6 | 1,551.2 | 267.1 |


## First shared build across all 24

The median of 48 Normal Practice starts went from **4,759.2 → 3,673.2 ms**. Median longest start frame **466.2 → 160.1 ms**, in-play mean frame 21.4 → 17.9 ms, p95 input delay 38.5 → 24.3 ms. 23/24 games had a shorter Play wait averaged over both sizes in this quick screen. 288/288 stage contacts, 0 ms longest sampled blank after the shared changes.

Read each cell **before → after**, in ms. Pairs are **390 × 844 touch / 1440 × 900 mouse**, except the mean / p95 frame columns. Play stops at the first open stage. Input ends at pointer delivery, next frame at the following animation callback. Each value comes from one local Chromium run per size, with six contacts. This is a screen for deciding where to look, with no device tests. The numbers at left pick the ten by the mean of the two Play waits after the common work. † held for play review.

| Game | Play | Longest start frame | 390 mean / p95 | Desktop mean / p95 | Input p95 | Next frame p95 |
|---|---:|---:|---:|---:|---:|---:|
| **1** · Roundabout | 4,141 / 4,733 → 4,107 / 4,778 | 444.2 / 284.9 → 421.2 / 360.6 | 20.8 / 43.5 → 20.5 / 38.3 | 19.1 / 31.7 → 20.8 / 53.9 | 167.6 / 4.1 → 266.6 / 40 | 198.8 / 15.6 → 271 / 54.9 |
| **2** · Kakuro | 4,789 / 5,552 → 3,836 / 4,531 | 654.5 / 818.2 → 153.8 / 376.2 | 21.3 / 34.8 → 17.4 / 21.9 | 20.7 / 51.4 → 18.2 / 33.4 | 147.2 / 25.3 → 57.6 / 9.8 | 152.4 / 76.8 → 63 / 36.8 |
| **3** · Integer Pyramid | 5,102 / 3,875 → 4,106 / 3,930 | 646.5 / 324.9 → 279.2 / 189.4 | 19.4 / 26.2 → 19.1 / 22.5 | 21.6 / 51.2 → 18.3 / 25.1 | 21 / 9.4 → 88 / 4.4 | 32.7 / 36.9 → 108.6 / 24.7 |
| Hundred Metres † | 4,819 / 4,382 → 3,804 / 3,992 | 516.1 / 453.5 → 289.2 / 307 | 21.7 / 40 → 16.8 / 23.1 | 24.5 / 66.9 → 22.9 / 59.4 | 402.2 / 15 → 30.9 / 23.2 | 423.5 / 137.7 → 52.7 / 140.4 |
| **4** · Tenfall | 4,227 / 4,594 → 3,848 / 3,903 | 469.9 / 383.9 → 116.6 / 129.6 | 20.6 / 30.6 → 16.7 / 18.9 | 37.2 / 126.6 → 18.8 / 32.8 | 46.7 / 62.8 → 41.7 / 4.5 | 61.1 / 79 → 49.5 / 14.5 |
| **5** · Snap | 4,265 / 5,087 → 3,564 / 4,100 | 443.1 / 462.5 → 194 / 366.1 | 17.2 / 21.4 → 17.6 / 29.9 | 38.5 / 141.5 → 26.7 / 61.2 | 21.5 / 25 → 39.8 / 5.3 | 34.3 / 77.6 → 57.2 / 35.8 |
| True Colours † | 5,401 / 5,633 → 3,856 / 3,734 | 832.4 / 843.3 → 408 / 148.8 | 22.7 / 79.8 → 19.4 / 32.8 | 24.8 / 65.9 → 18.3 / 28.5 | 48.3 / 15.2 → 148.2 / 6.4 | 68.8 / 340.4 → 154.9 / 15.2 |
| **6** · Who Blows First | 4,978 / 4,414 → 3,590 / 3,998 | 629.9 / 448.1 → 261.8 / 268.1 | 20.6 / 34.7 → 18.2 / 23.9 | 24.7 / 107.6 → 17.9 / 23.1 | 135.8 / 9.9 → 59.2 / 8.9 | 151.7 / 60.9 → 69.5 / 17.1 |
| **7** · Word Thief | 3,856 / 4,330 → 3,775 / 3,730 | 331.1 / 400.7 → 227.8 / 139.5 | 18.2 / 22.5 → 17.7 / 26.1 | 22.6 / 63.4 → 17.8 / 22.8 | 47.9 / 72.2 → 40.1 / 11.9 | 62.3 / 89.6 → 54.9 / 23.3 |
| **8** · Pull! | 4,948 / 5,184 → 3,794 / 3,646 | 580.9 / 691.5 → 188.5 / 131.5 | 18.3 / 33.4 → 17 / 21.1 | 21.6 / 45.6 → 17.3 / 24 | 69.1 / 5.6 → 41.6 / 3.4 | 93 / 24.3 → 64.7 / 17.5 |
| **9** · Checkout | 5,390 / 4,786 → 3,832 / 3,559 | 427.9 / 541.1 → 318.7 / 144.6 | 23.7 / 54 → 17.7 / 21.2 | 20.4 / 46.8 → 18.3 / 34.3 | 45.7 / 8.1 → 66.2 / 14.9 | 93.1 / 50.3 → 73.9 / 65 |
| **10** · Bonk | 4,406 / 4,401 → 3,667 / 3,673 | 352.5 / 285.9 → 602.3 / 131.7 | 23.2 / 27 → 17 / 18.3 | 21.8 / 33.2 → 17.4 / 19.4 | 657.5 / 8.5 → 33 / 2.3 | 695.3 / 238 → 48.9 / 19.4 |
| Don’t Break the Chain † | 4,128 / 6,689 → 3,618 / 3,699 | 427 / 752.5 → 140.2 / 126.4 | 30.4 / 98.7 → 17.1 / 24.8 | 25.2 / 50.4 → 17.6 / 21.6 | 126.1 / 23.7 → 43.2 / 3.8 | 165.5 / 100 → 59.1 / 23.5 |
| Strikeout | 6,126 / 4,100 → 3,563 / 3,749 | 555.3 / 224.7 → 130.3 / 224.9 | 21.5 / 33.6 → 17.8 / 22.9 | 17.9 / 29.4 → 20.6 / 59.5 | 38.1 / 6.1 → 43.2 / 25.4 | 469.7 / 22.1 → 59.6 / 69.9 |
| Swapword | 4,323 / 5,452 → 3,663 / 3,643 | 446.7 / 408 → 265.7 / 107.6 | 20.8 / 32.1 → 18.3 / 31.5 | 26.1 / 86 → 20.1 / 36.6 | 45.7 / 108.5 → 37.9 / 11.9 | 98.5 / 197.5 → 89.3 / 180.1 |
| Nucleus | 6,061 / 4,598 → 3,724 / 3,555 | 893.5 / 340.8 → 223 / 132.2 | 21 / 29.3 → 17.8 / 27.4 | 19.7 / 41.1 → 21 / 43.4 | 410.4 / 29.3 → 44 / 21.3 | 417.2 / 39.9 → 89.8 / 241.3 |
| Exact | 4,082 / 3,951 → 3,673 / 3,552 | 424.7 / 245.6 → 185.2 / 121.1 | 17 / 26.7 → 18 / 24.4 | 18 / 26.9 → 18.1 / 20.9 | 39 / 4.7 → 20 / 4.2 | 53.7 / 23 → 74.7 / 20.6 |
| Forage | 4,546 / 4,998 → 3,610 / 3,603 | 349.5 / 519.2 → 104.8 / 150.4 | 26.1 / 91.9 → 16.7 / 21.4 | 19.4 / 39.2 → 17.8 / 22.5 | 24 / 9.2 → 22.5 / 6.2 | 34.3 / 32.1 → 45.2 / 49.5 |
| Counterweight | 5,171 / 5,578 → 3,649 / 3,546 | 800.6 / 800.5 → 184.1 / 110.9 | 20.8 / 30.6 → 18.8 / 22.9 | 22.4 / 51.6 → 17.8 / 24.6 | 121.5 / 55.5 → 15.5 / 18.4 | 127.7 / 63.4 → 84 / 26.3 |
| Lookout | 5,361 / 6,186 → 3,627 / 3,542 | 591.7 / 848.8 → 166.4 / 151.5 | 28.3 / 78.7 → 18.1 / 18.5 | 20.5 / 50.9 → 17.4 / 33.8 | 20 / 8.7 → 29.3 / 10.2 | 85.3 / 113.6 → 46.2 / 43.2 |
| Ascend | 4,479 / 3,931 → 3,475 / 3,693 | 405.5 / 243.4 → 138 / 201.6 | 25 / 46.1 → 17.1 / 24.3 | 18 / 22.7 → 19.1 / 35.4 | 160.4 / 3.7 → 47.5 / 27.6 | 171.7 / 24.5 → 77.7 / 41.6 |
| Ballpark | 4,536 / 5,255 → 3,519 / 3,635 | 526.9 / 520 → 128.1 / 290.1 | 21.5 / 38.6 → 16.6 / 18.7 | 20.4 / 30.8 → 17.9 / 32.6 | 180 / 70.5 → 52 / 11.9 | 211.2 / 99.3 → 66.7 / 21.8 |
| Fragile | 4,711 / 3,674 → 3,439 / 3,695 | 761.7 / 101.1 → 136.4 / 151.1 | 17.9 / 24.9 → 19.5 / 30 | 20.2 / 40.5 → 22.6 / 46.4 | 48.5 / 2.6 → 41.4 / 10.1 | 53.4 / 28.4 → 48.7 / 29.8 |
| Interlock | 6,621 / 6,372 → 3,434 / 3,468 | 1,337.3 / 1,196.1 → 93 / 99 | 25 / 50.4 → 16.9 / 19.4 | 21.8 / 32.1 → 17.1 / 19.6 | 46.4 / 17.2 → 46.3 / 3.3 | 56 / 19.2 → 55.6 / 16 |


The raw data is in [quick-before.csv](quick-before.csv) and [quick-after.csv](quick-after.csv). See [the baseline](quick.md) for the method. The repeats and a real finish are below.

### Repeating the slower measurements

I repeated every game and size with a longer Play wait, longest opening frame, mean frame or p95 input delay. [Each row](quick-paired.csv) is the median of three runs per build in alternating order on the same two local servers. That is 120 starts, 720 contacts on stage, no sampled blank and no page exception. These are the 20 combinations selected for a slower result. They are a different sample from the 48 above.

| Measure in ms | Before | First shared build | Lower in |
|---|---:|---:|---:|
| Play | 3,754.7 | 3,600.7 | 17 of 20 |
| Longest start frame | 188.6 | 144.4 | 17 of 20 |
| Mean frame | 18.1 | 17.5 | 19 of 20 |
| Frame p95 | 25.9 | 23.1 | 15 of 20 |
| Input p95 | 14.6 | 23.9 | 4 of 20 |
| Next frame p95 | 41.5 | 50.2 | 7 of 20 |
| Opening main thread | 1,948.4 | 1,308.9 | 20 of 20 |
| Main thread per second in play | 197.3 | 250.8 | 3 of 20 |

The first touch followed GO by 607.9 → 420.4 ms at the median, and the first mouse press by 693.7 → 445.7 ms. The original probe gets the board size from the browser before starting to send contacts. With less work at GO it starts sending them earlier. The median first event took 22.1 → 36.5 ms at 390 and 3.6 → 6.6 ms on desktop. For the following five together it was 15.2 → 15.0 ms and 2.7 → 2.6 ms. The animation at GO ends after 450 ms. To test this without the difference in start times, send contacts at 375 ms intervals measured from the actual GO frame, bypassing the intermediate measurement calls.

### A full round through the server

`quick-round.ts` reads the tiles in a live local Exact deal, solves the target with the actual controls and opens the answer. An initial three-pair check timed from outside the page. The largest gap during the finish went from 63 to 202 ms. To distinguish the work at the last move from the time the test spent polling, the follow-up records the click and the first DOM update in the page itself. I retained the external measures as well.

| Three new pairs at 390, median ms | Before | First shared build |
|---|---:|---:|
| Play | 3,972.6 | 3,537.3 |
| Longest gap during moves | 76 | 57 |
| Frame p95 in the finish | 27.8 | 26.1 |
| Longest gap during finish | 86 | 96 |
| Last tile click to enabled performance button | 3,792 | 3,804 |
| Continue click to rendered answer | 180 | 164 |
| Before final test gesture to button found externally | 4,100 | 4,172 |
| Before Continue test gesture to answer found externally | 754 | 673 |

All six rounds showed the correct target and a solution. They had no page errors or sampled blank. Each switched from 378 scripts before the final move and none during the finish to none and 112, respectively. The later code has no game-art collection. The larger gap was in board measurement, described below.

## Ready starts and desktop loading

In all 48 runs in the first shared build, the loading picture still covered a ready 2D count. Its median hold was 289.2 ms, ranging from 203.5 to 727.3. On desktop all 24 rounds first asked for the DeskFrame script only 117.8 to 586.3 ms before input opened, with a median lead of 205.9 ms. The first contact was slower on the narrow viewport in several repeats. I will compare it separately from the later contacts.

Joe asked for the ready-start approach in [Puzzles B, 16a7ae96d](https://github.com/Joefed98/brain-blitz-duel/commit/16a7ae96d). Remove the extra loader picture on a ready 2D count and start on a full-opacity intro. Retain the hold for instructions and a 3D scene. Keep the screen's timestamp rounding and the full countdown, and protect the timer display against an old menu sample. Check the same tick sequences against the original and examine the actual numbers shown by the built route.

Use [the matching desktop load work from aed46074b](https://github.com/Joefed98/brain-blitz-duel/commit/aed46074b) so the computer has the whole count to prepare its frame. Reuse the loaded components and the unchanged side panels between timer updates. Verify panel geometry, text, timers and first input. The ten targets remain the ones identified in the first shared comparison, in that order. A further sample to check this common change does not open more games for tuning.

A finish check also exposed a shared frame cost. On both builds the tray's animation-frame callback re-read the board geometry during Exact's finish. On one shared run Chromium attributed 129 of 132 ms there to forced style and layout. Both tray and puzzle-frame observers disconnected and reobserved the same elements on every change to the subtree, producing fresh measurement calls. I will test the size subscription and desktop key-label batching in the same Puzzles B change, keeping the existing placement rules and event handlers. A later test will separate what this removes from the work of drawing the finish.

## The ready count in the same 24 games

All 48 runs showed the count without a second loader cover. The first request for the desktop frame went from 205.9 to 3,365.3 ms ahead of input at the median (3,186.8–3,684.2 ms after the change). The median loading picture went from 744.4 ms originally to 416.2 in the first shared build and 146.8 here. The elapsed, capped clock still showed all three digits on exactly the original samples in 2,048 simulated sequences. The quick 2D starts had no initial hold. The full instructions retained theirs.

[The ready-count measurements](quick-ready.csv) use the same fresh-browser procedure. I have kept the earlier measurements in [quick-after.csv](quick-after.csv). Compared with that first shared build, this separate run saved another 110 ms at Play. Median longest opening frame rose from 160.1 to 237.1 ms, in-play mean interval rose from 17.9 to 18.5 ms and p95 input delay rose from 24.3 to 32.5 ms. The individual starts include different deals and host load. Neither the first nor this screen is a paired speed test.

The separate first request on a newly started local Node process took 4,409 ms for the Exact deal alone (7,743.6 ms to play, longest start frame 347.3 ms, mean frame 16.8 ms, input p95 18.8 ms). The following 390 Exact start took 4,536 ms to play, including a 420.8 ms loading picture and 3,949.5 ms in the count. This second visit uses the same warm-server condition as the other games. It is the one in the table. The average for Exact went up 2.5 ms against the original. In the matched runs below it fell from 3,708.6 to 3,296.1 ms at 390.

The median of 48 Normal Practice starts went from **4,759.2 → 3,563.2 ms**. Median longest start frame **466.2 → 237.1 ms**, in-play mean frame 21.4 → 18.5 ms, p95 input delay 38.5 → 32.5 ms. 23/24 games had a shorter Play wait averaged over both sizes in this quick screen. 288/288 stage contacts, 0 ms longest sampled blank after the shared changes.

Read each cell **before → after**, in ms. Pairs are **390 × 844 touch / 1440 × 900 mouse**, except the mean / p95 frame columns. Play stops at the first open stage. Input ends at pointer delivery, next frame at the following animation callback. Each value comes from one local Chromium run per size, with six contacts. This is a screen for deciding where to look, with no device tests. Numbers at left keep the ten longest two-size waits from the first shared comparison in order. The right-hand data includes the ready-count follow-up. † held for play review.

| Game | Play | Longest start frame | 390 mean / p95 | Desktop mean / p95 | Input p95 | Next frame p95 |
|---|---:|---:|---:|---:|---:|---:|
| **1** · Roundabout | 4,141 / 4,733 → 3,604 / 3,882 | 444.2 / 284.9 → 245.8 / 319.6 | 20.8 / 43.5 → 19 / 24.5 | 19.1 / 31.7 → 19.1 / 31 | 167.6 / 4.1 → 37.9 / 8.6 | 198.8 / 15.6 → 40.8 / 18.5 |
| **2** · Kakuro | 4,789 / 5,552 → 4,308 / 3,679 | 654.5 / 818.2 → 499.7 / 253 | 21.3 / 34.8 → 27.6 / 57.2 | 20.7 / 51.4 → 18.2 / 29.9 | 147.2 / 25.3 → 78.1 / 8.9 | 152.4 / 76.8 → 80.2 / 27.3 |
| **3** · Integer Pyramid | 5,102 / 3,875 → 3,697 / 3,932 | 646.5 / 324.9 → 282.9 / 207.4 | 19.4 / 26.2 → 17 / 25 | 21.6 / 51.2 → 20.8 / 38.4 | 21 / 9.4 → 36.7 / 22.5 | 32.7 / 36.9 → 46.5 / 31.7 |
| Hundred Metres † | 4,819 / 4,382 → 3,864 / 3,863 | 516.1 / 453.5 → 341 / 279.1 | 21.7 / 40 → 21.3 / 42 | 24.5 / 66.9 → 17.2 / 23.9 | 402.2 / 15 → 175.3 / 7.6 | 423.5 / 137.7 → 322.5 / 25.4 |
| **4** · Tenfall | 4,227 / 4,594 → 3,475 / 3,608 | 469.9 / 383.9 → 281.1 / 199.6 | 20.6 / 30.6 → 18.6 / 23.9 | 37.2 / 126.6 → 17.3 / 20.5 | 46.7 / 62.8 → 34.8 / 5 | 61.1 / 79 → 49.4 / 14.1 |
| **5** · Snap | 4,265 / 5,087 → 3,334 / 3,384 | 443.1 / 462.5 → 176.8 / 147 | 17.2 / 21.4 → 16.9 / 22.1 | 38.5 / 141.5 → 18.7 / 34.4 | 21.5 / 25 → 30.9 / 4.4 | 34.3 / 77.6 → 50.1 / 26.3 |
| True Colours † | 5,401 / 5,633 → 3,568 / 3,666 | 832.4 / 843.3 → 228.4 / 290.7 | 22.7 / 79.8 → 18.5 / 25.6 | 24.8 / 65.9 → 18.3 / 33.9 | 48.3 / 15.2 → 252.3 / 11.1 | 68.8 / 340.4 → 256 / 14 |
| **6** · Who Blows First | 4,978 / 4,414 → 3,808 / 3,666 | 629.9 / 448.1 → 247.3 / 185.4 | 20.6 / 34.7 → 19.5 / 28.3 | 24.7 / 107.6 → 19 / 27.4 | 135.8 / 9.9 → 53.8 / 8.1 | 151.7 / 60.9 → 63.6 / 25.7 |
| **7** · Word Thief | 3,856 / 4,330 → 3,223 / 3,728 | 331.1 / 400.7 → 104.9 / 391.3 | 18.2 / 22.5 → 18.6 / 19.3 | 22.6 / 63.4 → 18.5 / 24.6 | 47.9 / 72.2 → 48.5 / 6.1 | 62.3 / 89.6 → 58.8 / 16.9 |
| **8** · Pull! | 4,948 / 5,184 → 3,417 / 3,550 | 580.9 / 691.5 → 149.6 / 372.8 | 18.3 / 33.4 → 17 / 25.4 | 21.6 / 45.6 → 25.1 / 54.1 | 69.1 / 5.6 → 46.9 / 38.5 | 93 / 24.3 → 64.2 / 51 |
| **9** · Checkout | 5,390 / 4,786 → 3,325 / 3,599 | 427.9 / 541.1 → 102.5 / 304.5 | 23.7 / 54 → 18 / 23.4 | 20.4 / 46.8 → 18.4 / 31.6 | 45.7 / 8.1 → 44.1 / 32 | 93.1 / 50.3 → 61.9 / 74.9 |
| **10** · Bonk | 4,406 / 4,401 → 3,289 / 3,505 | 352.5 / 285.9 → 93 / 147.4 | 23.2 / 27 → 17.1 / 24.3 | 21.8 / 33.2 → 20.2 / 38.3 | 657.5 / 8.5 → 34.7 / 11.2 | 695.3 / 238 → 49 / 30.6 |
| Don’t Break the Chain † | 4,128 / 6,689 → 3,454 / 3,380 | 427 / 752.5 → 188.5 / 145.7 | 30.4 / 98.7 → 18.1 / 21.9 | 25.2 / 50.4 → 17.5 / 22.3 | 126.1 / 23.7 → 50.9 / 15.2 | 165.5 / 100 → 55.5 / 37.9 |
| Strikeout | 6,126 / 4,100 → 3,529 / 3,586 | 555.3 / 224.7 → 179.7 / 272.8 | 21.5 / 33.6 → 17.8 / 28 | 17.9 / 29.4 → 20.6 / 49.1 | 38.1 / 6.1 → 21.8 / 18.6 | 469.7 / 22.1 → 41 / 76.6 |
| Swapword | 4,323 / 5,452 → 3,321 / 3,500 | 446.7 / 408 → 118.2 / 192.8 | 20.8 / 32.1 → 21 / 37.8 | 26.1 / 86 → 19.6 / 30.3 | 45.7 / 108.5 → 33 / 15.9 | 98.5 / 197.5 → 152.6 / 67.9 |
| Nucleus | 6,061 / 4,598 → 3,559 / 4,609 | 893.5 / 340.8 → 250.7 / 624.4 | 21 / 29.3 → 18.8 / 23.4 | 19.7 / 41.1 → 19.3 / 32.4 | 410.4 / 29.3 → 64.3 / 33.7 | 417.2 / 39.9 → 77.4 / 101.8 |
| Exact | 4,082 / 3,951 → 4,536 / 3,502 | 424.7 / 245.6 → 520 / 159.2 | 17 / 26.7 → 19.2 / 23 | 18 / 26.9 → 17 / 21.6 | 39 / 4.7 → 18.4 / 8.5 | 53.7 / 23 → 193.8 / 24.7 |
| Forage | 4,546 / 4,998 → 3,672 / 3,499 | 349.5 / 519.2 → 286.4 / 261 | 26.1 / 91.9 → 17.4 / 18.9 | 19.4 / 39.2 → 18.2 / 28.5 | 24 / 9.2 → 51.6 / 6.8 | 34.3 / 32.1 → 66.7 / 67.7 |
| Counterweight | 5,171 / 5,578 → 3,326 / 3,446 | 800.6 / 800.5 → 151.7 / 223.9 | 20.8 / 30.6 → 16.6 / 18.1 | 22.4 / 51.6 → 17.8 / 23.3 | 121.5 / 55.5 → 44.9 / 7.1 | 127.7 / 63.4 → 57.8 / 19.8 |
| Lookout | 5,361 / 6,186 → 3,421 / 3,439 | 591.7 / 848.8 → 140.1 / 199.4 | 28.3 / 78.7 → 17.1 / 23 | 20.5 / 50.9 → 17.6 / 35.8 | 20 / 8.7 → 44.6 / 6.2 | 85.3 / 113.6 → 76.2 / 49.3 |
| Ascend | 4,479 / 3,931 → 4,015 / 3,876 | 405.5 / 243.4 → 465.2 / 462.2 | 25 / 46.1 → 21.5 / 30.9 | 18 / 22.7 → 18.6 / 38 | 160.4 / 3.7 → 45.5 / 9.6 | 171.7 / 24.5 → 72.6 / 42.4 |
| Ballpark | 4,536 / 5,255 → 3,388 / 3,721 | 526.9 / 520 → 117.7 / 429.1 | 21.5 / 38.6 → 18.2 / 22.7 | 20.4 / 30.8 → 19.2 / 28.3 | 180 / 70.5 → 54.9 / 7.9 | 211.2 / 99.3 → 69.7 / 32.5 |
| Fragile | 4,711 / 3,674 → 3,660 / 4,300 | 761.7 / 101.1 → 327.7 / 460.1 | 17.9 / 24.9 → 19 / 25 | 20.2 / 40.5 → 20.7 / 33.2 | 48.5 / 2.6 → 43.9 / 41.5 | 53.4 / 28.4 → 53.3 / 67.5 |
| Interlock | 6,621 / 6,372 → 3,296 / 3,373 | 1,337.3 / 1,196.1 → 186.8 / 152 | 25 / 50.4 → 18.4 / 21.9 | 21.8 / 32.1 → 18.2 / 19.9 | 46.4 / 17.2 → 52.4 / 4.1 | 56 / 19.2 → 64.6 / 16.6 |

### Contacts scheduled from GO

`first-contact.ts` sends six contacts at 375 ms intervals from GO in fresh contexts. It does no intervening size lookup through Playwright. I alternated three pairs per game and size. The runs at 390 cover Roundabout, Snap, Exact and Bonk, those at 1440 Roundabout and Bonk. [Per-game figures](quick-contact.csv) include actual arrival times. This compares the original build with the ready countdown. The 216 contacts all landed on stage with no page exception or sampled blank.

| Elapsed ms | 390 × 844 | 1440 × 900 |
|---|---:|---:|
| Play, median | 3,730.4 → 3,388.3 | 3,887.8 → 3,551.3 |
| Mean frame in play, median | 17.9 → 16.9 | 18.4 → 17.8 |
| First contact issued after GO, median | 389 → 377 | 378 → 378 |
| First input delay, median | 34 → 31 | 6 → 4 |
| Later input delays, median | 16 → 15 | 2 → 3 |
| All input delays, p95 | 50 → 47 | 11 → 12 |
| To following animation callback, p95 | 64 → 69 | 22 → 41 |

The first-contact penalty in the 120 repeats did not recur at matched offsets. Tail latency to the next animation frame remains uneven. Both games in the mouse comparison are in the fixed ten.

### What actually appeared

[A separate pass at 390 × 844](quick-digits.csv) sampled the production route each animation frame from the Play click to the first open stage. All 24 showed `3`, `2`, `1` in order. The intro's opacity at the first visible digit was 1 every time. None had the extra loader cover, a blank sample or a page error. The first visible digit took 67–603 ms, median 117.5. The visible count lasted 3,139–3,495 ms, median 3,244.5. These figures include local scheduling and layout.

Six more local Exact finishes reached the box and the answer with no exception or blank. At the median the first open stage came at 3,921.4 → 3,684.8 ms. The longest gap during play was 101 → 72 ms, the longest during the finish 129 → 244 ms, last click to box 3,784 → 4,074 ms and Next to answer 222 → 201 ms. The three slowest candidate finish frames landed at different places. In one, Chromium attributed 314 ms to a message callback. In another it found consecutive long frames, one with 71 ms in tray placement. Deferring downloads protects the opening, but the finish still has work to do.

A fresh local Node process needed 2,355–5,267 ms to import the deal module across six starts. Three original starts had median 3,362 ms, three changed starts 3,983 ms. The same four seeded Exact deals took 10–324 ms apiece after import. In a separate 3,541 ms process profile, 1,690 ms went into compiling the module graph. This is a cold local Node cost. It does not measure a hosted worker or justify turning Play into a request for a speculative puzzle. I have parked splitting the generator graph.

### Follow-up on frame costs

I instrumented the DOM reads separately from the timings. In the 390 run, Tenfall and Word Thief each had 19 slow reads of the width of already fitted text in the two seconds after GO. Across Roundabout, Kakuro, Tenfall, Snap, Word Thief and Exact the counts also forced style and layout at GO by reading the layer's width, taking 9.2–21.5 ms at 390 and 9.8–26.8 ms on desktop. I will check whether the header can leave unchanged labels alone and whether the browser can start the same transition without that read. Preserve the full label, its refit on resize, both GO states, motion preferences and the first playable frame.

### Local checks

**First shared build**

- **Pass** · production build, TypeScript (`tsc --noEmit`), `duel-start-check`, `game-code-split-check`, `intro-demo-check`, `intro-score-text-check`, `moments-countdown-check`, `moments-group2-check`, `reveal-score-check`, `reveal-views-check`, `round-end-check`, `round-release-check`, `sound-controls-check`, `sound-manifest-check`, `sound-moments-check`, `sound-on-demand-check`, `sound-settings-check`, `staged-demos-check`.
- **Fail** · ESLint on the existing files, 522 → 509 errors with 10 warnings. None on the added lines.

**Ready countdown and desktop panel**

- **Pass** · production build, the 2,048 clock comparisons, 48 Normal starts (`performance.ts`), 36 matched starts (`first-contact.ts`), six local solves (`quick-round.ts`), 24 visible countdowns.
- **Timeout** · I passed all 24 IDs to `puzzle-frame-check`, including arcade games that never render the puzzle tray. This invocation waited for a placed tray, which cannot appear on that screen. The check's own roster is the right way to test this frame.
- **Pass** · TypeScript (`tsc --noEmit`), ESLint on `first-contact.ts`, stored-run comparison (452/452), `git diff --check`. The hash of `bun.lock` matches the original.
- **Pass** · `design-lint-check`, `desktop-buttons-check`, `duel-start-check`, `frame-timer-check`, `game-code-split-check`, `game-guide-check`, `intro-demo-check`, `intro-score-text-check`, `moments-countdown-check`, `moments-group2-check`, `reveal-score-check`, `reveal-views-check`, `round-end-check`, `round-release-check`, `sound-controls-check`, `sound-manifest-check`.

- **Pass** · `sound-on-demand-check`, `sound-settings-check`, `staged-demos-check`, `desktop-geometry-check` (112 geometries, including window resizing, keys and touch).
- **Timeout** · `sound-moments-check` reached 300 s with concurrent checks. Its first shared run passed in 228 s.
- **Fail** · ESLint on the ten existing source files (587 → 582 errors, 23 warnings each). Seven formatting findings touched changed lines and the new `boardSizes.ts` had one. I corrected just those hunks. ESLint passed on the three new or formatted audit scripts.
- **Failed and interrupted** · `practice-flow-check` under concurrent load. In the first 375 × 667 start of Flip, a 3D game, the trace recorded 18,532 ms between the held count and a drawn arena, no GO sample and a gap of 1,850 ms. Both starts timed out and a grade check timed out. I stopped this run as unfinished contexts accumulated. The reported 14 passes and 21 failures include tests that then had no open browser.

### Keeping the game name still while the timer moves

The slow reads came from the title. I counted the React calls in a copy of the local harness bundle with an instrumented `FitText`. One quick start per game at 390 × 844, identical seed 41030 and stepped clock. The first interval ends 680 ms after the stage opens, followed by two seconds with no touches.

| Game | Title renders through the start | During the next two seconds | Score renders during those two seconds |
|---|---:|---:|---:|
| Tenfall | 9 → 1 | 20 → 0 | 24 → 24 |
| Word Thief | 10 → 1 | 20 → 0 | 20 → 20 |
| Exact | 9 → 1 | 19 → 0 | 19 → 19 |

`FrameLabel` now reuses the fitted title while its inputs stay the same. Its existing resize observer still measures changes in width. The score, timer and controls keep their own updates.

At GO, the bolt and word use CSS `@starting-style` to enter from the original phase 0. Browsers without support keep the old layout read. In Chromium the previous path, new path and fallback all had identical transition properties, endpoint values and durations for regular, final, reduced-motion and reduced-motion final rounds. The word and bolt stayed transparent to pointer input. This probe used the real layer and CSS with a placeholder path inside the bolt and the edge-flash call stubbed. In each of the four cases the layer's forced width reads were 1 → 0, with 1 on fallback. The hold, exit and removal times and start gate are untouched.

### Follow-up checks

- **Pass** · `desktop-no-cut-check`, 25 screens, two sizes, 54 candidate texts. Its synthetic screens also logged missing arcade checkpoints, including Tenfall. Check that game with real recorded inputs.
- **Fail** · `puzzle-frame-check` on its default roster reported one issue under load. In Strikeout the reduced-motion win was still at 0.2 opacity at the check's sample. Keep the assertion and check again in isolation.

### A title that stayed small after resizing

On both the ready build and the title reuse trial, narrowing 390 → 320 and returning to 390 left a long name at 17 px. It had started at 20 px. The example was Don’t Break the Chain in the shared header. At 320 the title shrank to exactly 179 px wide, and that same 179 px was all it measured when the parent widened again. Word Thief and Who Blows First did not need to shrink.

Let the title take the available width inside its label. The observer can then see the width return. Check against the previous title and the production CSS at 390, 375, 390, 320 and 390, including long names, with the same game code and no change to the round header's height.

The production build showed 20 → 20 → 20 → 17 → 20 px for Don’t Break the Chain. Word Thief, Who Blows First, Roundabout and Integer Pyramid all stayed at 20 px. All 25 measurements fitted the available width. Each start showed all six GO transitions with zero forced width reads by the GO layer.

- **Pass** · `app-moments-check`, `design-lint-check`, `desktop-buttons-check`, `duel-start-check`, `frame-timer-check`, `game-motifs-check`, `haptics-check`, `header-line-check`, `header-overcharge-check`, `moments-countdown-check`, `moments-decisions-check`, `moments-final-check`, `practice-progress-check`, `score-bug-check`. Repeated the two header checks, timer, score, countdown and design lint after the CSS correction. All six passed.
- **Timeout** · `celebrations-check` at 300 s.
- **Fail** · ESLint on 12 existing files against the build before the countdown change, 588 → 576 errors, 23 warnings on each side. None reported on the new lines. **Pass** on `boardSizes.ts`, `quick-round.ts`, `whack-combo.ts` and `first-contact.ts`.

### Final shared screen

[All 24, before and after](quick-shared.md) compares the baseline `e7f235eeb` with this build. Same procedure as [the first screen](quick.md) with 48 fresh contexts on each side. No contact missed the stage and there were no sampled blank frames or page errors. These measurements cover the two viewport sizes in local Chromium.

| Measure in ms, median across contexts | Original | Ready count | With title and GO work |
|---|---:|---:|---:|
| Play to open stage | 4,759.2 | 3,563.2 | 3,573.2 |
| Longest start frame | 466.2 | 237.1 | 232.6 |
| Mean frame during play | 21.4 | 18.5 | 18.2 |
| Input p95 | 38.5 | 32.5 | 25.8 |

All 24 games started sooner and had shorter worst opening frames when averaging their two sizes against the original. In play, 21 had a shorter average frame. The three with longer frames were Lookout (+2.2 ms), Pull! (+1.9 ms) and Fragile (+1.2 ms). The input tail still varied widely on six contacts. 13 games had shorter average p95 input delay and 17 had a shorter wait to the next animation callback. The medians on all 48 starts fell from 40.2 to 28.1 ms for p95 frame time and from 78.3 to 50.5 ms for p95 time to that next callback.

A separate trace counted reads taking over 0.6 ms directly inside `FitText` in the two seconds after GO. At 390 × 844 across Roundabout, Kakuro, Tenfall, Snap, Word Thief and Exact the combined count fell from 45 to 3. Tenfall went from 19 to 0 and Word Thief from 19 to 1. At 1440 × 900 there were none in either build. The trace also showed some expensive board sizing during desktop start. This is a reason to look at the individual games.

### Full round and desktop recheck

- **Pass** · `quick-round.ts` on six different live local Exact deals at 390 × 844. Three alternating pairs, ready count → title and GO. All six earned “Spot on” and reached both the box and the answer. Each requested zero scripts during moves and 112 at the end. No page errors or sampled blank. Median ms from the last move to the box 4,052 → 3,969 and from Continue to the answer 242 → 225. The largest finish gap fell from 356 to 256 ms, but the p95 finish frame rose from 46.9 to 66.9 ms and the largest gap during moves rose from 79 to 150 ms. Those real waits still vary by deal and run.
- **Fail → pass** · `arcade-play-check.ts fragile --desktop` against the local production stages, 18.7 → 17.0 ms with the existing 18.3 ms limit. This is one paired run at 1440 × 900 and 1920 × 1080. It doesn't erase earlier failures or establish a device frame rate. Neither build changed the incoming revision 2 game.

### Repeating the three longer mean frames

The [48 starts](quick-smooth.csv) showed slightly longer mean frames for three games. To compare directly I restarted the original production build and rebuilt the shared work at `c3d02d821` on its own local port. The two servers have separate local databases. Three pairs per game and size, alternating order, Normal, fresh contexts, ten contacts over four seconds. Each build dealt its own boards. Medians in ms, original → shared. [Each run](quick-repeat.csv) includes the full mean from GO and a second calculation after the first half second, to locate the slow frames. The latter does not replace the full mean or any check.

| Game | Width | Play | Longest start frame | Mean / p95 frame | Input / next frame p95 | Mean frame after 500 ms |
|---|---:|---:|---:|---:|---:|---:|
| Fragile | 390 | 3,589 → 3,480 | 117 → 180 | 17.4 / 18.5 → 17.9 / 21.1 | 38.3 / 51.7 → 40.5 / 55 | 16.7 → 16.8 |
| Fragile | 1440 | 3,966 → 3,473 | 228 → 204 | 18.3 / 19.9 → 18.4 / 20.8 | 6.6 / 15.9 → 5.3 / 20.2 | 16.9 → 16.9 |
| Lookout | 390 | 3,875 → 3,336 | 279 → 188 | 18.2 / 24.3 → 17 / 21.5 | 18.7 / 82.5 → 33.6 / 60.6 | 17.2 → 16.9 |
| Lookout | 1440 | 3,831 → 3,512 | 234 → 224 | 19 / 39.6 → 18.4 / 39.9 | 10.9 / 100 → 9.2 / 91.7 | 18 → 18.5 |
| Pull! | 390 | 4,296 → 3,602 | 229 → 350 | 18.7 / 27.3 → 18.1 / 25.1 | 44.9 / 62.5 → 49.2 / 62.8 | 17.3 → 17.6 |
| Pull! | 1440 | 3,646 → 3,436 | 131 → 252 | 17.6 / 22.1 → 17.8 / 25.4 | 11 / 19.4 → 8.8 / 23.2 | 17.2 → 17.3 |

All 360 contacts reached the stage. There were no page errors or sampled blank frames.

For Fragile the largest frame began at GO in 11 of 12 starts. In every trace the long animation frame at GO included the canvas stage's frame callback. The callback took 158–300 ms before and 146–290 ms after. It accounts for a large share of that first pause on both builds. The short mean on that game still rose by 0.5 ms at 390 and 0.1 ms on desktop. The three-pair comparison cannot distinguish a change that small from host and board variation. Fragile has no individual pass in the ten.

**Pass** · TypeScript `tsc --noEmit` after the title and GO work.

- **Fail → pass** · `arcade-play-check.ts fragile --desktop` on the same two production builds as the table, 18.4 → 16.8 ms against the 18.3 ms limit. This run lasted about 15 seconds, longer than the four-second samples above.
- **Harness error on both builds** · `arcade-play-check.ts fragile` without the desktop switch imports `/src/lib/arcade/cross.ts`. The production server serves compiled modules and could not fulfil the import. Neither run measured any ticks. Use a local development server for this check.
