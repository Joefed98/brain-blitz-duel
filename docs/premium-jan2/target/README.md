# Exact

Read each strip left to right as signed, before, after. The reference comes from the Exact sheet in the December signed pack.

Both sizes keep the brass frame, green glass, six keys, four signs and two action buttons. In Easy the signed board is untouched, with 175 as the target and an empty expression. The seeded build has 61, two used keys and a subtotal of 67. In Expert the signed photo has 787, Par 5, two lit progress lamps and a multiplication. The deal here has 464, Par 4 and an active subtraction. The digits, active sign, progress and key order follow the deal. The live footer leaves slightly more room below Undo and Clear.

The old used keys had the same silhouette and height as unused brass. The new blue steel caps settle 2 px into the keypad, with an inset top shadow and a short lower lip. The current target lamp catches the glass light. The press and release use a short travel with reduced motion disabled. The finish keeps the original flying keys and follows the actual solution.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 37.8 → 27.2, 166.6 → 83.3
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 54.6 → 28.4, 150.0 → 100.0
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 43.1 → 28.3, 150.0 → 66.7
- [Expert 390 × 844](expert-390.webp) — 50.0 → 16.7, 87.1 → 25.9, 283.4 → 66.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.0 → 21.0, p95 33.4 → 50.0 (124 → 116 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 20.1 → 21.9, p95 33.4 → 50.1 (141 → 134 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.4 → 22.9, p95 33.5 → 50.1 (122 → 120 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 23.6 → 25.3, p95 66.7 → 50.1 (133 → 127 intervals)

## Frame rate follow-up

Removed the shadow on unused figures and the blur under used keys and lamps. The reduced-effects path skips the press transition.

## Before the last rendering changes

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build (22b27077ca). Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 27.0 → 26.7 → 27.2
- Median — 16.7 → 16.7 → 16.7
- 95th percentile — 83.3 → 66.7 → 83.3
- Compared with the original, the combined build was slower in 6 of 12 pairs. Mean paired difference when the combined build ran first -1.4 ms, when it ran second +2.1 ms.
- Compared with the frame-rate branch, the combined build was slower in 5 of 12 pairs. Mean paired difference when the combined build ran first -2.8 ms, when it ran second +3.9 ms.

### 375 × 667

- Mean — 25.1 → 27.1 → 27.2
- Intervals — 632 → 585 → 658
- Original run means — 26.3, 24.6, 26.8, 23.1, 19.3, 32.4
- Frame-rate branch run means — 23.5, 34.8, 28.9, 21.8, 26.7, 30.1
- Combined run means — 40.0, 27.2, 31.2, 21.1, 22.8, 24.4

### 390 × 844

- Mean — 28.7 → 26.4 → 27.3
- Intervals — 718 → 738 → 759
- Original run means — 36.2, 22.5, 25.0, 35.6, 26.2, 29.5
- Frame-rate branch run means — 34.1, 22.8, 21.7, 26.2, 25.0, 30.0
- Combined run means — 31.5, 27.1, 22.1, 23.5, 33.6, 27.7

## Rendering cost

Memoize the brass plate and its layout.

## Six orders

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 26.2 → 24.9 → 24.6
- Median — 16.7 → 16.7 → 16.7
- 95th percentile — 66.7 → 66.6 → 66.6
- Compared with the original, the combined build was slower in 5 of 12 pairs. Mean paired difference when the combined build ran first -2.4 ms, when it ran second -1.3 ms.
- Compared with the frame-rate branch, the combined build was slower in 6 of 12 pairs. Mean paired difference when the combined build ran first +0.7 ms, when it ran second -1.7 ms.

### 375 × 667

- Mean — 27.2 → 24.5 → 23.7
- Intervals — 636 → 675 → 674
- Original run means — 21.1, 33.2, 26.8, 27.3, 30.8, 25.0
- Frame-rate branch run means — 22.5, 21.5, 25.3, 26.5, 19.7, 33.0
- Combined run means — 23.9, 23.2, 24.9, 23.0, 24.2, 23.0

### 390 × 844

- Mean — 25.4 → 25.3 → 25.5
- Intervals — 763 → 768 → 747
- Original run means — 21.3, 27.3, 28.6, 26.4, 28.2, 21.7
- Frame-rate branch run means — 23.9, 21.7, 24.8, 25.9, 30.8, 26.0
- Combined run means — 22.5, 25.5, 30.0, 27.2, 24.5, 23.9
