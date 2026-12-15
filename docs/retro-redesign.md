# Retro redesign review

[Signed gallery](https://github.com/Joefed98/brain-blitz-duel/tree/claude/retro-redesign-gallery/docs/mockups/retro-redesign) · [Five comparison sheets](../screenshots/retro-redesign-build)

Hover follows round 3, Breaker and Blockzone round 4, and Pinball and Meteor round 5. Each sheet pairs the gallery with Easy and Expert at play, win and loss. The gallery supplies one scripted example per viewport, repeated to keep the comparison consistent.

## Size and screen use

Sizes are CSS pixels before pixel rounding, without glow. Arena share is the game canvas area divided by the entire viewport, including the phone header in the denominator. It includes the in-game HUD. It excludes decorative space around the canvas. The gallery stretches its background across everything below its 52 px header. The build fits the whole world into the available slot with uniform scaling. Blockzone’s actual 10 × 20 well occupies 80.2% and 63.1% of the two screens.

| Game and sheet | Screen | Measure | Gallery | Easy | Expert | Gallery area | Build arena and area |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: |
| [Hover](../screenshots/retro-redesign-build/hover.png) | 390 × 844 | Saucer diameter | 31.1 | 31.1 | 31.1 | 93.8% | 390 × 727 · 86.1% |
| [Hover](../screenshots/retro-redesign-build/hover.png) | 375 × 667 | Saucer diameter | 29.9 | 25.6 | 25.6 | 92.2% | 321 × 599 · 76.9% |
| [Breaker](../screenshots/retro-redesign-build/breaker.png) | 390 × 844 | Paddle width | 78.0 | 104.0 | 33.4 | 93.8% | 390 × 728 · 86.3% |
| [Breaker](../screenshots/retro-redesign-build/breaker.png) | 375 × 667 | Paddle width | 75.0 | 85.6 | 27.5 | 92.2% | 321 × 599 · 76.9% |
| [Pinball](../screenshots/retro-redesign-build/pinball.png) | 390 × 844 | Ball diameter | 16.0 | 15.1 | 15.1 | 93.8% | 369 × 776 · 87.0% |
| [Pinball](../screenshots/retro-redesign-build/pinball.png) | 375 × 667 | Ball diameter | 15.4 | 11.7 | 11.7 | 92.2% | 285 × 599 · 68.3% |
| [Blockzone](../screenshots/retro-redesign-build/blockzone.png) | 390 × 844 | Cell side | 37.0 | 36.3 | 36.3 | 93.8% | 383 × 776 · 90.3% |
| [Blockzone](../screenshots/retro-redesign-build/blockzone.png) | 375 × 667 | Cell side | 28.0 | 28.1 | 28.1 | 92.2% | 296 × 599 · 70.9% |
| [Meteor](../screenshots/retro-redesign-build/meteor.png) | 390 × 844 | Head diameter | 23.2 | 17.5 | 17.5 | 93.8% | 390 × 723 · 85.7% |
| [Meteor](../screenshots/retro-redesign-build/meteor.png) | 375 × 667 | Head diameter | 22.3 | 14.4 | 14.4 | 92.2% | 322 × 599 · 77.1% |

## How to read the frames

These are Chromium captures at device scale 1. The build uses the practice page, its actual canvas bounds, and the production draw functions with saved simulation states. Each ending uses the tick before the result, the result itself, and the stopped game 480 ms into the win or 625 ms into the loss. A fresh canvas per sample isolates effects from earlier runs. Short trails, live popups, input indicators and accumulated effects can differ from continuous play. The surrounding practice header stays at its initial score and time. It does not represent the simulated score. The gallery uses its own animation clock at 2300 ms in play and 1040 ms at the finish. These are layout comparisons, not device tests.

The live frame keeps the existing game icon, menu, timer, score policy and bottom clearance. That leaves side margins on shorter screens and sometimes a strip above or below the arena. A wider or taller drawing alone would distort round objects or hide collisions. The mockup’s dark DOM pills become canvas counters with the game’s minimum text size and live values. The simulated layout, scoring events, lighting cycles, scanlines, fonts, spark timing and finish trajectories vary from the scripted examples. The game keeps its own success effects and reduced-motion setting. At full motion the world gets 950 ms before the 1600 ms RUN BANKED tally, or longer if a final event is still playing. Reduced motion shows the completed tally immediately.

## Remaining differences by game

### Hover

- The 1.15× camera follows the craft vertically within the course. The 13.5 px radius and the gates share the same transform. Actual gaps, drift, dual openings, shields, star chains and pylon colours follow the level and course. The gallery places its gold stars freely. Pickup centres here stay on their collision locations. The solid star has radius 8.4 around a 7 px pickup, with a separate dotted halo. The mock’s solid 30 px star would overstate the pickup.
- The body uses the existing gold hull, glass dome, engine and blink. The two right counters use the real star and chain totals. Milestone messages, flashes and the direction of the drop depend on the run. A crash can also be at the ceiling or floor. The boost and fall start at the final saucer, so their paths and visible streaks differ. The tally shows barriers and gold, leaving chains in the HUD.

### Breaker

- The signed example uses nine rows and an 84-unit paddle. Easy has six rows and a 112-unit paddle, Expert twelve rows and a 36-unit paddle. Gold, sliding rows, powers, durability, fire and remaining balls come from the deal. Ball radius stays 6. The bevel reaches 2 units above the paddle box. The arc follows the lowest descending ball’s current offset, without predicting later bounces.
- The paddle moved down the specified 14 units. Its top sits 58 units from the base in the real court, while the gallery hardcodes 30. The remaining area gives room to the fire prompt and the existing drain. The perspective floor, bokeh and brick shine use the real court dimensions.
- A win bursts gold at the last destruction, even if the last real brick was ordinary. A full score can leave bonus bricks visible. At timeout or on the last miss a presentation ball falls beside the dimming paddle. The sim may already have removed its last ball. The finish changes no score or brick state.

### Pinball

- The ball, arch, ramps, portals, cyan posts, LOCK, spinner, slings, bumpers and flippers use the current 390 × 820 table geometry. The gallery moves them vertically to fit the screen. The lit outer arch and cyan bars are decoration outside the collision rails. Real flipper lengths and available balls differ by level. Multiball, jackpots, combo lamps, launch meter, HOLD hints and point flashes remain tied to play.
- The HUD shows progress to three ramps and four targets, JOULZ letters and the table points. Goal completion does not replace the points curve. The gold wave rises on survival and darkness advances from the top on a drain. The last drop is drawn through the centre after the live ball is gone. Both use the real table’s row heights and lights.

### Blockzone

- The square grid scales continuously with the slot. The mock rounds down to integral cells. The existing shaded blocks, ghost, stack-height guide, clear flashes and well frame follow the real board. Easy needs five previews and Expert one, compared with three scripted pieces. Easy’s thumbnails are smaller to leave space for LINES and MULTI.
- The gallery scripts four lines followed by three. The live board can show any sequence, often a very low stack on a perfect run. Consecutive locks that each clear at least two lines earn eight extra multi points from the second lock, within the existing 24-point cap. A lock clearing fewer than two breaks the chain. MULTI counts clears. The win sweep glints on occupied squares and the loss greys the actual stack, so unoccupied cells remain empty.

### Meteor

- The signed board has 15 columns and variable depth. Keeping the 19 × 34 board, including its six-world-unit side insets, makes every object smaller. Each rock keeps its actual one-, two- or four-cell footprint. Rock shapes, lanes, warnings and warp pairs vary by deal. The regular star follows its one live pellet. The gold star’s radius stops at 14 for a 12-unit half-cell. Its ring and ×2 are separate indicators.
- The gold-to-violet trail joins the existing colour cycle. The opening gold-to-ember tail and the five-star colour changes remain. Rock warnings temporarily take priority over COMBO. A win exits along the last travel direction. A loss shatters at the comet’s final cell, which may be a self-collision rather than the gallery’s rock.

## Replay evidence

Run `bun scripts/retro-redesign-proof.ts` to check the stored input logs and full replay-result digests. The 58 legacy records were captured against `f2d73cc27`. The script also checks the three prior deals via `hoverPreZoom`, `breakerPreSmooth` and `blockfallPreChain`, the live stamps, the paddle response, the chain bonus and regenerated seed lists. The three self-replay entries follow the entire old list.

| Stamp | Easy | Normal | Hard | Expert |
| --- | ---: | ---: | ---: | ---: |
| Hover 14 | 24 | 24 | 19 | 16 |
| Breaker 15 | 100 | 100 | 100 | 100 |
| Blockzone 5 | 3 | 3 | 3 | 3 |

Each number is a distinct stored server replay at 200. Hover and Breaker deal from those lists. Hover’s smaller pool repeats more often. Blockzone keeps the existing seed banks and samples three witnesses per level. Pinball 10 and Meteor 17 retain their simulation and scoring. A perfect score and a survival finish are separate conditions. In particular, the Expert Hover illustration uses a surviving run, while a 200-point run can crash.
