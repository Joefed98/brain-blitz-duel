# Fragile

Both gallery frames show two up and an earlier mix of glass balls. The live frames show one up, a different freeze state and different gates and balls. The larger sample shows both landing chutes. The game uses the shared score and icon. The frosted hall and gold hoops agree.

The glass breaks into fine pale splinters and darker pieces of varying weight. Some kick out low and wide while others climb. Each group shares a fall and fade calculation. A scoring hoop sheds a ring that thins as it spreads.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 43.2 → 47.1, 83.3 → 83.3
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 250.2 → 193.1, 2018.8 → 1588.1

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 19.4 → 19.8, p95 16.7 → 16.7 (78 → 75 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 22.2 → 24.0, p95 16.7 → 16.7 (68 → 62 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 17.9 → 19.4, p95 16.7 → 16.7 (84 → 78 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 23.7 → 21.5, p95 16.7 → 16.7 (64 → 69 intervals)
