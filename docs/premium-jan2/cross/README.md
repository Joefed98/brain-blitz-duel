# Spacewalk

At both heights the gallery shows a mid-crossing player on a freight platform. The recorded normal crossing starts closer to home with different traffic, destinations and points. The live hearts sit above the lanes. The app icon and cargo markers follow the current revision.

The ship exhaust spreads into the dark lanes. Bays light from a smaller point and the arrival flash is tighter. A traffic impact sends out short and long rays with a concentrated white centre. The three rings share one expansion curve.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 116.7 → 50.0, 212.7 → 55.7, 450.0 → 100.1
- [Normal 390 × 844](normal-390.webp) — 100.0 → 133.4, 129.6 → 143.5, 366.6 → 300.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 33.3 → 33.3, mean 30.2 → 36.2, p95 50.1 → 66.8 (131 → 110 intervals)
- Normal 390 × 844 — Median 33.3 → 33.4, mean 33.6 → 38.5, p95 66.6 → 66.7 (118 → 103 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 33.4 → 49.9, mean 43.5 → 53.3, p95 83.3 → 100.0 (92 → 75 intervals)
- Normal 390 × 844 — Median 50.0 → 33.4, mean 58.3 → 50.6, p95 100.0 → 116.6 (68 → 79 intervals)

## Rendering cost

Skip exhaust spill and extra dock and hit halos on low-end devices.
