# Moon Climb

On the left the drawing shows the Captain, blade stars, lantern and ledge larger than their live collision areas. The live figures keep their hit sizes. The two runs show different moments of the example ascent. Score, height marker, wall niches, leaves and clouds vary with progress. The tiled roofs, moon and dark masonry agree at both sizes.

A stronger rim follows the direction of the moon to separate the Captain from the wall. The sparks from steel travel fast then drop as they cool. The ordinary hit and final strike each use their own precomputed fan of rays. Reduced motion retains the fixed moment of contact.

The contact history now only discards entries when they expire, preserving the same ordering and frame windows.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 66.6 → 58.3, 87.6 → 69.0, 233.4 → 116.7
- [Normal 390 × 844](normal-390.webp) — 50.0 → 50.0, 54.8 → 54.8, 99.9 → 83.4

### Earlier sample

The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 50.0 → 50.0, 57.5 → 66.7, 100.0 → 100.0
- Normal 390 × 844 — 50.0 → 66.6, 61.3 → 65.3, 83.4 → 100.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 41.7 → 50.0, mean 45.9 → 70.2, p95 83.3 → 166.7 (86 → 57 intervals)
- Normal 390 × 844 — Median 50.0 → 50.0, mean 57.1 → 50.2, p95 83.3 → 83.4 (70 → 79 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 50.0 → 49.9, mean 46.5 → 48.8, p95 83.4 → 83.3 (85 → 82 intervals)
- Normal 390 × 844 — Median 66.6 → 50.1, mean 70.2 → 57.7, p95 166.6 → 83.4 (57 → 69 intervals)

## Rendering cost

Use half the rays and a single bloom on low-end impacts.
