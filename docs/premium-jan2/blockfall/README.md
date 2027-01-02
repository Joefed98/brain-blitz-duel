# Blockzone

Signed, before and after from left to right. The signed frame catches a clear late in the run. The example is building its first stack and shows the landing outline. At 375 the queue is at the right and the hold is at the foot. At 390 both move to the top in the standing layout. The undo mark, shapes and score reflect the live run. The neon side rails and grid spacing agree.

A darker break between the crystal face and lower cut makes the inset centre brighter. The streak draws back to the landing and the flash falls off quickly. Each column is drawn once using a bit mask. Reduced motion keeps the flash without moving streaks. The stack still supplies the clear and the finish.

The shared retro-overhaul-check, blockfall-check and blockzone6-check pass. The input queue assertion in blockzone-soft-check fails on both the original batch and this branch. The input code and checks are unchanged.

## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 16.7 → 16.7, 26.7 → 21.6, 50.0 → 50.0
- [Normal 390 × 844](normal-390.webp) — 33.3 → 16.7, 37.0 → 26.6, 83.2 → 66.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 26.0 → 25.9, p95 50.0 → 50.0 (153 → 155 intervals)
- Normal 390 × 844 — Median 16.8 → 16.7, mean 30.1 → 26.4, p95 50.1 → 50.0 (133 → 151 intervals)

## Rendering cost

Cache a violet piece and tray in the empty reserve instead of redrawing HOLD.

## Before the final rendering changes

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 33.8 → 32.7 → 35.2
- Median — 33.3 → 25.0 → 33.3
- 95th percentile — 66.7 → 66.7 → 66.8
- Compared with the original, the combined build was slower in 6 of 12 pairs. Mean paired difference when the combined build ran first -0.6 ms, when it ran second +2.8 ms.
- Compared with the frame-rate branch, the combined build was slower in 8 of 12 pairs. Mean paired difference when the combined build ran first +0.3 ms, when it ran second +3.5 ms.

### 375 × 667

- Mean — 33.8 → 31.0 → 34.8
- Intervals — 710 → 773 → 680
- Original run means — 38.3, 32.4, 42.0, 29.8, 36.5, 27.9
- Frame-rate branch run means — 32.9, 34.9, 30.2, 37.9, 33.2, 22.4
- Combined run means — 40.8, 35.2, 34.9, 41.2, 32.4, 28.4

### 390 × 844

- Mean — 33.8 → 34.5 → 35.6
- Intervals — 702 → 695 → 671
- Original run means — 30.4, 51.8, 28.7, 44.0, 33.0, 26.8
- Frame-rate branch run means — 38.8, 35.1, 39.0, 54.1, 26.2, 26.9
- Combined run means — 39.4, 47.3, 38.1, 40.2, 30.5, 26.3

## Final rendering changes

Store a unit gradient per colour and the top cell of each column per piece rotation. The trail length and brightness still follow the fall.

PASS arcade-play-check, retro-overhaul-check.

## Six orders

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 29.3 → 32.1 → 29.3
- Median — 16.7 → 16.7 → 16.7
- 95th percentile — 66.6 → 66.7 → 66.7
- Compared with the original, the combined build was slower in 6 of 12 pairs. Mean paired difference when the combined build ran first -3.2 ms, when it ran second +3.1 ms.
- Compared with the frame-rate branch, the combined build was slower in 4 of 12 pairs. Mean paired difference when the combined build ran first -5.8 ms, when it ran second +0.9 ms.

### 375 × 667

- Mean — 28.4 → 32.3 → 27.0
- Intervals — 839 → 741 → 877
- Original run means — 25.1, 34.9, 28.7, 30.0, 32.4, 23.0
- Frame-rate branch run means — 33.5, 38.1, 29.3, 30.2, 30.8, 33.5
- Combined run means — 34.0, 30.2, 23.1, 21.9, 29.6, 27.4

### 390 × 844

- Mean — 30.3 → 31.9 → 31.9
- Intervals — 784 → 749 → 754
- Original run means — 31.5, 27.5, 25.1, 29.9, 27.7, 50.0
- Frame-rate branch run means — 31.2, 27.6, 36.5, 27.2, 28.7, 48.2
- Combined run means — 41.4, 24.9, 27.3, 33.9, 41.7, 30.0
