# Pattern board sizing and finish review

[Draft #731](https://github.com/Joefed98/brain-blitz-duel/pull/731) · [Previous build](https://github.com/Joefed98/brain-blitz-duel/commit/a54da5c1790e636ea9fbf553efe437a4e174ed75) · [Checks and proposed corrections](pattern-geometry-checks.md)

Open either phone size for the signed [Round 4](https://github.com/Joefed98/brain-blitz-duel/pull/720) mockup, previous capture and proposed build, left to right. Each sheet has Easy, Normal, Expert, Normal win and Normal loss. The prior column deliberately retains its original capture errors. Deals and progress can differ from the mockups.

## Boards

The table gives the rendered board size in CSS pixels, rounded to the nearest pixel. Where sizes differ by level they are listed in Easy, Normal, Expert order. The Topsy-Turvy box includes the lip under the tilted face.

| Game | 375 × 667 | 390 × 844 |
| --- | --- | --- |
| Heave | [363×372](../../screenshots/redesign-dec-2026/pattern/geometry/push-375.webp) | [378×425](../../screenshots/redesign-dec-2026/pattern/geometry/push-390.webp) |
| Chroma Lines | [363×443 · 363×443 · 350×505](../../screenshots/redesign-dec-2026/pattern/geometry/flow-375.webp) | [378×476 · 378×461 · 378×612](../../screenshots/redesign-dec-2026/pattern/geometry/flow-390.webp) |
| Lightbender | [363×389](../../screenshots/redesign-dec-2026/pattern/geometry/laser-375.webp) | [378×438](../../screenshots/redesign-dec-2026/pattern/geometry/laser-390.webp) |
| Skid | [363×393 · 363×393 · 348×411](../../screenshots/redesign-dec-2026/pattern/geometry/iceslide-375.webp) | [366×439 · 378×454 · 370×437](../../screenshots/redesign-dec-2026/pattern/geometry/iceslide-390.webp) |
| Tessellate | [355×355 · 355×355 · 351×351](../../screenshots/redesign-dec-2026/pattern/geometry/blockparty-375.webp) | [370×370](../../screenshots/redesign-dec-2026/pattern/geometry/blockparty-390.webp) |
| Gridlock | [363×399 · 363×399 · 363×465](../../screenshots/redesign-dec-2026/pattern/geometry/unblock-375.webp) | [378×416 · 378×416 · 378×529](../../screenshots/redesign-dec-2026/pattern/geometry/unblock-390.webp) |
| Pipeline | [363×399 · 363×399 · 352×484](../../screenshots/redesign-dec-2026/pattern/geometry/pipes-375.webp) | [378×416 · 378×416 · 370×509](../../screenshots/redesign-dec-2026/pattern/geometry/pipes-390.webp) |
| Topsy-Turvy | [363×350](../../screenshots/redesign-dec-2026/pattern/geometry/gravity-375.webp) | [378×363](../../screenshots/redesign-dec-2026/pattern/geometry/gravity-390.webp) |

- **Heave** gains width for every square. Taller screens expose the upper and lower brickwork previously cropped from the warehouse. The crates and worker still move on a square grid.
- **Chroma Lines** uses up to 26% extra row pitch. The endpoints have equal width and height. Tube width follows column pitch and paths use the rendered cell centres. Easy uses the lower 22% setting on short screens to keep Undo and Reset clear. Expert already fills the compact height.
- **Lightbender** has up to 16% taller cells. Mirror and source art stay square. Beam segments use the measured grid. The dock and gem count still fit on the short screen.
- **Skid** uses up to 20% extra height for Easy and Normal. The ball and portals retain their intrinsic proportions. Expert keeps its native tall ratio because the previous compact height trial clipped the ice.
- **Tessellate** keeps the approved layout. The 375 Expert board already has just 12 px before its 146 px tray and 8 px between tray and actions. Enlarging it further would reduce the 56×63 touch slots. See the [Expert touch sequence](../../screenshots/redesign-dec-2026/pattern/refinement/tessellate-touch.webp).
- **Gridlock** adds up to 10% to bay height. The vehicle SVGs preserve their proportions within those bays. Hit testing and glides already use the actual width and height independently.
- **Pipeline** uses 10% taller cells on square boards. The pipe ends extend beyond the tiles and still meet across the seams. Further growth consumes their overlap. Expert keeps the tall network's existing aspect ratio.
- **Topsy-Turvy** uses 6 px phone margins and retains the tilt, depth, camera and spherical balls. Changing the camera pitch to fill more vertical space would flatten the board. The rings and control clearance stay intact.

## Finish diagnosis

**Gridlock.** The previous harness triggered the effect and then changed viewport. The frame measured the surrounding tray once. A fresh loss at 375 showed a 367×375 outline at (4,181) around a 355×355 lot at (10,191), ending above the controls. A fresh 390 win was centred too. Resizing explains the large displacements and also reveals a real limitation of a fixed overlay. The new light is a child of the parking lot, so it moves with the drive-out effect and resize.

**Topsy-Turvy.** Even at a fixed viewport the 2D fallback picked up the coloured indicator row. At 375 the 145×30 light began at (115,100), while the board face began at (10,135). Resizing could move that small light over the board. The 2D light now lives on the tilted face. The 3D view still renders its own finish.

The settled light and the art had matching bounding rectangles on both games, both outcomes and both viewport sizes, including a second measurement after resizing in the opposite direction. The shared frame and its animation rules were left intact. The stage handlers retain the frame's default duration for both 2D effects.

## Capture and input checks

The [measurements](pattern-geometry-measurements.json) include all 80 proposed captures and the eight resize checks. Each finish started in its own target viewport. The Normal rounds used seed 41 in the local Chromium Practice harness. The harness held the game screen after submission and triggered the in-world finish for inspection. The loss states are prepared examples. The two Tessellate outcomes use prepared positions. Its board, touch mapping and tray code did not change.

Chromium touch events drove the seven resized games through their final moves. The local server grader accepted all 14 Normal answers. Heave, Lightbender, Skid, Gridlock and Topsy-Turvy scored 200 at both sizes. Chroma Lines scored 200 and 190, and Pipeline scored 195 at each size. These runs tested input and alignment, without controlling elapsed time or optimising the turn route. Lightbender reached six gems. Pipeline connected 49 of 49. Both the Chroma Lines endpoints and the Gridlock car drop positions were checked on the rendered grid.

Additional Easy and Expert touch checks exercised all seven changed layouts at both sizes. The 28 cases registered the expected input, including line drags, mirror placement, slides, tilts, crate moves, parking moves and pipe turns.

The comparison sheets show Topsy-Turvy's 2D perspective fallback so the reported defect can be compared directly. The checks used browser-emulated touch and local grading. Physical devices and a live Room session remain unverified. No generation, timing, scoring, controls, shared layout, historical data or existing test files changed.
