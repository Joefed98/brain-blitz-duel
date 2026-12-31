# First move and responsiveness across 39 puzzles

Baseline at `edfffe264` in [draft #1048](https://github.com/Joefed98/brain-blitz-duel/pull/1048). Tight Fit and One Match use the release versions from #1050. Landing Lights and Hanoi retain the proposed versions. There are seven Attention, 13 Pattern and 19 Logic games, including the three Practice-only games. The six retired games are outside the sample.

Figures are milliseconds, **before → after**. The [first sweep](https://github.com/Joefed98/brain-blitz-duel/blob/9af0bcfe5/docs/audit-dec30/perfect/performance.md) sets the order. **Play** is time from Play to the first opportunity to act. **Start max** is the longest gap in animation callbacks on that path. **Frame** is the mean interval over a two-second play sample. **Input** is median time from pointer down to the next animation callback. Narrow uses touch emulation at 390 × 844. Desktop uses a mouse at 1440 × 900.

**Order** gives the ten selected for individual performance work, worst first. For each of the eight columns I ranked the displayed baseline values slowest first, sharing tied places. I sorted by the mean of those eight ranks, breaking ties by total Play time. The three marked † have reserved places for missing the 18.3 ms desktop check. The other seven are the highest remaining games.

| Order | Game | 390 Play | Start max | Frame | Input | 1440 Play | Start max | Frame | Input |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Gridlock | 5034→3487 | 1063→267 | 69.0→23.6 | 157→33 | 5118→3918 | 1405→457 | 130.4→20.7 | 53→7 |
| 2 | Codebreaker | 4908→4603 | 942→719 | 80.4→30.7 | 114→52 | 4130→4376 | 607→1236 | 75.0→63.1 | 279→98 |
| 3 | Colour Flood | 5700→3626 | 890→317 | 51.7→18.2 | 105→82 | 4362→3326 | 622→192 | 47.6→21.9 | 86→53 |
| 4 | Ball Tracker | 4389→3493 | 459→221 | 66.2→18.8 | 92→51 | 4522→3349 | 375→183 | 59.0→25.6 | 85→30 |
| 5 † | Tight Fit | 3959→5181 | 361→1007 | 29.0→24.2 | 120→46 | 6328→4392 | 1588→646 | 62.9→18.3 | 21→15 |
| 6 | Round Trip | 4168→3687 | 513→335 | 29.7→17.5 | 66→32 | 4262→4021 | 353→782 | 27.9→20.6 | 46→12 |
| 7 | Regions | 4698→3835 | 638→453 | 21.8→25.2 | 39→26 | 4622→3296 | 698→206 | 35.3→23.4 | 33→9 |
| 8 | Three Cups | 12035→10722 | 1113→610 | 22.9→22.4 | 42→25 | 11439→10779 | 790→659 | 17.7→17.8 | 17→9 |
| – | Crowns | 3937→4072 | 291→848 | 19.0→23.1 | 47→60 | 4910→3617 | 799→263 | 35.9→19.3 | 46→21 |
| – | Matchmaker | 9598→9623 | 241→482 | 22.6→26.2 | 64→46 | 10413→9359 | 538→161 | 20.5→25.3 | 32→54 |
| – | Loopline | 3625→3308 | 227→175 | 53.7→20.5 | 238→70 | 3970→3835 | 279→641 | 30.3→57.5 | 79→90 |
| – | Box Six | 4901→3386 | 1282→271 | 23.5→17.4 | 47→30 | 5315→4902 | 527→703 | 18.7→65.5 | 14→81 |
| – | Lightbender | 4953→3370 | 761→182 | 30.2→21.8 | 33→31 | 4099→3437 | 655→200 | 22.3→20.7 | 14→14 |
| – | Untangle | 3693→3327 | 255→243 | 36.1→18.8 | 29→33 | 4720→3439 | 946→343 | 64.1→28.6 | 15→13 |
| – | Tessellate | 4575→3669 | 933→475 | 32.3→19.0 | 34→29 | 3967→3615 | 427→362 | 33.3→26.8 | 11→9 |
| – | Polypotions | 3673→3428 | 212→152 | 19.7→18.2 | 51→41 | 4076→4251 | 435→570 | 31.9→24.6 | 65→67 |
| – | Chroma Lines | 4737→3749 | 776→449 | 20.2→24.4 | 31→35 | 4681→3556 | 523→345 | 25.2→19.3 | 12→11 |
| – | Island Link | 4443→3282 | 441→161 | 22.0→17.5 | 42→28 | 5059→3885 | 210→429 | 25.7→25.0 | 16→12 |
| – | Safe Cracker | 4064→3260 | 292→137 | 17.7→17.1 | 42→38 | 3986→3359 | 260→405 | 35.7→30.8 | 64→84 |
| – | Double Take | 4247→3370 | 454→188 | 23.4→20.4 | 36→34 | 3895→3220 | 258→432 | 28.0→21.7 | 20→15 |
| – | Skid | 4050→3443 | 431→512 | 23.9→24.9 | 52→21 | 3901→3420 | 358→151 | 20.6→20.5 | 10→15 |
| – | Mosaic | 3776→3290 | 267→126 | 17.2→17.1 | 50→47 | 3850→3485 | 340→228 | 21.1→19.2 | 40→29 |
| – | Heave | 4225→3488 | 601→279 | 18.7→23.2 | 39→36 | 3778→3338 | 312→164 | 21.6→21.4 | 24→29 |
| – | Turntable | 3618→3416 | 186→188 | 21.0→25.4 | 136→101 | 3625→3319 | 152→161 | 23.4→20.8 | 85→59 |
| – | Pipeline | 3540→4418 | 175→387 | 24.8→19.7 | 68→39 | 4286→3328 | 322→187 | 18.6→18.5 | 27→33 |
| – | Tents and Trees | 3742→3784 | 277→295 | 19.1→18.1 | 70→60 | 3674→3320 | 232→178 | 21.4→20.7 | 37→38 |
| – | Shikaku | 3640→3268 | 181→128 | 17.8→25.3 | 72→63 | 3766→3534 | 317→218 | 21.0→24.6 | 69→58 |
| – | Blueprint | 3556→3281 | 187→124 | 17.4→17.1 | 40→52 | 3724→3371 | 292→404 | 271.1→244.1 | 42→24 |
| 9 † | Landing Lights | 3474→3396 | 125→225 | 16.7→16.7 | 40→46 | 4907→3267 | 505→101 | 40.6→20.0 | 19→13 |
| – | Common Ground | 3932→3173 | 255→83 | 25.8→16.8 | 31→30 | 3525→3260 | 318→136 | 22.2→21.0 | 17→31 |
| – | Hanoi | 3536→3283 | 260→129 | 17.2→20.1 | 77→36 | 3643→3902 | 220→731 | 22.7→19.2 | 33→34 |
| 10 † | One Match | 3498→3455 | 127→186 | 16.8→17.9 | 37→41 | 4595→3462 | 636→258 | 43.7→16.8 | 10→11 |
| – | Lamplighter | 3523→3422 | 195→194 | 19.7→19.2 | 50→43 | 3709→3335 | 187→296 | 25.9→28.2 | 35→46 |
| – | Bomb Defusal | 3614→3525 | 136→197 | 16.8→18.9 | 48→91 | 3950→3741 | 206→392 | 21.9→29.1 | 52→110 |
| – | Trail | 3548→3725 | 220→432 | 19.4→18.1 | 31→26 | 3832→3398 | 283→178 | 20.7→20.1 | 17→20 |
| – | Trio | 3744→3388 | 163→222 | 19.5→16.9 | 48→34 | 3611→3505 | 169→233 | 19.3→20.7 | 22→33 |
| – | Minefield | 3582→3195 | 208→132 | 22.6→16.7 | 45→44 | 3709→3270 | 131→114 | 19.5→18.7 | 11→19 |
| – | Labyrinth | 3555→3520 | 177→508 | 16.9→20.2 | 31→33 | 3843→3276 | 301→157 | 19.8→20.3 | 13→10 |
| – | Topsy-Turvy | 3572→3832 | 216→485 | 19.9→20.3 | 28→32 | 3616→3952 | 200→406 | 18.8→20.5 | 4→11 |
| | **Median** | 3932→3455 | 267→243 | 21.8→19.2 | 47→38 | 3986→3462 | 340→263 | 25.2→20.8 | 27→24 |

## What the numbers include

I used the local Practice page and the repository’s theme harness with Chromium 156 at 1×. The two windows used the same Normal deal per game, generated with seed 41, then split down to the public puzzle. The harness supplies that deal immediately. As in the standard automated page, the faint board behind the count is off. The countdown preview has its own checks. This run measures browser work on a shared Linux machine. It does not measure a real phone, a live network, a room or a person's reaction time.

The Play event starts the clock. The first available frame has a laid-out stage outside the countdown preview, loading screen, hold and intro. For the three real-time arcade games I also waited for an advancing simulation. Matchmaker waits for the cards to turn face down. Three Cups waits for the pick phase. The board can appear earlier. From Play to board → Play to input, the baseline readings were

- Matchmaker, 390 wide 3,546 → 9,598 ms, 1440 wide 3,932 → 10,413 ms.
- Three Cups, 390 wide 5,138 → 12,035 ms, 1440 wide 4,534 → 11,439 ms.

Start max includes the initial wait for a callback after the Play click. It measures elapsed browser time through the first opportunity to act, including any study or shuffle. Frame uses the timestamps of consecutive `requestAnimationFrame` callbacks. The sample targets two seconds, including time spent blocked if a slow frame delays the final read. Three pointer presses per sample targeted visible stage controls or the play surface. 234 of 234 reached the stage before and 234 of 234 after. Input includes event dispatch and the wait until a callback. It cannot verify pixels reaching a display or prove that a particular move was legal. The 18.3 ms check is separate. It combines 1440 × 900 and 1920 × 1080 over longer play.

One baseline desktop result needs context. Blueprint had a 3,215 ms browser task shortly after the stage appeared. The first scheduled press reached dispatch at 3,758 ms into play. Only 15 frame intervals were observed in 4.1 seconds. The input column starts at the actual press, so it misses the wait before the browser could send it.

This is a quick screen for where to investigate. Each size has one observation per game, using a new document in a browser context shared across that size. Scheduling, compilation and asset decoding vary between runs. I kept the original values when choosing the ten.

## After the first sweep

[Shared launch and frame work](practice-start.md) covers all 39 games. The count still gives the player 3, 2 and 1. All deals use the same game versions as the baseline. The ten places are fixed from the first table.

In the second desktop Blueprint sample two tasks ran for 784 and 2,894 ms shortly after the board appeared. The press scheduled for 240 ms reached dispatch after 3,916 ms. The sample contains 17 intervals. Its mean interval is 244.1 ms. That is a repeatable stall in this browser. Blueprint falls outside the ten selected for individual work.

[Pipeline](pipes.md) includes the requested repairs to Reset and the reverse shortcut. Its note separates the measurements after the shared work from the final numbers. It did not take one of the ten places.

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
```
