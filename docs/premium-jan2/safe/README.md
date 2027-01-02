# Safe Cracker

Signed, before and after from left to right. Both builds show three turns on the first two drums with the clues still sealed. The example has opened more clues. Its key count, numbers, lock positions and sums differ. The header uses the current plain count. The three or six drums stretch more on the tall screen in all three pictures.

The brass now has a narrow reflection just above the engraved number. Each dial brakes into a detent in the original roll interval. Reduced motion skips both the roll and key rotation.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 30.8 → 33.9, 99.9 → 100.0
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 29.9 → 24.3, 99.9 → 50.1
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 30.7 → 47.1, 99.9 → 116.8
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 44.8 → 37.2, 133.3 → 116.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 24.4 → 31.6, p95 66.6 → 100.0 (101 → 97 intervals)
- Expert 390 × 844 — Median 16.7 → 16.8, mean 41.1 → 43.3, p95 116.7 → 150.0 (75 → 80 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 33.0 → 35.7, p95 100.0 → 100.0 (97 → 90 intervals)
- Expert 390 × 844 — Median 33.3 → 50.0, mean 51.1 → 77.5, p95 133.4 → 200.0 (75 → 63 intervals)

## Frame rate follow-up

Removed the digit shadow. Confined repaints to the drum and disabled numeral rolls under reduced effects.
