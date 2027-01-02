# Roundabout
Each strip reads signed, before, after. The first panel is from the signed-state sheet in [the December review](../../design/build-sheets-dec-2026/letterwheel/signed-state/). The other panels use the same deals and gestures from `looks-word-b-signed.ts` on the real stage in Chromium.

- Easy at [375 × 667](easy-375.webp) and [390 × 844](easy-390.webp)
- Expert at [375 × 667](expert-375.webp) and [390 × 844](expert-390.webp)

## What differs

At both sizes the Easy board is shorter, with more air above and below it. The signed drawing stretches the wells vertically. Live Easy keeps square cells. Expert fills the same space as the drawing. Both levels omit the mockup's +3 and keep the live shuffle symbol. The square cells and omitted counter are [recorded decisions](../../build-dec-2026/differences/letterwheel.md). The grain, small stars, tile bevels and edge antialiasing differ slightly. The header, grid contents, path, wheel diameter and order of the letters match.

At 375 the live word was smaller than the signed PIL and BRE. The new sizing raises the short word from about 16.5 to 18.7 px while preserving the long-word fit. At 390 it keeps the 20 px cap. In the old press the face moved under stationary lettering. Now the letter, face and brass edge travel together, 2 px down in 45 ms, easing back in 120 ms. Reduced motion keeps only the colour change. The new ivory highlight, engraved type, recessed hub and sharper rim are deliberate material changes. The existing win and loss sequences retain their own paint.

## Frame sampling

Chromium with 4× CPU throttling. On the mounted board, alternate the original and changed CSS in A/B/B/A order. Toggle one disc every ten frames and change five wells between blank and filled every thirty frames. Collect 120 requestAnimationFrame intervals per leg, 240 per version per scene. This isolates paint and motion. Only the browser paint workload is measured.

Median 16.7 ms before and after in all four scenes. Each line below gives the 95th percentile followed by the arithmetic mean in ms.

- Easy 375 × 667 — 33.3 → 33.3, mean 17.8 → 18.4
- Easy 390 × 844 — 16.8 → 16.8, mean 17.6 → 17.5
- Expert 375 × 667 — 50.0 → 50.0, mean 19.9 → 19.9
- Expert 390 × 844 — 66.6 → 50.0, mean 21.2 → 21.0

An earlier experiment moving five filled tiles independently raised frame times. It was removed. The final version moves a single wheel key as a unit and caches the lacquer dial. The 375 Easy mean warrants a longer repeat.

In a repeat with builds paused, the 300-frame press cycle on the same board held a median of 16.7 ms at both widths. At 375 the mean went from 34.7 to 37.1 ms and p95 from 66.8 to 100.1 ms. At 390 the mean went from 34.6 to 35.1 ms and p95 from 116.6 to 100.0 ms. The earlier result did not reliably repeat. The frame-time requirement remains open.

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 27.9 → 29.4, p95 83.3 → 83.4 (160 → 176 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 33.3 → 38.5, p95 116.7 → 150.0 (216 → 219 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 31.9 → 30.0, p95 99.9 → 100.0 (209 → 172 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 42.4 → 47.0, p95 133.4 → 133.4 (207 → 186 intervals)

## Rendering cost

Remove letter shadows and soften fewer surfaces on the wheel.
