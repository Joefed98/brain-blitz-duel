# Three Cups · eighth in the fixed ten

## Before editing

The [39-game sweep](performance.md) ranks Three Cups eighth. The first opportunity to pick was 12,035 ms after Play at 390 × 844 and 11,439 ms at 1440 × 900. The shared work brought these down to 11,167 and 10,705 ms. The longest gaps in the opening fell from 1,113 to 824 ms and from 790 to 628 ms.

There are two distinct waits. Before the shared changes the table arrived after 5,138 and 4,534 ms. Afterwards it arrived after 4,265 and 3,787 ms. On the reference Normal deal, cup tracking begins before picking. The first legal pick still opens 6,900 ms into the round. That includes the lead-in, seeing the charge, lowering the cup and following four 800 ms moves. The deal sets this time for both players. Shortening it would change the competition.

The two-second sample after the first pick opens averaged 22.9 → 18.7 ms per frame at 390 and 17.7 → 16.8 ms on desktop. Input was 42 → 44 ms and 17 → 6 ms. Only the first of the three presses can be a pick in this heat. The later ones land while the result or next charge is showing. The standard sample misses most of the part where seeing each position actually matters. I will measure the shuffle too.

## Findings

I counted renderer and event work in a copy of the shared build, with the browser clock controlled. The figures agreed on the narrow and desktop runs. These counts are separate from the timed samples.

- In 368 ms inside a single swap the stage, lamps and canvas each ran 26 times. There were only 22 different cup poses. Nothing changed about the number of lamps, the slots or the keyboard controls. Each update removed and registered the same keyboard listener again.
- In 368 ms of the pick window it painted the table 26 times. Every drawing of the cups and room was the same. The little dial is the moving part here.
- Each move already has the right time and trajectory. A frame between move boundaries needs only another sample of those positions and a canvas paint. The React stage still needs to see every move boundary for the swap sound, and every phase change for the charge, result and buttons.
- The first Normal browser solves picked the correct slot eight times apiece, including off-centre presses, mouse, emulated touch and number keys. Early inputs while cups were moving did nothing, as intended. Each accepted pick landed 215 ms into its own window and both server paths gave 200. I found no reason to change those inputs.

### Checking the moving part and the layout

During the 3.2 seconds of the first Normal shuffle, I counted 183 table paints but only 168 animation frame callbacks at 390. On desktop I counted 207 and 184. The longest gaps between paints were 151 and 76 ms. Painting the table twice between refreshes cannot fill a missing frame. These observations are from one live run at each size on the build with the shared launch changes.

I saved the first pick window on the original build at every level at 375 × 667, 390 × 844, 1280 × 720 and 1440 × 900. The table filled 375 × 615, 390 × 792, 488 × 667 and 616 × 840 px on Normal. Across all 16 layouts the 23 px figure fit inside the dial, all 128 lamps fit and none of the 48 tap columns overlapped. A hit test at nine positions on each column found the correct button 432 times.

## Plan

Draw the moving cups on the existing animation clock, keep the frame at the current position through a resize, and stop repainting the stationary table while a player chooses. Keep the hit columns and the lamp row when their state is unchanged. Register the keyboard listener only while the game needs it. Check paths and frames against the original, including fake and double swaps, and compare the server logs from the same controls. Preserve the cue points, the dial, the finish, the replay, the clock, every hit area and all scoring rules.

## How the drawing changed

During a swap only the canvas needs each new position. The same animation clock now sends those positions straight to the canvas until the next move. A cue boundary, a change of phase, a change of resolution or the time limit hands the frame back to the stage. A resize uses the newest picture of the move. This avoids jumping back to where the cups were when the stage last updated. At rest the dial can tick without repainting the empty cups. The lamps redraw when their contents or size change. A single key listener and the original tap columns call the current pick handler.

The first implementation still made 27 paints for 23 distinct pictures inside a 368 ms slice of a swap. It had cut stage renders from 26 to four, but those four updates from elsewhere on the page were painting the most recent picture again. The next version reused the picture when the clock time stayed the same.

### Timing the edge of a pick

