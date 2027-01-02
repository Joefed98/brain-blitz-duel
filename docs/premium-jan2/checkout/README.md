# Checkout

Both drawings have a different list of totals, covered sectors, darts and header icon. The tall example has two negative wedges marked, the drawing three. The wood, dartboard, brass rim and controls line up.

A dark lower edge gives the active total a recess. The keys and cleared targets have a bright upper lip and deeper gold below it. The bust shake stays within two pixels. The released strip accelerates on the way down.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 100.0 → 116.7, 203.1 → 216.3, 833.3 → 800.0
- [Expert 390 × 844](expert-390.webp) — 108.3 → 83.3, 211.4 → 158.3, 999.9 → 683.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 47.0 → 32.1, p95 133.4 → 83.3 (124 → 169 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 42.6 → 43.0, p95 116.7 → 133.3 (124 → 122 intervals)
