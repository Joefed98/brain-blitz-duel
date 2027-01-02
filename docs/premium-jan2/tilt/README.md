# Tilt

At both sizes the drawing has a broad rectangular layout. The replay has a much tighter round maze, a different key, balls, holes and timer, a live lean and the current header icon. The maze and tilt indicator follow that level.

The ice catches more sky against a varnished wood edge and polished caps. The two pressure states now have a darker unlit value. Collected keys lift quickly then slow into the existing disappearance. Ball and wall coordinates are untouched.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 266.6 → 283.4, 379.2 → 370.6, 916.7 → 799.9
- [Normal 390 × 844](normal-390.webp) — 266.7 → 233.3, 309.4 → 302.3, 650.0 → 783.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 66.7 → 66.7, mean 74.1 → 77.2, p95 100.0 → 116.7 (87 → 82 intervals)
- Normal 390 × 844 — Median 83.3 → 83.4, mean 92.7 → 98.3, p95 183.4 → 200.0 (82 → 78 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 83.4 → 83.4, mean 109.0 → 108.4, p95 266.6 → 183.4 (81 → 81 intervals)
- Normal 390 × 844 — Median 100.0 → 83.4, mean 109.0 → 97.9, p95 183.3 → 150.0 (85 → 89 intervals)

## Final rendering changes

Convert materials on software WebGL only when the maze or its pips change. Use the shared slow-frame fallback for the table.

PASS three-tilt-check, tilt-plates-check, three-tilt-browser-check, arcade-play-check. FAIL arcade-lowend-check.