My first extra test measured from the frame where it saw the stage. This was 16 ms after the game clock started on both builds. The test failed its 2 ms comparison even though both builds logged the same eight picks. I repeated it using a copy of each browser build that also exposed the round clock to the test. The tolerance stayed at 2 ms.

The test presses a wrong cup before the window opens, then the right one either 28 ms after it opens or 48 ms before it closes. It alternates those times over all eight heats. On desktop it also sends a held digit. Only the eight deliberate inputs should count. The slower picks cost six points in this test.

Both original and final builds accepted the same eight slots at precisely 28 and 2,152 ms into the 2,200 ms windows. The keyboard and touch-emulation logs matched, with a score of 194 through both graders. No early or held input appeared in those logs.

### Measuring the actual work

For each row I ran the same controlled 368 ms of Normal on the two builds. The counts came out the same on narrow and desktop. The 26 former stage updates each removed and added the key listener. This table counts those 52 changes. A page-wide counter also saw two other listener operations in one window per size.

| Activity | During a swap | During a pick |
|---|---:|---:|
| Stage renders | 26→4 | 26→4 |
| Log replays to get the current phase | 22→0 | 22→0 |
| Board renders | 26→0 | 26→0 |
| Lamp row renders | 26→0 | 26→0 |
| Table paints | 26→23 | 26→0 |
| New pictures in those paints | 22→23 | 1→0 |
| Dial renders | 0→0 | 26→24 |
| Listener changes | 52→0 | 52→0 |

The board was already on screen at the start of each sample. During the swap the canvas still drew every moving picture. During the pick the dial used the round clock directly. A pick or a change of phase puts the stage back in charge of the next frame.

### What the pictures showed

I compared the lift, first and last swaps and pick windows, first result and finish on Normal at 375 × 667 and 1280 × 800. The first pass over full screenshots picked up small differences, including 4 × 4 sparks outside the cup art. I then compared the actual canvas pixel data against the build immediately before this change, with the same shared effects on both sides. All 14 images matched byte for byte. The board, hit columns, cue points, game art and scoring still describe the same shuffles. The guide, demo, tile, brief and game page describe the same game and needed no change.

## Another delay during the result

In the first four alternating pairs after the shuffle changes, Play to pick was 11,023→10,795 ms at 390 and 11,621→11,043 ms on desktop. Live frames were 17.4→19.2 and 19.4→18.1 ms. The slower narrow frames came after the pick. The first pick itself took 55.8→30.2 ms to reach a frame, but a later task took 295 ms in one run. The single narrow run also waited 1,073 ms for its first callback, including a 1,059 ms browser task starting 8 ms after Play. In the four paired runs the first callback took 96, 64, 306 and 137 ms.

Once a cup is fully raised, the only movement in the charge is the little arc of light. Those arcs change seven times a second. The board repainted the entire scene on every frame in between. The renderer now skips equal pictures with the same arc. It keeps every change of height, slot, size, raised marker or light. It always draws the finish lights. The clock still runs at the same rate.

Across the same 368 ms of a raised cup in the opening, paints fell from 26 to two. Across 368 ms after the cup settled in the result, they fell from 26 to three. Each pair of counts held on both sizes. This pass also removed a second calculation of the final positions in the result and finish.

An extra check looked at 56,532 adjacent picture pairs across 16 deals. The renderer skipped 30,856 pairs. The check compared every skipped pair's cup data, charge and arc, and checked that changing the light or the slot kept the update. It passed. I repeated the canvas pixel checks, browser solves, layout checks and near-boundary picks above on this version.

## Keeping the whole stage off the animation path

The new pictures cut work and the first pick responded faster in the four short pairs. Mean frames over the next two seconds still took 18.1→18.9 ms at 390 and 20.2→21.4 ms on desktop. In four longer pairs per size, frames took 18.1→17.8 and 18.0→18.8 ms. One desktop press took 353 ms to reach a frame, including 137 ms before dispatch and a 151 ms discrete event callback. The stage still ran 26 times in a 368 ms pick window. Each time it replayed the round or rebuilt everything around a dial.

