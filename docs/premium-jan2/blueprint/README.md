# Blueprint

At 375 the signed platform has fewer cubes and a different top projection. Expert uses only two views, with a taller, denser build and mint projection feedback in this deal. The real count and par sit above the projections. The board angle, base and controls follow the same drafting table.

The upper faces catch cool light and the lower blue is deeper against gold. The plinth casts a tighter shadow. The last placement touches down then lifts at most 1.5 pixels before settling. Reduced motion draws it seated.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 66.7 → 66.7, 144.7 → 117.3, 400.0 → 350.1
- [Expert 390 × 844](expert-390.webp) — 225.1 → 33.3, 258.5 → 70.6, 816.7 → 250.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 33.2 → 33.2, mean 45.9 → 83.5, p95 116.6 → 350.1 (101 → 81 intervals)
- Expert 390 × 844 — Median 49.9 → 33.4, mean 68.7 → 74.6, p95 233.3 → 266.6 (172 → 192 intervals)
