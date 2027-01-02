# Free Cell

The signed frame on the left has a long selected column, two open storage slots rimmed in gold and a different move count. Both sizes of the current game include Hint, the plain count and a different arrangement from the example line. Rank size, suit colour, stack width and the bottle green cloth agree.

An empty cell now has a recessed cross. The card arriving home gets a brighter first instant then the glow falls away quickly. Buried cards no longer stack shadows on one another. A refused move shakes at most two pixels and stays put with reduced motion. The loss turn lifts each card by at most two pixels.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 33.3 → 33.4, 39.1 → 45.4, 66.7 → 83.3
- [Normal 390 × 844](normal-390.webp) — 16.7 → 33.3, 27.5 → 37.6, 66.7 → 83.3

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 33.4 → 33.4, 47.6 → 45.3, 83.3 → 83.4
- Normal 390 × 844 — 33.3 → 33.4, 36.0 → 46.3, 66.7 → 100.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 49.9 → 49.9, mean 47.3 → 48.2, p95 83.3 → 83.4 (85 → 83 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 32.0 → 29.5, p95 66.7 → 66.6 (125 → 131 intervals)
