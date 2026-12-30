# 05 · Downhill

## Before changing it

Joe says the push is hard to use and the quicker skier gets no edge. The [direction page](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md) has no agreed card yet. The [agreed mountain](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/downhill.md) and [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md) call for a steep, sustained chase with a tuck, a downward pole stroke, tilt, speed, clips and spray. The signed [camera](https://github.com/Joefed98/brain-blitz-duel/tree/5d40a252/docs/design/mockups-dec-2026/claude/sports/direction-fix/downhill) keeps the next gate in sight and the [finish](https://github.com/Joefed98/brain-blitz-duel/tree/e253aa90/docs/design/mockups-dec-2026/finishes/sports/downhill/final-look) stays on the piste.

The record describes revision 3’s 1,700 m, 40–60 gates, 120 seconds and 150 + 50. My [brief](../../design/game-briefs-dec30/downhill.md) describes the shorter live revision 4, with 1,050 m, 25 / 30 / 33 / 36 gates, 75 seconds and 100 + 60 + 40. My proposed carving rebuild would replace the push beat and steer differently. A tap for power would also conflict with the agreed swipe. I’m keeping the existing timing cue, gestures, camera, scoring and levels until Joe’s card. A clean race still needs a speed target that pays for the last improvement.

I replanned every four ticks on the first Normal seeds in `DOWNHILL4_DEAL` with the existing oracle. With no push and no tuck, seed 301794028 took 3,167 ticks and scored 193. Tucking saved 336 ticks, reaching 200. Adding 34 good pushes saved another 156 ticks for zero extra points. All 30 gates were clean. The second course saved 125 ticks for the same zero. Both used the server replay and matched the final live checkpoint. Full comparison below.

## What I can fix without changing the race

The first local 390 × 844 sample mounted in 3,801 ms, with an unchanged 300 ms wait, three targets and one DOM word. The first two frame gaps averaged 7,033 ms. That sample is too short to describe ordinary skiing. I took a separate touch sample in the 2D fallback (first tick 4,470 ms, idle 466 ms, three targets, one word, 167.2 ms mean interval). The first software 3D replay profile was also under heavy load. At 390 × 776 the opening frame sent 161,750 triangles in 220 calls. The two distant mountain walls alone sent 31,280, and the spruces another 41,400. Even the light renderer builds the full environment map before the skier can move.

I’ll measure a smaller light map on software graphics and cut work on things outside the chase view, preserving the original projection, gate positions, skier, tracks and shadow coverage. I’ll also check the fallback spectators at the splits. The camera and the felt weight of turning are decisions for the card.

For the answer I found a clock problem. The signed last frame in 2D starts a private finish timer when the replay is already over. Seeking straight to the end can show the skier before he brakes. I’ll compare the saved win and all three loss pictures to a live held finish. The separate overview should stay a useful full-route map.

### The comparison to preserve

| Seed | No tuck or push | Tuck | Tuck and push | Ticks saved by pushes | Points for those ticks |
|---|---:|---:|---:|---:|---:|
| 301794028 | 3167 / 193 | 2831 / 200 | 2675 / 200 | 156 | 0 |
| 992653281 | 3200 / 193 | 2867 / 200 | 2742 / 200 | 125 | 0 |
| 1453580015 | 3085 / 193 | 2752 / 200 | 2650 / 200 | 102 | 0 |
| 1976446690 | 3239 / 192 | 2927 / 200 | 2731 / 200 | 196 | 0 |
| 428011710 | 3085 / 193 | 2748 / 200 | 2660 / 200 | 88 | 0 |
| 14111935 | 3199 / 193 | 2867 / 200 | 2702 / 200 | 165 | 0 |

Figures are ticks at 60 Hz / points. These are paired plans for the same courses. Every run has 30 clean gates. The comparison does not establish an optimum. It shows why the current cap hides even a 3.27-second advantage.

## What changed on revision 4

[The view through the race](sheets/downhill-course.webp) · [The four finishes](sheets/downhill-reveal.webp) · [Practice sizes, 2D fallback](sheets/downhill.webp)

The finish sheet reads win, clock, behind at the last split and penalty. It shows the saved frame before the fix on top and the held frame below it. The win coasts under the arch. On a loss the light settles on the skier and the right flag stays up. Reading an answer can no longer reset a live finish timer. The overview still shows the whole route. The 2D saved picture matched the held picture on 0/4 before and 4/4 after, with the drawing clock fixed. Each draw left the replay state unchanged. The 200 finish at tick 2,675 kept checksum 3199167883.

I changed how the mountain reaches the renderer.

- Keep the bank samples, heights, normals and markings. Join the flat middle of each cross-section directly. Draw the visible span of the distant mountains using the final projection, including both side margins. Keep shared normals across the join.
- On software graphics, send only trees whose bounds intersect that projection. Keep every shadow caster on the shadowed tier. Use a 64 px reflection map in place of 256 on software and release its render target on exit. Release instance buffers and the materials and detail meshes that a scene traversal can miss when a run closes.
- Cull spectators outside the flat drawing bounds. The signed chase camera, colour choices, skier, gates, collisions, snow and spray are unchanged. The tile, guide and demo still show this race.

### Rendering the same race twice

I used 21 fixed pictures from Normal 301794028 at 390 × 776. Numbers below include a synchronous pixel readback. They describe a local software graphics workload, not an on-device frame-rate test. The first frame includes cold shader work. The other 20 span ticks 1 to 2,675. The machine was running other checks, so the drawing counts are the stronger comparison.

| Work | Before | After |
|---|---:|---:|
| Triangles at start | 161,750 | 104,930 |
| Spruces at start | 41,400 | 21,780 |
| Distant peaks at start | 31,280 | 10,880 |
| Piste at start | 22,400 | 5,600 |
| Draw calls at start | 220 | 217 |
| Mean triangles, all 21 | 151,811 | 97,011 |
| Software WebGL first draw, ms | 18,791.1 | 14,239.7 |
| Software WebGL later mean / p95, ms | 1,640.29 / 4,816.1 | 741.43 / 1,008.4 |
| Flat first draw, ms | 182.8 | 174.8 |
| Flat later mean / p95, ms | 83.25 / 236.1 | 53.4 / 94.8 |

All 21 flat pictures were pixel identical. The 3D changes shifted some lighting and snow texture samples. Across 6,355,440 output pixels the average maximum channel change was 0.063 on 0–255. There were 71 changes over eight. I compared the crest, the turn and the arch in the course sheet, earlier above later. The projection check measured all 1,194 revision 4 gate sides within 0.98 px. The separate signed drawing check measured 652 sides within 0.28 px, Captain within 1.78 px of the disc and no scenery inside the fences across 16,624 items.

The identical six-seed planning run after the changes reproduced every point, tick, gate and push count in the table. The fast player still loses the last 1.47–3.27 seconds of advantage at the scoring cap. No level, speed, par, timing, input or scoring change.

Gate, miss, pole, fence, collection, push, partial push, tuck, carve, finish, applause and buzzer have cues. The carve borrows Curl Champ’s slide, and the pole stroke uses a whoosh. A rising wind while tucked and the bite of edges in snow are missing as dedicated sounds. Signature, win, loss and box slots still lack files.

### Practice with the flat renderer

The controls and the game clock start on the same rules. Here I selected the fallback used by the play check for a repeatable comparison. It also serves players with reduced motion or no WebGL.
Local Chromium Practice, before → after. First means Play to first live simulation tick. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 9585 → 6655 | 9222 → 6314 | 2894 → 1176 | 3 → 3 | 1/1 → 1/1 | 1.04 → 0.98 | 86.9 → 41.82 | 383.3 → 116.7 |
| 390 × 844 | 4470 → 14362 | 4189 → 13806 | 466 → 4009 | 3 → 3 | 1/1 → 1/1 | 1.01 → 0.74 | 167.2 → 112.04 | 766.6 → 266.7 |
| 1440 × 900 | 8576 → 5594 | 8104 → 5153 | 3144 → 787 | 5 → 5 | 55/1 → 55/1 | 6.84 → 6.13 | 221.18 → 90.74 | 733.4 → 316.6 |


At 390 the slow interval started about 295 ms after Play, on “Making a puzzle”. This wait precedes creation of the race view. It also varied by several seconds in the other direction at 375 and on desktop. The common start needs a separate measurement in the app pass. These figures include work running alongside the samples.

The small layout kept its steering surface, side controls and the next gate clear. Both clearance checks include the short viewport, a browser bar and a home bar. The 3D switch drew the course, then carried on in 2D through a lost context, reduced motion, battery saver, the low-end profile and no WebGL. Local Chromium and code checks only.

### Checks

- PASS `downhill-looks-check`, `three-downhill-check`, `downhill-check` (324), `arcade-b-check --type=downhill` (74), `sports-gameplay-check --type=downhill` (47) and `three-switch-check downhill`.
- PASS `arcade-device-bottom-check downhill`, `bottom-clearance-check downhill`, `reveal-score-check` (2,202 stored rows), scoped type check on the four source files and the paired replay and image checks above.
- FAIL `arcade-play-check downhill` (41.7 ms mean, slower than 30 fps) and `arcade-play-check downhill --desktop` (61.9 ms, limit 18.3). The first advanced 1,119 ticks. Both failures were on frame time. Keep the limits and follow up on the second lap.
- PASS `sports-controls-check --type=downhill` (56), `arcade-self-replay-check` (40 runs on each of seven entries), `staged-demos-check downhill` (168), `arcade-standard-check downhill` (736 checks, 12 perfect runs), `design-lint-check` and `arcade-fx-check` (parts 89 and 90 of 130).
