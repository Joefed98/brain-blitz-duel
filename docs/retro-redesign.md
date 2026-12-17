# Retro redesign review

[Hover 15 scoring and difficulty trial](retro-hover15.md) · [Outstanding check proposals](retro-check-review.md)

## Individual phone comparisons

Each smaller image pairs the signed mid-play mockup with Easy and Expert from the reviewed build at native size. These are extracts from the full sheets below, including the Pinball counter and Blockzone side-marker corrections. Hover shows the unchanged revision 14 build. The local scoring experiment uses the same game art.

| Game | Signed round | 390 × 844 | 375 × 667 |
| --- | ---: | --- | --- |
| Hover | 3 | [Hover 390x844](../screenshots/retro-redesign-build/individual/hover-390x844.png) | [Hover 375x667](../screenshots/retro-redesign-build/individual/hover-375x667.png) |
| Breaker | 4 | [Breaker 390x844](../screenshots/retro-redesign-build/individual/breaker-390x844.png) | [Breaker 375x667](../screenshots/retro-redesign-build/individual/breaker-375x667.png) |
| Pinball | 5 | [Pinball 390x844](../screenshots/retro-redesign-build/individual/pinball-390x844.png) | [Pinball 375x667](../screenshots/retro-redesign-build/individual/pinball-375x667.png) |
| Blockzone | 4 | [Blockzone 390x844](../screenshots/retro-redesign-build/individual/blockzone-390x844.png) | [Blockzone 375x667](../screenshots/retro-redesign-build/individual/blockzone-375x667.png) |
| Meteor | 5 | [Meteor 390x844](../screenshots/retro-redesign-build/individual/meteor-390x844.png) | [Meteor 375x667](../screenshots/retro-redesign-build/individual/meteor-375x667.png) |

