# Iron Wall

At both sizes the drawing is later in a crowded wave. The replay has already hit the left approach, with smoke over the road, a live health row and incoming fire. The short frame catches the blast. The road perspective, sandbags and barrel already agree.

Raking warm light and blue skylight separate the armour from the muddy roads. The hit starts with a concentrated white core, longer sparks and heavier track links arcing up. Burning wrecks vent a higher, thinner plume. The end still plays across this same field.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 149.9 → 166.7, 229.8 → 237.0, 583.3 → 616.6
- [Normal 390 × 844](normal-390.webp) — 150.0 → 133.4, 200.2 → 228.9, 616.7 → 750.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 50.1 → 50.0, mean 62.0 → 63.9, p95 100.0 → 133.3 (100 → 101 intervals)
- Normal 390 × 844 — Median 50.1 → 50.0, mean 65.8 → 62.4, p95 116.7 → 116.6 (100 → 102 intervals)
