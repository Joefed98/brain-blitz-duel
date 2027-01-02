# Pinball

Left is the revised right side of the signed sheet. Centre and right use the same example deal. Both sizes show one ball rather than the illustrated multiball. The score, lit targets, jackpot, flippers and ramp arrows reflect the current tick. The live table has a reserve count and a row of control hints. The smooth loop, arch, table taper and lane heights match.

The ball now reflects the purple deck between the cool crown and a blue lower rim. The bumpers catch a narrow white highlight. A flipper or bumper strike burns bright then falls off sharply. Target flashes share a fixed set of colours and radii. Reduced motion holds their size fixed and allows them to fade. The original jackpot path still runs out over the table.

The steel and its halo share a per-canvas paint cache. Drawing multiple balls no longer creates a list each frame.


## Slowed Chromium

RequestAnimationFrame intervals while playing the same run at 4× CPU slowdown, using the example deal and its proof inputs for four seconds or longer. The 3D runs wait for at least 60 frame intervals. Each line gives the median, mean and 95th percentile in milliseconds. These runs include the app and test harness on a shared desktop worker.

- [Normal 375 × 667](normal-375.webp) — 16.7 → 16.7, 24.8 → 26.4, 50.0 → 50.0
- [Normal 390 × 844](normal-390.webp) — 16.8 → 16.8, 29.1 → 31.3, 66.6 → 66.6

### Earlier sample

The draft row reports the latest sample. The first run on this worker gave the following median, mean and p95 in ms. The Pinball and Wavefront first runs preceded the cache changes.

- Normal 375 × 667 — 16.8 → 16.7, 27.6 → 28.0, 50.0 → 50.0
- Normal 390 × 844 — 16.7 → 16.8, 23.0 → 32.4, 50.0 → 83.3

## Paired repeat

Chromium at 4× CPU slowdown with no concurrent game checks. Each pair uses the same viewport and play script. The base ran first at 375 and last at 390. Values are frame intervals in milliseconds before → after. The earlier samples above include varying worker load.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 26.7 → 29.8, p95 50.0 → 66.6 (150 → 132 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 23.7 → 28.7, p95 50.0 → 50.1 (168 → 136 intervals)

## Reverse order

Resting flippers share the same vertical reflection. Only the latest gradient is retained, and any angle change updates the span. The branch ran first at 375 and last at 390 under the same 4× slowdown.

- Normal 375 × 667 — Median 16.7 → 16.7, mean 25.0 → 26.3, p95 50.0 → 50.1 (160 → 153 intervals)
- Normal 390 × 844 — Median 16.7 → 16.7, mean 23.9 → 25.2, p95 50.0 → 50.0 (166 → 159 intervals)

## Frame rate follow-up

The reduced-effects path skips the flipper blur and ball halo. The bright solid edge still tracks the flipper.
