# Codebreaker

The drawings show earlier games with checked guesses and pencil exclusions. Both samples show the first fresh attempt after free clues. Easy has six colours and five tries. Expert has eight colours and eight tries. The gold current row, note switches and board width stay aligned. The count is unboxed.

Light rolls over a narrower brass lip around each peg, with less haze and a stronger seat shadow. A dropped peg compresses just as it meets the socket and rests at the original centre. Reduced motion skips that animation.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 266.6 → 166.6, 239.7 → 363.3, 683.2 → 1316.7
- [Expert 390 × 844](expert-390.webp) — 391.7 → 474.9, 475.0 → 614.4, 1316.7 → 2133.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 125.0 → 200.0, mean 170.3 → 151.5, p95 450.1 → 300.0 (46 → 45 intervals)
- Expert 390 × 844 — Median 300.0 → 141.7, mean 240.1 → 225.0, p95 649.9 → 649.9 (42 → 44 intervals)
