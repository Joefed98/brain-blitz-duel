# Gridlock

Signed on the left, previous build in the middle and revised build on the right.

The Easy drawing is a tall lot. The live Easy deal has a square lot with open ground above and below it. Expert has a different arrangement of marked cars, barriers, gates and lorries. Both sizes retain the current moves and Par above the lot. The drawing has a count between the controls at the bottom. The camera, car bounds and exits follow the stored board.

Each windscreen catches the same strip of sky. A single short shadow grounds ordinary vehicles and the coloured glow stays close to the marked ones. A lifted car rises and seats within a pixel without moving its cell. Reduced motion suppresses the lift. The renderer reuses each car drawing when the body, size and paint are unchanged. The gate flash and final drive still use the played route.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 100.0 → 16.7, 144.1 → 39.7, 833.3 → 150.1
- [Easy 390 × 844](easy-390.webp) — 83.4 → 16.7, 114.0 → 35.9, 283.3 → 100.0
- [Expert 375 × 667](expert-375.webp) — 100.0 → 16.7, 129.4 → 31.6, 400.0 → 100.0
- [Expert 390 × 844](expert-390.webp) — 33.3 → 16.7, 143.7 → 38.6, 633.3 → 166.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 83.3 → 16.7, mean 100.4 → 26.6, p95 216.8 → 100.1 (46 → 92 intervals)
- Expert 390 × 844 — Median 124.9 → 16.7, mean 164.0 → 38.5, p95 483.3 → 149.9 (38 → 84 intervals)
