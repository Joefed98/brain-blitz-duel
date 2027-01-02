# Catalogue measurements

**Investigation in progress.** These are 4× CPU desktop Chromium observations. They do not establish timing on a phone or readiness for merge. See [the method and played comparisons](PERFORMANCE.md).

## Most recent catalogue pairs

This is a per-game index of the latest attempt in this document. It combines different candidate revisions, not one build. These are the games that still measured slower. The separate played recheck in [Performance](PERFORMANCE.md) covers different attempts.

**Finish slower in 31 of 110**

Orbit (+45.15 ms), Iron Wall (+27.64 ms), Crazy Golf (+22.29 ms), Meteor (+17.03 ms), Hit Me (+16.47 ms), Swerve (+13.01 ms), High Rise (+11.48 ms), Apex (+9.42 ms), Labyrinth (+9.30 ms), Rainbow Bridge (+9.30 ms), Landing Lights (+9.22 ms), Round Trip (+8.63 ms), Night Shift (+8.46 ms), Cue Ball (+8.08 ms), Roofbound (+8.07 ms), Grappler (+7.77 ms), Blockzone (+7.20 ms), One Bolt (+6.55 ms), True Colours (+6.19 ms), Bomb Defusal (+5.03 ms), The Storm (+4.82 ms), Tilt (+3.62 ms), Past Lives (+2.91 ms), Interlock (+2.79 ms), Spacewalk (+2.38 ms), Tenfall (+2.27 ms), Coral Pop (+2.07 ms), Pull! (+1.24 ms), Double Take (+1.03 ms), Word Thief (+0.81 ms), Free Cell (+0.21 ms).

**Reveal slower in 23 of 110**

Box Six (+29.29 ms), Round Trip (+21.49 ms), Blockzone (+11.66 ms), Safe Cracker (+10.35 ms), Spacewalk (+7.54 ms), Matchmaker (+6.54 ms), Hanoi (+5.35 ms), Trio (+5.01 ms), Night Shift (+4.37 ms), Curl Champ (+4.12 ms), Pull! (+3.59 ms), Wavefront (+3.54 ms), Meteor (+3.03 ms), Who Blows First (+2.83 ms), Gemstone (+2.72 ms), Pipeline (+2.41 ms), Hit Me (+1.81 ms), Tilt (+1.61 ms), Fission (+1.39 ms), Cue Ball (+1.37 ms), Vertigo (+0.94 ms), Exact (+0.89 ms), Tenfall (+0.42 ms).

## First pass

110 games from the catalogue, including the seven Practice-only games. One idle pair produced a measured finish and reveal in 101 games. [118,377 frame intervals](catalogue-first.csv.gz) include live, finish and reveal. Grades, outcomes and signed durations agreed for the measured pairs. The idle path did not expose a measurable finish for Beat, Breaker, Bubble, Cross, Matchup, Pinball, Rally, Skyline or Snake. Those keys need recorded input. No missing run counts as a pass.

52 of 101 finish means and 23 of 101 reveal means were higher. This includes small positive differences even when the displayed means round to the same value. This first screen is an investigation of which games need work. It is not a pooled result with the subsequent rechecks.

This pass kept the shared frame and premium revisions of the second rework on both sides. It ran in catalogue order in groups of ten. For the first 40 games the candidate was the second rework. The land label and Vertigo summary changes were in place for games 41–50. From game 51 onward the candidate included run picture memoization. Later changes to the word and number boards were made after their respective first samples. The control kept the original versions. No other checks ran during sampling.

