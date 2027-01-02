# Gold Rush

At both sizes the drawing is on the brick seam at depth 43 with the drill across the screen. The live dig at 29 is in red dirt and the drill is facing down. The available gems, walls, depth marker and payout differ. The controls and cell scale match.

Jewels cast broader coloured light and gold has a concentrated glow. A find sheds long and short flecks that start to fall before the hopper draws them in. Their shared travel is computed once for the group. The still view keeps the source light.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 50.0 → 49.9, 59.8 → 58.2, 116.6 → 116.6
- [Normal 390 × 844](normal-390.webp) — 33.3 → 66.7, 39.9 → 81.0, 83.3 → 150.1

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 25.5 → 25.4, p95 50.0 → 50.1 (152 → 159 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 27.3 → 29.8, p95 50.1 → 50.1 (146 → 134 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 16.7 → 33.3, mean 32.9 → 37.2, p95 66.7 → 83.4 (121 → 107 intervals)
- Normal 390 × 844 — Median 33.4 → 33.3, mean 43.2 → 35.2, p95 83.3 → 66.7 (93 → 113 intervals)
