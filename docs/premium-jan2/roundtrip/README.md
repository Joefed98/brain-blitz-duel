# Round Trip

The fields, road lengths, return routes, town positions and bottom controls agree at both sizes. The live distance and return readout has no dark capsule. The header uses the current game icon. The short route has three numbered stops and the long one six.

The trees catch a lighter sun above darker leaves. The map and pins cast shorter shadows. At dusk the unfinished legs now fade between light levels instead of switching abruptly. The order of the stops and the final view stay the same.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.3 → 16.7, 58.9 → 63.2, 233.2 → 183.3
- [Expert 390 × 844](expert-390.webp) — 50.0 → 16.7, 138.0 → 58.0, 566.5 → 200.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 28.5 → 34.6, p95 100.0 → 116.6 (115 → 107 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 35.6 → 40.3, p95 133.2 → 133.3 (159 → 145 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 29.8 → 30.5, p95 83.3 → 83.4 (121 → 110 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 43.3 → 41.1, p95 133.3 → 166.7 (127 → 140 intervals)

## Rendering cost

Replace soft tree and edge shadows with tight contacts.