| Game | Window | Before | After | Mean change | Frames before / after |
| --- | --- | --- | --- | --- | --- |
| allrounder | live | 157.4 / 150.0 / 216.7 | 157.4 / 150.0 / 200.1 | +0.00 | 27 / 27 |
| allrounder | finish | 120.1 / 100.1 / 166.7 | 128.8 / 116.6 / 200.0 | +8.64 | 24 / 22 |
| allrounder | reveal | 20.9 / 16.7 / 33.3 | 21.4 / 16.7 / 33.3 | +0.50 | 383 / 374 |
| balance | live | 18.8 / 16.7 / 16.8 | 19.3 / 16.7 / 16.8 | +0.43 | 223 / 218 |
| balance | finish | 43.0 / 33.3 / 133.3 | 33.0 / 16.8 / 50.0 | -9.99 | 81 / 106 |
| balance | reveal | 42.7 / 16.7 / 99.9 | 28.4 / 16.7 / 50.0 | -14.37 | 186 / 282 |
| balltrack | live | 39.6 / 16.7 / 83.4 | 55.3 / 16.8 / 183.3 | +15.71 | 106 / 75 |
| balltrack | finish | 43.8 / 16.7 / 83.4 | 65.8 / 83.3 / 116.7 | +21.99 | 86 / 57 |
| balltrack | reveal | 56.5 / 16.7 / 116.8 | 28.5 / 16.7 / 49.9 | -27.98 | 142 / 281 |
| bastion | live | 55.8 / 50.0 / 83.3 | 63.6 / 50.0 / 100.0 | +7.86 | 75 / 66 |
| bastion | finish | 94.8 / 75.0 / 250.0 | 122.4 / 83.4 / 316.7 | +27.64 | 32 / 26 |
| bastion | reveal | 24.0 / 16.7 / 49.9 | 23.3 / 16.7 / 33.4 | -0.70 | 333 / 343 |
| blockfall | live | 17.6 / 16.7 / 16.8 | 24.7 / 16.7 / 50.1 | +7.13 | 239 / 170 |
| blockfall | finish | 41.0 / 33.4 / 83.3 | 48.2 / 49.9 / 100.0 | +7.20 | 67 / 57 |
| blockfall | reveal | 20.5 / 16.7 / 33.3 | 32.1 / 16.7 / 83.3 | +11.66 | 391 / 248 |
| blockparty | live | 119.0 / 108.3 / 366.6 | 127.0 / 50.0 / 700.0 | +7.98 | 36 / 34 |
| blockparty | finish | 114.1 / 133.3 / 216.7 | 107.8 / 116.6 / 200.1 | -6.22 | 32 / 34 |
| blockparty | reveal | 96.4 / 66.6 / 216.7 | 32.9 / 16.7 / 49.9 | -63.46 | 83 / 243 |
| blowfirst | live | 20.8 / 16.7 / 50.0 | 23.1 / 16.7 / 66.7 | +2.24 | 200 / 182 |
| blowfirst | finish | 21.2 / 16.7 / 33.4 | 25.1 / 16.7 / 50.0 | +3.85 | 154 / 131 |
| blowfirst | reveal | 26.9 / 16.7 / 50.1 | 24.7 / 16.7 / 33.4 | -2.24 | 297 / 324 |
| blueprint | live | 24.4 / 16.7 / 50.0 | 28.4 / 16.7 / 100.0 | +3.96 | 172 / 148 |
| blueprint | finish | 30.4 / 16.7 / 66.7 | 24.9 / 16.7 / 50.0 | -5.42 | 118 / 145 |
| blueprint | reveal | 32.4 / 16.7 / 83.3 | 21.6 / 16.7 / 33.3 | -10.82 | 247 / 371 |
| bomb | live | 19.0 / 16.7 / 16.8 | 21.5 / 16.7 / 33.3 | +2.54 | 214 / 195 |
| bomb | finish | 28.3 / 16.7 / 83.4 | 33.3 / 16.7 / 100.1 | +5.03 | 116 / 99 |
| bomb | reveal | 44.4 / 16.7 / 100.0 | 29.6 / 16.7 / 66.6 | -14.81 | 180 / 270 |
| bridges | live | 21.8 / 16.7 / 33.4 | 20.0 / 16.7 / 16.8 | -1.81 | 193 / 213 |
| bridges | finish | 31.4 / 16.7 / 66.7 | 21.3 / 16.7 / 33.4 | -10.06 | 121 / 178 |
| bridges | reveal | 28.6 / 16.7 / 66.6 | 19.8 / 16.7 / 16.8 | -8.79 | 280 / 407 |
| bullseye | live | 86.7 / 83.3 / 100.0 | 87.8 / 83.4 / 133.3 | +1.11 | 98 / 96 |
| bullseye | finish | 85.5 / 83.3 / 133.3 | 73.9 / 66.7 / 116.7 | -11.66 | 76 / 88 |
| bullseye | reveal | 23.5 / 16.7 / 33.4 | 22.3 / 16.7 / 33.4 | -1.25 | 680 / 718 |
| burst | live | 28.0 / 33.3 / 50.0 | 32.6 / 33.3 / 50.0 | +4.52 | 151 / 129 |
| burst | finish | 52.9 / 50.0 / 116.6 | 49.2 / 50.0 / 83.4 | -3.67 | 58 / 63 |
| burst | reveal | 25.9 / 16.7 / 50.0 | 27.3 / 16.7 / 50.1 | +1.39 | 309 / 292 |
| chain | live | 25.6 / 16.7 / 49.9 | 22.5 / 16.7 / 33.4 | -3.15 | 164 / 187 |
| chain | finish | 19.3 / 16.7 / 33.3 | 19.5 / 16.7 / 33.3 | +0.28 | 186 / 185 |
| chain | reveal | 21.9 / 16.7 / 33.4 | 22.2 / 16.7 / 33.4 | +0.24 | 365 / 361 |
| chargebank | live | 33.1 / 33.3 / 66.7 | 29.9 / 25.0 / 50.1 | -3.19 | 127 / 140 |
| chargebank | finish | 66.7 / 50.1 / 166.6 | 66.3 / 50.0 / 133.3 | -0.33 | 53 / 51 |
| chargebank | reveal | 23.0 / 16.7 / 33.4 | 20.7 / 16.7 / 33.3 | -2.32 | 348 / 387 |
| checkout | live | 21.1 / 16.7 / 33.4 | 17.9 / 16.7 / 16.8 | -3.19 | 190 / 234 |
| checkout | finish | 58.8 / 50.0 / 150.0 | 38.6 / 33.3 / 66.7 | -20.19 | 57 / 89 |
| checkout | reveal | 52.6 / 16.7 / 116.7 | 23.9 / 16.7 / 33.4 | -28.73 | 153 / 335 |
| circuit | live | 33.8 / 33.3 / 66.5 | 33.2 / 33.3 / 66.6 | -0.55 | 119 / 126 |
| circuit | finish | 56.8 / 33.4 / 116.7 | 41.3 / 33.4 / 66.7 | -15.56 | 61 / 84 |
| circuit | reveal | 27.5 / 16.7 / 50.1 | 19.2 / 16.7 / 16.8 | -8.27 | 291 / 417 |
| clayshoot | live | 19.4 / 16.7 / 33.4 | 20.4 / 16.7 / 49.9 | +1.01 | 217 / 203 |
| clayshoot | finish | 34.2 / 33.3 / 50.0 | 35.4 / 33.3 / 50.1 | +1.24 | 99 / 96 |
| clayshoot | reveal | 23.8 / 16.7 / 50.0 | 27.4 / 16.7 / 66.6 | +3.59 | 336 / 292 |
| codebreaker | live | 63.0 / 16.8 / 300.1 | 35.0 / 16.7 / 133.3 | -28.04 | 69 / 120 |
| codebreaker | finish | 55.7 / 33.3 / 116.7 | 29.9 / 16.7 / 66.7 | -25.80 | 67 / 127 |
| codebreaker | reveal | 49.5 / 16.7 / 116.7 | 21.9 / 16.7 / 33.3 | -27.63 | 162 / 366 |
| commonground | live | 19.1 / 16.7 / 33.3 | 19.0 / 16.7 / 33.3 | -0.09 | 220 / 221 |
| commonground | finish | 44.7 / 33.4 / 100.0 | 61.2 / 50.0 / 100.1 | +16.47 | 76 / 55 |
| commonground | reveal | 24.7 / 16.7 / 50.0 | 24.7 / 16.7 / 50.0 | +0.00 | 324 / 324 |
| cups | live | 26.1 / 16.7 / 49.9 | 32.8 / 33.3 / 83.3 | +6.73 | 161 / 128 |
| cups | finish | 28.0 / 33.3 / 50.0 | 38.7 / 33.3 / 66.7 | +10.70 | 125 / 90 |
| cups | reveal | 24.4 / 16.7 / 50.1 | 23.8 / 16.7 / 33.3 | -0.58 | 328 / 336 |
| curling | live | 149.4 / 133.2 / 216.8 | 102.4 / 100.0 / 149.9 | -46.97 | 28 / 41 |
| curling | finish | 140.9 / 116.6 / 233.4 | 120.0 / 100.0 / 183.3 | -20.91 | 22 / 25 |
| curling | reveal | 24.0 / 16.7 / 49.9 | 28.1 / 16.7 / 50.0 | +4.12 | 334 / 285 |
| divide | live | 32.1 / 33.3 / 50.1 | 24.0 / 16.7 / 33.4 | -8.06 | 131 / 175 |
| divide | finish | 33.8 / 25.0 / 66.7 | 32.1 / 33.2 / 66.5 | -1.72 | 102 / 108 |
| divide | reveal | 21.6 / 16.7 / 33.3 | 19.3 / 16.7 / 16.8 | -2.29 | 371 / 415 |
| downhill | live | 232.4 / 233.3 / 283.4 | 237.2 / 233.3 / 316.6 | +4.85 | 18 / 17 |
| downhill | finish | 387.0 / 366.6 / 666.7 | 218.9 / 200.1 / 366.6 | -168.15 | 9 / 15 |
| downhill | reveal | 26.2 / 16.7 / 50.0 | 23.1 / 16.7 / 33.4 | -3.11 | 305 / 346 |
| fences | live | 23.7 / 16.7 / 50.0 | 25.8 / 16.7 / 66.5 | +2.04 | 177 / 163 |
| fences | finish | 32.0 / 16.7 / 83.4 | 46.6 / 16.8 / 133.3 | +14.65 | 98 / 69 |
| fences | reveal | 59.1 / 16.7 / 133.2 | 26.5 / 16.7 / 50.0 | -32.59 | 135 / 302 |
| fillomino | live | 21.5 / 16.7 / 33.4 | 28.8 / 16.7 / 50.0 | +7.30 | 195 / 141 |
| fillomino | finish | 33.7 / 16.7 / 66.7 | 74.4 / 33.2 / 383.3 | +40.69 | 85 / 43 |
| fillomino | reveal | 27.0 / 16.7 / 50.1 | 31.6 / 16.7 / 83.3 | +4.53 | 296 / 253 |
| fivehands | live | 37.1 / 33.3 / 66.6 | 34.7 / 33.3 / 66.6 | -2.34 | 112 / 121 |
| fivehands | finish | 36.9 / 33.3 / 66.7 | 30.5 / 33.3 / 66.6 | -6.33 | 85 / 107 |
| fivehands | reveal | 35.9 / 16.7 / 83.4 | 24.4 / 16.7 / 33.4 | -11.48 | 223 / 328 |
| flail | live | 24.0 / 16.7 / 33.4 | 23.4 / 16.7 / 33.4 | -0.57 | 175 / 180 |
| flail | finish | 50.0 / 33.4 / 100.0 | 46.4 / 33.4 / 100.0 | -3.55 | 57 / 61 |
| flail | reveal | 25.6 / 16.7 / 50.0 | 21.6 / 16.7 / 33.4 | -4.07 | 303 / 371 |
| flip | live | 91.3 / 83.3 / 149.9 | 78.1 / 66.7 / 150.0 | -13.22 | 46 / 54 |
| flip | finish | 91.4 / 83.4 / 183.3 | 99.5 / 99.9 / 166.7 | +8.07 | 37 / 34 |
| flip | reveal | 24.7 / 16.7 / 49.9 | 21.7 / 16.7 / 33.4 | -2.95 | 324 / 368 |
| flood | live | 24.7 / 16.7 / 50.0 | 22.0 / 16.7 / 33.4 | -2.74 | 155 / 191 |
| flood | finish | 66.1 / 33.4 / 216.7 | 54.0 / 33.3 / 116.8 | -12.03 | 57 / 70 |
| flood | reveal | 83.3 / 66.7 / 266.7 | 29.2 / 16.7 / 50.1 | -54.13 | 95 / 274 |
| flow | live | 20.3 / 16.7 / 33.3 | 19.1 / 16.7 / 16.8 | -1.20 | 207 / 220 |
| flow | finish | 28.6 / 16.7 / 66.6 | 23.1 / 16.7 / 50.0 | -5.49 | 119 / 148 |
| flow | reveal | 45.7 / 16.7 / 116.7 | 22.7 / 16.7 / 33.3 | -22.99 | 175 / 352 |
| fragile | live | 34.4 / 33.3 / 50.1 | 25.0 / 16.7 / 50.0 | -9.43 | 122 / 168 |
| fragile | finish | 63.5 / 50.0 / 100.1 | 52.3 / 50.0 / 116.7 | -11.24 | 48 / 58 |
| fragile | reveal | 20.3 / 16.7 / 16.8 | 19.6 / 16.7 / 16.8 | -0.74 | 394 / 409 |
| freecell | live | 24.9 / 16.7 / 33.4 | 27.3 / 16.7 / 50.0 | +2.49 | 169 / 153 |
| freecell | finish | 30.6 / 16.7 / 66.6 | 39.3 / 33.3 / 100.0 | +8.67 | 99 / 78 |
| freecell | reveal | 27.6 / 16.7 / 50.1 | 27.2 / 16.7 / 50.0 | -0.38 | 290 / 294 |
| goldrush | live | 25.3 / 16.7 / 50.0 | 26.2 / 16.7 / 50.1 | +0.95 | 166 / 160 |
| goldrush | finish | 30.7 / 16.8 / 66.6 | 24.1 / 16.7 / 50.0 | -6.62 | 90 / 114 |
| goldrush | reveal | 24.5 / 16.7 / 50.0 | 22.8 / 16.7 / 33.4 | -1.75 | 326 / 351 |
| gravity | live | 23.2 / 16.7 / 50.0 | 26.2 / 16.7 / 83.3 | +3.04 | 181 / 160 |
| gravity | finish | 118.4 / 83.3 / 300.0 | 156.8 / 133.3 / 349.9 | +38.43 | 29 / 22 |
| gravity | reveal | 31.6 / 16.7 / 66.7 | 26.3 / 16.7 / 49.9 | -5.27 | 253 / 303 |
| hitme | live | 21.0 / 16.7 / 33.4 | 18.5 / 16.7 / 33.3 | -2.50 | 200 / 227 |
| hitme | finish | 50.6 / 50.0 / 83.3 | 67.0 / 50.0 / 150.0 | +16.47 | 58 / 44 |
| hitme | reveal | 19.2 / 16.7 / 16.8 | 21.0 / 16.7 / 33.3 | +1.81 | 417 / 381 |
| hover | live | 44.9 / 33.4 / 100.0 | 25.9 / 16.7 / 50.0 | -18.93 | 94 / 162 |
| hover | finish | 48.6 / 33.4 / 166.7 | 34.0 / 33.3 / 66.6 | -14.56 | 58 / 74 |
| hover | reveal | 74.8 / 16.8 / 233.4 | 27.7 / 16.7 / 50.1 | -47.08 | 105 / 289 |
| iceslide | live | 20.4 / 16.7 / 33.3 | 25.3 / 16.7 / 33.3 | +4.89 | 196 / 166 |
| iceslide | finish | 25.4 / 16.7 / 50.0 | 31.1 / 16.7 / 50.0 | +5.62 | 131 / 110 |
| iceslide | reveal | 39.6 / 16.7 / 83.3 | 30.8 / 16.7 / 50.0 | -8.83 | 202 / 260 |
| inkbridge | live | 20.1 / 16.7 / 33.4 | 22.2 / 16.7 / 33.3 | +2.13 | 209 / 189 |
| inkbridge | finish | 27.7 / 16.7 / 33.4 | 37.0 / 33.3 / 50.1 | +9.30 | 145 / 109 |
| inkbridge | reveal | 33.2 / 16.7 / 66.7 | 27.9 / 16.7 / 50.0 | -5.26 | 241 / 287 |
| kakuro | live | 20.5 / 16.7 / 33.4 | 18.8 / 16.7 / 16.8 | -1.63 | 207 / 193 |
| kakuro | finish | 38.3 / 33.4 / 66.6 | 55.3 / 50.0 / 100.0 | +17.00 | 91 / 60 |
| kakuro | reveal | 25.8 / 16.7 / 66.6 | 22.9 / 16.7 / 33.3 | -2.95 | 310 / 350 |
| landing | live | 26.6 / 16.7 / 49.9 | 26.8 / 16.7 / 66.6 | +0.23 | 158 / 156 |
| landing | finish | 35.0 / 33.3 / 66.7 | 44.2 / 33.3 / 83.4 | +9.22 | 99 / 78 |
| landing | reveal | 24.1 / 16.7 / 33.4 | 23.6 / 16.7 / 33.4 | -0.50 | 332 / 339 |
| laser | live | 30.0 / 16.7 / 50.0 | 28.9 / 16.7 / 66.7 | -1.10 | 140 / 143 |
| laser | finish | 31.8 / 16.7 / 66.7 | 32.3 / 16.7 / 66.7 | +0.48 | 101 / 99 |
| laser | reveal | 36.0 / 16.7 / 83.3 | 33.5 / 16.7 / 83.3 | -2.56 | 222 / 239 |
| letterwheel | live | 21.1 / 16.7 / 33.4 | 22.2 / 16.7 / 33.4 | +1.09 | 198 / 189 |
| letterwheel | finish | 370.8 / 333.4 / 849.9 | 320.0 / 375.0 / 916.6 | -50.83 | 8 / 10 |
| letterwheel | reveal | 41.6 / 16.7 / 83.3 | 1604.1 / 1558.3 / 2899.8 | +1562.52 | 192 / 4 |
| lightup | live | 20.8 / 16.7 / 50.0 | 19.3 / 16.7 / 33.3 | -1.53 | 202 / 218 |
| lightup | finish | 53.8 / 50.0 / 100.0 | 32.2 / 33.2 / 66.7 | -21.56 | 71 / 117 |
| lightup | reveal | 36.2 / 16.7 / 66.8 | 22.0 / 16.7 / 33.3 | -14.23 | 221 / 365 |
| mahjong | live | 20.3 / 16.7 / 33.4 | 17.6 / 16.7 / 16.8 | -2.72 | 207 / 239 |
| mahjong | finish | 35.9 / 33.3 / 66.7 | 38.7 / 33.3 / 66.7 | +2.81 | 85 / 84 |
| mahjong | reveal | 23.2 / 16.7 / 33.4 | 25.2 / 16.7 / 50.0 | +2.05 | 345 / 317 |
| maze | live | 18.5 / 16.7 / 16.8 | 20.0 / 16.7 / 16.8 | +1.50 | 227 / 210 |
| maze | finish | 18.9 / 16.7 / 33.3 | 20.1 / 16.7 / 33.4 | +1.16 | 185 / 171 |
| maze | reveal | 174.4 / 216.6 / 383.3 | 20.3 / 16.7 / 33.3 | -154.13 | 45 / 394 |
| minesweeper | live | 19.3 / 16.7 / 16.8 | 18.7 / 16.7 / 16.8 | -0.60 | 872 / 900 |
| minesweeper | finish | 19.4 / 16.7 / 33.3 | 21.7 / 16.7 / 33.4 | +2.34 | 668 / 596 |
| minesweeper | reveal | 22.4 / 16.7 / 33.4 | 21.2 / 16.7 / 33.3 | -1.24 | 1428 / 1512 |
| minigolf | live | 88.2 / 83.3 / 116.7 | 107.7 / 83.4 / 216.7 | +19.50 | 48 / 39 |
| minigolf | finish | 93.7 / 83.4 / 150.0 | 89.7 / 83.3 / 133.3 | -4.04 | 32 / 34 |
| minigolf | reveal | 34.6 / 16.7 / 33.4 | 42.3 / 16.7 / 66.7 | +7.70 | 231 / 189 |
| nightshift | live | 45.3 / 33.4 / 66.7 | 37.5 / 33.3 / 66.7 | -7.84 | 93 / 112 |
| nightshift | finish | 37.6 / 33.3 / 99.9 | 46.1 / 33.3 / 116.6 | +8.46 | 94 / 76 |
| nightshift | reveal | 22.4 / 16.7 / 33.3 | 26.8 / 16.7 / 50.1 | +4.37 | 357 / 295 |
| nonogram | live | 20.7 / 16.7 / 33.4 | 19.3 / 16.7 / 33.3 | -1.42 | 203 / 218 |
| nonogram | finish | 18.7 / 16.7 / 33.3 | 30.9 / 16.7 / 66.7 | +12.18 | 203 / 123 |
| nonogram | reveal | 24.9 / 16.7 / 50.0 | 35.6 / 16.7 / 66.6 | +10.72 | 321 / 224 |
| numhunt | live | 20.3 / 16.7 / 16.8 | 19.0 / 16.7 / 16.8 | -1.29 | 207 / 221 |
| numhunt | finish | 34.2 / 16.7 / 50.1 | 30.6 / 16.7 / 50.1 | -3.59 | 111 / 124 |
| numhunt | reveal | 28.6 / 16.7 / 66.6 | 20.0 / 16.7 / 16.8 | -8.63 | 273 / 400 |
| numline | live | 18.5 / 16.7 / 16.8 | 17.6 / 16.7 / 16.8 | -0.86 | 227 / 238 |
| numline | finish | 30.0 / 33.3 / 50.0 | 37.0 / 33.3 / 66.7 | +6.99 | 116 / 95 |
| numline | reveal | 36.4 / 16.7 / 83.3 | 30.5 / 16.7 / 66.7 | -5.86 | 212 / 262 |
| numpyramid | live | 24.8 / 16.7 / 66.6 | 23.8 / 16.7 / 66.6 | -0.93 | 169 / 170 |
| numpyramid | finish | 63.3 / 50.0 / 166.6 | 62.6 / 50.0 / 150.1 | -0.75 | 55 / 53 |
| numpyramid | reveal | 30.7 / 16.7 / 66.6 | 26.0 / 16.7 / 50.0 | -4.68 | 261 / 308 |
| onebolt | live | 30.9 / 33.3 / 50.0 | 26.4 / 16.7 / 50.0 | -4.47 | 136 / 159 |
| onebolt | finish | 33.9 / 33.3 / 66.7 | 40.5 / 33.3 / 99.9 | +6.55 | 84 / 70 |
| onebolt | reveal | 20.6 / 16.7 / 16.8 | 18.6 / 16.7 / 16.8 | -2.06 | 388 / 431 |
| onematch | live | 34.3 / 33.3 / 50.1 | 25.9 / 16.7 / 50.0 | -8.36 | 122 / 162 |
| onematch | finish | 28.3 / 16.7 / 66.6 | 27.2 / 16.7 / 50.1 | -1.09 | 115 / 119 |
| onematch | reveal | 23.8 / 16.7 / 33.4 | 20.4 / 16.7 / 33.4 | -3.45 | 336 / 393 |
| orbit | live | 120.0 / 116.6 / 199.9 | 136.7 / 116.7 / 316.6 | +16.67 | 35 / 30 |
| orbit | finish | 134.7 / 116.8 / 233.4 | 179.8 / 150.0 / 433.3 | +45.15 | 25 / 19 |
| orbit | reveal | 31.2 / 16.7 / 66.7 | 28.4 / 16.7 / 50.0 | -2.88 | 256 / 282 |
| outpost | live | 42.6 / 33.4 / 83.3 | 37.6 / 33.3 / 83.3 | -4.94 | 99 / 112 |
| outpost | finish | 29.3 / 16.7 / 50.0 | 22.5 / 16.7 / 33.4 | -6.88 | 138 / 181 |
| outpost | reveal | 27.2 / 16.7 / 50.1 | 22.7 / 16.7 / 33.3 | -4.42 | 297 / 354 |
| pairmatch | live | 22.8 / 16.7 / 33.3 | 22.8 / 16.7 / 16.8 | -0.01 | 181 / 184 |
| pairmatch | finish | 101.0 / 75.0 / 550.0 | 136.4 / 83.3 / 433.4 | +35.32 | 16 / 11 |
| pairmatch | reveal | 42.1 / 16.7 / 116.7 | 23.1 / 16.7 / 33.3 | -19.05 | 190 / 347 |
| pastlives | live | 21.2 / 16.7 / 33.3 | 20.5 / 16.7 / 33.3 | -0.72 | 198 / 205 |
| pastlives | finish | 18.7 / 16.7 / 33.3 | 21.6 / 16.7 / 33.4 | +2.91 | 162 / 141 |
| pastlives | reveal | 28.8 / 16.7 / 66.6 | 23.0 / 16.7 / 33.4 | -5.80 | 278 / 346 |
| pipes | live | 18.2 / 16.7 / 16.8 | 28.7 / 16.7 / 66.6 | +10.50 | 231 / 147 |
| pipes | finish | 21.8 / 16.7 / 33.4 | 33.7 / 16.8 / 83.3 | +11.92 | 147 / 95 |
| pipes | reveal | 25.4 / 16.7 / 50.0 | 24.8 / 16.7 / 33.4 | -0.63 | 315 / 323 |
| pool | live | 78.1 / 66.7 / 100.1 | 87.8 / 83.3 / 150.0 | +9.76 | 54 / 48 |
| pool | finish | 72.6 / 66.7 / 116.7 | 80.7 / 66.7 / 183.3 | +8.08 | 42 / 38 |
| pool | reveal | 29.0 / 16.7 / 66.6 | 30.4 / 16.7 / 66.7 | +1.37 | 276 / 263 |
| puckrush | live | 237.0 / 233.4 / 266.7 | 231.5 / 233.3 / 299.9 | -5.56 | 18 / 18 |
| puckrush | finish | 301.7 / 291.7 / 400.0 | 229.5 / 216.7 / 350.0 | -72.18 | 10 / 13 |
| puckrush | reveal | 25.9 / 16.7 / 50.0 | 21.6 / 16.7 / 33.4 | -4.33 | 309 / 371 |
| push | live | 19.5 / 16.7 / 33.3 | 21.1 / 16.7 / 33.3 | +1.62 | 219 / 199 |
| push | finish | 23.7 / 16.7 / 50.0 | 22.8 / 16.7 / 50.0 | -0.89 | 135 / 141 |
| push | reveal | 39.0 / 16.7 / 133.3 | 28.4 / 16.7 / 83.2 | -10.60 | 205 / 282 |
| queens | live | 19.0 / 16.7 / 16.8 | 26.9 / 16.7 / 66.7 | +7.92 | 221 / 156 |
| queens | finish | 18.1 / 16.7 / 16.8 | 25.8 / 16.7 / 50.1 | +7.74 | 188 / 131 |
| queens | reveal | 33.5 / 16.7 / 66.7 | 21.4 / 16.7 / 33.3 | -12.09 | 239 / 373 |
| racing | live | 207.5 / 191.7 / 316.7 | 183.3 / 183.3 / 233.3 | -24.16 | 20 / 23 |
| racing | finish | 278.3 / 266.6 / 400.0 | 235.9 / 200.0 / 416.6 | -42.44 | 10 / 13 |
| racing | reveal | 24.3 / 16.7 / 49.9 | 30.8 / 16.7 / 83.3 | +6.45 | 329 / 260 |
| ricochet | live | 50.8 / 33.4 / 66.7 | 36.7 / 33.4 / 50.1 | -14.11 | 415 / 570 |
| ricochet | finish | 69.1 / 66.6 / 133.3 | 45.5 / 49.9 / 66.7 | -23.61 | 235 / 355 |
| ricochet | reveal | 23.3 / 16.7 / 49.9 | 20.5 / 16.7 / 33.3 | -2.86 | 1715 / 1955 |
| rings | live | 22.9 / 16.7 / 33.4 | 17.5 / 16.7 / 16.8 | -5.43 | 184 / 224 |
| rings | finish | 162.7 / 150.0 / 283.2 | 147.8 / 133.3 / 266.6 | -14.87 | 21 / 23 |
| rings | reveal | 81.5 / 75.0 / 216.8 | 24.1 / 16.7 / 33.4 | -57.40 | 98 / 329 |
| roundtrip | live | 24.8 / 16.7 / 33.3 | 18.7 / 16.7 / 16.8 | -6.15 | 184 / 225 |
| roundtrip | finish | 30.0 / 16.7 / 50.1 | 30.2 / 16.7 / 66.7 | +0.22 | 124 / 122 |
| roundtrip | reveal | 34.3 / 16.7 / 66.6 | 21.1 / 16.7 / 33.3 | -13.23 | 233 / 379 |
| safe | live | 18.6 / 16.7 / 33.3 | 20.3 / 16.7 / 33.3 | +1.71 | 226 / 207 |
| safe | finish | 23.6 / 16.7 / 33.4 | 26.0 / 16.7 / 50.1 | +2.40 | 148 / 135 |
| safe | reveal | 24.3 / 16.7 / 50.0 | 20.8 / 16.7 / 33.4 | -3.48 | 329 / 384 |
| sender | live | 42.2 / 33.3 / 66.7 | 22.6 / 16.7 / 33.4 | -19.59 | 100 / 186 |
| sender | finish | 42.4 / 33.4 / 83.4 | 41.2 / 33.4 / 66.7 | -1.24 | 79 / 83 |
| sender | reveal | 25.5 / 16.7 / 50.1 | 21.7 / 16.7 / 33.3 | -3.80 | 314 / 369 |
| shikaku | live | 17.8 / 16.7 / 16.8 | 23.3 / 16.7 / 33.4 | +5.54 | 236 / 180 |
| shikaku | finish | 19.0 / 16.7 / 16.8 | 20.8 / 16.7 / 33.4 | +1.76 | 163 / 150 |
| shikaku | reveal | 25.5 / 16.7 / 50.0 | 23.4 / 16.7 / 33.4 | -2.09 | 314 / 342 |
| slipstream | live | 174.6 / 166.7 / 216.7 | 167.3 / 166.6 / 216.6 | -7.31 | 23 / 25 |
| slipstream | finish | 197.0 / 183.4 / 333.3 | 179.8 / 166.6 / 333.4 | -17.23 | 17 / 19 |
| slipstream | reveal | 21.9 / 16.7 / 33.4 | 20.9 / 16.7 / 33.3 | -0.98 | 365 / 382 |
| snap | live | 19.5 / 16.7 / 33.4 | 20.9 / 16.7 / 33.3 | +1.36 | 215 / 201 |
| snap | finish | 34.5 / 16.7 / 83.3 | 32.4 / 16.7 / 83.3 | -2.06 | 104 / 106 |
| snap | reveal | 29.1 / 16.7 / 50.1 | 20.6 / 16.7 / 16.8 | -8.46 | 274 / 388 |
| spotdiff | live | 18.6 / 16.7 / 16.8 | 16.9 / 16.7 / 16.8 | -1.65 | 226 / 248 |
| spotdiff | finish | 29.8 / 16.7 / 66.7 | 32.6 / 33.3 / 66.7 | +2.82 | 121 / 110 |
| spotdiff | reveal | 21.5 / 16.7 / 33.4 | 24.0 / 16.7 / 33.4 | +2.51 | 371 / 333 |
| sprint | live | 31.9 / 16.7 / 66.7 | 30.4 / 16.8 / 66.7 | -1.53 | 132 / 137 |
| sprint | finish | 25.6 / 16.7 / 33.4 | 24.7 / 16.7 / 33.4 | -0.85 | 146 / 147 |
| sprint | reveal | 25.5 / 16.7 / 50.0 | 21.2 / 16.7 / 33.4 | -4.31 | 312 / 377 |
| storm | live | 35.4 / 33.3 / 83.4 | 44.2 / 33.3 / 116.6 | +8.78 | 119 / 95 |
| storm | finish | 24.9 / 16.7 / 50.0 | 29.7 / 25.0 / 66.6 | +4.82 | 132 / 110 |
| storm | reveal | 27.1 / 16.7 / 50.0 | 24.8 / 16.7 / 33.4 | -2.27 | 295 / 322 |
| strikeout | live | 27.4 / 16.7 / 99.9 | 23.6 / 16.7 / 66.7 | -3.85 | 153 / 190 |
| strikeout | finish | 53.4 / 25.0 / 233.3 | 61.7 / 41.6 / 150.0 | +8.22 | 58 / 50 |
| strikeout | reveal | 27.0 / 16.7 / 50.0 | 33.1 / 16.7 / 50.1 | +6.03 | 296 / 244 |
| sudoku | live | 23.2 / 16.7 / 33.4 | 20.3 / 16.7 / 33.4 | -2.93 | 181 / 208 |
| sudoku | finish | 20.9 / 16.7 / 33.4 | 21.9 / 16.7 / 33.4 | +0.99 | 154 / 147 |
| sudoku | reveal | 72.1 / 16.7 / 149.9 | 58.0 / 16.7 / 83.4 | -14.10 | 111 / 138 |
| swapword | live | 20.6 / 16.7 / 16.8 | 22.6 / 16.7 / 33.3 | +1.99 | 204 / 186 |
| swapword | finish | 27.2 / 16.7 / 83.4 | 26.2 / 16.7 / 66.6 | -1.00 | 114 / 119 |
| swapword | reveal | 72.7 / 16.7 / 166.7 | 165.6 / 16.7 / 1366.7 | +92.89 | 110 / 48 |
| swerve | live | 259.4 / 250.0 / 383.3 | 245.1 / 233.3 / 466.7 | -14.28 | 16 / 17 |
| swerve | finish | 55.3 / 50.0 / 99.9 | 68.3 / 66.6 / 133.3 | +13.01 | 63 / 51 |
| swerve | reveal | 28.3 / 16.7 / 66.6 | 25.4 / 16.7 / 50.0 | -2.87 | 283 / 315 |
| swing | live | 43.1 / 33.4 / 66.7 | 39.8 / 33.4 / 66.7 | -3.29 | 97 / 105 |
| swing | finish | 33.5 / 33.3 / 66.6 | 41.3 / 33.3 / 83.3 | +7.77 | 103 / 84 |
| swing | reveal | 29.2 / 16.7 / 66.6 | 26.8 / 16.7 / 50.1 | -2.43 | 274 / 297 |
| target | live | 20.7 / 16.7 / 16.8 | 20.8 / 16.7 / 33.4 | +0.10 | 207 / 202 |
| target | finish | 26.3 / 16.7 / 33.4 | 24.1 / 16.7 / 33.4 | -2.23 | 133 / 146 |
| target | reveal | 19.2 / 16.7 / 33.3 | 20.1 / 16.7 / 33.3 | +0.89 | 416 / 396 |
| tendrop | live | 25.0 / 16.7 / 50.0 | 29.6 / 33.2 / 66.7 | +4.58 | 168 / 142 |
| tendrop | finish | 38.2 / 33.3 / 50.0 | 40.5 / 33.4 / 66.7 | +2.27 | 89 / 84 |
| tendrop | reveal | 22.6 / 16.7 / 33.4 | 23.0 / 16.7 / 49.9 | +0.42 | 351 / 349 |
| tents | live | 32.2 / 16.7 / 83.4 | 24.1 / 16.7 / 50.1 | -8.05 | 130 / 172 |
| tents | finish | 30.4 / 16.7 / 83.3 | 40.9 / 16.7 / 100.1 | +10.51 | 115 / 81 |
| tents | reveal | 28.7 / 16.7 / 66.6 | 26.2 / 16.7 / 50.0 | -2.44 | 279 / 305 |
| tightfit | live | 54.5 / 50.0 / 83.4 | 50.0 / 50.0 / 83.3 | -4.55 | 77 / 84 |
| tightfit | finish | 100.9 / 83.3 / 200.0 | 66.4 / 50.1 / 83.3 | -34.51 | 38 / 55 |
| tightfit | reveal | 24.7 / 16.7 / 50.0 | 19.6 / 16.7 / 33.3 | -5.13 | 324 / 409 |
| tilegrid | live | 19.9 / 16.7 / 33.3 | 23.2 / 16.7 / 50.0 | +3.35 | 209 / 181 |
| tilegrid | finish | 23.4 / 16.7 / 50.0 | 28.6 / 16.7 / 66.7 | +5.21 | 137 / 112 |
| tilegrid | reveal | 31.1 / 16.7 / 66.6 | 27.0 / 16.7 / 50.0 | -4.10 | 257 / 296 |
| tilt | live | 79.2 / 66.8 / 116.7 | 76.1 / 66.7 / 100.1 | -3.18 | 53 / 55 |
| tilt | finish | 83.3 / 83.3 / 166.7 | 87.0 / 83.3 / 133.3 | +3.62 | 48 / 46 |
| tilt | reveal | 24.4 / 16.7 / 33.4 | 26.0 / 16.7 / 33.4 | +1.61 | 328 / 307 |
| tower | live | 20.5 / 16.7 / 33.4 | 24.5 / 16.7 / 66.7 | +4.02 | 205 / 168 |
| tower | finish | 22.8 / 16.7 / 50.0 | 29.8 / 16.7 / 66.7 | +6.97 | 158 / 121 |
| tower | reveal | 44.7 / 16.7 / 100.0 | 31.4 / 16.7 / 50.0 | -13.33 | 179 / 254 |
| trail | live | 22.1 / 16.7 / 33.3 | 21.3 / 16.7 / 33.4 | -0.79 | 190 / 197 |
| trail | finish | 41.0 / 33.3 / 66.7 | 27.3 / 16.7 / 50.0 | -13.70 | 83 / 129 |
| trail | reveal | 42.8 / 16.7 / 83.4 | 23.1 / 16.7 / 33.4 | -19.66 | 187 / 346 |
| trio | live | 20.3 / 16.7 / 33.3 | 17.6 / 16.7 / 16.8 | -2.64 | 207 / 238 |
| trio | finish | 18.7 / 16.7 / 33.3 | 20.9 / 16.7 / 33.3 | +2.20 | 193 / 171 |
| trio | reveal | 23.5 / 16.7 / 50.0 | 20.7 / 16.7 / 16.8 | -2.74 | 341 / 386 |
| tripeaks | live | 41.7 / 33.3 / 66.7 | 27.3 / 33.3 / 50.0 | -14.48 | 99 / 154 |
| tripeaks | finish | 47.9 / 50.0 / 100.0 | 34.3 / 33.3 / 50.1 | -13.62 | 64 / 87 |
| tripeaks | reveal | 24.7 / 16.7 / 50.0 | 23.8 / 16.7 / 33.4 | -0.93 | 322 / 336 |
| truecolours | live | 40.4 / 33.3 / 116.6 | 28.2 / 33.2 / 50.0 | -12.20 | 104 / 149 |
| truecolours | finish | 27.5 / 16.7 / 50.0 | 32.7 / 16.7 / 33.4 | +5.13 | 121 / 101 |
| truecolours | reveal | 99.0 / 116.6 / 233.3 | 33.8 / 16.7 / 83.3 | -65.13 | 80 / 236 |
| tubes | live | 19.1 / 16.7 / 33.3 | 17.7 / 16.7 / 16.8 | -1.38 | 219 / 237 |
| tubes | finish | 25.0 / 16.7 / 50.0 | 28.5 / 16.7 / 50.0 | +3.46 | 140 / 123 |
| tubes | reveal | 33.9 / 16.7 / 83.4 | 21.6 / 16.7 / 33.3 | -12.30 | 228 / 370 |
| unblock | live | 19.9 / 16.7 / 33.3 | 21.3 / 16.7 / 16.8 | +1.41 | 211 / 197 |
| unblock | finish | 21.3 / 16.7 / 50.0 | 20.0 / 16.7 / 33.3 | -1.26 | 174 / 185 |
| unblock | reveal | 53.0 / 16.7 / 150.0 | 34.0 / 16.7 / 66.6 | -19.01 | 151 / 235 |
| untangle | live | 19.1 / 16.7 / 16.8 | 23.0 / 16.7 / 33.3 | +3.92 | 220 / 184 |
| untangle | finish | 56.0 / 50.0 / 99.9 | 42.9 / 33.4 / 83.3 | -13.13 | 64 / 84 |
| untangle | reveal | 32.8 / 16.7 / 66.7 | 22.9 / 16.7 / 33.4 | -9.93 | 244 / 350 |
| vertigo | live | 236.1 / 216.6 / 516.5 | 203.3 / 191.6 / 533.3 | -32.78 | 18 / 20 |
| vertigo | finish | 138.5 / 133.3 / 216.6 | 117.7 / 116.7 / 250.0 | -20.72 | 26 / 31 |
| vertigo | reveal | 21.9 / 16.7 / 33.3 | 22.9 / 16.7 / 33.4 | +0.94 | 365 / 350 |
| wavefront | live | 35.7 / 33.3 / 50.0 | 35.2 / 33.3 / 50.1 | -0.58 | 118 / 119 |
| wavefront | finish | 52.4 / 50.0 / 83.3 | 44.5 / 33.4 / 83.3 | -7.90 | 62 / 73 |
| wavefront | reveal | 22.6 / 16.7 / 33.4 | 26.1 / 16.7 / 50.0 | +3.54 | 354 / 306 |
| whack | live | 19.8 / 16.7 / 33.4 | 20.8 / 16.7 / 33.4 | +1.00 | 212 / 201 |
| whack | finish | 38.3 / 33.3 / 83.3 | 34.5 / 33.3 / 66.7 | -3.78 | 88 / 102 |
| whack | reveal | 25.2 / 16.7 / 50.0 | 24.7 / 16.7 / 49.9 | -0.49 | 318 / 325 |
| wordhunt | live | 23.9 / 16.7 / 33.4 | 18.6 / 16.7 / 16.8 | -5.28 | 183 / 226 |
| wordhunt | finish | 24.9 / 16.7 / 50.1 | 22.7 / 16.7 / 50.0 | -2.25 | 139 / 155 |
| wordhunt | reveal | 29.2 / 16.7 / 66.6 | 24.2 / 16.7 / 50.0 | -5.00 | 272 / 331 |
| wordsearch | live | 21.9 / 16.7 / 50.0 | 25.7 / 16.7 / 50.1 | +3.80 | 189 / 163 |
| wordsearch | finish | 109.7 / 50.0 / 250.0 | 91.2 / 16.8 / 233.4 | -18.50 | 31 / 34 |
| wordsearch | reveal | 29.2 / 16.7 / 50.1 | 26.1 / 16.7 / 33.4 | -3.09 | 275 / 307 |
| wordsmith | live | 19.3 / 16.7 / 33.3 | 19.3 / 16.7 / 16.8 | +0.08 | 218 / 218 |
| wordsmith | finish | 150.8 / 141.6 / 400.0 | 93.3 / 83.3 / 333.3 | -57.43 | 22 / 35 |
| wordsmith | reveal | 42.5 / 16.7 / 83.4 | 24.7 / 16.7 / 33.3 | -17.79 | 184 / 324 |
| wordthief | live | 21.1 / 16.7 / 50.0 | 29.3 / 16.7 / 66.7 | +8.15 | 199 / 143 |
| wordthief | finish | 57.4 / 33.3 / 133.4 | 58.2 / 33.3 / 133.4 | +0.81 | 61 / 59 |
| wordthief | reveal | 21.8 / 16.7 / 33.4 | 21.2 / 16.7 / 33.3 | -0.58 | 364 / 377 |

