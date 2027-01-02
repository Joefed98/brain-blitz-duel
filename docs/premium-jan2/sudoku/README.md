# Box Six

The signed left frame has Pencil selected, two candidates and a cage just started. Both builds show the same other deal, with digits already entered and a different cage selected. Easy is square with more space above the board than the signed tall puzzle. Expert has the current Check button between Pencil and Clear. The unboxed cage count and the extra control are shared with current play. These differences apply at both heights.

The paper now has a gentle warm falloff, stronger on the givens. The selected square is honey near its foot and pale at the top. A digit lands like a stamp and gives slightly under pressure. The springing coins still lift from the solved squares. Reduced motion uses the existing static digits.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 36.5 → 35.5, 100.0 → 116.7
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 36.2 → 30.3, 116.6 → 99.9
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 38.1 → 36.2, 116.6 → 116.6
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 38.6 → 42.3, 116.7 → 133.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 32.5 → 40.0, p95 99.9 → 116.7 (265 → 254 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 36.6 → 33.6, p95 133.2 → 100.0 (349 → 342 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 42.3 → 42.5, p95 116.7 → 133.3 (284 → 281 intervals)
- Expert 390 × 844 — Median 16.7 → 33.3, mean 45.2 → 49.0, p95 150.0 → 166.6 (339 → 338 intervals)

## Rendering cost

Use solid honey fills on active and related tiles.
