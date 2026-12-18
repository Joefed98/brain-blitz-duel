# Strategy investigations

## Gemstone and the 200 example

**Treasure 3/6 counts chests collected out of those on the board.** The six colour objectives are separate. Neither counter is the denominator for the treasure score. The Normal scoring curve awards all 36 treasure points at two chests. The run collected three, met every colour objective and reached all five scoring caps.

The unchanged Normal revision 15 fixture in `scripts/fixtures/gemstone-overcharge-perfect.json` (seed 0) returned 200 unflagged through `replayMatchupRun`. See `matchupIce2Parts` and `MATCHUP_V14_LEVELS.normal` in [matchup.ts](../../../src/lib/arcade/matchup.ts#L2635).

| Component | Replay | Full credit at | Points |
|---|---:|---:|---:|
| Clears | 454 + 47 Overcharge = 501 | 320 | 108 |
| Treasure | 3 | 2 | 36 |
| Colour goals | 6 | 4 | 36 |
| Ice | 10 | 7 | 10 |
| Big lines | 5 | 2 | 10 |
| Total | | | 200 |

## Short-screen review

[Native-size 375 × 667 comparison](short-screen.jpg) · [Approved BANK treatment](intros/coral-bank.png) · [New Expert sheets at both sizes](experts/README.md)

The central layout question is how much **playable width** a fixed-height slot can preserve. The backdrop already spans the viewport. These measurements use the approved gallery and current fitted view, excluding the experimental layouts below. The comparison reuses the original Chromium captures. The separate BANK sheet shows the final label correction, which did not change any camera or object dimensions.

| At 375 × 667 | Signed gallery | Fitted build | Difference |
|---|---:|---:|---:|
| Gemstone cell width | 44 px | 43 px | −1 px |
| Coral Pop reef width | 357.1 px | 315.3 px | −41.8 px (−11.7%) |
| Coral Pop bubble diameter | 36.4 px | 31.5 px | −4.9 px (−13.5%) |
| Rainbow Bridge playable width | 375 px | 290 px | −85 px (−22.7%) |
| Rainbow Bridge opening coin | 32.6 px | 25.7 px | −6.9 px (−21.2%) |
| Rainbow Bridge zoomed sunset coin | 36.0 px | 25.7 px | −10.3 px (−28.6%) |

* **Gemstone** retains the approved seven-column composition, integer grid, real goal counts and finishes. No layout intervention requested.
* **Coral Pop** fits 646 world units into 599 CSS px. The 340-unit reef leaves about 30 px of water per side. The mock uses width-based spacing and a disc slightly larger than its pitch. The build keeps wall contact, the grey roof, bank trajectories, danger line, launcher, aim arc and seabed together. Alternating row lengths and the actual Expert starting depth differ from the illustrated reef. Matching the gallery's pitch at the same world height would take about 679 px, exceeding the slot by 80 px. Matching the full illustrated disc would take more. BANK remains above Fast with the approved contrast.
* **Rainbow Bridge** fits 730 world units into 543 CSS px. About 42.5 px per side are scenery. The 52 × 32 birds appear about 38.7 × 23.8 px. The Captain, pot and island shrink together with the coin. The horizontal dock keeps genuine retry controls. The gallery zooms and stages the path, whereas the fitted camera preserves both walls and the actual stroke throughout a drop. Full width would need about 702 px of height, 159 px beyond the slot. The sky and clouds fill the edges, including at sunset.
* **Shared decision** Keep the current cameras pending the arcade-wide review. Neither earlier experiment is approved. Removing all controls alone would still leave less vertical space than either illustrated layout requires. Avoid independently scaling the artwork, hiding playable space or changing the input map. The [intro still sizing issue](intros/README.md#reduced-motion-sizing-investigation) is separate from in-game width.

## Screen fit

[Coral Pop triplets](coral-layout.jpg) · [Rainbow Bridge triplets](rainbow-layout.jpg) · [Roof progression](coral-roof.jpg)

The gallery scripts a single example. Within each triplet the two builds paint the **same** state, including aim or drop progress. The third picture is a layout experiment in the capture page only. Neither experiment changes the shipped camera, shared slots, score or simulation. The middle picture includes this pass's artwork on the existing fit.

| Game and viewport | Signed field width | Current field width | Study width | Signed piece | Current piece | Study piece |
|---|---:|---:|---:|---:|---:|---:|
| Coral Pop 390 × 844 | 371.4 | 385.3 | 385.5 | 37.9 | 38.5 | 38.5 |
| Coral Pop 375 × 667 | 357.1 | 315.3 | 330.8 | 36.4 | 31.5 | 33.1 |
| Rainbow Bridge 390 × 844 | 390 | 384.7 | 390 | 34.5 | 34.0 | 34.5 |
| Rainbow Bridge 375 × 667 | 375 | 290 | 320 | 32.6 | 25.7 | 28.3 |

CSS pixels, nominal dimensions rounded to tenths. Reef width covers ten pitches. Coin width excludes transparent edges and uses the opening camera. The signed zoomed coin is 37.6 and 36.0 respectively. Live difficulty changes the level data, with a constant 18-unit coin radius.

### Coral Pop

The gallery derives pitch from width and places the gun independently. The fitted camera uses 344 × 646 units and preserves the entire bank shot. The study removes only spare space above the HUD and under the launcher, using y = 28…656 and a four-pixel footer. The walls stay at x = 25 and 365, the gun at (195, 622), and the danger line at 528. The decorative status band would need to move up from y = 666 for a production version. The short study recovers about 16 px of reef width. Keeping the current slot height of 599 and just tightening the camera would achieve about 324 px.

To match the gallery's pitch at 375 requires a scale of 375 / (10.5 × 34) = 1.0504. The study then needs 660 px of height, beyond even the 615 below the header. With 611 px available, the camera would need to fit about 581 world units. **Recommendation** Keep the fitted camera unless the smaller margins and callout relocation are approved. Exact pitch would need another 47 units removed from the vertical span, for example a new stamp with the gun and danger line raised together. That changes bank shots and clearance and would require new deals, replay coverage and proofs. Do not silently change these for short screens.

The progression uses the same Normal winning log at ticks 0, 454, 912 and 1374. The solid lip ends at 72 + 29 × descents. A top-row centre is exactly 17 units below that plane. The guide stops at centre contact. The slab retreats for the cleared scene once play is over.

I measured the lip on the original DPR 1 Chromium PNGs before JPEG assembly. In a ±3-row window around the predicted edge, I located the largest downward change in mean red intensity across x = 40 through width − 41. The pale grey edge ends against much darker blue water. The largest discrepancy was 0.71 CSS px.

| Viewport | Descents | Predicted edge Y | Measured edge Y | Absolute error |
|---|---:|---:|---:|---:|
| 390 × 844 | 0 | 104.12 | 104 | 0.12 |
| 390 × 844 | 3 | 202.71 | 202 | 0.71 |
| 390 × 844 | 6 | 301.29 | 301 | 0.29 |
| 390 × 844 | 9 | 399.87 | 400 | 0.13 |
| 375 × 667 | 0 | 94.65 | 94 | 0.65 |
| 375 × 667 | 3 | 175.32 | 175 | 0.32 |
| 375 × 667 | 6 | 255.99 | 256 | 0.01 |
| 375 × 667 | 9 | 336.66 | 336 | 0.66 |

### Rainbow Bridge

The live playfield is 390 × 730. The short slot has 543 px of height. The experiment places the full dock in a 48 px side rail with the buttons rotated together. The full world is then 320 × 599 px. On tall screens the study places the dock below the unscaled world. A 52-unit bird grows from 38.7 to 42.7 px on short screens. The Easy rim span and Captain height grow from 81.8 to 90.3 px. The island scales with them. Release and Drop Again stay accessible outside the field. Rotated labels are a readability tradeoff. This is a space study, with no device usability claim.

At full width on the short screen the world needs 702 px of height, 87 more than the entire area below the header even with the dock removed. A 34 px sprite alone needs 689.4 px. A dock adjustment cannot recover that. **Recommendation** Keep the inset horizontal dock. If matching full width is essential, a new version would need a world at most 564 units high to retain this 543 px slot. Reposition the dispenser, obstacles and island, recalculate ink par and prove every deal again. The gallery's larger zoomed coin would separately need a radius near 19.6 at full width, also a collision change. No gameplay changes were made.

The Easy pot keeps its real 110-unit mouth and both 4-unit caps. Only the non-colliding belly is shallower, with its nominal depth capped at 60 instead of 77. The Captain is uniformly scaled to 110 high beside it and 92 elsewhere. The island follows the belly. [Bounds](bounds.png) show the mouth at the actual rim height. The collision scans matched all three rim widths exactly.

### Input and bounds

The study applies one scale k to both axes. The capture script maps the wall endpoints, danger line, gun and launcher bottom, or the four sky corners and centre into the CSS canvas rectangle. It then inverts the rectangle offset, canvas scale and camera translation and divides by k. Every sample stayed on screen and round-tripped within 0.000001 world units. This checks the projection mathematically. A shipped layout would need real pointer tests against the mounted stage before adoption. [Raster and contact measurements](README.md#sheets-and-measurement) use the existing production painters. The largest study scale is 390 / 344, so the worst measured circle contact discrepancy of 1.051 units remains below 1.20 CSS px.

## Historical demo investigation

See the [current compatibility recommendation and exact check proposals](check-proposals.md#demonstration-compatibility-evidence). The earlier archive proposal below was declined. The current implementation keeps acceptIntroDemo intact and adds only [current-stamp recordings](intros/README.md). No archive viewer was built.

### Earlier proposal

No changes to demo code, logs, signatures, checks or storage. These are the results of running complete original inputs through the recorded revision. No current generator was used to reconstruct an old puzzle.

| Source | Stamp | Seed | World height | Final tick | Score | Flagged |
|---|---:|---:|---:|---:|---:|---|
| Original Coral Pop example | 12 | 2107625504 | 730 | 3961 | 186 | No |
| Base Coral Pop legacy run | 13 | 582076058 | 730 | 5400 | 152 | No |
| Original Rainbow Bridge example | 16 | 735923524 | 674 | 4926 | 193 | No |

The revision 13 run establishes engine support. It was a fixture, and I did not verify a stored revision 13 introduction. Each playback also reached requested ticks 1, 240 and 480. Partial runs still carry the completed log's final claim and flag when scored at an intermediate tick. Only the complete replay can establish integrity. Use partial states only for rendering after full validation. The separate historical demo check uses actual era pins for example and room generation.

1. **Separate support from selection.** [Lines 302–304](../../../scripts/overcharge-o3-check.ts#L302) construct a minimal row and ask whether revisions 12 and 13 are accepted. The placeholder log cannot establish valid playback. Today [acceptIntroDemo](../../../src/lib/duel/introDemo.functions.ts#L205) means eligible for the current introduction. Under that meaning the assertions cannot safely pass. Give it the explicit role of checking supported recorded formats and Normal difficulty. Retain the two assertions verbatim. Validate full logs separately before any actual playback. Reject unsupported stamps, mismatched types and invalid inputs.
2. **Keep old recordings separate.** Use a clearly labelled previous-rules viewer with a cache key including revision, level and seed. The existing IntroDemo, revealWorldH, runAtTick and reveal renderers already pass the recorded puzzle into revision-aware replay. Keep the historical camera, gun at 670 and old controls for Coral Pop 12/13, with Overcharge only on 13. Use the 674-high world for Rainbow Bridge 16. Exercise the original full rows and compare frames, final states and grades. Do not feed old inputs into the current geometry.
3. **Filter both live and bundled candidates before selection.** The current pickIntroDemo prefers accepted live engine logs. Opening the gate alone would let an archive displace the current introduction. Apply an exact current-stamp and presentation check on the server and client, including the bundled path. Choose a validated current Normal live row, then a validated current bundle, then the still. The store reads one row per game. Keep it intact and package independent versioned recordings.
4. **Record current introductions separately.** Play genuine current Normal example deals on Coral Pop 15 and Rainbow Bridge 18. Capture the full puzzle and input stream. In the opening 480 ticks demonstrate the power arc, bank shot and roof pressure, or the ink par, stroke, release and falling coin. Validate full unflagged replay against the matching example, bundle the original events and add separate playback checks. Use the same lagoon camera, ambient layer and sky as the game, including in detached previews where the current Coral Pop painter falls back to the old reef. Keep reduced-motion stills.

This approach could meet the two capability assertions after a deliberate API change. It cannot make the separate source-pattern tests at strategy-demos-check lines 77–78 truthfully describe the current intro. Those look for old-only live gates, including inkRev 15. The [other proposed changes](check-proposals.md) remain unapplied.