### Open measurements

- allrounder finish slower by +8.64 ms
- allrounder reveal slower by +0.50 ms
- balltrack finish slower by +21.99 ms
- bastion finish slower by +27.64 ms
- blockfall finish slower by +7.20 ms
- blockfall reveal slower by +11.66 ms
- blowfirst finish slower by +3.85 ms
- bomb finish slower by +5.03 ms
- burst reveal slower by +1.39 ms
- chain finish slower by +0.28 ms
- chain reveal slower by +0.24 ms
- clayshoot finish slower by +1.24 ms
- clayshoot reveal slower by +3.59 ms
- commonground finish slower by +16.47 ms
- cups finish slower by +10.70 ms
- curling reveal slower by +4.12 ms
- fences finish slower by +14.65 ms
- fillomino finish slower by +40.69 ms
- fillomino reveal slower by +4.53 ms
- flip finish slower by +8.07 ms
- freecell finish slower by +8.67 ms
- gravity finish slower by +38.43 ms
- hitme finish slower by +16.47 ms
- hitme reveal slower by +1.81 ms
- iceslide finish slower by +5.62 ms
- inkbridge finish slower by +9.30 ms
- kakuro finish slower by +17.00 ms
- landing finish slower by +9.22 ms
- laser finish slower by +0.48 ms
- letterwheel reveal slower by +1562.52 ms
- mahjong finish slower by +2.81 ms
- mahjong reveal slower by +2.05 ms
- maze finish slower by +1.16 ms
- minesweeper finish slower by +2.34 ms
- minigolf reveal slower by +7.70 ms
- nightshift finish slower by +8.46 ms
- nightshift reveal slower by +4.37 ms
- nonogram finish slower by +12.18 ms
- nonogram reveal slower by +10.72 ms
- numline finish slower by +6.99 ms
- onebolt finish slower by +6.55 ms
- orbit finish slower by +45.15 ms
- pairmatch finish slower by +35.32 ms
- pastlives finish slower by +2.91 ms
- pipes finish slower by +11.92 ms
- pool finish slower by +8.08 ms
- pool reveal slower by +1.37 ms
- queens finish slower by +7.74 ms
- racing reveal slower by +6.45 ms
- roundtrip finish slower by +0.22 ms
- safe finish slower by +2.40 ms
- shikaku finish slower by +1.76 ms
- spotdiff finish slower by +2.82 ms
- spotdiff reveal slower by +2.51 ms
- storm finish slower by +4.82 ms
- strikeout finish slower by +8.22 ms
- strikeout reveal slower by +6.03 ms
- sudoku finish slower by +0.99 ms
- swapword reveal slower by +92.89 ms
- swerve finish slower by +13.01 ms
- swing finish slower by +7.77 ms
- target reveal slower by +0.89 ms
- tendrop finish slower by +2.27 ms
- tendrop reveal slower by +0.42 ms
- tents finish slower by +10.51 ms
- tilegrid finish slower by +5.21 ms
- tilt finish slower by +3.62 ms
- tilt reveal slower by +1.61 ms
- tower finish slower by +6.97 ms
- trio finish slower by +2.20 ms
- truecolours finish slower by +5.13 ms
- tubes finish slower by +3.46 ms
- vertigo reveal slower by +0.94 ms
- wavefront reveal slower by +3.54 ms
- wordthief finish slower by +0.81 ms

