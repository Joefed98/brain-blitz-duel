# 03 · Vertigo

## Before changing it

The best thing about the current race is the view across hanging stone bridges. The least convincing part is the ball. In the sim a drag changes the target. A capped step moves to that target, even off the ground. Releasing the thumb can leave the ball steering for a remembered point. Speed widens the lens by six degrees and the near ball and deck occupy much of the frame. I want to see the next landing before I choose a route. The three gestures for steering, hops and boosts make an accidental hop or spent cell possible while changing line.

I replayed the first six Normal seeds in the revision 3 list through the server with the reference racer's route planning. It needed replanning for three cells. Removing a boost from an existing timed input log made the ball miss subsequent jumps. I reserved cells for high bridges first and spent at most three. No grade was flagged.

| Normal seed | Wide, no boost | Direct where possible, no boost | Three boosts | Four boosts |
|---|---:|---:|---:|---:|
| 347581345 | 2126 / 183 | 2054 / 187 | 1838 / 200 | 1790 / 200 |
| 332189750 | 2113 / 183 | 2039 / 188 | 1825 / 200 | 1777 / 200 |
| 477066782 | 2127 / 183 | 2055 / 187 | 1840 / 200 | 1792 / 200 |
| 557515873 | 2109 / 184 | 1965 / 192 | 1823 / 200 | 1776 / 200 |
| 469508102 | 2129 / 183 | 2056 / 187 | 1842 / 200 | 1794 / 200 |
| 1840460801 | 2109 / 184 | 2038 / 188 | 1822 / 200 | 1775 / 200 |

Ticks at 60 Hz / points. The quicker of the last two lines saves 47 or 48 ticks, worth zero, on every course. The full-speed target gives a second of slack.

On the local production build, 390 × 844 with a dragged pointer, the stage mounted in 7,566 ms. The first controllable tick came at 19,614 ms, the longest unchanged text with no control before mount was 1,237 ms, and there were two targets and one DOM word. I saw 536.8 ms between frames on average and a 2,483.3 ms p95 in 67 frames. The initial sample without input also stalled, at 662.09 ms mean in 11 frames. This is Chromium with software graphics while other checks ran. It is a reason to check the rendering path, not a phone benchmark.

## Earlier proposal, on hold for a card

The first option in the brief would replace the cursor chase, hop and cell economy on a new stamp. Use steering torque, grip, brake, a raised outer bank and short ramps. Let the player read a golden line on the stone, climb, release, turn in and carry speed to the next landing. Let an inside road forgive an early turn. Carry physical momentum through a jump with limited air control. Keep the chrome ball and the green islands, hold the horizon and lens still and make depth readable around the ball. Use the same steering signal for drag, tilt and keys. Keep the 45-second race, 150 for the course and 50 for time. Every attainable quicker finish should earn at least one more point, including the last step to 200. Check that lower bound and replay an achievable line on every dealt seed at all four levels. Keep all three original revisions playable and scoring on their own rules.

## Direction before this pass

