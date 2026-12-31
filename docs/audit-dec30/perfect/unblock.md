# Gridlock · 1 of 10

In the [first sweep](performance.md), Play on a Normal deal took 5,034 ms at 390 × 844 and 5,118 ms at 1440 × 900. The shared work reduced that to 4,301 and 3,901 ms. A slow frame still held up the narrow start for 888 ms. The shared build still averaged 29.1 ms per frame on the narrow screen and 38.1 ms on desktop.

## Before touching the lot

The stage needs to know the round time to submit near the deadline. The drawings of the parked cars also run again on those clock updates. A separate CPU profile of the shared build put 683 ms of the narrow live sample and 522 ms of the desktop sample in the `CarSvg` call tree. This is time on the stack, including child calls. The two-second quick sample makes three presses. A drag also updates the ghost at each step.

The car's drawing depends on its dimensions, paint, type, mark and variant. Its position, drag, lift, blocked shake, landing and exit are outside the drawing. Reuse the unchanged art. Check whether the initial render at the fallback lot size also costs a second set of drawings. Keep measuring the actual drawn grid on a move. Never skip a clock update, touch, move, slide or gate change.

Check the same moves both ways with a mouse and with emulated touch, Undo and Reset, the marked exits and a finished solution. Compare the lot and individual cars across sizes and levels. The guide, demo and tile should show the same lot and objective.

## Drag, then Undo

An extra test put an Undo or Reset tap close behind a slide. On a controlled clock the first four-level browser pass solved all the desktop boards with Z and R. Touch failed at Undo on Easy and Reset on Hard. Adding 340 ms between gestures and holding each button for 55 ms still missed one Undo on Hard. The event trace showed the right button, enabled, receiving pointer down and up, touch start and end, with no cancellation. There was no click for the game's handler.

In a separate real-clock test with longer gaps all 30 taps worked, ten each on the original, shared and first art builds. With shorter gaps it happened again, including on the original. On Hard, four of ten taps failed on the original. On a plain HTML page with just a draggable box and an Undo button, Chromium also lost clicks after a quick drag. In the same short-gap sample, cancelling touch scrolling during the drag delivered 10 of 10 clicks, whereas setting touch-action alone on the button delivered 3 of 10.

Try the existing board scroll guard on the live lot. Leave the button's native click, keys, drag rules and position checks alone. Check quick transitions on the game, including whether one tap can cause two actions.

The rapid test issued ten slides per level, each followed by one Undo or Reset. It alternated the two buttons, mixed an immediate release with a 65 ms press, and checked the click count and resulting lot before any retry. With real time at 375 × 667, the original build responded to 6/10 on Hard and 7/10 on Easy. The shared build gave 9/10 and 7/10. Reusing car art alone gave 6/10 and 4/10. Actual gaps varied, including 53–167 ms across the last two samples. These are stress tests of browser input, not estimates of a person's miss rate.

## First measurements after reusing art

In profiles of the same scripted presses, sampled time in the car drawing fell from 683 to 0 ms on the narrow screen and from 522 to 83 ms on desktop. The samples after the first 240 ms of the stage lasted 2.39 → 2.00 s and 2.24 → 2.56 s respectively. Zero means no sample in that function during the window.

Matched repeats, one old then new and one new then old, put mean frame intervals at 29.7 → 22.9 ms narrow and 36.5 → 22.2 ms desktop. Desktop Play took 3,598 → 3,960 ms. The sampled start had 15 changes of SVG view box and 163 path edits after mounting, against none of either at 390 × 844. The first render used a 386 px wide lot, close on the narrow screen. A desktop lot needs a different scale. Try mounting the same grid, measuring it in the layout effect before paint and drawing the live cars at their actual size on the first visible frame. Keep the still image available without measurement.

## Changes

The car drawings and gates now stay in place as the game clock updates. React still moves each wrapper on a drag, and changing a gate's status still changes its lights. The lot reads its size once per measurement and paints the live cars when it has that size, in the layout pass before paint. The board also uses the existing touch scroll guard. There is one click handler per button and no synthetic activation. None of this changes an action, move cost, bank, clock, grade or game stamp.

## Same quick test

One Normal deal, with the same public data in every run. Each cell gives milliseconds before the shared work, after that work and after this repair. [Method and full table](performance.md).

| Viewport | Play | Start max | Frame | Input |
|---|---:|---:|---:|---:|
| 390 × 844 | 5034 → 4301 → 3487 | 1063 → 888 → 267 | 69.0 → 29.1 → 23.6 | 157 → 140 → 33 |
| 1440 × 900 | 5118 → 3901 → 3918 | 1405 → 377 → 457 | 130.4 → 38.1 → 20.7 | 53 → 53 → 7 |

