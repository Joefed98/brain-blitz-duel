# True Colours

On the short screen the drawing shows a key and lamp with a partly filled score strip. The sample shows a shell and lamp at the start. At 390 the gallery has a word and two objects, the live card three objects. Their answer tokens and timer follow the deal. The tilted card and gold rim agree.

Light now sweeps from warm wood into a deeper shadow behind the cards. The answer ring lights from a narrower stroke and the last card tips back a fraction before settling.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 66.7 → 83.3, 86.2 → 104.3, 233.3 → 266.7
- [Expert 390 × 844](expert-390.webp) — 50.0 → 91.6, 65.8 → 123.3, 133.3 → 349.9

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 50.0 → 50.0, mean 56.7 → 51.1, p95 99.9 → 100.0 (42 → 47 intervals)
- Expert 390 × 844 — Median 66.7 → 66.6, mean 71.1 → 65.7, p95 150.0 → 116.7 (34 → 36 intervals)
