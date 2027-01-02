# Pipeline

The left frame shows the signed wall in play. Centre and right are the original and revised builds on one live deal.

Both live walls have a different pipe network, source position and Par. The illustration has seven turns on Easy and twenty-seven on Expert. The route and blue water follow the played tiles. The surrounding room, steel rims, pale band of reflected light and grille widths match at both sizes. There are more pipe silhouettes around the short board than in the reference.

The red valve casts a compact shadow on the plate. Its cyan glass is darkest under the upper rim, with a short slanted highlight and a bright lower edge. The shadow used to require a canvas blur and three transform reads on every draw. Turns now settle into the coupling after a small overrun. Reduced motion holds the wheel steady and retains the pressure light. The original water, spill and seal sequences are untouched.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 39.2 → 31.7, 116.6 → 83.3
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 35.0 → 36.6, 100.0 → 99.9
- [Expert 375 × 667](expert-375.webp) — 33.3 → 33.3, 46.8 → 52.0, 133.3 → 133.4
- [Expert 390 × 844](expert-390.webp) — 16.8 → 33.3, 45.8 → 53.6, 133.4 → 133.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 33.3, mean 31.1 → 44.0, p95 83.3 → 116.7 (347 → 266 intervals)
- Expert 390 × 844 — Median 33.4 → 50.0, mean 53.6 → 64.4, p95 133.4 → 183.3 (556 → 539 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 50.0 → 33.3, mean 60.5 → 52.2, p95 150.0 → 166.7 (217 → 256 intervals)
- Expert 390 × 844 — Median 66.6 → 66.6, mean 82.1 → 72.8, p95 233.3 → 216.6 (493 → 536 intervals)
