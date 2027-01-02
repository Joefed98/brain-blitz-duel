# Interlock

The signed board has several crossing words, a selected tile and an open cyan square. The seeded deal has a single word near the top, different crossings and a fuller rack. Easy shows the live validation colour. Expert has a different grid and tray shape. The smaller and taller boards both keep the signed timber frame, corner screws and two actions.

Each socket is darker under the top lip and warmer at its foot. The rack shadows and cyan spill are shorter. Placing a letter lets it sink and settle without shifting the grid. The held face rises into its ring. Reduced motion skips the new movement. The existing domino finish uses the filled grid.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 32.2 → 25.3, 83.3 → 66.6
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 29.7 → 23.8, 66.7 → 66.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 18.7 → 18.7, p95 33.3 → 33.3 (1816 → 1817 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 21.8 → 22.6, p95 50.0 → 50.0 (1605 → 1559 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.4 → 18.6, p95 33.4 → 33.3 (1657 → 1826 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 23.2 → 24.4, p95 50.1 → 66.6 (1538 → 1468 intervals)
