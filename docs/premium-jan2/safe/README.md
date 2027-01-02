# Safe Cracker

Signed, before and after from left to right. Both builds show three turns on the first two drums with the clues still sealed. The example has opened more clues. Its key count, numbers, lock positions and sums differ. The header uses the current plain count. The three or six drums stretch more on the tall screen in all three pictures.

The brass now has a narrow reflection just above the engraved number. Each dial brakes into a detent in the original roll interval. Reduced motion skips both the roll and key rotation.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 30.8 → 33.9, 99.9 → 100.0
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 29.9 → 24.3, 99.9 → 50.1
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 30.7 → 47.1, 99.9 → 116.8
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 44.8 → 37.2, 133.3 → 116.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 24.4 → 31.6, p95 66.6 → 100.0 (101 → 97 intervals)
- Expert 390 × 844 — Median 16.7 → 16.8, mean 41.1 → 43.3, p95 116.7 → 150.0 (75 → 80 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 33.0 → 35.7, p95 100.0 → 100.0 (97 → 90 intervals)
- Expert 390 × 844 — Median 33.3 → 50.0, mean 51.1 → 77.5, p95 133.4 → 200.0 (75 → 63 intervals)

## Frame rate follow-up

Removed the digit shadow. Confined repaints to the drum and disabled numeral rolls under reduced effects.

## Before reusing the artwork

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build (22b27077ca). Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 45.6 → 57.4 → 49.9
- Median — 16.7 → 16.7 → 16.7
- 95th percentile — 150.0 → 199.9 → 166.7
- Compared with the original, the combined build was slower in 8 of 12 pairs. Mean paired difference when the combined build ran first +6.9 ms, when it ran second +2.7 ms.
- Compared with the frame-rate branch, the combined build was slower in 5 of 12 pairs. Mean paired difference when the combined build ran first +4.2 ms, when it ran second -21.6 ms.

### 375 × 667

- Mean — 34.7 → 45.0 → 39.2
- Intervals — 544 → 525 → 522
- Original run means — 33.3, 33.9, 26.0, 31.4, 39.1, 46.3
- Frame-rate branch run means — 55.6, 39.2, 40.0, 74.9, 27.5, 45.1
- Combined run means — 44.6, 44.7, 30.6, 36.8, 36.6, 42.1

### 390 × 844

- Mean — 59.8 → 73.8 → 64.3
- Intervals — 418 → 398 → 390
- Original run means — 64.9, 55.6, 66.9, 63.6, 49.4, 61.4
- Frame-rate branch run means — 62.9, 72.0, 48.0, 121.3, 79.8, 66.9
- Combined run means — 70.8, 47.7, 70.2, 61.8, 57.4, 85.7

The dial and broken-clue marks remain live, while identical printed clue text reuses its rendering.

## Six orders

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the rendering reuse above. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 41.7 → 38.5 → 34.6
- Median — 16.7 → 16.7 → 16.7
- 95th percentile — 144.1 → 116.7 → 100.0
- Compared with the original, the combined build was slower in 3 of 12 pairs. Mean paired difference when the combined build ran first -8.6 ms, when it ran second -6.0 ms.
- Compared with the frame-rate branch, the combined build was slower in 3 of 12 pairs. Mean paired difference when the combined build ran first -6.8 ms, when it ran second -0.9 ms.

### 375 × 667

- Mean — 37.7 → 30.0 → 28.8
- Intervals — 554 → 578 → 600
- Original run means — 46.6, 61.7, 29.0, 26.4, 38.9, 31.3
- Frame-rate branch run means — 28.3, 39.8, 24.3, 33.7, 30.3, 26.4
- Combined run means — 26.7, 38.7, 29.8, 23.9, 24.2, 32.3

### 390 × 844

- Mean — 46.7 → 48.5 → 41.7
- Intervals — 452 → 485 → 485
- Original run means — 47.3, 47.4, 44.3, 39.2, 53.1, 50.2
- Frame-rate branch run means — 54.5, 46.3, 43.0, 60.3, 42.3, 44.6
- Combined run means — 45.0, 46.1, 38.0, 41.8, 46.1, 35.1
