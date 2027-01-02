# Logic, Joulz and Retro review · 27 December

For the update **after the gameplay batch deploys**. Keep this PR in draft. Nothing was tried on a phone.

Chromium at 375 × 667 and 390 × 844, starting from batch commit `8bbfab94a`. The named batch advanced during review. All 35 games have live before and after sheets. These use practice stages in the repository’s Chromium harness with seeded Logic deals, scripted moves, arcade audit inputs and direct gestures. These are play samples, not frame-locked replays. The press strips show the final build at rest and held down. The lowest measured controls and play surfaces in the reviewed frames leave at least 16 CSS px clear.

I compared the signed look, finish and performance box from `claude/signed-pack-dec24` with play and the existing build comparisons. The finish and box links are those earlier batch sheets. I did not replay every win and loss to the box on this branch. The signed originals stay in the pack.

I kept Logic’s game-specific completion sequences, Retro’s space scenes and the Joulz instrument layouts. They already convey the outcome or play state. I kept the performance boxes tied to the stored score parts even where a mockup used different labels. The new cues add no words or points. All work is CSS and canvas drawing or layout. No baked assets were needed. No changes to simulations, scoring, clocks, deals, stamps, assertions or bun.lock.

The Number, Speed and Pattern review is in [number-speed-pattern.md](number-speed-pattern.md).

