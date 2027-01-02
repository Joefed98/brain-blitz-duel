# Exact

Read each strip left to right as signed, before, after. The reference comes from the Exact sheet in the December signed pack.

Both sizes keep the brass frame, green glass, six keys, four signs and two action buttons. In Easy the signed board is untouched, with 175 as the target and an empty expression. The seeded build has 61, two used keys and a subtotal of 67. In Expert the signed photo has 787, Par 5, two lit progress lamps and a multiplication. The deal here has 464, Par 4 and an active subtraction. The digits, active sign, progress and key order follow the deal. The live footer leaves slightly more room below Undo and Clear.

The old used keys had the same silhouette and height as unused brass. The new blue steel caps settle 2 px into the keypad, with an inset top shadow and a short lower lip. The current target lamp catches the glass light. The press and release use a short travel with reduced motion disabled. The finish keeps the original flying keys and follows the actual solution.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 37.8 → 27.2, 166.6 → 83.3
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 54.6 → 28.4, 150.0 → 100.0
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 43.1 → 28.3, 150.0 → 66.7
- [Expert 390 × 844](expert-390.webp) — 50.0 → 16.7, 87.1 → 25.9, 283.4 → 66.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.0 → 21.0, p95 33.4 → 50.0 (124 → 116 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 20.1 → 21.9, p95 33.4 → 50.1 (141 → 134 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 20.4 → 22.9, p95 33.5 → 50.1 (122 → 120 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 23.6 → 25.3, p95 66.7 → 50.1 (133 → 127 intervals)

## Frame rate follow-up

Removed the shadow on unused figures and the blur under used keys and lamps. The reduced-effects path skips the press transition.
