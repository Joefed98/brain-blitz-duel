# Integer Pyramid

Easy and Expert have different stacks, missing stones and tray values. The illustration follows a blue link at 375 and blue and pink at 390. The seeded examples have the same link counts with different endpoints. The live footer sits under the full tray. The sunset and spacing fit both.

The sandstone face catches the light higher up, the green stones have a brighter lip and the sockets have a deeper centre. A placement compresses, rebounds half a pixel and seats without a brightness filter. The finish still lights the completed stones.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 66.6 → 50.0, 116.4 → 77.8, 433.3 → 266.6
- [Expert 390 × 844](expert-390.webp) — 83.4 → 50.0, 128.8 → 73.1, 383.4 → 216.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 32.1 → 33.8, p95 100.0 → 100.0 (111 → 112 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 44.5 → 34.9, p95 133.3 → 116.7 (104 → 108 intervals)
