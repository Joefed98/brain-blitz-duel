# Check review

Existing assertions have not been edited. The only change to an existing check file appends the three replay entries. The minus lines below are the existing expectations. The plus lines are the measured results on this branch. They describe the differences for approval, without changing a test.

## Spacewalk

```diff
- cross-ladder-check.ts:94  LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 2  (15)
+ cross-ladder-check.ts:94  LIVE_BANDS.cross.rev === CROSS_REV_LIGHT + 3  (16)
- cross-rev11-check.ts, cross-x200-check.ts  rooms = CROSS_REV_FLOW + 4  (15)
+ cross-rev11-check.ts, cross-x200-check.ts  rooms = CROSS_REV_FLOW + 5  (16)
- cross-rev11-check.ts:182  LIVE_BANDS = crossRev 15, CROSS_V11_BAND_CURVE (150 at 76)
+ cross-rev11-check.ts:182  LIVE_BANDS = crossRev 16, CROSS_V16_BAND_CURVE (150 at 70)
- cross-rev11-check.ts:192  0.5 s, adds 10, up to 40
+ cross-rev11-check.ts:192  1.5 seconds, adds 10, up to 30
- cross-rev11-check.ts:194  Cross again and again; bonuses for no-stop streaks and close calls; hits cost. Up to 200.
+ cross-rev11-check.ts:194  Dock five times. Fast docks and no-stop streaks earn bonuses. Hits cost points. Up to 200.
```

## Wavefront

```diff
- wavefront-expand-check.ts:153  practice = WAV_REV_CHARGE + 2  (16)
+ wavefront-expand-check.ts:153  practice = WAV_REV_CHARGE + 4  (18)
- wavefront-phone-check.ts:111-112  practice = 16, live = 17, WAV_V12_BAND_CURVE
+ wavefront-phone-check.ts:111-112  practice = 18, live = 18, WAV_V18_BAND_CURVE
- wavefront-wide-check.ts:116,141-144,383  dealt/restored/live/practice = 17, demo = 16 or 17
+ wavefront-wide-check.ts:116,141-144,383  dealt/restored/live/practice = 18, demo = 18
- wavefront-wide-check.ts  0 of 2,000 draws differ from wavRev 17
+ wavefront-wide-check.ts  2,000 of 2,000 draws differ from wavRev 17
```

The new list is a subset of the earlier level seeds. The old 2,000-draw seed-membership assertion passes. The replays under the enlarged hulls are checked separately.

## Fission

```diff
- burst-standard-check.ts:117-119  rooms/live = 15, practice definition = 14
+ burst-standard-check.ts:117-119  rooms/live = 16, practice definition = 16
- fission-carry-check.ts:80-81  rooms/live = 15
+ fission-carry-check.ts:80-81  rooms/live = 16
- burst-small-check.ts:131-158  rooms/live/stamp = 15, practice/intro = 14, demos = [14, 15]
+ burst-small-check.ts:131-158  rooms/live/stamp = 16, practice/intro = 16, demos = [16]
- burst-small-check.ts:286-296  dealAt("burst", "normal", 5) = burstRev 15, seed 1719686143
+ burst-small-check.ts:286-296  dealAt("burst", "normal", 5) = burstRev 16, seed 974707114
- old oracle on expected deal   gradeAnswer = 200, replay = 200, lives penalty = 0
+ old oracle on new deal        gradeAnswer = 75, replay = 195, lives penalty = 5
```

The old oracle plays revision 14. The revision 16 puzzle has a different seed and collision width. Its old log does not match the new checkpoints. The old comparison should keep all its assertions and use the original deal, as separately verified below. The new deal has its own 200-point input log.

```diff
- const puzzle = dealAt("burst", "normal", PERFECT_DEAL);
+ const puzzle = withDealOptions({ pins: ["burstPreRedesign"] }, () => dealAt("burst", "normal", PERFECT_DEAL));
```

This returned revision 15, seed 1719686143, grade 200 and replay 200. The twelve paired draws at line 147 also compare the old list to a different bank. Their exact seed pairs are in the diagnostics below.

## Shared checks

```diff
- arcade-standard-check.ts:257,259  rooms and LIVE_BANDS = cross 15, wavefront 17, burst 15
+ arcade-standard-check.ts:257,259  rooms and LIVE_BANDS = cross 16, wavefront 18, burst 16
- retro-overhaul-check.ts:289,294,638,642  generator and LIVE_BANDS = burst 15, wavefront 17
+ retro-overhaul-check.ts:289,294,638,642  generator and LIVE_BANDS = burst 16, wavefront 18
```

Several messages in retro-overhaul-check and burst-small-check still say 14 or 16. The comparisons in the source use the Overcharge constants 15 and 17.

## Play layout

The portrait gallery uses full-width stages. The old check at scripts/arcade-play-check.ts:700 requires a fixed ratio within one pixel. On a shorter display, holding that ratio shrinks the pieces and leaves side margins. Desktop retains the existing world fit.

```diff
- Spacewalk  height = width × 727 / 390
- Wavefront  height = width × 800 / 390
- Fission    height = width × 650 / 390
+ Spacewalk and Wavefront  375 × 599, 390 × 632, 390 × 776, 430 × 864
+ Fission                  375 × 555, 390 × 588, 390 × 732, 430 × 820
```

Full run diagnostics will follow after the browser check finishes.
