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
