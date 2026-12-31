# First move and responsiveness across 39 puzzles

Baseline at `edfffe264` in [draft #1048](https://github.com/Joefed98/brain-blitz-duel/pull/1048). Tight Fit and One Match use the release versions from #1050. Landing Lights and Hanoi retain the proposed versions. There are seven Attention, 13 Pattern and 19 Logic games, including the three Practice-only games. The six retired games are outside the sample.

The [eight alternating pairs](#eight-final-pairs) give the most useful comparison. Median time from Play to the first move fell from **3,907 to 3,490 ms** at 390 × 844 and from **4,003 to 3,693 ms** at 1440 × 900. All ten selected games reached play sooner at both sizes. The longest desktop startup frame rose by 19 ms across the 39 games. [Named checks and remaining failures](checks.md).

The main table below compares the first and final single sweeps. Figures are milliseconds, **before → after**. The [first sweep](https://github.com/Joefed98/brain-blitz-duel/blob/9af0bcfe5/docs/audit-dec30/perfect/performance.md) sets the order. **Play** is time from Play to the first opportunity to act. **Start max** is the longest gap in animation callbacks on that path. **Frame** is the mean interval over a two-second play sample. **Input** is median time from pointer down to the next animation callback. Narrow uses touch emulation at 390 × 844. Desktop uses a mouse at 1440 × 900.

**Order** gives the ten selected for individual performance work, worst first. For each of the eight columns I ranked the displayed baseline values slowest first, sharing tied places. I sorted by the mean of those eight ranks, breaking ties by total Play time. The three marked † have reserved places for missing the 18.3 ms desktop check. The other seven are the highest remaining games.

| Order | Game | 390 Play | Start max | Frame | Input | 1440 Play | Start max | Frame | Input |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Gridlock | 5034→3674 | 1063→401 | 69.0→18.1 | 157→18 | 5118→3772 | 1405→461 | 130.4→19.5 | 53→17 |
| 2 | Codebreaker | 4908→3547 | 942→308 | 80.4→18.6 | 114→58 | 4130→3627 | 607→376 | 75.0→27.8 | 279→104 |
| 3 | Colour Flood | 5700→5151 | 890→1248 | 51.7→38.8 | 105→109 | 4362→3549 | 622→305 | 47.6→48.8 | 86→98 |
| 4 | Ball Tracker | 4389→3971 | 459→470 | 66.2→45.9 | 92→42 | 4522→3509 | 375→303 | 59.0→25.2 | 85→31 |
| 5 † | Tight Fit | 3959→3566 | 361→340 | 29.0→30.3 | 120→39 | 6328→5214 | 1588→1121 | 62.9→50.9 | 21→20 |
| 6 | Round Trip | 4168→3478 | 513→231 | 29.7→20.0 | 66→28 | 4262→3496 | 353→280 | 27.9→20.4 | 46→16 |
| 7 | Regions | 4698→3869 | 638→344 | 21.8→23.1 | 39→44 | 4622→3517 | 698→227 | 35.3→18.7 | 33→13 |
| 8 | Three Cups | 12035→10785 | 1113→590 | 22.9→17.7 | 42→25 | 11439→11191 | 790→953 | 17.7→17.2 | 17→12 |
| – | Crowns | 3937→3495 | 291→262 | 19.0→17.2 | 47→48 | 4910→3613 | 799→314 | 35.9→27.4 | 46→34 |
| – | Matchmaker | 9598→9385 | 241→243 | 22.6→19.7 | 64→48 | 10413→9809 | 538→249 | 20.5→23.6 | 32→43 |
| – | Loopline | 3625→3458 | 227→250 | 53.7→18.6 | 238→51 | 3970→4170 | 279→486 | 30.3→23.0 | 79→55 |
| – | Box Six | 4901→4605 | 1282→769 | 23.5→25.5 | 47→40 | 5315→3308 | 527→183 | 18.7→21.2 | 14→21 |
| – | Lightbender | 4953→3411 | 761→183 | 30.2→18.8 | 33→32 | 4099→4710 | 655→1156 | 22.3→27.0 | 14→13 |
| – | Untangle | 3693→3281 | 255→207 | 36.1→17.1 | 29→26 | 4720→3501 | 946→339 | 64.1→29.5 | 15→11 |
| – | Tessellate | 4575→3611 | 933→377 | 32.3→36.0 | 34→38 | 3967→3784 | 427→439 | 33.3→36.3 | 11→18 |
| – | Polypotions | 3673→3455 | 212→225 | 19.7→18.6 | 51→60 | 4076→3880 | 435→336 | 31.9→20.8 | 65→20 |
| – | Chroma Lines | 4737→4003 | 776→390 | 20.2→21.3 | 31→44 | 4681→3613 | 523→400 | 25.2→19.9 | 12→8 |
| – | Island Link | 4443→3307 | 441→176 | 22.0→18.0 | 42→27 | 5059→3507 | 210→305 | 25.7→18.9 | 16→13 |
| – | Safe Cracker | 4064→3285 | 292→161 | 17.7→17.8 | 42→45 | 3986→3686 | 260→327 | 35.7→18.5 | 64→32 |
| – | Double Take | 4247→3395 | 454→192 | 23.4→25.9 | 36→43 | 3895→3414 | 258→211 | 28.0→19.2 | 20→22 |
| – | Skid | 4050→3447 | 431→208 | 23.9→17.8 | 52→25 | 3901→3339 | 358→192 | 20.6→20.8 | 10→9 |
| – | Mosaic | 3776→3654 | 267→270 | 17.2→38.4 | 50→144 | 3850→3573 | 340→375 | 21.1→19.9 | 40→38 |
| – | Heave | 4225→3377 | 601→215 | 18.7→16.9 | 39→32 | 3778→3385 | 312→246 | 21.6→17.5 | 24→9 |
| – | Turntable | 3618→3447 | 186→221 | 21.0→21.0 | 136→81 | 3625→3603 | 152→390 | 23.4→23.0 | 85→74 |
| – | Pipeline | 3540→4519 | 175→774 | 24.8→32.5 | 68→99 | 4286→3963 | 322→752 | 18.6→21.6 | 27→35 |
| – | Tents and Trees | 3742→4769 | 277→1148 | 19.1→34.4 | 70→85 | 3674→3947 | 232→571 | 21.4→31.8 | 37→43 |
| – | Shikaku | 3640→3437 | 181→209 | 17.8→18.1 | 72→75 | 3766→3728 | 317→359 | 21.0→22.6 | 69→48 |
| – | Blueprint | 3556→3305 | 187→134 | 17.4→17.5 | 40→50 | 3724→4055 | 292→465 | 271.1→64.7 | 42→39 |
| 9 † | Landing Lights | 3474→3672 | 125→320 | 16.7→20.6 | 40→49 | 4907→6242 | 505→1833 | 40.6→24.4 | 19→14 |
| – | Common Ground | 3932→3508 | 255→295 | 25.8→25.5 | 31→44 | 3525→3621 | 318→416 | 22.2→19.8 | 17→21 |
| – | Hanoi | 3536→3500 | 260→281 | 17.2→23.0 | 77→55 | 3643→3869 | 220→301 | 22.7→38.2 | 33→51 |
| 10 † | One Match | 3498→3525 | 127→174 | 16.8→17.2 | 37→39 | 4595→3794 | 636→862 | 43.7→23.8 | 10→8 |
| – | Lamplighter | 3523→3370 | 195→671 | 19.7→24.5 | 50→85 | 3709→4011 | 187→1064 | 25.9→23.2 | 35→27 |
| – | Bomb Defusal | 3614→3422 | 136→155 | 16.8→18.5 | 48→46 | 3950→3868 | 206→521 | 21.9→19.2 | 52→39 |
| – | Trail | 3548→4364 | 220→600 | 19.4→32.3 | 31→49 | 3832→3495 | 283→281 | 20.7→27.0 | 17→17 |
| – | Trio | 3744→3325 | 163→159 | 19.5→18.3 | 48→49 | 3611→3471 | 169→217 | 19.3→30.1 | 22→33 |
| – | Minefield | 3582→3402 | 208→269 | 22.6→18.0 | 45→44 | 3709→3281 | 131→127 | 19.5→17.5 | 11→15 |
| – | Labyrinth | 3555→3549 | 177→251 | 16.9→16.8 | 31→34 | 3843→3918 | 301→733 | 19.8→19.5 | 13→11 |
| – | Topsy-Turvy | 3572→3381 | 216→191 | 19.9→16.8 | 28→32 | 3616→3864 | 200→593 | 18.8→20.2 | 4→10 |
| | **Median** | 3932→3500 | 267→262 | 21.8→18.8 | 47→44 | 3986→3686 | 340→375 | 25.2→22.6 | 27→21 |

## What the numbers include

I used the local Practice page and the repository’s theme harness with Chromium 156 at 1×. The two windows used the same Normal deal per game, generated with seed 41, then split down to the public puzzle. The harness supplies that deal immediately. As in the standard automated page, the faint board behind the count is off. The countdown preview has its own checks. This run measures browser work on a shared Linux machine. It does not measure a real phone, a live network, a room or a person's reaction time.

The Play event starts the clock. The first available frame has a laid-out stage outside the countdown preview, loading screen, hold and intro. For the three real-time arcade games I also waited for an advancing simulation. Matchmaker waits for the cards to turn face down. Three Cups waits for the pick phase. The board can appear earlier. From Play to board → Play to input, the baseline readings were

- Matchmaker, 390 wide 3,546 → 9,598 ms, 1440 wide 3,932 → 10,413 ms.
- Three Cups, 390 wide 5,138 → 12,035 ms, 1440 wide 4,534 → 11,439 ms.

Start max includes the initial wait for a callback after the Play click. It measures elapsed browser time through the first opportunity to act, including any study or shuffle. Frame uses the timestamps of consecutive `requestAnimationFrame` callbacks. The sample targets two seconds, including time spent blocked if a slow frame delays the final read. Three pointer presses per sample targeted visible stage controls or the play surface. 234 of 234 reached the stage before and 234 of 234 after. Input includes event dispatch and the wait until a callback. It cannot verify pixels reaching a display or prove that a particular move was legal. The 18.3 ms check is separate. It combines 1440 × 900 and 1920 × 1080 over longer play.

One baseline desktop result needs context. Blueprint had a 3,215 ms browser task shortly after the stage appeared. The first scheduled press reached dispatch at 3,758 ms into play. Only 15 frame intervals were observed in 4.1 seconds. The input column starts at the actual press, so it misses the wait before the browser could send it.

This is a quick screen for where to investigate. Each size has one observation per game, using a new document in a browser context shared across that size. Scheduling, compilation and asset decoding vary between runs. I kept the original values when choosing the ten.

## Repeated measurements

### Four initial pairs

The table above compares two single sweeps, the original and a fresh pass over all 39 on the finished branch. For a less noisy estimate, use the [eight final pairs](#eight-final-pairs) below. The individual notes record intervening builds. [All observations](performance-samples.csv) include the shared changes separately and the repeated measurements below. The [first paired results by game](performance-pairs.csv) give the median of 4 visits to each build at each size. The [final paired results](performance-final-pairs.csv) cover eight new visits per build at each size. Each count of faster visits compares the two readings in the same pair before rounding. The first callback and the first live stage are timed separately. A stage can be visible while the game is still shuffling or showing what to remember.

The script aims to press at 240, 780 and 1,320 ms into play. If the browser is busy it can dispatch the press later. The CSV includes the actual event time relative to play, the wait from the event timestamp to the handler and the wait from that timestamp to the next frame. A blank frame time means the sample ended before that callback. When two of the three callbacks arrived before the end, the probe reports the higher of the two times. The longest live frame is the largest gap between frame timestamps in the same play sample as the mean. These figures cannot tell us when a real player first touched a device.

For each size I alternated the first build with `03e50bd68`, after all repairs and before the final background correction and effect checks. The CSV keeps the single sweep of that build as well as the latest sweep. The first game started with the earlier build, the next with the later one. I reversed that order on the next pass. Each game ran 4 times on each build at each size. I took the median for each game first, then the median across games. All 1,872 presses reached the stage.

- At 390 × 844, Play was 3688→3370 ms, longest start frame 267→217 ms, mean live frame 20.0→19.4 ms and input 45→42 ms. 36 of 39 games reached play sooner.
- At 1440 × 900, Play was 4252→3710 ms, longest start frame 439→376 ms, mean live frame 25.1→23.9 ms and input 40→25 ms. 37 of 39 games reached play sooner.

### Eight final pairs

I alternated the original build at `edfffe264` with the final app at `10fbfe17e` across **all 39 games**. Each game had eight visits per build per size. The order reverses between games and between passes. These are medians across the 39 per-game medians. All times are milliseconds, original → final. The game count uses unrounded Play measurements.

| Viewport | Play | Start max | Frame | Input | Faster to play |
|---|---:|---:|---:|---:|---:|
| 390 × 844 | 3907 → 3490 | 341 → 264 | 21.2 → 19.8 | 45 → 44 | 37 of 39 |
| 1440 × 900 | 4003 → 3693 | 342 → 361 | 25.2 → 21.3 | 30 → 22 | 36 of 39 |

All 3,744 presses reached a game stage. For 6 of those, observation ended before the next frame. The [eight-pair summary](performance-final-pairs.csv) and [individual observations](performance-follow-up.csv) cover the same games and measures.

In the desktop Practice harness the first Blueprint press was dispatched 469 → 480 ms after the board became available. The median longest gap in play was 3267 → 442 ms. In the final single sweep its first press came at 656 ms and its longest live gap was 500 ms. The [separate production comparison](blueprint.md#alternating-production-builds) also tracks the first change to the visible cube count.

Each of the ten selected games reached the first playable move sooner at both sizes by this measure. Across all 39, the exceptions were Tessellate (+23 ms) and Shikaku (+9 ms) in the narrow window and Minefield (+299 ms), Skid (+96 ms) and Lightbender (+23 ms) on desktop. No Play time was slower in seven or eight pairs. The desktop startup gap **increased** from 342 to 361 ms. Only 18 of 39 desktop games had a smaller median maximum gap.

The following six readings were slower in at least seven of the eight comparisons. This is a description of the samples. There is no new pass or fail limit.

| Game | Width | Measure | Before → after, ms | Slower pairs |
|---|---:|---|---:|---:|
| Polypotions | 390 | Start max | 198.8→231.9 | 7 of 8 |
| Colour Flood | 1440 | Start max | 238.9→379.8 | 7 of 8 |
| Three Cups | 1440 | Start max | 923.5→1240.6 | 7 of 8 |
| Turntable | 1440 | Input | 58.6→70.0 | 7 of 8 |
| Landing Lights | 1440 | Start max | 520.8→765.2 | 7 of 8 |
| Labyrinth | 1440 | Frame | 18.6→20.3 | 7 of 8 |

All six missing frame times involved the last press of a visit. The original build had one each in Topsy-Turvy, Landing Lights and Lamplighter. This branch had one in Untangle and two in One Match, one per size. The event times, between 2,022 and 3,311 ms into play, and the handler times are in the CSV. In those six visits the script reports the higher of the two observed input intervals. The missing third intervals are blank.

### The ten selected games in the final pairs

Medians in ms, original → final. This uses the same ten as the first sweep. The frame intervals here are from the short practice comparison. See [the formal play checks](checks.md#final-desktop-and-narrow-checks) for the arcade limits, different input sequences and longer rounds.

| Game | 390 Play | Start max | Frame | Input | 1440 Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Gridlock](unblock.md) | 4231→3657 | 503→290 | 51.2→20.9 | 148→29 | 4137→3716 | 403→374 | 38.6→22.7 | 67→13 |
| [Codebreaker](codebreaker.md) | 4099→3490 | 506→287 | 64.6→18.9 | 188→67 | 4167→3568 | 502→274 | 68.2→21.3 | 154→52 |
| [Colour Flood](flood.md) | 4306→3900 | 568→406 | 27.0→21.6 | 111→96 | 3923→3784 | 239→380 | 27.5→22.4 | 88→66 |
| [Ball Tracker](balltrack.md) | 3907→3466 | 344→280 | 45.1→21.4 | 93→64 | 3993→3693 | 337→474 | 37.3→34.0 | 49→30 |
| [Tight Fit](tightfit.md) | 4100→3407 | 318→142 | 23.1→18.3 | 51→47 | 4100→3546 | 331→232 | 30.5→20.3 | 19→12 |
| [Round Trip](roundtrip.md) | 3978→3523 | 338→264 | 20.3→18.8 | 66→35 | 4169→3663 | 433→327 | 32.3→19.0 | 52→14 |
| [Regions](fillomino.md) | 3963→3723 | 405→473 | 20.1→22.8 | 40→36 | 4030→3633 | 417→331 | 27.5→21.0 | 22→20 |
| [Three Cups](cups.md) | 11425→10944 | 976→829 | 19.9→19.1 | 41→37 | 12014→11940 | 924→1241 | 21.2→22.2 | 14→18 |
| [Landing Lights](landing.md) | 4096→3570 | 436→308 | 22.1→18.8 | 44→44 | 4533→4083 | 521→765 | 27.4→22.3 | 13→10 |
| [One Match](onematch.md) | 4179→3708 | 430→458 | 22.4→22.9 | 45→48 | 3851→3758 | 280→311 | 21.5→21.0 | 16→11 |

Desktop mean frame time improved in nine of the ten games. Three Cups was 1.0 ms slower and had the largest increase in the maximum startup gap. Narrow frame time improved in eight. It rose by 2.7 ms in Regions and 0.5 ms in One Match. In the [live Regions comparison](practice-start.md#live-regions-rounds), which included drawing and undoing moves, frame time fell at both sizes. The [One Match comparisons](onematch.md#checking-the-final-shared-changes) include the misses and the measurements during ignition.

### Checking for slowdowns

The two tables below track results that needed a closer look after the first four pairs. The first collects every measure slower in all four pairs. The next includes all other increases in median Play time and any other frame increase over half a 60 Hz frame. I also included all three desktop arcade games and Blueprint. These filters only select rows to show here. I tested all 39 games again. The last column counts the times the final build took longer than the original in a matched pair.

| Game | Width | Metric | First four pairs, ms | Eight more pairs, ms | Slower in follow-up |
|---|---:|---|---:|---:|---:|
| One Match | 390 | Input | 43.6→49.4 | 45.4→47.7 | 4 of 8 |
| Ball Tracker | 390 | Start max | 231.9→622.6 | 344.1→279.8 | 4 of 8 |
| Lightbender | 390 | Input | 29.1→32.4 | 33.1→31.4 | 4 of 8 |
| Common Ground | 390 | Frame | 17.5→29.1 | 22.4→19.9 | 2 of 8 |
| Topsy-Turvy | 1440 | Frame | 21.4→23.3 | 23.5→19.8 | 2 of 8 |
| Turntable | 1440 | Start max | 286.4→456.8 | 208.1→383.0 | 5 of 8 |
| Labyrinth | 390 | Input | 28.0→33.9 | 32.9→31.7 | 4 of 8 |
| Labyrinth | 1440 | Start max | 348.6→600.9 | 477.8→275.2 | 3 of 8 |

The first table covers the measures slower in all four pairs. The following comparisons cover the additional startup and frame readings and the four named desktop games. The two-second samples cannot replace the longer arcade check.

| Game | Width | Metric | First four pairs, ms | Eight more pairs, ms | Slower in follow-up |
|---|---:|---|---:|---:|---:|
| Landing Lights | 1440 | Play | 3743.4→4075.2 | 4532.6→4082.8 | 1 of 8 |
| Landing Lights | 1440 | Frame | 23.3→34.2 | 27.4→22.3 | 4 of 8 |
| Island Link | 390 | Play | 3678.8→3763.4 | 3986.0→3376.1 | 0 of 8 |
| Island Link | 1440 | Frame | 22.8→46.4 | 19.0→17.7 | 2 of 8 |
| Ball Tracker | 390 | Play | 3650.0→3957.9 | 3907.2→3466.1 | 2 of 8 |
| Common Ground | 390 | Play | 3748.2→3862.0 | 3825.1→3398.8 | 1 of 8 |
| Mosaic | 390 | Frame | 20.8→32.4 | 19.5→20.3 | 6 of 8 |
| Chroma Lines | 1440 | Frame | 22.2→30.6 | 24.2→21.2 | 3 of 8 |
| Safe Cracker | 1440 | Play | 4158.9→4177.1 | 4179.8→3532.5 | 1 of 8 |
| Tight Fit | 1440 | Frame | 37.1→22.4 | 30.5→20.3 | 1 of 8 |
| One Match | 1440 | Frame | 22.5→23.6 | 21.5→21.0 | 2 of 8 |
| Blueprint | 1440 | Frame | 301.0→27.5 | 290.8→41.5 | 0 of 8 |

The [readings for the additional 1,248 visits](performance-follow-up.csv) include both windows. All 3,744 presses reached the stage. The exact order is given below. Use both bundles and `--pairs=8 --before-regions-undo`.

`tightfit landing onematch tower pipes trail tubes blockparty fences bridges spotdiff balltrack laser pairmatch cups minesweeper commonground nonogram tents lightup shikaku flow iceslide push gravity rings trio blueprint untangle flood sudoku fillomino queens maze bomb safe roundtrip codebreaker unblock`

## After the first sweep

[Shared launch and frame work](practice-start.md) covers all 39 games. The countdown keeps 3, 2 and 1. The ten places were fixed before the first change. I compared the public JSON for all 39 original Normal deals with the new script. Each original deal reproduced byte for byte. The only field that changes for this sweep is the [Regions](fillomino.md) revision, from 4 to 5. The board and clock match. The new grader remembers a mistake restored by Undo after Reset.

[Blueprint](blueprint.md) exposed a blind spot in the input column. In the second desktop sample after the shared work, two tasks ran for 784 and 2,894 ms shortly after the board appeared. The first press was scheduled for 240 ms. It began at 3,916 ms, then reached the next frame quickly. Its two-second sample held just 17 frame intervals averaging 244.1 ms. The requested repair removes the need to filter the studio lighting during play in the software renderer. Across six pairs on the local production builds, first dispatch after the board went from 2,948 to 382 ms. Play to the first frame showing one cube in the count went from 7,308 to 4,590 ms.

[Pipeline](pipes.md) keeps a turn made immediately after Reset and handles its reverse shortcut. Blueprint and Pipeline were additional repairs outside the ten.

## Individual measurements

The after values include the individual work for these games. The linked notes compare it with the shared build, including alternating runs and samples with actual moves.

1. [Gridlock](unblock.md)
2. [Codebreaker](codebreaker.md)
3. [Colour Flood](flood.md)
4. [Ball Tracker](balltrack.md)
5. [Tight Fit](tightfit.md)
6. [Round Trip](roundtrip.md)
7. [Regions](fillomino.md)
8. [Three Cups](cups.md)
9. [Landing Lights](landing.md)
10. [One Match](onematch.md)

## Repeat the sweep

Use [the measurement script](../../../scripts/audit-dec30/practice-speed.ts) from this branch and a fresh bundle of the version under study. `PLAYWRIGHT_CHROMIUM` can point at a local Chromium executable. The script emits one JSON object per game per size. To measure a subset, append game ids.

```sh
bun scripts/harness-bundle.ts --build=/tmp/practice-speed
bun scripts/audit-dec30/practice-speed.ts --bundle=/tmp/practice-speed
# For alternating runs, build the second version in a separate directory first.
bun scripts/audit-dec30/practice-speed.ts --bundle=/tmp/practice-speed --compare=/tmp/practice-finished --pairs=8 --before-regions-undo
```
