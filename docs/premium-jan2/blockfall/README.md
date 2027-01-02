# Blockzone

Signed, before and after from left to right. The signed frame catches a clear late in the run. The example is building its first stack and shows the landing outline. At 375 the queue is at the right and the hold is at the foot. At 390 both move to the top in the standing layout. The undo mark, shapes and score reflect the live run. The neon side rails and grid spacing agree.

A darker break between the crystal face and lower cut makes the inset centre brighter. The streak draws back to the landing and the flash falls off quickly. Each column is drawn once using a bit mask. Reduced motion keeps the flash without moving streaks. The stack still supplies the clear and the finish.

## Check conflict

The blockfall check passed. The shared retro-overhaul check counted 185 text draws against its zero-text assertion for this game. Commit 0100e51f82 in the base added the HOLD label to the empty reserve. This pass keeps the control label and the assertion intact.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 16.7 → 16.7, 26.7 → 21.6, 50.0 → 50.0
- [Normal 390 × 844](normal-390.webp) — 33.3 → 16.7, 37.0 → 26.6, 83.2 → 66.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 26.0 → 25.9, p95 50.0 → 50.0 (153 → 155 intervals)
- Normal 390 × 844 — Median 16.8 → 16.7, mean 30.1 → 26.4, p95 50.1 → 50.0 (133 → 151 intervals)