## Alternating builds

To separate the game change from the shared work I also ran 2 pairs at each size, reversing the order between passes. Medians in ms, shared → game change. The last two columns measure processor time on the way to play and during the two seconds that follow.

| Viewport | Play | Start max | Frame | Input | Start CPU | Live CPU |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 3544→3398 | 311→213 | 22.3→21.9 | 46→30 | 4090→3530 | 2405→2180 |
| 1440 × 900 | 3869→3910 | 527→625 | 26.6→27.1 | 24→12 | 6460→6970 | 3760→3920 |

The next sample includes actual moves, 2 runs of each build at each size. Frame is mean interval. P95 is the 95th percentile of those intervals. Input is the median from the start of an input to the next animation callback. Task is total renderer main-thread time during play. The final columns include JavaScript and style calculation plus layout. Each pair of values is the median across runs, in milliseconds.

| Viewport | Frame | P95 | Input | Task | Script | Style and layout |
|---|---:|---:|---:|---:|---:|---:|
| 390 × 844 | 27.5→17.7 | 75.0→25.0 | 59.2→29.1 | 4164→2200 | 2900→989 | 678→693 |
| 1440 × 900 | 33.6→20.7 | 83.4→41.7 | 19.3→16.1 | 4736→2818 | 3114→1252 | 827→750 |

The second comparison included the first five solution slides in order. Across 40 slides, all 40 landed in the expected cells. I found no empty frame in the sampled screen states. The short desktop comparison against just the shared work had a 41 ms later start, 98 ms longer maximum startup interval and 0.5 ms higher mean frame interval. It did not show a consistent launch benefit from the drawing change on desktop. During the slides, the browser spent 1.86 seconds less running scripts on desktop and 1.91 seconds less at the narrow size.

In the rapid test after adding the guard, Undo and Reset worked once each time on Easy and Hard, 20 of 20. The shortest observed gap between the end of a drag and the next press was 50 ms. The first Hard run took 8,163 ms to start and had a 2,200 ms frame interval while playing. I retained that result and repeated the test with alternating builds.

The extra Hard pair ran first without the guard and size change, then with both, then in reverse order. The older build started in 3,644 and 3,613 ms. The edited one started in 3,483 and 3,478 ms. Its slowest frame in the two play samples was 133 ms. I could not reproduce the long stall or establish a cause from that one observation. On this repeat 12 of 20 rapid taps worked before and 20 of 20 worked after. Each successful tap resulted in one click and the expected board change. A retry to restore the board when a tap failed was excluded from the counts.

## Checks

- **Pass** · At the first unguarded frame in local Chromium all 14 cars on this deal had an SVG with positive dimensions and both gates were present. I measured the grid at 340 × 478 on 375 × 667, 354 × 654 on 390 × 844, 518 × 618 on 1280 × 800 and 588 × 714 on 1440 × 900. At 1440 × 900 the 163 SVG path edits fell to one, and the 15 view box edits to one.
- **Pass** · Full `gridlock-joint-check` verified the optimum independently and reached 200 through room and Practice grading on all 240 Normal, 160 Hard and 50 Expert deals. It matched 12 earlier deals and 132 earlier recorded grades. Full `pattern-overhaul-unblock-check` (433) and `pattern-overhaul-unblock-levels-check` (131) also passed.
- **Pass** · Comparing the markup before and after gave identical drawings for 64 lot layouts and 212 individual cars. Targeted TypeScript reported zero errors in the two components.
- **Pass** · Controlled-clock Chromium drove drags, Undo and Reset in each level. It used the dock on emulated touch and Z and R with a mouse and keyboard. Each run also played the solution from start to finish and sent the recorded moves through the local room and Practice graders. All eight scored 200 on both. The solutions took 8, 10, 18 and 21 slides on the four levels at seed 41. The sampled stages, arenas and 236 target centres matched the baseline in 16 layouts. No cut text was detected there.
- **Pass** · Final build, standard depth. `gridlock-joint-check` (35), `pattern-overhaul-unblock-check` (433), `pattern-overhaul-unblock-levels-check` (131), `pattern-redesign-unblock-check` (6,488), `desktop-buttons-check` (282) and `puzzle-surface-check` (110 source audits, 440 markup and phase checks). The last check prints a missing-router warning and does not test rendered scrolling. The rapid gesture comparisons above are separate. On a second four-size comparison, the Normal targets, text and controls also matched.
- **Running separately** · The additional full-depth `pattern-redesign-unblock-check` includes rebuilding the old tall lots from scratch. No bank, grading or version code changed.
