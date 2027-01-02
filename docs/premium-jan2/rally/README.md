# Rally

Signed, original and revised from left to right. At both sizes the live court has smaller targets and lives at the upper left. The two bumpers have yet to arrive. The paddle shows its current grip marks. The balls, spin, length of trail and score follow the example run. The cyan and magenta rails, grid and reflected light agree. Target widths and the shrinking paddle follow the actual catch areas.

A thin reflection runs along the inner lip of the scoring panels. The paddle has a white crest and a shaded lower bevel. Three bands of light replace five. The flash contracts sharply and hot fragments travel further than the white ones before they fall. The flare outline is built once. Reduced motion holds the flare steady and leaves out the debris. The win still lights the target that scored.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 16.7 → 16.7, 35.9 → 26.9, 66.7 → 50.0
- [Normal 390 × 844](normal-390.webp) — 33.3 → 33.2, 37.4 → 29.5, 66.7 → 66.6

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 16.7 → 33.3, 28.8 → 29.8, 66.7 → 50.1
- Normal 390 × 844 — 33.4 → 33.3, 46.9 → 41.8, 83.3 → 83.2

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 33.3, mean 28.5 → 31.2, p95 66.7 → 50.1 (140 → 128 intervals)
- Normal 390 × 844 — Median 33.3 → 33.3, mean 34.3 → 40.4, p95 66.7 → 66.7 (116 → 99 intervals)

## Reverse order

The court now includes the stationary unlit targets in its cached painting. Target changes invalidate that image and every impact and pulse still paints live. The draft reports the run with this change. The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 33.3 → 16.7, mean 40.0 → 27.5, p95 100.0 → 50.1 (100 → 146 intervals)
- Normal 390 × 844 — Median 33.2 → 16.7, mean 34.8 → 28.4, p95 83.2 → 50.1 (115 → 141 intervals)
