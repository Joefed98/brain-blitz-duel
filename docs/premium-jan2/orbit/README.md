# Orbit

Signed, before and after from left to right. The example is earlier in its flight at both screen sizes. Planet types, rocks, orbit diameters, arrangement and the sun’s angle depend on the course. The actual rocket is smaller against the nearest planet. Its nose and charge stay registered to the flight path.

The night side is a little darker to separate the rim of each world from the path. The charge remains readable through a smaller variation in engine length. The gold trail now fades quickly towards its tip. Two fixed buffers carry forty points, replacing fresh geometry and colour arrays on every frame. The separate reduced-motion view is unchanged.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 133.4 → 116.7, 147.9 → 127.8, 283.3 → 166.6
- [Normal 390 × 844](normal-390.webp) — 133.4 → 149.9, 153.3 → 153.3, 266.7 → 250.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 100.0 → 116.7, mean 106.2 → 120.2, p95 150.0 → 166.7 (83 → 75 intervals)
- Normal 390 × 844 — Median 116.7 → 116.7, mean 123.5 → 119.1, p95 166.6 → 166.7 (81 → 75 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 116.6 → 116.7, mean 128.3 → 129.2, p95 249.9 → 233.4 (79 → 72 intervals)
- Normal 390 × 844 — Median 116.7 → 133.4, mean 132.0 → 156.4, p95 250.0 → 349.9 (77 → 75 intervals)

## Frame rate follow-up

Reuse the trail buffers and compare squared distances. Reduced effects shorten the trail from 40 ticks to 16.
