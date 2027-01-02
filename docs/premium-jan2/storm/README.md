# The Storm

The illustration shows a later wall strike with falling shots and more survivors on screen. The example has a different gap, charge count, opponent positions and warning phase. The rain, blue-black sky and raised keyline around the spark agree at both widths.

The white core now catches light high on its left side. Its dark boundary and radius remain fixed. The three arcs rotate between flickers, with a fixed corona under reduced motion. The ribbon is brighter near the moving spark and fades into four pools of gold light instead of five.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 16.7 → 16.7, 34.5 → 33.8, 83.3 → 99.9
- [Normal 390 × 844](normal-390.webp) — 16.7 → 16.7, 27.2 → 30.6, 66.6 → 66.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 24.0 → 26.5, p95 66.6 → 83.3 (164 → 151 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 23.2 → 23.6, p95 50.0 → 50.1 (169 → 168 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 25.5 → 31.1, p95 66.7 → 66.7 (155 → 129 intervals)
- Normal 390 × 844 — Median 33.3 → 33.3, mean 37.0 → 38.5, p95 83.3 → 83.5 (110 → 104 intervals)

## Frame rate follow-up

Reduced effects omit the background rain and the three decorative lightning arcs around the player. The bright core and direction markers remain.
