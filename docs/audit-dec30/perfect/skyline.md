# 08 · High Rise

## Before changing it

I checked [Joe’s direction](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md), the [agreed game](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/skyline.md), [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md), [two signed sizes](https://github.com/Joefed98/brain-blitz-duel/tree/810bc8e0/docs/design/mockups-dec-2026/claude/action/skyline/review-fix) and [finish and box](https://github.com/Joefed98/brain-blitz-duel/tree/a706edcb/docs/design/mockups-dec-2026/finishes/action/skyline). No card. The narrow floor has a job beyond surviving this drop. It leaves space for orange steel on one side, which lets the next wide floor hang over the edge. The crane lamps, silver rooms and upright tower make sense. The old sway suggestion is superseded by the upright decision. Keep the short landing response.

My [brief](../../design/game-briefs-dec30/skyline.md) suggests paying for the width retained and projecting the next footprint. Joe's trial says to try width points only if rushing consistently wins. In the existing pairs bands across 20 deals per level, a great plan reaches 200 on 95% of Normal deals, a rushing great plan on 55%. On Hard that is 45% against 30%, on Expert 5% against 15% with a much worse rushing median. Easy ties. That is no case for a scoring rebuild. Extra landing information also waits for a decision. Keep 60 seconds, the three lives, forecast, hook travel and 5 points per floor through 40.

The first 390 × 844 Practice sample with taps mounted in 4,268 ms and first drew the arena at 4,382 ms. It had two DOM targets, two words, 538 ms of unchanged waiting and a 48.68 ms mean frame gap under concurrent work. With live art loaded, 152 sampled frames of the same climb took 8,763 image draws on one canvas. The extra strip at the foot of play redraws the whole hook, crane, preview and tower even when it can only show the street or bottom rooms. Measure both canvases together, then leave out work that cannot reach that strip.

Two failures in the answers are reproducible on Normal 986137717.

- A direct seek to the end uses a new live finish clock. All five distinct endings tried disagree with the held picture. That includes the complete 40 floors, a clock win on 31, the clock and a third miss on 26 and the empty site. A second draw of the same empty result six seconds later does agree. Draw the finished state immediately in a saved answer and leave the live clock alone.
- The tower diagram measures the answer once. Starting at 420 px then resizing the column to 264, 300 or 340 still leaves a 420 px canvas and up to 156 px of overflow. Fit the backing pixels and the visible width to the space as it changes. Keep the supports, lost floors and exact run summary.

## What changed on revision 15

[Saved tower comparison](sheets/skyline-finish.webp). Before above, after below. From left, 40 completed, 31 at the clock, 26 at the clock, 26 on the last miss. The five distinct finishes, including the empty site, matched the held frames on 0/5 before and 5/5 after. Each saved picture goes straight to its own final lighting and framing without touching live timing or taking the windsock from an earlier game. Live wins still run the weld up the tower. The answer diagram measured 420, 264, 300 and 340 px at the four corresponding widths on all five results, with no overflow. No grade or state changed. The 200 witness ended on tick 1,067 with checksum 4107144036.

With 20 art files loaded I sampled every seventh tick of that climb. In 152 pictures the main canvas made the same 8,763 image draws. The 16 px extension dropped from 8,763 to 3,644 by excluding crane and tower parts above it. The broken pieces and street remain. All 15 combined play pictures were identical. The measured mean time in the draw function with both canvases went from 19.00 to 17.94 ms. The maximum rose from 221.6 to 356 ms in these competing jobs. The count is more repeatable than the time.

The entire 20-seed bands report matched after the changes.

| Median | Good before → after | Great before → after | Gap before → after |
|---|---:|---:|---:|
| Easy | 200 → 200 | 200 → 200 | 0 → 0 |
| Normal | 175 → 175 | 200 → 200 | 25 → 25 |
| Hard | 145 → 145 | 195 → 195 | 50 → 50 |
| Expert | 100 → 100 | 150 → 150 | 50 → 50 |

The intro, guide, tile, three lives, gust forecast and tap timing are unchanged. The landing clank and miss have fallback cues. A perfect drop has its own cue. There is still no distinct sound for the steel snapping open, and signature, win, loss and box files are missing.

### Checks

- PASS `skyline-pairs-check` (97), `skyline-standard-check`, `skyline-rev12-check`, `skyline-ladder-check`, `skyline-levels-check`, `skyline-overhaul-check` (1,904), `highrise-overcharge-check`, `action-controls-check`, `action-demos-check` (165), `action-hero-check` (1,228), `action-redesign-check`, `action-gameplay-legacy-check` (180), `arcade-self-replay-check` (40 each on 19 entries), `staged-demos-check skyline`, `arcade-standard-check skyline` (565), `arcade-fx-check` parts 23 and 24 of 130, scoped type check, before and after bands and the direct comparisons above.
- PASS `arcade-device-bottom-check skyline`, `bottom-clearance-check skyline`, `design-lint-check` and `reveal-score-check` (2,202 rows).
- FAIL `arcade-play-check skyline` (30.6 ms against a measured 17.2 ms baseline) and `arcade-play-check skyline --desktop` (31.3 ms against the 18.3 ms limit). Retest both in isolation.

### Practice observations

Local Chromium Practice, before → after. First means Play to first image drawn on the mounted arena. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 10623 → 4829 | 10391 → 4645 | 1316 → 292 | 2 → 2 | 2/1 → 2/1 | 1.25 → 1.31 | 49.06 → 37.65 | 116.7 → 133.3 |
| 390 × 844 | 4382 → 10137 | 4268 → 8784 | 538 → 313 | 2 → 1 | 2/1 → 2/1 | 0.95 → 0.95 | 48.68 → 38.61 | 100 → 83.3 |
| 1440 × 900 | 7131 → 4269 | 6902 → 4161 | 910 → 553 | 2 → 2 | 21/5 → 21/5 | 4.04 → 3.86 | 43.68 → 38 | 116.7 → 66.8 |

The five timed taps were for checking response, on different deals. On the second 390 run the third miss ended the run on 10 points before sampling. Only the menu remained available during the finish. The other sizes still had the placement surface and menu. The long lead-in at 390 was mostly before the stage mounted. These loaded Chromium samples do not establish a load-time improvement.
