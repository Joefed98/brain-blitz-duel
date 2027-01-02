# Snap

At 375 the drawing has two red cards on Colour and the deal shows two green cards on Number. At 390 the drawing has two sevens. The live sample catches a turn on Number. Streak marks reflect the round. The two card sizes and gold table edge line up.

A warmer pool of light separates the cards from the dark corners. All three rule bars have a bright upper edge. A dealt card rocks a fraction before seating and a miss stays within two pixels of the stack.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 66.6 → 50.0, 93.3 → 67.5, 399.9 → 200.0
- [Expert 390 × 844](expert-390.webp) — 83.3 → 16.7, 136.5 → 75.4, 399.9 → 283.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 27.3 → 19.3, p95 83.4 → 33.3 (102 → 147 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 29.9 → 21.9, p95 99.9 → 66.6 (96 → 130 intervals)
