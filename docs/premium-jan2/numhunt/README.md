# Ascend

The left picture is from the signed sheet, the middle is the previous build and the right is this pass.

On both screens the Easy deal has the same sixteen discs as the drawing, in different positions, with eight found instead of five. Expert has forty discs in sliding rows, where the drawing scatters them. The lit tracks, arrows and countdown belong to the live deal. The header ring belongs to the app. The larger spaces at the edges in the Expert picture cannot be filled by moving the hit zones.

The ivory and gold faces now have a short reflection inside the upper left bevel. A fine light edge under the numerals keeps the navy ink legible on the orange half. The tighter gold light leaves dark space between neighbours. A found disc presses down and rebounds within two pixels, without a full-face brightness filter. A reshuffle seats the discs in their own spots. The reduced-motion rules suppress both animations. The existing climb into the stack of gold stones is unchanged.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 84.1 → 60.5, 250.0 → 416.6
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 25.7 → 36.5, 83.4 → 99.9
- [Expert 375 × 667](expert-375.webp) — 33.4 → 33.2, 54.4 → 45.2, 150.0 → 133.3
- [Expert 390 × 844](expert-390.webp) — 33.3 → 33.4, 46.1 → 69.9, 116.6 → 216.7

The two builds ran in alternating order at the two widths while checks were running on the same worker. The 375 px means fell and both 390 px means rose. The Easy 375 tail also rose. This comparison does not establish performance parity. The same seed advances at different points during the Expert shuffle because the actual timer runs throughout.

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 24.4 → 24.9, p95 50.0 → 66.7 (135 → 138 intervals)
- Expert 390 × 844 — Median 50.0 → 66.6, mean 66.0 → 71.5, p95 183.3 → 183.3 (142 → 130 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 29.9 → 26.7, p95 100.0 → 83.3 (128 → 128 intervals)
- Expert 390 × 844 — Median 50.0 → 50.0, mean 69.9 → 70.0, p95 183.4 → 216.7 (129 → 139 intervals)
