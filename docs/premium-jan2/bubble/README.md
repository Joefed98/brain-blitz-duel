# Coral Pop

Left is signed. The example has more bubbles across the reef, with different shells, launcher contents and open paths. The dotted line in the illustration is an aim held on screen. Both builds show live shots. The coral, light shafts, rope, brass wheel and sand retain their colours and spacing at both sizes.

The lower edge of the glass reflects a fine blue arc baked into the ball sprite. Popped droplets accelerate upwards while their outward spread slows. The edge, shot path and timing of the pop remain tied to the board. The existing reduced-motion view and sinking treasure finish stay in place.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 16.7 → 16.7, 39.6 → 27.8, 83.4 → 50.1
- [Normal 390 × 844](normal-390.webp) — 16.7 → 16.7, 24.4 → 21.4, 50.0 → 33.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 22.9 → 22.3, p95 50.0 → 33.4 (173 → 178 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 24.2 → 19.9, p95 50.0 → 33.4 (165 → 198 intervals)
