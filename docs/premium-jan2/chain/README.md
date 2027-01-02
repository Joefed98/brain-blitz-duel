# Don’t Break the Chain

The signed round has more links in place and different charm positions and shapes. In both builds the arrows, light and current bead reflect an earlier moment. The Easy and Expert boards have different sequences, spacing and empty links. The dark field, arrow height and brass mountings match.

Light moves up and left across the enamel and a narrow reflection separates the metal loop from the stone. The linked charm lifts slightly and drops back against the setting. The flash on the chain now dies away sooner. The board keeps its existing final wreath. Reduced motion suppresses the lift.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.4 → 50.1, 52.5 → 99.4, 183.2 → 266.7
- [Expert 390 × 844](expert-390.webp) — 33.3 → 33.3, 62.9 → 80.0, 216.8 → 300.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 33.3 → 33.4, mean 41.3 → 68.0, p95 116.6 → 266.7 (52 → 37 intervals)
- Expert 390 × 844 — Median 33.3 → 33.3, mean 59.0 → 52.7, p95 216.6 → 200.0 (39 → 43 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 33.3 → 33.4, mean 54.1 → 64.4, p95 166.6 → 216.6 (45 → 36 intervals)
- Expert 390 × 844 — Median 66.7 → 33.4, mean 113.8 → 76.3, p95 283.4 → 250.0 (23 → 33 intervals)

## Rendering cost

Use opacity for the charm flash and remove the press filter.
