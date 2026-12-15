# Reproducing the study

[Decisions and plates](README.md) · [Source and safeguards](evidence.md)

## Inputs

The docs branch starts at main 546142874. I resolved the five remote PR heads and checked the merge base of each redesign against [#729 f2d73cc27](https://github.com/Joefed98/brain-blitz-duel/tree/f2d73cc271d1d49b6712a3d84892215f53ae250d). Each starts from that foundation. I used separate detached worktrees. No combined build was assumed.

| Head | Evidence used |
|---|---|
| [#737 1375c2c6a](https://github.com/Joefed98/brain-blitz-duel/tree/1375c2c6a96be3f1b006d3fa4e0697da5e0a72fd/screenshots/redesign-dec-2026/strategy) | Coral Pop and Rainbow Bridge sheets, investigations, bounds and verification. Gallery eb72417462, rounds 3 and 4. Supersedes ce1e2ccc8. |
| [#738 ba5a63cc6](https://github.com/Joefed98/brain-blitz-duel/tree/ba5a63cc6faab3bb752423513120493a19c7fdce/docs/design/action-redesign) | Action sheets, camera code, live edge study and bounds. Gallery a62526873. Also tested [5a2931e8a](https://github.com/Joefed98/brain-blitz-duel/tree/5a2931e8ab4f630c68fa745fe4edb3d0bc087d9c) for the strip. |
| [#742 2bce54458](https://github.com/Joefed98/brain-blitz-duel/blob/2bce544588d157f74242c7f57d57c4583a0c22e5/docs/retro-redesign.md) | Container query, four responsive stages, fixed Blockzone grid, layout measurements and assertion conflicts. None of the seven requested games is implemented by this PR. |
| [#743 beeb3fe17](https://github.com/Joefed98/brain-blitz-duel/tree/beeb3fe176e8fc153d6f7188f7c03d63546f5ff9/screenshots/retro-redesign-b) | Wavefront and Fission sheets, span cameras, bounds and check output. Gallery 6bcf68e7, round 5. |

**Gallery provenance.** The first pair comes from the respective PR’s signed-reference and Easy columns at native CSS dimensions, including their captured headers. I used the recorded gallery frames rather than guessing their contents from the game code. Gallery and Easy are different deals and times. The Action sheet's first row begins at y=214, the Strategy rows at 379 and 2282 (Bridge 3206 for the short row), and Retro at 206 and 1180. The measurement table in the overview uses the authors’ own tables and stated conventions, including exclusion of glow. It does not infer collision bounds from JPEG pixels.

## Independent experiment

I bundled the head-specific renderer imports with esbuild outside the worktrees and ran them in headless Chromium with the repository's Archivo, Press Start 2P and JetBrains Mono files, DPR 1. Start from game.init(seed), step to the listed tick using null input except the Moon witness. Draw once per size onto a fresh canvas. These are reachable renderer samples, not full practice sessions. A fresh canvas has no earlier trail or held-camera history.

| Game | Factory or painter | Revision | Seed | Tick |
|---|---|---:|---:|---:|
| Grappler | swingArtGameFor, Easy | 20 | 1854138862 | 16 |
| High Rise | skylineGameFor + drawSkylineArt | 14 | 301794028 | 35 |
| Moon Climb | moonArtGameFor + moonDeal witness at tick+1, k=1 | 7 | 12345 | 550 |
| Coral Pop | bubbleGameFor + drawBubbleArt | 15 | 41 | 0 |
| Rainbow Bridge | inkBridgeArtGameFor | 18 | 41 | 0 |
| Wavefront | wavefrontArtGameFor | 18 | 301794028 | 110 |
| Fission | burstArtGameFor | 16 | 1453580015 | 100 |

For the same-tick PR column, pass the dimensions from the measured CSS policy to the game. Composite the corresponding scene painter behind it using the slot's width-derived view. Register the gap canvas with actionEdges on the updated Action build. Use the start palette for static fills. The header is a frozen crop, scaled to width on edge-size sheets. Bridge’s dock is a reference crop there, and the Fission control labels are illustrative overlays. Compare active game content, not header time, score, font rasterisation or the exact button finish.

A–C are **static visual prototypes**. They use real game renders, not running replacement stages. A and C use uniform resampling of the canonical render, with the Strategy scene and play layers drawn at their fitted sizes. For Grappler I replaced grapHeight with identity only in the disposable render bundle. The camera still sees 420 units inside the 450-unit frame. For the other surrounds the illustrations extrapolate edge colours, texture, masonry, sand, water reflections and stars. These treatments show the spatial budget. Production should draw native continuous scenery, never stretch an edge pixel containing a contact. The C HUD and docks are composited display studies. They require safe-band and target verification for every state, especially moving obstacles and live-drawing hints.

**B recipe.** Select the following empty bands in the canonical sample, in view units from the top. For total free extent F and available height L, choose `s = min(width / cameraWidth, L / (H − .75F))`. Give the occupied runs scale s on both axes. Distribute any shortfall proportionally across free bands. A piecewise linear inverse locates each interval by its cumulative projected endpoint and divides by its own slope. The slopes stay positive. High Rise instead uses drawRise at slot size, including its native 40 px HUD. The printed factor there is the width ratio, not a claim that every floor is scaled uniformly.

| Game | B sample bands | What invalidates the sample |
|---|---|---|
| Grappler | 390–710 | Swing through the lower arc, ledges or chase |
| Moon Climb | 116–176 and 347–431 | Wall contact, lamp or blade crossing a band |
| Coral Pop | 322–460 | Aim line, bank, descending reef or falling bubble |
| Rainbow Bridge | 236–342 and 444–554 | Any possible stroke or moving obstacle |
| Wavefront | 436–487 and 528–696 | Bolt, drop, diver or boss |
| Fission | 85–240 and 359–557 | Beam, split, pickup or fast atom |

The band experiment is a static optimistic bound. It does not preserve distances through unoccupied space. Disqualify it for drawing, aiming or timing through those bands. A whole-run camera proof would have to cover skipped frames and every reachable input, not just the witness.

## Size and inset sweep

The table gives C's calculated outer gameplay rectangle in CSS px before rounding. The rest of the screen is scene, frame or controls. The side margins are half the unused width. Grappler has an additional 15 units of scenery per side within its rectangle.

| View | 390 × 844 | 375 × 667 | 360 × 800 | 430 × 932 |
|---|---:|---:|---:|---:|
| Grappler 450 × 844 | 390 × 731.5 | 319.4 × 599 | 360 × 675.2 | 430 × 806.5 |
| High Rise 390 × 735 | 390 × 735 | 317.8 × 599 | 360 × 678.5 | 430 × 810.4 |
| Moon Climb 390 × 730 | 390 × 730 | 320 × 599 | 360 × 673.8 | 430 × 804.9 |
| Coral Pop 344 × 646 | 390 × 732.4 | 319 × 599 | 360 × 676 | 430 × 807.5 |
| Rainbow Bridge 390 × 730 | 376.1 × 704 | 281.5 × 527 | 352.6 × 660 | 423.1 × 792 |
| Wavefront 390 × 800 | 378.3 × 776 | 292 × 599 | 356.9 × 732 | 421.2 × 864 |
| Fission 390 × 650 | 390 × 650 | 309 × 515 | 360 × 600 | 430 × 716.7 |

Even the two tall phones constrain Wavefront by height. A common width breakpoint would miss this. Tall Fission leaves 56 and 63.3 px of unused slot height at 360 and 430 after the dock budget. Continue the reactor there without implying a second floor or a second touch surface.

I isolated the actual slot, header and bottom CSS in a flex shell with a 390 × 730 probe and no controls. The probe deliberately uses the same dimensions for every branch to isolate policy. Chromium CDP supplied the insets. Values below are **arena width × height / bottom padding**.

| Probe | #737 fit | #738 portrait | #742 conditional | #743 fill |
|---|---|---|---|---|
| 390 × 844 plain | 390 × 730 / 16 | 390 × 776 / 16 | 390 × 776 / 16 | 390 × 792 / 0 |
| Same, 34 bottom | 390 × 730 / 16 | 390 × 776 / 16 | 390 × 776 / 16 | 390 × 758 / 34 |
| Same, 47 top and 34 bottom | 389.45 × 729 / 16 | 390 × 729 / 16 | 390 × 729 / 16 | 390 × 711 / 34 |
| 375 × 587 after an 80 px toolbar | 277.27 × 519 / 16 | 375 × 519 / 16 | 277.27 × 519 / 16 | 375 × 535 / 0 |

## Input, collisions and cost

* Forward-map using the exact CSS rectangle, camera origin and uniform scale. Undo desktop rotation through arenaPointer before applying the inverse. Reject a down outside the playable clip. Clamp only an already captured drag, release on cancel and retain the log's original rounding and tick. Never divide client coordinates by backing-store DPR. Recompute atomically on resize and rebase or cancel a live gesture according to its existing policy.
* `tapMapping.ts:67–80` rounds the normalized point on each axis. It is valid for a full rectangular affine mapping, not a nonlinear camera. Coral Pop's custom inverse restores (23,26) after dividing by lagoon scale. Bridge samples the entire path, so matching endpoints is inadequate. Wavefront admits a down in the bottom quarter (y ≥ 600), then consumes x plus hold/lift. Its current normalized threshold is not the projected y of the piecewise renderer. Keep a fixed visible touch band or use the exact inverse as appropriate to the existing rule. Moon consumes left/right and hold, Grappler press/release, High Rise drop timing. Fission separates direction holds from arena fire. Check simultaneous pointers and drag release outside the canvas. Do not make scenery interactive to compensate for narrow play.
* Rule 3 in CLAUDE.md allows 2 px. Measure each solid edge against its projected sim boundary, excluding only truly decorative light. Record both world errors and CSS errors through the actual matrix, including subpixel origins and DPR rounding. Require undistorted aspect independently. #738 reports sampled maximum absolute edge errors of 1.497, 1.211 and .865 for Grappler, Moon and the active block in its earlier comparison. These measurements cannot certify the new studies. Test all poses, transitions, cut pieces, rim caps, roof, hazards, hulls and projectiles at contact and immediately before and after. The nonlinear warp can align both edges and still look wrong.
* Cache the static scene by projected edges, palette and camera. Use the existing 50 ms ambient cadence with reduced-motion hold. Avoid full-frame readback, per-tick DOM measurement, and a second live world. At 430 × 932, DPR 2, one RGBA scene costs about 6.12 MiB before compositing overhead. A 430 × 16 continuation costs .105 MiB. The normal canvas ratio caps at 2. Low-end play can drop to 1 or .75 while the scene retains its own ratio. Keep both aligned in CSS units. Measure frame gaps, resize, GPU memory and battery against existing baselines before adoption. The study's offline draws are not a performance benchmark.
* No simulation stamp for changing only scenery, CSS or a projection with identical visibility, gameplay and payload semantics. Preserve the 60 Hz integer sim, seeded data and server replay. If the solution changes hitboxes, play extent, generation, reach, allowed gestures, timing or scoring, use a new stored revision and retain old paths and fixtures. Even a presentation-only change can invalidate coordinate demos. Check recorded touches, gate incompatible presentation revisions and never rewrite saved runs. A stamp alone cannot legitimize a device advantage.

## Verification ledger

| Independent probe | Result |
|---|---|
| PR ancestry and SHA resolution | Pass for all five heads |
| Renderer capture | Pass for seven games at four sizes, plus both historical and refreshed Action edges |
| CSS geometry | Pass for 28 branch × geometry predictions in Chromium, including the known incompatible layouts |
| Shared inverse | Pass for 3,388 integer point round trips using arcadeWorldPoint, an 11 × 11 grid across 28 fitted boxes, plus outside-down and clamped-drag cases. The lagoon offset was checked separately by arithmetic. |
| Bottom pixel probe | Earlier #738 fails at 375. Updated #738 passes the bottom-colour probe at all four sizes. C had no row at or above 60% near-black in its final 16 rows across 28 pre-encoding composites. This is a narrow probe, not arcade-fill-check. |

No full app suite, live input replay of the prototypes, new Rule 3 raster certification, on-device test or frame-rate qualification was performed. The design is ready for review. It is not a gameplay approval.
