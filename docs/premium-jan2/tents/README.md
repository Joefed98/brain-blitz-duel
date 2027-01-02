# Tents and Trees

The signed board has a different gate, trees and tents at both heights. Expert has a longer visible hedge in the drawing. Question marks, totals, move counts and the lit routes change with the deal. The earlier illustration uses a dark pill around the move count. The live board retains the forest silhouettes and full width of the meadow.

Lamplight spills onto the grass just outside each lit tent and fades with its lantern. The canvas rises and settles as it is pitched. This stays within two pixels and skips motion when requested. The meadow casts a shorter shadow. A warmer pulse begins the existing finish.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 66.7, 52.3 → 126.0, 183.4 → 416.7
- [Expert 390 × 844](expert-390.webp) — 83.3 → 50.0, 110.7 → 123.6, 316.6 → 416.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 40.1 → 41.7, p95 133.3 → 166.7 (94 → 86 intervals)
- Expert 390 × 844 — Median 66.7 → 50.0, mean 92.4 → 65.6, p95 300.0 → 200.0 (88 → 111 intervals)
