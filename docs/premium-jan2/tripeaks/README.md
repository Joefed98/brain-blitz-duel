# Summit

The signed illustration on the left catches a parked king and a seven-card run. The live sequence is earlier in the same pattern of peaks. The park, stock count, run length and open cards differ accordingly. The live count and run have the current plain treatment. The width of the stock, waste and covered rows agree at both sizes.

A stronger contrast between the cut edges of the stock gives each sheet thickness. Shade falls away quickly as a card is exposed. The card reaching the waste loses its gold light as it seats. A refused selection moves no further than two pixels and does not lean under reduced motion.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 50.1 → 66.7, 70.2 → 65.0, 116.7 → 100.0
- [Normal 390 × 844](normal-390.webp) — 50.1 → 50.0, 65.3 → 57.7, 133.4 → 83.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 66.6 → 66.7, mean 67.5 → 72.7, p95 150.1 → 166.7 (59 → 55 intervals)
- Normal 390 × 844 — Median 33.4 → 50.1, mean 44.8 → 59.7, p95 83.4 → 116.7 (89 → 67 intervals)

## Reverse order

The loss shadow now calculates its density once per row. Ordinary play skips the shadow calculation entirely. The draft reports the run with this change. The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 50.0 → 49.9, mean 56.4 → 47.8, p95 83.4 → 83.4 (70 → 84 intervals)
- Normal 390 × 844 — Median 33.4 → 33.4, mean 40.9 → 42.6, p95 83.3 → 83.3 (97 → 94 intervals)
