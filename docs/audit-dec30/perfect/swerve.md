# 02 · Swerve

## Before changing it

On revision 5 I reproduced the brief's 12-field Normal comparison with `bun scripts/swerve-auto-bands.ts --rev=5 --seeds=12 --level=normal --skills=good,great`. The good reader scored a median 167 and the great reader 177. Leaving the Lance alone and dodging scored 64 and 86. A single touch at the centre scored a median 3, random waving 4. The best reader collected 104 shards and made 79 near misses at the median, past the 100 and 50 caps. The great reader spent more of the field past those caps. The decisive input is spending a charged shot before the automatic gun eats the column, about four tenths of a second. A clean path between rocks earns little once the near miss counter fills.

The first screenshot set caught the GO overlay. At 390 × 844 Play to mount measured 6,015 ms, the longest still span 900 ms, three live targets, two DOM words and one numeral, 9.49% covered, mean frame interval 31.43 ms, p95 166.7. With GO gone the measuring audit counts one word and one numeral, 0.66%. At 375 × 667 the ship and firing control take up much of the lower third. The current perspective makes an incoming obstacle easy to see but hard to place relative to the wing tips. Dragging on both axes, aiming the Lance and noticing which rocks the gun has left all compete for the same instant. The old visuals have identity worth keeping.

## Signed reference and direction

