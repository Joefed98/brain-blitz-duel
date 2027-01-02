# Turntable

Easy shows a different three-wheel train. Expert also has a different arrangement and two larger gears down the middle. Different jewels, marks, locks, lit rims and arrow positions follow those trains. Turns and par sit over the board on both screens, where the signed sheet has the count below it. The original wooden ground and gold fittings remain.

The cast shadows sit closer to the teeth. Each jewel has a smaller, brighter reflection and the metal picks up a pale band. The meshed wheels move together, accelerating into the turn and coasting to a stop. Reduced motion bypasses that interpolation. The existing finish turns the whole train.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.8 → 16.7, 64.9 → 28.5, 200.0 → 66.7
- [Expert 390 × 844](expert-390.webp) — 33.3 → 16.7, 78.9 → 44.9, 283.4 → 249.9

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 23.1 → 28.4, p95 83.3 → 99.9 (120 → 98 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 34.5 → 34.3, p95 150.0 → 149.9 (191 → 187 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 24.8 → 27.6, p95 66.6 → 100.0 (119 → 96 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 34.5 → 32.7, p95 150.0 → 150.0 (186 → 199 intervals)

## Rendering cost

Remove gear and stone shadow blur.