## Nine recorded runs

The nine games that did not start their finish in the idle run used the repository's recorded losing inputs. The driver waited for the actual end before collecting the same finish and eight-second reveal windows. One pair per game. The longer wait applies to reaching the end, never to the measured duration or any game or test limit. [Recorded input intervals](catalogue-played.csv.gz).

| Game | Window | Before | After | Mean change | Frames before / after |
| --- | --- | --- | --- | --- | --- |
| beat | live | 40.2 / 33.3 / 66.8 | 49.0 / 33.4 / 83.4 | +8.83 | 102 / 86 |
| beat | finish | 56.5 / 50.0 / 116.7 | 43.9 / 49.9 / 66.7 | -12.61 | 54 / 68 |
| beat | reveal | 73.9 / 41.7 / 233.3 | 312.7 / 133.3 / 1533.3 | +238.74 | 108 / 25 |
| breaker | live | 47.0 / 33.4 / 66.7 | 55.5 / 50.0 / 100.0 | +8.48 | 89 / 76 |
| breaker | finish | 49.4 / 49.9 / 116.6 | 41.3 / 33.4 / 66.8 | -8.10 | 54 / 65 |
| breaker | reveal | 30.2 / 16.7 / 66.8 | 25.4 / 16.7 / 33.4 | -4.79 | 265 / 315 |
| bubble | live | 24.7 / 16.7 / 50.1 | 30.2 / 16.7 / 66.7 | +5.51 | 170 / 139 |
| bubble | finish | 23.5 / 16.7 / 50.0 | 25.6 / 16.7 / 50.0 | +2.07 | 173 / 159 |
| bubble | reveal | 34.8 / 16.7 / 66.6 | 23.7 / 16.7 / 33.4 | -11.13 | 230 / 341 |
| cross | live | 57.5 / 49.9 / 116.7 | 44.0 / 33.4 / 66.8 | -13.50 | 73 / 95 |
| cross | finish | 43.5 / 33.4 / 66.7 | 45.9 / 49.9 / 66.8 | +2.38 | 72 / 65 |
| cross | reveal | 27.4 / 16.7 / 50.0 | 34.9 / 16.7 / 83.3 | +7.54 | 292 / 229 |
| matchup | live | 23.9 / 16.7 / 33.4 | 22.7 / 16.7 / 33.4 | -1.20 | 176 / 200 |
| matchup | finish | 48.0 / 50.0 / 83.3 | 47.3 / 50.0 / 83.3 | -0.76 | 84 / 85 |
| matchup | reveal | 28.1 / 16.7 / 49.9 | 30.8 / 16.7 / 50.0 | +2.72 | 285 / 262 |
| pinball | live | 41.3 / 33.3 / 83.3 | 31.7 / 33.3 / 50.1 | -9.56 | 101 / 132 |
| pinball | finish | 41.7 / 33.4 / 66.7 | 76.2 / 66.6 / 166.7 | +34.59 | 74 / 40 |
| pinball | reveal | 30.3 / 16.7 / 66.7 | 25.8 / 16.7 / 50.1 | -4.50 | 264 / 310 |
| rally | live | 42.4 / 33.4 / 66.7 | 40.8 / 33.4 / 66.7 | -1.57 | 99 / 102 |
| rally | finish | 54.5 / 50.0 / 116.6 | 40.7 / 33.4 / 83.3 | -13.88 | 55 / 75 |
| rally | reveal | 33.7 / 16.7 / 83.3 | 26.0 / 16.7 / 33.4 | -7.71 | 235 / 308 |
| skyline | live | 70.9 / 66.6 / 100.1 | 75.0 / 66.6 / 150.0 | +4.10 | 59 / 56 |
| skyline | finish | 57.3 / 50.0 / 100.0 | 68.8 / 66.6 / 116.8 | +11.48 | 57 / 47 |
| skyline | reveal | 34.3 / 16.7 / 66.7 | 32.4 / 16.7 / 50.1 | -1.96 | 233 / 243 |
| snake | live | 43.5 / 33.4 / 83.4 | 60.6 / 50.0 / 116.7 | +17.16 | 97 / 69 |
| snake | finish | 57.3 / 66.6 / 83.4 | 74.3 / 66.6 / 183.4 | +17.03 | 48 / 37 |
| snake | reveal | 25.6 / 16.7 / 50.0 | 28.7 / 16.7 / 50.1 | +3.03 | 312 / 279 |

