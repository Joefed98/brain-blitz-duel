# Mosaic

Left is signed. Centre and right play the same other puzzle. On Easy six lines are complete instead of three. Expert shows a different figure with the same seven lines complete. Clue density, crossed squares and the precise extent of the grid vary with the puzzle. The grout, purple waves and controls agree on both screens.

Each piece of glass has a bright top left corner, a fading reflected line and deeper colour along its foot. Hard edges replace two tiny blurred shadows. The two strokes of an exclusion mark draw across the unfilled square. Reduced motion shows the complete mark immediately.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 41.1 → 31.0, 150.0 → 99.9
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 30.9 → 38.5, 83.4 → 150.0
- [Expert 375 × 667](expert-375.webp) — 66.7 → 50.0, 107.5 → 93.0, 350.0 → 283.3
- [Expert 390 × 844](expert-390.webp) — 50.1 → 33.4, 100.4 → 72.5, 316.6 → 216.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 31.0 → 35.6, p95 100.0 → 133.4 (131 → 123 intervals)
- Expert 390 × 844 — Median 66.5 → 50.0, mean 89.9 → 72.1, p95 266.7 → 216.7 (184 → 197 intervals)
