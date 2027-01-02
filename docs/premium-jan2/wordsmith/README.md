# Nucleus

Both sizes show a different central letter, tray, charge levels and target. The signed OCEAN uses five discs, including one with its last charge on Expert. The seeded rings here still have their refill and show no word in the bar. The tighter Easy ring and taller Expert ellipse keep their original positions. The star field and button spacing match.

Light falls from high left across the ivory and catches the gold centre. The orbit sits closer to its shadow. A selected charge seats in its socket and the cyan rim casts a tighter pool of light. Reduced motion skips the seating. The eclipse and the rays still grow from the centre.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 28.2 → 25.8, 83.3 → 66.8
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 38.1 → 27.2, 116.6 → 66.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 19.5 → 21.3, p95 33.3 → 33.4 (233 → 256 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 22.9 → 19.3, p95 50.0 → 33.4 (260 → 212 intervals)
