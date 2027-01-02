# Flightpath

At both sizes the drawing shows the distant target and three fresh arrows. The live camera closes on the target, the flag follows the wind and the struck arrows, score and sight reflect the shot. The bow and the stand stay on the projected field. Changing the zoom would move the aim.

Cooler sky light and warmer reflected ground light separate the walnut from the grass. Straw travels fast then loses speed as it falls, with opposite turns on neighbouring splinters. The last strike has a smaller hot centre. Bowstrings reuse their own working vectors.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 550.0 → 616.7, 594.0 → 699.7, 1100.0 → 1266.7
- [Normal 390 × 844](normal-390.webp) — 433.4 → 483.3, 629.1 → 647.2, 1050.0 → 1433.2

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 100.0 → 100.1, mean 114.1 → 128.2, p95 166.6 → 266.7 (79 → 81 intervals)
- Normal 390 × 844 — Median 100.0 → 100.0, mean 117.1 → 120.3, p95 166.7 → 166.7 (75 → 74 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 83.4 → 100.0, mean 106.7 → 112.9, p95 150.1 → 166.6 (82 → 79 intervals)
- Normal 390 × 844 — Median 150.0 → 116.6, mean 175.2 → 118.6, p95 450.0 → 166.8 (76 → 76 intervals)
