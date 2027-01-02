# Wavefront

Signed, previous and current from left to right. At both widths the drawing shows a later, denser formation with a violet cloud behind it. The first wave uses the opening sky. Its leader, ship, smaller fleet and shot positions follow the deal and collision boxes. The hold ring, leader letter and life count stay. The beam separates from the ship during its flight.

The first sky now carries more of the violet through its middle with a blue foot behind the ship. The engines light the underside of the hull. Plates turn out fast then slow and arc down. Fine metal travels further than the larger fragments. The arc is shared across the explosion. Reduced motion retains only its flash. The existing final blast still uses the hull.

The static light pools now share one cached sky layer underneath the moving star field. The renderer also reuses its own arrays of health and blast history between frames.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 149.9 → 66.5, 153.7 → 79.7, 333.4 → 200.1
- [Normal 390 × 844](normal-390.webp) — 125.0 → 141.6, 134.4 → 163.2, 249.9 → 333.3

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 33.3 → 33.4, 35.9 → 62.8, 66.7 → 233.3
- Normal 390 × 844 — 33.4 → 49.9, 64.5 → 61.9, 83.4 → 100.0

Before caching the background, the second sample gave the following results.

- [Normal 375 × 667](normal-375.webp) — 33.3 → 50.0, 39.4 → 56.1, 66.7 → 100.1
- [Normal 390 × 844](normal-390.webp) — 49.9 → 50.0, 48.8 → 54.6, 83.4 → 100.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 33.3 → 33.3, mean 35.6 → 34.0, p95 66.7 → 66.7 (112 → 117 intervals)
- Normal 390 × 844 — Median 33.4 → 33.3, mean 40.3 → 34.5, p95 66.7 → 66.7 (98 → 115 intervals)
