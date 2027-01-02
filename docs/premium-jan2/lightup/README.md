# Lamplighter

The smaller board has a different pattern of walls, numbers and lit paths. The taller board has two more moves than the example and a different selected square. The same skyline, crossed bulb strings and blue controls frame both live sizes. The header uses the present unboxed move counter.

The unlit panes carry a cool reflection low on the glass. Warm light is strongest just above the centre of a lit pane. A white point and a darker amber foot make the bulb rounder. The light reaches its peak sooner, then fades into the steady path. The finish keeps the original sweep across the grid.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.3 → 66.7, 66.7 → 117.6, 283.4 → 483.3
- [Expert 390 × 844](expert-390.webp) — 100.0 → 116.6, 143.1 → 143.2, 416.6 → 433.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 42.0 → 45.1, p95 150.0 → 150.0 (92 → 82 intervals)
- Expert 390 × 844 — Median 66.6 → 83.3, mean 89.1 → 95.9, p95 266.7 → 300.0 (119 → 117 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 33.3 → 16.8, mean 64.7 → 51.6, p95 266.6 → 166.7 (75 → 82 intervals)
- Expert 390 × 844 — Median 66.7 → 33.3, mean 103.2 → 73.9, p95 300.0 → 316.7 (121 → 140 intervals)
