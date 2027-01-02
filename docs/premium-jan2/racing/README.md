# Apex

The signed Ridge comparison shows the tunnel fork on lap two. The live example begins at the gantry on lap one. Its lamps, speed, track markings, boost control and horizon differ at both widths. The tyres and suspension were hard to distinguish against the tarmac.

A softer dark tone separates the rubber from carbon. The tread now picks up more sky light and the default red has a brighter lacquer finish. Contact smoke begins tighter at the tyres. At low speed the renderer skips ten invisible wake projections. The chase camera, track and car envelope remain unchanged. The flat fallback keeps its original motion.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 366.6 → 450.0, 438.5 → 554.3, 716.7 → 1050.0
- [Normal 390 × 844](normal-390.webp) — 491.6 → 433.3, 482.8 → 510.1, 733.3 → 1083.3

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 166.6 → 183.3, 174.9 → 198.3, 283.4 → 366.7
- Normal 390 × 844 — 399.9 → 191.7, 441.6 → 196.3, 633.3 → 283.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 150.1 → 133.3, mean 165.7 → 136.5, p95 266.6 → 200.0 (71 → 74 intervals)
- Normal 390 × 844 — Median 183.4 → 183.4, mean 192.5 → 187.9, p95 283.3 → 266.6 (71 → 69 intervals)
