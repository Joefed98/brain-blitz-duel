# Matchmaker

The signed mid-play picture, before and after are side by side in that order.

The Easy picture has cherries, strawberries and ice cream turned up. The live board shows a different deal with a picked carrot and two found pairs. Expert is four times as many cards and the signed frame is further through that deal. The card grid, bolt backs, teal edge, cream stock, gold pair trim and plum cloth align on both screens. A different timer ring reflects the capture time. The narrow backs on Expert need a crisp edge to separate them from the felt.

A thin pink upper edge and dark lower edge give the backs thickness. A bright rim under the bolt seats the badge. The pictures have a single tighter shadow. The turn slows into place and a light travels through the gold trim when a pair is found. The finish still gathers the actual cards into the fan. The foil animation is off under reduced motion.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 31.0 → 25.6, 100.0 → 83.3
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 29.3 → 70.3, 133.3 → 266.7
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 41.9 → 37.7, 166.7 → 183.3
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 32.3 → 47.1, 133.3 → 216.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 26.6 → 25.9, p95 100.0 → 83.3 (305 → 316 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 34.6 → 37.6, p95 150.1 → 183.3 (417 → 389 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 31.1 → 25.8, p95 100.0 → 83.4 (261 → 308 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 34.5 → 41.5, p95 150.0 → 200.1 (437 → 359 intervals)

## Rendering cost

Fade the foil by opacity and use hard badge contacts.
