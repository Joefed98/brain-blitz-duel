# Ball Tracker

At both sizes the lever directions and ball paths vary with the deal. The counter sits directly on the header and the arrow had a broad hot centre. The wood frame, outlet spacing and ball size line up with the reference.

The brass catches a narrow reflection before turning dark underneath, the navy sleeve rolls into shadow sooner and the arrow casts less light. At the finish the rail light spreads as it fades and the ring settles a pixel back onto its seat. The lever angles and ball movement stay on the original paths.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 75.0, 43.0 → 113.2, 116.6 → 266.7
- [Expert 390 × 844](expert-390.webp) — 116.7 → 175.0, 129.0 → 270.1, 450.0 → 800.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 46.4 → 34.6, p95 133.3 → 99.9 (42 → 53 intervals)
- Expert 390 × 844 — Median 91.6 → 16.8, mean 87.2 → 79.2, p95 266.6 → 283.3 (56 → 57 intervals)
