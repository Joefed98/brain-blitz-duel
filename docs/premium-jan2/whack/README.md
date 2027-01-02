# Bonk

Signed, before and after run from left to right. Compare the three rows of three on Easy and the six rows of six on Expert at both sizes.

The drawing has a score of 86, a two-second colour cue and a different population of hats and hedgehogs. The standing game's score, cue, header ring, positions and raised characters reflect the actual run. The hole spacing, hat sizes, hedge line and ribbon of bulbs agree. The live lawn had stronger stripes and less visible grain. The bottom holes are close to the edge on the short screen.

The stripes recede behind the gophers. Brighter blades and a broken rim light pick out the grass and cut earth. A dim green reflection below the warm catchlight rounds each eye. These details are part of the cached art. A hit now drops the gopher away quickly while the hat carries up, turns and falls. Six sparks travel quickly outwards and then drop under their own weight. Their directions are precomputed. Reduced motion keeps the existing steady ring. The win and loss scenes use the same updated figures.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 21.0 → 37.4, 33.4 → 116.7
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 21.9 → 34.8, 50.0 → 150.0
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 30.5 → 34.1, 66.7 → 66.7
- [Expert 390 × 844](expert-390.webp) — 33.4 → 16.7, 46.9 → 37.6, 116.7 → 116.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.7 → 17.5, p95 33.3 → 16.8 (133 → 154 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 19.2 → 19.2, p95 33.4 → 33.4 (134 → 140 intervals)
