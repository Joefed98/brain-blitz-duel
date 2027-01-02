# Regions

Left is signed. Both builds show the same different puzzle. Easy is square with a visible move count and more background above and below the grid. The signed puzzle has a taller grid. Expert fills more of the available height. The numbers, join badges, completed outlines and selected size depend on the puzzle. The control spacing and gold trim agree at both widths.

The outlines on the ground are quieter. Each block catches the light at its upper left, shading down to the ledge. Only a newly written digit seats into the block. Printed clues stay fixed and reduced motion skips the press. The existing finish still follows the connected regions.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 50.0 → 16.7, 112.7 → 71.8, 433.3 → 316.6
- [Easy 390 × 844](easy-390.webp) — 33.2 → 16.7, 129.2 → 61.8, 816.6 → 300.0
- [Expert 375 × 667](expert-375.webp) — 50.0 → 66.7, 151.9 → 212.7, 683.3 → 799.9
- [Expert 390 × 844](expert-390.webp) — 83.3 → 83.3, 237.9 → 241.4, 850.0 → 1016.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 62.0 → 67.9, p95 316.6 → 333.3 (119 → 126 intervals)
- Expert 390 × 844 — Median 33.3 → 50.0, mean 130.1 → 142.7, p95 533.4 → 566.7 (133 → 133 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 65.5 → 71.2, p95 300.0 → 333.3 (116 → 115 intervals)
- Expert 390 × 844 — Median 33.4 → 50.0, mean 159.9 → 156.9, p95 649.9 → 633.3 (140 → 139 intervals)

## Rendering cost

Remove a highlight layer and sharpen key and gate shadows.
