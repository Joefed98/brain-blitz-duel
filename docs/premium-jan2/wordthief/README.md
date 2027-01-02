# Word Thief

The drawings show CART and LIGHT in the short bank and three more words in the tall one. The fresh deal is still filling the tray, with open wells and an earlier countdown. The bank size, points, slots and available controls follow each level.

The frame catches a narrow silver reflection. The cream faces turn into warm shadow and picked letters have a stronger sky-blue edge. Each arrival drops into its well, touches down a pixel low and settles.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 50.0 → 66.6, 80.6 → 148.2, 283.2 → 1116.6
- [Expert 390 × 844](expert-390.webp) — 150.0 → 158.2, 155.5 → 209.5, 316.7 → 516.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 21.9 → 22.5, p95 33.4 → 50.0 (80 → 77 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 19.1 → 18.8, p95 33.3 → 33.3 (88 → 95 intervals)
