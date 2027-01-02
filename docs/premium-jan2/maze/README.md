# Labyrinth

From left to right, the signed After column, the previous build and the current build. The deal is identical in the last two pictures.

On Easy the entrance, hedge depths, corridor width and sand colour agree at both widths. The path takes a different turn at the entrance. The rhythm gate is in the lower half, open, rather than across the top passage. Expert in the drawing is deep into a route with three keys. The comparison shows the first section of a different route. The board fills the same area. Hedge shapes, the key positions and the location of the pennant follow the maze. The timer ring follows the recording.

A brighter cyan reflection rounds the low edge of the glass. The outline, radius and hotspot are unchanged. The route now strokes a single path three times instead of rebuilding it for each colour. The previous roll started at the last cell, sometimes a full passage behind the live head. The marble now eases over the last two pixels, sharing that allowance with any knock against a closed gate. Reduced motion paints the occupied cell immediately. Finishing still illuminates the actual route from the entrance.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 20.6 → 26.7, 50.0 → 66.7
- [Easy 390 × 844](easy-390.webp) — 16.8 → 33.3, 41.2 → 38.6, 133.3 → 83.5
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 26.8 → 34.0, 66.7 → 83.4
- [Expert 390 × 844](expert-390.webp) — 49.9 → 50.0, 50.7 → 67.5, 100.0 → 283.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 23.5 → 20.2, p95 50.0 → 33.4 (113 → 132 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 19.8 → 25.1, p95 33.4 → 50.0 (133 → 105 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 19.4 → 24.0, p95 33.4 → 50.0 (134 → 111 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 28.1 → 23.4, p95 66.6 → 50.0 (95 → 113 intervals)

## Rendering cost

Remove two shadow blurs from the garden.
