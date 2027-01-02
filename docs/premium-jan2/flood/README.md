# Colour Flood

Signed, before and after from left to right. Easy is a square in this live deal at both heights. The signed grid is taller, with less visible ground. Expert has different barriers, paint locks and par. Those follow the deal. The paint wells and their spacing agree. The live counter uses the current white lettering.

The patchwork behind Easy is now much fainter. The dark lip of the tray catches a sliver of light. A narrower reflection picks out the top of each moulded region. A reflected colour at its foot softens the join with the tray. Fresh paint loses its white flash quickly so the actual colour shows through. The last pour still spreads from the meeting point.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 62.2 → 50.0, 300.1 → 166.7
- [Easy 390 × 844](easy-390.webp) — 25.0 → 16.7, 73.9 → 51.8, 316.7 → 266.8
- [Expert 375 × 667](expert-375.webp) — 33.4 → 16.7, 96.2 → 60.6, 433.3 → 233.3
- [Expert 390 × 844](expert-390.webp) — 33.3 → 16.8, 90.4 → 73.0, 300.0 → 416.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 43.8 → 48.5, p95 133.4 → 183.3 (67 → 66 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 65.2 → 62.9, p95 200.0 → 200.0 (144 → 141 intervals)
