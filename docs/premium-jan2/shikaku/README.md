# Shikaku

Signed, before and after from left to right. At both sizes the live grid follows a different set of clues. The placements and colours differ with that deal. The white counter has the current header treatment. The signed paper, narrow lines, square corners and two grab handles are intact.

A reflection now runs diagonally across the pastel face to a shaded foot. The tighter contact shadow keeps neighbouring rectangles distinct. A new tile drops 1.5 px and settles half a pixel back without moving any clue. Still frames and reduced motion skip the drop. The finish keeps the existing gold turn.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 29.9 → 31.8, 100.0 → 83.4
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 31.1 → 32.7, 99.9 → 116.6
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 51.1 → 49.4, 150.0 → 150.0
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 36.6 → 39.3, 116.7 → 150.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 25.0 → 27.1, p95 66.7 → 83.3 (245 → 238 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 37.3 → 35.3, p95 116.6 → 100.1 (457 → 448 intervals)
