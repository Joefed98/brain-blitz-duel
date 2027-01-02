# Swapword

Each strip reads signed, before, after. Both builds use the December Word A boards and hold the second tile. The reference is the matching crop of the print shop sheet in the signed pack.

- Midgame at [375 × 667](swapword-mid-375x667.webp) and [390 × 844](swapword-mid-390x844.webp)
- Expert at [375 × 667](swapword-expert-mid-375x667.webp) and [390 × 844](swapword-expert-mid-390x844.webp)

## What differs

At both sizes and both levels the green ribbing has a different grain. The live counter has a small divider. The arrows follow the same corners but the mark at the destination was buried in a larger white-green glow. The live tiles have a slightly darker, deeper foot and sharper reflection. The same words, swaps left, crossings and positions are shown. The app leaves the control clearance at the bottom. The live board does not stretch to fill an Easy deal with square cells.

The selection now uses a narrow mint edge and a short shadow in place of two blur filters. Gold enamel catches a diagonal highlight. The dragged tile's original face fades into the socket as the duplicate lifts. The arrow tip settles through 2 px. Reduced motion omits both moves. The end plates and exchange path stay as before.

## Timing

Chromium at 4× CPU slowdown. The first gesture captures were too short for reliable tail measurements (30 to 49 frames, including the server harness). In a separate paint test on the same Expert board, alternate original, changed, changed, original CSS and toggle the selected and lifted states every ten frames. Sample 300 requestAnimationFrame intervals per version at each size. This measures the tile states in isolation, excluding the swap solver and the moving pointer.

- 375 × 667 — median 16.7 → 16.7 ms, mean 36.2 → 24.8 ms, p95 133.4 → 66.6 ms
- 390 × 844 — median 16.7 → 16.7 ms, mean 48.8 → 35.9 ms, p95 183.3 → 116.6 ms

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 32.4 → 37.3, p95 83.4 → 116.6 (226 → 195 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 35.3 → 40.9, p95 116.6 → 133.4 (203 → 171 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 35.2 → 42.9, p95 116.6 → 133.2 (203 → 192 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 56.6 → 59.5, p95 183.4 → 216.7 (198 → 183 intervals)

## Frame rate follow-up

Combined the enamel glint with the main gradient. Removed the extra socket gradient, ink shadow and blurred selection glow. The reduced-effects path omits the lift fade and arrow animation.

## Before reusing the artwork

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build (22b27077ca). Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 41.9 → 42.1 → 44.6
- Median — 16.7 → 16.7 → 16.7
- 95th percentile — 150.0 → 149.9 → 150.0
- Compared with the original, the combined build was slower in 8 of 12 pairs. Mean paired difference when the combined build ran first +1.2 ms, when it ran second +4.2 ms.
- Compared with the frame-rate branch, the combined build was slower in 7 of 12 pairs. Mean paired difference when the combined build ran first +2.6 ms, when it ran second +2.3 ms.

### 375 × 667

- Mean — 37.1 → 35.1 → 41.6
- Intervals — 1240 → 1262 → 1192
- Original run means — 33.8, 29.3, 52.5, 37.3, 35.7, 36.3
- Frame-rate branch run means — 29.8, 35.1, 41.8, 36.0, 33.8, 35.5
- Combined run means — 36.8, 52.0, 33.9, 42.2, 48.2, 37.9

### 390 × 844

- Mean — 47.1 → 50.1 → 47.8
- Intervals — 1147 → 1107 → 1106
- Original run means — 50.8, 38.8, 48.3, 58.9, 37.8, 50.5
- Frame-rate branch run means — 43.3, 46.9, 45.6, 55.0, 54.0, 56.9
- Combined run means — 41.7, 52.7, 42.8, 70.4, 44.8, 39.0

The board now reuses its lettering and sockets when the pointer moves within the same highlight. Only the loose letter translates. Pointer handling stays on the outer board.

## Six orders

Each line reads original build (a6bbe3823f), frame-rate branch alone (c6801b255b), then combined build with the rendering reuse above. Slowed Chromium at 4× and DPR 1. Each build took every position twice at each size, running the same script. All six permutations are included. The table pools the sampled frame intervals in milliseconds. No phone measurements.

- Pooled mean — 38.9 → 43.9 → 32.8
- Median — 16.7 → 16.7 → 16.7
- 95th percentile — 133.3 → 150.1 → 116.7
- Compared with the original, the combined build was slower in 3 of 12 pairs. Mean paired difference when the combined build ran first -4.3 ms, when it ran second -8.4 ms.
- Compared with the frame-rate branch, the combined build was slower in 3 of 12 pairs. Mean paired difference when the combined build ran first -16.2 ms, when it ran second -9.9 ms.

### 375 × 667

- Mean — 35.1 → 35.3 → 29.0
- Intervals — 1308 → 1262 → 1333
- Original run means — 37.2, 30.4, 29.4, 42.1, 28.9, 44.1
- Frame-rate branch run means — 43.1, 29.0, 26.9, 26.6, 57.7, 36.6
- Combined run means — 27.4, 31.7, 27.4, 29.3, 25.5, 33.1

### 390 × 844

- Mean — 42.9 → 54.5 → 37.0
- Intervals — 1232 → 1032 → 1215
- Original run means — 46.6, 34.6, 45.6, 33.0, 47.4, 53.3
- Frame-rate branch run means — 50.8, 46.6, 59.1, 42.7, 66.1, 67.9
- Combined run means — 37.2, 39.7, 31.1, 34.9, 39.9, 39.2
