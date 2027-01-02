# Landing Lights

The signed scenes show later traffic and red conflict circles at both widths. The live sample is still at zero and the different clearances, approach vectors, aircraft and runway positions follow the airport. The tower, perimeter and coloured lights keep their scale.

A narrower halo holds colour at the runway edge and dimmer perimeter lights leave the planes readable. The nose lamps have a brighter centre. Touchdown haze opens quickly then eases. The finish concentrates the gold around the airport.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 50.0 → 150.0, 63.0 → 191.2, 150.0 → 866.6
- [Expert 390 × 844](expert-390.webp) — 50.1 → 33.4, 79.1 → 51.5, 200.0 → 100.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 19.5 → 21.1, p95 33.4 → 33.4 (171 → 157 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 19.3 → 23.0, p95 33.4 → 33.4 (172 → 143 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 22.0 → 25.9, p95 33.4 → 33.4 (153 → 107 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 22.1 → 25.4, p95 33.4 → 50.0 (151 → 132 intervals)

## Rendering cost

Reuse the lamp gradients. Omit reflected streaks and bloom on low-end devices.
