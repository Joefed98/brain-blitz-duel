# Cue Ball

Left is signed. The live example has the same shot list in both builds. The illustration is behind the white while aiming. The example moves to a higher view while balls roll, so the minimap, the amount of cushion showing and the apparent ball sizes vary with shot time. The ball spread, potted strip, active pocket and score reflect the example. No aim or camera transform was changed.

A tighter dark contact patch anchors the balls to the cloth. Light rolls more sharply across the lacquer and more softly across the wood. A potted ball now slows across the shelf before accelerating down the throat in its existing interval. The drawing reuses its axis, quaternion and previous point for each roll. The 2D fallback is unchanged.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 100.0 → 100.1, 120.0 → 125.1, 216.6 → 300.0
- [Normal 390 × 844](normal-390.webp) — 133.2 → 116.6, 134.9 → 130.5, 216.6 → 183.3

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 83.4 → 66.8, 86.7 → 78.0, 133.3 → 116.7
- Normal 390 × 844 — 83.3 → 83.4, 80.7 → 90.4, 116.7 → 133.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 66.6 → 66.6, mean 72.7 → 66.1, p95 116.6 → 100.1 (88 → 96 intervals)
- Normal 390 × 844 — Median 83.3 → 83.3, mean 89.6 → 80.0, p95 133.4 → 133.3 (85 → 81 intervals)
