# Hit Me

Both drawings catch the right gun firing on 21, with 17 beside it and a plain header. The live runs show an earlier hand at ten points, different occupied lanes and more cards remaining. The score sits in the shared header. The beam is between shots.

A narrower gold shoulder keeps a white line visible in the beam. The muzzle flash is brighter. Dent sparks open from the impact and the larger spray thins as it spreads. The last hand still resolves on the table.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 33.4 → 33.4, 50.0 → 45.5, 150.0 → 100.0
- [Normal 390 × 844](normal-390.webp) — 49.9 → 33.4, 72.7 → 67.8, 350.0 → 400.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 33.3 → 33.3, mean 36.9 → 38.5, p95 83.5 → 83.4 (108 → 104 intervals)
- Normal 390 × 844 — Median 33.2 → 33.3, mean 34.6 → 43.5, p95 66.8 → 83.4 (115 → 92 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 33.3 → 33.3, mean 39.2 → 36.4, p95 100.0 → 83.4 (102 → 110 intervals)
- Normal 390 × 844 — Median 16.7 → 33.3, mean 35.1 → 38.8, p95 66.7 → 100.0 (114 → 103 intervals)

## Rendering cost

Use a solid shield on low-end devices.