**Earlier review** • [Hover survival, scoring options and skill profiles](retro-survival.md) · [Portrait audit and #743 overlap](retro-portrait-audit.md). The earlier x 367 search below is historical. Breaker, Meteor, Pinball and Blockzone now have refreshed main sheets. The original-game comparisons, isolated proposals and earlier edge strips retain their earlier captures.

## Portrait detail and review cases

[Breaker at the limits](../screenshots/retro-redesign-build/breaker-limits.png) · [Meteor at the limits](../screenshots/retro-redesign-build/meteor-limits.png) · [4× sprite crops](../screenshots/retro-redesign-build/portrait-detail.png) · [Pinball before and after](../screenshots/retro-redesign-build/pinball-counter.png) · [Blockzone on all levels](../screenshots/retro-redesign-build/blockzone-levels.png)

The refreshed gallery and build pairs use Chromium at 1×. The review arenas of 390 × 858 and 430 × 930 need 390 × 926 and 430 × 998 pages after accounting for 68 px of shell. The additional 430 × 713 and 430 × 1014 pages exercise arena ratios 1.5 and 2.2. The gallery keeps its own shell. The comparison uses seeded states, a fixed effects clock and frozen outer timer and score. The 4× sheet also places a ball and capsule at flight y 477.625 on a disposable canvas to compare silhouettes without moving a collision surface.

The ball gains a small vertical extension on the two tall review cases. The pixel steps are visible when enlarged. The capsule also changes height slightly and retains its paired marks. Meteor's beads are circular at all six captured sizes. The coloured star tips retain their five points and the gold ring is separate. No clipping, broken trails, sheared bricks or detached highlights were apparent in these frames. This is a desktop screenshot review. The earlier bounds correction remains in place. The 552,288-box sweep again bounded the edge error at 1.95 CSS px for both games, including the two review arenas. Very large boards where a circular bead cannot meet both bounds still require the separate axis fit described in the portrait audit.

[Signed gallery and round selection](https://github.com/Joefed98/brain-blitz-duel/tree/claude/retro-redesign-gallery/docs/mockups/retro-redesign) · [All comparison sheets](../screenshots/retro-redesign-build)

Each game sheet pairs the signed gallery with the build at native CSS size. Read across for play, mid-play, win, loss and RUN BANKED. The four rows show Easy and Expert at 390 × 844 and 375 × 667. The gallery has one scripted example per game. It repeats in both level rows and in both play columns for comparison.

| Signed round | Gallery and build | Original, gallery and build |
| --- | --- | --- |
| 3 | [Hover](../screenshots/retro-redesign-build/hover.png) | |
| 4 | [Breaker](../screenshots/retro-redesign-build/breaker.png) | [Court](../screenshots/retro-redesign-build/breaker-original.png) · [All bricks](../screenshots/retro-redesign-build/breaker-bricks.png) |
| 5 | [Pinball](../screenshots/retro-redesign-build/pinball.png) | [Table](../screenshots/retro-redesign-build/pinball-original.png) |
| 4 | [Blockzone](../screenshots/retro-redesign-build/blockzone.png) | |
| 5 | [Meteor](../screenshots/retro-redesign-build/meteor.png) | [Field](../screenshots/retro-redesign-build/meteor-original.png) |

[Uncropped Hover practice pages](../screenshots/retro-redesign-build/hover-edge.png) · [Uncropped Breaker practice pages](../screenshots/retro-redesign-build/breaker-edge.png) · [Pinball at 2×, tall](../screenshots/retro-redesign-build/pinball-390.png) · [Pinball at 2×, short](../screenshots/retro-redesign-build/pinball-375.png)

[Isolated experiments and replay evidence](retro-experiments.md) · [Meteor 15-column study](../screenshots/retro-redesign-build/meteor-study.png) · [Blockzone marker study](../screenshots/retro-redesign-build/blockzone-study.png)

## Size and screen use

Lengths are CSS pixels excluding glow. The Blockzone cell includes the inset around its bevel. Area is the full canvas including the in-world HUD divided by the full phone screen. The practice shell keeps the shared 52 px header area and 16 px bottom clearance. Hover and Breaker paint through the last 16 px on the existing background canvas. Their visible scenes now occupy 93.8% and 92.2% respectively on the tall and short phones, matching the signed scenes. The table measures the interactive canvas separately.

| Game | Screen | Piece | Gallery | Easy | Expert | Gallery area | Build arena and area |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Hover](../screenshots/retro-redesign-build/hover.png) | 390 × 844 | Saucer diameter | 31.1 | 31.1 | 31.1 | 93.8% | 390 × 776 · 91.9% |
| [Hover](../screenshots/retro-redesign-build/hover.png) | 375 × 667 | Saucer diameter | 29.9 | 29.9 | 29.9 | 92.2% | 375 × 599 · 89.8% |
| [Breaker](../screenshots/retro-redesign-build/breaker.png) | 390 × 844 | Paddle width | 78.0 | 104.0 | 33.4 | 93.8% | 390 × 776 · 91.9% |
| [Breaker](../screenshots/retro-redesign-build/breaker.png) | 375 × 667 | Paddle width | 75.0 | 100.0 | 32.1 | 92.2% | 375 × 599 · 89.8% |
| [Pinball](../screenshots/retro-redesign-build/pinball.png) | 390 × 844 | Ball diameter | 16.0 | 16.0 | 16.0 | 93.8% | 390 × 776 · 91.9% |
| [Pinball](../screenshots/retro-redesign-build/pinball.png) | 375 × 667 | Ball diameter | 15.4 | 14.7 | 14.7 | 92.2% | 375 × 599 · 89.8% |
| [Blockzone](../screenshots/retro-redesign-build/blockzone.png) | 390 × 844 | Cell side | 37.0 | 36.3 | 36.3 | 93.8% | 383 × 776 · 90.3% |
| [Blockzone](../screenshots/retro-redesign-build/blockzone.png) | 375 × 667 | Cell side | 28.0 | 28.1 | 28.1 | 92.2% | 296 × 599 · 70.9% |
| [Meteor](../screenshots/retro-redesign-build/meteor.png) | 390 × 844 | Head diameter | 23.2 | 22.7 | 22.7 | 93.8% | 390 × 776 · 91.9% |
| [Meteor](../screenshots/retro-redesign-build/meteor.png) | 375 × 667 | Head diameter | 22.3 | 19.0 | 19.0 | 92.2% | 375 × 599 · 89.8% |

## How the comparisons were made

Chromium at device scale 1 measured the practice canvas. A copy of that canvas rendered seeded simulation states with the production draw function and a controlled effects clock. The resulting frame was copied back at native resolution. The outer timer and score are frozen and do not report the saved run. Original comparisons render the same play states with the painters from `f2d73cc27` at their old arena sizes, in the same shell. They compare artwork, without claiming a revision 15 input log would produce those positions on Breaker 14.

For the finish columns the renderer saw the last playable tick, the end tick and then that stopped state again. The win/loss frame ages in ms were Hover 590/317, Breaker 527/643, Pinball 815/711, Blockzone 729/592 and Meteor 416/310. The bank frame uses the win at 2,370 ms. The in-world sequence has 950 ms before the marquee can start, with a longer wait if an earlier effect still owns the screen. Reduced motion goes directly to the final still. A successful finish and 200 points are different conditions. A Hover survival can earn less than 200 and a 200 can end in a crash.

The two edge sheets are direct, full-page Chromium screenshots of live practice after tapping Ready. They use touch input and a controlled clock, without substituting simulation states or painting to the canvases from the harness. The four frames per viewport are steps 1, 3, 7 and 11 of a sequence advancing 216 ms per step. On both phones the play area begins at y 52 and ends 16 px above the page bottom. The background layer fills the entire screen. In all eight Hover samples the last row contains 14–44 bright pink pixels (red and blue channels both above 130 with red above 135). In all eight Breaker samples the last row contains the #2EC8E0 rail. The gradient and grid continue below the paddle.

## Rule 3 measurements

For each game, both sizes and each level, a Chromium run traced `arc` and `fillRect` with the canvas transform on seed 301794028. The measured main shapes below are the outside of the craft rim, the widest paddle row, the chrome ball, the solid block face and the comet head. For Blockzone the piece was allowed to fall until visible. The first number is the measured width. The second is the largest calculated error at one edge of the sampled objects for that game. All values are CSS px. Rounding is for reporting only.

| Screen | Level | Hover | Breaker | Pinball | Blockzone | Meteor |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 390 × 844 | Easy | 31.05 / 1.61 | 104.00 / 1.86 | 16.00 / 1.95 | 32.41 / 1.96 | 22.67 / 1.92 |
| 390 × 844 | Normal | 31.05 / 1.61 | 78.00 / 1.86 | 16.00 / 1.95 | 32.41 / 1.96 | 22.67 / 1.92 |
| 390 × 844 | Hard | 31.05 / 1.61 | 40.86 / 1.86 | 16.00 / 1.95 | 32.41 / 1.96 | 22.67 / 1.92 |
| 390 × 844 | Expert | 31.05 / 1.61 | 33.43 / 1.86 | 16.00 / 1.95 | 32.41 / 1.96 | 22.67 / 1.92 |
| 375 × 667 | Easy | 29.86 / 1.55 | 100.00 / 1.79 | 14.73 / 1.88 | 25.05 / 1.52 | 18.96 / 1.84 |
| 375 × 667 | Normal | 29.86 / 1.55 | 75.00 / 1.79 | 14.73 / 1.88 | 25.05 / 1.52 | 18.96 / 1.84 |
| 375 × 667 | Hard | 29.86 / 1.55 | 39.29 / 1.79 | 14.73 / 1.88 | 25.05 / 1.52 | 18.96 / 1.84 |
| 375 × 667 | Expert | 29.86 / 1.55 | 32.14 / 1.79 | 14.73 / 1.88 | 25.05 / 1.52 | 18.96 / 1.84 |

Run `bun scripts/retro-bounds.ts` for the geometry calculations. The comparison uses axis-aligned envelopes before raster antialiasing, excluding glow, light trails, warning rings, HUD and post-game motion. It samples the pieces below. It does not certify every pixel of every irregular contour or every possible device.

- Hover projects the 13.5-unit disc and 40-unit pillars together at 1.15×. The gold star reaches 1.2 times its seven-unit radius. Its glow and dotted indicator do not collect. Chain stars use their simulation radius.
- Breaker uses the 44 × 20 brick box, a 12-unit paddle with a two-unit top highlight and a 6-unit ball radius. The script sweeps ball and capsule extents through the flight projection every quarter unit. The worst flight error is 1.27 px. The rail's inside edge is at the 8-unit wall.
- Pinball maps rail endpoints, pivots and moving tips, and checks the circle radii against both axes of that projection. The ball radius is 8 simulation units. The three bumper faces measure 40.90 and 39.33 px across. The table includes the additional half-unit outer stroke beyond the face checked by the script, giving a maximum vertical error of (20.45 + 0.5 − 20 × 0.95) × width / 390. Cast shadows are lighting. Flipper lengths are 62, 56, 52 and 50 world units from Easy through Expert. The 375 px layout has the largest ball edge error at 1.78 px.
- Blockzone uses 37-unit square cells with a two-unit inset per side. The well has 10 columns and 20 visible rows. Preview counts are 5, 3, 2 and 1.
- Meteor uses 19 columns and 34 rows. Row pitch and column pitch change independently. Head, tail, warp rings and star envelopes use circular art. The largest calculated error comes from the bonus star. The rock shader samples one, two or four occupied cells and clips to their footprint. Craters and irregular corners are interior artwork.

## Differences from the signed scenes

All games keep the production menu, typography floor, score visibility, timer and live data. These change label widths and positions. The gallery's staged totals, scripted hazards, paths, highlights and celebration timing are illustrative. In play the run determines the counters, the positions of impacts and the objects left on screen. The common marquee uses the game's actual totals and the existing submit hold. The gallery places its own bank later. The shared header was left alone.

### Hover, round 3

The craft and gate scale match. The camera follows the real vertical position and clamps at the course limits, so the craft can leave the centre line. Gates run into the top and bottom edges. The sky and lower gates use the same camera in the inset as in the field. Normal pipes use bright magenta, moving pipes violet-pink, split pipes violet and tight pipes hot pink with gold rims. Rails and fork arrows distinguish types without relying on hue. Gold stars, chains, shields and their counters reflect the deal. A fine gold rim makes the full disc readable around the flatter hull. Engine light, crash rotation and debris use the impact position. SLIPPED THROUGH requires a measured near lip, a completed pass and no active crash or immunity. The mid-play captures use real passages on seeds 1976446690 and 375698285. The gallery's scripted +1 is omitted because a scrape alone awards no point.

### Breaker, round 4

The build uses the gallery's brick painter. At a common phase the 44 × 20 samples match pixel for pixel on seven normal colours, gold, twin, triple and fire. Twin maps to MULTI and triple to SPAM. The approved LASER departure replaces the grey T with a green pixel emitter, white-hot beam and green glow. Only that sample differs. All powers retain their behaviour.

The gallery spaces columns 46 units apart and rows 22 apart. Live bricks abut horizontally on a 44-unit pitch with 24-unit row pitch so cracks, sliding rows and hits stay on their real boxes. Damage marks appear as HP falls.

The gallery uses nine rows and an 84-unit paddle. Easy has six rows and a 112-unit paddle, Expert twelve and 36. The aim guide follows the falling ball. The wall and paddle contact areas keep their size while the open flight interval maps to the available height. The paddle top is 30 units from the foot. Its lower strip can carry the held-power instruction. Gold bonus bricks can remain after a clear. The last destruction anchors the burst, including a clear on an ordinary brick. A loss animates a final miss beside the paddle even on a timeout.

### Pinball, round 5

The 390 × 820 simulation fixes the segmented arch, ramp entrances, targets, lock, posts, slings and flipper pivots. The gallery positions some features independently. Here the rail joins are rounded at the physical vertices. The table uses one continuous vertical mapping that preserves room around the three bumpers, with a shorter approach and drain on the compact phone. The flipper tips follow the projected real endpoints, so their apparent angles and separation differ from the illustration. The original launch meter, JOULZ progress, locked balls, jackpot and live multiplier stay functional.

The teal tunnel now ends at x 62, left of the first x 86 post. The decorative ball ride follows it. Six posts frame five green lane arrows and JOULZ letters. The lock hole stays at (306,184) with an 11-unit radius against the gallery's x 300 and proportional height. Its two stored balls can appear alongside it. The orbit spinner covers the physical 14–44 span instead of the gallery's 18–40. The ramp counter and three pink arrows moved from x 65 to x 75 to clear that orbit. The old 3/3 touched the rail. On the 390 and 375 captures the revised glyphs leave respectively eight and nine clear pixel columns between the bright cyan rail and pink text cores. The [4× crops](../screenshots/retro-redesign-build/pinball-counter.png) show both. The spinner and all contact positions stay fixed. The two gold lock arrows respond to actual lock availability. Event callouts appear on the real shot rather than at scripted times.

The pink rings, dark recessed faces, star inserts and halos keep the physical bumper centres. [Measurements and the separate closer-spacing proposal](retro-experiments.md#pinball--moving-the-bumper-cluster) quantify the gap. JACKPOT brightens when eligible. The centre bar, four targets and round inserts follow the actual target positions. The chevrons lead to the active ×2–×5 row. Lit targets, opened lanes, the plunger meter and held flippers reflect the captured run. Post caps, lamp brightness, perspective rays and offsets follow the actual table and its fitted projection.

A win replaces the wash with a rising gold colour blend and a faint additive highlight that preserves local shading. A loss dims the purple field from the top and sends a presentation ball down the centre after the simulated ball has gone. That keeps the drain visible without replaying a scored contact.

### Blockzone, round 4

The 37-unit cells scale continuously. The gallery rounds the cell down to an integer. The short phone leaves 39.6 CSS px per side because a full-width 10 × 20 square grid would need 750 px of height before the preview strip. Extending the well farther would clip rows or consume the safe inset. Its bottom now leaves five world units including the frame. The preview strip follows the level instead of always showing three. Two small amber pointers replace the yellow dotted line in revision 5. They follow the full 16-point low-stack threshold from the scoring level, measured from the floor. Easy uses ten rows, Normal and Hard four, and Expert five. The pointers sit outside the cells so the ghost and clear effects remain visible. Earlier cabinets keep their old guide.

The mid-play stack comes from seed 301794028 at tick 2334. After tick 1900 the player moved and dropped pieces in varied columns through the simulation. The perfect-run board is shown separately. The wave and grey bevels act on occupied cells only. The gallery stages a particular stack, while a low win can have only a few squares left to illuminate.

### Meteor, round 5

The signed layout uses 15 columns, as many square rows as fit, and a six-pixel side margin. The live layout uses six world units per side and keeps all 646 cells visible. Its projected cells are 20.00 × 21.55 and 19.23 × 16.39 CSS px. The gold head, round segments, bonus star and timer ring use the available local radius. Tail taper is limited to keep the last colliding bead visible. Shaded rocks use the gallery crater function on each actual footprint. Lanes, warp mouths, stars, warnings and tail length come from the deal. Easy can have no rocks. The Expert comparisons show the hazards. The escape and breakup originate on the real final cells, so a burst near an edge can leave the frame.

**Separate size proposal, pending approval.** A 22.3 px head over a 16.39 px row would overhang vertically by about 2.96 px per side on the compact phone. Horizontal zoom alone cannot correct that. For a closer match, test a new stamp with 15 columns and a fixed row count chosen for the shortest supported phone, using the same board for every participant. Rebuild and prove the routes, hazards, levels, speed and score distribution, keep 17 replayable and compare both phones before rollout. A cropped camera on 17 would conceal approaching rocks or exits. The [isolated study](retro-experiments.md) tests 15 × 23. Production remains unchanged.

## Replay evidence

`bun scripts/retro-redesign-proof.ts` verifies the stored server results and 58 frozen legacy digests from `f2d73cc27`. The stored 200s cover 83 Hover 14, 400 Breaker 15 and 12 Blockzone 5 runs across all four levels. Pinball 10 and Meteor 17 remain display-only. The full Blockzone sweep is additional evidence and includes the sampled deals.

### Blockzone revision 5

`bun scripts/retro-blockzone-proof.ts` runs all four levels. Pass a level name to reproduce one row. The proof checks 300 distinct seeds per level, rejects flags, and checks the existing 15-tick reaction and nine-tick gesture interval on the new simulation. It regenerates revision 5 checkpoints for historical inputs and for any searched ending. Every accepted result is graded by the revision 5 server replay.

| Level | Current limited player | Historical gestures | Searched closing moves | 200 / dealt |
| --- | ---: | ---: | ---: | ---: |
| Easy | 300 | 0 | 0 | 300 / 300 |
| Normal | 279 | 1 | 20 | 300 / 300 |
| Hard | 298 | 2 | 0 | 300 / 300 |
| Expert | 299 | 1 | 0 | 300 / 300 |
| Total | 1,176 | 4 | 20 | 1,200 / 1,200 |

**Separate oracle discrepancy.** At `scripts/blockfall-oracle.ts:26` the unrestricted oracle maps revision 4 to the 90-second zone. Passing 5 falls through to 3,600 ticks in `bfRunTicksFor` at `src/lib/arcade/blockfall.ts:499`. The real revision 5 game and the limited player run for 5,400 ticks. On Normal deal indices 0, 1, 77 and 299 the unchanged unrestricted planner returned 200, 200, 184 and 197 on 5. Those runs are separate from the proof table. The existing oracle, call sites, historical proof inputs and checks remain unchanged.

### Initial Hover candidate audit

The previous deal witnesses provided the candidate list. The revision 14 search used `hoverProofTaps` with beam width 160 and stopped at 24 successes per level or exhaustion. Every rejected score was reproduced in a second run. A rejection means this particular input sequence fell short. It does not establish that 200 is impossible for the seed.

| Level | Previous | Tried | 200 | Under 200 | Score range of misses | Untested |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 100 | 45 | 24 | 21 | 180–198 | 55 |
| Normal | 100 | 55 | 24 | 31 | 142–197 | 45 |
| Hard | 79 | 79 | 19 | 60 | 97–198 | 0 |
| Expert | 81 | 81 | 16 | 65 | 47–195 | 0 |

Counts below show how many rejected runs missed each scoring maximum. Several deficits can occur together. Crashing is a finish condition and does not itself rule out 200.

| Level | Crashed | Core below 120 | Chains below 30 | Gold below 20 | Tight below 20 | Centre below 10 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Easy | 2 | 0 | 4 | 0 | 18 | 7 |
| Normal | 27 | 21 | 11 | 1 | 17 | 4 |
| Hard | 59 | 28 | 43 | 37 | 26 | 17 |
| Expert | 65 | 27 | 21 | 57 | 34 | 31 |

The larger collision disc reduces clearance at the lips. The search now has to route that disc while collecting gold and chains and holding the tight line. The [expanded search](retro-experiments.md) now provides 100 verified courses per level without installing a deal bank.

## Pending review

The previous live-stamp proposals and historical pin remain in [draft #742](https://github.com/Joefed98/brain-blitz-duel/pull/742). The nine proof replacements remain withdrawn. The Blockzone oracle and call-site changes remain on hold. No checks, simulation, generation, scoring, stamp, deal or lockfile changed in this visual pass.

The fixed-aspect assertion in `scripts/arcade-play-check.ts:700` still expects 390 × 727, 420 × 784, 390 × 820 and 468 × 868 for Hover, Breaker, Pinball and Meteor respectively. The responsive canvases have the actual slot aspect. Blockzone keeps the fixed square grid. Any change to that assertion needs separate review.

An earlier browser run logged two duplicate React key warnings for key 1 during Breaker. Its live court draws to canvas. The only mapped children in the puzzle component are distinct array indices on the reveal. Twelve additional practice launches across two reviews with an owner-stack diagnostic and repeated paddle drags did not reproduce the warning. No source was established and no key was changed.

The first five-game browser run also timed out measuring Hover and averaged 37.7 ms per Pinball frame. An isolated Hover retry completed the layout measurements. Repeating the full five-game check gave frame times of 19.8 ms for Hover, 17.6 for Breaker, 23.8 for Pinball, 17.9 for Blockzone and 18.6 for Meteor. Only the four portrait assertions failed on the repeat.
