# Lookout

The drawing has Transport near completion at both sizes, with six lit routes across the short board and vertical and horizontal finds on the tall one. The live starts show Trees and Knights and castles before a find, so they have open message slots and Check alone. The theme, spacing, length clues and control positions follow the live puzzle. The side light was less visible on the tall board.

The sky now has stronger violet and blue pools around a dark reading area. A found ribbon lights quickly and settles. Message letters drop into their spaces with a small rebound inside their existing animation.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 48.8 → 80.9, 166.7 → 400.0
- [Expert 390 × 844](expert-390.webp) — 16.7 → 33.4, 61.4 → 106.3, 233.3 → 416.8

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 36.4 → 37.3, p95 116.6 → 133.3 (244 → 242 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 35.8 → 39.8, p95 116.7 → 116.8 (265 → 254 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 37.8 → 32.5, p95 116.7 → 99.9 (221 → 248 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 35.5 → 33.4, p95 100.0 → 116.5 (265 → 264 intervals)
