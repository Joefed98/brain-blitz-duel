# Three Cups

The signed short screen shows three stationary cups and a four-second dial. The tall drawing has five cups later in the run. The examples catch the opening three cups mid-shuffle before picking, so the dial is absent and the lamp count is different. The proscenium, curtains and stage agree.

The near shadow starts darker and tighter and opens as the cup lifts. The view now calculates each seat once per frame for the cup and its shadow. The two spotlights start with wider spill and meet in a tighter pool of light at the finish. No shuffle path changed.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.4 → 16.7, 50.4 → 36.2, 133.3 → 83.3
- [Expert 390 × 844](expert-390.webp) — 50.0 → 33.4, 77.4 → 54.7, 183.4 → 150.1

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 23.9 → 21.2, p95 50.0 → 49.9 (154 → 173 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 21.6 → 20.3, p95 49.9 → 33.4 (172 → 181 intervals)
