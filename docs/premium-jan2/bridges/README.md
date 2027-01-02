# Island Link

The drawings have a different arrangement of islands, completed bridges and buoys. The live count occupies the upper right. On Expert the crossing rows of markers and the centre double bridge make the live view denser. The wooden spans, island sizes, signs and foot controls otherwise agree.

Light now falls from a brighter surface to deeper navy. A shorter visual transition between the two colours makes the lower islands stand out. Timber casts a stronger shadow and a new span starts more gently before easing into the far shore.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.3 → 50.0, 67.9 → 97.3, 216.5 → 316.6
- [Expert 390 × 844](expert-390.webp) — 83.3 → 100.0, 164.1 → 236.1, 533.4 → 783.2

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 25.9 → 28.8, p95 66.7 → 83.4 (165 → 163 intervals)
- Expert 390 × 844 — Median 16.8 → 16.8, mean 62.6 → 63.6, p95 199.9 → 200.0 (303 → 283 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 29.9 → 32.6, p95 83.3 → 116.6 (156 → 143 intervals)
- Expert 390 × 844 — Median 33.3 → 16.8, mean 67.2 → 76.7, p95 216.7 → 250.1 (277 → 306 intervals)

## Rendering cost

Combine two bridge shadow strokes into one contact line.
