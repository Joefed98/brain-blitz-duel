# Lightbender

The Easy deal is wider and shorter with more space above the board. Expert has a different bomb field, cut stones and beam path. The live controls include a mirror and par count above the board. The signed shot dots are now a text count. Both sizes have the original blue masonry, orange lamps, white mirrors and yellow Fire button.

The upper brick faces catch brighter light and fall into deeper shade. The cyan facets are more distinct from the dark ones. Smaller halos and hard mirror shadows keep the beam legible. The existing end ring expands and settles back into the lit stone in the same interval.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 100.0 → 16.7, 196.1 → 81.2, 600.1 → 450.1
- [Expert 390 × 844](expert-390.webp) — 183.3 → 33.3, 316.8 → 89.5, 1000.0 → 366.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 34.6 → 42.2, p95 133.3 → 166.7 (178 → 148 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 58.7 → 60.5, p95 250.0 → 250.0 (159 → 160 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 45.8 → 41.6, p95 183.3 → 166.7 (134 → 156 intervals)
- Expert 390 × 844 — Median 33.3 → 33.4, mean 81.0 → 85.3, p95 283.3 → 316.7 (145 → 112 intervals)
