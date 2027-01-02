# Topsy-Turvy

The signed Easy and Expert boards face a different direction and have different walls, marbles and cups. The live tilt count and par are above the arrow, which is smaller. Expert shows two edge switches. The example has a central bar. The current game controls, bottom indicators and square play area stay in their current positions at both sizes.

The glass marbles catch a stronger high light and deepen into violet shade. Tighter shadows separate the stone and draw attention back to the cups. A pocketed marble gives a short flash with a longer tail. The ripple from the finish hop expands fast then slows. The still path, trajectories and pocket times are unchanged.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 116.6 → 16.8, 194.5 → 65.6, 633.3 → 216.6
- [Expert 390 × 844](expert-390.webp) — 116.7 → 33.4, 232.4 → 77.2, 949.9 → 266.5

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 38.9 → 42.3, p95 116.7 → 150.0 (206 → 195 intervals)
- Expert 390 × 844 — Median 33.4 → 33.2, mean 65.0 → 64.1, p95 233.2 → 233.3 (299 → 296 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.8 → 16.7, mean 47.0 → 46.3, p95 166.6 → 199.9 (194 → 204 intervals)
- Expert 390 × 844 — Median 33.3 → 25.1, mean 64.3 → 74.1, p95 233.3 → 283.2 (306 → 298 intervals)

## Rendering cost

Use offset contact shapes without shadow blur.
