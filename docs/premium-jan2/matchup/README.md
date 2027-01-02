# Gemstone

The left illustration shows a line selected next to a bomb and several obstructed corners. The example shows a different feed, targets, chests, ice and gem selection. The tray height and jewel sizes vary with the deal and available space. The faceted cuts, colour key and amethyst frame agree at both heights.

The coloured light under a stone is strongest just at the point of contact. The rebound after a clear now stays within two pixels even on a full column fall. Large and small cascades retain the original interval and disappear in the same order. Reduced motion skips the rebound.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 16.7 → 16.7, 23.4 → 19.9, 50.0 → 33.4
- [Normal 390 × 844](normal-390.webp) — 16.7 → 16.7, 29.8 → 27.0, 66.6 → 83.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 18.8 → 18.1, p95 33.3 → 33.3 (213 → 220 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 18.5 → 19.3, p95 33.3 → 33.3 (214 → 209 intervals)
