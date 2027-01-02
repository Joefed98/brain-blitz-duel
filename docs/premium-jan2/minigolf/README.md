# Crazy Golf

The two drawings show the opening overhead sweep. Both live images show the opening ball at the putter after the sweep. The windmill fills the foreground and the wheel, lamps and sky are visible beyond it. The board projection, shot camera and hole positions stay with the course. The pictures use the opening stance so the putter stays visible. The longer timed runs follow the proof through the holes.

Cool dusk fill falls on the warmer timber. The white ball has a sharper reflection and clearer dimples. Its contact shadow deepens on landing and softens more on a chip. Rolling reuses its axis and last position in the view. The cup and end sweep use the same scene.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 433.3 → 366.6, 604.7 → 459.6, 1566.6 → 1233.3
- [Normal 390 × 844](normal-390.webp) — 299.9 → 400.0, 343.5 → 536.1, 600.0 → 1366.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 100.0 → 100.0, mean 108.6 → 102.6, p95 233.3 → 166.7 (83 → 89 intervals)
- Normal 390 × 844 — Median 100.0 → 100.1, mean 113.8 → 117.3, p95 233.3 → 200.0 (77 → 79 intervals)