I extended the same animation clock to the lift and the reveal between picks and gave the dial its own display update during the pick. In two extra runs per build, one at each size, I let three heats go by without a pick, including the last one. I made two wrong and three right picks, all 30 ms before the window closed. Early and late inputs stayed out of the logs. All 80 readings of the dial, the 14 intermediate results, both logs and both graders matched the original. The score was 16.

My extra test also sampled the next heat at a fixed time. In the previous iteration two of those snapshots failed on the comparison builds. The shared desktop build was still showing a result at 9,020 ms and changed at 9,023.8 ms. The original narrow build was showing a result at 8,868 ms and changed at 8,923.7 ms. Both picks were correct. I kept that test as well as checking the actual sequence of phase changes.

## Results with the separate dial

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after the Three Cups work. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 12035 → 11167 → 10722 | 1113 → 824 → 610 | 22.9 → 18.7 → 22.4 | 42 → 44 → 25 |
| 1440 × 900 | 11439 → 10705 → 10779 | 790 → 628 → 659 | 17.7 → 16.8 → 17.8 | 17 → 6 → 9 |

These two single-game runs opened the game in a fresh browser context at each size. The all-game sweeps visit several games before Three Cups. An additional frame at launch can come before there is anything to track. I kept the slower readings here and then reversed the order in consecutive pairs.

## Alternating builds

To separate the game change from the shared work I also ran 2 pairs at each size, reversing the order between passes. Medians in ms, shared → game change. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 11047→10796 | 921→613 | 17.8→22.6 | 47→24 | 14645→12200 | 2830→2410 |
| 1440 × 900 | 10782→11473 | 631→774 | 16.9→26.7 | 11→20 | 15680→16270 | 2790→3320 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 19.6→17.3 | 16.8→16.8 | 75.0→50.8 | 5254→3112 | 4004→1696 | 189→117 |
| 1440 × 900 | 17.5→18.8 | 16.8→25.0 | 49.1→33.1 | 4315→4389 | 3137→2342 | 162→217 |

### Additional comparisons with the original sweep

I ran 4 alternating pairs per size against the first 39-game build. Each cell is the median in milliseconds. CPU counts Chromium process time across cores, so it can exceed wall time.

| Viewport | Play | Start max | Frame | Input | CPU to first move | CPU in play |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 11020→10599 | 677→565 | 17.8→18.4 | 42→30 | 14165→10770 | 2190→1390 |
| 1440 × 900 | 11037→10650 | 581→598 | 19.5→18.1 | 11→10 | 15765→12575 | 2840→1635 |

Each of these four pairs per size covers 9.5 seconds of play, including the lift, shuffle, pick and result. Stage measures Play to the first visible table. The quick test above includes the wait for a legal pick. Input measures the one pick in the sample. Figures are medians in milliseconds.

| Viewport | Stage | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 4232→4045 | 18.1→17.7 | 16.8→16.8 | 50.0→34.3 | 4453→3075 | 3217→1604 | 131→129 |
| 1440 × 900 | 4284→3942 | 18.3→18.1 | 16.8→16.8 | 19.9→12.7 | 4818→3462 | 3500→1733 | 176→173 |

### Which press counted

The original four-pair comparison gives the table at 4,083→3,694 ms at 390 and 4,129→3,741 ms on desktop. In those quick runs I also separated the first press, the one that actually picks a cup, from the other two.

| Screen | Play to first frame | First pick to handler | First pick to next frame |
|---|---:|---:|---:|
| 390 | 127→82 | 28.4→12.2 | 41.4→24.4 |
| 1440 | 221→107 | 4.8→10.1 | 19.2→32.4 |

The updated build reached the pick sooner at both sizes. The desktop press had a slower first response in this test, even though the median of all three presses was slightly faster. The narrow quick runs averaged 0.6 ms longer between frames.

The short test against the shared build also caught a 450 ms desktop frame gap. Its main thread had five tasks over 50 ms starting 498 to 1,296 ms after picking opened. The longest took 349 ms. I saw no such task in either corresponding shared desktop run. I can't attribute all of those stalls to a particular call from timing alone.

### Following the cups

