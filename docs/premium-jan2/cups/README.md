# Three Cups

The signed short screen shows three stationary cups and a four-second dial. The tall drawing has five cups later in the run. The examples catch the opening three cups mid-shuffle before picking, so the dial is absent and the lamp count is different. The proscenium, curtains and stage agree.

The near shadow starts darker and tighter and opens as the cup lifts. The view now calculates each seat once per frame for the cup and its shadow. The two spotlights start with wider spill and meet in a tighter pool of light at the finish. No shuffle path changed.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.4 → 16.7, 50.4 → 36.2, 133.3 → 83.3
- [Expert 390 × 844](expert-390.webp) — 50.0 → 33.4, 77.4 → 54.7, 183.4 → 150.1
