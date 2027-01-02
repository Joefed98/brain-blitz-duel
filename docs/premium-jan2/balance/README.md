# Counterweight

Read each strip left to right as signed, before, after. The reference comes from the December Counterweight sheet.

On both screens the built moves and Par were white with a dark fuzzy outline. The picture uses dark ink. The new count uses the plum from the base of the same sunset. The live Par stays bold for legibility. The mockup's Easy beams have different weights, different totals and opposing slopes. The live board shows a 24 to 27 split, so the upper slope is gentler. Expert also has different hanging positions and values. Those differences follow the dealt board. The rack, counters, sunset, beam count and hook spacing match. The lower stand sits at the bottom edge on the short screen.

The beam eases into its angle with less overshoot. A newly hung weight used to move down from 16 px above the peg and swing five degrees. It now seats from 2 px above with a small damped rotation. The controls, beam calculations and finish sequence are unchanged.

The earlier build note calls for a white count throughout the catalogue. Here the explicit request to match the signed picture takes precedence. Previously each placement also recreated the paint definitions and unchanged weight, chain and shadow elements. These parts now reuse the drawing while their inputs stay the same.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 30.7 → 38.0, 100.0 → 116.6
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 31.9 → 26.0, 133.3 → 100.1
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 62.8 → 56.8, 249.9 → 233.4
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 49.3 → 52.6, 233.4 → 216.6

These final samples alternate two builds of the same local browser harness, one from a6bbe3823f and one with the changes. The old build ran first at 375 and second at 390. The PR combines the recorded frame intervals across the four scenes. Each strip shows a different deal from the signed illustration, with the same deal before and after.

The median is steady. The 95th percentile improved on three of four boards, but Easy 375 and Expert 390 had slower means. Performance remains open.

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 25.4 → 29.1, p95 83.3 → 116.6 (118 → 110 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 46.0 → 45.5, p95 233.3 → 183.3 (137 → 146 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 27.4 → 30.1, p95 100.0 → 99.9 (120 → 118 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 61.5 → 47.9, p95 283.2 → 200.0 (128 → 144 intervals)
