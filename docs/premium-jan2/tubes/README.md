# Polypotions

The two builds and the example show different levels of liquid, colours, lock positions and pours. Expert has more exposed glass in the illustration. Both screen sizes have the current unboxed count and the same arrangement of shelves and buttons as the signed art.

The exposed liquid catches a small reflection at the curved surface. Light dies away sooner inside each layer. A tighter pool of light shows which glass is selected without obscuring the colour. Corking now seats the stopper and bounces it back within two pixels. Reduced motion skips that movement. The shelf still lights beneath the sealed bottles at the finish.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.8 → 16.7, 57.1 → 35.7, 149.9 → 100.0
- [Expert 390 × 844](expert-390.webp) — 66.6 → 16.7, 96.7 → 46.7, 283.3 → 149.9

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 25.1 → 34.7, p95 66.6 → 100.0 (248 → 201 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 35.1 → 42.6, p95 100.0 → 133.4 (533 → 526 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 25.9 → 25.9, p95 66.7 → 66.6 (237 → 237 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 33.5 → 33.7, p95 100.0 → 100.0 (564 → 550 intervals)

## Rendering cost

Remove a radial pass and the blurred rim from the glass.
