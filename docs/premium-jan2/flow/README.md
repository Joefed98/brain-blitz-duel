# Chroma Lines

The signed Easy board is taller, has six pairs and fills more of the short screen. Here five pairs sit on a square board. The live Expert deal has more pairs, gates and obstructions, and straighter passages than the illustration. The number of connected pairs, the lit ends, route colours and paths reflect those deals. Both heights retain the recessed tray, blue ground and bottom controls.

A brighter narrow streak along the tube reads as glass. The marble faces darken sooner under the rim and their shine is more pronounced. Stationary marbles skip unnecessary renders while drawing. The existing finish ring now rises past its resting size and comes back. The warning glow is tighter.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 50.0 → 16.7, 117.5 → 36.8, 400.0 → 133.3
- [Expert 390 × 844](expert-390.webp) — 50.0 → 50.1, 181.7 → 130.5, 683.3 → 533.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 40.1 → 33.5, p95 116.7 → 116.7 (213 → 232 intervals)
- Expert 390 × 844 — Median 16.8 → 33.3, mean 74.1 → 70.4, p95 300.0 → 266.7 (230 → 238 intervals)
