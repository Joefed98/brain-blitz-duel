# Logic #730 · Merge Captain handover

Keep [PR #730](https://github.com/Joefed98/brain-blitz-duel/pull/730) in draft for consolidated release review. Difficulty balancing is deferred until after deployment. No merge or deployment was performed.

## Final phone comparisons

Each sheet shows the approved [#721](https://github.com/Joefed98/brain-blitz-duel/pull/721) artwork, Round 3 (`886ccc06b`), Round 4 (`18b7760a0`) and the final build. The builds use seed 41 in the Chromium practice harness. Easy and Expert are opening positions. Normal uses pointer input. The mockups have their own deals and frame.

Sizes below are the measured final board bounds in CSS pixels on Normal, including Mosaic clues. Flood shows its Expert paint area. The five restored boards match Round 3 at both sizes. Only row or frame height limits changed on those boards. The text, glyphs and art keep their own proportions.

| Game | 390×844 comparison | 375×667 comparison |
| --- | --- | --- |
| Trail | [357×555](../../screenshots/redesign-logic-dec-2026/final-sizing/trail-390x844.jpg) | [345×483](../../screenshots/redesign-logic-dec-2026/final-sizing/trail-375x667.jpg) |
| Box Six | [380×460](../../screenshots/redesign-logic-dec-2026/final-sizing/sudoku-390x844.jpg) | [365×383](../../screenshots/redesign-logic-dec-2026/final-sizing/sudoku-375x667.jpg) |
| Regions | [368×509](../../screenshots/redesign-logic-dec-2026/final-sizing/fillomino-390x844.jpg) | [353×391](../../screenshots/redesign-logic-dec-2026/final-sizing/fillomino-375x667.jpg) |
| Shikaku | [370×549](../../screenshots/redesign-logic-dec-2026/final-sizing/shikaku-390x844.jpg) | [355×483](../../screenshots/redesign-logic-dec-2026/final-sizing/shikaku-375x667.jpg) |
| Mosaic | [380×578](../../screenshots/redesign-logic-dec-2026/final-sizing/nonogram-390x844.jpg) | [364×497](../../screenshots/redesign-logic-dec-2026/final-sizing/nonogram-375x667.jpg) |
| Colour Flood Expert | [374×658](../../screenshots/redesign-logic-dec-2026/final-sizing/flood-390x844.jpg) | [318×481](../../screenshots/redesign-logic-dec-2026/final-sizing/flood-375x667.jpg) |

Expert Flood's blocked stones use chestnut `#A4522D` with a caramel ridge and a darker foot in play and the reveal. The six paint choices are unchanged. The full 10×24 grid fits with 16 px to the palette on both phones.

[Round 4 comparisons](round-4.md) cover Hanoi's raised board, Polypotions' continuous liquid, the warmer Tents and Trees win and Safe Cracker's four-dial example. Those changes remain in place, as do Shikaku's six pastels. Safe Cracker still uses the shared four-digit instruction with the round's actual dial count above the example. The shared victory glow still tints the dusk scene.

## Verification on the final build

- The browser probe covered all four levels in six games at both sizes. Across 48 layouts, the smallest board-to-control gap was 8 px. Cell-centre checks used grid coordinates for Trail and Shikaku and browser hit targets for the other three restored grids. Normal play exercised drags, taps and keypad input. Both Expert Flood boards had 240 cells across 24 visible rows and zero clipped cells. The reveal used the same chestnut gradient stops on both phones.
- Passed Logic deadline (64 cases plus the historical comparisons), review fixes (154), Killer Sudoku stage (113), Logic polish and Logic art. The Trail check covered 300 deals. The Flood grid check covered 800 boards and 60 sampled par proofs. The current-version check passed all 56 game and level combinations. TypeScript passed and design lint found no new violations.
- This was a targeted browser and local verification pass. The full suite, physical device tests and live backend checks were outside this pass.

## Integration items

- This adjustment is visual only. Preserve the [existing deadline versions and historical grading](round-3-checks.md#competitive-changes) for Colour Flood and Mosaic. No further gameplay, scoring, timing, answer or version changes were made.
- The [exact pending proposals for Joe](round-3-checks.md#exact-pending-check-edits-for-joe) remain open. The earlier failures involved Logic demos, wide Flood Easy fixtures and deal identity pins. This pass did not rerun those three checks or edit any existing assertion or fixture.
- Merge Captain owns [shared frame spacing and timeline timestamps](shared-observations.md). Keep the suspended-room reconnect check on the device verification list. No shared components changed.
