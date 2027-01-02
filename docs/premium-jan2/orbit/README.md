# Orbit

Signed, before and after from left to right. The example is earlier in its flight at both screen sizes. Planet types, rocks, orbit diameters, arrangement and the sun’s angle depend on the course. The actual rocket is smaller against the nearest planet. Its nose and charge stay registered to the flight path.

The night side is a little darker to separate the rim of each world from the path. The charge remains readable through a smaller variation in engine length. The gold trail now fades quickly towards its tip. Two fixed buffers carry forty points, replacing fresh geometry and colour arrays on every frame. The separate reduced-motion view is unchanged.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 133.4 → 116.7, 147.9 → 127.8, 283.3 → 166.6
- [Normal 390 × 844](normal-390.webp) — 133.4 → 149.9, 153.3 → 153.3, 266.7 → 250.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 100.0 → 116.7, mean 106.2 → 120.2, p95 150.0 → 166.7 (83 → 75 intervals)
- Normal 390 × 844 — Median 116.7 → 116.7, mean 123.5 → 119.1, p95 166.6 → 166.7 (81 → 75 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 116.6 → 116.7, mean 128.3 → 129.2, p95 249.9 → 233.4 (79 → 72 intervals)
- Normal 390 × 844 — Median 116.7 → 133.4, mean 132.0 → 156.4, p95 250.0 → 349.9 (77 → 75 intervals)

## Frame rate follow-up

Reuse the trail buffers and compare squared distances. Reduced effects shorten the trail from 40 ticks to 16.

## Before the last rendering changes

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build (22b27077ca). Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 135.5 → 134.6 → 131.2
- Median — 116.8 → 116.7 → 116.7
- 95th percentile — 216.7 → 233.3 → 216.6
- Compared with the original, the combined build was slower in 4 of 12 pairs. Mean paired difference when the combined build ran first -8.9 ms, when it ran second +1.5 ms.
- Compared with the frame-rate branch, the combined build was slower in 6 of 12 pairs. Mean paired difference when the combined build ran first -7.6 ms, when it ran second +1.8 ms.

### 375 × 667

- Mean — 131.1 → 125.7 → 123.6
- Intervals — 461 → 462 → 475
- Original run means — 140.7, 121.6, 135.3, 123.7, 139.0, 125.9
- Frame-rate branch run means — 134.4, 150.5, 109.7, 122.4, 125.4, 113.2
- Combined run means — 117.3, 105.0, 120.6, 146.4, 146.7, 109.6

### 390 × 844

- Mean — 139.9 → 143.8 → 139.4
- Intervals — 462 → 446 → 437
- Original run means — 130.0, 124.0, 167.1, 145.5, 129.3, 146.8
- Frame-rate branch run means — 142.9, 120.7, 134.8, 159.2, 127.7, 177.5
- Combined run means — 117.1, 147.8, 159.9, 142.2, 138.4, 132.7

## Rendering cost

Simplify materials once on software rendering and skip hidden planet rotation.

## Before the final rendering changes

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 134.0 → 120.1 → 126.1
- Median — 116.7 → 116.6 → 116.7
- 95th percentile — 233.3 → 183.3 → 216.6
- Compared with the original, the combined build was slower in 3 of 12 pairs. Mean paired difference when the combined build ran first -5.7 ms, when it ran second -10.0 ms.
- Compared with the frame-rate branch, the combined build was slower in 10 of 12 pairs. Mean paired difference when the combined build ran first +6.7 ms, when it ran second +5.4 ms.

### 375 × 667

- Mean — 127.0 → 112.3 → 119.7
- Intervals — 464 → 480 → 457
- Original run means — 112.5, 150.0, 123.9, 128.5, 117.3, 130.0
- Frame-rate branch run means — 106.3, 105.7, 111.8, 121.6, 106.7, 122.8
- Combined run means — 121.8, 123.0, 112.0, 128.5, 112.7, 121.2

### 390 × 844

- Mean — 141.1 → 128.1 → 132.6
- Intervals — 458 → 463 → 456
- Original run means — 133.5, 161.1, 128.9, 125.9, 177.5, 120.8
- Frame-rate branch run means — 125.8, 120.9, 133.5, 127.7, 123.8, 136.8
- Combined run means — 127.4, 128.5, 140.2, 123.8, 138.6, 138.6

## Final rendering changes

Race to the Sun now reuses the ship basis, planet rotations, rock transforms and light colours. Empty instance batches skip uploads. The globe material and trail changes above apply to older courses only.

PASS three-orbit-check, orbit-craft-check, orbit-race-check, arcade-play-check. FAIL arcade-lowend-check.

## Before reducing software texture filtering

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 128.3 → 129.3 → 132.3
- Median — 116.7 → 116.7 → 116.7
- 95th percentile — 216.7 → 216.6 → 216.6
- Compared with the original, the combined build was slower in 6 of 12 pairs. Mean paired difference when the combined build ran first +6.5 ms, when it ran second +1.2 ms.
- Compared with the frame-rate branch, the combined build was slower in 7 of 12 pairs. Mean paired difference when the combined build ran first +8.4 ms, when it ran second -2.9 ms.

### 375 × 667

- Mean — 119.2 → 122.9 → 132.0
- Intervals — 467 → 469 → 451
- Original run means — 129.1, 140.3, 101.9, 108.5, 121.9, 113.6
- Frame-rate branch run means — 121.5, 151.7, 112.7, 109.2, 116.0, 130.3
- Combined run means — 120.3, 169.2, 129.2, 116.9, 121.5, 136.0

### 390 × 844

- Mean — 137.6 → 135.8 → 132.5
- Intervals — 461 → 459 → 449
- Original run means — 139.2, 123.7, 127.1, 131.6, 135.1, 171.3
- Frame-rate branch run means — 138.3, 126.4, 135.6, 131.6, 150.7, 132.9
- Combined run means — 145.1, 124.6, 124.6, 123.5, 122.1, 156.8

## Software rendering

Planet textures use mipmaps without the four extra angular samples on software WebGL. Hardware filtering stays at 4×.

## Six orders

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 131.5 → 138.7 → 136.9
- Median — 116.7 → 116.8 → 116.7
- 95th percentile — 216.7 → 233.3 → 249.9
- Compared with the original, the combined build was slower in 8 of 12 pairs. Mean paired difference when the combined build ran first +12.3 ms, when it ran second -1.5 ms.
- Compared with the frame-rate branch, the combined build was slower in 4 of 12 pairs. Mean paired difference when the combined build ran first +2.6 ms, when it ran second -6.5 ms.

### 375 × 667

- Mean — 125.1 → 127.9 → 134.6
- Intervals — 456 → 462 → 451
- Original run means — 157.9, 118.6, 117.6, 118.5, 120.5, 118.5
- Frame-rate branch run means — 132.1, 107.3, 134.8, 131.6, 141.3, 121.7
- Combined run means — 114.3, 134.9, 150.6, 135.8, 152.1, 120.7

### 390 × 844

- Mean — 138.0 → 149.5 → 139.1
- Intervals — 451 → 458 → 469
- Original run means — 137.8, 134.6, 151.0, 144.9, 124.1, 134.6
- Frame-rate branch run means — 153.8, 159.1, 152.2, 154.9, 138.7, 139.0
- Combined run means — 141.7, 148.9, 147.6, 139.4, 128.4, 129.0
