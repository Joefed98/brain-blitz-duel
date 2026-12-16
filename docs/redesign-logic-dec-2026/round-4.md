# Logic · final visual approval · draft #730

Each sheet reads left to right from [approved gallery #721](https://github.com/Joefed98/brain-blitz-duel/pull/721) through [the current build](https://github.com/Joefed98/brain-blitz-duel/commit/886ccc06b04281f29cdf36d89311f5a7b362f9ff) to this proposal. Open at original size for phone pixels. Shikaku and Mosaic use gallery round three. The other references carry forward from round two.

The builds show the same seed (41) in the Chromium practice harness with the network stubbed. Normal shows a played position. Easy and Expert show opening boards. The win rows use the development finish hook. The gallery uses illustrative deals and its own frame. The Safe Cracker intro sheets use the approved **play** reference for context because the gallery has no separate intro.

| Game | Tall phone | Short phone | What to compare |
| --- | --- | --- | --- |
| Shikaku | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/shikaku-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/shikaku-375x667.jpg) | The seven played cards show all six pastels. Dark ink, coloured trims and the gold finish remain legible. Removed cards keep their colour while lifting away. |
| Hanoi | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/tower-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/tower-375x667.jpg) | The tap columns now include the plank and shadow. The plank rises 6–15 px on the tall phone and 5–18 px on the short phone. Rod heights, ring sizes and horizontal targets stay the same. |
| Polypotions | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/tubes-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/tubes-375x667.jpg) | The same colour and highlight gradient runs down to the curved foot of every visible stack. Compact flasks share the gradient. Hidden layers stay masked. |
| Trail | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/trail-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/trail-375x667.jpg) | Shorter stones keep the same full width. The route and hit test use the displayed row spacing. |
| Box Six | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/sudoku-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/sudoku-375x667.jpg) | Cage borders and digits sit on squarer cells. The short phone keeps the previous height. |
| Regions | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/fillomino-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/fillomino-375x667.jpg) | The tall phone leaves more space around the grid. The short phone retains its earlier fit. |
| Mosaic | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/nonogram-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/nonogram-375x667.jpg) | Clue columns and guide lines align with the shorter rows. The grid keeps its width. |
| Tents and Trees | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/tents-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/tents-375x667.jpg) | See the win row. Deeper dusk, amber canvas and lit entrances bring the scene closer to the reference. The shared victory glow still gives the field a brighter teal cast. |
| Safe Cracker intro | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/intro-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/intro-375x667.jpg) | Four clues uniquely determine 4873. Dial numbers use the same labels as the clues. Easy, Hard and Expert name the actual round’s dial count and range above the example. The shared four-digit sentence still describes only the example on those levels. |
| Safe Cracker play | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/safe-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/safe-375x667.jpg) | Gameplay is unchanged. Expert shows the six-dial WebGL view. |
| Colour Flood | [390×844](../../screenshots/redesign-logic-dec-2026/round-4/flood-390x844.jpg) | [375×667](../../screenshots/redesign-logic-dec-2026/round-4/flood-375x667.jpg) | The full 24-row Expert grid stays above the palette on both phones. No changes to this layout. |

## Visual choices

The [previous colour previews](round-3.md) contained eight swatches across two groups of four. For six, this proposal uses mint, peach and blue from A, plus lilac, aqua and lime from B. It omits honey and rose. The original cream face is gone.

The five boards keep their widths. The maximum extra height per cell is approximately 10–18% where space permits. The table gives measured Normal board bounds in CSS pixels, including Mosaic's clues.

| Board | 390×844 current → proposed | 375×667 current → proposed |
| --- | --- | --- |
| Trail | 357×555 → 357×417 | 345×483 → 345×405 |
| Box Six | 380×460 → 380×418 | 365×383 unchanged |
| Regions | 368×509 → 368×425 | 353×391 unchanged |
| Shikaku | 370×549 → 370×464 | 355×483 → 355×445 |
| Mosaic | 380×578 → 380×482 | 364×497 → 364×463 |

## Focused verification

- Chromium captures at both sizes used taps, clicks and drags on the Normal boards. Safe Cracker’s example was also inspected on Hard. Computed backgrounds on visible Polypotions layers resolved to a single gradient, including the bottom layers.
- An additional local probe checked 100 Shikaku deals per level. All 400 solutions used all six colours. All 15,881 side-sharing pairs differed.
- TypeScript passed. The phone spacing check passed all 20 draws across Colour Flood, Tents and Trees, Polypotions, Shikaku and Regions on four phone sizes.
- Passed the Logic deadline, review fixes, polish, Killer Sudoku stage and current-version checks. The current-version check covers all 56 game and level combinations. Design lint found no new violations.
- No new gameplay, grading, clock or version changes. Existing checks and fixtures are unchanged. The [outstanding check proposals](round-3-checks.md#exact-pending-check-edits-for-joe) and [shared frame observations for Merge Captain](shared-observations.md) carry forward.

Draft only. No merge, deployment or full suite.
