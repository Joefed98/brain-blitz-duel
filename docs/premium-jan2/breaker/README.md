# Breaker

Signed, before and after from left to right. The two live frames use the same example and winning inputs. Their tick can differ with playback speed. On both screens the wall is fuller than the signed example, the charge hits near the right rail and the paddle turns gold. The live score, capsules, combo lettering, impact and trail positions follow play. The capsule retains the smaller catch width. The hearts, perspective lines and twin neon rails align.

Coloured glass reflects a narrow line along its lower edge. The ball has a stepped white reflection and a second pinpoint on its dark side. Flying fragments now turn edge on as they fall. Their individual directions and mixed colours are computed once per break. Reduced motion keeps the stationary light without the fragments. The three existing endings still use the actual wall.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 33.3 → 33.4, 38.0 → 47.4, 66.7 → 99.9
- [Normal 390 × 844](normal-390.webp) — 33.3 → 33.3, 32.5 → 38.1, 66.7 → 83.3

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 33.3 → 33.3, 71.6 → 42.3, 83.4 → 50.1
- Normal 390 × 844 — 33.4 → 33.3, 37.5 → 36.9, 50.1 → 66.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 33.3 → 16.7, mean 35.7 → 28.1, p95 66.7 → 50.1 (114 → 141 intervals)
- Normal 390 × 844 — Median 33.3 → 33.4, mean 42.1 → 44.1, p95 83.3 → 83.3 (95 → 91 intervals)
