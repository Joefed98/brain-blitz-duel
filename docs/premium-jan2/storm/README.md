# The Storm

The illustration shows a later wall strike with falling shots and more survivors on screen. The example has a different gap, charge count, opponent positions and warning phase. The rain, blue-black sky and raised keyline around the spark agree at both widths.

The white core now catches light high on its left side. Its dark boundary and radius remain fixed. The three arcs rotate between flickers, with a fixed corona under reduced motion. The ribbon is brighter near the moving spark and fades into four pools of gold light instead of five.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 16.7 → 16.7, 34.5 → 33.8, 83.3 → 99.9
- [Normal 390 × 844](normal-390.webp) — 16.7 → 16.7, 27.2 → 30.6, 66.6 → 66.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 24.0 → 26.5, p95 66.6 → 83.3 (164 → 151 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 23.2 → 23.6, p95 50.0 → 50.1 (169 → 168 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 25.5 → 31.1, p95 66.7 → 66.7 (155 → 129 intervals)
- Normal 390 × 844 — Median 33.3 → 33.3, mean 37.0 → 38.5, p95 83.3 → 83.5 (110 → 104 intervals)

## Frame rate follow-up

Reduced effects omit the background rain and the three decorative lightning arcs around the player. The bright core and direction markers remain.

## Before the last rendering changes

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build (22b27077ca). Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 31.2 → 31.1 → 31.3
- Median — 16.7 → 16.7 → 16.7
- 95th percentile — 83.3 → 83.3 → 83.3
- Compared with the original, the combined build was slower in 7 of 12 pairs. Mean paired difference when the combined build ran first +1.3 ms, when it ran second -2.6 ms.
- Compared with the frame-rate branch, the combined build was slower in 7 of 12 pairs. Mean paired difference when the combined build ran first -0.6 ms, when it ran second -0.3 ms.

### 375 × 667

- Mean — 32.7 → 29.2 → 30.9
- Intervals — 721 → 818 → 769
- Original run means — 29.4, 27.8, 25.6, 57.7, 43.8, 28.9
- Frame-rate branch run means — 28.1, 24.0, 27.9, 27.7, 42.9, 29.9
- Combined run means — 30.5, 24.2, 28.5, 35.5, 42.4, 29.8

### 390 × 844

- Mean — 29.9 → 33.4 → 31.8
- Intervals — 791 → 711 → 748
- Original run means — 27.9, 28.0, 34.7, 30.6, 29.4, 29.6
- Frame-rate branch run means — 26.8, 39.1, 27.3, 46.7, 28.3, 42.7
- Combined run means — 31.7, 32.1, 28.5, 40.8, 36.2, 25.7

## Rendering cost

Cache the lit core and direction markers at the display scale.

## Six orders

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the revised drawing. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 32.9 → 37.8 → 32.5
- Median — 16.7 → 16.8 → 16.7
- 95th percentile — 83.3 → 100.0 → 83.3
- Compared with the original, the combined build was slower in 6 of 12 pairs. Mean paired difference when the combined build ran first +2.2 ms, when it ran second -3.3 ms.
- Compared with the frame-rate branch, the combined build was slower in 4 of 12 pairs. Mean paired difference when the combined build ran first -9.1 ms, when it ran second -5.4 ms.

### 375 × 667

- Mean — 33.5 → 38.1 → 32.5
- Intervals — 704 → 622 → 730
- Original run means — 37.1, 30.5, 48.2, 39.7, 28.1, 26.3
- Frame-rate branch run means — 50.6, 55.0, 32.8, 26.2, 53.4, 30.5
- Combined run means — 29.8, 29.7, 51.3, 28.2, 37.0, 28.1

### 390 × 844

- Mean — 32.3 → 37.4 → 32.5
- Intervals — 742 → 637 → 730
- Original run means — 42.6, 27.3, 34.6, 29.0, 34.1, 30.2
- Frame-rate branch run means — 38.2, 32.2, 53.2, 35.3, 53.3, 27.0
- Combined run means — 35.9, 32.9, 30.0, 30.2, 30.0, 37.7
