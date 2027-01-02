# Fission

At both sizes the drawing catches a full field mid-beam. The example starts with fewer atoms, different life and stage lights and a smaller cannon without that active shield. The tall sample catches a lost life. The grid, arcs, floor and controls match.

The beam now hits with a hot centre and a wave of light that thins as it expands. The fused pair gives off a tighter gold pulse. The loss flash leaves more of the cannon visible. The ring shares one radius on both axes.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 33.4 → 66.6, 42.4 → 91.1, 83.3 → 200.0
- [Normal 390 × 844](normal-390.webp) — 50.0 → 16.7, 80.0 → 37.3, 316.6 → 83.2

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 33.3 → 16.7, mean 44.1 → 22.5, p95 83.3 → 50.0 (91 → 178 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 26.0 → 30.3, p95 50.1 → 66.6 (153 → 132 intervals)
