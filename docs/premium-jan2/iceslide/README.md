# Skid

Both live boards show slides and par above the ice. The signed count sits beneath it. The Easy deal is square with dark space around it. Expert fills the available height with a different route. Walls, hazards, the exit, the blue ball and the starting dot all reflect the deal. Controls remain on the original hit targets.

The ball has a cold white-blue reflection, deeper blue sides, a stronger contact patch and less cyan spill. The impact compresses, rebounds and settles more gently in its original interval. The ball artwork can stay mounted while its parent travels. Reduced motion skips the compression. The existing finish still grows through the cracks in the ice.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 66.7 → 16.7, 135.1 → 30.6, 516.7 → 100.0
- [Expert 390 × 844](expert-390.webp) — 66.7 → 16.7, 183.0 → 50.2, 650.0 → 200.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 30.0 → 30.8, p95 100.0 → 116.6 (170 → 181 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 42.4 → 43.1, p95 166.6 → 150.0 (376 → 385 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 30.4 → 34.9, p95 100.0 → 133.4 (185 → 169 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 53.3 → 46.8, p95 216.6 → 200.0 (384 → 383 intervals)
