# One Match

The left picture comes from the December 30 gallery. Centre and right show the same seed with a scripted ignition. The bomb count, fuse direction and timing of the chain reflect that deal. The narrow screen leaves less room around the board. The iron bodies, amber fuse and black ground remain visible at both sizes.

A thin warm reflection is baked into each shoulder. The aim ring uses a second stroke in place of a blurred glow. The blast advances quickly and slows before clearing. Reduced motion omits the blast travel and swinging artwork. The simulation still supplies every hit and the score.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](easy-375.webp) — 16.7 → 16.7, 25.9 → 26.2, 50.0 → 50.1
- [Normal 390 × 844](easy-390.webp) — 16.7 → 16.7, 31.9 → 24.3, 66.7 → 50.0
- [Expert 375 × 667](expert-375.webp) — 16.7 → 33.3, 35.8 → 34.9, 83.4 → 66.6
- [Expert 390 × 844](expert-390.webp) — 41.7 → 33.3, 46.7 → 32.3, 83.3 → 50.1

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 33.3 → 33.3, mean 37.0 → 33.5, p95 66.7 → 66.7 (109 → 121 intervals)
- Expert 390 × 844 — Median 33.3 → 49.9, mean 40.0 → 48.6, p95 66.7 → 83.4 (100 → 82 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 50.0 → 50.0, mean 57.1 → 59.0, p95 133.3 → 133.3 (70 → 67 intervals)
- Expert 390 × 844 — Median 50.0 → 50.0, mean 58.6 → 49.8, p95 116.7 → 99.9 (68 → 77 intervals)
