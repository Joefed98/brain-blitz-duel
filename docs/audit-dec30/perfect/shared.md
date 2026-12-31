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


The raw data is in [quick-before.csv](quick-before.csv) and [quick-after.csv](quick-after.csv). See [the baseline](quick.md) for the method. Repeats for the slower individual measurements and a check through to the answer are still in progress.
