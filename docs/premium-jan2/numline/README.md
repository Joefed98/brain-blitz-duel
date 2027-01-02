# Ballpark

Read each strip left to right as signed, before, after. The reference comes from the December Ballpark sheet.

Both sizes have the same brushed ruler and orange thumb. The Easy drawing shows 6.5, the deal shows 6 + 1. Expert has a fraction and a negative lower bound in the picture, an exponent and zero lower bound in the deal. Pin positions and the expression change with the question. The live second badge has a coral ring after a missed name choice. The live round asks for a name between placements. That step is absent in the signed art. Place keeps the app's bottom clearance.

The orange marker has a new curved reflection. The handle casts a compact contact shadow instead of a blurred rectangle. The current lamp catches the same light. New pins seat horizontally over 2 px, replacing the 14 px entrance, and keep their exact vertical value. Reduced motion shows the settled pins. The gold band and reveal retain their original timing.

The ruler now retains its paint definitions between placements and drags while the ruler dimensions stay the same.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 35.3 → 29.3, 83.4 → 83.3
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 26.0 → 24.0, 83.3 → 66.7
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 30.3 → 23.6, 99.9 → 66.7
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 33.2 → 24.8, 100.0 → 83.3

These final samples alternate two builds of the same local browser harness, one from a6bbe3823f and one with the changes. The old build ran first at 375 and second at 390. The PR combines the recorded frame intervals across the four scenes. Each strip shows a different deal from the signed illustration, with the same deal before and after.

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 31.2 → 26.9, p95 133.3 → 66.6 (140 → 153 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 27.4 → 31.5, p95 66.7 → 100.0 (146 → 137 intervals)
