# Slipstream

The signed straight has four riders ahead, a bell and strong shadows. The example is on the banking, overtaking. The rider in front of the camera fades, the horizon tilts with the bank and the energy bar, score and slipstream depend on the race. The camera, distance and angle of lean remain tied to the live positions.

The navy bike has a sharper reflection than the knitted suits. The slipstream has a brighter leading thread and falls away smoothly at its far end. The wake reuses its buffers without creating two-element arrays at every sample. Rivals skip a material traversal when their opacity is unchanged. Reduced motion keeps its existing separate view.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 599.9 → 733.3, 748.1 → 810.0, 1516.6 → 1516.7
- [Normal 390 × 844](normal-390.webp) — 816.6 → 616.7, 935.1 → 732.0, 1833.2 → 2150.0

### Earlier sample

The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 166.7 → 166.7, 179.7 → 181.0, 333.2 → 366.6
- Normal 390 × 844 — 183.4 → 199.9, 200.0 → 196.6, 250.1 → 250.0

The repeat at 390 reached the results screen while collecting software-rendered frames. The 390 strip shows the earlier play sample. The repeat timing includes that transition.

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 133.4 → 166.6, mean 146.4 → 168.1, p95 233.3 → 233.5 (79 → 71 intervals)
- Normal 390 × 844 — Median 150.1 → 166.6, mean 165.2 → 180.7, p95 216.8 → 333.3 (79 → 71 intervals)

## Reverse order

Rivals build both poses only during a transition. A seated rider skips the unused sprint pose and a standing rider skips the unused seated pose. The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 133.4 → 150.0, mean 150.2 → 162.7, p95 233.3 → 266.6 (77 → 72 intervals)
- Normal 390 × 844 — Median 150.0 → 166.7, mean 158.4 → 176.7, p95 216.7 → 266.6 (75 → 76 intervals)

## Frame rate follow-up

Draw the wake in one pass. Reduced effects use 12 segments per ribbon instead of 24.

## Before the last rendering changes

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build (22b27077ca). Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 186.3 → 185.6 → 186.1
- Median — 166.8 → 183.2 → 166.7
- 95th percentile — 299.1 → 283.3 → 289.2
- Compared with the original, the combined build was slower in 7 of 12 pairs. Mean paired difference when the combined build ran first +3.0 ms, when it ran second -3.4 ms.
- Compared with the frame-rate branch, the combined build was slower in 6 of 12 pairs. Mean paired difference when the combined build ran first +6.0 ms, when it ran second -5.4 ms.

### 375 × 667

- Mean — 175.8 → 179.1 → 177.7
- Intervals — 434 → 440 → 443
- Original run means — 157.5, 190.1, 163.6, 186.1, 190.2, 169.8
- Frame-rate branch run means — 164.4, 195.9, 166.2, 187.6, 158.2, 204.8
- Combined run means — 157.5, 185.9, 169.9, 159.4, 202.6, 190.6

### 390 × 844

- Mean — 196.9 → 192.3 → 194.8
- Intervals — 426 → 432 → 429
- Original run means — 183.3, 191.5, 187.6, 194.0, 192.6, 231.9
- Frame-rate branch run means — 179.6, 193.0, 181.0, 194.7, 212.3, 194.3
- Combined run means — 193.7, 179.4, 191.1, 218.9, 186.9, 200.2

## Rendering cost

Halve low-end wind segments around the bike.

## Before the final rendering changes

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 198.0 → 190.2 → 200.8
- Median — 183.3 → 183.3 → 183.3
- 95th percentile — 333.2 → 283.4 → 350.0
- Compared with the original, the combined build was slower in 7 of 12 pairs. Mean paired difference when the combined build ran first +11.2 ms, when it ran second -5.5 ms.
- Compared with the frame-rate branch, the combined build was slower in 8 of 12 pairs. Mean paired difference when the combined build ran first +15.9 ms, when it ran second +6.5 ms.

### 375 × 667

