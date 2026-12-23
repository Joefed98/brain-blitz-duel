# Pattern · Merge Captain handover · draft #731

Awaiting visual review. Compare the accepted [c3fc07107](https://github.com/Joefed98/brain-blitz-duel/commit/c3fc07107850fe9a2ca1fb0f3f528cb7b51303f2) with this revision. Only Pattern phone and Topsy styles changed at runtime. Counters, instructions, rules, grading, clocks, replay history, fixtures, checks, shared layout and bun.lock are unchanged. See [competitive and historical verification](pattern-final.md) and the [previous sizing review](pattern-geometry.md) for the work carried forward.

## Before and after

Each sheet pairs the same Practice deal in Chromium, before on the left. Rows run Easy, Normal, Hard and Expert. The lift column gives the change in board top in CSS pixels at 390×844 in that order. All four 375×667 positions stayed fixed for each game. [Measured bounds](pattern-position.json) give the old top, new top, width and height in pixels. Width and height matched in all 64 pairs.

| Game | 375×667 | 390×844 | Lift (px) | Layout review |
| --- | --- | --- | --- | --- |
| Heave | [Compare](../../screenshots/redesign-dec-2026/pattern/position/push-375.webp) | [Compare](../../screenshots/redesign-dec-2026/pattern/position/push-390.webp) | 46 / 46 / 46 / 46 | Warehouse sits closer to the home count with room for the arrow row. |
| Chroma Lines | [Compare](../../screenshots/redesign-dec-2026/pattern/position/flow-375.webp) | [Compare](../../screenshots/redesign-dec-2026/pattern/position/flow-390.webp) | 27 / 36 / 52 / 0 | Easy and Normal now start within one pixel of each other. Expert already fills the height. |
| Lightbender | [Compare](../../screenshots/redesign-dec-2026/pattern/position/laser-375.webp) | [Compare](../../screenshots/redesign-dec-2026/pattern/position/laser-390.webp) | 16 / 16 / 16 / 16 | The gem count moves with the board. The mirror tray and Fire remain below. |
| Skid | [Compare](../../screenshots/redesign-dec-2026/pattern/position/iceslide-375.webp) | [Compare](../../screenshots/redesign-dec-2026/pattern/position/iceslide-390.webp) | 16 / 16 / 16 / 16 | All four boards leave space for swipes above the arrow keys. |
| Tessellate | [Compare](../../screenshots/redesign-dec-2026/pattern/position/blockparty-375.webp) | [Compare](../../screenshots/redesign-dec-2026/pattern/position/blockparty-390.webp) | 0 / 0 / 0 / 0 | Retained the board and piece tray as approved. |
| Gridlock | [Compare](../../screenshots/redesign-dec-2026/pattern/position/unblock-375.webp) | [Compare](../../screenshots/redesign-dec-2026/pattern/position/unblock-390.webp) | 36 / 36 / 36 / 52 | The parking lot moves up as a unit with its exit and finish effect. |
| Pipeline | [Compare](../../screenshots/redesign-dec-2026/pattern/position/pipes-375.webp) | [Compare](../../screenshots/redesign-dec-2026/pattern/position/pipes-390.webp) | 36 / 37 / 37 / 14 | The dense Expert grid gets a smaller lift to preserve clearance. |
| Topsy-Turvy | [Compare](../../screenshots/redesign-dec-2026/pattern/position/gravity-375.webp) | [Compare](../../screenshots/redesign-dec-2026/pattern/position/gravity-390.webp) | 36 / 36 / 36 / 36 | The indicator row, tilted board and progress pills stay together. |

The Topsy-Turvy indicators now use the full 24 px row, up from 18 px. Each has a highlight, shaded edge and dark shape mark. A white rim shows when a ball is home. The board projection and 3D view are unchanged.

## Shared frame dependency

[PuzzleFrame](../../src/components/frame/PuzzleFrame.tsx#L269) sets the lower boundary to the first control box and passes `hasFigure = true` even when Pattern already shows the figure above the play region. [planCentre](../../src/lib/frame/puzzleFrame.ts#L74) reserves 72 px when the measured group leaves at least 88 px spare (72 plus two 8 px gaps). Crossing that threshold changes the centre by 36 px. This explains why the lift varies between boards.

On portrait phones up to 480 px wide and at least 760 px tall, Pattern includes a transparent, non-interactive gap in the first control row's measured bounds. It scales down with available column height. The buttons stay at the bottom and touch targets remain on the buttons. Dense Chroma Lines Expert and Tessellate are excluded. If the shared frame later supports an external counter with no reserved slot, remove this local allowance and recheck the sheets. No shared change is needed to review this draft.

## Targeted checks

- Chromium touch emulation registered Easy and Expert actions at 390×844 in all seven repositioned games. Rechecked Chroma Lines at both sizes after adjusting Easy. Gridlock and Topsy-Turvy submitted complete Normal touch routes at both sizes in the local harness.
- The two finish sheets show Topsy-Turvy above Gridlock, with wins on the left and staged losses on the right. [375×667](../../screenshots/redesign-dec-2026/pattern/position/finishes-375.webp) · [390×844](../../screenshots/redesign-dec-2026/pattern/position/finishes-390.webp). The effect bounds matched the slab or parking lot in all 16 rounded CSS-pixel measurements, including resizes in both directions.
- Scripted keyboard solves produced identical answers and elapsed times in ordinary and reduced motion. Heave took 3,640 ms, Skid 4,412 ms and Topsy-Turvy 2,520 ms on the test clock. The keyboard harness logged one resource 404. All six runs completed.
- TypeScript passed with `tsc --noEmit`. Checks used local Chromium and emulated phone viewports. No physical phone, live Room, full laptop suite, merge or deployment.
- The independent Topsy-Turvy browser check passed. 3D swipes, 2D swipes and buttons submitted the same 13 tilts and server replay cleared all three boards. All 14 3D samples drew correctly. The off switch skipped the 3D bundle. Reduced motion, battery saver, unavailable WebGL and lost context selected 2D. No page errors.

## Six redesign checks awaiting Joe's approval

All seven scoped redesign logs matched the previous run. Chroma Lines passed 159 checks. The six failing scripts below have 31 failed assertions in total. These are unchanged expectations. The exact minus and plus lines are in [presentation and finish changes](pattern-geometry-checks.patch) and [version and demo changes](pattern-final-checks.patch). Both are proposals only.

| Game | Failed | Proposed correction |
| --- | ---: | --- |
| Heave | 17 | Include the clock in 16 current stamp comparisons. Verify the room illustration and check Undo cost and Reset retention in live help. |
| Lightbender | 2 | Check the Mirrors counter and retained gem status with fallback pills. |
| Skid | 2 | Include the current stamp and check Slides with par. |
| Tessellate | 1 | Check Moves with par through the Pattern counter. |
| Gridlock | 3 | Check the local win and loss handlers, lot light and Moves counter in place of the old observer and frame call. |
| Topsy-Turvy | 6 | Account for the clock revision, update three sizing expectations, check Tilts and verify the 2D board light. |

**Release gates.** Keep the draft open for visual and assertion review. Resolve and rerun the affected checks before release. [Earlier check notes](pattern-geometry-checks.md) separately record the two demo suites (2 and 34 failures with local PostgreSQL), incomplete cross-category intro run and inherited [era count](pattern-era-count-check-diffs.patch) and [phone gap](pattern-phone-gap-check-diffs.patch) proposals. Those suites were outside this pass. Reassess the phone gap proposal against the current counter placement. All four proposed patches passed `git apply --check` together. None was applied or tested as a modified assertion. No additional runtime blocker surfaced in the scoped checks.
