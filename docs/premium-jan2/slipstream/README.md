# Slipstream

The signed straight has four riders ahead, a bell and strong shadows. The example is on the banking, overtaking. The rider in front of the camera fades, the horizon tilts with the bank and the energy bar, score and slipstream depend on the race. The camera, distance and angle of lean remain tied to the live positions.

The navy bike has a sharper reflection than the knitted suits. The slipstream has a brighter leading thread and falls away smoothly at its far end. The wake reuses its buffers without creating two-element arrays at every sample. Rivals skip a material traversal when their opacity is unchanged. Reduced motion keeps its existing separate view.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 599.9 → 733.3, 748.1 → 810.0, 1516.6 → 1516.7
- [Normal 390 × 844](normal-390.webp) — 816.6 → 616.7, 935.1 → 732.0, 1833.2 → 2150.0

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 166.7 → 166.7, 179.7 → 181.0, 333.2 → 366.6
- Normal 390 × 844 — 183.4 → 199.9, 200.0 → 196.6, 250.1 → 250.0

The repeat at 390 reached the results screen while collecting software-rendered frames. The 390 strip shows the earlier play sample. The repeat timing includes that transition.

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 133.4 → 166.6, mean 146.4 → 168.1, p95 233.3 → 233.5 (79 → 71 intervals)
- Normal 390 × 844 — Median 150.1 → 166.6, mean 165.2 → 180.7, p95 216.8 → 333.3 (79 → 71 intervals)

## Reverse order

Rivals build both poses only during a transition. A seated rider skips the unused sprint pose and a standing rider skips the unused seated pose. The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 133.4 → 150.0, mean 150.2 → 162.7, p95 233.3 → 266.6 (77 → 72 intervals)
- Normal 390 × 844 — Median 150.0 → 166.7, mean 158.4 → 176.7, p95 216.7 → 266.6 (75 → 76 intervals)

## Frame rate follow-up

Draw the wake in one pass. Reduced effects use 12 segments per ribbon instead of 24.
