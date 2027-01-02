# Trail

At both sizes the live deal has different stones, coloured regions, progress counts and route. The signed Easy shows 14 at the tip while the live one has 14 in the middle. The taller drawing has 24 at the end, the example 19. The terrain, footer and grid fit.

The numbered stones have a darker cut edge and shorter contact shadow. The end disc concentrates light around its rim. Reaching a stone presses it back into place after a smaller pulse without a brightness filter. Dawn and dusk still rise over the route.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 116.6 → 83.4, 204.2 → 147.9, 833.3 → 499.9
- [Expert 390 × 844](expert-390.webp) — 116.7 → 83.3, 196.4 → 113.2, 633.4 → 350.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.8 → 16.7, mean 46.2 → 37.3, p95 133.4 → 116.7 (136 → 167 intervals)
- Expert 390 × 844 — Median 16.8 → 33.4, mean 54.8 → 70.0, p95 183.4 → 266.7 (203 → 173 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.8, mean 37.4 → 53.2, p95 133.3 → 150.0 (162 → 137 intervals)
- Expert 390 × 844 — Median 16.8 → 33.4, mean 54.2 → 64.9, p95 166.7 → 216.6 (200 → 177 intervals)

## Rendering cost

Keep the tip light and replace soft contact with a hard edge.
