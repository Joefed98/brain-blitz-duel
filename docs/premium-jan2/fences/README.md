# Loopline

The short gallery uses the available height with five columns of nearly square cells. The Easy sample has a shorter rectangle, with the dim grid continuing above and below. Both live boards show the move count. Expert has more rows and different clues and relations. Both sizes retain the gold relation badges and controls.

The steel posts now carry a smaller white catch and a blue shadow, changing to jade when wired. The panel falls away behind the wires. A new cross opens slightly past its resting size and the lit wire settles from a narrower flash.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 225.0 → 166.7, 417.6 → 222.2, 1333.3 → 483.4
- [Expert 390 × 844](expert-390.webp) — 600.0 → 200.1, 690.9 → 272.8, 1516.6 → 850.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.8, mean 63.0 → 51.2, p95 183.4 → 150.1 (46 → 56 intervals)
- Expert 390 × 844 — Median 200.1 → 183.3, mean 184.3 → 162.5, p95 316.6 → 383.4 (34 → 36 intervals)