The [direction page](https://github.com/Joefed98/brain-blitz-duel/blob/ad964ead7ecc4655e6ef69d9858924cffff80de7/docs/build-dec-2026/joe-direction-dec30.md) records “Simple and boring.” No agreed card yet. The [earlier concept](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/swerve.md) and the [pictures](https://github.com/Joefed98/brain-blitz-duel/tree/810bc8e0/docs/design/mockups-dec-2026/claude/action/swerve/review-fix) show two-axis relative steering with Fire and Lance and a 100/40/30/30 split. On the live stamp the gun is automatic, the only button is the blue Lance and the four awards are 80/50/50/20. In the 11.35 s local Chromium recording I saw the camera follow the thumb, the hull bank, the iron stones pass, and teal fragments fly off after a bolt hit. The golden ship against the purple planet, engine trails and three top-left shields agree with the signed view. A rock already passing the craft can still loom large beside a wing. The last frame should make it easy to see which hit ended the run.

The first option in the brief would replace this with cutting a corridor. A prototype was in verification when Joe requested cards. It changes the feel note's relative, two-axis steering and the signed look's hull scale and four awards. I held it out of this branch. My recommendation is to preserve the signed chase view and enough of the ship to read the bank. All rule and control changes wait for the card.

## Technical plan

On the signed renderer, `actionFoot` asks for a second painting of the whole field for the narrow strip below the board. Hundreds of repeated dust calculations and calls for rocks far from this strip are unnecessary. Time the actual renderer with and without the strip on one captured input log. Keep the projection, collision outline, visible particles and full-height background. The [win and loss](https://github.com/Joefed98/brain-blitz-duel/tree/a706edcb/docs/design/mockups-dec-2026/finishes/action/swerve) animate over the final sim state, but `drawSwerve4Reveal` makes up a different planet position, seven rocks and a new ship or wreck. Make the reveal use the actual finish composition. Check both outcomes, the Lance touch target and the three viewport sizes. Keep revision 5 and the stored proofs.

## What changed on revision 5

The signed answers now seek to the last frame of the real finish, 3.6 s into a win or 3.4 s into a loss. The escape pod, ejected wings, blast, planet and remaining rocks come from that run. The three counts sit above the wreck. Seeking to a live tick shows the ship in play. Earlier artwork keeps its own renderer. The [December 26 addendum](../../gameplay/games/swerve.md) confirms the automatic gun and the four current awards. The older concept on the direction branch describes the prior manual gun.

[Before and after in Practice](sheets/swerve.webp) · [Before above, after below, win on the left and loss on the right](sheets/swerve-reveal.webp).

The renderer now keeps the deterministic directions and phases of the dust. It skips draws beyond the viewport and below or above the part to be painted. In a 32-frame profile the full canvas issued 5,483 → 3,328 strokes, and the 16 px edge 5,195 → 584. Edge draws of the 128 px light sprite went from 1,014 to 286. I rejected a whole-frame copy. It cost time and changed pixels. At ticks 394, 1,174, 1,759, 2,369 and 2,924 on seed 925101964, all five 390 × 792 frames including the edge matched the originals exactly. That run still ended on tick 3,600, score 176, checksum 2027639746. An unsteered loss ended at 498.

The 84 × 84 Lance target covers its 60 px disc, centred at (325, 597) on the smaller viewport, (340, 774) on the taller one and (882, 828) on desktop. It leaves 12 px inside the field below the hit area on both narrow screens. I saw no text clipping in these samples. Practice accepted a touch drag, a mouse drag and the desktop arrows. Space and Shift still go through the Lance path. The camera, timing, control map, projectile and contact calculations, intro log, how-to and tile are unchanged. The recorded loss stayed with the field through “Last shield lost” and the four-part box. The Lance still has no separate cue for asking before it has charged, and a shielded win without a clean run lacks a dedicated fly-out sound. I left those choices for the card. Existing audio dispatch covers the gun, Lance, break, split, shard, near miss, shield, hull and clean run.

## Playback measurements

Local Chromium Practice, before → after. First means Play to first live simulation tick. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 5416 → 3858 | 4836 → 3717 | 738 → 295 | 3 → 3 | 1/1 → 1/1 | 0.87 → 0.87 | 26.64 → 37.62 | 66.6 → 66.7 |
| 390 × 844 | 5788 → 4255 | 5532 → 3917 | 563 → 217 | 3 → 3 | 1/1 → 1/1 | 0.66 → 0.66 | 21.43 → 32.04 | 33.4 → 66.7 |
| 1440 × 900 | 4181 → 5263 | 3940 → 4706 | 332 → 324 | 3 → 3 | 27/3 → 27/3 | 4.02 → 4.02 | 27.08 → 33.33 | 83.3 → 83.4 |

Good / great medians on the same 12 Normal fields were **167 / 177 → 167 / 177**. The 10-point gap and all six rows of the replay report reproduced exactly. No skills, levels, score weights, versions or inputs changed.

Each viewport was opened on the old build and then the review build, with separate Practice fields. A second 390 × 844 run with other checks active had 6,028 → 9,053 ms to first tick, 421 → 4,016 ms idle on “Making a puzzle” and 38.29 → 44.44 ms between frames. The renderer starts after that wait. Trace deal generation and the shared Practice screen on the app pass. The reported 390 px JS heap in the paired run was 41.5 → 39.3 MB. This gives no battery measurement.

With the deal and touches fixed, I timed eight alternating blocks of 22 frames after warm-up, including a pixel readback per block. Median block cost per frame with the bottom strip fell from 23.66 to 18.48 ms, then from 16.15 to 12.94 ms on a second pass. The second mean rose from 17.07 to 24.40 ms. Fewer draws did not give a reliable whole-screen improvement. I tried copying the static images into bitmaps and holding the sky while the camera was still. Both made the replay slower and neither change shipped.

## Checks

- PASS · `swerve-auto-check` 89, `swerve2-check` 130, `swerve4-check` 56, `arcade-standard-check swerve` 1,050 including 12 revision 5 and 36 revision 4 perfect runs.
- PASS · `arcade-self-replay-check 40` for all eight Swerve entries, 320 runs. `replay-check` 19,693 assertions on 755 stored runs. All 443 fixtures in the archive unchanged.
- PASS · `staged-demos-check swerve` 272, `arcade-fx-check` parts 105 and 106 of 130, `reveal-score-check` 2,202 rows, `design-lint-check`, changed renderer type check and production build.
- PASS · `arcade-device-bottom-check swerve` in six configurations, `bottom-clearance-check swerve`, `arcade-play-check swerve` at 31.4 ms in the separate mobile-layout run. The first concurrent mobile attempt failed at 137.6 ms.
- **FAIL** · `arcade-play-check swerve --desktop` on both builds. Original 24.3 ms. Review 42.7 ms with other jobs, 82.4 ms with the browser limited to three cores, 25.8 ms directly and 27.2 ms with the other check queue paused. The unchanged bound is 18.3 ms. In a separate 1920 × 1080 CPU profile the main loop's median callback was 6.1 ms and p95 13.6 ms over 23 samples. Revisit the full desktop frame, including composition, on the second lap. No check edits or fixture changes.

All pictures, timings and input observations are local Chromium or code replays. No phone testing.