- Mean — 186.0 → 176.7 → 187.2
- Intervals — 441 → 432 → 434
- Original run means — 180.3, 197.4, 192.1, 170.8, 164.8, 211.7
- Frame-rate branch run means — 158.7, 167.1, 168.5, 166.7, 194.5, 203.5
- Combined run means — 184.2, 169.5, 179.1, 190.3, 172.9, 227.9

### 390 × 844

- Mean — 210.4 → 203.7 → 214.8
- Intervals — 429 → 435 → 420
- Original run means — 179.7, 206.9, 239.0, 207.4, 227.7, 203.2
- Frame-rate branch run means — 195.8, 216.4, 192.2, 208.4, 208.1, 201.4
- Combined run means — 191.8, 201.8, 212.6, 222.7, 186.7, 275.9

## Final rendering changes

Draw each track chevron in one pass. Use fewer faces on the distant roof ribs on software WebGL. Let the current race switch to the existing 2D view when the slow-frame detector trips.

PASS three-slipstream-check, slipstream-looks-check, arcade-play-check.

## Before reducing software texture filtering

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 187.2 → 192.3 → 199.2
- Median — 183.3 → 183.3 → 183.3
- 95th percentile — 283.3 → 300.0 → 316.8
- Compared with the original, the combined build was slower in 9 of 12 pairs. Mean paired difference when the combined build ran first +7.9 ms, when it ran second +16.2 ms.
- Compared with the frame-rate branch, the combined build was slower in 7 of 12 pairs. Mean paired difference when the combined build ran first -2.2 ms, when it ran second +15.9 ms.

### 375 × 667

- Mean — 183.6 → 189.1 → 189.7
- Intervals — 437 → 436 → 437
- Original run means — 178.5, 179.4, 167.8, 212.8, 184.0, 180.5
- Frame-rate branch run means — 177.0, 182.2, 191.1, 207.3, 177.6, 200.2
- Combined run means — 172.3, 194.0, 171.8, 180.8, 200.9, 220.3

### 390 × 844

- Mean — 190.7 → 195.5 → 208.7
- Intervals — 440 → 440 → 436
- Original run means — 189.9, 204.3, 181.3, 190.7, 180.2, 198.2
- Frame-rate branch run means — 206.9, 190.3, 191.2, 175.5, 190.5, 219.6
- Combined run means — 186.6, 231.5, 200.9, 195.1, 229.0, 208.8

## Software rendering

On software WebGL the track, boards and arrows keep their mipmaps without extra angular filtering. The other riders use diffuse lighting and retain their jersey maps and vertex colours. Hardware GPU materials and texture settings are unchanged.

## Six orders

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 203.3 → 192.1 → 179.9
- Median — 183.4 → 183.3 → 166.7
- 95th percentile — 333.3 → 300.0 → 299.9
- Compared with the original, the combined build was slower in 3 of 12 pairs. Mean paired difference when the combined build ran first -29.4 ms, when it ran second -18.2 ms.
- Compared with the frame-rate branch, the combined build was slower in 2 of 12 pairs. Mean paired difference when the combined build ran first -5.9 ms, when it ran second -19.0 ms.

### 375 × 667

- Mean — 190.2 → 172.5 → 165.8
- Intervals — 441 → 449 → 443
- Original run means — 185.1, 182.2, 222.8, 166.9, 220.1, 168.7
- Frame-rate branch run means — 173.5, 173.6, 171.4, 149.1, 176.7, 192.5
- Combined run means — 148.7, 177.4, 157.3, 179.6, 161.4, 171.3

### 390 × 844

- Mean — 217.2 → 212.8 → 194.2
- Intervals — 418 → 428 → 435
- Original run means — 226.0, 205.3, 198.1, 210.2, 255.1, 208.3
- Frame-rate branch run means — 216.0, 215.3, 208.3, 217.4, 225.5, 193.5
- Combined run means — 209.4, 202.2, 183.1, 216.4, 185.2, 171.2
