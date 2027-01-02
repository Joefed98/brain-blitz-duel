# Forage

The left frame traces FLOWER after several finds. The seeded mid-gesture boards show SLIDE and FLANN. Their lower progress, darker cells, different targets, crossings, letters and gold tile are deal and play differences. On Easy these shorter tiles leave more green ground above and below. Expert has the taller rows in both builds. The mint bar and leaf shadows keep their positions.

The unlit tiles now have a softer green glint at top left, a cut black ledge and a smaller shadow. A traced blue cap settles into the bed. The progress bar reflects the same light. Reduced motion skips the cap and bar travel. The final illuminated trail remains intact.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.4 → 16.7, 83.4 → 51.5, 283.3 → 166.7
- [Expert 390 × 844](expert-390.webp) — 33.3 → 16.7, 63.9 → 52.1, 216.7 → 183.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 37.6 → 35.0, p95 133.3 → 116.6 (390 → 395 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 36.2 → 35.3, p95 116.8 → 116.7 (435 → 413 intervals)
