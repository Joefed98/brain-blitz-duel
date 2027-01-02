# Crowns

Signed mid-play, original and updated board from left to right.

The deal in all four strips follows the regions of the signed board. The notes and crowns are placed by a different play sequence. The live game also reports the row, column and region counts above the controls. This remains available at both heights. The violet court, region colours, woven diamonds and crown proportions agree. On Expert the pearls occupy only a few pixels.

A compact silhouette on the enamel replaces the soft filter under each crown. The pearls shade from white to warm gold. A placed crown settles into its square and a clash darkens its red ring. Both effects respect reduced motion. A crown whose position and tone stay the same reuses its existing drawing through taps elsewhere. The court standard and the existing finish keep their own timing.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 34.4 → 32.4, 100.1 → 99.9
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 36.3 → 33.2, 116.7 → 83.4
- [Expert 375 × 667](expert-375.webp) — 50.1 → 50.0, 76.1 → 75.0, 216.7 → 233.3
- [Expert 390 × 844](expert-390.webp) — 50.0 → 50.0, 79.5 → 76.5, 233.3 → 216.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 30.7 → 29.4, p95 83.3 → 83.3 (142 → 143 intervals)
- Expert 390 × 844 — Median 66.7 → 66.6, mean 82.0 → 75.3, p95 233.3 → 216.6 (260 → 239 intervals)
