# Strikeout

Each strip reads signed, before, after. Both builds use the December Word A scenes and their letter guesses, selection and share gestures. The reference is the corresponding crop of `strikeout/look/sheet.png` from the signed pack.

- Easy at [375 × 667](easy-375.webp) and [390 × 844](easy-390.webp)
- Expert at [375 × 667](expert-375.webp) and [390 × 844](expert-390.webp)

## What differs

Across both sizes and both levels, the live screen reserves the app's bottom clearance. The keyboard sits a little higher and the last row has more space below. The signed Cancel has a fine steel outline missing from the live button. The spent letters sit on raised navy keys even after the slash lands. The signed and built pips have flat faces. The live cream and mint tiles have slightly different edge highlights. The board, guesses, number of pips, active word, keyboard order and selected T match.

Keep the bottom clearance. Restore the Cancel outline inside the button. Cut spent keys into the keyboard, with a dark upper edge and a narrow reflected line below. Draw each new strike from the bottom left. Carry the light from the selected row marker into the blue recess, turn the vowel dots and remaining strikes into small indicator lamps and sink the exhausted lamps. The selection marker extends from its centre and settles. Reduced motion keeps the final mark and lamp states. The existing flip sequence and loss shutters keep their own timing.

## Slowed Chromium

RequestAnimationFrame intervals in ms, CPU throttled 4×, from the first scripted guess through the shared T and settling time. Includes React and the harness's move validation. Intervals are long and variable on this worker. Each line gives mean, median and 95th percentile before → after.

- Easy 375 × 667 — 73.0 → 64.8, 33.3 → 33.3, 283.4 → 200.0
- Easy 390 × 844 — 92.6 → 73.5, 33.2 → 33.4, 299.9 → 250.0
- Expert 375 × 667 — 86.0 → 81.2, 49.9 → 33.4, 283.3 → 283.3
- Expert 390 × 844 — 86.4 → 80.6, 33.3 → 49.9, 299.9 → 283.3

The longer median on Expert 390 is unresolved in this pass. These are desktop browser measurements only.

A second test isolated just the selected row, strikes lamp and spent key paint. In the mounted Expert scene, toggle those states every ten frames and alternate before, after, after, before. Across 300 intervals per version the median held at 16.7 ms. At 375 px the mean went from 50.7 to 37.7 ms and p95 from 166.7 to 116.7 ms. At 390 px the mean went from 64.0 to 55.7 ms and p95 from 266.7 to 183.4 ms. The separate gesture result above still stands.

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Easy 375 × 667 — Median 16.7 → 16.7, mean 38.4 → 35.5, p95 133.3 → 116.6 (245 → 259 intervals)
- Expert 390 × 844 — Median 16.7 → 16.7, mean 30.2 → 29.6, p95 83.4 → 83.4 (316 → 337 intervals)
