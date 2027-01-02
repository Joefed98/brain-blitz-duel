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