### Open measurements

- beat reveal slower by +238.74 ms
- bubble finish slower by +2.07 ms
- cross finish slower by +2.38 ms
- cross reveal slower by +7.54 ms
- matchup reveal slower by +2.72 ms
- pinball finish slower by +34.59 ms
- skyline finish slower by +11.48 ms
- snake finish slower by +17.03 ms
- snake reveal slower by +3.03 ms

All 110 catalogue keys now have a pair. Across these first comparisons 57 finish means and 27 reveal means were higher. The first pass and the recorded-input runs use different types of attempts. The timings of an idle board cannot establish how a busy board behaves.

## Rechecks after changes

All attempts below are separate measurements on the same provisional premium and shared-frame revisions. No prior interval was removed. Each run uses a single pair. Positive changes remain open, even when smaller than normal variation between runs.

### Locked boards, card finishes and word counts

24 idle pairs. The temporary premium overlay still used Safe’s previous board. That is corrected in the last pair below. [Individual intervals](idle7.csv.gz).

| Game | Window | Before | After | Mean change | Frames before / after |
| --- | --- | --- | --- | --- | --- |
| chain | live | 24.9 / 16.7 / 49.9 | 25.6 / 16.7 / 50.0 | +0.70 | 169 / 165 |
| chain | finish | 21.8 / 16.7 / 33.4 | 21.3 / 16.7 / 33.4 | -0.48 | 168 / 171 |
| chain | reveal | 28.9 / 16.7 / 50.0 | 23.0 / 16.7 / 33.4 | -5.98 | 277 / 347 |
| freecell | live | 30.0 / 16.7 / 66.6 | 34.0 / 33.2 / 83.3 | +4.01 | 140 / 123 |
| freecell | finish | 38.3 / 33.3 / 83.4 | 38.5 / 33.3 / 116.7 | +0.21 | 80 / 80 |
| freecell | reveal | 38.1 / 16.7 / 83.3 | 28.2 / 16.7 / 50.0 | -9.93 | 210 / 284 |
| gravity | live | 23.9 / 16.7 / 50.1 | 25.9 / 16.7 / 66.7 | +2.06 | 176 / 162 |
| gravity | finish | 116.7 / 116.5 / 166.8 | 97.6 / 83.3 / 300.0 | -19.05 | 29 / 35 |
| gravity | reveal | 34.6 / 16.7 / 66.7 | 32.3 / 16.7 / 66.7 | -2.36 | 233 / 248 |
| iceslide | live | 21.3 / 16.7 / 33.3 | 22.9 / 16.7 / 16.8 | +1.58 | 207 / 160 |
| iceslide | finish | 21.3 / 16.7 / 33.3 | 20.6 / 16.7 / 16.8 | -0.70 | 159 / 166 |
| iceslide | reveal | 31.9 / 16.7 / 66.7 | 29.5 / 16.7 / 50.1 | -2.33 | 251 / 268 |
| laser | live | 27.6 / 16.7 / 33.4 | 34.1 / 16.7 / 83.3 | +6.55 | 151 / 123 |
| laser | finish | 33.2 / 16.7 / 83.3 | 23.5 / 16.7 / 33.4 | -9.63 | 94 / 136 |
| laser | reveal | 57.9 / 16.7 / 166.7 | 29.8 / 16.7 / 66.7 | -28.15 | 130 / 264 |
| letterwheel | live | 30.2 / 16.7 / 66.8 | 26.8 / 16.7 / 50.0 | -3.46 | 139 / 157 |
| letterwheel | finish | 306.0 / 350.0 / 799.9 | 43.1 / 16.7 / 166.6 | -262.97 | 11 / 77 |
| letterwheel | reveal | 197.4 / 50.0 / 749.9 | 65.0 / 16.7 / 133.3 | -132.39 | 39 / 123 |
| mahjong | live | 20.8 / 16.7 / 33.4 | 19.2 / 16.7 / 33.3 | -1.65 | 200 / 219 |
| mahjong | finish | 49.2 / 33.3 / 116.7 | 33.3 / 33.3 / 66.7 | -15.86 | 62 / 92 |
| mahjong | reveal | 41.2 / 16.7 / 116.7 | 23.2 / 16.7 / 33.4 | -18.05 | 194 / 345 |
| maze | live | 19.1 / 16.7 / 33.3 | 19.4 / 16.7 / 16.8 | +0.35 | 220 / 216 |
| maze | finish | 20.5 / 16.7 / 33.4 | 29.8 / 16.7 / 100.0 | +9.30 | 171 / 117 |
| maze | reveal | 252.1 / 300.0 / 566.7 | 30.9 / 16.7 / 83.3 | -221.25 | 31 / 259 |
| minesweeper | live | 21.4 / 16.7 / 33.4 | 18.8 / 16.7 / 16.8 | -2.62 | 196 / 210 |
| minesweeper | finish | 41.7 / 33.3 / 150.0 | 27.5 / 16.7 / 50.0 | -14.12 | 78 / 118 |
| minesweeper | reveal | 34.0 / 16.7 / 100.1 | 23.8 / 16.7 / 49.9 | -10.21 | 235 / 335 |
| minigolf | live | 120.9 / 116.6 / 266.7 | 120.9 / 100.0 / 216.7 | -0.00 | 35 / 35 |
| minigolf | finish | 97.8 / 83.4 / 166.6 | 120.1 / 100.0 / 233.3 | +22.29 | 31 / 24 |
| minigolf | reveal | 62.0 / 16.7 / 150.0 | 35.9 / 16.7 / 33.4 | -26.07 | 129 / 223 |
| nonogram | live | 18.1 / 16.7 / 16.8 | 17.7 / 16.7 / 16.8 | -0.38 | 232 / 237 |
| nonogram | finish | 22.9 / 16.7 / 50.0 | 21.1 / 16.7 / 49.9 | -1.78 | 166 / 180 |
| nonogram | reveal | 44.0 / 16.7 / 100.1 | 25.6 / 16.7 / 33.4 | -18.31 | 182 / 312 |
| pairmatch | live | 29.3 / 16.7 / 83.3 | 26.6 / 16.7 / 50.1 | -2.69 | 137 / 154 |
| pairmatch | finish | 73.8 / 66.6 / 116.6 | 65.9 / 50.0 / 83.4 | -7.87 | 21 / 23 |
| pairmatch | reveal | 27.1 / 16.7 / 50.1 | 33.6 / 16.7 / 66.7 | +6.54 | 293 / 238 |
| pipes | live | 18.8 / 16.7 / 33.4 | 28.4 / 16.7 / 83.3 | +9.55 | 224 / 148 |
| pipes | finish | 27.6 / 16.7 / 66.6 | 27.6 / 16.7 / 50.0 | -0.00 | 116 / 116 |
| pipes | reveal | 36.1 / 16.7 / 83.3 | 38.5 / 16.7 / 50.0 | +2.41 | 220 / 208 |
| racing | live | 210.0 / 208.4 / 316.6 | 200.8 / 200.0 / 266.7 | -9.20 | 20 / 21 |
| racing | finish | 222.6 / 199.9 / 366.7 | 232.0 / 200.0 / 533.3 | +9.42 | 14 / 13 |
| racing | reveal | 26.6 / 16.7 / 66.7 | 22.6 / 16.7 / 33.4 | -3.99 | 299 / 354 |
| safe | live | 22.0 / 16.7 / 50.1 | 29.3 / 16.7 / 66.8 | +7.29 | 192 / 147 |
| safe | finish | 30.4 / 16.7 / 66.7 | 55.6 / 50.0 / 116.7 | +25.12 | 115 / 63 |
| safe | reveal | 25.6 / 16.7 / 50.0 | 25.7 / 16.7 / 50.0 | +0.08 | 312 / 311 |
| shikaku | live | 26.9 / 16.7 / 50.0 | 21.8 / 16.7 / 33.4 | -5.12 | 168 / 193 |
| shikaku | finish | 27.8 / 16.7 / 50.1 | 18.5 / 16.7 / 16.8 | -9.37 | 112 / 168 |
| shikaku | reveal | 34.3 / 16.7 / 83.3 | 24.7 / 16.7 / 33.5 | -9.64 | 233 / 324 |
| spotdiff | live | 20.9 / 16.7 / 16.8 | 18.3 / 16.7 / 16.8 | -2.63 | 201 / 230 |
| spotdiff | finish | 42.3 / 33.3 / 66.7 | 43.3 / 33.4 / 83.3 | +1.03 | 84 / 82 |
| spotdiff | reveal | 26.6 / 16.7 / 50.0 | 25.9 / 16.7 / 50.0 | -0.69 | 301 / 309 |
| strikeout | live | 22.1 / 16.7 / 33.5 | 22.1 / 16.7 / 33.4 | -0.00 | 190 / 184 |
| strikeout | finish | 54.1 / 33.4 / 100.0 | 25.1 / 16.7 / 33.4 | -29.02 | 57 / 123 |
| strikeout | reveal | 26.1 / 16.7 / 50.0 | 21.7 / 16.7 / 33.4 | -4.38 | 307 / 369 |
| sudoku | live | 17.6 / 16.7 / 16.8 | 19.1 / 16.7 / 16.8 | +1.44 | 238 / 220 |
| sudoku | finish | 19.2 / 16.7 / 16.8 | 18.1 / 16.7 / 16.8 | -1.09 | 167 / 178 |
| sudoku | reveal | 47.6 / 16.7 / 100.0 | 76.9 / 16.7 / 183.4 | +29.29 | 162 / 104 |
| swapword | live | 21.4 / 16.7 / 33.3 | 18.4 / 16.7 / 16.8 | -3.01 | 196 / 228 |
| swapword | finish | 27.7 / 16.7 / 83.3 | 31.0 / 16.7 / 133.4 | +3.32 | 112 / 100 |
| swapword | reveal | 470.6 / 83.4 / 2966.6 | 35.2 / 16.7 / 66.7 | -435.40 | 17 / 227 |
| tents | live | 22.0 / 16.7 / 50.0 | 23.3 / 16.7 / 50.1 | +1.29 | 191 / 179 |
| tents | finish | 39.1 / 16.7 / 83.3 | 22.1 / 16.7 / 33.4 | -17.02 | 89 / 159 |
| tents | reveal | 35.8 / 16.7 / 100.0 | 27.1 / 16.7 / 50.0 | -8.69 | 222 / 295 |
| tilegrid | live | 24.7 / 16.7 / 66.6 | 17.4 / 16.7 / 16.8 | -7.35 | 170 / 242 |
| tilegrid | finish | 22.6 / 16.7 / 33.4 | 25.4 / 16.7 / 33.4 | +2.79 | 132 / 126 |
| tilegrid | reveal | 32.4 / 16.7 / 66.7 | 27.7 / 16.7 / 50.0 | -4.71 | 247 / 289 |
| tower | live | 21.6 / 16.7 / 16.8 | 24.7 / 16.7 / 33.4 | +3.07 | 194 / 178 |
| tower | finish | 22.4 / 16.7 / 33.4 | 20.7 / 16.7 / 33.3 | -1.67 | 161 / 174 |
| tower | reveal | 28.7 / 16.7 / 50.0 | 34.0 / 16.7 / 50.0 | +5.35 | 277 / 233 |
| tubes | live | 20.6 / 16.7 / 33.3 | 22.8 / 16.7 / 33.4 | +2.24 | 204 / 184 |
| tubes | finish | 29.9 / 16.7 / 66.7 | 23.1 / 16.7 / 33.3 | -6.78 | 117 / 152 |
| tubes | reveal | 38.6 / 16.7 / 83.4 | 24.0 / 16.7 / 50.0 | -14.61 | 204 / 334 |

