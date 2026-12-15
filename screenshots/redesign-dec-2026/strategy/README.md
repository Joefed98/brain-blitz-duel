# Strategy review · Expert additions and compatibility

[Expert candidates and exclusions](experts/README.md) · [All 13 failures and proposed changes](check-proposals.md) · [375 × 667 comparison](investigations.md#short-screen-review)

[Input fidelity, timing and Expert variety](input-review.md) · [New eight-second playback captures, stills and replay proof](intros/README.md) · [Current verification](verification.md)

## Third visual pass

[Gemstone score, screen fit and demo investigations](investigations.md) · [Coral Pop layout](coral-layout.jpg) · [Roof descent](coral-roof.jpg) · [Rainbow Bridge layout](rainbow-layout.jpg)

Reference [eb72417462](https://github.com/Joefed98/brain-blitz-duel/tree/eb72417462/docs/mockups/strategy-redesign) on the gallery branch. This is the full list of differences I found in the compared frames and implementation.

## Differences shared by all three

* The shared app header stays as shipped, including its type, live counter, best, timer, progress line, menu, insets and vertical footprint. The gallery uses a 60 px sample header. The practice frame is held while the game canvas advances. Its outer values are independent of the captured tick. For Rainbow Bridge the harness presses Release in practice to mount DROP AGAIN before holding the frame. The 1 in its header comes from that practice drop.
* The gallery scripts one run with illustrative gestures, timing, scores and effects. Easy and Expert here are the opening states of actual deals. The reference repeats its opening or uses the alternative zoom. The other frames use a Normal run. Seeded colours, quantities, time, routes, lighting phases and the exact density and positions of highlights, particles and clouds differ. The app uses its existing hold duration, effects settings, fonts and reduced-motion path.
* RUN BANKED uses two clipped corners, a gold top edge on wins and the game's actual outcome and counters. It occupies the lower part of the existing canvas and can cover goals or scenery. The gallery uses an example total and component breakdown in a larger panel. The app waits for the server reveal to display the awarded breakdown. No score has been inserted into the panel.
* Incompatible Coral Pop and Rainbow Bridge intro logs stay behind the compatibility gate. The two new versioned Normal bundles use the existing fallback. Matching live rows retain priority. The original recordings, results and saved inputs are unchanged.

## Gemstone · round 3

* The board keeps its responsive integer cells and real hit grid. The tall grid is one pixel shorter per row than the reference. Short cells are a pixel narrower. The sockets, border, exact facets, glow and callout type use the production painters. The goal icons and sparks share the original goal centre constrained to the available icon space.
* Five, six or eight actual goals, their counts, ice, chest positions, hints and Overcharge follow the live game. The mock always shows six. The wooden chest uses the shipped shaded render with a vector fallback while loading.
* The gold wave clears outwards from the board centre, with lit gems and round gold particles. The loss freezes real remaining cells in a diagonal sweep. The exact progression, final empty cells, shards and flash differ with the last move and hold. The captured winning run completes its goals with three treasures.

## Coral Pop · round 3

* The full tank spans about 385 px at 390 and 315 px at 375. The backdrop extends to both screen edges. The short viewport still has about 30 px of water on each side, with the ceiling and danger markers confined to the playable tank. The gallery scales its horizontal pitch separately from the available drop height. The build fits the complete trajectory, bank walls, full power arc and launcher with a single scale. No collision space is removed. The grey slab spans exactly the space between those walls. It grows in real 29-unit steps. Its strata, lit edge and the timing of each drop follow the live game. The gallery illustrates a smoother moving edge. The side water stays visible outside the slab. The navy water, subdued shafts and small plants run to both edges. Plant density and position follow the available width.
* The reef has alternating ten and nine slots, actual gaps, six chests, difficulty-specific colour sets and eight to twelve opening rows. The reference illustrates nine rows. The launcher, next ball, degree of arc fill, creature print, aim guide, danger diamonds, chip widths, sand and coral placement follow the app's scale and actual inputs. The line is 94 world units above the gun, triggered by the lower edge.
* The win lights the water behind the launcher with soft radial gradients and spreading pools of light at the seabed, and celebrates up to two earned chests. The rays, amount of spray and positions differ with the last real reef. The ambient light and sparks extend across the side water. The beam origins stay with the opened chests. The mock starts with a composed cluster. The loss desaturates the real stranded bubbles and labels the crossing. Remaining launcher, line, last-shot effects and chest flight positions vary accordingly.

## Rainbow Bridge · round 4

* The gallery positions objects relative to screen width and zooms a staged path. The app uniformly fits the full 390 × 730 world above the real dock. The 375 view has about 42 px of scenery per side. The sky, sun and floating clouds span the screen, including sunset. The active HUD, pieces and paths remain within the central world and look smaller on the short screen. Layered clouds continue below the inset dock to the bottom edge. The translucent dock has 12 px side margins and keeps the 48 px button height and legible labels. Four controls share the row during a drop, while the gallery shows three. The hidden dock leaves its footprint on end so the camera stays fixed.
* The opening views are level one. The gallery uses level three and a level-seven sunset for its zoomed view. The extra sunset pair uses a real level-seven drop in the build. The actual coin is 36 world units across all difficulties. The brass outlet starts nine units below the ink HUD. The ribbon follows each logged polyline, including straight segments, corners and gaps between pen lifts. The reference draws a smooth example curve.
* The birds use four wing poses and native 52 × 32 boxes, with outlines and close shadows. The gallery uses a separate offset shadow and differently timed wings. Counts, spacing, moving obstacles, clovers, trick clouds, pot widths, rim positions and island depth depend on the level. The Captain stands on whichever side fits. The Easy pot retains the 110-unit mouth required for contact, with a shallower belly and a 110-unit Captain alongside. Different rim spans and island sizes still change their relative prominence. His jump uses the rendered cheering pose. The pot and island can sit closer to the edges than in the reference.
* The win showers smaller gold coins over the real pot. The captured loss is a timeout on level eight after the level-seven drop. Its splash and the Captain's reaction use the final state rather than a scripted level-ten rim bounce. The art hides LIVE and the stage hides the dock only after the run ends. Active retries remain available.

## Sheets and measurement

[Gemstone](gemstone.jpg) · [Coral Pop](coral-pop.jpg) · [Rainbow Bridge](rainbow-bridge.jpg) · [Bounds evidence](bounds.png) · [Check proposals](check-proposals.md) · [All check results](verification.md)

The capture script mounts the practice screen at DPR 1 in headless Chromium. It holds the frame, then draws states from the game simulations on a same-size replacement canvas using the production painters, including the level-dependent sky scene. It applies the stage's end predicate to the dock. These are deterministic renderer comparisons in Chromium. No physical devices were used. Mid-play uses a three-step drag preview for Coral Pop. Wins use logs worth 200. Losses use a timeout or repeated vertical shots. Serve the reference directory locally and run `bun scripts/shots/strategy-redesign.ts <origin>` with PLAYWRIGHT_CHROMIUM set to the local shim. The default capture refreshes Coral Pop and Rainbow Bridge. Append matchup to capture the approved Gemstone separately. Each unscaled pair lands in `.shots/strategy`.

Sizes in the tables are the visible width in CSS pixels, excluding glow. The ruby uses the gallery sprite's 182/256 opaque width at 90% of cell width, and the built ruby measures 31/50 of the cell. Bubbles use the gallery's 1.02 × pitch and the game's 34-unit diameter. Both coins use 92/96 of the sprite box. The area percentage divides the opening field rectangle by the entire viewport below the header (60 px gallery, 52 px app), counting margins, controls and HUD in the denominator. The rectangles are the seven by ten grid, the reef from first to last occupied row at full row width, and the sky available below the HUD and above controls. Background scenery is excluded from field width. These are field rectangles, not the sum of opaque pixels.

## Collision evidence

Run `bun scripts/strategy-bounds-check.ts` after the captures. The sheet shows the actual browser painters at 4× with mint outlines added after measurement. The test scans a transparent surface outside each expected box, using alpha ≥ 128 for the solid edge. The reported values are world pixels. Decorative light and shadows do not count as solid edges.

| Object | Sim or input geometry | Raster result |
|---|---|---|
| Gemstone | Whole 50 × 50 cell | Chest x 2.75–47.25, y 4.25–45.75. Ruby x and y 9.5–40.5. Both contained. The grid, not the silhouette, accepts swaps. |
| Coral Pop | Radius 17, wall and grid diameter 34 | Six bodies measure 34 × 34. Pair contact uses the game's existing 32-unit centre distance, equivalent to 1 unit of inset per radius. |
| Birds | 52 × 32 per bird, adjoining boxes in a flock | All four poses meet all four edges. Collision uses the rectangular envelope, including transparent corners between feathers. |
| Coin | Radius 18 | Visible diameter 34.5. Each edge is 0.75 inside. |
| Ribbon | Radius 6 around each logged segment | 64 × 12 straight, 64 × 44 diagonal and bent. No outer box error. |

The pair-contact inset plus the bubble raster error is at most 1.051 world units per edge, under 1.20 CSS px at these scales. For both circles and the ribbon, the test also compares each pixel centre with its distance to the circle or the nearest point on the polyline. Maximum errors are 0.051 for bubbles, 0.75 for the coin and 0.078 for the ribbon. These are representative poses. The rim scan at the exact collision height matched the expected extent for all three mouth widths (58, 64 and 110). The pot's colliding rim caps are drawn at their sim centres with radius 4. Island, Captain, splash and victory particles are scenery. The proof check verifies 3,109 packed flock widths, heights and sway limits across 870 levels, pot travel and both sides of each Gemstone hit cell across three layouts.

## Replay evidence

The exclusive fixtures recorded on `f2d73cc27` and `973d1bf5e` hold 41 and eight old logs. The independent `strategy-visual-check` compares the original scores and final-state SHA-256 values. It runs the previous 239 proofs using strategyPreVisual and the current 175 proofs unpinned. strategyPreRedesign selects 13 and 16. Only seeds and public layout data ship with the new deals. The offline witnesses stay in compressed test fixtures. Gemstone's sim and existing proofs are unchanged.

| Live bank | Easy | Normal | Hard | Expert |
|---|---:|---:|---:|---:|
| Coral Pop 15 | 24 | 24 | 23 | 17 |
| Rainbow Bridge 18 | 27 | 28 | 24 | 8 |

`strategy-historical-demos-check` separately regenerates the old examples and independent historical room signatures and grades the unedited demos on the server. The results are 186 and 193. The live stamps come from fresh unpinned deals. No signature strings are rewritten.
