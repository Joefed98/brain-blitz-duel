# Hundred Metres

The signed views catch the runner before a hurdle near halfway. The examples are closer to the tape. The short frame shows a fallen hurdle while the tall frame has a different stride and distance. The lights, lane and captain have the correct proportions at both sizes.

The projected shadow loses density faster as the runner rises. The spikes land on a darker contact patch with finer dust trailing behind. The last panel eases a pixel back into place. Hurdle clearance and every running pose are unchanged.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 50.1 → 100.0, 94.9 → 144.1, 283.3 → 533.3
- [Expert 390 × 844](expert-390.webp) — 133.3 → 66.7, 184.4 → 107.8, 500.0 → 316.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 38.3 → 40.4, p95 100.1 → 116.6 (143 → 132 intervals)
- Expert 390 × 844 — Median 33.3 → 33.3, mean 55.1 → 55.8, p95 150.0 → 149.9 (151 → 146 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 29.2 → 39.0, p95 83.3 → 116.7 (185 → 140 intervals)
- Expert 390 × 844 — Median 33.3 → 33.3, mean 52.8 → 51.6, p95 149.9 → 133.3 (153 → 146 intervals)

## Rendering cost

Replace two radial gradients with flat shoe contact ellipses.