### Open measurements

- freecell finish slower by +0.21 ms
- maze finish slower by +9.30 ms
- minigolf finish slower by +22.29 ms
- pairmatch reveal slower by +6.54 ms
- pipes reveal slower by +2.41 ms
- racing finish slower by +9.42 ms
- safe finish slower by +25.12 ms
- safe reveal slower by +0.08 ms
- spotdiff finish slower by +1.03 ms
- sudoku reveal slower by +29.29 ms
- swapword finish slower by +3.32 ms
- tilegrid finish slower by +2.79 ms
- tower reveal slower by +5.35 ms

### Tempo and Pinball

Two recorded-input pairs. Tempo draws the same timestamp positions grouped by judgement. Pinball keeps its final lamp row beneath the moving lights. [Individual intervals](played8.csv.gz).

| Game | Window | Before | After | Mean change | Frames before / after |
| --- | --- | --- | --- | --- | --- |
| beat | live | 65.4 / 50.0 / 116.7 | 58.6 / 50.0 / 133.3 | -6.82 | 65 / 72 |
| beat | finish | 50.8 / 50.0 / 100.0 | 48.5 / 33.4 / 83.3 | -2.30 | 60 / 68 |
| beat | reveal | 81.9 / 66.6 / 233.3 | 27.5 / 16.7 / 50.0 | -54.45 | 96 / 291 |
| pinball | live | 40.2 / 33.3 / 66.7 | 40.0 / 33.3 / 66.7 | -0.22 | 104 / 105 |
| pinball | finish | 55.2 / 50.0 / 100.0 | 42.4 / 33.4 / 66.7 | -12.79 | 55 / 72 |
| pinball | reveal | 47.0 / 16.7 / 133.3 | 39.2 / 16.7 / 116.6 | -7.75 | 170 / 204 |

