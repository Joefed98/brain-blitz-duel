# Untangle

The drawings show widely spaced knots, one anchor and two crossings. The examples show a different web with more crossings, especially down the tall right side. The live counts sit at the top, leaving undo and reset below. Cord paths and anchors follow the deal.

The pearls now have a small hot centre, deeper shade and a violet reflection from below. A refused move shakes at most two pixels and loses energy quickly. The finish eases the light more gently across the web.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 83.3 → 16.7, 129.1 → 30.3, 250.0 → 100.0
- [Expert 390 × 844](expert-390.webp) — 33.3 → 16.7, 74.5 → 39.3, 266.7 → 133.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 21.0 → 20.4, p95 50.0 → 33.4 (108 → 120 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 23.6 → 26.5, p95 50.0 → 66.6 (141 → 139 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 23.8 → 26.2, p95 66.6 → 50.0 (114 → 96 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 24.5 → 28.9, p95 50.1 → 66.7 (134 → 135 intervals)

## Rendering cost

Reuse the two bead shadows at each pixel ratio.