[Five Joulz contacts](contacts.png) · [Retro finishes at 260, 370 and 620 ms](signs.png) · [Bounds for all 17 arcade games](README.md#solid-edges)

The contact pairs sample the same Chromium canvas immediately before and after the discharge draw call, mid-frame. They isolate the light from subsequent layers. The two sign rows exercise the finish painters directly with a win and a loss.

## Logic

- [Box Six](sudoku.jpg) — Check the dark edge below the cage grid and press Pencil beside Clear. [Finish](../build-sheets-dec-2026/sudoku/finish-win.jpg) · [Box](../build-sheets-dec-2026/sudoku/box-win.jpg)
- [Hanoi](tower.jpg) — Press Undo under the wooden platform and watch the key settle without shifting the dock. [Finish](../build-sheets-dec-2026/tower/finish-win.jpg) · [Box](../build-sheets-dec-2026/tower/box-win.jpg)
- [Polypotions](tubes.jpg) — Compare the ledge under Undo with the glass shelf above it. [Finish](../build-sheets-dec-2026/tubes/finish-win.jpg) · [Box](../build-sheets-dec-2026/tubes/box-win.jpg)
- [Safe Cracker](safe.jpg) — Turn the first dial and press Try. The brass face sinks while the number stays in place. [Finish](../build-sheets-dec-2026/safe/finish-win.jpg) · [Box](../build-sheets-dec-2026/safe/box-win.jpg)
- [Mosaic](nonogram.jpg) — Check the pressed Fill key against the raised Cross, Undo and Reset keys. [Finish](../build-sheets-dec-2026/nonogram/finish-win.jpg) · [Box](../build-sheets-dec-2026/nonogram/box-win.jpg)
- [Colour Flood](flood.jpg) — Check both banks of paint. Kept the existing pot depression and white ring because the colour changes on contact. [Finish](../build-sheets-dec-2026/flood/finish-win.jpg) · [Box](../build-sheets-dec-2026/flood/box-win.jpg)
- [Minefield](minesweeper.jpg) — Compare the Reveal and Flag keys against the bevel on unrevealed squares. [Finish](../build-sheets-dec-2026/minesweeper/finish-win.jpg) · [Box](../build-sheets-dec-2026/minesweeper/box-win.jpg)
- [Tents and Trees](tents.jpg) — Press Undo beneath the campsite and check the green ledge against the dark landscape. [Finish](../build-sheets-dec-2026/tents/finish-win.jpg) · [Box](../build-sheets-dec-2026/tents/box-win.jpg)
- [Shikaku](shikaku.jpg) — Look below the white board for the thin navy edge and soft shadow beneath the coloured regions. [Finish](../build-sheets-dec-2026/shikaku/finish-win.jpg) · [Box](../build-sheets-dec-2026/shikaku/box-win.jpg)
- [Lamplighter](lightup.jpg) — Check that the blue keys depress without moving the lit grid or its clues. [Finish](../build-sheets-dec-2026/lightup/finish-win.jpg) · [Box](../build-sheets-dec-2026/lightup/box-win.jpg)
- [Ball Tracker](balltrack.jpg) — Watch the wooden Undo key beside the gold Go key, just below the buckets. [Finish](../build-sheets-dec-2026/balltrack/finish-win.jpg) · [Box](../build-sheets-dec-2026/balltrack/box-win.jpg)
- [Trail](trail.jpg) — Check the key press under the route and the clear space under Reset. [Finish](../build-sheets-dec-2026/trail/finish-win.jpg) · [Box](../build-sheets-dec-2026/trail/box-win.jpg)
- [Loopline](fences.jpg) — Trace a segment, then press Undo under the blue grid. [Finish](../build-sheets-dec-2026/fences/finish-win.jpg) · [Box](../build-sheets-dec-2026/fences/box-win.jpg)
- [Regions](fillomino.jpg) — Check the separate colour palette and the depth of Undo underneath it. [Finish](../build-sheets-dec-2026/fillomino/finish-win.jpg) · [Box](../build-sheets-dec-2026/fillomino/box-win.jpg)
- [Island Link](bridges.jpg) — Load Interlock first. The islands should still sit on open water, without an inset wooden frame. [Finish](../build-sheets-dec-2026/bridges/finish-win.jpg) · [Box](../build-sheets-dec-2026/bridges/box-win.jpg)
- [Crowns](queens.jpg) — Compare the purple key faces under the crown grid, especially Pattern on the shorter screen. [Finish](../build-sheets-dec-2026/queens/finish-win.jpg) · [Box](../build-sheets-dec-2026/queens/box-win.jpg)
- [Round Trip](roundtrip.jpg) — Press Undo below the map. The red route and distance stay clear of the controls. [Finish](../build-sheets-dec-2026/roundtrip/finish-win.jpg) · [Box](../build-sheets-dec-2026/roundtrip/box-win.jpg)
- [Codebreaker](codebreaker.jpg) — Check the ledge beneath Lift and the clearance below the peg handles. [Finish](../build-sheets-dec-2026/codebreaker/finish-win.jpg) · [Box](../build-sheets-dec-2026/codebreaker/box-win.jpg)

## Joulz

- [The Reactor](reactor.jpg) — Watch below Alarms for cyan when cleared and red on a miss, between the title and the lamps. [Finish](../build-sheets-dec-2026/reactor/finish-win.jpg) · [Box](../build-sheets-dec-2026/reactor/box-win.jpg)
- [The Storm](storm.jpg) — Take a hit. Red forks appear behind the gold spark and fade during cover. [Finish](../build-sheets-dec-2026/storm/finish-win.jpg) · [Box](../build-sheets-dec-2026/storm/box-win.jpg)
- [Charge & Bank](chargebank.jpg) — Watch a successful Charge press for light on either side of the bolt, clear of the gain figure. [Finish](../build-sheets-dec-2026/chargebank/finish-win.jpg) · [Box](../build-sheets-dec-2026/chargebank/box-win.jpg)
- [Circuit Duel](circuit.jpg) — Turn a tile and watch the cyan discharge stay inside its square. [Finish](../build-sheets-dec-2026/circuit/finish-win.jpg) · [Box](../build-sheets-dec-2026/circuit/box-win.jpg)
- [The Divide](divide.jpg) — Capture a beacon. Two gold sparks break away inside the expanding ring. [Finish](../build-sheets-dec-2026/divide/finish-win.jpg) · [Box](../build-sheets-dec-2026/divide/box-win.jpg)

## Retro

- [Hover](hover.jpg) — Follow the banked sign above the star field as two glints travel to opposite corners. [Finish](../build-sheets-dec-2026/hover/finish-win.jpg) · [Box](../build-sheets-dec-2026/hover/box-win.jpg)
- [Breaker](breaker.jpg) — Watch the finish sign after the last brick. The pixel ball and power capsules keep their outlines. [Finish](../build-sheets-dec-2026/breaker/finish-win.jpg) · [Box](../build-sheets-dec-2026/breaker/box-win.jpg)
- [Pinball](pinball.jpg) — Check the moving lights three quarters down the table, clear of the flipper art. [Finish](../build-sheets-dec-2026/pinball/finish-win.jpg) · [Box](../build-sheets-dec-2026/pinball/box-win.jpg)
- [Blockzone](blockfall.jpg) — Check the bright rails at bank time against the dark well and neon blocks. [Finish](../build-sheets-dec-2026/blockfall/finish-win.jpg) · [Box](../build-sheets-dec-2026/blockfall/box-win.jpg)
- [Touchdown](touchdown.jpg) — Check the banked sign over the lunar sky. The touchdown pad and plume retain their silhouette. [Finish](../build-sheets-dec-2026/touchdown/finish-win.jpg) · [Box](../build-sheets-dec-2026/touchdown/box-win.jpg)
- [Rally](rally.jpg) — Compare the bottom paddle clearance, then the sign near the top on a win. [Finish](../build-sheets-dec-2026/rally/finish-win.jpg) · [Box](../build-sheets-dec-2026/rally/box-win.jpg)
- [Tempo](beat.jpg) — Check the strike pads above the bottom strip and the rail lights after the last note. [Finish](../build-sheets-dec-2026/beat/finish-win.jpg) · [Box](../build-sheets-dec-2026/beat/box-win.jpg)
- [Meteor](snake.jpg) — Watch the glints separate from the centre of the sign over the space board. [Finish](../build-sheets-dec-2026/snake/finish-win.jpg) · [Box](../build-sheets-dec-2026/snake/box-win.jpg)
- [Spacewalk](cross.jpg) — Check the bottom dock above the strip and the sign low over the lanes. [Finish](../build-sheets-dec-2026/cross/finish-win.jpg) · [Box](../build-sheets-dec-2026/cross/box-win.jpg)
- [Wavefront](wavefront.jpg) — Check ship clearance and the banked sign over the wave finish. [Finish](../build-sheets-dec-2026/wavefront/finish-win.jpg) · [Box](../build-sheets-dec-2026/wavefront/box-win.jpg)
- [Fission](burst.jpg) — Check that both arrows clear the bottom strip and the banked sign appears above the cannon. [Finish](../build-sheets-dec-2026/burst/finish-win.jpg) · [Box](../build-sheets-dec-2026/burst/box-win.jpg)
- [Gold Rush](goldrush.jpg) — Look for the gold glints over the mine at bank time, separate from the existing drill sparks. [Finish](../build-sheets-dec-2026/goldrush/finish-win.jpg) · [Box](../build-sheets-dec-2026/goldrush/box-win.jpg)

## Solid edges

These are source derivations in CSS pixels, checked against the two portrait views. Compare a solid edge with the same camera's projection of its collision edge. Lights, shadows, exhaust, labels and trails have no solid surface. The hit area of a button may intentionally include extra finger space. Treating that space as a moving collider would give a misleading measurement.

Neither new painter receives a game object. The Joulz painter takes a point, radius, event age and colour, saves the canvas, paints light for ages 0 through 14, then restores it. Its only return is void. The two Retro sign paths pass position, dimensions, age, colour and the motion preference. The sign is drawn at the end, outside live collision play. It adds zero pixels to each live silhouette. Both effects use existing frame ages. The Retro footer changes the size available to the camera, so the comparisons below use the final projected dimensions. The three full-slot declarations follow the same revision conditions as their portrait renderers.

All renderer names refer to [src/lib/arcade](../../../src/lib/arcade). The checks in the PR supplement this review. This is not a pixel sweep of every animation frame.

| Game | Where to verify the edge | Bound or input correspondence |
|---|---|---|
| The Storm | storm2, stormClear | The lane fills stormLaneBand, the orb uses STORM_ORB_R, and the wall and ring use their live segments and thickness. The gold spark ends at radius 9. The red hit light runs behind that ring. No added solid width. |
| Charge & Bank | chargebankLook2, ChargebankPads | No moving collider. cbLook2Zones places the controls using the same canvas dimensions as the painted pads. The discharge originates at the charge centre. No control moves. |
| Circuit Duel | circuit2, ctLayout and ctCellAt | No moving collider. Tile column and row are projected at half-cell offsets in the same grid that takes the turn. Maximum bolt reach along x is 1.4 × 0.32 cell, less than half a cell. |
| The Reactor | reactor2Layout, reactor2KeyAt, reactor2TileAt | No moving collider. Keys and tiles read the same layout as the painter. The flash is at the alarm panel centre, 46 units below its top, when the prompt is down. |
| The Divide | divide2, divide-check §8 | The grid projection places cell centres within 0.01 px. The hot core and wire together differ by at most 2 px from the hit radius on each axis in the bounds check. Gold light uses a captured beacon, separate from both cores. |
| Hover | hoverRace | The jacket spans the wall edges. SHOWN expands the saucer radius by 2 / ZOOM before display scaling. At a scale no greater than ZOOM that is at most 2 px. |
| Breaker | breakerArc, arcView and flightY | Project brick and paddle edges with the same vertical map as play. flightY uses the ball radius on either side of a slope change. The capsule allowance is 2 px per side of its catch box. |
| Pinball | pinballSigned, flipper and paint | Wall stroke width is 2 × PIN_WALL_R. The cabinet supplies ball and bumper radii. Even the bright flipper outline now adds at most 2 × (390 / width) to PIN_FLIP_R at either endpoint. Multiplying by width / 390 gives at most 2 px along the taper. |
| Blockzone | blockzoneNeon | The well is BF_W × BF_H cells of side L.s. Active and fixed blocks use those same cell indices with BF_HIDDEN removed. Bevels stay in the cell. Zero displacement of the grid. |
| Touchdown | touchdownMoon, touchdown2-check | The level check compares left, right and top of each drawn pad with padL, padR and padY independently, each within 2 px. The sign never enters the landing calculation. |
| Rally | rallyTable, ball and bumper | At the same projected centre and depth p.s the solid ball radius adds 1.2 px and a bumper adds 1.5 px to the respective scaled sim radii. The hit ring is light. |
| Tempo | beatSignal, signalX | Timing and lane determine a hit. At y = cam.hit the perspective inset is zero, so boundary i is exactly width × i / lanes. The note and pad reference the same lane. |
| Meteor | meteorLoops, meteorBoard and fitted | The projected pitch is width / 19 by height / 34 with the footer excluded. A centred diameter between the larger pitch minus 3.8 and the smaller plus 3.8 differs at either edge by at most 1.9 px. |
| Spacewalk | crossDocks | Traffic spans the simulated nose and tail. The centred suit is 44 across against 40, giving (44 − 40) / 2 × width / 390, or 1.92 and 2 px. |
| Wavefront | wavefrontSigned, FLEET_ART.hero | The 27 × 21 sprite at two units per square measures 54 × 42 against FLEET_SHIP_W × FLEET_SHIP_H of 52 × 40. Centring removes the old upward bias. A one-unit margin plus at most half a 2 px grid step gives at most 2 px in the reviewed views. |
| Fission | burstChamber | Use burstRadius or fusionRadius from the sim. The vertical centre is (bottom + top) / 2 and the scaled radius is (bottom − top) / 2, recovering exactly the two projected edges. |
| Gold Rush | goldrushDeep, goldrush3-check | The digger and drill proof records the painted extents through more than 200 digs and requires at most 2 px outside the occupied cells. |

## Live renderer observations

On the post-polish Chromium bundle, 3,859 calls across the 34 arcade views produced zero differences in the serialised simulation state. The live surfaces measured 375 × 599 and 390 × 776, starting below the 52 px header and leaving 16 px clear at the foot. The numbers below are calls, including redraws of a tick. They are not performance measurements.

I used a temporary copy of the built practice harness. I wrapped the named draw functions before loading the page, entered practice and ran the same input recipes as for the play sheets. For each call I compared the second argument immediately on entry and in a finally block on exit. I serialised enumerable state with JSON, converting Maps and Sets to entry arrays and bigint values to strings. This samples net state changes. The code review above covers what the new painters can access. The repo’s separate arcade-fx-check compares drawn and undrawn runs for its own registered revisions.

| Game | Renderer | 375 × 667 calls | 390 × 844 calls | State differences |
|---|---|---:|---:|---:|
| Hover | `drawHoverRace` | 172 | 246 | 0 |
| Breaker | `drawBreakerArc` | 152 | 178 | 0 |
| Pinball | `drawSignedPinball` | 57 | 134 | 0 |
| Blockzone | `drawBlockzoneNeon` | 134 | 164 | 0 |
| Touchdown | `drawTouchdownMoon` | 192 | 116 | 0 |
| The Reactor | `drawReactor2` | 41 | 69 | 0 |
| Rally | `drawRallyTable` | 57 | 78 | 0 |
| Tempo | `drawBeatSignal` | 71 | 86 | 0 |
| Meteor | `drawMeteorLoops` | 184 | 154 | 0 |
| Spacewalk | `drawCrossDocks` | 104 | 116 | 0 |
| Wavefront | `drawSignedFleet` | 72 | 84 | 0 |
| Fission | `drawBurstChamber` | 99 | 98 | 0 |
| Gold Rush | `drawGoldrushDeep` | 148 | 114 | 0 |
| The Storm | `drawStorm2` | 111 | 103 | 0 |
| Charge & Bank | `drawChargebank2` | 85 | 111 | 0 |
| Circuit Duel | `drawCircuit2` | 66 | 96 | 0 |
| The Divide | `drawDivide2` | 80 | 87 | 0 |

Across the 70 sampled play views, none of the visible elements in the game column with computed text-overflow set to ellipsis had scrollWidth greater than clientWidth. Buttons, links, inputs, button roles and arena rectangles were also checked against the bottom strip during capture. The 17 Logic games with action docks were sampled while holding a key as well. Colour Flood uses paint pots instead of that dock.
