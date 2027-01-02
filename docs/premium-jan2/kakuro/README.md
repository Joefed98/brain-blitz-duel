# Kakuro

The Easy deal uses four columns in a shorter grid with no pencil mark. The tall live puzzle has more rows, clues and cells than its drawing. Supply counts and selected digits follow those boards. The felt, diagonal clues, keypad positions and mint run lighting match.

A warm ivory face sits on a darker tile edge. The lit mint tiles keep that edge against a darker centre of felt. The finish turns each lifted tile a little less, settling its angle before it reaches the board.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 33.4 → 50.0, 69.3 → 123.9, 250.0 → 500.0
- [Expert 390 × 844](expert-390.webp) — 50.0 → 100.0, 108.0 → 204.1, 383.3 → 700.0

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 26.4 → 27.1, p95 83.3 → 100.0 (200 → 202 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 40.7 → 41.3, p95 116.7 → 150.0 (324 → 310 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 29.1 → 30.6, p95 83.4 → 83.4 (196 → 202 intervals)
- Expert 390 × 844 — Median 16.7 → 33.2, mean 43.4 → 45.5, p95 166.7 → 150.0 (300 → 305 intervals)

## Rendering cost

Remove the extra tile outlines.
