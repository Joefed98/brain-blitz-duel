# Night Shift

The drawing shows a route into the vault. The short and tall samples show the entrance, a different patrol and an unplanned route. The tall sample catches the lights changing. The walls, crate sizes, flashlight angles and camera follow each level.

The narrow white source falls off into a darker gold cone. The open exit casts a clearer cyan light. On capture the sack rises a little and falls beside the thief with the same endpoints and duration.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 50.0 → 33.4, 49.6 → 45.8, 83.3 → 100.0
- [Normal 390 × 844](normal-390.webp) — 50.0 → 50.0, 52.8 → 71.7, 100.0 → 216.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 33.3 → 33.3, mean 37.9 → 40.8, p95 66.7 → 100.0 (105 → 98 intervals)
- Normal 390 × 844 — Median 33.4 → 33.3, mean 38.2 → 38.8, p95 66.7 → 66.7 (106 → 104 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 33.4 → 33.4, mean 43.2 → 44.3, p95 83.3 → 83.4 (91 → 87 intervals)
- Normal 390 × 844 — Median 50.0 → 33.4, mean 61.4 → 38.5, p95 150.0 → 66.7 (66 → 104 intervals)
