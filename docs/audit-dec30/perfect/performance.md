# First move and responsiveness across 39 puzzles

Baseline at `edfffe264` in [draft #1048](https://github.com/Joefed98/brain-blitz-duel/pull/1048). Tight Fit and One Match use the release versions from #1050. Landing Lights and Hanoi retain the proposed versions. There are seven Attention, 13 Pattern and 19 Logic games, including the three Practice-only games. The six retired games are outside the sample.

All figures are milliseconds. **Play** is time from Play to the first opportunity to act. **Start max** is the longest gap in animation callbacks on that path. **Frame** is the mean interval over a two-second play sample. **Input** is median time from pointer down to the next animation callback. Narrow uses touch emulation at 390 × 844. Desktop uses a mouse at 1440 × 900.

**Order** gives the ten selected for individual performance work, worst first. For each of the eight columns I ranked the displayed values slowest first, sharing tied places. I sorted by the mean of those eight ranks, breaking ties by total Play time. The three marked † have reserved places for missing the 18.3 ms desktop check. The other seven are the highest remaining games.

| Order | Game | 390 Play | Start max | Frame | Input | 1440 Play | Start max | Frame | Input |
|---:|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1 | Gridlock | 5034 | 1063 | 69.0 | 157 | 5118 | 1405 | 130.4 | 53 |
| 2 | Codebreaker | 4908 | 942 | 80.4 | 114 | 4130 | 607 | 75.0 | 279 |
| 3 | Colour Flood | 5700 | 890 | 51.7 | 105 | 4362 | 622 | 47.6 | 86 |
| 4 | Ball Tracker | 4389 | 459 | 66.2 | 92 | 4522 | 375 | 59.0 | 85 |
| 5 † | Tight Fit | 3959 | 361 | 29.0 | 120 | 6328 | 1588 | 62.9 | 21 |
| 6 | Round Trip | 4168 | 513 | 29.7 | 66 | 4262 | 353 | 27.9 | 46 |
| 7 | Regions | 4698 | 638 | 21.8 | 39 | 4622 | 698 | 35.3 | 33 |
| 8 | Three Cups | 12035 | 1113 | 22.9 | 42 | 11439 | 790 | 17.7 | 17 |
| – | Crowns | 3937 | 291 | 19.0 | 47 | 4910 | 799 | 35.9 | 46 |
| – | Matchmaker | 9598 | 241 | 22.6 | 64 | 10413 | 538 | 20.5 | 32 |
| – | Loopline | 3625 | 227 | 53.7 | 238 | 3970 | 279 | 30.3 | 79 |
| – | Box Six | 4901 | 1282 | 23.5 | 47 | 5315 | 527 | 18.7 | 14 |
| – | Lightbender | 4953 | 761 | 30.2 | 33 | 4099 | 655 | 22.3 | 14 |
| – | Untangle | 3693 | 255 | 36.1 | 29 | 4720 | 946 | 64.1 | 15 |
| – | Tessellate | 4575 | 933 | 32.3 | 34 | 3967 | 427 | 33.3 | 11 |
| – | Polypotions | 3673 | 212 | 19.7 | 51 | 4076 | 435 | 31.9 | 65 |
| – | Chroma Lines | 4737 | 776 | 20.2 | 31 | 4681 | 523 | 25.2 | 12 |
| – | Island Link | 4443 | 441 | 22.0 | 42 | 5059 | 210 | 25.7 | 16 |
| – | Safe Cracker | 4064 | 292 | 17.7 | 42 | 3986 | 260 | 35.7 | 64 |
| – | Double Take | 4247 | 454 | 23.4 | 36 | 3895 | 258 | 28.0 | 20 |
| – | Skid | 4050 | 431 | 23.9 | 52 | 3901 | 358 | 20.6 | 10 |
| – | Mosaic | 3776 | 267 | 17.2 | 50 | 3850 | 340 | 21.1 | 40 |
| – | Heave | 4225 | 601 | 18.7 | 39 | 3778 | 312 | 21.6 | 24 |
| – | Turntable | 3618 | 186 | 21.0 | 136 | 3625 | 152 | 23.4 | 85 |
| – | Pipeline | 3540 | 175 | 24.8 | 68 | 4286 | 322 | 18.6 | 27 |
| – | Tents and Trees | 3742 | 277 | 19.1 | 70 | 3674 | 232 | 21.4 | 37 |
| – | Shikaku | 3640 | 181 | 17.8 | 72 | 3766 | 317 | 21.0 | 69 |
| – | Blueprint | 3556 | 187 | 17.4 | 40 | 3724 | 292 | 271.1 | 42 |
| 9 † | Landing Lights | 3474 | 125 | 16.7 | 40 | 4907 | 505 | 40.6 | 19 |
| – | Common Ground | 3932 | 255 | 25.8 | 31 | 3525 | 318 | 22.2 | 17 |
| – | Hanoi | 3536 | 260 | 17.2 | 77 | 3643 | 220 | 22.7 | 33 |
| 10 † | One Match | 3498 | 127 | 16.8 | 37 | 4595 | 636 | 43.7 | 10 |
| – | Lamplighter | 3523 | 195 | 19.7 | 50 | 3709 | 187 | 25.9 | 35 |
| – | Bomb Defusal | 3614 | 136 | 16.8 | 48 | 3950 | 206 | 21.9 | 52 |
| – | Trail | 3548 | 220 | 19.4 | 31 | 3832 | 283 | 20.7 | 17 |
| – | Trio | 3744 | 163 | 19.5 | 48 | 3611 | 169 | 19.3 | 22 |
| – | Minefield | 3582 | 208 | 22.6 | 45 | 3709 | 131 | 19.5 | 11 |
| – | Labyrinth | 3555 | 177 | 16.9 | 31 | 3843 | 301 | 19.8 | 13 |
| – | Topsy-Turvy | 3572 | 216 | 19.9 | 28 | 3616 | 200 | 18.8 | 4 |
| | **Median** | 3932 | 267 | 21.8 | 47 | 3986 | 340 | 25.2 | 27 |

## What the numbers include

I used the local Practice page and the repository’s theme harness with Chromium 156 at 1×. The two windows used the same Normal deal per game, generated with seed 41, then split down to the public puzzle. The harness supplies that deal immediately. As in the standard automated page, the faint board behind the count is off. The countdown preview has its own checks. This run measures browser work on a shared Linux machine. It does not measure a real phone, a live network, a room or a person's reaction time.

The Play event starts the clock. The first available frame has a laid-out stage outside the countdown preview, loading screen, hold and intro. For the three real-time arcade games I also waited for an advancing simulation. Matchmaker waits for the cards to turn face down. Three Cups waits for the pick phase. The board can appear earlier. From Play to board → Play to input, the observed times were

- Matchmaker, 390 wide 3,546 → 9,598 ms, 1440 wide 3,932 → 10,413 ms.
- Three Cups, 390 wide 5,138 → 12,035 ms, 1440 wide 4,534 → 11,439 ms.

Start max includes the initial wait for a callback after the Play click. It measures elapsed browser time through the first opportunity to act, including any study or shuffle. Frame uses the timestamps of consecutive `requestAnimationFrame` callbacks. The sample targets two seconds, including time spent blocked if a slow frame delays the final read. Three pointer presses per sample targeted visible stage controls or the play surface. 234 of 234 reached the stage. Input includes event dispatch and the wait until a callback. It cannot verify pixels reaching a display or prove that a particular move was legal. The 18.3 ms check is separate. It combines 1440 × 900 and 1920 × 1080 over longer play.

One desktop result needs context. Blueprint had a 3,215 ms browser task shortly after the stage appeared. The first scheduled press reached dispatch at 3,758 ms into play. Only 15 frame intervals were observed in 4.1 seconds. The input column starts at the actual press, so it misses the wait before the browser could send it.

This is a quick screen for where to investigate. Each size has one observation per game, using a new document in a browser context shared across that size. Scheduling, compilation and asset decoding vary between runs. I kept the original values when choosing the ten.

## Repeat the sweep

Use [the measurement script](../../../scripts/audit-dec30/practice-speed.ts) from this branch and a fresh bundle of the version under study. `PLAYWRIGHT_CHROMIUM` can point at a local Chromium executable. The script emits one JSON object per game per size. To measure a subset, append game ids.

```sh
bun scripts/harness-bundle.ts --build=/tmp/practice-speed
bun scripts/audit-dec30/practice-speed.ts --bundle=/tmp/practice-speed
```
