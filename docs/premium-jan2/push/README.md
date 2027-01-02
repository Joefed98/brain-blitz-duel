# Heave

At both sizes the live masonry uses finer bricks. The step count and par sit above the board and the signed counter under it has moved. Different mazes put the worker, crates, locks, gold routes and gates in different places. Expert has wider margins here. The red brick, cream pavement, coveralls and bottom controls remain.

A shorter cast shadow and a clean black gap anchor the runners. Side light cuts diagonally across the wooden panels. A moving crate settles vertically by at most one pixel during its slide. The worker, slide duration and destination stay unchanged. Reduced motion bypasses the slides. The gold lock sequence still lifts the crates.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 28.1 → 31.6, 66.8 → 66.6
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 27.4 → 27.3, 66.7 → 66.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.5 → 22.6, p95 33.4 → 50.0 (585 → 545 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 20.9 → 20.2, p95 33.4 → 33.4 (1249 → 1284 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 21.8 → 22.1, p95 50.0 → 50.0 (605 → 601 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 22.6 → 21.5, p95 50.0 → 50.0 (1224 → 1269 intervals)
