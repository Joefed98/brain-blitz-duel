# Mahjong Solitaire

At both sizes the signed turtle shows the first pair in the air and 40 points. The example stacks different suits, with locks and covered stones at different heights, and shows a different step in the clear at 30. The button rail and cloth already line up.

A warmer ivory bevel meets a deeper green foot. The two released tiles rise to slightly different heights, brighten together at contact and keep their weight for longer as they leave. The same pieces still carry the finish. Nothing moves a playable tile.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 33.3 → 33.3, 45.9 → 43.4, 100.0 → 83.3
- [Normal 390 × 844](normal-390.webp) — 16.7 → 16.7, 35.2 → 28.9, 66.7 → 66.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 33.4 → 33.4, mean 43.3 → 45.3, p95 83.3 → 66.7 (92 → 88 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 26.8 → 23.8, p95 50.1 → 50.0 (149 → 168 intervals)
