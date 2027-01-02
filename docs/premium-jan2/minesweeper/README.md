# Minefield

Signed, before and after from left to right. The drawing includes a mine hit and the live deals have none at this point. The opening, numbers, score and flags therefore differ. The live count has no pill. Both heights retain the same slate grid, stone covers, two modes and spacing.

A highlight and fold run across the red cloth. A planted flag catches, then settles on the pole. Removal stays within two pixels too. A hit sends the ring out fast before it slows and the sparks fall. Still mode keeps the straight fade. The face, pole and stone remain in their own square.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 27.2 → 24.4, 66.6 → 50.1
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 24.4 → 30.1, 66.6 → 66.8
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 33.0 → 32.9, 83.3 → 66.6
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 24.8 → 25.5, 66.7 → 66.8

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 19.8 → 20.7, p95 33.4 → 50.0 (158 → 173 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 20.2 → 22.3, p95 50.0 → 50.0 (174 → 164 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 29.9 → 24.5, p95 83.3 → 66.6 (126 → 149 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 25.3 → 22.6, p95 66.6 → 50.0 (163 → 176 intervals)
