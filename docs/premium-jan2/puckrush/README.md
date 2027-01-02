# Puck Rush

The signed illustration fills more of the lower screen with the stick. The live stick, keeper and puck are smaller at both heights because the collision circles are smaller. The view keeps the control projection, near rail and cabinet front. The score, number of lamps, pillar layout and rail flash follow the played deal.

The ribbon across the blue glass flares close to the puck and falls quickly towards the tail. It uses the original hot and cool colours, now prepared once. Each amber score lamp now carries its reflection up and down with its light instead of switching the pink reflection on at full strength. The original 2D view stays available.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 450.0 → 633.4, 496.6 → 786.2, 800.0 → 1766.6
- [Normal 390 × 844](normal-390.webp) — 716.6 → 800.0, 730.0 → 835.2, 1083.3 → 1433.2

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 233.3 → 216.7, 241.2 → 226.7, 300.0 → 283.3
- Normal 390 × 844 — 266.6 → 283.3, 266.2 → 288.9, 316.7 → 366.8
