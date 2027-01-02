# Trio

Compare the December illustration on the left, the old board in the centre and the updated board on the right.

On the two screen sizes the live count and extra sockets sit above the grid. The illustrations put them at the foot. The current controls and count keep their positions. The signed and played cards show different triples, including different colours and fill patterns. The illustration's selection is in a different slot. The felt, ivory tile depth, marks and spacing agree across both sizes.

A narrow diagonal reflection on the ivory replaces soft filters under every mark. Holding a tile seats its edge against the felt. Replacements land over two pixels and settle back, and a wrong trio recoils within the same allowance. The reduced-motion selector now takes precedence over the animation on new and wrong tiles. The final gold-edged wave still uses the last two trios.

The card marks also reuse their rendered shapes while the same cards remain on the table.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.8 → 16.7, 44.5 → 27.5, 133.3 → 99.9
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 54.5 → 29.2, 183.3 → 99.9
- [Expert 375 × 667](expert-375.webp) — 33.3 → 16.7, 55.9 → 28.9, 183.3 → 100.0
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 38.5 → 26.4, 133.3 → 66.7

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 31.0 → 24.0, p95 83.4 → 66.6 (169 → 167 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 34.4 → 31.6, p95 100.0 → 100.0 (225 → 235 intervals)