### Kakuro timeout and other locked boards

13 idle pairs. The timeout dimming in Kakuro now updates existing gaps without re-rendering the grid. [Individual intervals](idle8.csv.gz).

| Game | Window | Before | After | Mean change | Frames before / after |
| --- | --- | --- | --- | --- | --- |
| allrounder | live | 172.2 / 150.0 / 299.9 | 151.8 / 150.0 / 200.0 | -20.43 | 24 / 28 |
| allrounder | finish | 129.5 / 116.7 / 183.3 | 119.4 / 116.7 / 166.6 | -10.10 | 22 / 24 |
| allrounder | reveal | 21.1 / 16.7 / 33.4 | 19.1 / 16.7 / 16.8 | -1.96 | 380 / 419 |
| balltrack | live | 37.3 / 16.7 / 83.4 | 44.2 / 16.7 / 150.0 | +6.86 | 108 / 95 |
| balltrack | finish | 55.9 / 16.7 / 133.2 | 19.3 / 16.7 / 16.8 | -36.62 | 62 / 197 |
| balltrack | reveal | 48.1 / 16.7 / 100.0 | 23.4 / 16.7 / 33.3 | -24.67 | 165 / 341 |
| blowfirst | live | 24.3 / 16.7 / 66.7 | 30.7 / 16.7 / 116.7 | +6.38 | 173 / 137 |
| blowfirst | finish | 20.8 / 16.7 / 33.3 | 19.6 / 16.7 / 16.8 | -1.14 | 155 / 164 |
| blowfirst | reveal | 25.4 / 16.7 / 50.0 | 28.2 / 16.7 / 66.6 | +2.83 | 315 / 284 |
| commonground | live | 26.6 / 16.7 / 50.0 | 20.5 / 16.7 / 33.3 | -6.09 | 158 / 205 |
| commonground | finish | 72.0 / 50.0 / 183.3 | 55.5 / 49.9 / 116.7 | -16.52 | 47 / 61 |
| commonground | reveal | 40.4 / 16.7 / 83.3 | 24.2 / 16.7 / 49.9 | -16.23 | 198 / 331 |
| cups | live | 33.2 / 33.3 / 66.7 | 31.9 / 33.3 / 50.1 | -1.27 | 127 / 131 |
| cups | finish | 33.7 / 33.3 / 66.7 | 30.2 / 33.3 / 66.6 | -3.48 | 103 / 116 |
| cups | reveal | 33.5 / 16.7 / 100.0 | 22.7 / 16.7 / 33.3 | -10.75 | 239 / 352 |
| fences | live | 27.1 / 16.7 / 83.3 | 45.3 / 16.7 / 133.3 | +18.19 | 155 / 92 |
| fences | finish | 28.0 / 16.7 / 49.9 | 19.4 / 16.7 / 16.8 | -8.58 | 115 / 165 |
| fences | reveal | 54.8 / 16.7 / 133.4 | 26.0 / 16.7 / 49.9 | -28.82 | 146 / 308 |
| fillomino | live | 23.5 / 16.7 / 33.4 | 23.2 / 16.7 / 33.4 | -0.26 | 179 / 181 |
| fillomino | finish | 58.3 / 33.4 / 283.3 | 28.8 / 16.7 / 33.4 | -29.49 | 52 / 104 |
| fillomino | reveal | 35.4 / 16.7 / 83.4 | 28.5 / 16.7 / 50.0 | -6.93 | 226 / 281 |
| kakuro | live | 20.5 / 16.7 / 33.4 | 23.6 / 16.7 / 50.0 | +3.15 | 205 / 177 |
| kakuro | finish | 56.8 / 50.0 / 150.1 | 48.2 / 33.4 / 100.0 | -8.67 | 56 / 73 |
| kakuro | reveal | 37.2 / 16.7 / 83.3 | 30.3 / 16.7 / 66.7 | -6.87 | 215 / 256 |
| numline | live | 20.4 / 16.7 / 33.4 | 20.1 / 16.7 / 16.8 | -0.29 | 206 / 209 |
| numline | finish | 38.7 / 33.3 / 66.7 | 28.9 / 33.3 / 50.0 | -9.78 | 90 / 121 |
| numline | reveal | 45.4 / 16.7 / 83.4 | 25.4 / 16.7 / 50.0 | -20.03 | 164 / 315 |
| queens | live | 21.4 / 16.7 / 33.4 | 21.0 / 16.7 / 33.4 | -0.43 | 196 / 200 |
| queens | finish | 27.7 / 16.7 / 66.7 | 17.9 / 16.7 / 16.8 | -9.84 | 122 / 190 |
| queens | reveal | 33.7 / 16.7 / 83.4 | 27.9 / 16.7 / 50.0 | -5.81 | 238 / 287 |
| roundtrip | live | 20.2 / 16.7 / 33.3 | 24.0 / 16.7 / 33.3 | +3.81 | 208 / 175 |
| roundtrip | finish | 24.4 / 16.7 / 50.0 | 33.0 / 16.7 / 66.7 | +8.63 | 140 / 112 |
| roundtrip | reveal | 24.4 / 16.7 / 33.4 | 45.9 / 16.7 / 150.0 | +21.49 | 328 / 174 |
| trio | live | 38.7 / 16.7 / 116.6 | 19.5 / 16.7 / 33.3 | -19.15 | 109 / 215 |
| trio | finish | 24.6 / 16.7 / 50.0 | 18.3 / 16.7 / 16.8 | -6.29 | 135 / 197 |
| trio | reveal | 25.3 / 16.7 / 50.0 | 30.3 / 16.7 / 66.7 | +5.01 | 316 / 255 |
| truecolours | live | 34.6 / 33.3 / 100.0 | 35.9 / 33.3 / 99.9 | +1.31 | 122 / 118 |
| truecolours | finish | 25.4 / 16.7 / 33.4 | 31.6 / 33.2 / 50.0 | +6.19 | 130 / 104 |
| truecolours | reveal | 88.9 / 83.4 / 250.0 | 37.7 / 16.7 / 66.7 | -51.21 | 89 / 212 |

