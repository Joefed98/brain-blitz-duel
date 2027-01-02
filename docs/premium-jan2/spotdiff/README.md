# Double Take

The signed harbour is a different painting from the live market and campsite. The live misses show one used light but the cross has faded and no finds are marked. Expert has a different total. Next picture is present at both heights. The live paintings run edge to edge with a narrow plum divide. Their crops follow the same screen bounds as the harbour.

The paintings stay untouched so a find remains identical in both views. A brass glint arcs around the top left of each find. The rim closes quickly then comes to rest. Still play jumps to its final radius. The three layers of the red cross share one path. The small lights have rounded faces and the spent one casts less spill. The finish still illuminates the scene itself.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 37.9 → 20.3, 83.3 → 33.4
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 23.4 → 19.2, 49.9 → 16.8

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 18.3 → 17.7, p95 16.8 → 33.3 (131 → 133 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 17.4 → 19.1, p95 16.8 → 33.3 (136 → 124 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.2 → 21.8, p95 50.0 → 50.0 (117 → 111 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 32.5 → 21.3, p95 83.3 → 33.4 (79 → 112 intervals)
