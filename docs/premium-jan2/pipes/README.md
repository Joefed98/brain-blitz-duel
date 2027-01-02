# Pipeline

The left frame shows the signed wall in play. Centre and right are the original and revised builds on one live deal.

Both live walls have a different pipe network, source position and Par. The illustration has seven turns on Easy and twenty-seven on Expert. The route and blue water follow the played tiles. The surrounding room, steel rims, pale band of reflected light and grille widths match at both sizes. There are more pipe silhouettes around the short board than in the reference.

The red valve casts a compact shadow on the plate. Its cyan glass is darkest under the upper rim, with a short slanted highlight and a bright lower edge. The shadow used to require a canvas blur and three transform reads on every draw. Turns now settle into the coupling after a small overrun. Reduced motion holds the wheel steady and retains the pressure light. The original water, spill and seal sequences are untouched.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 39.2 → 31.7, 116.6 → 83.3
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 35.0 → 36.6, 100.0 → 99.9
- [Expert 375 × 667](expert-375.webp) — 33.3 → 33.3, 46.8 → 52.0, 133.3 → 133.4
- [Expert 390 × 844](expert-390.webp) — 16.8 → 33.3, 45.8 → 53.6, 133.4 → 133.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 33.3, mean 31.1 → 44.0, p95 83.3 → 116.7 (347 → 266 intervals)
- Expert 390 × 844 — Median 33.4 → 50.0, mean 53.6 → 64.4, p95 133.4 → 183.3 (556 → 539 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 50.0 → 33.3, mean 60.5 → 52.2, p95 150.0 → 166.7 (217 → 256 intervals)
- Expert 390 × 844 — Median 66.6 → 66.6, mean 82.1 → 72.8, p95 233.3 → 216.6 (493 → 536 intervals)

## Before the last rendering changes

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build (22b27077ca). Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 54.4 → 54.3 → 53.2
- Median — 33.4 → 33.3 → 33.3
- 95th percentile — 150.0 → 150.0 → 150.0
- Compared with the original, the combined build was slower in 4 of 12 pairs. Mean paired difference when the combined build ran first +0.8 ms, when it ran second -3.7 ms.
- Compared with the frame-rate branch, the combined build was slower in 5 of 12 pairs. Mean paired difference when the combined build ran first +1.4 ms, when it ran second -2.7 ms.

### 375 × 667

- Mean — 50.2 → 47.8 → 46.7
- Intervals — 1554 → 1610 → 1582
- Original run means — 65.2, 45.0, 42.3, 51.5, 50.3, 50.3
- Frame-rate branch run means — 57.5, 47.0, 49.2, 49.7, 40.5, 43.5
- Combined run means — 68.7, 41.0, 51.7, 47.0, 42.8, 36.4

### 390 × 844

- Mean — 56.3 → 57.4 → 56.1
- Intervals — 3424 → 3473 → 3506
- Original run means — 56.4, 65.3, 52.0, 58.6, 55.3, 51.0
- Frame-rate branch run means — 53.3, 68.1, 60.9, 49.8, 62.3, 52.2
- Combined run means — 77.0, 53.0, 58.3, 50.1, 54.1, 45.7

## Rendering cost

Reuse the backplate and both resting valve positions.

## Six orders

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 55.0 → 56.4 → 50.5
- Median — 33.4 → 33.4 → 33.3
- 95th percentile — 150.0 → 166.6 → 149.9
- Compared with the original, the combined build was slower in 3 of 12 pairs. Mean paired difference when the combined build ran first -4.9 ms, when it ran second -5.4 ms.
- Compared with the frame-rate branch, the combined build was slower in 3 of 12 pairs. Mean paired difference when the combined build ran first -5.6 ms, when it ran second -7.2 ms.

### 375 × 667

- Mean — 49.2 → 51.9 → 43.6
- Intervals — 1587 → 1519 → 1624
- Original run means — 56.1, 71.8, 47.4, 45.6, 42.7, 39.0
- Frame-rate branch run means — 62.0, 59.4, 47.4, 39.7, 55.3, 50.8
- Combined run means — 42.8, 46.5, 54.9, 45.6, 35.3, 39.0

### 390 × 844

- Mean — 57.7 → 58.3 → 53.7
- Intervals — 3374 → 3526 → 3535
- Original run means — 60.8, 67.0, 54.0, 52.9, 55.6, 57.2
- Frame-rate branch run means — 64.9, 60.4, 56.2, 61.2, 52.9, 54.4
- Combined run means — 53.3, 57.9, 51.5, 49.2, 47.9, 64.2
