# Tessellate

Signed, original and revised, in that order. The live round uses the same tile set before and after.

The Easy illustration has two pieces fitted and Expert has six, with a purple or blue cluster waiting in the holder. The live deal has its first loose piece up for a turn. The gold pegs, join shapes, remaining pieces and board colours depend on that deal. Both live boards start below the shared Pieces count. The drawings place the count in the footer. The live layout keeps the count and Reset control in the current app positions. The tray still fades to black below the loose pieces.

The dark holder has a lit top lip and a brass lower edge. One contact shadow replaces the overlapping box and filter shadows. The holder settles over two pixels as it appears and stays still under reduced motion. Pressing a loose piece shortens its shadow without bleaching its colour. The seams still open across the fitted solution at the end.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 66.7 → 66.7, 104.0 → 117.3, 316.7 → 366.7
- [Easy 390 × 844](easy-390.webp) — 50.1 → 33.3, 88.4 → 117.4, 250.0 → 483.3
- [Expert 375 × 667](expert-375.webp) — 33.4 → 33.3, 183.3 → 127.0, 1099.9 → 466.6
- [Expert 390 × 844](expert-390.webp) — 58.3 → 91.6, 170.0 → 146.2, 1150.0 → 483.4

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 33.3 → 33.4, mean 121.0 → 118.3, p95 416.6 → 333.3 (27 → 21 intervals)
- Expert 390 × 844 — Median 16.7 → 33.4, mean 126.7 → 191.1, p95 483.3 → 716.6 (20 → 15 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 33.4 → 16.7, mean 130.7 → 125.0, p95 533.2 → 550.0 (19 → 22 intervals)
- Expert 390 × 844 — Median 308.3 → 216.7, mean 343.0 → 256.2, p95 999.9 → 750.0 (12 → 16 intervals)

## Rendering cost

Drop the lift filters and sharpen the brass holder.