The longer runs also observed changes of phase directly. Here Play ends when picking opens and Press to result ends at the first recorded switch to the result. Both are measured in ms. The two counts cover only the first shuffle. Drawing twice in a single browser frame adds a paint without showing the player another position. Longest paint gap is the median of each run's longest interval between drawings during the shuffle. Each pair of figures compares the build in the first column with the finished change.

| Comparison | Screen | Play to pick | Shuffle paints | Shuffle frames | Longest paint gap | Press to handler | Press to result |
|---|---:|---:|---:|---:|---:|---:|---:|
| Shared | 390 | 11482→10968 | 183→185.5 | 162→185.5 | 325.6→67.8 | 47.9→34.0 | 88.2→62.1 |
| Shared | 1440 | 10723→10964 | 217.5→177 | 189.5→177 | 42.6→187.8 | 23.2→13.0 | 56.6→46.5 |
| Original | 390 | 11126→10937 | 191→184 | 167→184 | 293.3→102.2 | 30.8→15.8 | 61.1→61.2 |
| Original | 1440 | 11166→10862 | 211.5→177 | 181.5→177 | 109.4→148.3 | 4.6→2.9 | 27.8→19.4 |

All 24 correct picks reached the next heat and all 120 fixed observations of the five phases matched in these final runs. Two phase logs also caught the end of the introduction. None of the opening samples showed an empty screen.

Compared with the original, the longer runs spent about half as long in script at both widths. The mean frame interval and the response to the pick improved at both sizes. At 390 the result appeared almost exactly as quickly as before. It painted 184 pictures for 184 shuffle frames, with a shorter worst gap. Desktop showed a longer gap between drawings, with 177 frames during the shuffle instead of 181.5. That difference and the larger stall in one short run are reasons to keep the slower readings visible. I kept the change because the sustained runs did less work, the active frames and presses improved on the original and the controlled runs kept the deal, trajectory, cue and timing of every pick.

## Final checks

- **Fail, then pass** · Targeted TypeScript on `src/puzzles/cups.tsx` caught one missing explicit return in the display code. I added `return undefined` and reran it. The game-specific timed build used the implicit return. I compared the rebuilt stage and board. Apart from source positions, the only change was `return` to `return void 0`.
- **Pass** · Static comparison of 2,816 board, lamp and dial drawings and 39,172 pictures including 32,644 shuffling pictures, 384 picks and 3,072 finish pictures.
- **Pass** · `cups-check` (104), `cups-server-check` (31) and `attention-play-check cups` (1,600 deals with every shuffle played). The server proof covered 1,000 seeds per level, all four levels. Every room and Practice deal scored 200 for quick correct play. The runs with every pick at 0.7 s also all scored 200.
- **Pass** · Eight controlled-clock solves across the four levels. All 64 picks registered on the intended slots, including presses 7% of the way in from the sides, mouse, number keys and emulated touch. The two graders agreed on 200 in all eight. Early presses were ignored. The extra edge test above used 16 picks per build.
- **Pass** · The Normal and Expert move test compared 8,692 individual cup positions with the prescribed positions, including resizes during moves. It found 312 cues for 312 moves, including 16 feints and 64 double swaps. Each of the four runs finished on 200.
- **Pass** · The pick window matched in all 16 measured layouts. The four original sizes, all levels, 128 lamps, 48 columns and all 432 points inside those columns matched. The generic comparison initially showed four extra sets of rectangles on Normal. The older capture lacked the rectangle field. Comparing like measurements matched all eight of the Normal board and canvas rectangles.
- **Pass** · `puzzles-a-check` (140,286), `attention-box-lines-check` (31), `desktop-buttons-check` (282), `game-controls-check` (119 games), `design-lint-check` and `puzzle-surface-check` (110 source and 440 markup checks). The last printed warnings about rendering outside a RouterProvider. I checked the rendered sizes in Chromium separately.
- **Pass** · `desktop-layout-check` (part 98/119, the Three Cups screen), `countdown-frames-check --only=cups` (18 checks and 278 frames) and `countdown-preview-check --only=cups` (15 checks).
