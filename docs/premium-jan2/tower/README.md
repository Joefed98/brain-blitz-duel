# Hanoi

On Easy and Expert the playing boards differ from the illustration in the stack, ring colours, current move and par. The live count is unboxed and the icon follows the current game tile. The brass posts, star, wooden base, sky and button positions match at both heights.

The reflection tapers at the ends, and a sharp bottom edge meets a shorter shadow under each lacquered disc. Held discs bob by two pixels. The drop lands, rebounds a fraction and settles in the same time, with no ten-pixel jump. Reduced motion skips it. The sunrise still opens behind the finished stack.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 46.9 → 38.1, 183.3 → 133.3
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 74.2 → 35.4, 216.7 → 133.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 28.2 → 27.4, p95 83.4 → 99.9 (357 → 354 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 30.5 → 30.8, p95 116.6 → 100.0 (981 → 986 intervals)
