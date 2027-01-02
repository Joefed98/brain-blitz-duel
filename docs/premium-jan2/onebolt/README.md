# One Bolt

The December gallery has one tall reference. Both strips use it. It shows a blue hall, cyan links and a live bolt at 38. The later signed direction specifies steel and electric yellow. Both example frames show fewer wired robots, a different layout, charge, sockets and a broken pane. The short view crops the foot.

The strike collar has a sharper edge and the sparks overtake it. The broken glass now loses sideways speed and drops under its own weight. The finish throws sparks from a tighter point. The robots, posts and line stay on the sim.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 50.0 → 49.9, 68.1 → 59.1, 233.3 → 116.7
- [Normal 390 × 844](normal-390.webp) — 50.1 → 50.0, 59.8 → 56.3, 100.0 → 83.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 33.4 → 33.4, mean 44.0 → 43.8, p95 66.8 → 66.8 (91 → 91 intervals)
- Normal 390 × 844 — Median 50.0 → 33.5, mean 50.0 → 47.3, p95 83.3 → 66.7 (80 → 85 intervals)