I fetched [Joe’s page](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/joe-direction-dec30.md) again. No agreed card for Vertigo. Joe finds the physics poor, the view from behind hard to use and the race weak. The [agreed course](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/gameplay/games/vertigo.md) has elevated shortcuts, a wide safe route, cells from edge strips, a tap to hop and an upward flick to boost. The banked descent in my brief would remove those choices. The [feel notes](https://github.com/Joefed98/brain-blitz-duel/blob/c386aa96f/docs/build-dec-2026/arcade-feel-notes.md) and [signed art](https://github.com/Joefed98/brain-blitz-duel/tree/810bc8e0/docs/design/mockups-dec-2026/claude/action/vertigo) both favour the rolling ball with its contact shadow. The [approved endings](https://github.com/Joefed98/brain-blitz-duel/tree/a706edcb/docs/design/mockups-dec-2026/finishes/action/vertigo) follow it over the edge, into the portcullis or through the sunlit arch. Keep all of these. The race, steering, camera and score wait for Joe’s card.

## Technical plan

The 3D renderer submits the whole course, including every kerb stone and tuft of grass, even when it is behind the camera. Island positions refresh by distance, but the trees on the islands off to both sides still cost vertices. Profile a recorded route with the signed models. Reduce work outside the picture while preserving the exact camera, contact points and shadows. Compare frames of the same replay, check the 2D fallback as well as 3D and recheck a fresh Practice launch. Separate the cost of producing a frame from the wait before a deal arrives.

A second problem turned up while checking the finish. The live view reads the round-end clock. The saved answer calls the regular game painter with no such clock. It can put the ball back on the road after the gate shuts or the ball drops. I will use the existing outcome selector and seek the signed win, edge or closed-gate animation to its last frame when the stored run is complete. Leave active seeks and revision 1 alone.

On the first local 14.28 s capture I saw the steel ball and the three small cell slots, a boost glow, the fall and a return to the track at score 13. The bridge stayed readable in the fallback, but drawing the scenery twice and forcing a copy from the 3D buffer for the same 16 px strip wastes work. The 3D finish needs the same fix as the running frame.

## What changed on revision 3

[Practice before and after at three sizes](sheets/vertigo.webp) · [Answer comparison, before above after](sheets/vertigo-reveal.webp)

- Kept the same camera, road, contact patch, shade, trees, bridges and rolling texture. The 3D road now groups kerbs and grass by section so the camera and shadow light can skip the ones they cannot see. A conservative sphere encloses each island and every tree on it. Model budgets and colours keep their original order, including when a section is skipped. The trees share a shader and the environment and cloud resources are released on exit.
- In the 2D valley each bridge now finds its supports once per course. Skip sprites below the field and avoid painting the 16 px continuation twice when the 3D renderer already supplies it.
- Revision 2 and 3 saved finishes hold the real outcome. The three columns in the answer comparison are the arch, closing gate and fall. The first and last are seed 347581345 at tick 1790 and the same course left to fall nine times by tick 2700. The middle column exercises the clock artwork using a copy of the finish with the timeout flag and zero falls. It is an illustration, never a graded deal. Matches to the settled finish went from 0/3 to 3/3 at 390 × 730. Seeking an active run to tick 348 still gives the identical playing frame. No state changed.
- The short and tall fields fill their columns. The desktop rails keep the controls out of the road. I used pointer drags in Chromium and the keyboard on desktop. There was a live response in all three sizes. Tilt has a code check only. No changed moves to teach or new look for the tile or demo.

## Measured again
Local Chromium Practice, before → after. First means Play to first live simulation tick. Idle is the longest sample with the same text and no visible enabled action before mount. Text counts DOM words and numerals, including the desktop rails. Canvas lettering is checked separately. Times in milliseconds.

| CSS viewport | First | Mount | Idle | Targets | Words / numbers | Text % | Frame mean | Frame p95 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 375 × 667 | 15430 → 7862 | 8764 → 4499 | 2127 → 815 | 2 → 2 | 1/1 → 1/1 | 1.2 → 1.06 | 222.85 → 55.42 | 1183.3 → 216.6 |
| 390 × 844 | 19614 → 19007 | 7566 → 13229 | 1237 → 4000 | 2 → 2 | 1/1 → 1/1 | 0.81 → 0.81 | 536.8 → 114.54 | 2483.3 → 399.9 |
| 1440 × 900 | 14474 → 8464 | 6586 → 5039 | 704 → 458 | 2 → 2 | 33/1 → 33/1 | 4.72 → 4.72 | 321.99 → 103.72 | 899.9 → 433.3 |

These are separate Practice deals on local servers with software graphics and other checks running. The opening delay varies too much to assign a speed-up to the game. At 390 the old and new captures had 67 and 102 frames. The longest frame fell from 9,999.6 to 4,516.5 ms, still unacceptable. The new four-second idle sample came on “Making a puzzle”, before the board mounted. JS heap samples were 44.3 and 47.3 MB. They exclude graphics allocations. The two targets are the menu and the whole steering surface, which also accepts a hop and a flick.

For a closer comparison I played back the **same** 200-point route on seed 347581345 at 390 × 776 plus its foot. I sampled the same 20 ticks, aligned the effects clock to the tick in the comparison harness and read each picture back. Every pixel matched on all 20 3D and all 20 fallback frames. The live game and check clocks use their usual time.

| Paired replay, ms unless labelled | Before | After |
|---|---:|---:|
| 3D triangles per frame, mean | 173,741 | 90,721 |
| 3D triangles, peak | 201,212 | 134,107 |
| 3D first frame including setup | 2,960.2 | 2,944.4 |
| 3D next 19, median / mean / p95 | 286.3 / 317.4 / 541.2 | 235.5 / 253.6 / 672.7 |
| 2D first frame | 627.3 | 188.7 |
| 2D next 19, median / mean / p95 | 32.0 / 37.7 / 75.6 | 29.4 / 32.1 / 57.9 |
| Good / great, three / four boosts | 200 / 200 | 200 / 200 |

The faster route still earns zero extra points over the three-boost route. Replaying all four lines again gave the exact same ticks and grades on all six courses. The average triangle count fell 48%, at the cost of some calls (46 → 52 on the opening frame). The p95 of 19 samples is the worst single frame. It rose in the 3D run. The comparisons include readback on software WebGL. Desktop frame pacing and the time before the first move still need work. No phone, audio listening or battery claims.

## Sound and checks

The manifest has the hum, hop, landing, gem, cell, boost and fall files. The signature, generic finish, win, loss and box slots have no dedicated recording. A rolling contact sound changing between stone and the bridge would help distinguish landing from continuing along the track.

- PASS `vertigo-check`, `vertigo-drag-check`, `vertigo-race-check`, `vertigo-tilt-check`, `vertigo-3d-check`, `three-vertigo-check`. The latter observed 17,721 states in 28 runs. Forward perspective gives up to 5.6 px of silhouette overhang in the drag check. The measured contact span across the road is within 0.17 px, the two views within 0.19 px. The 3D check measured 0.29 px at worst for the ball, 0 for gems and platforms.
- PASS `arcade-standard-check vertigo` (150 + 50, 24 perfect runs), `arcade-self-replay-check 40` (all eight Vertigo entries, 320 runs), `arcade-fx-check` (103/130 and 104/130), `staged-demos-check vertigo` (454 assertions), `reveal-score-check` (2,202 rows), `design-lint-check`, scoped TypeScript (three renderers), production build.
- PASS `arcade-device-bottom-check vertigo`, `bottom-clearance-check vertigo`, `arcade-play-check vertigo` (2D, 30.7 ms, 947 ticks). **FAIL** `arcade-play-check vertigo --desktop` (2D, 36.3 ms, limit 18.3 ms). No limit or check was changed.
- PASS `three-switch-check vertigo` (99% drawn, fallback on context loss, reduced motion, Battery saver, low-end and without WebGL), `vertigo-drag-check --full` (4,056 assertions, all 989 courses on the live revision across 258 Easy, 259 Normal, 253 Hard and 219 Expert deals, 200 by drag and by tilt). Maximum perspective overhang over the full list is 5.8 px. The contact figures stay at 0.17 and 0.19 px.
