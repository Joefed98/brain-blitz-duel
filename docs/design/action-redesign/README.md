# Action review · round 2

The references are the approved upgrades on gallery commit a62526873. All captures use headless Chromium through a local shim for /usr/bin/chromium. No physical devices were used.

## Remaining differences and reasons

- **Shared screen.** Practice uses its 52 px header, actual controls, Archivo, existing corner treatment and 16 px bottom clearance. The gallery has a 60 px illustrated header, a category border and no clearance. That leaves eight fewer pixels of arena at either height. The live portrait world fills this area. The desktop rotor retains its fitted aspect. Live counters, text widths, times, lighting, popups, poses, streaks and effect phases follow the deal and tick. The comparison uses a static practice header, so its clock and score are independent of the pictured tick.
- **All finishes.** The result selects a staged close-up. The gallery's 4.4 seconds are compressed into 1.98 seconds to fit the existing hold. RUN BANKED holds until the shared reveal, which owns points. Reduced motion skips to the end. The win conditions shown are completing the stretches, reaching the full height line, surviving the tower and clearing the corridor without crashes. Older intro recordings remain gated by stamp.
- **Grappler 20.** The reference scripts two grips and two platforms. The build centres the actual pair when it fits, holds through the swing, and shows the real grip count, heights and sliding tracks. Easy has one grip in the pictured section. On longer stretches the camera reframes for the next grip or landing and follows at the edge. A section without nearby platforms can still show none. The original Easy and Normal examples were about 550 and 326 world px from the nearest ledge. The new examples deliberately show platform sections. Deck width and thickness follow the deal. Canopy and river positions, gate counts, chase, flexing rope, background cache, particles and streak chip follow gameplay. There is no scripted dotted arc. The 24 cached phases per pose fit the complete Captain inside the projected 28 × 28 body. Vertical projection is steeper between world heights 270 and 690 to enlarge the swing band while preserving the canopy and river. The sprite shrinks outside that band. Its proportions follow the viewport.
- **Moon Climb 7.** Live wall contact sits at 64% of the shaft after takeoff. The real floor stays visible at the start. The live moon, skyline, scrolls, blades, flow, hold ring and GRAB follow progress and inputs. The 26 × 52 body scales independently in each direction. The gallery's box overlay is omitted. The gallery brushes for vines, ice and lanterns are fitted to real patches and pickups. Leaves and frost stop at the patch ends, and collectible lanterns have no extra bob. The examples have one available lamp above the hero rather than the staged pair. The selected Easy section has another vine opposite instead of ice.
- **High Rise 14.** The camera uses the same horizontal scale and origin for the entire crane track, carried block, its cut and the landing interval. The target support width is 13% of the screen rounded to pixels, capped at the scale that keeps the entire track visible. Thus a 50 px Expert support is 50 px at 390 and 48.1 px at 375. A narrower cut or a special piece can be smaller. The non-colliding facade broadens by 0.72% of screen width per floor toward the plinth. Its windows, gold floors, offsets and city height follow the run. It continues under the starting slab for visual depth. The slim 40 px row holds NEXT. LIVES and wind remain to explain saves and drift. GOLD counts landed blocks, a perfect adds one scoring unit up to the existing cap, and the callouts omit illustrative points. The loss uses the larger staged topple.
- **Roofbound 15.** The one open wall per seeded row, crash border, wall indicator, streak and timing differ from the staged fly-through. A tap crosses and a swipe changes to an adjacent wall. The camera and lift interpolate between the first and last four contact ticks of the 19-tick transfer. The runner's silhouette is contained in the sprite envelope. The cave is sampled at about 140,000 pixels with reduced draw distance, grain and bloom for frame cost. Lit faces mark the blocked interval. Individual teeth, sparks and lava highlights are decorative.

## What Moon Climb deals

The seeded generator chooses each wall's first patch at 520–819 world px, subsequent gaps with altitude and jitter, lengths of 70–159 px, surface kind, hazards and ride opportunities. Level settings below are inputs to generation. Witness validation can reject a route. The generator chooses the lantern's x, starting height, start tick and rise speed. The 900-tick lifetime, elapsed ticks, camera, pickup flags and riding state control visibility. No extra collectibles are painted.

| Level | Gap multiplier | Ice probability | Planned lanterns | Rise per tick in 1/256 px |
|---|---:|---:|---:|---:|
| Easy | 1.8 | 30% | 6 | 144 |
| Normal | 1 | 40% | 6 | 192 |
| Hard | 1 | 65% | 6 | 192 |
| Expert | 0.8 | 88% | 4 | 256 |

A scan of 32 seeds per level found no pair of uncollected lamps within 390 world px above the hero in the sampled windows. These were ticks 120–1050 on Easy, Hard and Expert and 1400–2150 on Normal. This is a sample, not a restriction on other deals.

