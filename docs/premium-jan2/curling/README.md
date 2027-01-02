# Curl Champ

The drawing shows the thrower. Both builds follow a different end. The 375 frames catch the sweep. At 390 the revised build is between throws, so the sweeper has left the frame. That accounts for the ice framing, the sweeper in place of the thrower, the advice, score, target map, missing throw controls and changing house size. The camera and stones stay on their live paths on both screens.

Long pale crystals now break up the fine grey grain of the granite. A sharper reflection on the lacquer and lighter gold distinguish the handle from the body. The counting light rises quickly then settles during the win. Its regular pulse is quieter. The renderer reuses the dim colour instead of creating one per stone per frame. The 2D fallback stays as drawn.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 116.7 → 108.4, 127.2 → 124.6, 166.7 → 166.7
- [Normal 390 × 844](normal-390.webp) — 133.4 → 133.3, 194.3 → 194.9, 583.3 → 666.6

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The draft row pools the intervals from both sizes. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 91.7 → 99.9, mean 103.6 → 107.5, p95 133.3 → 133.4 (84 → 80 intervals)
- Normal 390 × 844 — Median 100.1 → 100.1, mean 127.7 → 120.5, p95 233.4 → 166.6 (80 → 73 intervals)
