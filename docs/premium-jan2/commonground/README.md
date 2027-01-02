# Common Ground

Left is the signed After picture. Centre is the previous build. Right is the revised game.

The reference is eight matches into the game, just after a wrong rocket tap. Here the pair has advanced three times and the discs are unlocked. The red ring and lock only appear on a miss. The differences in symbols, rotations and spacing come from the dealt cards. Both screens have the same cream faces, gold rims and woven felt, with the same smaller radius on the short screen. The live ring at the top follows elapsed time.

The rim gains a fine gold layer above its darker base. The enamel casts a sharper shadow in a constant direction, even when a picture is mirrored. A correct tap lights the gold ring from white to amber. A miss stamps the red wash into the disc and lights the top of the lock. Reduced motion goes directly to the settled marks. The existing finish still draws the actual shared symbol to the centre of each disc.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same seeded deal at 4× CPU slowdown, including the driver actions and 1.5 s to settle. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Easy 375 × 667](easy-375.webp) — 16.7 → 16.7, 20.6 → 21.7, 33.4 → 49.9
- [Easy 390 × 844](easy-390.webp) — 16.7 → 16.7, 22.7 → 23.2, 50.0 → 50.1
- [Expert 375 × 667](expert-375.webp) — 16.7 → 16.7, 26.9 → 25.6, 66.8 → 66.7
- [Expert 390 × 844](expert-390.webp) — 16.7 → 16.7, 23.7 → 28.8, 50.1 → 83.2

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 23.8 → 27.1, p95 66.6 → 66.7 (141 → 121 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 22.2 → 27.3, p95 50.0 → 66.7 (147 → 122 intervals)

## Reverse order

The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 25.0 → 34.2, p95 66.6 → 116.7 (130 → 101 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 39.1 → 32.4, p95 133.3 → 133.2 (96 → 109 intervals)

## Rendering cost

Remove the icon filters. Fade the lock by opacity without animating paint colours.