## Comparison sheets

[Grappler](grappler.webp) · [Moon Climb](moon-climb.webp) · [High Rise](high-rise.webp) · [Roofbound](roofbound.webp)

Each sheet has Easy, Expert, Normal mid-play, win and loss at 390 × 844 and 375 × 667 with a size table. Arena share includes the HUD and uses the whole screen as denominator. Piece sizes are projected design dimensions before pose and rasterization. The gallery has no difficulty selector. Its first three frames use 0.74, 1.42 and 2.15 seconds. Finishes use round 2 except Roofbound round 4. Practice columns composite the production draw functions on simulated states into the measured practice frame. Win and loss are Normal at 1420 and 810 ms into the finish, except High Rise loss at 954 ms.

| Game | Seed source | Easy tick | Expert tick | Normal tick |
|---|---|---:|---:|---:|
| Grappler | First recorded ladder route per level | 515 | 420 | 1918 |
| Moon Climb | 154887 Easy and Normal, 234077 Expert | 763 | 410 | 1416 |
| High Rise | First proved v12 deal per level | 1080 | 1080 | 1800 |
| Roofbound | 12345 | 45 | 45 | 1800 |

## Rule 3 measurements

[Four figures](bounds.png) · [Raw edge measurements in CSS pixels](bounds.csv)

I instrumented a temporary browser bundle to clear the backing canvas immediately before each relevant draw, preserving the current transform and the production clips. At 1× I read every pixel with alpha greater than zero, counted the outside edge of each covered pixel, and compared left, top, right and bottom with the projected sim coordinates. The absolute column includes both inset and overrun. Values are rounded upward to 0.001 px. Effects, the HUD and noninteractive finishes are excluded.

| New stamp | Geometry compared | Draws | Largest outward error | Largest absolute edge error |
|---|---|---:|---:|---:|
| Grappler 20 | Centre ± 14, applying the same world projection to each edge | 104 | 0.474 | 1.497 |
| Moon Climb 7 | Centre ± 13 horizontally and ± 26 vertically | 16 | 0.862 | 1.211 |
| High Rise 14 | Active x through x + w | 8 | 0.865 | 0.865 |
| High Rise 14 | Top support x through x + w | 8 | 0.603 | 0.603 |
| Roofbound 15 | Projected foot anchor against the contacting wall | 87 | < 0.001 | < 0.001 |
| Roofbound 15 | Gate edge midpoints against the projected tick interval | 2034 | < 0.001 | < 0.001 |

Both sizes include all four levels. Hard samples use ticks 480, 245, 1080 and 45 respectively and Moon seed 51940. Additional pose probes exercise each Grappler hang and jump phase, four Moon mode values, and all transfer ticks of side moves and flips across four starting walls. These additional probes vary display inputs on captured states. They are separate from the replay proofs. High Rise only tests horizontal overlap. The vertical slab edges use its drawing row.

Roofbound has no rectangular body collision. Its test uses the current wall while grounded and during the first four ticks, the destination in the last four and no wall in between. I compared the drawing anchor with a point 0.6 arena heights from the vanishing point along that wall's rotated normal. I compared each visible-depth face edge with the radius calculated from its gate tick, using focal length 0.92 × width, wall distance 1.6, contact depth equal to focal length × 1.6 / (0.6 × height), and 0.15 depth units per tick. Those measurements are vector coordinates before cave downsampling. The separate 168 runner draws stayed within 0.792 px outward of the nominal sprite envelope. The inset of a moving limb inside that envelope has no collision meaning. These measurements establish sampled registration for the listed geometry. They do not certify every pixel of every obstacle, effect or possible deal.

## Replay coverage

The base fixture contains two grades per game and level from f2d73cc27. Only telemetry fields are excluded. The new check plays all 112 listed Grappler courses and 1,040 High Rise deals. Moon Climb validates a witness in generation with a bounded retry and a proved fallback. Roofbound always changes the clear wall by one, two or three quarter-turns. Even Expert leaves 42 ticks from the last blocked tick to the next row. Two 19-tick moves with a three-tick gap fit, and the oracle alternates double and direct routes. The server sample covers 16 seeds per level for each of these two games.

## Checks

The full self-replay passed all 382 entries. The game suites, shared checks and isolated run total 12 passes and 22 failures. All 16 portrait comparisons failed at line 700. The isolated Roofbound run averaged 26.3 ms over 939 ticks against a 17.0 ms baseline. That passes both 29.5 ms and 33.4 ms limits. The maximum step was 44.2 of 45 px per tick. The isolated command still exits with a layout failure.

[Every check, exact lines and unapplied proposals](checks.md)