### Open measurements

- blowfirst reveal slower by +2.83 ms
- roundtrip finish slower by +8.63 ms
- roundtrip reveal slower by +21.49 ms
- trio reveal slower by +5.01 ms
- truecolours finish slower by +6.19 ms

### Safe and Swapword

Two idle pairs, candidate first, with both locked-board changes present in the overlay. [Individual intervals](idle9.csv.gz).

| Game | Window | Before | After | Mean change | Frames before / after |
| --- | --- | --- | --- | --- | --- |
| safe | live | 23.7 / 16.7 / 50.1 | 31.1 / 16.7 / 100.0 | +7.38 | 177 / 135 |
| safe | finish | 35.9 / 16.7 / 66.6 | 27.6 / 16.7 / 50.0 | -8.33 | 98 / 127 |
| safe | reveal | 24.1 / 16.7 / 49.9 | 34.4 / 16.7 / 66.7 | +10.35 | 329 / 232 |
| swapword | live | 22.3 / 16.7 / 33.3 | 19.0 / 16.7 / 16.8 | -3.34 | 188 / 221 |
| swapword | finish | 33.7 / 16.7 / 149.9 | 23.3 / 16.7 / 50.0 | -10.39 | 92 / 133 |
| swapword | reveal | 160.3 / 16.7 / 1016.6 | 49.7 / 16.7 / 100.0 | -110.64 | 50 / 161 |

### Open measurements

- safe reveal slower by +10.35 ms
