# Pull!

The short drawing has one wide clay, the tall one two. The live sample catches different positions and angles, a different bird, both shells still loaded and an edge warning. The trees, two huts, field and barrels agree at both heights.

A sharper ring surrounds the impact. The upper shards fan out and turn faster than the lower pair. They lose horizontal speed on the way down. The finish starts with a hot centre that spreads and fades over the same field.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.3 → 33.3, 59.9 → 47.3, 150.0 → 133.3
- [Expert 390 × 844](expert-390.webp) — 50.0 → 33.3, 63.5 → 44.7, 133.3 → 116.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.8 → 20.0, p95 50.0 → 49.9 (182 → 200 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 21.1 → 19.1, p95 33.4 → 33.3 (189 → 210 intervals)
