# Five Hands

Both drawings show one star, a highlighted row, two hand cards and a smaller stock. Both live boards show another deal at 20 with no completed row. The narrow hands, star slots, face sizes and table edge line up in both formats.

The empty wells now catch less light at the top. The poker guide has a brighter wood lip and the winning row has a wider band of gold. Light holds briefly on the last play then fades smoothly. The lift of the last losing cards follows their turn and settles with it.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 66.7 → 33.4, 83.3 → 48.4, 133.3 → 83.3
- [Normal 390 × 844](normal-390.webp) — 100.1 → 33.3, 120.2 → 42.6, 233.3 → 83.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 49.9 → 49.9, mean 44.3 → 46.1, p95 83.3 → 83.4 (90 → 86 intervals)
- Normal 390 × 844 — Median 33.4 → 33.4, mean 40.8 → 40.1, p95 83.4 → 66.7 (98 → 99 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 50.0 → 50.0, mean 59.4 → 50.8, p95 100.1 → 100.0 (67 → 79 intervals)
- Normal 390 × 844 — Median 41.7 → 33.3, mean 47.6 → 39.8, p95 100.0 → 83.3 (84 → 100 intervals)
